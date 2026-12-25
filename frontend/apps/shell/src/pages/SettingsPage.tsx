import { LayoutGrid, LifeBuoy, ListChecks, Palette, Settings, Shield, UserRound } from '@ct/shared/icons'
import { AreaSettingsPage } from '@ct/shared/components/layout/AreaSettingsPage'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { useAreaSection } from '@ct/shared/hooks/useAreaSection'
import { AppearanceSection } from './settings/sections/AppearanceSection'
import { ProfileModules } from './settings/sections/ProfileModules'
import { SecurityModules } from './settings/sections/SecurityModules'
import { PhoneSyncModules } from './settings/sections/PhoneSyncModules'
import { WorkspaceSettingsModules } from './settings/sections/WorkspaceSettingsModules'

const Links = styled.nav`
  display:flex;flex-direction:column;max-width:880px;background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};
  border-radius:${({ theme }) => theme.radii.lg};padding:0 ${({ theme }) => theme.spacing[4]};
  a{display:flex;align-items:center;min-height:48px;color:inherit;text-decoration:none;font-weight:600;border-bottom:1px solid ${({ theme }) => theme.color.subtle};}
  a:last-child{border-bottom:0;} a:hover{color:${({ theme }) => theme.color.primaryText};}
`
const HelpLinks = () => (
  <Links aria-label="Help and legal">
    <Link to="/support">Report a problem or an idea</Link>
    <Link to="/privacy-policy">Privacy policy</Link>
    <Link to="/terms-of-service">Terms of service</Link>
  </Links>
)

/**
 * Settings: the phone's grouping (General, Account and privacy, Help). Areas, Workspace, name and theme are
 * shared through `settings.kv`; colour and text size stay in this browser. Notifications, Connections and
 * AI & knowledge were web-only and were removed on 2026-12-21; their old URLs land on Profile.
 */
export function SettingsPage() {
  const navigate = useNavigate()

  const section = useAreaSection('/app/settings', 'profile', {
    general: 'profile', account: 'profile', shortcuts: 'profile', status: 'profile', admin: 'profile',
    notifications: 'profile', briefing: 'profile', automations: 'profile',
    connections: 'profile', ai: 'profile', 'ai-config': 'profile', knowledge: 'profile',
    billing: 'profile', 'ai-usage': 'profile', plan: 'profile',
  })

  // The phone's groups (Settings home), minus what only exists on a phone.
  const groups = [
    {
      label: 'General',
      items: [
        { key: 'appearance', label: 'Appearance', icon: <Palette size={15} />, content: <AppearanceSection /> },
        { key: 'phone', label: 'Areas', icon: <LayoutGrid size={15} />, content: <PhoneSyncModules /> },
        { key: 'workspace', label: 'Workspace', icon: <ListChecks size={15} />, content: <WorkspaceSettingsModules /> },
      ],
    },
    {
      label: 'Account and privacy',
      items: [
        { key: 'profile', label: 'Profile', icon: <UserRound size={15} />, content: <ProfileModules /> },
        { key: 'security', label: 'Account & privacy', icon: <Shield size={15} />, content: <SecurityModules /> },
      ],
    },
    {
      label: 'Help',
      items: [{ key: 'help', label: 'Help & legal', icon: <LifeBuoy size={15} />, content: <HelpLinks /> }],
    },
  ]

  return (
    <AreaSettingsPage
      icon={<Settings />}
      eyebrow="System"
      title="Settings"
      subtitle="Profile, areas and appearance, shared with the phone."
      groups={groups}
      activeKey={section}
      onSelect={(key) => navigate(key === 'profile' ? '/app/settings' : `/app/settings/${key}`)}
    />
  )
}
