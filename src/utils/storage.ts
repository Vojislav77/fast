import { FastStore, HistoryEntry, ProtocolId, WaterSize } from '../types';

export const STORE_KEY = 'fast_app_v1';
export const MAX_HISTORY = 100;
export const WATER_ML: Record<WaterSize, number> = {
  glass: 250,
  bottle: 500,
  large: 750,
};

export const WATER_LABELS: Record<WaterSize, string> = {
  glass: 'Glass (250 ml)',
  bottle: 'Bottle (500 ml)',
  large: 'Large (750 ml)',
};

export const PROTOCOLS: Record<Exclude<ProtocolId, 'FLEX'>, [number, number]> = {
  '16/8': [16, 8],
  '18/6': [18, 6],
  '20/4': [20, 4],
  OMAD: [23, 1],
};

export function getTodayKey(date: Date = new Date()): string {
  return date.toDateString();
}

export function getProtocolHours(
  protocol: ProtocolId,
  flexFast: number,
  flexEat: number
): [number, number] {
  if (protocol === 'FLEX') {
    return [flexFast, flexEat];
  }
  return PROTOCOLS[protocol] ?? [16, 8];
}

export function defaultStore(): FastStore {
  return {
    theme: 'light',
    protocol: '16/8',
    flexFast: 16,
    flexEat: 8,
    displayMode: 'remaining',
    timer: {
      running: false,
      phase: 'idle',
      startTs: null,
      fastHours: 16,
      eatHours: 8,
      endTs: null,
    },
    water: {
      today: getTodayKey(),
      count: 0,
      goal: 8,
      size: 'glass',
      log: [],
    },
    weight: {
      unit: 'kg',
      entries: [],
    },
    history: [],
    streak: 0,
    lastFastDate: null,
    settings: {
      waterReminders: false,
      fastEndAlert: true,
      eatEndAlert: true,
      soundEnabled: true,
    },
  };
}

export function loadStore(): FastStore {
  const defaults = defaultStore();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<FastStore>;
    const merged: FastStore = {
      ...defaults,
      ...parsed,
      timer: { ...defaults.timer, ...(parsed.timer ?? {}) },
      water: { ...defaults.water, ...(parsed.water ?? {}) },
      weight: { ...defaults.weight, ...(parsed.weight ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
    const today = getTodayKey();
    if (merged.water.today !== today) {
      merged.water.today = today;
      merged.water.count = merged.water.log.filter((e) => e.date === today).length;
    }
    return merged;
  } catch {
    return defaults;
  }
}

export function saveStore(store: FastStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(sec)}`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const mTotal = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mTotal / 60);
  const m = mTotal % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function parseDurationToMinutes(dur: string): number {
  const hm = dur.match(/(\d+)\s*h(?:\s*(\d+)\s*m?)?/i);
  if (hm) {
    const h = parseInt(hm[1], 10) || 0;
    const m = hm[2] ? parseInt(hm[2], 10) || 0 : 0;
    return h * 60 + m;
  }
  const mOnly = dur.match(/(\d+)\s*m/i);
  if (mOnly) {
    return parseInt(mOnly[1], 10) || 0;
  }
  return 0;
}

export function normalizeDurationInput(input: string): string | null {
  const trimmed = input.trim();
  const hm = trimmed.match(/^(\d+)\s*h(?:\s*(\d+)\s*m?)?$/i);
  if (hm) {
    const h = parseInt(hm[1], 10);
    const m = hm[2] ? parseInt(hm[2], 10) : 0;
    if (m >= 60) return null;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  const mOnly = trimmed.match(/^(\d+)\s*m$/i);
  if (mOnly) {
    return `${parseInt(mOnly[1], 10)}m`;
  }
  return null;
}

export function formatClockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getFastingStage(elapsedHours: number): string {
  if (elapsedHours < 4) return 'Digestive phase';
  if (elapsedHours < 12) return 'Blood sugar stabilizing';
  if (elapsedHours < 16) return 'Fat burning';
  if (elapsedHours < 20) return 'Ketosis active';
  return 'Deep autophagy';
}

export function buildHistoryCsv(history: HistoryEntry[]): string {
  const header = 'Date,Protocol,Duration,Status,Note';
  const rows = history.map((entry) => {
    const safeDate = `"${String(entry.date).replace(/"/g, '""')}"`;
    const safeProto = `"${String(entry.protocol).replace(/"/g, '""')}"`;
    const safeDur = `"${String(entry.duration).replace(/"/g, '""')}"`;
    const status = entry.complete ? 'Completed' : 'Partial';
    const safeNote = `"${String(entry.note ?? '').replace(/"/g, '""')}"`;
    return [safeDate, safeProto, safeDur, status, safeNote].join(',');
  });
  return [header, ...rows].join('\n');
}
