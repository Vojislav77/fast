import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Clock,
  Download,
  Droplets,
  Flame,
  History,
  Moon,
  Pencil,
  Play,
  RotateCcw,
  Scale,
  Settings,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FastStore,
  NavTab,
  ProtocolId,
  ToastItem,
  WaterSize,
} from './types';
import {
  MAX_HISTORY,
  WATER_LABELS,
  WATER_ML,
  buildHistoryCsv,
  defaultStore,
  formatClockTime,
  formatDurationSeconds,
  formatHMS,
  getFastingStage,
  getProtocolHours,
  getTodayKey,
  loadStore,
  normalizeDurationInput,
  parseDurationToMinutes,
  saveStore,
} from './utils/storage';
import { playChime } from './utils/audio';
import { TimerRing } from './components/TimerRing';
import { ActivityChart } from './components/ActivityChart';
import { WeightChart } from './components/WeightChart';
import { FlexModal } from './components/FlexModal';

const PROTOCOL_LIST: ProtocolId[] = ['16/8', '18/6', '20/4', 'OMAD', 'FLEX'];

function buildDemoStore(themeParam: string | null): FastStore {
  const now = Date.now();
  const today = getTodayKey(new Date(now));
  const d = (daysAgo: number) => {
    const dt = new Date(now - daysAgo * 86400 * 1000);
    return dt.toDateString();
  };
  const labelDate = (daysAgo: number) =>
    new Date(now - daysAgo * 86400 * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  // 11h 42m into a 16/8 fast
  const elapsedMs = (11 * 3600 + 42 * 60 + 18) * 1000;
  const startTs = now - elapsedMs;

  return {
    ...defaultStore(),
    theme: themeParam === 'dark' ? 'dark' : 'light',
    protocol: '16/8',
    displayMode: 'remaining',
    streak: 5,
    lastFastDate: d(1),
    timer: {
      running: true,
      phase: 'fasting',
      startTs,
      fastHours: 16,
      eatHours: 8,
      endTs: startTs + 16 * 3600 * 1000,
    },
    water: {
      today,
      count: 6,
      goal: 8,
      size: 'glass',
      log: [
        { ts: now - 5 * 3600 * 1000, size: 'glass', date: today },
        { ts: now - 4 * 3600 * 1000, size: 'bottle', date: today },
        { ts: now - 3 * 3600 * 1000, size: 'glass', date: today },
        { ts: now - 2 * 3600 * 1000, size: 'glass', date: today },
        { ts: now - 1 * 3600 * 1000, size: 'bottle', date: today },
        { ts: now - 20 * 60 * 1000, size: 'glass', date: today },
      ],
    },
    weight: {
      unit: 'kg',
      entries: [
        { date: d(6), value: 78.4, unit: 'kg' },
        { date: d(5), value: 78.1, unit: 'kg' },
        { date: d(4), value: 78.2, unit: 'kg' },
        { date: d(3), value: 77.8, unit: 'kg' },
        { date: d(2), value: 77.6, unit: 'kg' },
        { date: d(1), value: 77.4, unit: 'kg' },
        { date: today, value: 77.1, unit: 'kg' },
      ],
    },
    history: [
      {
        date: labelDate(1),
        duration: '16h 22m',
        protocol: '16/8',
        complete: true,
        ts: now - 1 * 86400 * 1000,
        note: 'Steady energy all morning with black coffee.',
      },
      {
        date: labelDate(2),
        duration: '18h 10m',
        protocol: '18/6',
        complete: true,
        ts: now - 2 * 86400 * 1000,
        note: 'Felt light and focused.',
      },
      {
        date: labelDate(3),
        duration: '16h 05m',
        protocol: '16/8',
        complete: true,
        ts: now - 3 * 86400 * 1000,
      },
      {
        date: labelDate(4),
        duration: '14h 15m',
        protocol: '16/8',
        complete: false,
        ts: now - 4 * 86400 * 1000,
      },
      {
        date: labelDate(5),
        duration: '16h 40m',
        protocol: '16/8',
        complete: true,
        ts: now - 5 * 86400 * 1000,
      },
    ],
  };
}

export default function App() {
  const isDemo = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') === '1';
  }, []);

  const [store, setStore] = useState<FastStore>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      return buildDemoStore(params.get('theme'));
    }
    return loadStore();
  });

  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as NavTab | null;
    if (tab && ['overview', 'water', 'weight', 'history', 'settings'].includes(tab)) {
      return tab;
    }
    return 'overview';
  });

  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [flexOpen, setFlexOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Form inputs
  const [weightInput, setWeightInput] = useState('');
  const [waterGoalDraft, setWaterGoalDraft] = useState(String(store.water.goal));
  const [editingWeightIdx, setEditingWeightIdx] = useState<number | null>(null);
  const [editingWeightVal, setEditingWeightVal] = useState('');
  const [editingHistoryIdx, setEditingHistoryIdx] = useState<number | null>(null);
  const [editingHistoryVal, setEditingHistoryVal] = useState('');

  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const toastIdRef = useRef(1);
  const fastNotifiedRef = useRef(false);
  const eatNotifiedRef = useRef(false);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const sendDesktopNotice = useCallback(
    (title: string, body: string) => {
      if (window.fastApi?.showNotification) {
        window.fastApi.showNotification(title, body).catch(() => {});
      } else if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore browser notification failure
        }
      }
      pushToast(`${title}: ${body}`, 'info');
    },
    [pushToast]
  );

  // Sync theme to document & Electron window background
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', store.theme === 'dark' ? '#181b22' : '#f4f5f8');
    }
    window.fastApi?.setThemeBackground(store.theme).catch(() => {});
  }, [store.theme]);

  // Persist to localStorage (skip in demo mode)
  useEffect(() => {
    if (!isDemo) {
      saveStore(store);
    }
  }, [store, isDemo]);

  // Keep waterGoalDraft aligned when store changes
  useEffect(() => {
    setWaterGoalDraft(String(store.water.goal));
  }, [store.water.goal]);

  // 1-second timer tick
  useEffect(() => {
    if (!store.timer.running) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [store.timer.running]);

  // Derived timer metrics
  const timerMetrics = useMemo(() => {
    const { running, startTs, fastHours, eatHours } = store.timer;
    const fastSecs = fastHours * 3600;
    const eatSecs = eatHours * 3600;
    const totalSecs = fastSecs + eatSecs;

    if (!running || !startTs) {
      return {
        phase: 'idle' as const,
        elapsedSecs: 0,
        remainingSecs: fastSecs,
        progress: 0,
        pct: 0,
        timeText: formatHMS(fastSecs),
        statusLabel: 'Ready to fast',
        subLabel: `${store.protocol} (${fastHours}h / ${eatHours}h)`,
        startLabel: '—',
        endLabel: `${fastHours}h target`,
        cycleFinished: false,
      };
    }

    const elapsedSecs = Math.max(0, Math.floor((nowTs - startTs) / 1000));
    const fastEndTs = startTs + fastSecs * 1000;
    const eatEndTs = startTs + totalSecs * 1000;

    if (elapsedSecs < fastSecs) {
      const remainingSecs = fastSecs - elapsedSecs;
      const progress = elapsedSecs / fastSecs;
      const pct = Math.min(100, Math.round(progress * 100));
      const stage = getFastingStage(elapsedSecs / 3600);
      return {
        phase: 'fasting' as const,
        elapsedSecs,
        remainingSecs,
        progress,
        pct,
        timeText:
          store.displayMode === 'remaining'
            ? formatHMS(remainingSecs)
            : formatHMS(elapsedSecs),
        statusLabel: 'Fasting window',
        subLabel: `${pct}% · ${stage}`,
        startLabel: formatClockTime(startTs),
        endLabel: formatClockTime(fastEndTs),
        cycleFinished: false,
      };
    }

    const eatElapsed = elapsedSecs - fastSecs;
    const remainingSecs = Math.max(0, totalSecs - elapsedSecs);
    const progress = Math.min(1, eatElapsed / Math.max(1, eatSecs));
    const pct = Math.min(100, Math.round(progress * 100));
    return {
      phase: 'eating' as const,
      elapsedSecs,
      remainingSecs,
      progress,
      pct,
      timeText:
        store.displayMode === 'remaining'
          ? formatHMS(remainingSecs)
          : formatHMS(eatElapsed),
      statusLabel: 'Eating window',
      subLabel: `${pct}% of ${eatHours}h eating window`,
      startLabel: formatClockTime(fastEndTs),
      endLabel: formatClockTime(eatEndTs),
      cycleFinished: elapsedSecs >= totalSecs,
    };
  }, [store.timer, store.protocol, store.displayMode, nowTs]);

  // Stop & log fast helper
  const finishFast = useCallback(
    (autoCompleted = false) => {
      setStore((prev) => {
        if (!prev.timer.running || !prev.timer.startTs) return prev;
        const elapsed = Math.max(0, Math.floor((Date.now() - prev.timer.startTs) / 1000));
        const fastTargetSecs = prev.timer.fastHours * 3600;
        const complete = elapsed >= fastTargetSecs;
        const loggedDurationSecs = autoCompleted ? fastTargetSecs : elapsed;

        const newEntry = {
          date: new Date(prev.timer.startTs).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          duration: formatDurationSeconds(loggedDurationSecs),
          protocol: prev.protocol,
          complete,
          ts: prev.timer.startTs,
        };

        let nextStreak = prev.streak;
        let nextLastFastDate = prev.lastFastDate;
        if (complete) {
          const today = getTodayKey();
          const yesterday = getTodayKey(new Date(Date.now() - 86400 * 1000));
          if (prev.lastFastDate === yesterday) {
            nextStreak = prev.streak + 1;
          } else if (prev.lastFastDate !== today) {
            nextStreak = 1;
          }
          nextLastFastDate = today;
        }

        const [f, e] = getProtocolHours(prev.protocol, prev.flexFast, prev.flexEat);

        if (prev.settings.soundEnabled) {
          playChime(complete ? 'complete' : 'soft');
        }
        pushToast(
          complete ? 'Fast completed and logged.' : 'Fast ended early and saved to history.',
          complete ? 'success' : 'warning'
        );

        return {
          ...prev,
          streak: nextStreak,
          lastFastDate: nextLastFastDate,
          history: [newEntry, ...prev.history].slice(0, MAX_HISTORY),
          timer: {
            running: false,
            phase: 'idle',
            startTs: null,
            endTs: null,
            fastHours: f,
            eatHours: e,
          },
        };
      });
      fastNotifiedRef.current = false;
      eatNotifiedRef.current = false;
    },
    [pushToast]
  );

  // Trigger alerts when transitioning phases or finishing full cycle
  useEffect(() => {
    if (!store.timer.running || !store.timer.startTs) return;

    if (timerMetrics.phase === 'eating' && !fastNotifiedRef.current) {
      fastNotifiedRef.current = true;
      if (store.settings.soundEnabled) playChime('complete');
      if (store.settings.fastEndAlert) {
        sendDesktopNotice('Fast complete', 'Your fasting window is complete. Eating window is now open.');
      }
    }

    if (timerMetrics.cycleFinished && !eatNotifiedRef.current) {
      eatNotifiedRef.current = true;
      if (store.settings.eatEndAlert) {
        sendDesktopNotice('Eating window closed', 'Your eating window has ended. Ready for your next fast.');
      }
      finishFast(true);
    }
  }, [
    store.timer.running,
    store.timer.startTs,
    store.settings.soundEnabled,
    store.settings.fastEndAlert,
    store.settings.eatEndAlert,
    timerMetrics.phase,
    timerMetrics.cycleFinished,
    sendDesktopNotice,
    finishFast,
  ]);

  // Water reminder interval during eating window
  useEffect(() => {
    if (!store.settings.waterReminders || !store.timer.running) return;
    const id = window.setInterval(() => {
      if (timerMetrics.phase === 'eating') {
        sendDesktopNotice('Water reminder', 'Time to drink a glass of water.');
      }
    }, 2 * 3600 * 1000);
    return () => window.clearInterval(id);
  }, [store.settings.waterReminders, store.timer.running, timerMetrics.phase, sendDesktopNotice]);

  // Quick water logging helper (used by UI and Electron tray/shortcuts)
  const addWater = useCallback(
    (sizeOverride?: WaterSize) => {
      setStore((prev) => {
        const today = getTodayKey();
        const size = sizeOverride ?? prev.water.size;
        const nextLog = [...prev.water.log, { ts: Date.now(), size, date: today }];
        const todayCount = nextLog.filter((e) => e.date === today).length;

        if (prev.settings.soundEnabled) playChime('water');
        if (todayCount === prev.water.goal) {
          pushToast(`Daily water goal reached (${prev.water.goal} glasses).`, 'success');
        } else {
          pushToast(`Added ${WATER_LABELS[size]}.`, 'success');
        }

        return {
          ...prev,
          water: {
            ...prev.water,
            today,
            size,
            count: todayCount,
            log: nextLog,
          },
        };
      });
    },
    [pushToast]
  );

  // Listen to Electron tray & global shortcut events
  useEffect(() => {
    if (!window.fastApi?.onQuickAction) return;
    return window.fastApi.onQuickAction((action) => {
      if (action === 'quick-water') {
        addWater('glass');
      } else if (action === 'focus-weight') {
        setActiveTab('weight');
        window.setTimeout(() => weightInputRef.current?.focus(), 80);
      } else if (action === 'open-history') {
        setActiveTab('history');
      }
    });
  }, [addWater]);

  // Actions
  const handleSelectProtocol = (proto: ProtocolId) => {
    if (store.timer.running) {
      pushToast('End the current fast before changing protocol.', 'warning');
      return;
    }
    if (proto === 'FLEX') {
      setFlexOpen(true);
      return;
    }
    const [f, e] = getProtocolHours(proto, store.flexFast, store.flexEat);
    setStore((prev) => ({
      ...prev,
      protocol: proto,
      timer: { ...prev.timer, fastHours: f, eatHours: e },
    }));
  };

  const handleApplyFlex = (fastHours: number, eatHours: number) => {
    setStore((prev) => ({
      ...prev,
      protocol: 'FLEX',
      flexFast: fastHours,
      flexEat: eatHours,
      timer: { ...prev.timer, fastHours, eatHours },
    }));
    setFlexOpen(false);
    pushToast(`Custom schedule set: ${fastHours}h fast / ${eatHours}h eat.`, 'success');
  };

  const handleStartFast = () => {
    const startTs = Date.now();
    const [f, e] = getProtocolHours(store.protocol, store.flexFast, store.flexEat);
    fastNotifiedRef.current = false;
    eatNotifiedRef.current = false;
    setNowTs(startTs);
    setStore((prev) => ({
      ...prev,
      timer: {
        running: true,
        phase: 'fasting',
        startTs,
        fastHours: f,
        eatHours: e,
        endTs: startTs + f * 3600 * 1000,
      },
    }));
    if (store.settings.soundEnabled) playChime('start');
    pushToast(`Started ${store.protocol} fast.`, 'info');
  };

  const handleResetTimer = () => {
    const [f, e] = getProtocolHours(store.protocol, store.flexFast, store.flexEat);
    fastNotifiedRef.current = false;
    eatNotifiedRef.current = false;
    setStore((prev) => ({
      ...prev,
      timer: {
        running: false,
        phase: 'idle',
        startTs: null,
        endTs: null,
        fastHours: f,
        eatHours: e,
      },
    }));
    pushToast('Timer reset without logging.', 'info');
  };

  // Water derived values
  const todayKey = getTodayKey();
  const todayWaterEntries = useMemo(
    () => store.water.log.filter((e) => e.date === todayKey),
    [store.water.log, todayKey]
  );
  const todayWaterCount = todayWaterEntries.length;
  const todayWaterMl = useMemo(
    () => todayWaterEntries.reduce((sum, e) => sum + (WATER_ML[e.size] ?? 250), 0),
    [todayWaterEntries]
  );
  const waterGoalPct = Math.min(100, Math.round((todayWaterCount / Math.max(1, store.water.goal)) * 100));

  const removeWaterEntry = (ts: number) => {
    setStore((prev) => {
      const nextLog = prev.water.log.filter((e) => e.ts !== ts);
      const count = nextLog.filter((e) => e.date === todayKey).length;
      return { ...prev, water: { ...prev.water, log: nextLog, count } };
    });
    pushToast('Water entry removed.', 'info');
  };

  const cycleWaterSize = (ts: number) => {
    const order: WaterSize[] = ['glass', 'bottle', 'large'];
    setStore((prev) => {
      const nextLog = prev.water.log.map((e) => {
        if (e.ts !== ts) return e;
        const nextSize = order[(order.indexOf(e.size) + 1) % order.length];
        return { ...e, size: nextSize };
      });
      return { ...prev, water: { ...prev.water, log: nextLog } };
    });
  };

  const saveWaterGoal = () => {
    const parsed = parseInt(waterGoalDraft, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 30) {
      pushToast('Daily water goal must be between 1 and 30 glasses.', 'warning');
      return;
    }
    setStore((prev) => ({ ...prev, water: { ...prev.water, goal: parsed } }));
    pushToast(`Daily water goal set to ${parsed} glasses.`, 'success');
  };

  // Weight actions
  const toggleWeightUnit = () => {
    setStore((prev) => ({
      ...prev,
      weight: { ...prev.weight, unit: prev.weight.unit === 'kg' ? 'lbs' : 'kg' },
    }));
  };

  const logWeight = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const val = parseFloat(weightInput);
    if (!Number.isFinite(val) || val <= 0 || val > 500) {
      pushToast('Enter a valid weight value.', 'warning');
      return;
    }
    const today = getTodayKey();
    setStore((prev) => {
      const filtered = prev.weight.entries.filter((entry) => entry.date !== today);
      const next = [...filtered, { date: today, value: Number(val.toFixed(1)), unit: prev.weight.unit }]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-60);
      return { ...prev, weight: { ...prev.weight, entries: next } };
    });
    setWeightInput('');
    pushToast(`Logged ${val.toFixed(1)} ${store.weight.unit}.`, 'success');
  };

  const saveWeightEdit = (idx: number) => {
    const val = parseFloat(editingWeightVal);
    if (!Number.isFinite(val) || val <= 0 || val > 500) {
      pushToast('Enter a valid weight value.', 'warning');
      return;
    }
    setStore((prev) => {
      const next = prev.weight.entries.map((entry, i) =>
        i === idx ? { ...entry, value: Number(val.toFixed(1)) } : entry
      );
      return { ...prev, weight: { ...prev.weight, entries: next } };
    });
    setEditingWeightIdx(null);
    pushToast('Weight entry updated.', 'success');
  };

  const removeWeightEntry = (idx: number) => {
    setStore((prev) => ({
      ...prev,
      weight: {
        ...prev.weight,
        entries: prev.weight.entries.filter((_, i) => i !== idx),
      },
    }));
    pushToast('Weight entry removed.', 'info');
  };

  const latestWeight = store.weight.entries[store.weight.entries.length - 1] ?? null;
  const prevWeight = store.weight.entries.length >= 2
    ? store.weight.entries[store.weight.entries.length - 2]
    : null;
  const weightDelta = latestWeight && prevWeight
    ? Number((latestWeight.value - prevWeight.value).toFixed(1))
    : null;

  // History summary & actions
  const sevenDayStats = useMemo(() => {
    const cutoff = Date.now() - 7 * 86400 * 1000;
    const recent = store.history.filter((h) => h.ts >= cutoff);
    const totalMins = recent.reduce((sum, h) => sum + parseDurationToMinutes(h.duration), 0);
    const completed = recent.filter((h) => h.complete).length;
    return {
      count: recent.length,
      totalHours: (totalMins / 60).toFixed(1),
      avgHours: recent.length > 0 ? (totalMins / 60 / recent.length).toFixed(1) : '0.0',
      completionPct: recent.length > 0 ? Math.round((completed / recent.length) * 100) : 0,
    };
  }, [store.history]);

  const toggleHistoryComplete = (idx: number) => {
    setStore((prev) => ({
      ...prev,
      history: prev.history.map((h, i) => (i === idx ? { ...h, complete: !h.complete } : h)),
    }));
  };

  const saveHistoryDuration = (idx: number) => {
    const normalized = normalizeDurationInput(editingHistoryVal);
    if (!normalized) {
      pushToast('Use format like "16h", "16h 30m", or "45m".', 'warning');
      return;
    }
    setStore((prev) => ({
      ...prev,
      history: prev.history.map((h, i) => (i === idx ? { ...h, duration: normalized } : h)),
    }));
    setEditingHistoryIdx(null);
    pushToast('Session duration updated.', 'success');
  };

  const updateHistoryNote = (idx: number, note: string) => {
    setStore((prev) => ({
      ...prev,
      history: prev.history.map((h, i) => (i === idx ? { ...h, note } : h)),
    }));
  };

  const removeHistoryEntry = (idx: number) => {
    setStore((prev) => ({
      ...prev,
      history: prev.history.filter((_, i) => i !== idx),
    }));
    pushToast('Fasting session deleted.', 'info');
  };

  const exportCsv = async () => {
    if (store.history.length === 0) {
      pushToast('No fasting history to export.', 'warning');
      return;
    }
    const csv = buildHistoryCsv(store.history);
    const filename = `fast-history-${new Date().toISOString().slice(0, 10)}.csv`;

    if (window.fastApi?.exportCsv) {
      const res = await window.fastApi.exportCsv(csv, filename);
      if (res.saved) {
        pushToast('History exported to CSV.', 'success');
      }
      return;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('History exported to CSV.', 'success');
  };

  const handleClearAll = () => {
    const fresh = defaultStore();
    fresh.theme = store.theme;
    setStore(fresh);
    setClearModalOpen(false);
    pushToast('All local data cleared.', 'info');
  };

  const toggleSetting = (key: keyof FastStore['settings']) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, [key]: !prev.settings[key] },
    }));
  };

  return (
    <div className="app-shell">
      {/* Top Windows 11 Title Bar */}
      <header className="title-bar">
        <div className="brand-group">
          <img src="favicon.svg" alt="" className="brand-icon" width={26} height={26} />
          <h1>FAST</h1>
        </div>

        <nav className="top-nav" role="tablist" aria-label="Primary navigation">
          {(
            [
              { id: 'overview', label: 'Overview', Icon: Clock },
              { id: 'water', label: 'Water', Icon: Droplets },
              { id: 'weight', label: 'Weight', Icon: Scale },
              { id: 'history', label: 'History', Icon: History },
              { id: 'settings', label: 'Settings', Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`top-nav-btn${activeTab === id ? ' active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={15} />
              <span className="top-nav-label">{label}</span>
            </button>
          ))}
        </nav>

        <div className="toolbar-actions">
          <div className="streak-pill tabular-nums" title="Current completed fasting streak">
            <Flame size={15} />
            <span>{store.streak}d</span>
          </div>

          <button
            type="button"
            className="toolbar-icon-btn"
            onClick={() => toggleSetting('soundEnabled')}
            title={store.settings.soundEnabled ? 'Mute milestone chimes' : 'Unmute milestone chimes'}
            aria-label="Toggle sound chimes"
          >
            {store.settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            type="button"
            className="toolbar-icon-btn"
            onClick={() =>
              setStore((prev) => ({
                ...prev,
                theme: prev.theme === 'dark' ? 'light' : 'dark',
              }))
            }
            title={store.theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
            aria-label="Toggle color theme"
          >
            {store.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="workspace-scroll">
        {activeTab === 'overview' && (
          <div className="workspace-overview">
            {/* Left Column: Fasting Timer Card */}
            <section className="panel-card timer-card" aria-label="Fasting timer">
              <TimerRing
                progress={timerMetrics.progress}
                phase={timerMetrics.phase}
                timeText={timerMetrics.timeText}
                statusLabel={timerMetrics.statusLabel}
                subLabel={timerMetrics.subLabel}
              />

              <div className="window-strip">
                <div className="window-cell">
                  <span className="window-cell-label">
                    {timerMetrics.phase === 'eating' ? 'Fast ended' : 'Started'}
                  </span>
                  <span className="window-cell-val tabular-nums">{timerMetrics.startLabel}</span>
                </div>
                <div className="window-cell">
                  <span className="window-cell-label">
                    {timerMetrics.phase === 'eating' ? 'Eating ends' : 'Target end'}
                  </span>
                  <span className="window-cell-val tabular-nums">{timerMetrics.endLabel}</span>
                </div>
              </div>

              <div className="control-group">
                <div className="control-label">
                  <span>Fasting protocol</span>
                  {store.protocol === 'FLEX' && (
                    <button
                      type="button"
                      className="btn-link"
                      disabled={store.timer.running}
                      onClick={() => setFlexOpen(true)}
                    >
                      Edit {store.flexFast}/{store.flexEat}
                    </button>
                  )}
                </div>
                <div className="segmented-row" role="radiogroup" aria-label="Fasting protocol">
                  {PROTOCOL_LIST.map((proto) => (
                    <button
                      key={proto}
                      type="button"
                      role="radio"
                      aria-checked={store.protocol === proto}
                      disabled={store.timer.running && store.protocol !== proto}
                      className={`seg-btn${store.protocol === proto ? ' active' : ''}`}
                      onClick={() => handleSelectProtocol(proto)}
                    >
                      {proto}
                    </button>
                  ))}
                </div>
              </div>

              <div className="segmented-row two-col" role="radiogroup" aria-label="Timer display mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={store.displayMode === 'remaining'}
                  className={`seg-btn${store.displayMode === 'remaining' ? ' active' : ''}`}
                  onClick={() => setStore((p) => ({ ...p, displayMode: 'remaining' }))}
                >
                  Count down
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={store.displayMode === 'elapsed'}
                  className={`seg-btn${store.displayMode === 'elapsed' ? ' active' : ''}`}
                  onClick={() => setStore((p) => ({ ...p, displayMode: 'elapsed' }))}
                >
                  Count up
                </button>
              </div>

              <div className="timer-cta-row">
                {store.timer.running ? (
                  <>
                    <button
                      type="button"
                      className="btn-primary danger"
                      onClick={() => finishFast(false)}
                    >
                      <Square size={15} />
                      <span>End fast</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: 40 }}
                      onClick={handleResetTimer}
                      title="Reset without saving to history"
                      aria-label="Reset timer"
                    >
                      <RotateCcw size={15} />
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn-primary" onClick={handleStartFast}>
                    <Play size={15} />
                    <span>Start fast</span>
                  </button>
                )}
              </div>
            </section>

            {/* Right Column: Water + Weight + 7-Day Activity */}
            <div className="right-column">
              {/* Today's Water Quick Card */}
              <section className="panel-card" aria-label="Water intake">
                <div className="card-header">
                  <h2 className="card-title">
                    <Droplets size={17} className="card-title-icon-water" />
                    <span>Water intake</span>
                  </h2>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setActiveTab('water')}
                  >
                    Manage
                  </button>
                </div>

                <div className="water-summary-row">
                  <div>
                    <span className="water-big-value tabular-nums">
                      {todayWaterCount} / {store.water.goal}
                    </span>
                    <span className="water-meta tabular-nums">
                      glasses ({(todayWaterMl / 1000).toFixed(2)} L · {waterGoalPct}%)
                    </span>
                  </div>
                </div>

                <div className="water-progress-track">
                  <div
                    className={`water-progress-fill${todayWaterCount >= store.water.goal ? ' goal-met' : ''}`}
                    style={{ width: `${waterGoalPct}%` }}
                  />
                </div>

                <div className="water-quick-grid">
                  <button type="button" className="btn-secondary" onClick={() => addWater('glass')}>
                    +250 ml
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => addWater('bottle')}>
                    +500 ml
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => addWater('large')}>
                    +750 ml
                  </button>
                </div>
              </section>

              {/* Weight Snapshot Card */}
              <section className="panel-card" aria-label="Weight snapshot">
                <div className="card-header">
                  <h2 className="card-title">
                    <Scale size={17} className="card-title-icon-rose" />
                    <span>Weight log</span>
                  </h2>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setActiveTab('weight')}
                  >
                    Full chart
                  </button>
                </div>

                <div className="weight-top-row">
                  <span className="weight-big-value tabular-nums">
                    {latestWeight ? `${latestWeight.value} ${latestWeight.unit}` : 'No entry yet'}
                  </span>
                  {weightDelta !== null && (
                    <span
                      className={`weight-delta tabular-nums ${
                        weightDelta < 0 ? 'down' : weightDelta > 0 ? 'up' : 'flat'
                      }`}
                    >
                      {weightDelta > 0 ? `+${weightDelta}` : weightDelta} {latestWeight?.unit}
                    </span>
                  )}
                </div>

                <WeightChart entries={store.weight.entries} compact />

                <form className="inline-form-row" onSubmit={logWeight}>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={`Today's weight (${store.weight.unit})`}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="fluent-input tabular-nums"
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={toggleWeightUnit}
                    title="Switch unit"
                  >
                    {store.weight.unit}
                  </button>
                  <button type="submit" className="btn-secondary">
                    Log
                  </button>
                </form>
              </section>

              {/* 7-Day Fasting Activity Card */}
              <section className="panel-card" aria-label="7-day fasting activity">
                <div className="card-header">
                  <h2 className="card-title">
                    <Activity size={17} className="card-title-icon-accent" />
                    <span>7-day fasting activity</span>
                  </h2>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setActiveTab('history')}
                  >
                    History ({store.history.length})
                  </button>
                </div>

                <ActivityChart history={store.history} />
              </section>
            </div>
          </div>
        )}

        {activeTab === 'water' && (
          <div className="workspace-single">
            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">
                  <Droplets size={18} className="card-title-icon-water" />
                  <span>Today's hydration</span>
                </h2>
                <div className="inline-form-row">
                  <label htmlFor="water-goal-input" className="entry-secondary">
                    Daily goal
                  </label>
                  <input
                    id="water-goal-input"
                    type="number"
                    min={1}
                    max={30}
                    value={waterGoalDraft}
                    onChange={(e) => setWaterGoalDraft(e.target.value)}
                    className="fluent-input tabular-nums"
                    style={{ width: 68, flex: 'none', minWidth: 68 }}
                  />
                  <button type="button" className="btn-secondary" onClick={saveWaterGoal}>
                    Save
                  </button>
                </div>
              </div>

              <div className="water-summary-row">
                <div>
                  <span className="water-big-value tabular-nums">
                    {todayWaterCount} / {store.water.goal}
                  </span>
                  <span className="water-meta tabular-nums">
                    glasses · {(todayWaterMl / 1000).toFixed(2)} L ({waterGoalPct}%)
                  </span>
                </div>
              </div>

              <div className="water-progress-track">
                <div
                  className={`water-progress-fill${todayWaterCount >= store.water.goal ? ' goal-met' : ''}`}
                  style={{ width: `${waterGoalPct}%` }}
                />
              </div>

              <div className="cup-grid" role="list" aria-label="Daily water glasses">
                {Array.from({ length: Math.max(store.water.goal, todayWaterCount) }, (_, idx) => {
                  const filled = idx < todayWaterCount;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="listitem"
                      className={`cup-tile${filled ? ' filled' : ''}`}
                      onClick={() => {
                        if (!filled) addWater('glass');
                      }}
                      title={filled ? `Glass ${idx + 1} completed` : 'Click to log 1 glass'}
                      aria-label={filled ? `Glass ${idx + 1} filled` : `Log glass ${idx + 1}`}
                    >
                      <Droplets size={17} />
                    </button>
                  );
                })}
              </div>

              <div className="inline-form-row">
                <select
                  aria-label="Serving size"
                  className="fluent-select"
                  value={store.water.size}
                  onChange={(e) =>
                    setStore((prev) => ({
                      ...prev,
                      water: { ...prev.water, size: e.target.value as WaterSize },
                    }))
                  }
                >
                  <option value="glass">Glass (250 ml)</option>
                  <option value="bottle">Bottle (500 ml)</option>
                  <option value="large">Large (750 ml)</option>
                </select>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 'none', height: 36, padding: '0 18px' }}
                  onClick={() => addWater()}
                >
                  Add serving
                </button>
              </div>
            </section>

            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">Today's entries</h2>
                <span className="entry-secondary tabular-nums">{todayWaterEntries.length} logged</span>
              </div>

              {todayWaterEntries.length === 0 ? (
                <div className="empty-state">No water entries logged today.</div>
              ) : (
                <div className="entry-list">
                  {[...todayWaterEntries].reverse().map((entry) => (
                    <div className="entry-row" key={entry.ts}>
                      <div className="entry-main">
                        <span className="entry-primary">{WATER_LABELS[entry.size]}</span>
                        <span className="entry-secondary tabular-nums">
                          {formatClockTime(entry.ts)}
                        </span>
                      </div>
                      <div className="entry-actions">
                        <button
                          type="button"
                          className="icon-btn-subtle"
                          onClick={() => cycleWaterSize(entry.ts)}
                          title="Cycle serving size"
                          aria-label="Change serving size"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn-subtle danger"
                          onClick={() => removeWaterEntry(entry.ts)}
                          title="Remove entry"
                          aria-label="Remove water entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'weight' && (
          <div className="workspace-single">
            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">
                  <Scale size={18} className="card-title-icon-rose" />
                  <span>Weight trend</span>
                </h2>
                {latestWeight && (
                  <span className="entry-secondary tabular-nums">
                    Latest: {latestWeight.value} {latestWeight.unit}
                  </span>
                )}
              </div>

              <form className="inline-form-row" onSubmit={logWeight} style={{ marginBottom: 16 }}>
                <input
                  ref={weightInputRef}
                  type="number"
                  step="0.1"
                  placeholder={`Enter weight in ${store.weight.unit}`}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="fluent-input tabular-nums"
                />
                <button type="button" className="btn-secondary" onClick={toggleWeightUnit}>
                  Unit: {store.weight.unit}
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 'none', height: 36, padding: '0 18px' }}
                >
                  Log weight
                </button>
              </form>

              <WeightChart entries={store.weight.entries} />
            </section>

            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">Recent weigh-ins</h2>
                <span className="entry-secondary tabular-nums">
                  {store.weight.entries.length} total
                </span>
              </div>

              {store.weight.entries.length === 0 ? (
                <div className="empty-state">No weight entries yet. Log your first weigh-in above.</div>
              ) : (
                <div className="entry-list">
                  {[...store.weight.entries]
                    .map((entry, idx) => ({ entry, idx }))
                    .reverse()
                    .slice(0, 14)
                    .map(({ entry, idx }) => (
                      <div className="entry-row" key={`${entry.date}-${idx}`}>
                        {editingWeightIdx === idx ? (
                          <div className="inline-form-row" style={{ flex: 1 }}>
                            <input
                              type="number"
                              step="0.1"
                              value={editingWeightVal}
                              onChange={(e) => setEditingWeightVal(e.target.value)}
                              className="fluent-input tabular-nums"
                              style={{ maxWidth: 120 }}
                              autoFocus
                            />
                            <button
                              type="button"
                              className="icon-btn-subtle"
                              onClick={() => saveWeightEdit(idx)}
                              aria-label="Save weight"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn-subtle"
                              onClick={() => setEditingWeightIdx(null)}
                              aria-label="Cancel edit"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="entry-main">
                              <span className="entry-primary tabular-nums">
                                {entry.value} {entry.unit}
                              </span>
                              <span className="entry-secondary">{entry.date}</span>
                            </div>
                            <div className="entry-actions">
                              <button
                                type="button"
                                className="icon-btn-subtle"
                                onClick={() => {
                                  setEditingWeightIdx(idx);
                                  setEditingWeightVal(String(entry.value));
                                }}
                                aria-label="Edit weight entry"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn-subtle danger"
                                onClick={() => removeWeightEntry(idx)}
                                aria-label="Delete weight entry"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="workspace-single">
            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">
                  <History size={18} className="card-title-icon-accent" />
                  <span>Fasting history</span>
                </h2>
                <button type="button" className="btn-secondary" onClick={exportCsv}>
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="summary-strip">
                <div className="summary-cell">
                  <span className="summary-val tabular-nums">{sevenDayStats.count}</span>
                  <span className="summary-label">7-day fasts</span>
                </div>
                <div className="summary-cell">
                  <span className="summary-val tabular-nums">{sevenDayStats.totalHours}h</span>
                  <span className="summary-label">Total fasted</span>
                </div>
                <div className="summary-cell">
                  <span className="summary-val tabular-nums">{sevenDayStats.avgHours}h</span>
                  <span className="summary-label">Average</span>
                </div>
                <div className="summary-cell">
                  <span className="summary-val tabular-nums">{sevenDayStats.completionPct}%</span>
                  <span className="summary-label">Completed</span>
                </div>
              </div>

              {store.history.length === 0 ? (
                <div className="empty-state">
                  No fasting sessions recorded yet. Start your first fast from Overview.
                </div>
              ) : (
                <div className="entry-list">
                  {store.history.map((entry, idx) => (
                    <div className="entry-row-stack" key={`${entry.ts}-${idx}`}>
                      <div className="entry-row-top">
                        {editingHistoryIdx === idx ? (
                          <div className="inline-form-row" style={{ flex: 1 }}>
                            <input
                              type="text"
                              value={editingHistoryVal}
                              onChange={(e) => setEditingHistoryVal(e.target.value)}
                              placeholder="e.g. 16h 30m"
                              className="fluent-input tabular-nums"
                              style={{ maxWidth: 150 }}
                              autoFocus
                            />
                            <button
                              type="button"
                              className="icon-btn-subtle"
                              onClick={() => saveHistoryDuration(idx)}
                              aria-label="Save duration"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn-subtle"
                              onClick={() => setEditingHistoryIdx(null)}
                              aria-label="Cancel edit"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="entry-main">
                              <span className="entry-primary tabular-nums">{entry.duration}</span>
                              <span className="entry-secondary">
                                {entry.protocol} · {entry.date}
                              </span>
                              <button
                                type="button"
                                className={`status-toggle-btn ${entry.complete ? 'complete' : 'partial'}`}
                                onClick={() => toggleHistoryComplete(idx)}
                                title="Click to toggle completion status"
                              >
                                {entry.complete ? 'Completed' : 'Partial'}
                              </button>
                            </div>
                            <div className="entry-actions">
                              <button
                                type="button"
                                className="icon-btn-subtle"
                                onClick={() => {
                                  setEditingHistoryIdx(idx);
                                  setEditingHistoryVal(entry.duration);
                                }}
                                aria-label="Edit session duration"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn-subtle danger"
                                onClick={() => removeHistoryEntry(idx)}
                                aria-label="Delete session"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      <input
                        type="text"
                        className="note-input"
                        placeholder="Add a quick note about this fast..."
                        value={entry.note ?? ''}
                        onChange={(e) => updateHistoryNote(idx, e.target.value)}
                        aria-label="Session note"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="workspace-single">
            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">
                  <Settings size={18} className="card-title-icon-accent" />
                  <span>Preferences</span>
                </h2>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Dark mode</div>
                  <div className="setting-desc">Use Windows 11 dark neutral surfaces</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.theme === 'dark'}
                  className={`fluent-switch${store.theme === 'dark' ? ' on' : ''}`}
                  onClick={() =>
                    setStore((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
                  }
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Milestone chimes</div>
                  <div className="setting-desc">Play subtle audio cues on start, completion, and water log</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.settings.soundEnabled}
                  className={`fluent-switch${store.settings.soundEnabled ? ' on' : ''}`}
                  onClick={() => toggleSetting('soundEnabled')}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Fast end notification</div>
                  <div className="setting-desc">Notify when your fasting window finishes</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.settings.fastEndAlert}
                  className={`fluent-switch${store.settings.fastEndAlert ? ' on' : ''}`}
                  onClick={() => toggleSetting('fastEndAlert')}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Eating window notification</div>
                  <div className="setting-desc">Notify when your eating window closes</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.settings.eatEndAlert}
                  className={`fluent-switch${store.settings.eatEndAlert ? ' on' : ''}`}
                  onClick={() => toggleSetting('eatEndAlert')}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Water reminders</div>
                  <div className="setting-desc">Remind every 2 hours during your eating window</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.settings.waterReminders}
                  className={`fluent-switch${store.settings.waterReminders ? ' on' : ''}`}
                  onClick={() => toggleSetting('waterReminders')}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>
            </section>

            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">Desktop shortcuts</h2>
              </div>
              <table className="shortcut-table">
                <tbody>
                  <tr>
                    <td><span className="kbd-chip">Alt + Shift + F</span></td>
                    <td>Show or hide FAST window</td>
                  </tr>
                  <tr>
                    <td><span className="kbd-chip">Ctrl + Shift + W</span></td>
                    <td>Quick log one glass of water</td>
                  </tr>
                  <tr>
                    <td><span className="kbd-chip">Ctrl + Shift + E</span></td>
                    <td>Jump to Weight log</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="panel-card">
              <div className="card-header">
                <h2 className="card-title">Data & about</h2>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Export fasting history</div>
                  <div className="setting-desc">Save your logged sessions as a CSV spreadsheet</div>
                </div>
                <button type="button" className="btn-secondary" onClick={exportCsv}>
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Clear all local data</div>
                  <div className="setting-desc">Permanently delete fasting history, water, and weight logs</div>
                </div>
                <button
                  type="button"
                  className="btn-secondary danger-outline"
                  onClick={() => setClearModalOpen(true)}
                >
                  Clear data
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">FAST</div>
                  <div className="setting-desc">Version 2.0.0 · Local-only storage, zero external servers</div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* FLEX Schedule Modal */}
      <FlexModal
        open={flexOpen}
        initialFast={store.flexFast}
        initialEat={store.flexEat}
        onClose={() => setFlexOpen(false)}
        onApply={handleApplyFlex}
      />

      {/* Clear All Data Confirmation Modal */}
      {clearModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setClearModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-modal-title"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="clear-modal-title">Clear all local data?</h2>
              <button
                type="button"
                className="icon-btn-subtle"
                onClick={() => setClearModalOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <p className="setting-desc" style={{ marginBottom: 16 }}>
              This permanently removes your fasting history, hydration entries, weight log, and streak on this device.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setClearModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary danger"
                style={{ flex: 'none', height: 36, padding: '0 16px' }}
                onClick={handleClearAll}
              >
                Delete all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-card ${t.tone}`}
            onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
