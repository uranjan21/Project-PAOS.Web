import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { rubber } from './rubber';

export interface DragAwayOptions {
  /** Edge the panel is anchored to: dragging towards it dismisses, away from it stretches and springs back. */
  edge: 'left' | 'right' | 'top' | 'bottom';
  enabled: boolean;
  onDismiss: () => void;
  /** Only drags that start inside this selector count (e.g. a sheet's grabber). Default: the whole panel. */
  handle?: string;
}

const scrollsSideways = (from: Element | null, root: Element) => {
  for (let el = from; el && el !== root; el = el.parentElement) {
    if (el.matches('input, textarea, select, [data-no-drag]')) return true;
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
};

/** Touch dragging for edge panels, with a rubber band past the open position. Mouse and keyboard are untouched. */
export function useDragAway(ref: RefObject<HTMLElement | null>, { edge, enabled, onDismiss, handle }: DragAwayOptions) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const horizontal = edge === 'left' || edge === 'right';
    const out = edge === 'left' || edge === 'top' ? -1 : 1;
    let id: number | null = null;
    let start = { x: 0, y: 0, t: 0 };
    let dragging = false;
    let moved = 0;
    let back = 0;

    const place = (px: number, animate: boolean) => {
      el.style.transition = animate ? 'transform 260ms cubic-bezier(0.2, 0, 0, 1)' : 'none';
      el.style.transform = `${horizontal ? 'translateX' : 'translateY'}(${px}px)`;
    };
    const down = (e: PointerEvent) => {
      if (id !== null || e.pointerType === 'mouse') return;
      const t = e.target as Element;
      if (handle ? !t.closest(handle) : scrollsSideways(t, el)) return;
      id = e.pointerId; start = { x: e.clientX, y: e.clientY, t: e.timeStamp }; dragging = false; moved = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      const along = horizontal ? dx : dy, across = horizontal ? dy : dx;
      if (!dragging) {
        if (Math.abs(across) > 10 && Math.abs(across) > Math.abs(along)) { id = null; return; }
        if (Math.abs(along) < 8) return;
        dragging = true;
        el.setPointerCapture?.(e.pointerId);
        el.style.animation = 'none';
      }
      moved = along * out;
      place(moved > 0 ? along : rubber(along), false);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (!dragging) return;
      dragging = false;
      // The tap that ends a drag must not press whatever is under the finger.
      const swallow = (c: MouseEvent) => { c.stopPropagation(); c.preventDefault(); };
      el.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 50);
      const size = horizontal ? el.offsetWidth : el.offsetHeight;
      const speed = moved / Math.max(1, e.timeStamp - start.t);
      if (e.type === 'pointerup' && (moved > size * 0.35 || (moved > 40 && speed > 0.5))) {
        dismiss.current();
        // Still here means the close was refused: go home.
        back = window.setTimeout(() => place(0, true), 300);
      } else place(0, true);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      window.clearTimeout(back);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [ref, edge, enabled, handle]);
}
