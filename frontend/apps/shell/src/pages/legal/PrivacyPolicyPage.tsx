import styled from 'styled-components'

const Title = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize['4xl']};
  font-weight: 700;
  margin-bottom: ${({ theme }) => `${theme.spacing[4]}`};
`

const LastUpdated = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: ${({ theme }) => `${theme.spacing[12]}`};
`

const Section = styled.section`
  margin-bottom: ${({ theme }) => `${theme.spacing[8]}`};
`

const Heading = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize.xl};
  font-weight: 600;
  margin-bottom: ${({ theme }) => `${theme.spacing[4]}`};
  color: ${({ theme }) => theme.color.foreground};
`

const Text = styled.p`
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  line-height: 1.6;
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: ${({ theme }) => `${theme.spacing[4]}`};
`

const List = styled.ul`
  list-style: disc;
  padding-left: ${({ theme }) => `${theme.spacing[6]}`};
  margin-bottom: ${({ theme }) => `${theme.spacing[4]}`};
  color: ${({ theme }) => theme.color.mutedForeground};
  
  li {
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    line-height: 1.6;
    margin-bottom: ${({ theme }) => `${theme.spacing[2]}`};
  }
`

export function PrivacyPolicyPage() {
  return (
    <div>
      <Title>Privacy Policy</Title>
      <LastUpdated>Last updated: 22 December 2026</LastUpdated>

      <Section>
        <Heading>1. The short version</Heading>
        <List>
          <li>What you enter on this website is saved on our server so you can see it when you sign in.</li>
          <li>The Android app keeps its data on your phone, unless you turn on sync or use shared groups.</li>
          <li>No ads. We don’t sell or rent personal data.</li>
          <li>We never ask for your bank login, and we don’t read your bank account or SMS.</li>
        </List>
      </Section>

      <Section>
        <Heading>2. What we store</Heading>
        <List>
          <li>Account: your email address, name and sign-in details. With Google sign-in, Google shares your basic profile with our sign-in service.</li>
          <li>Your entries: the finance, health, career and workspace records you add on the website or sync from the Android app, and your settings.</li>
          <li>Shared groups: the group, its members, expenses and settlements, visible to the members of that group.</li>
        </List>
      </Section>

      <Section>
        <Heading>3. Where it is and who can read it</Heading>
        <Text>
          Data is stored with Supabase, our hosting provider, in Mumbai (ap-south-1), India, and travels over HTTPS. Database access rules limit each account to its own rows. It is not end-to-end encrypted, so whoever administers the database is technically able to read it.
        </Text>
      </Section>

      <Section>
        <Heading>4. Who else is involved</Heading>
        <List>
          <li>Supabase: hosting and sign-in.</li>
          <li>Google: sign-in, if you choose it, and the fonts this website loads.</li>
          <li>Authorities, only where the law requires it.</li>
        </List>
      </Section>

      <Section>
        <Heading>5. Cookies and browser storage</Heading>
        <Text>
          The website keeps your sign-in session and preferences in your browser’s storage. It loads no advertising or analytics trackers.
        </Text>
      </Section>

      <Section>
        <Heading>6. Keeping and deleting</Heading>
        <Text>
          Your data is kept while your account exists. You can edit and delete entries in the app; deleted entries are marked deleted on the server so that your other devices remove them too. To have your account and all its data erased, email us.
        </Text>
      </Section>

      <Section>
        <Heading>7. Your rights</Heading>
        <Text>
          You can ask for a copy or summary of your data, ask us to correct or erase it, withdraw consent, nominate someone to act for you, and raise a complaint. If our answer does not satisfy you, you can complain to the Data Protection Board of India.
        </Text>
      </Section>

      <Section>
        <Heading>8. Contact</Heading>
        <Text>
          PAOS is published by VMSSU Ventures. Write to vmssuventures@gmail.com with “Privacy” in the subject.
        </Text>
      </Section>
    </div>
  )
}
