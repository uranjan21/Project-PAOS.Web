/*
 * Phone parity (`mobile/src/core/nav/TabBar.tsx`): a full-width bar with a short accent marker on its top
 * line that slides to the active tab. Outside an area it lists Home and the areas; inside one, that
 * area's own tabs (Finance keeps its Add in the middle). Hidden from `md` up, where the sidebar takes over.
 */
import { NavLink, useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Plus, type LucideIcon } from 'lucide-react'
import { focusRing } from '@ledgr/ui'
import { useAdd } from '@ct/finance/paos/add'
import { useWorkspaceConfig } from '@ct/finance/paos/planner'
import { useUIStore } from '@ct/shared/stores/uiStore'
import { useEnabledAreas } from '@ct/shared/hooks/useEnabledAreas'
import { navSections, resolvePath } from '@/config/navigation'

/** The tabs each area shows on the phone, by sub-page key and in its order. */
const AREA_TABS: Record<string, { key: string; label?: string }[]> = {
  finance: [{ key: 'transactions' }, { key: 'stats' }, { key: 'accounts' }, { key: 'plan' }],
  health: [{ key: 'overview' }, { key: 'workouts' }, { key: 'diet' }, { key: 'habits' }],
  career: [{ key: 'overview' }, { key: 'resume' }, { key: 'earnings' }, { key: 'learning' }],
  planner: [{ key: 'overview' }, { key: 'tasks' }, { key: 'projects' }, { key: 'milestones' }, { key: 'goals' }],
}

export const FLOATING_NAV_SPACE = 'calc(68px + env(safe-area-inset-bottom, 0px))'

const Nav = styled.nav<{ $hidden: boolean }>`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: ${({ theme }) => theme.zIndex.sticky};
  display: flex;
  padding: 10px 4px calc(6px + env(safe-area-inset-bottom, 0px));
  background: ${({ theme }) => theme.color.tabBar};
  border-top: 1px solid ${({ theme }) => theme.color.border};

  /* Slides away while the drawer is open so it never overlaps the drawer. */
  opacity: ${({ $hidden }) => ($hidden ? 0 : 1)};
  pointer-events: ${({ $hidden }) => ($hidden ? 'none' : 'auto')};
  transition: opacity 180ms ease;

  @media ${({ theme }) => theme.media.md} {
    display: none;
  }
`

const Marker = styled.span<{ $at: number; $count: number }>`
  position: absolute;
  top: -1px;
  left: 4px;
  width: calc((100% - 8px) / ${({ $count }) => $count});
  transform: translateX(${({ $at }) => $at * 100}%);
  transition: transform 280ms cubic-bezier(0.2, 0, 0, 1);
  pointer-events: none;

  &::before {
    content: '';
    display: block;
    width: 28px;
    height: 3px;
    margin: 0 auto;
    border-radius: 0 0 3px 3px;
    background: ${({ theme }) => theme.color.iconAccent};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const Slot = styled.div`
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  justify-content: center;
`

const Tab = styled(NavLink)`
  flex: 1 1 0;
  min-width: 0;
  min-height: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  text-decoration: none;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: 500;
  color: ${({ theme }) => theme.color.mutedForeground};

  span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &[aria-current='page'] { color: ${({ theme }) => theme.color.foreground}; font-weight: 600; }
  &[aria-current='page'] > svg { color: ${({ theme }) => theme.color.primaryText}; }

  ${focusRing}
`

const Add = styled.button`
  width: 46px;
  height: 46px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.lg};
  display: grid;
  place-items: center;
  background: ${({ theme }) => theme.color.primary};
  background-image: ${({ theme }) => theme.gradient.accent};
  color: ${({ theme }) => theme.color.primaryForeground};
  cursor: pointer;
  ${focusRing}
`

interface Item { to: string; label: string; icon: LucideIcon }

export function BottomNav() {
  const { pathname } = useLocation()
  const drawerOpen = useUIStore((s) => s.sidebarOpen)
  const enabled = useEnabledAreas()
  const { config } = useWorkspaceConfig()
  const add = useAdd()

  const items = navSections(enabled, config).flatMap((s) => (s.label === 'More' ? [] : s.items))
  const current = resolvePath(pathname)
  const area = current?.item.area ? items.find((i) => i.key === current.item.key) : undefined

  const tabs: Item[] = area
    ? (AREA_TABS[area.key] ?? []).flatMap(({ key }) => area.subs?.filter((s) => s.key === key) ?? [])
    : items.map((i) => ({ to: i.to, label: i.label, icon: i.icon }))
  const middle = area?.key === 'finance' ? tabs.length / 2 : -1
  const activeTab = tabs.findIndex((t) => t.to === pathname)
  const count = tabs.length + (middle >= 0 ? 1 : 0)
  const at = activeTab < 0 ? -1 : activeTab + (middle >= 0 && activeTab >= middle ? 1 : 0)

  return (
    <Nav aria-label="Mobile navigation" $hidden={drawerOpen}>
      {at >= 0 && <Marker $at={at} $count={count} aria-hidden />}
      {tabs.map(({ to, label, icon: Icon }, i) => (
        <Slot key={to} style={{ display: 'contents' }}>
          {i === middle && (
            <Slot>
              <Add type="button" aria-label="New transaction" onClick={() => add.open('expense')}><Plus size={22} strokeWidth={2.4} /></Add>
            </Slot>
          )}
          <Tab to={to} end onClick={() => navigator.vibrate?.(8)}>
            <Icon size={21} />
            <span>{label}</span>
          </Tab>
        </Slot>
      ))}
    </Nav>
  )
}
