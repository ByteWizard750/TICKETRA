import type { DerivedEventStatus } from '../lib/derive';

const STATUS_STYLE: Record<DerivedEventStatus, string> = {
  'ON SALE': 'text-forest',
  'FEW LEFT': 'text-vermilion-deep',
  'SOLD OUT': 'text-muted',
  STARTED: 'text-muted',
};

export interface StatusWordProps {
  status: DerivedEventStatus;
  className?: string;
}

export function StatusWord({ status, className = '' }: StatusWordProps) {
  return (
    <span
      className={`font-mono text-[11px] font-medium uppercase tracking-[0.1em] ${STATUS_STYLE[status]} ${className}`.trim()}
    >
      {status}
    </span>
  );
}
