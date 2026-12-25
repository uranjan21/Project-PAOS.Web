import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import styled, { css, keyframes } from 'styled-components';
import { textRole } from '../../theme/mixins';
import { Portal } from '../../utils/Portal';
import { useFocusTrap, useScrollLock, useEscapeKey } from '../../utils/hooks';
import { useDragAway } from '../../motion/useDragAway';

export type SheetSide = 'left' | 'right' | 'top' | 'bottom';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: SheetSide;
  /** Pixel/percent size of the perpendicular axis. Default: 360px for left/right, 50% for top/bottom. */
  size?: string;
  title?: ReactNode;
  description?: ReactNode;
  hideCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  children: ReactNode;
}

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;

const slideMap = {
  left:   keyframes`from { transform: translateX(-100%); } to { transform: translateX(0); }`,
  right:  keyframes`from { transform: translateX(100%); }  to { transform: translateX(0); }`,
  top:    keyframes`from { transform: translateY(-100%); } to { transform: translateY(0); }`,
  bottom: keyframes`from { transform: translateY(100%); }  to { transform: translateY(0); }`,
};

const SKIRT: Record<SheetSide, string> = { left: '-32px 0 0 0', right: '32px 0 0 0', top: '0 -32px 0 0', bottom: '0 32px 0 0' };
const AWAY: Record<SheetSide, string> = { left: 'translateX(-105%)', right: 'translateX(105%)', top: 'translateY(-105%)', bottom: 'translateY(105%)' };
const EXIT_MS = 200;

const Overlay = styled.div<{ $out: boolean }>`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.overlay};
  background: ${({ theme }) => theme.color.overlay};
  animation: ${fadeIn} ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.enter};
  opacity: ${({ $out }) => ($out ? 0 : 1)};
  pointer-events: ${({ $out }) => ($out ? 'none' : 'auto')};
  transition: opacity ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.exit};
`;

const Surface = styled.div<{ $side: SheetSide; $size: string }>`
  position: fixed;
  z-index: ${({ theme }) => theme.zIndex.modal};
  background: ${({ theme }) => theme.color.sheet};
  color: ${({ theme }) => theme.color.cardForeground};
  /* Phone parity: rounded xl on the free edge, no hairline. */
  border-radius: ${({ theme, $side }) =>
    $side === 'bottom' ? `${theme.radii.xl} ${theme.radii.xl} 0 0` :
    $side === 'top' ? `0 0 ${theme.radii.xl} ${theme.radii.xl}` :
    $side === 'left' ? `0 ${theme.radii.xl} ${theme.radii.xl} 0` :
    `${theme.radii.xl} 0 0 ${theme.radii.xl}`};
  overflow: hidden;
  /* Was shadow.xl while Dialog used elevation[4] — one scale for modal
     surfaces. The fill stays opaque color.card, unlike the glass Dialog:
     a Sheet is an anchored edge panel that hosts long forms, and page
     content blurring behind a form field is noise, not depth. */
  /* The solid half is a skirt behind the anchored edge: pulled past it, the sheet never shows a gap. */
  box-shadow: ${({ theme, $side }) => `${SKIRT[$side]} ${theme.color.sheet}, ${theme.elevation[4]}`};
  display: flex;
  flex-direction: column;
  outline: none;
  /* Sideways drags are the sheet's (useDragAway); up and down still scroll its content. */
  &, & > * { touch-action: ${({ $side }) => ($side === 'left' || $side === 'right' ? 'pan-y' : 'auto')}; }
  animation: ${({ $side }) => slideMap[$side]} ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.enter};

  ${({ $side, $size }) => {
    switch ($side) {
      case 'left':   return css`top: 0; left: 0; bottom: 0; width: min(${$size}, 100vw);`;
      case 'right':  return css`top: 0; right: 0; bottom: 0; width: min(${$size}, 100vw);`;
      case 'top':    return css`top: 0; left: 0; right: 0; height: min(${$size}, 100vh);`;
      case 'bottom': return css`bottom: 0; left: 0; right: 0; height: min(${$size}, 100vh);`;
    }
  }}
`;

const Grabber = styled.div`
  align-self: center;
  /* 44px to hold, 4px to see. */
  position: relative;
  && { touch-action: none; }
  &::before { content: ''; position: absolute; inset: -20px -80px; }
  width: 40px;
  height: 4px;
  margin-top: ${({ theme }) => theme.spacing[2]};
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.color.subtle};
  flex-shrink: 0;
`;

