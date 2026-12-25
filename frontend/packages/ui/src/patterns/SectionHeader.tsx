import type { ReactNode } from 'react';
import styled from 'styled-components';

export interface SectionHeaderProps {
  /** Semibold section title. */
  title: ReactNode;
  /** Uppercase tracked eyebrow above the title. */
  eyebrow?: ReactNode;
  /** Label of the green link on the right, e.g. "See all". Rendered with a › chevron. */
  actionLabel?: string;
  onAction?: () => void;
  /** Use instead of `onAction` for a real link (renders an <a>). */
  actionHref?: string;
  /** Fully custom right-hand slot (replaces the See-all link). */
  action?: ReactNode;
  className?: string;
}

const Row = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[3]};
  margin: ${({ theme }) => `${theme.spacing[5]} 0 ${theme.spacing[3]}`};
`;
const Texts = styled.div`min-width: 0;`;
const Eyebrow = styled.div`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.mutedForeground};
  margin-bottom: 2px;
`;
const Title = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.typography.fontSize.lg};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  color: ${({ theme }) => theme.color.foreground};
`;
const linkCss = (p: { theme: import('styled-components').DefaultTheme }) => `
  display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0;
  font-family: inherit; font-size: ${p.theme.typography.fontSize.sm};
  font-weight: ${p.theme.typography.fontWeight.semibold};
  color: ${p.theme.color.primaryText}; background: none; border: 0; padding: 4px 0; cursor: pointer;
  text-decoration: none;
  &:hover { text-decoration: underline; }
  &:focus-visible { outline: 2px solid ${p.theme.color.ring}; outline-offset: 2px; border-radius: ${p.theme.radii.xs}; }
`;
const LinkBtn = styled.button`${linkCss}`;
const LinkA = styled.a`${linkCss}`;

/** Eyebrow + semibold title + green "See all ›". Put one above every block on overview pages. */
export function SectionHeader({ title, eyebrow, actionLabel, onAction, actionHref, action, className }: SectionHeaderProps) {
  const link = actionLabel
    ? actionHref
      ? <LinkA href={actionHref}>{actionLabel} <span aria-hidden="true">›</span></LinkA>
      : <LinkBtn type="button" onClick={onAction}>{actionLabel} <span aria-hidden="true">›</span></LinkBtn>
    : null;
  return (
    <Row className={className}>
      <Texts>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <Title>{title}</Title>
      </Texts>
      {action ?? link}
    </Row>
  );
}
