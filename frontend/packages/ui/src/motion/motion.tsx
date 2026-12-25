/**
 * The motion pieces behind the nine interaction rules (frontend/CLAUDE.md, "Interaction rules").
 * CSS only, so the reduced-motion rule in GlobalStyles switches all of it off.
 */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import styled, { css, keyframes } from 'styled-components';

/* ── Pulse to confirm ────────────────────────────────────────────────── */

const pulseFrames = (color: string) => keyframes`
  0%   { transform: scale(1);    box-shadow: 0 0 0 0 color-mix(in srgb, ${color} 45%, transparent); }
  35%  { transform: scale(1.14); }
  100% { transform: scale(1);    box-shadow: 0 0 0 10px transparent; }
`;

/** True for one beat after `on` turns true. Never on first render, so a list of done items stays still. */
export function usePulse(on: boolean): boolean {
  const was = useRef(on);
  const [beat, setBeat] = useState(false);
  useEffect(() => {
    const started = on && !was.current;
    was.current = on;
    if (!started) { setBeat(false); return; }
    setBeat(true);
    const id = window.setTimeout(() => setBeat(false), 480);
    return () => window.clearTimeout(id);
  }, [on]);
  return beat;
}

/** Pair with `usePulse`: put `data-pulse={beat || undefined}` on the element. */
export const pulse = css`
  &[data-pulse] {
    animation: ${({ theme }) => pulseFrames(theme.color.success)} 420ms ${({ theme }) => theme.motion.easing.standard};
  }
`;

/* ── Reveal with masks ───────────────────────────────────────────────── */

const wipeX = keyframes`from { clip-path: inset(-8px 100% -8px 0); } to { clip-path: inset(-8px -8px -8px 0); }`;
const wipeY = keyframes`from { clip-path: inset(100% -8px 0 -8px); } to { clip-path: inset(-24px -8px 0 -8px); }`;

/** Draws a line chart in, left to right. */
export const wipeIn = css`animation: ${wipeX} 640ms ${({ theme }) => theme.motion.easing.standard} backwards;`;
/** Grows columns up from the axis. */
export const wipeUp = css`animation: ${wipeY} 480ms ${({ theme }) => theme.motion.easing.standard} backwards;`;

const RevealRoot = styled.div<{ $open: boolean }>`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? '1fr' : '0fr')};
  transition: grid-template-rows ${({ theme }) => theme.motion.duration.slow} ${({ theme }) => theme.motion.easing.standard};

  /* Closed content is hidden once the mask has shut, so it can't be tabbed to or read out. */
  & > div {
    min-height: 0;
    overflow: hidden;
    visibility: ${({ $open }) => ($open ? 'visible' : 'hidden')};
    opacity: ${({ $open }) => ($open ? 1 : 0)};
    transition: opacity ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard},
                visibility 0s linear ${({ $open, theme }) => ($open ? '0s' : theme.motion.duration.slow)};
  }
`;

/** Opens content in place, under the row that owns it, by growing a mask. Pair with `RevealChevron`. */
export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  return <RevealRoot $open={open} aria-hidden={!open || undefined}><div>{children}</div></RevealRoot>;
}

const Chevron = styled.svg<{ $open: boolean }>`
  flex-shrink: 0;
  transform: rotate(${({ $open }) => ($open ? '180deg' : '0deg')});
  transition: transform ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard};
`;

/** One chevron that turns over (down = closed), instead of swapping two icons. */
export function RevealChevron({ open, size = 16 }: { open: boolean; size?: number }) {
  return (
    <Chevron $open={open} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </Chevron>
  );
}

/* ── Crossfade icon with blur ────────────────────────────────────────── */

const iconIn = keyframes`from { opacity: 0; transform: scale(0.6); filter: blur(4px); } to { opacity: 1; transform: none; filter: blur(0); }`;
const iconOut = keyframes`from { opacity: 1; transform: none; filter: blur(0); } to { opacity: 0; transform: scale(0.6); filter: blur(4px); }`;

const SwapRoot = styled.span`
  display: inline-grid;
  place-items: center;
  & > span { grid-area: 1 / 1; display: inline-flex; }
  & > [data-swap='in'] { animation: ${iconIn} ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard}; }
  & > [data-swap='out'] { pointer-events: none; animation: ${iconOut} ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard} forwards; }
`;

/** Crossfades between two icons through a short blur whenever `id` changes. */
export function IconSwap({ id, children }: { id: string; children: ReactNode }) {
  const [cur, setCur] = useState({ id, node: children });
  const [old, setOld] = useState<{ id: string; node: ReactNode } | null>(null);
  if (cur.id !== id) { setOld(cur); setCur({ id, node: children }); }
  useEffect(() => {
    if (!old) return;
    const t = window.setTimeout(() => setOld(null), 220);
    return () => window.clearTimeout(t);
  }, [old]);
  return (
    <SwapRoot>
      {old && <span key={`out-${old.id}`} data-swap="out" aria-hidden="true">{old.node}</span>}
      <span key={id} data-swap={old ? 'in' : undefined}>{children}</span>
    </SwapRoot>
  );
}

/* ── Doherty threshold ───────────────────────────────────────────────── */

/** `on`, but only once it has lasted `ms`. Quick work never flashes a spinner. */
export function useLasting(on: boolean, ms = 200): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) { setLate(false); return; }
    const id = window.setTimeout(() => setLate(true), ms);
    return () => window.clearTimeout(id);
  }, [on, ms]);
  return on && late;
}
