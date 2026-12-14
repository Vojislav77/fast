export type ThemeMode = 'light' | 'dark';

export type ProtocolId = '16/8' | '18/6' | '20/4' | 'OMAD' | 'FLEX';

export type TimerPhase = 'idle' | 'fasting' | 'eating';

export type TimerDisplayMode = 'remaining' | 'elapsed';

export type WaterSize = 'glass' | 'bottle' | 'large';

export type WeightUnit = 'kg' | 'lbs';

export type NavTab = 'overview' | 'water' | 'weight' | 'history' | 'settings';

export interface TimerState {
  running: boolean;
  phase: TimerPhase;
  startTs: number | null;
  fastHours: number;
  eatHours: number;
  endTs: number | null;
}

export interface WaterEntry {
  ts: number;
  size: WaterSize;
  date: string;
}

export interface WaterState {
  today: string;
  count: number;
  goal: number;
  size: WaterSize;
  log: WaterEntry[];
}

export interface WeightEntry {
  date: string;
  value: number;
  unit: WeightUnit;
}

export interface WeightState {
  unit: WeightUnit;
  entries: WeightEntry[];
}

export interface HistoryEntry {
  date: string;
  duration: string;
  protocol: ProtocolId | string;
  complete: boolean;
  ts: number;
  note?: string;
}

export interface AppSettings {
  waterReminders: boolean;
  fastEndAlert: boolean;
  eatEndAlert: boolean;
  soundEnabled: boolean;
}

export interface FastStore {
  theme: ThemeMode;
  protocol: ProtocolId;
  flexFast: number;
  flexEat: number;
  displayMode: TimerDisplayMode;
  timer: TimerState;
  water: WaterState;
  weight: WeightState;
  history: HistoryEntry[];
  streak: number;
  lastFastDate: string | null;
  settings: AppSettings;
}

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

export interface FastElectronApi {
  isElectron: boolean;
  showNotification: (title: string, body: string) => Promise<boolean>;
  exportCsv: (
    csvContent: string,
    defaultName: string
  ) => Promise<{ saved: boolean; filePath?: string }>;
  setThemeBackground: (theme: ThemeMode) => Promise<void>;
  onQuickAction: (callback: (action: 'quick-water' | 'focus-weight' | 'open-history') => void) => () => void;
}

declare global {
  interface Window {
    fastApi?: FastElectronApi;
  }
}
