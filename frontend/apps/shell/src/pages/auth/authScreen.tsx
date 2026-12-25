import styled from 'styled-components'
import { focusRing, ButterflyMark, PaosLogo, Button } from '@ledgr/ui'
import type { ReactNode } from 'react'

/** Shared chrome for every signed-out auth screen (login, signup, forgot, reset, verify, Google callback).
 *  Phone look: cream ground, hairline inputs (radius 14), gold primary button, deep-green hero panel. */

export const Wrap = styled.div`
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[5]};
  padding: ${({ theme }) => theme.spacing[5]};
  background: ${({ theme }) => theme.color.background};
  color: ${({ theme }) => theme.color.foreground};
`

export const Card = styled.div`
  max-width: 420px;
  width: 100%;
  box-sizing: border-box;
  padding: ${({ theme }) => theme.spacing[8]} ${({ theme }) => theme.spacing[6]};
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  @media (max-width: 480px) { padding: ${({ theme }) => theme.spacing[6]} ${({ theme }) => theme.spacing[5]}; }
`

export const Title = styled.h1`
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.color.foreground};
  margin: 0 0 ${({ theme }) => theme.spacing[2]};
`

export const Message = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  color: ${({ theme }) => theme.color.mutedForeground};
  margin: 0 0 ${({ theme }) => theme.spacing[6]};
  line-height: 1.55;
`

export const Label = styled.label`
  display: block;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: ${({ theme }) => theme.spacing[1.5]};
`

export const Field = styled.input`
  width: 100%;
  height: 46px;
  box-sizing: border-box;
  padding: 0 ${({ theme }) => theme.spacing[4]};
  margin-bottom: ${({ theme }) => theme.spacing[4]};
  border: 1px solid ${({ theme }) => theme.color.input};
  border-radius: ${({ theme }) => theme.radii.md};
  font: inherit;
  background: ${({ theme }) => theme.color.card};
  color: ${({ theme }) => theme.color.foreground};
  &::placeholder { color: ${({ theme }) => theme.color.mutedForeground}; opacity: 0.7; }
  ${focusRing}
`

export const ErrorBox = styled.p.attrs({ role: 'alert' })`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  color: ${({ theme }) => theme.color.destructive};
  margin: 0 0 ${({ theme }) => theme.spacing[4]};
`

export const FootLink = styled.div`
  margin-top: ${({ theme }) => theme.spacing[5]};
  text-align: center;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  a { color: ${({ theme }) => theme.color.sageText}; font-weight: 600; text-decoration: none; }
  a:hover { text-decoration: underline; }
`

export const BrandRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  font-weight: 700;
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  letter-spacing: -0.01em;
  color: ${({ theme }) => theme.color.foreground};
`

/** Full-width gold primary button (the kit's Button, large). */
export function Btn(props: React.ComponentProps<typeof Button>) {
  return <Button variant="primary" size="lg" fullWidth {...props} />
}

/** Brand lockup above a standalone card. */
export function Brand() {
  return <BrandRow><PaosLogo size={34} />PAOS</BrandRow>
}

/** Standalone centred card screen: brand + card. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return <Wrap><Brand /><Card>{children}</Card></Wrap>
}

/** Small leaf in a sage disc, for status screens. */
export const StatusMark = styled.div`
  width: 52px; height: 52px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.color.sage};
  color: ${({ theme }) => theme.color.sageText};
  margin-bottom: ${({ theme }) => theme.spacing[4]};
`
export const Leaf = () => <ButterflyMark size={26} />
