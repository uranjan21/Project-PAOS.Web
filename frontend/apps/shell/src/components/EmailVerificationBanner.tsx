import { useState } from 'react'
import styled from 'styled-components'
import { supabase } from '@ct/shared/lib/supabase'
import { errorMessage } from '@ct/shared/lib/utils'

const Banner = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => `${theme.spacing[3]}`};
  padding: ${({ theme }) => `${theme.spacing[2.5]} ${theme.spacing[5]}`};
  background: ${({ theme }) => theme.color.goldSoft};
  border-bottom: 1px solid ${({ theme }) => theme.color.border};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.foreground};
  flex-wrap: wrap;
`

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `${theme.spacing[2]}`};
  flex-shrink: 0;
`

const ResendBtn = styled.button`
  background: none;
  border: 1px solid ${({ theme }) => theme.color.input};
  border-radius: ${({ theme }) => theme.radii.full};
  padding: ${({ theme }) => `${theme.spacing[1]} ${theme.spacing[3]}`};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  cursor: pointer;
  color: ${({ theme }) => theme.color.foreground};
  transition: background 120ms;
  &:hover { background: ${({ theme }) => theme.color.card}; }
  &:disabled { opacity: 0.5; cursor: default; }
`

const DismissBtn = styled.button`
  background: none;
  border: none;
  padding: ${({ theme }) => `${theme.spacing[1]} ${theme.spacing[2]}`};
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  line-height: 1;
  cursor: pointer;
  color: ${({ theme }) => theme.color.mutedForeground};
  &:hover { color: ${({ theme }) => theme.color.foreground}; }
`

interface Props {
  email: string
}

export function EmailVerificationBanner({ email }: Props) {
  const [dismissed, setDismissed] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  if (dismissed) return null

  const handleResend = async () => {
    setSending(true)
    setError('')
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email })
      if (error) throw error
      setSent(true)
    } catch (err) {
      setError(errorMessage(err, 'The email couldn’t be sent. Try again in a moment.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <Banner role="alert">
      <span>
        Please verify your email address (<strong>{email}</strong>) to unlock all features.
        {sent && ' ✓ Verification email sent — check your inbox.'}
        {error && ` ${error}`}
      </span>
      <Actions>
        {!sent && (
          <ResendBtn onClick={handleResend} disabled={sending}>
            {sending ? 'Sending…' : 'Resend email'}
          </ResendBtn>
        )}
        <DismissBtn onClick={() => setDismissed(true)} aria-label="Dismiss">×</DismissBtn>
      </Actions>
    </Banner>
  )
}
