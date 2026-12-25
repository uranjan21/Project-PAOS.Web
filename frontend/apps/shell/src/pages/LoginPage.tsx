import { useState } from 'react'
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import styled from 'styled-components'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { supabase } from '@ct/shared/lib/supabase'
import { errorMessage } from '@ct/shared/lib/utils'
import { track, identify } from '@ct/shared/lib/analytics'
import { Button, ButterflyMark, IconSwap, PaosLogo, focusRing } from '@ledgr/ui'
import { Lock, TrendingUp, HeartPulse, Briefcase, CalendarCheck } from '@ct/shared/icons'
import { Eye, EyeOff, Check } from 'lucide-react'
import { Label, Field, ErrorBox } from './auth/authScreen'

/* Sign-in / sign-up — phone look: cream ground, deep-green hero panel with the gold leaf,
 * hairline inputs (radius 14), gold primary button. Light and dark follow the theme. */

const Root = styled.div`
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  background: ${({ theme }) => theme.color.background};
  color: ${({ theme }) => theme.color.foreground};
  @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); }
`

const Hero = styled.aside`
  margin: ${({ theme }) => theme.spacing[4]};
  padding: ${({ theme }) => theme.spacing[10]};
  border-radius: ${({ theme }) => theme.radii.xl};
  background: ${({ theme }) => theme.gradient.hero};
  color: ${({ theme }) => theme.color.heroForeground};
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[8]};
  position: relative;
  overflow: hidden;
  @media (max-width: 900px) {
    margin: ${({ theme }) => theme.spacing[4]} ${({ theme }) => theme.spacing[4]} 0;
    padding: ${({ theme }) => theme.spacing[5]};
    gap: ${({ theme }) => theme.spacing[4]};
  }
`

const BigLeaf = styled.div`
  position: absolute;
  right: -40px;
  bottom: -50px;
  opacity: 0.08;
  pointer-events: none;
  @media (max-width: 900px) { display: none; }
`

const BrandRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  font-weight: 700;
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
`

const Eyebrow = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[3]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.heroMuted};
`

const Headline = styled.h1`
  margin: 0 0 ${({ theme }) => theme.spacing[3]};
  font-size: clamp(1.75rem, 3.4vw, 2.75rem);
  line-height: 1.15;
  letter-spacing: -0.025em;
  font-weight: 600;
  @media (max-width: 900px) { font-size: 1.5rem; }
`

const Sub = styled.p`
  margin: 0;
  max-width: 440px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.heroMuted};
  @media (max-width: 900px) { display: none; }
`

const Areas = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing[2.5]};
  position: relative;
  @media (max-width: 900px) { display: none; }
`

const AreaTile = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  padding: ${({ theme }) => theme.spacing[3]};
  border-radius: ${({ theme }) => theme.radii.lg};
  border: 1px solid rgba(255, 255, 255, 0.16);
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  svg { color: ${({ theme }) => theme.color.accent}; flex-shrink: 0; }
`

const Panel = styled.main`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing[6]} ${({ theme }) => theme.spacing[5]};
`

const Card = styled.div`
  width: 100%;
  max-width: 400px;
`

const CardTitle = styled.h2`
  margin: 0 0 ${({ theme }) => theme.spacing[1.5]};
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 600;
  letter-spacing: -0.02em;
`

const CardSub = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[6]};
  color: ${({ theme }) => theme.color.mutedForeground};
  line-height: 1.5;
`

const InputWrap = styled.div`
  position: relative;
  input { padding-right: ${({ theme }) => theme.spacing[10]}; }
`

const EyeBtn = styled.button`
  position: absolute;
  right: ${({ theme }) => theme.spacing[1]};
  top: 0;
  height: 46px;
  width: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.color.mutedForeground};
  border-radius: ${({ theme }) => theme.radii.md};
  ${focusRing}
`

const Valid = styled.span`
  position: absolute;
  right: ${({ theme }) => theme.spacing[3]};
  top: 15px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ theme }) => theme.color.sageText};
  color: ${({ theme }) => theme.color.card};
`

const Row = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin: -${({ theme }) => theme.spacing[1]} 0 ${({ theme }) => theme.spacing[5]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
`

const Forgot = styled(Link)`
  color: ${({ theme }) => theme.color.sageText};
  font-weight: 600;
  text-decoration: none;
  &:hover { text-decoration: underline; }
`

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  margin: ${({ theme }) => theme.spacing[5]} 0;
  color: ${({ theme }) => theme.color.mutedForeground};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  &::before, &::after { content: ''; flex: 1; height: 1px; background: ${({ theme }) => theme.color.border}; }
`

const Toggle = styled.p`
  margin: ${({ theme }) => theme.spacing[5]} 0 0;
  text-align: center;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.mutedForeground};
  button {
    margin-left: ${({ theme }) => theme.spacing[1.5]};
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font: inherit;
    font-weight: 600;
    color: ${({ theme }) => theme.color.sageText};
    ${focusRing}
  }
