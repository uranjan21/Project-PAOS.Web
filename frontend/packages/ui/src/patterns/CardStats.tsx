import type { ReactNode } from 'react';
import styled from 'styled-components';

export interface CardStatItem { label: ReactNode; value: ReactNode; }
export interface CardStatsProps {
  /** Up to three labelled values side by side. */
  items: readonly CardStatItem[];
  /** Colours for the green hero Card. */
  onHero?: boolean;
  className?: string;
}

const Row = styled.div<{ $hero: boolean }>`
  display: flex;
  margin-top: ${({ theme }) => theme.spacing[4]};
  padding-top: ${({ theme }) => theme.spacing[3]};
  border-top: 1px solid ${({ theme, $hero }) => ($hero ? `${theme.color.heroForeground}33` : theme.color.border)};
`;
const Cell = styled.div<{ $hero: boolean; $first: boolean }>`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: ${({ theme, $first }) => ($first ? 0 : theme.spacing[3])};
  border-left: ${({ theme, $first, $hero }) =>
    $first ? 'none' : `1px solid ${$hero ? `${theme.color.heroForeground}33` : theme.color.border}`};
`;
const Label = styled.span<{ $hero: boolean }>`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme, $hero }) => ($hero ? theme.color.heroMuted : theme.color.mutedForeground)};
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;
const Value = styled.span<{ $hero: boolean }>`
  font-size: ${({ theme }) => theme.typography.fontSize.md};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme, $hero }) => ($hero ? theme.color.heroForeground : theme.color.foreground)};
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;

/** Divided stats under a hairline — put last inside a `Card` (usually `variant="hero"`). */
export function CardStats({ items, onHero = false, className }: CardStatsProps) {
  return (
    <Row $hero={onHero} className={className}>
      {items.map((item, i) => (
        <Cell key={i} $hero={onHero} $first={i === 0}>
          <Label $hero={onHero}>{item.label}</Label>
          <Value $hero={onHero}>{item.value}</Value>
        </Cell>
      ))}
    </Row>
  );
}

export interface SummaryCardProps {
  label: ReactNode;
  value: ReactNode;
  /** Pill under the value, e.g. "+4.2% vs last month". */
  delta?: ReactNode;
  deltaTone?: 'good' | 'warn' | 'neutral';
  /** Divided stats beneath. */
  items?: readonly CardStatItem[];
  className?: string;
}

const Card = styled.div`
  background: ${({ theme }) => theme.color.card};
  border: 1px solid ${({ theme }) => theme.color.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing[4]};
`;
const SLabel = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.mutedForeground};
`;
const SValue = styled.div`
  margin-top: ${({ theme }) => theme.spacing[1]};
  font-size: ${({ theme }) => theme.typography.fontSize['3xl']};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.color.foreground};
`;
const Pill = styled.span<{ $tone: 'good' | 'warn' | 'neutral' }>`
  display: inline-block;
  margin-top: ${({ theme }) => theme.spacing[2]};
  padding: 2px ${({ theme }) => theme.spacing[2.5] ?? '10px'};
  border-radius: ${({ theme }) => theme.radii.full};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  background: ${({ theme, $tone }) => $tone === 'good' ? theme.color.sage : $tone === 'warn' ? theme.color.goldSoft : theme.color.muted};
  color: ${({ theme, $tone }) => $tone === 'good' ? theme.color.sageText : $tone === 'warn' ? theme.color.warningText : theme.color.mutedForeground};
`;

/** Finance-style overview card: eyebrow label, big value, delta pill, optional CardStats. */
export function SummaryCard({ label, value, delta, deltaTone = 'good', items, className }: SummaryCardProps) {
  return (
    <Card className={className}>
      <SLabel>{label}</SLabel>
      <SValue>{value}</SValue>
      {delta && <Pill $tone={deltaTone}>{delta}</Pill>}
      {items && items.length > 0 && <CardStats items={items} />}
    </Card>
  );
}
