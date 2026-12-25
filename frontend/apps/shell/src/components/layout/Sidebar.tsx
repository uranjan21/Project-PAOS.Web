/**
 * The global sidebar. Mirrors the phone: Today, the areas that are switched on (Settings › Areas), then
 * Search and Settings. Only the area you are in shows its pages; the chevron opens or closes any area.
 * Theme, search and the account menu live in the top bar, so nothing is repeated down here.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from 'styled-components'
import { useUIStore } from '@ct/shared/stores/uiStore'
import { useWorkspaceConfig } from '@ct/finance/paos/planner'
import { navSections, resolvePath, type NavItem, type SubNavItem } from '@/config/navigation'
import { useEnabledAreas } from '@ct/shared/hooks/useEnabledAreas'
import { useNavLive, type Badge } from './useNavLive'
import { Tooltip, focusRing, PaosLogo, useDragAway } from '@ledgr/ui'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { useAuthStore } from '@ct/shared/stores/authStore'
import { useAdd } from '@ct/finance/paos/add'
import styled, { css } from 'styled-components'
import { SIDEBAR_NAV_WIDTH, SIDEBAR_NAV_COLLAPSED_WIDTH } from '@ct/shared/theme/layout'

const SidebarRoot = styled.aside<{ $collapsed: boolean; $mobileOpen?: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  width: ${({ $collapsed }) => ($collapsed ? SIDEBAR_NAV_COLLAPSED_WIDTH : SIDEBAR_NAV_WIDTH)};
  height: 100vh;
  flex-shrink: 0;
  /*
   * Chrome tokens, not hand-rolled rgba. theme.chrome follows the active mode
   * as of 2026-08-01 — the sidebar used to be hardcoded near-black in both
   * modes, which the redesign drops in favour of a light sidebar in light mode.
   */
  background: ${({ theme }) => theme.color.card};
  backdrop-filter: ${({ theme }) => theme.chrome.filter};
  -webkit-backdrop-filter: ${({ theme }) => theme.chrome.filter};
  border-right: 1px solid ${({ theme }) => theme.chrome.border};
  box-shadow: ${({ theme }) =>
    theme.chrome.hi === 'none'
      ? theme.chrome.edge
      : `${theme.chrome.hi}, ${theme.chrome.edge}`};
  transition: width 220ms cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 30;

  @media ${({ theme }) => theme.media.belowMd} {
    position: fixed;
    top: 0;
    left: 0;
    height: 100dvh;
    width: ${SIDEBAR_NAV_WIDTH} !important;
    z-index: 200;
    transform: ${({ $mobileOpen }) => $mobileOpen ? 'translateX(0)' : 'translateX(-100%)'};
    transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1), width 0ms;
    /* Sideways drags close the drawer; the solid shadow is a skirt behind the edge it is pulled from. */
    &, & > * { touch-action: pan-y; }
    ${({ $mobileOpen, theme }) => $mobileOpen && `box-shadow: -32px 0 0 0 ${theme.color.card};`}
    display: flex;
  }
