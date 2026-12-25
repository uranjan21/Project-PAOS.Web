import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import styled from 'styled-components';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = { sm: '14px', md: '18px', lg: '22px' };

const Wrapper = styled.span<{ $size: 'sm' | 'md' | 'lg' }>`
  position: relative;
  display: inline-flex;
  width: ${({ $size }) => sizeMap[$size]};
  height: ${({ $size }) => sizeMap[$size]};
  vertical-align: middle;
  flex-shrink: 0;
`;
const Input = styled.input`
  position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer;
  &:disabled { cursor: not-allowed; }
  &:focus-visible + span { outline: 2px solid ${({ theme }) => theme.color.ring}; outline-offset: 2px; }
`;
const Dot = styled.span<{ $checked: boolean; $disabled: boolean }>`
  width: 100%; height: 100%;
  border-radius: 50%;
  border: 1.5px solid ${({ theme, $checked }) => ($checked ? theme.color.primary : theme.color.input)};
  background: ${({ theme }) => theme.color.card};
  display: flex; align-items: center; justify-content: center;
  opacity: ${({ $disabled }) => ($disabled ? 0.5 : 1)};
  pointer-events: none;
  transition: border-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard};
  &::after {
    content: '';
    width: 50%; height: 50%;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.primary};
    transform: scale(${({ $checked }) => ($checked ? 1 : 0)});
    transition: transform ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard};
  }
`;

/** Round single-choice control. Group with a shared `name`. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { size = 'md', checked, disabled, ...rest }, ref,
) {
  return (
    <Wrapper $size={size}>
      <Input ref={ref} type="radio" checked={!!checked} disabled={disabled} {...rest} />
      <Dot $checked={!!checked} $disabled={!!disabled} />
    </Wrapper>
  );
});