const Header = styled.div`
  padding: ${({ theme }) => `${theme.spacing[5]} ${theme.spacing[6]} ${theme.spacing[3]}`};
  padding-right: ${({ theme }) => theme.spacing[12]};
`;

const Body = styled.div`
  padding: ${({ theme }) => `${theme.spacing[5]} ${theme.spacing[6]}`};
  overflow-y: auto;
  flex: 1;
`;

// Was serif — a design-system-level violation of the "no serif in UI" rule,
// which meant every Sheet title rendered in Playfair.
const Title = styled.h2`
  ${textRole('title-s')}
  margin: 0;
`;

const Description = styled.p`
  margin: ${({ theme }) => `${theme.spacing[1]} 0 0`};
  color: ${({ theme }) => theme.color.mutedForeground};
  font-size: ${({ theme }) => theme.typography.fontSize.base};
`;

const CloseButton = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing[3]};
  right: ${({ theme }) => theme.spacing[3]};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.radii.full};
  color: ${({ theme }) => theme.color.mutedForeground};
  background: ${({ theme }) => theme.color.muted};
  cursor: pointer;
  &:hover { background: ${({ theme }) => theme.color.sage}; color: ${({ theme }) => theme.color.foreground}; }
  /* The corner is the easiest place to aim for, so the target runs right into it. */
  &::before { content: ''; position: absolute; inset: -12px; }
  &:focus-visible { outline: 2px solid ${({ theme }) => theme.color.ring}; outline-offset: 2px; }
  & svg { width: 16px; height: 16px; }
`;

function defaultSize(side: SheetSide) {
  return side === 'left' || side === 'right' ? '360px' : '50vh';
}

export function Sheet({
  open,
  onOpenChange,
  side = 'right',
  size,
  title,
  description,
  hideCloseButton = false,
  closeOnOverlayClick = true,
  closeOnEscape = true,
  children,
}: SheetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useScrollLock(open);
  useFocusTrap(containerRef, open);
  useEscapeKey(() => onOpenChange(false), open && closeOnEscape);

  // Stays on screen for its own exit, still showing what it held: callers clear `children` as they close.
  const [shown, setShown] = useState(open);
  const [visit, setVisit] = useState(0);
  const [was, setWas] = useState(open);
  // Every opening is a fresh visit, even one that interrupts the exit: no form keeps its old state.
  if (open !== was) { setWas(open); if (open) { setShown(true); setVisit(visit + 1); } }
  const last = useRef({ title, description, children });
  if (open) last.current = { title, description, children };
  const body = last.current;
  useEffect(() => {
    if (open || !shown) return;
    const id = window.setTimeout(() => setShown(false), EXIT_MS);
    return () => window.clearTimeout(id);
  }, [open, shown]);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (open) { el.style.transition = ''; el.style.transform = ''; return; }
    el.style.animation = 'none';
    el.style.transition = `transform ${EXIT_MS}ms cubic-bezier(0.4, 0, 1, 1)`;
    el.style.transform = AWAY[side];
  }, [open, side]);
  useDragAway(containerRef, {
    edge: side,
    enabled: open && !hideCloseButton,
    onDismiss: () => onOpenChange(false),
    handle: side === 'left' || side === 'right' ? undefined : '[data-grabber]',
  });

  if (!open && !shown) return null;

  return (
    <Portal>
      <Overlay $out={!open} onClick={closeOnOverlayClick ? () => onOpenChange(false) : undefined} />
      <Surface
        ref={containerRef}
        $side={side}
        $size={size ?? defaultSize(side)}
        key={visit}
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-hidden={!open || undefined}
        aria-labelledby={body.title ? titleId : undefined}
        aria-describedby={body.description ? descId : undefined}
        tabIndex={-1}
        style={open ? undefined : { pointerEvents: 'none' }}
        onClick={(e) => e.stopPropagation()}
      >
        {side === 'bottom' && <Grabber data-grabber aria-hidden="true" />}
        {(body.title || body.description) && (
          <Header>
            {body.title && <Title id={titleId}>{body.title}</Title>}
            {body.description && <Description id={descId}>{body.description}</Description>}
          </Header>
        )}
        <Body>{body.children}</Body>
        {!hideCloseButton && (
          <CloseButton onClick={() => onOpenChange(false)} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </CloseButton>
        )}
      </Surface>
    </Portal>
  );
}
