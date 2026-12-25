import { forwardRef, useContext } from 'react';
import type { ButtonHTMLAttributes, ElementType, MouseEvent, ReactNode } from 'react';
import styled, { css } from 'styled-components';
import { focusRing } from '../../theme/mixins';
import { FormBusy, useWorking } from '../../motion/busy';
import { useLasting } from '../../motion/motion';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Stops further presses at once; the spinner only shows if the work lasts over 200ms.
   * Automatic when `onClick` returns a promise, or for the submit button of a form that is saving.
   */
  loading?: boolean;
  /** Slot before the label (e.g. <Icon />). */
  startIcon?: ReactNode;
  /** Slot after the label. */
  endIcon?: ReactNode;
  /** Sits on a hero card: outline / secondary / ghost turn white-on-green. */
  onHero?: boolean;
  /** Stretch to fill parent width. */
  fullWidth?: boolean;
  /**
   * Render as a different element or component (polymorphic).
   * e.g. `as="a"` for an external link, or `as={Link}` for a router link.
   * styled-components forwards the element; the props below cover the common
   * anchor / router-link attributes used alongside it.
   */
  as?: ElementType;
  /** Anchor href when rendered with `as="a"`. */
  href?: string;
  /** Anchor target when rendered with `as="a"`. */
  target?: string;
  /** Anchor rel when rendered with `as="a"`. */
  rel?: string;
  /** Router destination when rendered with `as={Link}`. */
  to?: string;
}

/* ── Style maps ──────────────────────────────────────────────────────── */

/* Phone kit (mobile/src/ui/Button.tsx): heights 32 / 38 / 42, radius md (14), semibold. */
const sizeStyles = {
  sm: css`
    height: 32px;
    padding: 0 ${({ theme }) => theme.spacing[4]};
    font-size: ${({ theme }) => theme.typography.fontSize.sm};
    gap: ${({ theme }) => theme.spacing[1.5]};
    border-radius: ${({ theme }) => theme.radii.md};
  `,
  md: css`
    height: 38px;
    padding: 0 ${({ theme }) => theme.spacing[5]};
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    gap: ${({ theme }) => theme.spacing[2]};
    border-radius: ${({ theme }) => theme.radii.md};
  `,
  lg: css`
    height: 42px;
    padding: 0 ${({ theme }) => theme.spacing[6]};
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    gap: ${({ theme }) => theme.spacing[2]};
    border-radius: ${({ theme }) => theme.radii.md};
  `,
  icon: css`
    height: 36px;
    width: 36px;
    padding: 0;
    border-radius: ${({ theme }) => theme.radii.md};
  `,
};

/*
 * primary = gold with dark ink (THE call to action, one per view); secondary = pale sage with
 * green ink; outline = 1.5px input-colour ring; ghost = text only. Fills carry emphasis, the rest
 * stay quiet. No shadows, nothing moves on press (phone parity, 2026-12-20).
 */
const variantStyles = {
  primary: css`
    background: ${({ theme }) => theme.color.primary};
    background-image: ${({ theme }) => theme.gradient.accent};
    color: ${({ theme }) => theme.color.primaryForeground};
    --icon-accent: currentColor;
    border: 1px solid transparent;
    &:hover:not(:disabled), &:active:not(:disabled) {
      background: ${({ theme }) => theme.color.primaryHover};
    }
  `,
  secondary: css`
    background: ${({ theme }) => theme.color.sage};
    color: ${({ theme }) => theme.color.sageText};
    border: 1px solid transparent;
    &:hover:not(:disabled) {
      background: ${({ theme }) => `color-mix(in srgb, ${theme.color.sage} 86%, ${theme.color.sageText})`};
    }
  `,
  outline: css`
    background: transparent;
    color: ${({ theme }) => theme.color.foreground};
    border: 1.5px solid ${({ theme }) => theme.color.input};
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.color.muted};
    }
  `,
  ghost: css`
    background: transparent;
    color: ${({ theme }) => theme.color.foreground};
    border: 1px solid transparent;
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.color.muted};
    }
  `,
  destructive: css`
    background: ${({ theme }) => theme.color.destructive};
    --icon-accent: currentColor;
    color: ${({ theme }) => theme.color.destructiveForeground};
    border: 1px solid transparent;
    &:hover:not(:disabled) {
      filter: brightness(1.08);
    }
  `,
  link: css`
    background: transparent;
    color: ${({ theme }) => theme.color.primaryText};
    border: none;
    padding: 0;
    height: auto;
    &:hover:not(:disabled) {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `,
};

/** On a hero card: outline/ghost/secondary turn white-on-green. Primary (gold) is unchanged. */
const onHeroStyles = css`
  &[data-variant='outline'] {
    color: ${({ theme }) => theme.color.heroForeground};
    border-color: rgba(255, 255, 255, 0.35);
    &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
  }
  &[data-variant='secondary'] {
    background: rgba(255, 255, 255, 0.16);
    color: ${({ theme }) => theme.color.heroForeground};
    &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.24); }
  }
  &[data-variant='ghost'], &[data-variant='link'] {
    color: ${({ theme }) => theme.color.heroForeground};
    &:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
  }
`;

/* ── Styled element ──────────────────────────────────────────────────── */

const StyledButton = styled.button<{
  $variant: ButtonVariant;
  $size: ButtonSize;
  $fullWidth: boolean;
  $loading: boolean;
  $onHero: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  white-space: nowrap;
  font-family: ${({ theme }) => theme.typography.fontFamily.sans};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  letter-spacing: ${({ theme }) => theme.typography.letterSpacing.normal};
  cursor: pointer;
  user-select: none;
  transition: background-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard},
              border-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard},
              color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard},
              filter ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.standard};

  ${focusRing}
  ${({ $size }) => sizeStyles[$size]}
  ${({ $variant }) => variantStyles[$variant]}

  ${({ $onHero }) => $onHero && onHeroStyles}
  ${({ $fullWidth }) => $fullWidth && css`width: 100%;`}

  &:disabled:not([aria-busy]) {
    opacity: 0.5;
    cursor: not-allowed;
  }

  ${({ $loading }) => $loading && css`
    cursor: progress;
    pointer-events: none;
  `}

  & > svg {
    width: 1em;
    height: 1em;
    flex-shrink: 0;
  }
`;

const Spinner = styled.span`
  display: inline-block;
  width: 1em;
  height: 1em;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ledgr-spin 0.6s linear infinite;
  @keyframes ledgr-spin {
    to { transform: rotate(360deg); }
  }
`;

/* ── Component ───────────────────────────────────────────────────────── */

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading: loadingProp = false,
    startIcon,
    endIcon,
    fullWidth = false,
    onHero = false,
    children,
    disabled,
    type = 'button',
    onClick,
    ...rest
  },
  ref,
) {
  const formBusy = useContext(FormBusy);
  const [working, start] = useWorking();
  const loading = loadingProp || working || (type === 'submit' && formBusy);
  const spinning = useLasting(loading);
  return (
    <StyledButton
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      $loading={loading}
      $onHero={onHero}
      data-variant={variant}
      onClick={onClick && ((e: MouseEvent<HTMLButtonElement>) => start(() => onClick(e)))}
      {...rest}
    >
      {spinning ? <Spinner aria-hidden="true" /> : startIcon}
      {children}
      {!spinning && endIcon}
    </StyledButton>
  );
});
