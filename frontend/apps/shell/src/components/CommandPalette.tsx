import { useWorkspaceConfig } from '@ct/finance/paos/planner'
import { DESTINATIONS } from '@/config/navigation'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Command } from 'cmdk'
import styled, { createGlobalStyle } from 'styled-components'
import { Clock, Sun, Moon } from '@ct/shared/icons'
import { Search as SearchIcon } from 'lucide-react'

import { useUIStore } from '@ct/shared/stores/uiStore'
import { useEnabledAreas } from '@ct/shared/hooks/useEnabledAreas'
import type { SharedArea } from '@ct/shared/lib/sharedSettings'
import { useDataSearch, readRecent, pushRecent, clearRecent, type SearchHit } from './commandPalette/dataSearch'

/* ⌘K: pages (the same destinations as the sidebar) and the phone's Search over the synced data. */

/** Search groups belong to an area; a group of an area that is off is not shown (as on the phone). */
const GROUP_AREA: Record<string, SharedArea> = { finance: 'money', health: 'health', career: 'career', planner: 'planner' }

/* cmdk global overrides */
const CmdkStyles = createGlobalStyle`
  [cmdk-group-heading] {
    padding: ${({ theme }) => `${theme.spacing[1.5]} ${theme.spacing[3]} ${theme.spacing[1]}`};
    font-size: ${({ theme }) => theme.typography.fontSize.xs};
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${({ theme }) => theme.color.mutedForeground};
  }
  [cmdk-item] {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => `${theme.spacing[3]}`};
    padding: ${({ theme }) => `${theme.spacing[2.5]} ${theme.spacing[3]}`};
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    color: ${({ theme }) => theme.color.foreground};
    cursor: pointer;
    border-radius: ${({ theme }) => theme.radii.md};
    margin: ${({ theme }) => `0 ${theme.spacing[1]}`};
    outline: none;
    transition: background 100ms;
  }
  [cmdk-item][data-selected="true"] {
    background: ${({ theme }) => theme.color.sage};
    color: ${({ theme }) => theme.color.sageText};
  }
  [cmdk-list] { padding: ${({ theme }) => `${theme.spacing[1]} 0`}; }
  [cmdk-empty] {
    padding: ${({ theme }) => `${theme.spacing[6]}`};
    text-align: center;
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    color: ${({ theme }) => theme.color.mutedForeground};
  }
`

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 20vh;
  background: ${({ theme }) => theme.color.overlay};
  /* The palette is a modal but its scrim had no blur, so it read flatter than
     every Dialog. Same glass step as Dialog and Sheet now. */
  backdrop-filter: ${({ theme }) => theme.glass.thin};
  -webkit-backdrop-filter: ${({ theme }) => theme.glass.thin};
`

const Panel = styled.div`
  position: relative;
  width: 100%;
  max-width: 512px;
  margin: ${({ theme }) => `0 ${theme.spacing[4]}`};
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  /* Was radii 2xl, the largest corner in the scale, on a modal that sits
     beside Dialog. Modal surfaces take xl. */
  border-radius: ${({ theme }) => theme.radii.xl};
  box-shadow: none;
  overflow: hidden;
`

const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `${theme.spacing[2]}`};
  padding: ${({ theme }) => `0 ${theme.spacing[3]}`};
  border-bottom: 1px solid ${({ theme }) => theme.color.border};

  [cmdk-input] {
    flex: 1;
    height: 48px;
    background: transparent;
    border: none;
    outline: none;
    font-size: ${({ theme }) => theme.typography.fontSize.md};
    color: ${({ theme }) => theme.color.foreground};
    &::placeholder { color: ${({ theme }) => theme.color.mutedForeground}; }
  }
`

const ListWrap = styled.div`
  max-height: 384px;
  overflow-y: auto;
`

const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `${theme.spacing[4]}`};
  padding: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[3]}`};
  border-top: 1px solid ${({ theme }) => theme.color.border};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.color.mutedForeground};

  kbd {
    font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-variant-numeric: tabular-nums;
    background: ${({ theme }) => theme.color.muted};
    border-radius: ${({ theme }) => theme.radii.xs};
    padding: 1px 4px;
    margin-right: ${({ theme }) => `${theme.spacing[0.5]}`};
  }
`