`

const ToggleButton = styled.button<{ $collapsed: boolean }>`
  position: absolute;
  top: 1.25rem;
  right: -13px;
  z-index: 20;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.chrome.border};
  color: ${({ theme }) => theme.color.foreground};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: ${({ theme }) => theme.elevation[2]};
  transition: background-color 150ms, border-color 150ms, transform 150ms;

  &:hover {
    background: ${({ theme }) => theme.color.accent};
    color: ${({ theme }) => theme.color.accentForeground};
    border-color: ${({ theme }) => theme.color.accent};
    transform: scale(1.08);
  }

  & > svg {
    width: 13px;
    height: 13px;
    transform: ${({ $collapsed }) => $collapsed ? 'rotate(180deg)' : 'none'};
    transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  ${focusRing}

  @media ${({ theme }) => theme.media.belowMd} {
    display: none;
  }
`

const BrandPanel = styled.div<{ $collapsed: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme, $collapsed }) => $collapsed ? 0 : theme.spacing[3]};
  padding: ${({ theme, $collapsed }) => $collapsed ? `${theme.spacing[4]} ${theme.spacing[2]}` : `${theme.spacing[4]} ${theme.spacing[4]}`};
  border-bottom: 1px solid ${({ theme }) => theme.chrome.border};
  min-height: 68px;
  position: relative;
  z-index: 2;
  justify-content: ${({ $collapsed }) => $collapsed ? 'center' : 'flex-start'};
`

/*
 * 2026-12-21: the PAOS leaf logo is back beside the wordmark (owner request, matches the phone).
 * History: the logo mark was GONE (2026-08-06, Utsav's call). It had already been stripped
 * to a flat accent chip on 2026-08-05 for being the loudest thing in the
 * sidebar; the chip was still a solid accent square sitting above every nav row
 * and setting the contrast ceiling for all of them. The wordmark stays — that
 * is the product's name, which the collapsed rail drops along with every other
 * label; the leaf stays in the collapsed rail.
 */
const BrandText = styled.div<{ $collapsed: boolean }>`
  display: flex;
  flex-direction: column;
  opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
  transition: opacity 180ms ease;
  white-space: nowrap;
  overflow: hidden;
  width: ${({ $collapsed }) => $collapsed ? 0 : 'auto'};

  .name {
    font-family: ${({ theme }) => theme.typography.fontFamily.display};
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: ${({ theme }) => theme.color.foreground};

    .accent {
      color: ${({ theme }) => theme.color.accent};
    }
  }
`

const NavList = styled.nav`
  flex: 1;
  overflow-y: auto;
  /*
   * scrollbar-width alone leaves the COLOUR to the browser, which paints a
   * near-white track down the sidebar edge in dark mode — the brightest thing
   * on the screen, against a soft palette. Pin both.
   * (No backticks in this comment: it lives inside a template literal.)
   */
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.chrome.borderStrong} transparent;
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[2]}`};
  display: flex;
  flex-direction: column;
  /*
   * 12px, not 16. Five groups × 15 rows overflow a 720px viewport either way,
   * so the gap is spent on separating groups only as much as the uppercase
   * headings already do — every extra pixel here is a row pushed off-screen.
   */
  gap: ${({ theme }) => theme.spacing[3]};
  position: relative;
  z-index: 2;
`

const NavGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`

/**
 * A GROUP HEADING IS NOT A BUTTON.
 *
 * It used to be one — a `<button>` that collapsed the section — and that is
 * exactly what let the tree render as seven sibling accordions with no visible
 * grouping. A heading labels; the rows below it are the targets. Collapsing
 * now belongs to the three areas that actually branch, where it earns its keep.
 *
 * On the collapsed rail the label cannot be read, so it degrades to a hairline
 * separator rather than clipped text.
 */
const GroupHeading = styled.div<{ $collapsed: boolean }>`
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: ${({ theme }) => theme.color.mutedForeground};
  padding: ${({ theme }) => `${theme.spacing[1]} ${theme.spacing[3]}`};
  margin-bottom: 2px;
  user-select: none;

  ${({ $collapsed, theme }) => $collapsed && css`
    padding: 0;
    margin: ${theme.spacing[2]} auto;
    width: 24px;
    height: 1px;
    background: ${theme.chrome.border};
    color: transparent;
    overflow: hidden;
  `}
`

/** A live figure at the right of a row (owed, budget used, bills to confirm). */
const RowBadge = styled.span<{ $tone?: Badge['tone'] }>`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: 500;
  white-space: nowrap;
  color: ${({ theme, $tone }) => ($tone === 'danger' ? theme.color.destructive : $tone === 'good' ? theme.color.success : theme.color.mutedForeground)};
  [data-active='true'] > & { color: inherit; }
`

/** Drawer-only parts (phone `core/nav/DrawerContent`): profile, search, live lines and Add. The desktop sidebar has these in its top bar. */
const DrawerOnly = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[3]} 0`};
  @media ${({ theme }) => theme.media.md} { display: none; }
`

const DrawerRow = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  width: 100%;
  min-height: 44px;
  padding: ${({ theme }) => `0 ${theme.spacing[3]}`};
  border: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  background: transparent;
  color: ${({ theme }) => theme.color.foreground};
  font: inherit;
  text-align: left;
  cursor: pointer;
  .who { display: flex; flex-direction: column; min-width: 0; }
  .who b, .who small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who small { color: ${({ theme }) => theme.color.mutedForeground}; }
  ${focusRing}
`

const Avatar = styled.span`
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 9999px;
  display: grid;
  place-items: center;
  background: ${({ theme }) => theme.color.sage};
  color: ${({ theme }) => theme.color.sageText};
  font-weight: 600;
`

const SearchRow = styled(DrawerRow)`
  background: ${({ theme }) => theme.color.muted};
  color: ${({ theme }) => theme.color.mutedForeground};
`

const AddRow = styled(DrawerRow)`
  justify-content: center;
  background: ${({ theme }) => theme.color.primary};
  background-image: ${({ theme }) => theme.gradient.accent};
  color: ${({ theme }) => theme.color.primaryForeground};
  font-weight: 600;
