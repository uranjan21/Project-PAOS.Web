import type { ReactNode } from 'react';
import styled from 'styled-components';

export type ToastTone = 'default' | 'success' | 'error' | 'warning';

export interface ToastProps {
  children: ReactNode;
  tone?: ToastTone;
  /** Inline action, e.g. an "Undo" button (gold text). */
  action?: ReactNode;
  onClose?: () => void;
  className?: string;
}

const Root = styled.div<{ $tone: ToastTone }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  max-width: 420px;
  padding: ${({ theme }) => `${theme.spacing[3]} ${theme.spacing[4]}`};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.color.primaryDeep};
  color: ${({ theme }) => theme.color.heroForeground};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ theme }) => theme.typography.fontWeight.medium};
  box-shadow: ${({ theme }) => theme.elevation[3]};
`;
const Dot = styled.span<{ $tone: ToastTone }>`
  width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
  background: ${({ theme, $tone }) =>
    $tone === 'error' ? theme.color.destructive : $tone === 'warning' ? theme.color.accent : $tone === 'success' ? theme.color.accent : theme.color.heroMuted};
`;
const Msg = styled.div`flex: 1; min-width: 0;`;
const Act = styled.div`
  flex-shrink: 0;
  & button, & a { color: ${({ theme }) => theme.color.accent}; background: none; border: 0; font: inherit; font-weight: 600; cursor: pointer; padding: 0; }
`;
const Close = styled.button`
  flex-shrink: 0; width: 24px; height: 24px; border-radius: 50%; border: 0; cursor: pointer;
  background: transparent; color: ${({ theme }) => theme.color.heroMuted};
  &:hover { color: ${({ theme }) => theme.color.heroForeground}; }
  &:focus-visible { outline: 2px solid ${({ theme }) => theme.color.ring}; outline-offset: 2px; }
`;

/** Presentational toast: deep-green filled pill-card. Wire into your toast manager (shared's undoToast). */
export function Toast({ children, tone = 'default', action, onClose, className }: ToastProps) {
  return (
    <Root $tone={tone} role={tone === 'error' ? 'alert' : 'status'} className={className}>
      <Dot $tone={tone} aria-hidden="true" />
      <Msg>{children}</Msg>
      {action && <Act>{action}</Act>}
      {onClose && <Close type="button" aria-label="Dismiss" onClick={onClose}>×</Close>}
    </Root>
  );
}
