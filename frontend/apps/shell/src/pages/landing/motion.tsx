import { useEffect, useRef, useState, type ReactNode } from 'react'
import styled, { css, keyframes } from 'styled-components'

export const rise = keyframes`from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; }`

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const Wrap = styled.div<{ $in: boolean }>`
  min-width: 0;
  > * { height: 100%; box-sizing: border-box; }
  ${({ $in }) => $in && css`@media (prefers-reduced-motion: no-preference) { animation: ${rise} 400ms cubic-bezier(0, 0, 0.2, 1) both; }`}
`

/** Rises into view on first scroll. Content is visible by default, so nothing is lost if this never fires. */
export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || reduced() || !('IntersectionObserver' in window) || el.getBoundingClientRect().top < window.innerHeight) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <Wrap ref={ref} $in={seen} style={{ animationDelay: `${delay}ms` }}>{children}</Wrap>
}

/** Counts up to `to` once. Starts at the real value, so a background tab never shows zero. */
export function useCountUp(to: number, ms = 900) {
  const [value, setValue] = useState(to)
  useEffect(() => {
    if (reduced()) return
    let frame = 0
    let start = 0
    const tick = (now: number) => {
      start ||= now
      const t = Math.min((now - start) / ms, 1)
      setValue(Math.round(to * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, ms])
  return value
}
