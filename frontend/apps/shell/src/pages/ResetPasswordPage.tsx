import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authLinkError, supabase } from '@ct/shared/lib/supabase'
import { errorMessage } from '@ct/shared/lib/utils'
import { AuthFrame, Title, Message, Label, Field, Btn, ErrorBox, FootLink } from './auth/authScreen'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  // Supabase's recovery link signs the user in. An expired link doesn't, but someone may already be signed in here:
  // then the form would change that account's password, so a link error always stops it.
  const [linkOk, setLinkOk] = useState(!authLinkError)
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { if (!data.session) setLinkOk(false) })
  }, [])

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (password !== confirm) { setError('The two passwords do not match'); return }
    setLoading(true)
    setError('')
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      await supabase.auth.signOut() // everywhere, so an old password can't keep anyone in
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, 'This reset link is invalid or has expired.'))
    } finally {
      setLoading(false)
    }
  }

  if (!linkOk && !done) return (
    <AuthFrame>
        <Title>This link doesn’t work any more</Title>
        <Message>Reset links work once and expire soon after they are sent. Request a new one and open it from the email.</Message>
        <FootLink><Link to="/forgot-password">Request a new link</Link></FootLink>
      </AuthFrame>
  )

  if (done) return (
    <AuthFrame>
        <Title>Password updated</Title>
        <Message>
          Your password has been changed and you are signed out everywhere, including the phone.
          Sign in with your new password.
        </Message>
        <Btn onClick={() => navigate('/login')}>Go to sign in</Btn>
      </AuthFrame>
  )

  return (
    <AuthFrame>
        <Title>Choose a new password</Title>
        <Message>Pick something at least 8 characters long.</Message>
        <form onSubmit={submit}>
          <Label htmlFor="reset-password">New password</Label>
          <Field
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          <Label htmlFor="reset-confirm">Confirm new password</Label>
          <Field
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            required
          />
          {error && <ErrorBox>{error}</ErrorBox>}
          <Btn type="submit" disabled={loading || !password || !confirm}>
            {loading ? 'Updating…' : 'Update password'}
          </Btn>
        </form>
        <FootLink><Link to="/forgot-password">Request a new link</Link></FootLink>
      </AuthFrame>
  )
}
