# PAOS Web UI kit (`@ledgr/ui`) — reference (2026-12-22)

**Web is designed for desktop (owner, 2026-12-22):** take the phone's brand, icons, themes and features, not its layouts, navigation or screen composition. The web app shares the phone's look. Source of truth: `Project-PAOS/mobile/src/theme/**`, `mobile/src/ui/**`, `docs/design/style-brief.md`, `docs/design/finora-style.html`, `docs/PAOS.md` §4. Kit: `frontend/packages/ui/src`. After editing, rebuild: `pnpm --filter @ledgr/ui build` (if pnpm's dependency check stalls, run `./node_modules/.bin/tsup` inside `packages/ui`), then `pnpm exec tsc --noEmit` in `apps/shell`. Visual check: the real pages in light, dark, desktop and 390px. The kit gallery page (`/app/design/kit`) was removed on 2026-12-21 with the other dev-only pages; a copy of the last version is kept outside the repo in the 2026-12-21 cleanup session's scratchpad only, so restore it from there if a gallery is needed again.

**Look in one line:** cream page, hairline cream cards (no shadows, no glass), deep-green hero card with gold actions, rounded everything, Inter, uppercase tracked eyebrows, semibold section titles with a green "See all ›", sage/gold-soft pills, soft landscape scenes only in empty states.

## 1. Token map (web ↔ phone)
| Web (`theme.*`) | Phone (`t.*`) | Notes |
|---|---|---|
| `color.background / card / muted / subtle` | `background / card / muted / subtle` | page / cream card / quiet panel / hairline-rail |
| `color.border`, `color.input` | `border`, `input` | hairlines; `input` = control outline |
| `color.primary`, `primaryForeground`, `primaryText` | `primary`, `primaryForeground`, `primaryText` | `primaryText` = deep green (light) / gold (dark) for TEXT |
| `color.accent`, `accentText`, `goldSoft`, `warningText` | `accent`, `goldSoft` … | gold; `goldSoft` = warning pill fill |
| `color.sage`, `sageText` | `sage`, `sageText` | positive pills, segmented tracks, skeletons, secondary buttons |
| `color.primaryDeep`, `heroEnd`, `heroForeground`, `heroMuted`, `gradient.hero` | same | hero card |
| `color.sheet` | `sheet` | opaque overlay surface (Dialog, Sheet, Popover, Menu) |
| `color.tabBar` | `tabBar` | mobile bottom bar |
| `color.iconAccent` (CSS `--icon-accent`) | `iconAccent` | icon detail colour, butterfly upper wings, nav markers |
| `radii.xs 6 / sm 8 / md 12 / lg 16 / xl 20 / 2xl 24 / full` | same | buttons+inputs md, cards lg, hero/sheets xl, pills/round full |
| `typography.fontFamily.sans` = Inter; sizes `xs10 sm11 base13 md14 lg15 xl18 3xl24` | Inter | 4pt `spacing` grid |
| `elevation 0–2` = none; `3–5` soft drop | overlays only | only overlays (menu, toast, dialog) get a shadow |
| `glass.*`, `surface.*`, `chrome.*` | — | legacy names kept; every value is flat now |

Palettes: `packages/shared/src/theme/palettes.ts` mirrors the phone's `colorsFor`: Forest (`teal`, default), Ocean, Plum, Graphite, each light and dark (charcoal). Theme is auto, light or dark, plus a text size; both live in `useUIStore`. Never hardcode hex or px outside the scale; read tokens via `theme`.

**Icons:** PAOS's own duotone set is `packages/shared/src/icons` (port of `mobile/src/ui/icons`); Lucide is only for plain controls (chevrons, close, plus).

## 2. Components (all from `@ledgr/ui`)
**Primitives**
- `Button` — `variant` primary (gold) | secondary (sage) | outline | ghost | destructive | link; `size` sm|md|lg|icon; `loading` (automatic when `onClick` returns a promise, or while the surrounding form saves; blocks a second press at once, spinner after 200ms), `startIcon`, `endIcon`, `fullWidth`, `onHero` (on the green card), `href`/`to`/`as`. One primary per view.
- `IconButton` — round; `aria-label` required; `size`, `variant`, `tone`.
- `Input`, `Textarea`, `Select` (+`SelectItem`) — radius md, `input` outline; `invalid`, `startAdornment`/`endAdornment`, `fullWidth`. Always pair with `Label`. `Select` adds a filter box from 9 options.
- `Card` — `variant` flat (default) | hero | sage (+ legacy names → flat); `title`, `subtitle`, `icon`, `action`, `size` sm|md|lg|none. Max one `hero` per screen.
- `Badge` (`tone`, `dot`, `outline`), `Chip` (`label`, `icon`, `selected`), `IconTile` (`color`, `variant` soft|solid, `size`), `ProgressBar` (`value` 0–1, `color`, `overColor`, `marker`, `height`), `Avatar`, `Separator`, `Stack`, `Spinner`, `PaosLogo` (butterfly; `LeafMark` is the old export name for the same mark, and the wing paths and `wingShades` are exported for drawing it elsewhere).
- `Switch` — pill track (off = `subtle`, on = `primary`), flat thumb, `size`. `Checkbox` — square radius xs, `indeterminate`. **`Radio`** (new) — round, share `name`.

**Overlays** (opaque `color.sheet`, hairline, soft drop; no blur)
- `Dialog` (+`DialogFooter`, radius xl, no header rule; `title`, `description`, `icon`, `eyebrow`, `steps`, `size`), `ConfirmDialog`.
- `Sheet` — `side` right|left|top|bottom, `size`, `title`, `description`; xl radius on the free edge, grabber on `bottom`, round close button; slides out on close, and on touch drags away with a rubber band past its open position.
- `Popover` keeps its trigger lit and dims the page. `Popover`, `DropdownMenu` (+`Trigger`/`Content`/`Item`, item hover = `sage`, `destructive`), `Tooltip` (radius sm, no shadow), `Select` list.
- **`Toast`** (new, presentational) — deep-green filled card, `tone` default|success|error|warning, `action` (gold text, e.g. Undo), `onClose`. Wire it into the toast manager (`shared` `undoToast`).

**Navigation / structure**
- `Tabs`, `SegmentedControl` (text + one gold underline that slides), `PageHeader` (`eyebrow`, `icon`, `title`, `subtitle`, `actions`; compact, no card), `Breadcrumbs`, `AppShell`, `AppHeader`, `Sidebar` (active = filled deep-green pill), `AreaToolbar`, `MonthPicker`, `DatePicker` (round selected day, sage today; value is an ISO string).
- **`SectionHeader`** (new) — `eyebrow`, `title`, `actionLabel` + `onAction`|`actionHref` (green "See all ›"), or custom `action`. Put one above every block on overview pages.

**Motion** (`packages/ui/src/motion`; which to use when: "Interaction rules" in `frontend/CLAUDE.md`)
- `usePulse(on)` + `pulse`, `Reveal` / `RevealChevron`, `IconSwap`, `wipeIn` / `wipeUp`, `useSlidingLine` + `slidingLine`, `useDragAway`, `rubber`, `useLasting`.
- `useBusySubmit` + `FormBusy`, `useWorking`: one save at a time. `Form` / `SheetForm` (`paos/ui.tsx`, `paos/phoneUi.tsx`) use them; return the save promise from `onSubmit`.
- App level: `optimistic()` and `patchRows` in `paos/optimistic.ts` show a change before the server answers and undo it on failure.

**Data / cards**
- **`CardStats`** (new) — `items: {label,value}[]` (≤3) divided by hairlines under a top rule; `onHero` for the green card. Put last in a `Card`.
- **`SummaryCard`** (new) — eyebrow `label`, big `value`, `delta` pill (`deltaTone` good|warn|neutral), optional `items` → CardStats. Finance-style overview card.
- `StatCard` (label, value, icon, trend, tone, hint), `KpiCard`, `InsightCard`, `ChartCard`, `Sparkline`, `KanbanBoard`.
- `DataTable` — rounded lg wrapper, uppercase tracked header on the card colour, `sage` row hover when `onRowClick`; props `columns` (`id`, `header`, `cell`, `align`, `hideBelow`), `rows`, `getRowKey`, `loading`, `empty`, `density`, `stickyHeader`.
- List rows (hairline `ListRow`, rounded `RowCard`, `Thumb`, `Pill`) live in `apps/finance/src/paos/ui.tsx` (app level, used by all area pages); that file also has its own `SectionHeader`/`CardStats`/`SummaryCard` — prefer the kit ones in new code.

**Feedback / illustration**
- `Skeleton` (+kit: `SkeletonKit`) — sage base, sweep toward card; sweep off under reduced motion; fades in after 120ms so fast loads don't flash. Use the real component's shape (circle, pill, text, rect).
- **`Scene`** — `kind` meadow|finance|health|career|planner|search|lost|error|done|opening, `height`, `icon`. Animated SVG ported from the phone (`patterns/scenes`), tinted from the theme, always shown whole (never cropped, never behind text); reduced motion shows the finished pose.
- `EmptyState` — `icon`, `title`, `description`, `action`, `secondaryAction`, **`scene`** (new, per-area landscape above the icon). `ErrorState` — error scene (a passed `icon` replaces it), `onRetry` (secondary button), `errorCode`, `fullHeight`. `ErrorBoundary`, `StatusBadge`.

## 3a. Desktop layout system (2026-12-21) — web is not a phone copy
Lives in `apps/finance/src/paos/ui.tsx` (re-exported from `phoneUi.tsx`). Rules: **no full-width hero cards**; headline numbers are KPI tiles; every page is a grid that uses the width.
- `PageGrid` — 12-col grid, max 1400px centred, gap `spacing[4]`; 2 columns <1100px, 1 column <768px (phone single column). Direct children span the full row by default (`:where` rule), so only `Panel`/`Section span={n}` cells sit side by side. `GridFull` = explicit full-row wrapper.
- `Panel` (`span`, `title`, `subtitle`, `actions`, `flush`) — flat hairline card, radius lg, no shadow. Span ≥7 stays full-width on the 2-col tablet grid, smaller spans take one column.
- `KpiStrip` + `KpiTile` (`label`, `value`, `tone`, `delta`/`deltaTone`, `sub`, `progress`/`over`, `spark`, `onClick`) — equal-width auto-fit tiles (min 190px, 2 per row <640px), tabular numerals on the value. 4–6 per page, put them directly under the page head.
- `PageHead` (title, subtitle, actions) title row; `SplitPane` (list left ~400px, detail right, stacks <900px); `CardGrid` (auto-fill minmax rows for dense lists of `RowCard`/`ItemRow`); `Spark` (inline sparkline).
- Health/Career/Workspace: `phoneUi.Page` is now a `PageGrid`; `Section` takes `span`. Typical shapes: KPI strip, then 2–3 panels per row (7/5, 4/4/4, 8/4).
- Home (`PaosHomePage.tsx`): KPI strip (spent, income, net, net worth, due today) → Up next (5) + Calendar (4) + side column (3: areas, quick add) → insight → scene → web dashboard.
- `Ring` (`value` 0–1, `size`, `stroke`, `marker`, `label`, or children) is the progress shape for budgets, goals, projects and the day; `KpiTile ring={0–1}` puts one in a tile.
- Old `Hero`/`CardStats` in `ui.tsx`/`phoneUi.tsx` remain only for sheet content (workout session view); do not use them on pages.

## 3b. Desktop kit, step 2 (2026-12-21) — `paos/desk.tsx`, `paos/add.tsx`
- `desk.tsx`: `DataTable` (sortable columns, checkbox select, ↑/↓/j/k move, Enter/o open, x select, Esc clear, sticky head, `groupBy`), `DetailPanel` (right-hand edit/detail with close + actions), `Toolbar`/`SearchField`/`FilterSelect`/`Kbd`, `PanelState` (loading/error/empty with title + hint + action; use on every list), `CategoryIcon` (category icon name → tinted tile, dot fallback — never blank), charts `BarChart` (axis, gridlines, value labels, hover tooltip, empty months kept), `LineChart` (step/zeroBase, tooltip), `Donut` + `Legend`, `useHotkeys` (bare keys ignored while typing or in a dialog; `mod+n` works everywhere).
- `SplitPane $right={px}` — content left, detail right (`minmax(320px, px)`), `$open={false}` collapses to one column, stacks <1100px. A `Panel` placed directly inside `SplitPane` needs `span={0}` (= `grid-column:auto`).
- Global Add (`add.tsx`): `AddProvider` in `AppShell` renders a right Sheet (task, expense, habit, meal, weight; hotkeys t/e/h/m/w). TopBar "Add (⌘N)" button and ⌘/Ctrl+N call `useAdd().open()`; a page can set its own ⌘N via `useAddDefault(kind | fn | null)` (Transactions opens a new inline transaction). Home quick-add tiles open the same forms.
- Due today / overdue: one selector, `dueSummary(tasks, today)` in `paos/planner.ts` (top-level, not done; due today = due_date === today, overdue = before today). Used by Home and Workspace overview.
- Stats donut includes an "Uncategorised" slice (`breakdown()` in `pages.tsx`) so totals equal Overview.
- Settings › Appearance: Light/Dark segmented control (shared with phone) + radiogroup of the 4 palettes (`PALETTES`, per device via `useUIStore.setPalette`); Auto and text size sit beside it.
- Visual fixes (2026-12-21): every area page, Home included, sits in `PageContainer`/`PageContent` (36px desktop padding, no horizontal overflow; audited 1440/390 over 25 routes). `PageGrid` stretches cells (`align-items:stretch`) so same-row panels and KPI tiles match height. `Scene`/`Landscape` keep a 3:1 / 230:110 aspect (`meet`, never cropped). `PanelState empty` shows a centred `Scene` (`scene` prop). Sidebar header shows `PaosLogo` beside the wordmark.

## 3. Layout rules
- Page = cream background, content in `PageContainer`/`PageContent`; cards on it are `flat`. Headers are compact (title + subtitle line + actions), no banners.
- One `hero` card per screen carrying the key number, with a `CardStats` row and gold actions (`Button onHero`).
- Overview pages: `SectionHeader` above each block. Lists = rounded rows; status = pills (sage good, goldSoft warning).
- ≤768px: sidebar → floating bottom bar (owned by the shell session). Rows/stat groups wrap at ≤640px. Test at 390px.
- Scenes only in empty states, Home foot and lock/auth surfaces; never behind headers, tabs, dates or text.

## 4. Dos / Don'ts
- Do read colours/radii/spacing from `theme`; do support light + dark; do keep 2px ring focus on interactive elements.
- Don't add shadows to cards, blur/glass, serif UI text, per-component hex, or a second hero card. Don't put borders on buttons (outline variant only).
- Add props, don't rename them — other sessions (shell, auth, area pages) depend on the public API. Legacy `variant` names on `Card` still resolve.
- Known gaps: no toast manager in the kit (presentational `Toast` only); DatePicker has no range mode; `apps/finance` ships its own list-row primitives.


## Navigation (2026-12-21)
Single source: `frontend/apps/shell/src/config/navigation.ts`, read by `Sidebar`, `BottomNav`, `CommandPalette`, the top bar and the `g`-key shortcuts. Names and order follow the phone: **Home**; **Finance** (Overview, Transactions, Stats, Accounts, Lent & borrowed, Split groups, Budgets, Bills & EMIs, Goals, Finance settings); **Health** (Overview, Workouts, Diet, Habits, Body, Exercises, Foods); **Career** (Overview, Resume, Earnings, Learning); **Workspace** (Overview, Tasks, Projects, Milestones, Goals, Archive); **Search** (⌘K) and **Settings**.
- Areas follow the shared `areas.enabled` setting (`useEnabledAreas`); an area that is off disappears from the sidebar, bottom bar, ⌘K, search and Home.
- **Drawer (below `md`):** the sidebar plus a profile row, Search, a live line per area and a gold Add (`add.open()`, so it follows the page). Desktop keeps these in the top bar.
- **Light-mode text:** `mutedForeground`, `destructive` and `warningText` are darker than the phone's so they clear 4.5:1 on cream (`theme/palettes.ts`).
- **Sidebar (desktop):** brand + grouped navigation, only the area you are in shows its pages, collapses to a rail; Finance pages carry live badges (`layout/useNavLive.ts`).
- **Top bar:** home, breadcrumbs, search (⌘K), gold Add, account menu. Page titles sit in the page (`PageHead`).
- **Bottom bar (≤768px):** the current area's pages with a sliding `iconAccent` marker (Finance has a centre Add).
- **Dates:** use `useToday()` (`@ct/shared`), one shared clock; the shell remounts the page when the day changes.