export function CommandPalette() {
  const { cmdPaletteOpen, setCmdPaletteOpen, theme, toggleTheme, recentPages } = useUIStore()
  const navigate = useNavigate()
  const triggerRef = useRef<Element | null>(null)
  const enabled = useEnabledAreas()
  const [query, setQuery] = useState('')
  const { config } = useWorkspaceConfig()

  const commands = DESTINATIONS
    .filter(d => (!d.areaId || enabled.includes(d.areaId)) && (!d.option || config[d.option]))
    .map(d => ({ label: d.area ? `${d.area} · ${d.label}` : d.label, icon: d.icon, to: d.path, section: d.area ?? 'Go to' }))
  const pathLabel: Record<string, string> = Object.fromEntries(commands.map(c => [c.to, c.label]))
  const pathIcon = Object.fromEntries(commands.map(c => [c.to, c.icon]))

  useEffect(() => {
    if (cmdPaletteOpen) {
      triggerRef.current = document.activeElement
    } else {
      if (triggerRef.current instanceof HTMLElement) {
        triggerRef.current.focus()
        triggerRef.current = null
      }
      setQuery('')
    }
  }, [cmdPaletteOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCmdPaletteOpen(!cmdPaletteOpen)
      }
      if (e.key === 'Escape' && cmdPaletteOpen) setCmdPaletteOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cmdPaletteOpen, setCmdPaletteOpen])

  // Global data search (phone parity): debounced 180 ms, same sources as the phone's Search.
  const [debounced, setDebounced] = useState('')
  const [recent, setRecent] = useState<string[]>(() => readRecent())
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 180)
    return () => clearTimeout(t)
  }, [query])
  const searching = cmdPaletteOpen && query.trim().length > 0
  const search = useDataSearch(debounced, searching)
  const groups = search.data?.filter(g => !GROUP_AREA[g.id] || enabled.includes(GROUP_AREA[g.id]))
  const searchPending = searching && (debounced !== query.trim() || search.isFetching) && !search.data

  if (!cmdPaletteOpen) return null

  const sections = [...new Set(commands.map(c => c.section))]
  const recentToShow = recentPages.slice(1, 5).filter(p => pathLabel[p])
  const handleNav = (to: string) => {
    if (searching) setRecent(pushRecent(query))
    setCmdPaletteOpen(false)
    navigate(to)
  }

  return (
    <>
      <CmdkStyles />
      <Overlay onClick={() => setCmdPaletteOpen(false)}>
        <Panel onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Search">
          <Command label="Search" shouldFilter={!searching}>
            <SearchRow>
              <Command.Input autoFocus value={query} onValueChange={setQuery} placeholder=" Search everything" />
            </SearchRow>

            <ListWrap>
              {searching ? (
                <Command.List>
                  {groups?.map(group => (
                    <Command.Group key={group.id} heading={group.name}>
                      {group.hits.map((hit: SearchHit) => (
                        <Command.Item key={hit.key} value={hit.key} onSelect={() => handleNav(hit.to)}>
                          <SearchIcon size={16} aria-hidden />
                          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span>{hit.title}</span>
                            {hit.detail && <span style={{ fontSize: 12, opacity: 0.6 }}>{hit.detail}</span>}
                          </span>
                          {hit.amountPaise !== undefined && (
                            <span style={{ marginLeft: 'auto', fontVariantNumeric: 'tabular-nums' }}>{(hit.amountPaise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })}</span>
                          )}
                        </Command.Item>
                      ))}
                      {group.more && (
                        <Command.Item value={`${group.id} more`} onSelect={() => handleNav(group.more!.to)}>
                          <span style={{ marginLeft: 28, opacity: 0.8 }}>{group.more.label} ›</span>
                        </Command.Item>
                      )}
                    </Command.Group>
                  ))}
                  {(() => {
                    const needle = query.trim().toLowerCase()
                    const pages = commands.filter(c => c.label.toLowerCase().includes(needle))
                    return pages.length > 0 && (
                      <Command.Group heading="Pages">
                        {pages.map(cmd => (
                          <Command.Item key={cmd.to} value={`page ${cmd.label}`} onSelect={() => handleNav(cmd.to)}>
                            <cmd.icon size={16} aria-hidden />
                            {cmd.label}
                          </Command.Item>
                        ))}
                      </Command.Group>
                    )
                  })()}
                  {searchPending && <div style={{ padding: 12, fontSize: 13, opacity: 0.6 }}>Searching…</div>}
                  {!searchPending && groups?.length === 0 && (
                    <div style={{ padding: '4px 12px 12px', fontSize: 13, opacity: 0.6 }}>Nothing matches “{query.trim()}”.</div>
                  )}
                </Command.List>
              ) : (
                <Command.List>
                  <Command.Empty>No commands found.</Command.Empty>
                  {recent.length > 0 && (
                    <Command.Group heading="Recent searches">
                      {recent.map(r => (
                        <Command.Item key={`rs-${r}`} value={`recent search ${r}`} onSelect={() => setQuery(r)}>
                          <Clock size={16} aria-hidden /> {r}
                        </Command.Item>
                      ))}
                      <Command.Item value="clear recent searches" onSelect={() => { clearRecent(); setRecent([]) }}>
                        <span style={{ marginLeft: 28, opacity: 0.8 }}>Clear</span>
                      </Command.Item>
                    </Command.Group>
                  )}
                  {recentToShow.length > 0 && (
                    <Command.Group heading="Recent">
                      {recentToShow.map(path => {
                        const Icon = pathIcon[path] ?? Clock
                        return (
                          <Command.Item key={`recent-${path}`} value={`recent ${pathLabel[path]}`} onSelect={() => handleNav(path)}>
                            <Clock size={16} aria-hidden />
                            <span>{pathLabel[path]}</span>
                            <Icon size={14} style={{ marginLeft: 'auto', opacity: 0.4 }} aria-hidden />
                          </Command.Item>
                        )
                      })}
                    </Command.Group>
                  )}
                  {sections.map(section => (
                    <Command.Group key={section} heading={section}>
                      {commands.filter(c => c.section === section).map(cmd => (
                        <Command.Item key={cmd.to} value={cmd.label} onSelect={() => handleNav(cmd.to)}>
                          <cmd.icon size={16} aria-hidden />
                          {cmd.label}
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
                  <Command.Group heading="Actions">
                    <Command.Item
                      value={`switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                      onSelect={() => { toggleTheme(); setCmdPaletteOpen(false) }}
                    >
                      {theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
                      Switch to {theme === 'dark' ? 'Light' : 'Dark'} mode
                    </Command.Item>
                  </Command.Group>
                </Command.List>
              )}
            </ListWrap>

            <Footer>
              <span><kbd>↑↓</kbd> navigate</span>
              <span><kbd>↵</kbd> select</span>
              <span><kbd>esc</kbd> close</span>
            </Footer>
          </Command>
        </Panel>
      </Overlay>
    </>
  )
}