`

const Foot = styled.div`
  margin-top: ${({ theme }) => theme.spacing[8]};
  text-align: center;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.color.mutedForeground};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[1.5]};
  align-items: center;
  a { color: inherit; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .links { display: flex; gap: ${({ theme }) => theme.spacing[2]}; }
`

/* The phone's four areas (mobile/src/core/areas/copy.ts). */
const AREAS = [
  { icon: TrendingUp, label: 'Finance' },
  { icon: HeartPulse, label: 'Health & Body' },
  { icon: Briefcase, label: 'Career & Learnings' },
  { icon: CalendarCheck, label: 'Workspace' },
] as const

const GoogleIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
)


type AuthMode = 'login' | 'signup'

/* ── Component ──────────────────────────────────────────────────────── */
export function LoginPage({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [signupSent, setSignupSent] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const setAuthenticated = useAuthStore(s => s.setAuthenticated)
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)

  /* Where RequireAuth bounced the user from, so sign-in returns them to the
     page they actually asked for instead of always dropping them on /app.
     Only in-app paths are honoured — `from` arrives in router state, and an
     absolute URL there would turn the form into an open redirect. */
  const rawFrom = (location.state as { from?: string } | null)?.from
  const from = typeof rawFrom === 'string' && rawFrom.startsWith('/app') ? rawFrom : '/app'

  const isSignup = mode === 'signup'
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const toggleMode = () => {
    setError('')
    setMode(m => (m === 'login' ? 'signup' : 'login'))
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    setError('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/google/callback` },
      })
      if (error) throw error
    } catch {
      setError('Google Sign-In is not enabled for this Supabase project yet')
      setGoogleLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSignup && password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    setError('')
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: `${window.location.origin}/verify-email` },
        })
        if (error) throw error
        track('signup')
        if (data.session) {
          // Email confirmation is off in Supabase: the user is already signed in.
          setAuthenticated(true)
          navigate(from, { replace: true })
          return
        }
        setSignupSent(true)
        return
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      setAuthenticated(true)
      if (data.user) identify(data.user.id)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err, isSignup ? 'Could not create account' : 'Invalid email or password'))
    } finally {
      setLoading(false)
    }
  }

  /* A signed-in user landing here (a stale bookmark, the browser's back
     button after login) was shown the sign-in form as if they were logged out. */
  if (isAuthenticated) return <Navigate to={from} replace />

  return (
    <Root>
      <Hero>
        <BrandRow><PaosLogo size={36} />PAOS</BrandRow>
        <div style={{ position: 'relative' }}>
          <Eyebrow>Personal life operating system</Eyebrow>
          <Headline>Your money, body, career and plans in one calm place.</Headline>
          <Sub>Finance, Health &amp; Body, Career &amp; Learnings and Workspace. Pick the areas you need and keep the rest out of sight.</Sub>
        </div>
        <Areas>
          {AREAS.map(a => <AreaTile key={a.label}><a.icon size={18} />{a.label}</AreaTile>)}
        </Areas>
        <BigLeaf><ButterflyMark size={320} colors={{ upper: '#ffffff', lower: '#ffffff', body: '#ffffff' }} /></BigLeaf>
      </Hero>

      <Panel>
        <Card>
          {signupSent ? (
            <>
              <CardTitle>Check your email</CardTitle>
              <CardSub>
                We've sent a verification link to <strong>{email}</strong>. Click it to
                activate your account, then sign in.
              </CardSub>
              <Toggle>
                Wrong address or already registered?
                <button type="button" onClick={() => { setSignupSent(false); setMode('login') }}>
                  Back to sign in
                </button>
              </Toggle>
            </>
          ) : (
          <>
          <CardTitle>{isSignup ? 'Create your account' : 'Welcome back'}</CardTitle>
          <CardSub>
            {isSignup ? 'Start with the areas you want. Change them any time.' : 'Sign in to continue to PAOS.'}
          </CardSub>

          <form onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <Label htmlFor="signup-name">Name</Label>
                <Field
                  id="signup-name"
                  type="text"
                  placeholder="Your name"
                  autoComplete="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                  required
                />
              </>
            )}

            <Label htmlFor="login-email">Email</Label>
            <InputWrap>
              <Field
                id="login-email"
                type="email"
                placeholder="you@example.com"
                autoComplete={isSignup ? 'email' : 'username'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoFocus={!isSignup}
                required
              />
              {email && emailValid && <Valid><Check size={11} strokeWidth={3} /></Valid>}
            </InputWrap>

            <Label htmlFor="login-password">Password</Label>
            <InputWrap>
              <Field
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                minLength={isSignup ? 8 : undefined}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <EyeBtn
                type="button"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <IconSwap id={showPassword ? 'hide' : 'show'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</IconSwap>
              </EyeBtn>
            </InputWrap>

            {!isSignup && (
              <Row>
                <Forgot to="/forgot-password">Forgot password?</Forgot>
              </Row>
            )}

            {error && <ErrorBox>{error}</ErrorBox>}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading || !email || !password || (isSignup && !name)}
            >
              {loading
                ? (isSignup ? 'Creating account…' : 'Signing in…')
                : (isSignup ? 'Create account' : 'Sign in')}
            </Button>
          </form>

          <Divider>or</Divider>

          <Button type="button" variant="outline" size="lg" fullWidth onClick={handleGoogleLogin} disabled={googleLoading}>
            <GoogleIcon />
            {googleLoading ? 'Redirecting…' : 'Continue with Google'}
          </Button>

          <Toggle>
            {isSignup ? 'Already have an account?' : 'New to PAOS?'}
            <button type="button" onClick={toggleMode}>
              {isSignup ? 'Sign in' : 'Create an account'}
            </button>
          </Toggle>
          </>
          )}

          <Foot>
            <span><Lock size={10} style={{ verticalAlign: -1 }} /> Private by design</span>
            <span className="links">
              <Link to="/privacy-policy">Privacy</Link>·<Link to="/terms-of-service">Terms</Link>·<Link to="/support">Support</Link>
            </span>
          </Foot>
        </Card>
      </Panel>
    </Root>
  )
}
