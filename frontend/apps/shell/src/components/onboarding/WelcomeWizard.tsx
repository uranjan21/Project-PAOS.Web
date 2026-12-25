import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import styled from 'styled-components'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Button, ButterflyMark, focusRing } from '@ledgr/ui'
import { TrendingUp, HeartPulse, Briefcase, CalendarCheck, Settings } from '@ct/shared/icons'
import { Check, X } from 'lucide-react'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { ALL_AREAS, loadShared, saveShared, type SharedArea } from '@ct/shared/lib/sharedSettings'

/* First run, as on the phone (mobile/src/core/areas/AreaPicker.tsx): a welcome, then "What do you
 * want to track?" with every area ticked. Continue saves `areas.enabled` (shared with the phone). */

const AREA_META: Record<SharedArea, { label: string; blurb: string; icon: typeof TrendingUp }> = {
  money: { label: 'Finance', blurb: 'Spending, budgets, accounts, bills', icon: TrendingUp },
  health: { label: 'Health & Body', blurb: 'Habits, workouts, diet, body', icon: HeartPulse },
  career: { label: 'Career & Learnings', blurb: 'Roles, pay, skills, learning, resume', icon: Briefcase },
  planner: { label: 'Workspace', blurb: 'Goals, projects, tasks and reminders', icon: CalendarCheck },
}

const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: ${({ theme }) => theme.color.overlay};
  z-index: ${({ theme }) => theme.zIndex.overlay};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing[4]};
`

const WizardCard = styled(motion.div)`
  background: ${({ theme }) => theme.color.background};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  width: 100%;
  max-width: 480px;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  position: relative;
  padding: ${({ theme }) => theme.spacing[8]} ${({ theme }) => theme.spacing[6]} ${({ theme }) => theme.spacing[6]};
  box-sizing: border-box;
`

const CloseBtn = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing[3]};
  right: ${({ theme }) => theme.spacing[3]};
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.color.mutedForeground};
  &:hover { background: ${({ theme }) => theme.color.sage}; }
  ${focusRing}
`

const Eyebrow = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[1.5]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.sageText};
`

const Title = styled.h2`
  margin: 0 0 ${({ theme }) => theme.spacing[2]};
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  line-height: 1.25;
  letter-spacing: -0.02em;
  font-weight: 600;
`

const Desc = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing[5]};
  line-height: 1.55;
  color: ${({ theme }) => theme.color.mutedForeground};
`

const Hero = styled.div`
  border-radius: ${({ theme }) => theme.radii.xl};
  background: ${({ theme }) => theme.gradient.hero};
  color: ${({ theme }) => theme.color.heroForeground};
  padding: ${({ theme }) => theme.spacing[6]};
  margin-bottom: ${({ theme }) => theme.spacing[5]};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[4]};
`

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2.5]};
  margin-bottom: ${({ theme }) => theme.spacing[4]};
`

const Row = styled.button<{ $on: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  width: 100%;
  text-align: left;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding: ${({ theme }) => theme.spacing[3.5]};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.color.card};
  border: ${({ $on }) => ($on ? '1.75px' : '1px')} solid ${({ theme, $on }) => ($on ? theme.color.sageText : theme.color.border)};
  ${focusRing}
`

const Tile = styled.span`
  width: 38px;
  height: 38px;
  border-radius: ${({ theme }) => theme.radii.md};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: ${({ theme }) => theme.color.sage};
  color: ${({ theme }) => theme.color.sageText};
`

const RowText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  strong { font-weight: 600; }
  small { color: ${({ theme }) => theme.color.mutedForeground}; font-size: ${({ theme }) => theme.typography.fontSize.sm}; }
`

const Box = styled.span<{ $on: boolean }>`
  width: 22px;
  height: 22px;
  border-radius: ${({ theme }) => theme.radii.xs};
  border: 1.75px solid ${({ theme, $on }) => ($on ? theme.color.sageText : theme.color.input)};
  background: ${({ theme, $on }) => ($on ? theme.color.sageText : 'transparent')};
  color: ${({ theme }) => theme.color.card};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`

const Note = styled.p`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  margin: 0 0 ${({ theme }) => theme.spacing[5]};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.mutedForeground};
  svg { color: ${({ theme }) => theme.color.sageText}; flex-shrink: 0; }
`

export function WelcomeWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<'welcome' | 'areas'>('welcome')
  const [areas, setAreas] = useState<SharedArea[]>([...ALL_AREAS])
  const [busy, setBusy] = useState(false)
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)
  const first = user?.name?.split(' ')[0]

  // Someone who already picked areas, on the phone or another browser, must not have them reset from here.
  const shared = useQuery({ queryKey: ['shared-settings'], queryFn: loadShared, meta: { inlineError: true } })
  const chosen = shared.data?.['areas.enabled'] !== undefined
  useEffect(() => { if (chosen) onComplete() }, [chosen, onComplete])

  const toggle = (a: SharedArea) =>
    setAreas(list => {
      if (list.includes(a)) return list.length > 1 ? list.filter(x => x !== a) : list // keep at least one
      return ALL_AREAS.filter(x => x === a || list.includes(x))
    })

  const finish = async () => {
    setBusy(true)
    try { await saveShared('areas.enabled', areas); await qc.invalidateQueries({ queryKey: ['shared-settings'] }) } catch { toast.error('Your areas weren’t saved. Choose them again in Settings → Areas.') }
    onComplete()
  }

  if (shared.isLoading || chosen) return null

  return (
    <Overlay initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <WizardCard
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to PAOS"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      >
        <CloseBtn onClick={onComplete} aria-label="Skip setup"><X size={18} /></CloseBtn>

        {step === 'welcome' ? (
          <>
            <Hero>
              <ButterflyMark size={56} colors={{ upper: '#e6ac3f', lower: '#b9d6b0', body: '#ffffff' }} />
              <div>
                <Eyebrow style={{ color: 'inherit', opacity: 0.8 }}>Welcome to PAOS</Eyebrow>
                <Title style={{ margin: 0 }}>{first ? `Hi, ${first}` : 'Hi there'}</Title>
              </div>
            </Hero>
            <Desc>
              Your personal life operating system: Finance, Health &amp; Body, Career &amp; Learnings and Workspace.
              Choose the areas you want and you are set.
            </Desc>
            <Button variant="primary" size="lg" fullWidth onClick={() => setStep('areas')}>Continue</Button>
          </>
        ) : (
          <>
            <Eyebrow>Welcome to PAOS</Eyebrow>
            <Title>What do you want to track?</Title>
            <Desc>Pick the areas you’ll use. Home, search and reminders show only these.</Desc>
            <List>
              {ALL_AREAS.map(a => {
                const m = AREA_META[a]
                const on = areas.includes(a)
                const locked = on && areas.length === 1
                return (
                  <Row key={a} type="button" role="checkbox" aria-checked={on} $on={on} onClick={() => toggle(a)}>
                    <Tile><m.icon size={18} /></Tile>
                    <RowText>
                      <strong>{m.label}</strong>
                      <small>{locked ? 'Keep at least one area' : m.blurb}</small>
                    </RowText>
                    <Box $on={on}>{on && <Check size={14} strokeWidth={3} />}</Box>
                  </Row>
                )
              })}
            </List>
            <Note><Settings size={15} />You can change this later in Settings › Areas.</Note>
            <Button variant="primary" size="lg" fullWidth disabled={busy} onClick={finish}>Continue</Button>
          </>
        )}
      </WizardCard>
    </Overlay>
  )
}
