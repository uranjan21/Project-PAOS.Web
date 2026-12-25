import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import styled, { css } from 'styled-components';
import { textRole, truncate } from '../../theme/mixins';

/**
 * Card — the app's primary surface. Phone parity (2026-12-20): `flat` = cream card with a
 * hairline, radius lg (20), NO shadow; `hero` = the deep-green hero card (radius xl, white text,
 * gold actions) — at most one per screen; `sage` = pale sage panel. Legacy variants
 * (raised/floating/glass/gradient/outline/ghost) are kept so call sites compile; they all
 * resolve to flat-style surfaces now.
 */

export type CardVariant =
  | 'flat' | 'hero' | 'sage' | 'raised' | 'floating' | 'glass' | 'gradient' | 'outline' | 'ghost'
  /** @deprecated legacy names — `default` -> `flat`, `elevated` -> `raised`. */
  | 'default' | 'elevated';

/** The variants that actually have styles; legacy names resolve into these. */
type ResolvedCardVariant = Exclude<CardVariant, 'default' | 'elevated'>;
export type CardSize = 'sm' | 'md' | 'lg' | 'none';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional section heading rendered in the card header row. */
  title?: string;
  /** Optional subtitle rendered below the title. */
  subtitle?: string;
  /** Icon rendered left of the title. */
  icon?: ReactNode;
  /** Action element (button/link) rendered right of the title. */
  action?: ReactNode;
  /** Visual style variant. */
  variant?: CardVariant;
  /** Apply hover lift. */
  interactive?: boolean;
  /** Alias for interactive, kept for backwards compatibility. */
  hoverable?: boolean;
  /** Controls the internal padding. */
  size?: CardSize;
  /** Remove padding so children can manage it (equivalent to size="none"). */
  noPadding?: boolean;
  /**
   * Entrance animation. Deprecated — animate at the call site with the
   * `useMotion()` hook instead, so `prefers-reduced-motion` is honoured.
   */
  fadeIn?: 'none' | 'up';
  /** @deprecated paired with `fadeIn`. */
  delay?: 0 | 100 | 200 | 300;
}

const SIZE_PADDING: Record<CardSize, ReturnType<typeof css>> = {
  sm: css`
    padding: ${({ theme }) => theme.spacing[3]};
  `,
  md: css`
    padding: ${({ theme }) => theme.spacing[4]};
    @media ${({ theme }) => theme.media.sm} {
      padding: ${({ theme }) => theme.spacing[5]};
    }
  `,
  lg: css`
    padding: ${({ theme }) => theme.spacing[5]};
    @media ${({ theme }) => theme.media.sm} {
      padding: ${({ theme }) => theme.spacing[6]};
    }
  `,
  none: css`
    padding: 0;
  `,
};

const flatSurface = css`
  background: ${({ theme }) => theme.color.card};
  border: ${({ theme }) => theme.border.hairline} solid ${({ theme }) => theme.color.border};
  box-shadow: none;
`;

const variantStyles: Record<ResolvedCardVariant, ReturnType<typeof css>> = {
  flat: flatSurface,
  raised: flatSurface,
  floating: flatSurface,
  glass: flatSurface,
  gradient: css`
    background: ${({ theme }) => theme.color.sage};
    border: ${({ theme }) => theme.border.hairline} solid ${({ theme }) => theme.color.border};
  `,
  sage: css`
    background: ${({ theme }) => theme.color.sage};
    border: ${({ theme }) => theme.border.hairline} solid transparent;
  `,
  /** Deep palette gradient + white text. Children use `theme.color.heroForeground` / `heroMuted`. */
  hero: css`
    background: ${({ theme }) => theme.color.primaryDeep};
    background-image: ${({ theme }) => theme.gradient.hero};
    border: none;
    color: ${({ theme }) => theme.color.heroForeground};
    --card-fg: ${({ theme }) => theme.color.heroForeground};
    h2, h3 { color: ${({ theme }) => theme.color.heroForeground}; }
    p { color: ${({ theme }) => theme.color.heroMuted}; }
  `,
  outline: css`
    background: transparent;
    border: ${({ theme }) => theme.border.hairline} solid ${({ theme }) => theme.color.border};
  `,
  ghost: css`
    background: transparent;
    border: none;
  `,
};

const StyledCard = styled.div<{
  $variant: ResolvedCardVariant;
  $interactive: boolean;
  $size: CardSize;
}>`
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: ${({ $variant, theme }) => ($variant === 'hero' ? theme.radii.xl : theme.radii.lg)};
  color: ${({ theme }) => theme.color.cardForeground};
  ${({ $size }) => SIZE_PADDING[$size]}
  ${({ $variant }) => variantStyles[$variant]}

  transition:
    border-color ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard};

  ${({ $interactive, theme }) =>
    $interactive &&
    css`
      cursor: pointer;
      &:hover {
        border-color: ${theme.color.input};
      }
      &:focus-visible {
        outline: ${theme.border.focus} solid ${theme.color.ring};
        outline-offset: 2px;
      }
    `}
`;

