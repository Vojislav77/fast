import React from 'react';
import { WeightEntry } from '../types';

interface WeightChartProps {
  entries: WeightEntry[];
  compact?: boolean;
}

export const WeightChart: React.FC<WeightChartProps> = ({ entries, compact = false }) => {
  const recent = entries.slice(-14);

  if (recent.length === 0) {
    return (
      <div className={`weight-chart-empty${compact ? ' compact' : ''}`}>
        No weight entries yet.
      </div>
    );
  }

  if (recent.length === 1) {
    return (
      <div className={`weight-chart-empty${compact ? ' compact' : ''}`}>
        Log one more weigh-in to see your trend line.
      </div>
    );
  }

  const W = compact ? 360 : 620;
  const H = compact ? 92 : 176;
  const padX = compact ? 18 : 34;
  const padTop = compact ? 14 : 22;
  const padBottom = compact ? 18 : 28;

  const vals = recent.map((e) => e.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = Math.max(maxVal - minVal, 1);
  const yMin = minVal - span * 0.18;
  const yMax = maxVal + span * 0.18;

  const xs = recent.map((_, i) => padX + (i / (recent.length - 1)) * (W - padX * 2));
  const ys = vals.map(
    (v) => padTop + (1 - (v - yMin) / (yMax - yMin)) * (H - padTop - padBottom)
  );

  const lineD = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${xs[xs.length - 1].toFixed(1)},${(H - padBottom).toFixed(1)} L${xs[0].toFixed(1)},${(H - padBottom).toFixed(1)} Z`;

  return (
    <div className={`weight-chart-wrap${compact ? ' compact' : ''}`}>
      <svg
        className="weight-chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Weight trend chart"
      >
        <defs>
          <linearGradient id={compact ? 'weightAreaCompact' : 'weightAreaFull'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--rose)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--rose)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal guide lines */}
        <line
          x1={padX}
          y1={padTop}
          x2={W - padX}
          y2={padTop}
          stroke="var(--border-subtle)"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={H - padBottom}
          x2={W - padX}
          y2={H - padBottom}
          stroke="var(--border-subtle)"
        />

        <path d={areaD} fill={`url(#${compact ? 'weightAreaCompact' : 'weightAreaFull'})`} />
        <path
          d={lineD}
          fill="none"
          stroke="var(--rose)"
          strokeWidth={compact ? 2.2 : 2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {xs.map((x, i) => (
          <g key={`${recent[i].date}-${i}`}>
            <circle
              cx={x}
              cy={ys[i]}
              r={compact ? 3.2 : 4}
              fill="var(--bg-surface)"
              stroke="var(--rose)"
              strokeWidth={2}
            />
            {!compact && recent.length <= 10 && (
              <text
                x={x}
                y={ys[i] - 10}
                textAnchor="middle"
                className="weight-chart-label tabular-nums"
              >
                {vals[i]}
              </text>
            )}
          </g>
        ))}

        {!compact && (
          <>
            <text x={padX} y={H - 6} textAnchor="start" className="weight-chart-axis">
              {recent[0].date.slice(4, 10)}
            </text>
            <text x={W - padX} y={H - 6} textAnchor="end" className="weight-chart-axis">
              {recent[recent.length - 1].date.slice(4, 10)}
            </text>
          </>
        )}
      </svg>
    </div>
  );
};
