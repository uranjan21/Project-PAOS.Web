/**
 * Navigation — the single source of truth for Sidebar, BottomNav, ⌘K and the breadcrumbs.
 *
 * It mirrors the phone exactly (docs/product/home-and-app-shell.md): Home (Today), the four areas
 * Finance · Health · Career · Planner with the phone's pages only, then Search and Settings. Web-only
 * destinations were removed on 2026-12-21; do not add one here unless the phone has it too.
 *
 * `area` is the id used by the shared `areas.enabled` setting (synced via `settings.kv`); an area that
 * is switched off is hidden from the sidebar, the palette and the bottom bar.
 */
import { Apple, Archive, ArrowLeftRight, BookOpen, CalendarClock, ChartPie, Dumbbell, FileText, Flag, Flame, FolderKanban, Gauge, HandCoins, HeartPulse, House, IndianRupee, LayoutGrid, ListChecks, Briefcase, Coins, Salad, Scale, Settings, Target, UsersRound, Wallet } from '@ct/shared/icons'
import { Search, type LucideIcon } from 'lucide-react';
import type { DomainKey } from '@ct/shared/theme/ctTheme';
import type { SharedArea } from '@ct/shared/lib/sharedSettings';

export type NavGroup = 'Home' | 'Areas' | 'More';

export interface SubNavItem {
  /** Unique within its parent area. Also the last URL segment, where there is one. */
  key: string;
  label: string;
  icon: LucideIcon;
  /** Absolute route path. */
  to: string;
  /** Hidden when this Workspace option is off (Settings › Workspace). */
  option?: 'goals' | 'milestones';
}

export interface NavItem {
  key: string;
  /** Route path for the item itself — the overview when it has subs. */
  to: string;
  label: string;
  icon: LucideIcon;
  group: NavGroup;
  /** The shared `areas.enabled` id; items without one are always shown. */
  area?: SharedArea;
  /** Domain identity colour key, resolved against `theme.domain` at render time. */
  domain?: DomainKey;
  /** Single-letter `g`-prefix keyboard shortcut, e.g. `g f` for Finance. */
  shortcut?: string;
  /** Opens the command palette instead of navigating (Search). */
  action?: 'search';
  /** Second-level pages, shown under the item (only for the area you are in). */
  subs?: SubNavItem[];
}

export interface NavSection {
  label: NavGroup;
  key: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Home',
    key: 'group-home',
    items: [{ key: 'today', label: 'Home', to: '/app', icon: House, group: 'Home', shortcut: 'd' }],
  },
  {
    label: 'Areas',
    key: 'group-areas',
    items: [
      {
        key: 'finance', label: 'Finance', to: '/app/finance', icon: Coins, group: 'Areas',
        area: 'money', domain: 'finance', shortcut: 'f',
        subs: [
          { key: 'overview',     label: 'Overview',         icon: LayoutGrid,     to: '/app/finance' },
          { key: 'transactions', label: 'Transactions',     icon: ArrowLeftRight, to: '/app/finance/transactions' },
          { key: 'stats',        label: 'Stats',            icon: ChartPie,       to: '/app/finance/stats' },
          { key: 'accounts',     label: 'Accounts',         icon: Wallet,         to: '/app/finance/accounts' },
          { key: 'people',       label: 'Lent & borrowed',  icon: HandCoins,      to: '/app/finance/people' },
          { key: 'groups',       label: 'Split groups',     icon: UsersRound,     to: '/app/finance/groups' },
          { key: 'plan',         label: 'Budgets',          icon: Gauge,          to: '/app/finance/plan' },
          { key: 'bills',        label: 'Bills & EMIs',     icon: CalendarClock,  to: '/app/finance/bills' },
          { key: 'goals',        label: 'Goals',            icon: Target,         to: '/app/finance/goals' },
          { key: 'more',         label: 'Finance settings', icon: Settings,       to: '/app/finance/more' },
        ],
      },
      {
        key: 'health', label: 'Health', to: '/app/health', icon: HeartPulse, group: 'Areas',
        area: 'health', domain: 'health', shortcut: 'h',
        subs: [
          { key: 'overview',  label: 'Overview',  icon: LayoutGrid, to: '/app/health' },
          { key: 'workouts',  label: 'Workouts',  icon: Dumbbell,   to: '/app/health/workouts' },
          { key: 'diet',      label: 'Diet',      icon: Salad,      to: '/app/health/diet' },
          { key: 'habits',    label: 'Habits',    icon: Flame,      to: '/app/health/habits' },
          { key: 'body',      label: 'Body',      icon: Scale,      to: '/app/health/body' },
          { key: 'exercises', label: 'Exercises', icon: Dumbbell,   to: '/app/health/exercises' },
          { key: 'foods',     label: 'Foods',     icon: Apple,      to: '/app/health/foods' },
        ],
      },
      {
        key: 'career', label: 'Career', to: '/app/career', icon: Briefcase, group: 'Areas',
        area: 'career', domain: 'career', shortcut: 'r',
        subs: [
          { key: 'overview', label: 'Overview', icon: LayoutGrid,  to: '/app/career' },
          { key: 'resume',   label: 'Resume',   icon: FileText,    to: '/app/career/resume' },
          { key: 'earnings', label: 'Earnings', icon: IndianRupee, to: '/app/career/earnings' },
          { key: 'learning', label: 'Learning', icon: BookOpen,    to: '/app/career/learning' },
        ],
      },
      {
        key: 'planner', label: 'Workspace', to: '/app/workspace', icon: ListChecks, group: 'Areas',
        area: 'planner', shortcut: 'p',
        subs: [
          { key: 'overview',   label: 'Overview',   icon: LayoutGrid,   to: '/app/workspace' },
          { key: 'tasks',      label: 'Tasks',      icon: ListChecks,   to: '/app/workspace/tasks' },
          { key: 'projects',   label: 'Projects',   icon: FolderKanban, to: '/app/workspace/projects' },
          { key: 'milestones', label: 'Milestones', icon: Flag,         to: '/app/workspace/milestones', option: 'milestones' },
          { key: 'goals',      label: 'Goals',      icon: Target,       to: '/app/workspace/goals', option: 'goals' },
          { key: 'archive',    label: 'Archive',    icon: Archive,      to: '/app/workspace/archive' },
        ],
      },
    ],
  },
  {
    label: 'More',
    key: 'group-more',
    items: [
      { key: 'search',   label: 'Search',   to: '/app', icon: Search,   group: 'More', action: 'search', shortcut: '/' },
      { key: 'settings', label: 'Settings', to: '/app/settings', icon: Settings, group: 'More', shortcut: 's' },
    ],
  },
];