/*
 * The full-width rule under every card header was the strongest "admin
 * template" cue in the app — a card that announces its own sections reads as
 * a report, not a product surface. Separation is spacing now.
 */
export const CardHeader = styled.div<{ $inset?: boolean }>`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-bottom: ${({ theme }) => theme.spacing[4]};

  flex-wrap: wrap;
  @media ${({ theme }) => theme.media.sm} {
    flex-wrap: nowrap;
    align-items: center;
  }

  /* When the parent Card has no padding, the header supplies its own inset. */
  ${({ $inset, theme }) =>
    $inset &&
    css`
      padding: ${theme.spacing[5]} ${theme.spacing[5]} 0;
      margin-bottom: ${theme.spacing[4]};
    `}
`;

export const TitleGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2.5]};
  min-width: 0;

  /* The icon gets a tinted chip rather than floating bare beside the title —
     it anchors the header row and echoes PageHeader's icon treatment. */
  & > [data-card-icon] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: ${({ theme }) => theme.radii.sm};
    background: ${({ theme }) => theme.color.sage};
    color: ${({ theme }) => theme.color.sageText};
  }

  & > svg,
  & > [data-card-icon] > svg {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
  }

  & > svg {
    color: ${({ theme }) => theme.color.mutedForeground};
  }
`;

export const CardTitle = styled.h2`
  ${textRole('title-s')}
  ${truncate}
  /* 17px reads as a page-section heading; a card heading sits one step down. */
  font-size: ${({ theme }) => theme.typography.fontSize.base};
  line-height: 1.3;
  margin: 0;
  color: ${({ theme }) => theme.color.foreground};
`;

export const CardSubtitle = styled.p`
  ${textRole('body-s')}
  margin: ${({ theme }) => `${theme.spacing[0.5]} 0 0`};
  color: ${({ theme }) => theme.color.mutedForeground};

  /* Hidden on mobile to protect vertical space for primary content. */
  display: none;
  @media ${({ theme }) => theme.media.sm} {
    display: block;
  }
`;

export const CardDescription = styled.p`
  ${textRole('body-m')}
  color: ${({ theme }) => theme.color.mutedForeground};
  margin: 0;
`;

export const CardContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[3]};
  min-width: 0;
`;

export const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing[2]};
  padding-top: ${({ theme }) => theme.spacing[4]};
  margin-top: ${({ theme }) => theme.spacing[4]};
  border-top: ${({ theme }) => theme.border.hairline} solid ${({ theme }) => theme.color.border};
`;

const ActionSlot = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  flex-shrink: 0;
`;

/** Legacy variant names kept working so ~200 call sites need no edit. */
const VARIANT_ALIAS: Record<string, ResolvedCardVariant> = {
  default: 'flat',
  elevated: 'raised',
};

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    title,
    subtitle,
    icon,
    action,
    variant = 'flat',
    interactive = false,
    hoverable = false,
    size = 'lg',
    noPadding = false,
    // Accepted and ignored: entrance animation moved to useMotion() at the
    // call site so it can honour prefers-reduced-motion.
    fadeIn: _fadeIn,
    delay: _delay,
    children,
    ...rest
  },
  ref,
) {
  const effectiveSize = noPadding ? 'none' : size;
  const isInteractive = interactive || hoverable;
  const resolvedVariant = VARIANT_ALIAS[variant] ?? (variant as ResolvedCardVariant);

  return (
    <StyledCard
      ref={ref}
      $variant={resolvedVariant}
      $interactive={isInteractive}
      $size={effectiveSize}
      tabIndex={isInteractive ? 0 : undefined}
      {...rest}
    >
      {(title || subtitle || icon || action) && (
        <CardHeader $inset={effectiveSize === 'none'}>
          <TitleGroup>
            {/*
              Card icons are decorative — the title beside them carries the
              meaning — so they are hidden from assistive tech. PageHeader and
              EmptyState already did this; Card did not, which is why a live
              a11y scan found 15 unhidden SVGs on the dashboard alone.
            */}
            {icon && <span data-card-icon aria-hidden="true">{icon}</span>}
            <div style={{ minWidth: 0 }}>
              {title && <CardTitle>{title}</CardTitle>}
              {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
            </div>
          </TitleGroup>
          {action && <ActionSlot>{action}</ActionSlot>}
        </CardHeader>
      )}
      {children}
    </StyledCard>
  );
});
