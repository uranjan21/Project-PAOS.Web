import { useRef } from 'react';
import type { ReactNode } from 'react';
import styled from 'styled-components';
import { slidingLine, useSlidingLine } from '../../motion/useSlidingLine';

export interface SegmentOption<V extends string = string> {
  value: V;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
}

export interface SegmentedControlProps<V extends string = string> {
  value: V;
  onChange: (value: V) => void;
  options: SegmentOption<V>[];
  size?: 'sm' | 'md';
  /** Accessible label for the tablist. */
  'aria-label'?: string;
  className?: string;
  style?: React.CSSProperties;
}

/* Phone: choice rows are text tabs with a gold underline (no sage track, no pill thumb). */
const Root = styled.div<{ $size: 'sm' | 'md' }>`
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  border-bottom: 1px solid ${({ theme }) => theme.color.subtle};
  ${slidingLine}
  font-size: ${({ theme, $size }) => ($size === 'sm' ? theme.typography.fontSize.sm : theme.typography.fontSize.base)};
`;

const Segment = styled.button<{ $active: boolean; $size: 'sm' | 'md' }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[1.5]};
  padding: ${({ theme, $size }) => ($size === 'sm' ? `${theme.spacing[1.5]} ${theme.spacing[3]}` : `${theme.spacing[2]} ${theme.spacing[3.5]}`)};
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: inherit;
  font-weight: ${({ theme, $active }) => ($active ? theme.typography.fontWeight.semibold : theme.typography.fontWeight.medium)};
  color: ${({ theme, $active }) => ($active ? theme.color.foreground : theme.color.mutedForeground)};
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  transition: color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard};

  &:hover:not(:disabled) { color: ${({ theme }) => theme.color.foreground}; }
  &:focus-visible { outline: 2px solid ${({ theme }) => theme.color.ring}; outline-offset: -2px; }

  & > svg { width: 14px; height: 14px; }
`;

export function SegmentedControl<V extends string = string>({
  value,
  onChange,
  options,
  size = 'md',
  'aria-label': ariaLabel,
  className,
  style,
}: SegmentedControlProps<V>) {
  const list = useRef<HTMLDivElement>(null);
  useSlidingLine(list, `${value}|${options.length}`);
  return (
    <Root ref={list} role="tablist" aria-label={ariaLabel} $size={size} className={className} style={style}>
      {options.map(opt => (
        <Segment
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={opt.value === value}
          $active={opt.value === value}
          $size={size}
          onClick={() => onChange(opt.value)}
        >
          {opt.icon}
          {opt.label}
          {opt.badge}
        </Segment>
      ))}
    </Root>
  );
}
