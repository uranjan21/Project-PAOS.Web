import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styled from 'styled-components';
import { focusRing } from '../../theme/mixins';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: ReactNode;
  icon?: ReactNode;
  /** Selected = deep palette colour with white text; others = cream card with a hairline. */
  selected?: boolean;
}

const StyledChip = styled.button<{ $selected: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[1]};
  height: 30px;
  padding: 0 ${({ theme }) => theme.spacing[4]};
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ theme, $selected }) => ($selected ? theme.color.primaryDeep : theme.color.border)};
  background: ${({ theme, $selected }) => ($selected ? theme.color.primaryDeep : theme.color.card)};
  color: ${({ theme, $selected }) => ($selected ? theme.color.heroForeground : theme.color.mutedForeground)};
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ theme }) => theme.typography.fontWeight.medium};
  white-space: nowrap;
  cursor: pointer;
  transition: background-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard};
  ${focusRing}
  & > svg { width: 13px; height: 13px; flex-shrink: 0; }
  &:hover:not(:disabled) { color: ${({ theme, $selected }) => ($selected ? theme.color.heroForeground : theme.color.foreground)}; }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

/** Filter pill (phone `Chip`). */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { label, icon, selected = false, type = 'button', ...rest }, ref,
) {
  return (
    <StyledChip ref={ref} type={type} aria-pressed={selected} $selected={selected} {...rest}>
      {icon}{label}
    </StyledChip>
  );
});
