/**
 * Settings → Appearance: light/dark (shared with the phone via `theme` in `settings.kv`) and the colour
 * theme (the phone's palette list from `@ct/shared/theme/palettes`; the palette itself is stored per device).
 */
import styled from 'styled-components'
import { Check } from 'lucide-react'
import { PALETTES, TEXT_SIZES, type TextSize } from '@ct/shared/theme/palettes'
import { useUIStore, type ThemeMode } from '@ct/shared/stores/uiStore'
import { saveShared } from '@ct/shared/lib/sharedSettings'
import { SegmentedControl } from '@ledgr/ui'

const Wrap = styled.div`display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[5]};max-width:880px;`
const Block = styled.section`
  background:${({ theme }) => theme.color.card};border:1px solid ${({ theme }) => theme.color.border};border-radius:${({ theme }) => theme.radii.lg};
  padding:${({ theme }) => theme.spacing[4]};display:flex;flex-direction:column;gap:${({ theme }) => theme.spacing[3]};
`
const H = styled.h2`margin:0;font-size:${({ theme }) => theme.typography.fontSize.lg};font-weight:600;`
const Sub = styled.div`font-size:${({ theme }) => theme.typography.fontSize.sm};color:${({ theme }) => theme.color.mutedForeground};`
const Grid = styled.div`display:grid;gap:${({ theme }) => theme.spacing[3]};grid-template-columns:repeat(auto-fill,minmax(150px,1fr));`
const Swatch = styled.button<{ $on: boolean }>`
  display:flex;flex-direction:column;gap:8px;align-items:stretch;padding:10px;cursor:pointer;text-align:left;font:inherit;color:inherit;
  background:${({ theme }) => theme.color.background};border-radius:14px;
  border:2px solid ${({ theme, $on }) => ($on ? theme.color.primaryDeep : theme.color.border)};
  &:hover{border-color:${({ theme }) => theme.color.input};}
  &:focus-visible{outline:2px solid ${({ theme }) => theme.color.ring};outline-offset:2px;}
`
const Chips = styled.div`display:flex;height:34px;border-radius:9px;overflow:hidden;border:1px solid rgba(0,0,0,.08);`
const Name = styled.div`display:flex;align-items:center;gap:6px;font-weight:600;font-size:${({ theme }) => theme.typography.fontSize.base};`

export function AppearanceSection() {
  const { theme: mode, setTheme, palette, setPalette, textSize, setTextSize } = useUIStore()
  return (
    <Wrap>
      <Block>
        <div><H>Theme</H><Sub>Auto follows your system’s dark mode. Shared with the phone.</Sub></div>
        <div>
          <SegmentedControl
            value={mode}
            onChange={(v) => { const t = v as ThemeMode; setTheme(t); void saveShared('theme', t === 'auto' ? 'system' : t).catch(() => {}) }}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
          />
        </div>
      </Block>
      <Block>
        <div><H>Colour</H><Sub>Ink, links, soft panels, icons and charts in every area. Gold stays the button colour. Saved in this browser.</Sub></div>
        <Grid role="radiogroup" aria-label="Colour theme">
          {PALETTES.map((p) => (
            <Swatch key={p.id} type="button" role="radio" aria-checked={palette === p.id} $on={palette === p.id} onClick={() => setPalette(p.id)}>
              <Chips>{p.swatch.map((c, i) => <div key={i} style={{ flex: 1, background: c }} />)}</Chips>
              <Name>{p.label}{palette === p.id && <Check size={14} />}</Name>
            </Swatch>
          ))}
        </Grid>
      </Block>
      <Block>
        <div><H>Text size</H><Sub>Saved in this browser.</Sub></div>
        <div><SegmentedControl value={textSize} onChange={(v) => setTextSize(v as TextSize)} options={TEXT_SIZES.map(({ value, label }) => ({ value, label }))} /></div>
      </Block>
    </Wrap>
  )
}
