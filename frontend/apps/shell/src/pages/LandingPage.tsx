import { Link, useNavigate } from 'react-router-dom'
import { Button, PaosLogo, Scene } from '@ledgr/ui'
import { Check } from 'lucide-react'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { AREAS, FAQ, PAINS, REASONS, STEPS } from './landing/landing.data'
import { ProductPreview } from './landing/ProductPreview'
import { LifeMap } from './landing/LifeMap'
import { Reveal } from './landing/motion'
import {
  PageWrapper, Header, Logo, HeaderNav, Hero, Eyebrow, HeroTitle, HeroSubtitle, CTARow, TrustLine,
  Section, SectionLabel, SectionTitle, SectionIntro, Grid, Card, Quote, IconTile, Promise as AreaPromise, FeatureList,
  Tinted, StepNumber, Compare, Faq, FinalCTA, Footer, Spacer,
} from './landing/landing.styles'

export function LandingPage() {
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const start = () => navigate(isAuthenticated ? '/app' : '/signup')
  const startLabel = isAuthenticated ? 'Open PAOS' : 'Create your account'

  return (
    <PageWrapper>
      <Header>
        <Logo to="/"><PaosLogo size={34} />PAOS</Logo>
        <HeaderNav aria-label="Page">
          <a className="secondary" href="#why">Why PAOS</a>
          <a className="secondary" href="#areas">What’s inside</a>
          <a className="secondary" href="#privacy">Your data</a>
          <a className="secondary" href="#faq">Questions</a>
          {!isAuthenticated && <Link to="/login">Sign in</Link>}
          <Button variant="primary" onClick={start}>{isAuthenticated ? 'Open PAOS' : 'Get started'}</Button>
        </HeaderNav>
      </Header>

      <main>
        <Hero>
          <div>
            <Eyebrow>Personal life operating system</Eyebrow>
            <HeroTitle>Stop running your life from memory.</HeroTitle>
            <HeroSubtitle>
              Your money is in one app, your workouts in another, your goals in a note you haven’t opened since January.
              PAOS keeps them in one place, so you know where you stand today and what to do next.
            </HeroSubtitle>
            <CTARow>
              <Button variant="primary" size="lg" onClick={start}>{startLabel}</Button>
              <Button variant="outline" size="lg" onClick={() => document.getElementById('why')?.scrollIntoView({ behavior: 'smooth' })}>
                See why it helps
              </Button>
            </CTARow>
            <TrustLine>No card needed · No ads · Never asks for your bank login</TrustLine>
          </div>
          <ProductPreview />
        </Hero>

        <Section id="why">
          <SectionLabel>Why you need it</SectionLabel>
          <SectionTitle>The questions you keep putting off.</SectionTitle>
          <Grid $min={280}>
            {PAINS.map((p, i) => (
              <Reveal key={p.title} delay={i * 80}><Card><Quote>{p.title}</Quote><p>{p.answer}</p></Card></Reveal>
            ))}
          </Grid>
        </Section>

        <Section id="areas">
          <SectionLabel>What’s inside</SectionLabel>
          <SectionTitle>Four areas. Use one, or all of them.</SectionTitle>
          <Grid $min={420}>
            {AREAS.map((a, i) => (
              <Reveal key={a.name} delay={(i % 2) * 80}>
                <Card>
                  <Scene kind={a.scene} height={150} />
                  <IconTile>{a.icon}</IconTile>
                  <h3>{a.name}</h3>
                  <AreaPromise>{a.promise}</AreaPromise>
                  <FeatureList>{a.feats.map(f => <li key={f}><Check size={14} aria-hidden />{f}</li>)}</FeatureList>
                </Card>
              </Reveal>
            ))}
          </Grid>
        </Section>

        <Section>
          <SectionLabel>Why PAOS and not another app</SectionLabel>
          <SectionTitle>Your life doesn’t come in separate tabs.</SectionTitle>
          <Reveal><div><LifeMap /></div></Reveal>
          <Spacer />
          <Grid $min={440}>
            {REASONS.map((r, i) => <Reveal key={r.title} delay={i * 80}><Tinted><h3>{r.title}</h3><p>{r.desc}</p></Tinted></Reveal>)}
          </Grid>
        </Section>

        <Section id="privacy">
          <SectionLabel>Your data</SectionLabel>
          <SectionTitle>Know exactly where it lives.</SectionTitle>
          <SectionIntro>This is personal stuff, so here is the plain version.</SectionIntro>
          <Compare>
            <thead><tr><td /><th scope="col">Android app</th><th scope="col">Website</th></tr></thead>
            <tbody>
              <tr><th scope="row">Where data is stored</th><td>On your phone, encrypted</td><td>In our database in Mumbai</td></tr>
              <tr><th scope="row">Account needed</th><td>No</td><td>Yes</td></tr>
              <tr><th scope="row">Works offline</th><td>Yes</td><td>No</td></tr>
              <tr><th scope="row">Sync between the two</th><td colSpan={2}>Optional, off until you turn it on in the Android app</td></tr>
              <tr><th scope="row">Ads or data selling</th><td colSpan={2}>None</td></tr>
            </tbody>
          </Compare>
        </Section>

        <Section>
          <SectionLabel>Getting started</SectionLabel>
          <SectionTitle>Start with one thing today.</SectionTitle>
          <Grid $min={240}>
            {STEPS.map((s, i) => (
              <Card key={s.title}><StepNumber aria-hidden>{i + 1}</StepNumber><h3>{s.title}</h3><p>{s.desc}</p></Card>
            ))}
          </Grid>
        </Section>

        <Section id="faq">
          <SectionLabel>Questions</SectionLabel>
          <SectionTitle>Before you sign up.</SectionTitle>
          <Faq>{FAQ.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</Faq>
        </Section>

        <FinalCTA>
          <div>
            <Scene kind="done" height={150} />
            <h2>A month from now, you could know.</h2>
            <p>Where the money went, whether the habit held, and how far the goal has moved.</p>
            <Button variant="primary" size="lg" onClick={start}>{startLabel}</Button>
          </div>
        </FinalCTA>
      </main>

      <Footer>
        <div>© {new Date().getFullYear()} PAOS · VMSSU Ventures</div>
        <div className="links">
          <Link to="/privacy-policy">Privacy</Link>
          <Link to="/terms-of-service">Terms</Link>
          <Link to="/support">Support</Link>
        </div>
      </Footer>
    </PageWrapper>
  )
}
