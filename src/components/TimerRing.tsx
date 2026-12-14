import React from 'react';
import { TimerPhase } from '../types';

interface TimerRingProps {
  progress: number; // 0 to 1
  phase: TimerPhase;
  timeText: string;
  statusLabel: string;
  subLabel: string;
}

const SIZE = 236;
const STROKE = 11;
const RADIUS = (SIZE - STROKE * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const TimerRing: React.FC<TimerRingProps> = ({
  progress,
  phase,
  timeText,
  statusLabel,
  subLabel,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const dashOffset = CIRCUMFERENCE * (1 - clamped);
  const gradId = phase === 'eating' ? 'fastRingEatGrad' : 'fastRingGrad';

  // 4 cardinal subtle tick marks (12, 3, 6, 9 o'clock)
  const ticks = [0, 90, 180, 270];

  return (
    <div className="timer-ring-wrap">
      <svg
        className="timer-ring-svg"
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="fastRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-end)" />
          </linearGradient>
          <linearGradient id="fastRingEatGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--success)" />
            <stop offset="100%" stopColor="var(--success-end)" />
          </linearGradient>
        </defs>

        {ticks.map((deg) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const r1 = RADIUS + 9;
          const r2 = RADIUS + 13;
          const cx = SIZE / 2;
          const cy = SIZE / 2;
          return (
            <line
              key={deg}
              x1={cx + r1 * Math.cos(rad)}
              y1={cy + r1 * Math.sin(rad)}
              x2={cx + r2 * Math.cos(rad)}
              y2={cy + r2 * Math.sin(rad)}
              stroke="var(--border-strong)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}

        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--bg-surface-hover)"
          strokeWidth={STROKE}
        />

        <circle
          className="timer-ring-progress"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </svg>

      <div className="timer-ring-center">
        <span className={`ring-status ${phase}`}>{statusLabel}</span>
        <div className="timer-digits tabular-nums" aria-live="polite">
          {timeText}
        </div>
        <span className="ring-sublabel tabular-nums">{subLabel}</span>
      </div>
    </div>
  );
};
