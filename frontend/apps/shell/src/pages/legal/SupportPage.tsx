import styled from 'styled-components'
import { Mail } from '@ct/shared/icons'

const Title = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize['4xl']};
  font-weight: 700;
  margin-bottom: ${({ theme }) => `${theme.spacing[4]}`};
`

const Subtitle = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.md};
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: ${({ theme }) => `${theme.spacing[12]}`};
  max-width: 500px;
  line-height: 1.6;
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${({ theme }) => `${theme.spacing[6]}`};
  margin-bottom: ${({ theme }) => `${theme.spacing[12]}`};
  
  @media ${({ theme }) => theme.media.sm} {
    grid-template-columns: minmax(0, 420px);
  }
`

const Card = styled.div`
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: ${({ theme }) => `${theme.spacing[6]}`};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => `${theme.spacing[4]}`};
`

const IconWrapper = styled.div`
  width: 48px;
  height: 48px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.color.sage};
  color: ${({ theme }) => theme.color.sageText};
  display: flex;
  align-items: center;
  justify-content: center;
`

const CardTitle = styled.h3`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  font-weight: 600;
  color: ${({ theme }) => theme.color.foreground};
  margin: 0;
`

const CardText = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  color: ${({ theme }) => theme.color.mutedForeground};
  line-height: 1.5;
  margin: 0;
  flex: 1;
`

const CardLink = styled.a`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  font-weight: 600;
  color: ${({ theme }) => theme.color.sageText};
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  &:hover {
    text-decoration: underline;
  }
`

const Section = styled.section`
  margin-bottom: ${({ theme }) => `${theme.spacing[12]}`};
`

const Heading = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize['2xl']};
  font-weight: 600;
  margin-bottom: ${({ theme }) => `${theme.spacing[6]}`};
  color: ${({ theme }) => theme.color.foreground};
`

const FaqItem = styled.div`
  margin-bottom: ${({ theme }) => `${theme.spacing[6]}`};
  padding-bottom: ${({ theme }) => `${theme.spacing[6]}`};
  border-bottom: 1px solid ${({ theme }) => theme.color.border};
  &:last-child {
    border-bottom: none;
  }
`

const FaqQuestion = styled.h4`
  font-size: ${({ theme }) => theme.typography.fontSize.md};
  font-weight: 600;
  color: ${({ theme }) => theme.color.foreground};
  margin-bottom: ${({ theme }) => `${theme.spacing[2]}`};
`

const FaqAnswer = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  color: ${({ theme }) => theme.color.mutedForeground};
  line-height: 1.6;
  margin: 0;
`

export function SupportPage() {
  return (
    <div>
      <Title>How can we help?</Title>
      <Subtitle>
        Questions about your areas, sync or your account? We are happy to help.
      </Subtitle>

      <Grid>
        <Card>
          <IconWrapper>
            <Mail size={24} />
          </IconWrapper>
          <CardTitle>Email Support</CardTitle>
          <CardText>
            Write to us about anything: a bug, a question, or removing your account.
          </CardText>
          <CardLink href="mailto:vmssuventures@gmail.com">vmssuventures@gmail.com</CardLink>
        </Card>

      </Grid>

      <Section>
        <Heading>Frequently Asked Questions</Heading>
        
        <FaqItem>
          <FaqQuestion>How do I reset my password?</FaqQuestion>
          <FaqAnswer>
            On the sign-in page choose “Forgot password?”, enter your email and follow the link we send you. The link works once and expires in an hour.
          </FaqAnswer>
        </FaqItem>

        <FaqItem>
          <FaqQuestion>Where is my data stored?</FaqQuestion>
          <FaqAnswer>
            What you enter on the website is stored in our database (Supabase, Mumbai). The Android app keeps its data on your phone unless you turn sync on. To have your account and its data removed, email us.
          </FaqAnswer>
        </FaqItem>

        <FaqItem>
          <FaqQuestion>How do I turn an area on or off?</FaqQuestion>
          <FaqAnswer>
            Open Settings › Areas and tick the ones you want: Finance, Health &amp; Body, Career &amp; Learnings and Workspace. Home and search show only those.
          </FaqAnswer>
        </FaqItem>
      </Section>
    </div>
  )
}