`

const LiveLine = styled(RowBadge)`
  margin-right: ${({ theme }) => theme.spacing[1]};
  @media ${({ theme }) => theme.media.md} { display: none; }
`

const RowWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`

const DesktopRow = styled(RowWrapper)`
  display: none;
  @media ${({ theme }) => theme.media.md} { display: flex; }
`

/**
 * One navigable row — an area, a leaf destination, or a sub-page.
 *
 * The active treatment is domain-coloured rather than accent-coloured: a
 * Finance row stays gold and a Health row stays green wherever it appears,
 * which is what makes a tree of this size scannable. `$color` comes from
 * `theme.domain[item.domain]`, or the muted foreground for areas with none.
 *
 * The 08-01 version painted the active row with a gradient wash, a tinted
 * border AND a coloured drop shadow — three signals for one bit of state, and
 * the shadow bled onto the neighbouring row. It is a flat tinted fill now,
 * plus the rail indicator on sub-rows: legible at a glance, and it stays
 * inside its own box.
 */
const NavRow = styled(NavLink)<{
  $collapsed: boolean
  $color: string
  $active: boolean
  $sub?: boolean
  $hasChevron?: boolean
}>`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  /*
   * Both levels sit at the same 31px row height. A taller parent row was the
   * obvious way to signal hierarchy, but it cost 4px × 15 rows of vertical
   * budget in a column that already overflows; the indent, the rail and the
   * weight difference carry the hierarchy on their own.
   */
  padding: ${({ theme }) => `${theme.spacing[1.5]} ${theme.spacing[2.5]}`};
  padding-right: ${({ theme, $hasChevron }) => ($hasChevron ? theme.spacing[7] : theme.spacing[2.5])};
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: ${({ theme }) => theme.typography.role['body-m'].size};
  font-weight: ${({ $sub }) => ($sub ? 400 : 500)};
  color: ${({ theme }) => theme.chrome.fgMuted};
  text-decoration: none;
  transition: background 140ms, color 140ms;
  position: relative;

  ${({ $collapsed, theme }) => $collapsed && css`
    justify-content: center;
    padding: ${theme.spacing[2.5]} 0;
  `}

  & > svg {
    width: ${({ $sub }) => ($sub ? '15px' : '16px')};
    height: ${({ $sub }) => ($sub ? '15px' : '16px')};
    flex-shrink: 0;
    color: ${({ theme }) => theme.chrome.fgMuted};
    transition: color 140ms;
  }

  .label {
    white-space: nowrap;
    opacity: ${({ $collapsed }) => $collapsed ? 0 : 1};
    transition: opacity 180ms ease;
    overflow: hidden;
    text-overflow: ellipsis;
    width: ${({ $collapsed }) => $collapsed ? 0 : 'auto'};
    flex: 1;
  }

  &:hover {
    background: ${({ theme }) => theme.chrome.ctl};
    color: ${({ theme }) => theme.chrome.fg};
  }

  ${focusRing}

  /*
   * Active state comes from the $active prop, NOT react-router's own .active
   * class. Two reasons: NavLink's matching is prefix-based, so /app and
   * /app/finance would both light up on /app/finance/investments; and
   * styled(NavLink) discards a function-valued className, so the usual escape
   * hatch of passing a className callback silently does nothing.
   */
  ${({ $active, $color, theme }) => $active && css`
    background: ${theme.color.primaryDeep};
    color: ${theme.color.heroForeground};
    font-weight: 600;

    & > svg {
      color: ${theme.color.heroForeground};
    }
  `}
`

/**
 * The parent of an open branch is emphasised but NOT filled. It is context for
 * the highlighted child; painting both at full strength reads as two current
 * pages.
 */
const AreaRow = styled(NavRow)<{ $open: boolean }>`
  ${({ $open, $active, theme }) => $open && !$active && css`
    color: ${theme.chrome.fg};
    font-weight: 600;
  `}

  & > svg {
    color: ${({ theme, $open, $color }) => ($open ? $color : theme.chrome.fgMuted)};
  }
`

/** The active bar drawn on the sub-page rail, in the area's domain colour. */
const RowIndicator = styled.span<{ $color: string; $active: boolean }>`
  position: absolute;
  left: -13px;
  top: 6px;
  bottom: 6px;
  width: 2px;
  border-radius: 1px;
  background: ${({ $active, $color }) => ($active ? $color : 'transparent')};
  transition: background 140ms;
`

/**
 * The expander is a separate hit target from the row, so clicking "Finance"
 * goes to Finance and clicking the chevron only opens the branch. One control
 * doing both would make the label a coin toss.
 */
