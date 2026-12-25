import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import styled, { keyframes, css } from 'styled-components'
import { authLinkError, supabase } from '@ct/shared/lib/supabase'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { Button, PaosLogo } from '@ledgr/ui'

const spin = keyframes`
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
`

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`

const scaleIn = keyframes`
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
`

const Root = styled.div`
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[5]};
  align-items: center;
  justify-content: center;
  background: ${({ theme }) => theme.color.background};
  padding: ${({ theme }) => `${theme.spacing[6]}`};
`

const Card = styled.div`
  text-align: center;
  width: 100%;
  max-width: 380px;
  box-sizing: border-box;
  padding: ${({ theme }) => `${theme.spacing[10]} ${theme.spacing[6]}`};
  border-radius: ${({ theme }) => theme.radii.xl};
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  animation: ${fadeInUp} 0.4s cubic-bezier(0.2, 0, 0, 1) forwards;
`

const IconWrapper = styled.div<{ $status: 'loading' | 'success' | 'error' }>`
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: ${({ theme }) => `0 auto ${theme.spacing[6]}`};
  
  background: ${({ theme, $status }) => 
    $status === 'success' ? theme.color.sage :
    $status === 'error' ? `color-mix(in srgb, ${theme.color.destructive} 12%, transparent)` :
    `color-mix(in srgb, ${theme.color.mutedForeground} 12%, transparent)`};
    
  color: ${({ theme, $status }) =>
    $status === 'success' ? theme.color.sageText :
    $status === 'error' ? theme.color.destructive :
    theme.color.primary};

  animation: ${scaleIn} 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;

  svg {
    ${({ $status }) => $status === 'loading' ? css`animation: ${spin} 1.2s linear infinite;` : 'animation: none;'}
  }
`

const Title = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize.xl};
  font-weight: 600;
  color: ${({ theme }) => theme.color.foreground};
  margin: ${({ theme }) => `0 0 ${theme.spacing[3]}`};
  letter-spacing: -0.01em;
`

const Detail = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  color: ${({ theme }) => theme.color.mutedForeground};
  margin: 0;
  line-height: 1.5;
`

const ContentWrapper = styled.div`
  animation: ${fadeInUp} 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
`


export function GoogleAuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const setAuthenticated = useAuthStore(s => s.setAuthenticated)
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState('')
  const submitted = useRef(false)

  useEffect(() => {
    // The state token is single-use on the server — StrictMode's double effect
    // run (or any re-render) must not POST the exchange twice.
    if (submitted.current) return
    submitted.current = true

    const error = searchParams.get('error') ?? authLinkError

    if (error) {
      setStatus('error')
      setErrorMsg(error === 'access_denied' ? 'Access was denied' : error)
      return
    }

    let isMounted = true

    supabase.auth.getSession()
      .then(({ data: sess }) => {
        if (!sess.session) throw new Error('Google didn’t finish signing you in. Try again.')
        if (!isMounted) return
        setStatus('success')
        setAuthenticated(true)
        setTimeout(() => isMounted && navigate('/app'), 1500)
      })
      .catch((err) => {
        if (!isMounted) return
        setStatus('error')
        setErrorMsg(err?.message || 'Authentication failed')
      })
      
    return () => { isMounted = false }
  }, [navigate, searchParams, setAuthenticated])

  return (
    <Root>
      <PaosLogo size={40} />
      <Card>
        <ContentWrapper key={status}>
          <IconWrapper $status={status}>
            {status === 'loading' && <Loader2 size={32} strokeWidth={2.5} />}
            {status === 'success' && <CheckCircle2 size={32} strokeWidth={2.5} />}
            {status === 'error' && <XCircle size={32} strokeWidth={2.5} />}
          </IconWrapper>
          
          <Title>
            {status === 'loading' && 'Signing you in'}
            {status === 'success' && 'Welcome back'}
            {status === 'error' && 'Sign-in failed'}
          </Title>
          
          <Detail>
            {status === 'loading' && 'Verifying your Google account...'}
            {status === 'success' && 'Redirecting to your dashboard...'}
            {status === 'error' && errorMsg}
          </Detail>

          {status === 'error' && (
            <div style={{ marginTop: 24 }}>
              <Button variant="outline" fullWidth onClick={() => navigate('/login')}>Back to sign in</Button>
            </div>
          )}
        </ContentWrapper>
      </Card>
    </Root>
  )
}
