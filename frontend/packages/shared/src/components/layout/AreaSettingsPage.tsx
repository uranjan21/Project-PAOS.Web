import { focusRing, textRole } from '@ledgr/ui'
import { ReactNode, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import styled from "styled-components";
import { Button } from "@ledgr/ui";
import { Plus } from "lucide-react";

import { PageContainer, PageContent } from "./PageLayout";
import { SETTINGS_RAIL_WIDTH, TOPBAR_HEIGHT } from "@ct/shared/theme/layout";

export interface SettingsItem {
  key: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
  addLabel?: string;
  onAdd?: () => void;
}

export interface SettingsGroup {
  label: string;
  items: SettingsItem[];
}

interface AreaSettingsPageProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  groups: SettingsGroup[];
  eyebrow?: string;
  /**
   * Controlled mode (added 2026-08-01): when both are supplied the section is
   * owned by the caller — the global Settings page drives it from the route,
   * so its rail and the sidebar's Settings sub-nav cannot disagree. Area
   * settings pages omit both and keep the local `?section=` behaviour.
   */
  activeKey?: string;
  onSelect?: (key: string) => void;
}

export const Shell = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => `${theme.spacing[6]}`};
  width: 100%;

  @media ${({ theme }) => theme.media.belowLg} {
    flex-direction: column;
  }
`;

export const NavRail = styled.nav`
  width: ${SETTINGS_RAIL_WIDTH};
  flex-shrink: 0;

  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => `${theme.spacing[4.5]}`};

  /* Phone parity: the rail is a stack of grouped cards, no outer panel. */
  padding: 0;

  @media ${({ theme }) => theme.media.lg} {
    position: sticky;
    top: 24px;
    max-height: calc(100dvh - ${TOPBAR_HEIGHT});
    overflow-y: auto;
  }

  @media ${({ theme }) => theme.media.belowLg} {
    width: 100%;
  }
`;

export const GroupBlock = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => `${theme.spacing[1.5]}`};
`;

export const GroupLabel = styled.h3`
  margin: 0;
  padding: ${({ theme }) => `0 ${theme.spacing[2.5]} ${theme.spacing[1.5]}`};

  /* 'micro' IS the group-header role — 10px/0.08em, always uppercase. */
  ${textRole('micro')};
  text-transform: uppercase;

  color: ${({ theme }) => theme.color.mutedForeground};
`;

export const GroupItems = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => `${theme.spacing[0.5]}`};

  gap: 0;
  overflow: hidden;
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.lg};
`;

export const NavItem = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `${theme.spacing[2]}`};

  width: 100%;
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[3.5]}`};

  border: none;
  border-radius: 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.border};
  &:last-child { border-bottom: none; }

  /* color-mix, not an accent-plus-"14" hex-alpha suffix — the CSS vars are HEX
     and appending alpha digits breaks the moment a token is not 6-digit. */
  background: ${({ $active, theme }) =>
    $active ? theme.color.sage : "transparent"};

  color: ${({ $active, theme }) =>
    $active ? theme.color.sageText : theme.color.foreground};

  text-align: left;
  /* 'body-m' is THE body default — nav rows are named as one of its uses. */
  ${textRole('body-m')}
  font-weight: ${({ $active }) => ($active ? 600 : 500)};

  cursor: pointer;

  transition:
    background 150ms ease,
    color 150ms ease;

  &:hover {
    background: ${({ theme, $active }) =>
      $active ? theme.color.sage : theme.color.muted};
  }

  ${focusRing}

  svg {
    flex-shrink: 0;
    color: ${({ $active, theme }) =>
      $active ? theme.color.sageText : theme.color.accentText};
  }
`;

export const ContentPane = styled.main`
  flex: 1;
  min-width: 0;
  width: 100%;

  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => `${theme.spacing[6]}`};
`;

const ContentHeader = styled.div`
  display: flex;
  justify-content: flex-end;
`;

export function AreaSettingsPage({
  icon,
  title,
  subtitle,
  groups,
  eyebrow = "Settings",
  activeKey: controlledKey,
  onSelect,
}: AreaSettingsPageProps) {
  const [searchParams] = useSearchParams();

  const allItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups],
  );

  const allKeys = useMemo(() => allItems.map((item) => item.key), [allItems]);

  const initialKey = searchParams.get("section");

  const [uncontrolledKey, setUncontrolledKey] = useState(() =>
    initialKey && allKeys.includes(initialKey)
      ? initialKey
      : (allItems[0]?.key ?? ""),
  );

  const controlled = controlledKey !== undefined && onSelect !== undefined;
  const activeKey = controlled
    ? (allKeys.includes(controlledKey) ? controlledKey : (allItems[0]?.key ?? ""))
    : uncontrolledKey;
  const setActiveKey = controlled ? onSelect : setUncontrolledKey;

  const activeItem = useMemo(
    () => allItems.find((item) => item.key === activeKey),
    [allItems, activeKey],
  );

  return (
    <PageContainer>
      <PageContent>
        {/* No Back button (2026-08-03). These pages are nav destinations now
            — Finance → Setup, Health → Targets, Career → Preferences — so the
            sidebar is the way back, same as every other page. Back existed
            only because they were reachable exclusively from a header button,
            and it was the last thing keeping a header block on them. */}
        <Shell>
          <NavRail aria-label="Settings sections">
            {groups.map((group) => (
              <GroupBlock key={group.label}>
                <GroupLabel>{group.label}</GroupLabel>

                <GroupItems>
                  {group.items.map((item) => (
                    <NavItem
                      key={item.key}
                      type="button"
                      $active={item.key === activeKey}
                      onClick={() => setActiveKey(item.key)}
                      aria-current={item.key === activeKey ? "page" : undefined}
                    >
                      {item.icon}
                      {item.label}
                    </NavItem>
                  ))}
                </GroupItems>
              </GroupBlock>
            ))}
          </NavRail>

          <ContentPane>
            {activeItem?.onAdd && (
              <ContentHeader>
                <Button variant="primary" size="sm" onClick={activeItem.onAdd}>
                  <Plus size={12} style={{ marginRight: 4 }} />
                  {activeItem.addLabel ?? `Add ${activeItem.label}`}
                </Button>
              </ContentHeader>
            )}

            {activeItem?.content}
          </ContentPane>
        </Shell>
      </PageContent>
    </PageContainer>
  );
}
