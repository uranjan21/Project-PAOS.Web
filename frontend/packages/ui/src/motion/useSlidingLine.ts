import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { css } from 'styled-components';

/** Measures the selected tab so the one underline can slide to it (`slidingLine`). */
export function useSlidingLine(ref: RefObject<HTMLElement | null>, dep: unknown) {
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const measure = () => {
      const on = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      list.style.setProperty('--line-x', `${on?.offsetLeft ?? 0}px`);
      list.style.setProperty('--line-w', `${on?.offsetWidth ?? 0}`);
    };
    measure();
    // The first measure lands without a slide; later ones glide.
    const raf = requestAnimationFrame(() => list.setAttribute('data-line', 'on'));
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    ro?.observe(list);
    for (const tab of Array.from(list.children)) ro?.observe(tab);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
  }, [ref, dep]);
}

/** For the tab list itself, which must be the tabs' offset parent. */
export const slidingLine = css`
  --line-x: 0px;
  --line-w: 0;
  position: relative;
  &::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: 0;
    width: 1px;
    height: 3px;
    pointer-events: none;
    transform-origin: 0 50%;
    transform: translateX(var(--line-x)) scaleX(var(--line-w));
    background: ${({ theme }) => theme.color.primary};
  }
  &[data-line='on']::after {
    transition: transform ${({ theme }) => theme.motion.duration.normal} ${({ theme }) => theme.motion.easing.standard};
  }
`;
