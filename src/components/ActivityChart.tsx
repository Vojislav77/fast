import React from 'react';
import { HistoryEntry } from '../types';
import { formatDurationMinutes, parseDurationToMinutes } from '../utils/storage';

interface ActivityChartProps {
  history: HistoryEntry[];
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ history }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - idx));
    return d;
  });

  const totals = days.map((day) => {
    let mins = 0;
    for (const entry of history) {
      if (!entry.ts) continue;
      const d = new Date(entry.ts);
      d.setHours(0, 0, 0, 0);
      if (d.getTime() === day.getTime()) {
        mins += parseDurationToMinutes(entry.duration);
      }
    }
    return mins;
  });

  const hasData = totals.some((m) => m > 0);
  const maxMins = Math.max(...totals, 16 * 60);

  return (
    <div className="activity-chart">
      <div className="activity-bars" role="img" aria-label="7-day fasting activity">
        {days.map((day, idx) => {
          const mins = totals[idx];
          const pct = mins > 0 ? Math.max(10, Math.round((mins / maxMins) * 100)) : 0;
          const label = day.toLocaleDateString('en-US', { weekday: 'short' });
          const isToday = idx === 6;
          return (
            <div className="activity-col" key={day.toISOString()}>
              <span className="activity-val tabular-nums">
                {mins > 0 ? formatDurationMinutes(mins) : ''}
              </span>
              <div className="activity-bar-track">
                <div
                  className={`activity-bar-fill${isToday ? ' today' : ''}`}
                  style={{ height: `${pct}%` }}
                  title={mins > 0 ? `${label}: ${formatDurationMinutes(mins)}` : `${label}: No fast logged`}
                />
              </div>
              <span className={`activity-day${isToday ? ' today' : ''}`}>{label}</span>
            </div>
          );
        })}
      </div>
      {!hasData && (
        <p className="chart-hint">Complete a fast to populate your 7-day activity chart.</p>
      )}
    </div>
  );
};
