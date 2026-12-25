import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthFrame, Title, Message, Btn, StatusMark } from './auth/authScreen'
import { Check, X } from 'lucide-react'
import { authLinkError, supabase } from '@ct/shared/lib/supabase'

export function VerifyEmailPage() {
  const navigate = useNavigate()

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')

  useEffect(() => {
    let isMounted = true

    // A good link signs the user in. A used or expired one brings an error, even if someone is signed in already.
    supabase.auth.getSession().then(({ data }) => { if (authLinkError || !data.session?.user.email_confirmed_at) throw new Error('not verified') })
      .then(() => { if (isMounted) setStatus('success') })
      .catch(() => { if (isMounted) setStatus('error') })
      
    return () => { isMounted = false }
  }, [])

  if (status === 'verifying') return <AuthFrame><Message style={{ margin: 0 }}>Verifying your email…</Message></AuthFrame>

  if (status === 'success') return (
    <AuthFrame>
        <StatusMark><Check size={26} /></StatusMark>
        <Title>Email verified</Title>
        <Message>Your email address has been verified. You now have full access to PAOS.</Message>
        <Btn onClick={() => navigate('/app')}>Go to PAOS</Btn>
    </AuthFrame>
  )

  return (
    <AuthFrame>
        <StatusMark style={{ background: 'transparent', border: '1px solid currentColor', color: 'inherit' }}><X size={24} /></StatusMark>
        <Title>Verification failed</Title>
        <Message>This link has expired or was already used. If you confirmed before, just sign in. To get a new link, create the account again with the same email.</Message>
        <Btn onClick={() => navigate('/login')}>Go to sign in</Btn>
    </AuthFrame>
  )
}