const Chevron = styled.button<{ $open: boolean }>`
  position: absolute;
  right: 4px;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  border-radius: ${({ theme }) => theme.radii.sm};
  color: ${({ theme }) => theme.color.mutedForeground};
  cursor: pointer;
  transition: background-color 140ms, color 140ms;
  /* A small glyph with a full-height target. */
  &::before { content: ''; position: absolute; inset: -6px -4px -6px -8px; }

  &:hover {
    background: ${({ theme }) => theme.chrome.ctl};
    color: ${({ theme }) => theme.chrome.fg};
  }

  ${focusRing}

  & > svg {
    width: 13px;
    height: 13px;
    transform: ${({ $open }) => ($open ? 'rotate(90deg)' : 'none')};
    transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
  }
`

/**
 * Sub-pages sit inside a hairline rail, indented from the area row. The rail
 * is what makes the second level legible without a second indent step — each
 * row's active indicator is a bar drawn ON the rail (see `RowIndicator`).
 *
 * `max-height` is computed from the row count rather than a fixed ceiling: the
 * old 600px constant meant every branch animated at a different apparent speed
 * depending on how many rows it held.
 */
const SubList = styled.div<{ $open: boolean; $count: number }>`
  display: flex;
  flex-direction: column;
  gap: 1px;
  overflow: hidden;
  max-height: ${({ $open, $count }) => ($open ? `${$count * 34 + 8}px` : '0px')};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  /* Shut branches leave the tab order too. */
  visibility: ${({ $open }) => ($open ? 'visible' : 'hidden')};
  transition: max-height 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 160ms ease, visibility 0s linear ${({ $open }) => ($open ? '0ms' : '220ms')};

  margin: 2px 0 ${({ theme }) => theme.spacing[1]} ${({ theme }) => theme.spacing[4]};
  padding-left: ${({ theme }) => theme.spacing[3]};
  border-left: 1px solid ${({ theme }) => theme.chrome.border};
`

const TooltipShortcut = styled.span`
  font-size: 9px;
  font-weight: 700;
  padding: ${({ theme }) => `${theme.spacing[0.5]} ${theme.spacing[1.5]}`};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: color-mix(in srgb, ${({ theme }) => theme.color.accent} 18%, transparent);
  color: ${({ theme }) => theme.color.accent};
  text-transform: uppercase;
  letter-spacing: 0.05em;
`

