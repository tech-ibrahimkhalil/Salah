import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { FARD_PRAYERS, FARD_RAKATS } from '@/src/services/prayerService';
import { formatDateKey } from '@/src/services/salahStatsService';
import type {
  DailySalahLog,
  FardPrayerName,
  PrayerLogEntry,
  PrayerLogStatus,
} from '@/src/types';

const LOGS_STORAGE_KEY = '@noor_salah_logs_v1';

export interface PendingQazaItem {
  dateKey: string;
  prayer: FardPrayerName;
  fardRakats: number;
}

interface SalahLogContextValue {
  logs: Record<string, DailySalahLog>;
  hydrated: boolean;
  reloadLogsFromStorage: () => Promise<void>;
  getDayLog: (dateKey: string) => DailySalahLog;
  getEntry: (dateKey: string, prayer: FardPrayerName) => PrayerLogEntry | undefined;
  setPrayerLog: (
    dateKey: string,
    prayer: FardPrayerName,
    status: PrayerLogStatus,
    sunnahRakats?: number
  ) => void;
  cyclePrayerLog: (dateKey: string, prayer: FardPrayerName) => void;
  markQazaDone: (dateKey: string, prayer: FardPrayerName) => void;
  pendingQazaList: PendingQazaItem[];
  todaySummary: {
    dateKey: string;
    prayed: number;
    qaza: number;
    missed: number;
    completed: number;
    totalRakats: number;
  };
}

const SalahLogContext = createContext<SalahLogContextValue | null>(null);

export function SalahLogProvider({ children }: { children: React.ReactNode }) {
  const [logs, setLogs] = useState<Record<string, DailySalahLog>>({});
  const [hydrated, setHydrated] = useState(false);
  const [todayKey, setTodayKey] = useState(() => formatDateKey(new Date()));

  useEffect(() => {
    const syncDay = () => {
      const next = formatDateKey(new Date());
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    const intervalId = setInterval(syncDay, 30_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncDay();
    });
    return () => {
      clearInterval(intervalId);
      sub.remove();
    };
  }, []);

  const reloadLogsFromStorage = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(LOGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setLogs(parsed as Record<string, DailySalahLog>);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    reloadLogsFromStorage().finally(() => setHydrated(true));
  }, [reloadLogsFromStorage]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs)).catch(() => {});
  }, [logs, hydrated]);

  const getDayLog = useCallback(
    (dateKey: string): DailySalahLog => logs[dateKey] ?? {},
    [logs]
  );

  const getEntry = useCallback(
    (dateKey: string, prayer: FardPrayerName) => logs[dateKey]?.[prayer],
    [logs]
  );

  const setPrayerLog = useCallback(
    (
      dateKey: string,
      prayer: FardPrayerName,
      status: PrayerLogStatus,
      sunnahRakats?: number
    ) => {
      setLogs((prev) => {
        const currentDay: DailySalahLog = { ...(prev[dateKey] ?? {}) };
        if (status === 'unmarked') {
          delete currentDay[prayer];
        } else {
          const existing = currentDay[prayer];
          currentDay[prayer] = {
            status,
            fardRakats: status === 'missed' ? 0 : FARD_RAKATS[prayer],
            sunnahRakats:
              status === 'missed'
                ? 0
                : sunnahRakats !== undefined
                ? Math.max(0, sunnahRakats)
                : existing?.sunnahRakats ?? 0,
            updatedAt: Date.now(),
          };
        }
        return {
          ...prev,
          [dateKey]: currentDay,
        };
      });
    },
    []
  );

  const cyclePrayerLog = useCallback(
    (dateKey: string, prayer: FardPrayerName) => {
      setLogs((prev) => {
        const currentDay: DailySalahLog = { ...(prev[dateKey] ?? {}) };
        const currentStatus: PrayerLogStatus = currentDay[prayer]?.status ?? 'unmarked';
        const nextStatus: PrayerLogStatus =
          currentStatus === 'unmarked'
            ? 'prayed'
            : currentStatus === 'prayed'
            ? 'qaza'
            : currentStatus === 'qaza'
            ? 'missed'
            : 'unmarked';

        if (nextStatus === 'unmarked') {
          delete currentDay[prayer];
        } else {
          const existing = currentDay[prayer];
          currentDay[prayer] = {
            status: nextStatus,
            fardRakats: nextStatus === 'missed' ? 0 : FARD_RAKATS[prayer],
            sunnahRakats: nextStatus === 'missed' ? 0 : existing?.sunnahRakats ?? 0,
            updatedAt: Date.now(),
          };
        }
        return { ...prev, [dateKey]: currentDay };
      });
    },
    []
  );

  const markQazaDone = useCallback(
    (dateKey: string, prayer: FardPrayerName) => {
      setPrayerLog(dateKey, prayer, 'qaza', 0);
    },
    [setPrayerLog]
  );

  const pendingQazaList = useMemo<PendingQazaItem[]>(() => {
    const items: PendingQazaItem[] = [];
    const sortedDates = Object.keys(logs).sort((a, b) => (a > b ? -1 : 1));
    for (const dateKey of sortedDates) {
      const dayLog = logs[dateKey];
      for (const prayer of FARD_PRAYERS) {
        if (dayLog?.[prayer]?.status === 'missed') {
          items.push({
            dateKey,
            prayer,
            fardRakats: FARD_RAKATS[prayer],
          });
        }
      }
    }
    return items;
  }, [logs]);

  const todaySummary = useMemo(() => {
    const dayLog = logs[todayKey] ?? {};
    let prayed = 0;
    let qaza = 0;
    let missed = 0;
    let totalRakats = 0;
    for (const p of FARD_PRAYERS) {
      const entry = dayLog[p];
      if (!entry) continue;
      if (entry.status === 'prayed') {
        prayed++;
        totalRakats += entry.fardRakats + entry.sunnahRakats;
      } else if (entry.status === 'qaza') {
        qaza++;
        totalRakats += entry.fardRakats + entry.sunnahRakats;
      } else if (entry.status === 'missed') {
        missed++;
      }
    }
    return {
      dateKey: todayKey,
      prayed,
      qaza,
      missed,
      completed: prayed + qaza,
      totalRakats,
    };
  }, [logs, todayKey]);

  const value = useMemo<SalahLogContextValue>(
    () => ({
      logs,
      hydrated,
      reloadLogsFromStorage,
      getDayLog,
      getEntry,
      setPrayerLog,
      cyclePrayerLog,
      markQazaDone,
      pendingQazaList,
      todaySummary,
    }),
    [
      logs,
      hydrated,
      reloadLogsFromStorage,
      getDayLog,
      getEntry,
      setPrayerLog,
      cyclePrayerLog,
      markQazaDone,
      pendingQazaList,
      todaySummary,
    ]
  );

  return <SalahLogContext.Provider value={value}>{children}</SalahLogContext.Provider>;
}

export function useSalahLog(): SalahLogContextValue {
  const ctx = useContext(SalahLogContext);
  if (!ctx) {
    throw new Error('useSalahLog must be used within SalahLogProvider');
  }
  return ctx;
}
