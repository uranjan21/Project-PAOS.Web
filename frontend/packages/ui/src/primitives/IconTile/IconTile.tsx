import type { ReactNode } from 'react';
import styled from 'styled-components';

export interface IconTileProps {
  children: ReactNode;
  /** Hue for the glyph (soft) or the fill (solid). Defaults to sage-green / deep palette colour. */
  color?: string;
  /** soft = bare line glyph (phone default: icons carry no background); solid = fill + white glyph. */
  variant?: 'soft' | 'solid';
  size?: number;
  className?: string;
}

const Tile = styled.span<{ $size: number; $solid: boolean; $color?: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: ${({ $size }) => Math.round($size * 0.3)}px;
  background: ${({ $solid, $color, theme }) => ($solid ? ($color ?? theme.color.primaryDeep) : 'transparent')};
  color: ${({ $solid, $color, theme }) => ($solid ? '#ffffff' : ($color ?? theme.color.sageText))};
  & > svg { width: ${({ $size, $solid }) => Math.round($size * ($solid ? 0.5 : 0.62))}px; height: ${({ $size, $solid }) => Math.round($size * ($solid ? 0.5 : 0.62))}px; stroke-width: 1.6; }
`;

/** Icon in a square footprint (phone `IconTile`). Pass a lucide icon element as children. */
export function IconTile({ children, color, variant = 'soft', size = 34, className }: IconTileProps) {
  return <Tile aria-hidden="true" $size={size} $solid={variant === 'solid'} $color={color} className={className}>{children}</Tile>;
}