const TooltipBody = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
`

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { sidebarOpen, setSidebarOpen, setCmdPaletteOpen } = useUIStore()
  const root = useRef<HTMLElement>(null)
  useDragAway(root, { edge: 'left', enabled: sidebarOpen, onDismiss: () => setSidebarOpen(false) })
  // Hand the drawer back to its own transition, from wherever the finger left it.
  useLayoutEffect(() => { if (root.current) { root.current.style.transition = ''; root.current.style.transform = '' } }, [sidebarOpen])
  const styledTheme = useTheme()
  const { pathname } = useLocation()
  const enabled = useEnabledAreas()
  const { badges, lines } = useNavLive()
  const user = useAuthStore((s) => s.user)
  const add = useAdd()
  const navigate = useNavigate()
  const fromDrawer = (then: () => void) => () => { setSidebarOpen(false); then() }
  const { config } = useWorkspaceConfig()
  const sections = useMemo(() => navSections(enabled, config), [enabled, config.goals, config.milestones]) // eslint-disable-line react-hooks/exhaustive-deps

  // Longest-prefix match, so /app/finance/transactions highlights that row and
  // not Finance's Overview (whose path is the bare /app/finance).
  const current = resolvePath(pathname)
  const activeItemKey = current?.item.key

  /* Only the area you are in is open by default. The chevron overrides that for one area at a time and
     the override is dropped as soon as you move to another area, so the sidebar stays short. */
  const [manual, setManual] = useState<{ key: string; open: boolean } | null>(null)
  useEffect(() => { setManual(null) }, [activeItemKey])
  const isOpen = (item: NavItem) => (manual?.key === item.key ? manual.open : item.key === activeItemKey)

  // Keep the current row in view on navigation.
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    navRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [pathname])

  const colorFor = (item: NavItem) =>
    item.domain ? styledTheme.domain[item.domain] : styledTheme.chrome.fgMuted

  const tooltipFor = (label: string, shortcut?: string) => (
    <TooltipBody>
      <span>{label}</span>
      {shortcut && <TooltipShortcut>g {shortcut}</TooltipShortcut>}
    </TooltipBody>
  )

  const renderSub = (item: NavItem, sub: SubNavItem) => {
    const Icon = sub.icon
    const color = colorFor(item)
    const active = current?.item.key === item.key && current?.sub?.key === sub.key
    return (
      <RowWrapper key={`${item.key}:${sub.key}`}>
        <RowIndicator $color={color} $active={active} />
        <NavRow to={sub.to} $collapsed={false} $color={color} $active={active} $sub data-active={active}>
          <Icon />
          <span className="label">{sub.label}</span>
          {item.key === 'finance' && badges[sub.key] && <RowBadge $tone={badges[sub.key]!.tone}>{badges[sub.key]!.text}</RowBadge>}
        </NavRow>
      </RowWrapper>
    )
  }

  const renderItem = (item: NavItem) => {
    const Icon = item.icon
    const color = colorFor(item)

    if (item.action === 'search') {
      return (
        <DesktopRow key={item.key}>
          <Tooltip side="right" disabled={!collapsed} content={tooltipFor(item.label)}>
            <NavRow
              as="button"
              type="button"
              to="#"
              onClick={() => setCmdPaletteOpen(true)}
              $collapsed={collapsed}
              $color={color}
              $active={false}
              style={{ background: 'transparent', border: 0, font: 'inherit', cursor: 'pointer', textAlign: 'left' }}
            >
              <Icon />
              <span className="label">{item.label}</span>
            </NavRow>
          </Tooltip>
        </DesktopRow>
      )
    }

    const branches = !!item.subs?.length
    const open = branches && !collapsed && isOpen(item)
    // An expanded area is "active" only on its own page with no sub resolved; the visible child carries it otherwise.
    const inThisArea = current?.item.key === item.key
    const active = branches && !collapsed ? inThisArea && !current?.sub : inThisArea

    return (
      <div key={item.key}>
        <RowWrapper>
          <Tooltip side="right" disabled={!collapsed} content={tooltipFor(item.label, item.shortcut)}>
            {branches ? (
              <AreaRow to={item.to} $collapsed={collapsed} $color={color} $active={active} $open={open} $hasChevron={!collapsed} data-active={active}>
                <Icon />
                <span className="label">{item.label}</span>
                {lines[item.key] && <LiveLine>{lines[item.key]}</LiveLine>}
              </AreaRow>
            ) : (
              <NavRow to={item.to} end $collapsed={collapsed} $color={color} $active={active} data-active={active}>
                <Icon />
                <span className="label">{item.label}</span>
              </NavRow>
            )}
          </Tooltip>

          {branches && !collapsed && (
            <Chevron
              type="button"
              $open={open}
              onClick={() => setManual({ key: item.key, open: !open })}
              aria-expanded={open}
              aria-label={`${open ? 'Collapse' : 'Expand'} ${item.label}`}
            >
              <ChevronRight />
            </Chevron>
          )}
        </RowWrapper>

        {branches && !collapsed && (
          <SubList $open={open} $count={item.subs!.length} aria-hidden={!open}>
            {item.subs!.map((sub) => renderSub(item, sub))}
          </SubList>
        )}
      </div>
    )
  }

  return (
    <SidebarRoot ref={root} $collapsed={collapsed} $mobileOpen={sidebarOpen}>
      <ToggleButton
        $collapsed={collapsed}
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <ChevronLeft />
      </ToggleButton>

      <BrandPanel $collapsed={collapsed}>
        <PaosLogo size={30} />
        <BrandText $collapsed={collapsed}>
          <span className="name">PAOS</span>
        </BrandText>
      </BrandPanel>

      <DrawerOnly>
        <DrawerRow type="button" onClick={fromDrawer(() => navigate('/app/settings'))} aria-label="Profile and settings">
          <Avatar aria-hidden>{(user?.name || user?.email || 'P').charAt(0).toUpperCase()}</Avatar>
          <span className="who"><b>{user?.name || 'Your profile'}</b><small>{user?.email}</small></span>
        </DrawerRow>
        <SearchRow type="button" onClick={fromDrawer(() => setCmdPaletteOpen(true))}><Search size={16} />Search</SearchRow>
      </DrawerOnly>

      <NavList ref={navRef} aria-label="Main navigation">
        {sections.map((section) => (
          <NavGroup key={section.key}>
            <GroupHeading $collapsed={collapsed} aria-hidden={collapsed}>
              {section.label}
            </GroupHeading>
            {section.items.map(renderItem)}
          </NavGroup>
        ))}
      </NavList>

      <DrawerOnly style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
        <AddRow type="button" onClick={fromDrawer(() => add.open())}><Plus size={18} />Add</AddRow>
      </DrawerOnly>
    </SidebarRoot>
  )
}
