/**
 * Settings → Security & privacy.
 *
 * REBUILT 2026-08-03. The old version said everything twice: a tiles row, then
 * a "Sign-in" table restating the same three facts, then a "Protection" module
 * whose two `control: 'select'` rows echoed the tiles a third time — and that
 * control has no handler (`ShellKinds.ControlsKind`), so it rendered a chevron
 * chip that could not be opened. Its "Connected apps" module moved to the new
 * Connections tab, which can also connect them.
 *
 * What arrived instead is account deletion. It used to sit in the `general`
 * tab beside the display-name field, which is the wrong neighbourhood for the
 * one irreversible action in the app; it belongs with the password and the
 * session controls.
 *
 * TWO THINGS THE UI DELIBERATELY DOES NOT CLAIM: there is no session registry
 * (auth is one httpOnly cookie plus a `token_version` revocation counter, so
 * per-device sessions cannot be listed) and no TOTP enrolment. Drawing either
 * would promise protection that is not implemented.
 */
import { useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { KeyRound, ShieldAlert } from '@ct/shared/icons'
import { Button, Dialog, Input } from '@ledgr/ui'
import { supabase } from '@ct/shared/lib/supabase'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { logoutAndRedirect } from '@ct/shared/lib/logout'
import { errorMessage } from '@ct/shared/lib/utils'
import { ModuleGrid, type ModuleSpec } from '@ct/shared/components/modules'
import { FieldError, useFieldErrors } from '@ct/shared/components/forms/fieldErrors'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[3]};
`

const Label = styled.label`
  display: block;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: ${({ theme }) => theme.spacing[1]};
`

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  padding-top: ${({ theme }) => theme.spacing[2]};
`

export function SecurityModules() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [pwOpen, setPwOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')

  const pwErrors = useFieldErrors<'current' | 'next'>('change-password')

  /*
   * Negated from the Google check rather than tested as `=== 'email'`, so every
   * consumer here answers one question the same way. The two spellings used to
   * coexist and could disagree — an unloaded user read "Email and password"
   * beside "Managed by your Google account".
   */
  const isEmailAuth = user?.auth_provider !== 'google'

  const changePassword = useMutation({
    mutationFn: async () => {
      // Supabase doesn't check the current password on a change, so prove it by signing in with it.
      const check = await supabase.auth.signInWithPassword({ email: user?.email ?? '', password: current })
      if (check.error) throw check.error
      const { error } = await supabase.auth.updateUser({ password: next })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Password changed — please log in again')
      setPwOpen(false)
      setCurrent('')
      setNext('')
      pwErrors.reset()
      // Everywhere: a changed password must end sessions opened with the old one.
      setTimeout(() => void supabase.auth.signOut().finally(() => logoutAndRedirect(navigate)), 1500)
    },
    /*
     * A wrong current password lands on its field rather than in a toast that
     * the field cannot be found from. Anything else stays a toast.
     */
    onError: (e: any) => {
      if (e?.code === 'invalid_credentials') pwErrors.submit({ current: 'That isn’t your current password.' })
      else toast.error(errorMessage(e, 'Your password wasn’t changed. Try again.'))
    },
  })

  /* `ChangePasswordRequest.new` is rejected under 8 characters server-side and
     the current password is required to verify — both are field rules. */
  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = pwErrors.submit({
      current: current ? undefined : 'Enter your current password.',
      next: next.length === 0
        ? 'Choose a new password.'
        : next.length < 8
          ? 'Use at least 8 characters.'
          : next === current
            ? 'The new password must differ from the current one.'
            : undefined,
    })
    if (ok) changePassword.mutate()
  }

  /*
   * TWO cards, and every row on both is a button.
   *
   * A `tiles` row used to sit on top with sign-in method, verification state
   * and account role. All three were restated in the rows below it, and a tile
   * cannot be clicked — so it was three cards of text above two cards saying
   * the same thing. Role is Profile's fact and is stated there.
   *
   * A "Session" row also went: "One httpOnly, SameSite=Strict cookie" is how
   * auth is implemented, not something the user sets or can act on. Sign out —
   * which is the actionable half of it — is a row on the second card.
   */
  const modules = useMemo<ModuleSpec[]>(() => [
    {
      kind: 'rows',
      span: 7,
      title: 'Sign-in',
      subtitle: isEmailAuth
        ? 'Your credentials for this account'
        : 'Your Google account holds these — change them there',
      icon: KeyRound,
      ...(isEmailAuth && { action: 'Change password', onAction: () => setPwOpen(true) }),
      /*
       * NO `onRowClick` here, deliberately. It turns EVERY row in a module into
       * a button, and only the password is actionable — there is no
       * resend-verification endpoint, so the email row can never do anything.
       * Wiring it would have made the email row look pressable and then ignore
       * the press, which is the same dead-control problem as `control:
       * 'select'`. The header button is this card's control; these two rows are
       * honest status beneath it.
       */
      rows: [
        {
          title: 'Password',
          meta: isEmailAuth
            ? 'Use the button above — changing it signs you out of every device'
            : 'Not used — you sign in through Google',
          value: isEmailAuth ? 'Set' : 'Google-managed',
        },
        {
          title: 'Email address',
          meta: user?.email_verified
            ? 'Verified — used for sign-in and account recovery'
            : 'Unverified — check your inbox for the confirmation link',
          value: user?.email ?? '—',
          tagLabel: user?.email_verified ? 'Verified' : 'Unverified',
          tagColorKey: user?.email_verified ? 'success' : 'warning',
        },
      ],
    },
    {
      kind: 'rows',
      span: 5,
      title: 'Your data',
      subtitle: 'Acts immediately · click the row',
      icon: ShieldAlert,
      rows: [
        {
          title: 'Sign out',
          meta: 'Signs you out of this browser. Your phone stays signed in and keeps syncing',
          value: 'Sign out',
        },
      ],
      onRowClick: () => logoutAndRedirect(navigate),
    },
  ], [user, isEmailAuth, navigate])

  return (
    <>
      <ModuleGrid modules={modules} />

      <Dialog
        open={pwOpen}
        onOpenChange={(o) => !o && setPwOpen(false)}
        icon={<KeyRound size={18} />}
        eyebrow="Security"
        title="Change password"
        description="You will be signed out and asked to log in again."
      >
        <Form noValidate onSubmit={submitPassword}>
          <div>
            <Label htmlFor="pw-current-input">Current password</Label>
            <Input
              id="pw-current-input"
              type="password"
              autoComplete="current-password"
              value={current}
              {...pwErrors.fieldProps('current')}
              onChange={(e: any) => { pwErrors.clearField('current'); setCurrent(e.target.value) }}
              autoFocus
            />
            <FieldError id={pwErrors.errorId('current')}>{pwErrors.errors.current}</FieldError>
          </div>
          <div>
            <Label htmlFor="pw-next-input">New password (at least 8 characters)</Label>
            <Input
              id="pw-next-input"
              type="password"
              autoComplete="new-password"
              value={next}
              {...pwErrors.fieldProps('next')}
              onChange={(e: any) => { pwErrors.clearField('next'); setNext(e.target.value) }}
            />
            <FieldError id={pwErrors.errorId('next')}>{pwErrors.errors.next}</FieldError>
          </div>
          <Actions>
            <Button type="submit" variant="primary" loading={changePassword.isPending}>
              Change password
            </Button>
            <Button type="button" variant="ghost" onClick={() => setPwOpen(false)}>Cancel</Button>
          </Actions>
        </Form>
      </Dialog>
    </>
  )
}