/** Every item, flattened out of the tree. */
export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export type NavOptions = Record<NonNullable<SubNavItem['option']>, boolean>;

/** Sections with the areas that are switched off filtered out. `enabled` omitted = everything. */
export function navSections(enabled?: readonly SharedArea[], options?: NavOptions): NavSection[] {
  return NAV_SECTIONS
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.area || !enabled || enabled.includes(i.area)).map((i) => (i.subs ? { ...i, subs: i.subs.filter((x) => !x.option || !options || options[x.option]) } : i)) }))
    .filter((s) => s.items.length > 0);
}

/** `g`-prefix goto map: letter -> path (Search opens the palette, so it is not a route). */
export const GOTO_SHORTCUTS: Record<string, string> = Object.fromEntries(
  NAV_ITEMS.filter((i) => i.shortcut && !i.action).map((i) => [i.shortcut as string, i.to]),
);

/** Every addressable destination as a flat list — what ⌘K indexes. */
export interface Destination {
  path: string;
  /** "Finance" for a sub-page, undefined for a standalone item. */
  area?: string;
  areaId?: SharedArea;
  label: string;
  icon: LucideIcon;
  option?: SubNavItem['option'];
}

export const DESTINATIONS: Destination[] = NAV_ITEMS.filter((i) => !i.action).flatMap((item) =>
  item.subs
    ? item.subs.map((sub) => ({ path: sub.to, area: item.label, areaId: item.area, label: sub.label, icon: sub.icon, option: sub.option }))
    : [{ path: item.to, areaId: item.area, label: item.label, icon: item.icon }],
);

/**
 * Resolve a pathname to its place in the tree. Longest-prefix match, so
 * `/app/finance/transactions` beats `/app/finance` and `/app` never swallows everything.
 */
export function resolvePath(pathname: string): { item: NavItem; sub?: SubNavItem } | undefined {
  let best: { item: NavItem; sub?: SubNavItem; len: number } | undefined;
  const consider = (len: number, item: NavItem, sub?: SubNavItem) => {
    if (!best || len > best.len) best = { item, sub, len };
  };

  for (const item of NAV_ITEMS) {
    if (item.action) continue;
    for (const sub of item.subs ?? []) {
      if (sub.to === pathname) consider(sub.to.length, item, sub);
    }
    if (item.to === pathname) {
      // An area whose own path equals one of its subs' resolves to that sub (Overview).
      consider(item.to.length, item, item.subs?.find((s) => s.to === pathname));
    }
    // Deeper unlisted paths (e.g. /app/settings/security) still belong to the item.
    if (item.to !== '/app' && pathname.startsWith(`${item.to}/`)) consider(item.to.length, item);
  }

  return best ? { item: best.item, sub: best.sub } : undefined;
}

/** Breadcrumb labels for every known path. */
export const PAGE_NAMES: Record<string, string> = {
  ...Object.fromEntries(NAV_ITEMS.filter((i) => !i.action).map((i) => [i.to, i.label])),
  ...Object.fromEntries(DESTINATIONS.map((d) => [d.path, d.label])),
};
