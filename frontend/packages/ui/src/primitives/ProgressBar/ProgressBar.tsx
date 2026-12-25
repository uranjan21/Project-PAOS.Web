import styled, { useTheme } from 'styled-components';

export interface ProgressBarProps {
  /** 0..1+ (over 1 = overshoot, drawn full in `overColor`). */
  value: number;
  color?: string;
  overColor?: string;
  /** 0..1 pace tick, e.g. how far through the month we are. */
  marker?: number;
  height?: number;
  'aria-label'?: string;
}

const Track = styled.div<{ $h: number }>`
  position: relative;
  height: ${({ $h }) => $h}px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.color.sage};
`;
const Fill = styled.div<{ $w: number; $c: string }>`
  height: 100%;
  width: ${({ $w }) => $w * 100}%;
  border-radius: inherit;
  background: ${({ $c }) => $c};
  transition: width ${({ theme }) => theme.motion.duration.slow} ${({ theme }) => theme.motion.easing.standard};
`;
const Marker = styled.div<{ $at: number; $h: number }>`
  position: absolute;
  left: ${({ $at }) => $at * 100}%;
  top: -3px;
  width: 2px;
  height: ${({ $h }) => $h + 6}px;
  border-radius: 1px;
  background: ${({ theme }) => theme.color.foreground};
  opacity: 0.5;
`;

/** Thin bar: green fill on a pale sage pill track (phone `ProgressBar`). */
export function ProgressBar({ value, color, overColor, marker, height = 6, ...rest }: ProgressBarProps) {
  const over = value > 1;
  return (
    <Track $h={height} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(Math.max(value, 0), 1) * 100)} aria-label={rest['aria-label']}>
      <ThemedFill over={over} value={value} color={color} overColor={overColor} />
      {marker !== undefined && <Marker $at={Math.min(Math.max(marker, 0), 1)} $h={height} />}
    </Track>
  );
}

function ThemedFill({ over, value, color, overColor }: { over: boolean; value: number; color?: string; overColor?: string }) {
  const theme = useTheme();
  const c = over ? (overColor ?? theme.color.destructive) : (color ?? theme.color.sageText);
  return <Fill $w={Math.min(Math.max(value, 0), 1)} $c={c} />;
}
