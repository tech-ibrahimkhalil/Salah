import { FARD_PRAYERS, FARD_RAKATS } from '@/src/services/prayerService';
import type { DailySalahLog, FardPrayerName } from '@/src/types';

export type StatsPeriod = 'weekly' | 'monthly' | 'yearly';

export interface ChartBucket {
  key: string;
  label: string;
  prayed: number;
  qaza: number;
  missed: number;
  max: number;
}

export interface PerPrayerStat {
  prayer: FardPrayerName;
  prayed: number;
  qaza: number;
  missed: number;
  totalLogged: number;
  percent: number;
}

export interface PeriodStatsResult {
  period: StatsPeriod;
  periodLabel: string;
  prayedCount: number;
  qazaCount: number;
  missedCount: number;
  missedFardRakats: number;
  totalFardRakats: number;
  totalSunnahRakats: number;
  totalRakats: number;
  totalSlots: number;
  completionRate: number;
  currentStreak: number;
  buckets: ChartBucket[];
  perPrayer: PerPrayerStat[];
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeStreak(logs: Record<string, DailySalahLog>, today: Date = new Date()): number {
  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  for (let i = 0; i < 365; i++) {
    const key = formatDateKey(cursor);
    const dayLog = logs[key];
    const done = dayLog
      ? FARD_PRAYERS.filter((p) => dayLog[p]?.status === 'prayed' || dayLog[p]?.status === 'qaza').length
      : 0;
    if (done === 5) {
      streak++;
    } else if (i === 0) {
      // Allow today to be in progress without breaking yesterday's streak
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computePeriodStats(
  logs: Record<string, DailySalahLog>,
  period: StatsPeriod,
  referenceDate: Date = new Date()
): PeriodStatsResult {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  let dates: Date[] = [];
  let periodLabel = '';
  const buckets: ChartBucket[] = [];

  if (period === 'weekly') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(ref);
      d.setDate(ref.getDate() - i);
      dates.push(d);
    }
    periodLabel = 'Last 7 Days';
    for (const d of dates) {
      const log = logs[formatDateKey(d)];
      let prayed = 0;
      let qaza = 0;
      let missed = 0;
      for (const p of FARD_PRAYERS) {
        const st = log?.[p]?.status;
        if (st === 'prayed') prayed++;
        else if (st === 'qaza') qaza++;
        else if (st === 'missed') missed++;
      }
      buckets.push({
        key: formatDateKey(d),
        label: WEEKDAY_SHORT[d.getDay()],
        prayed,
        qaza,
        missed,
        max: 5,
      });
    }
  } else if (period === 'monthly') {
    const y = ref.getFullYear();
    const m = ref.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(y, m, day);
      dates.push(d);
      const log = logs[formatDateKey(d)];
      let prayed = 0;
      let qaza = 0;
      let missed = 0;
      for (const p of FARD_PRAYERS) {
        const st = log?.[p]?.status;
        if (st === 'prayed') prayed++;
        else if (st === 'qaza') qaza++;
        else if (st === 'missed') missed++;
      }
      buckets.push({
        key: formatDateKey(d),
        label: String(day),
        prayed,
        qaza,
        missed,
        max: 5,
      });
    }
    periodLabel = `${MONTH_SHORT[m]} ${y}`;
  } else {
    const y = ref.getFullYear();
    periodLabel = String(y);
    for (let m = 0; m < 12; m++) {
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      let prayed = 0;
      let qaza = 0;
      let missed = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(y, m, day);
        dates.push(d);
        const log = logs[formatDateKey(d)];
        for (const p of FARD_PRAYERS) {
          const st = log?.[p]?.status;
          if (st === 'prayed') prayed++;
          else if (st === 'qaza') qaza++;
          else if (st === 'missed') missed++;
        }
      }
      buckets.push({
        key: `${y}-${m + 1}`,
        label: MONTH_SHORT[m],
        prayed,
        qaza,
        missed,
        max: daysInMonth * 5,
      });
    }
  }

  let prayedCount = 0;
  let qazaCount = 0;
  let missedCount = 0;
  let missedFardRakats = 0;
  let totalFardRakats = 0;
  let totalSunnahRakats = 0;

  const perPrayerMap: Record<FardPrayerName, { prayed: number; qaza: number; missed: number }> = {
    fajr: { prayed: 0, qaza: 0, missed: 0 },
    dhuhr: { prayed: 0, qaza: 0, missed: 0 },
    asr: { prayed: 0, qaza: 0, missed: 0 },
    maghrib: { prayed: 0, qaza: 0, missed: 0 },
    isha: { prayed: 0, qaza: 0, missed: 0 },
  };

  for (const d of dates) {
    const log = logs[formatDateKey(d)];
    if (!log) continue;
    for (const p of FARD_PRAYERS) {
      const entry = log[p];
      if (!entry || entry.status === 'unmarked') continue;
      if (entry.status === 'prayed') {
        prayedCount++;
        perPrayerMap[p].prayed++;
        totalFardRakats += entry.fardRakats || FARD_RAKATS[p];
        totalSunnahRakats += entry.sunnahRakats || 0;
      } else if (entry.status === 'qaza') {
        qazaCount++;
        perPrayerMap[p].qaza++;
        totalFardRakats += entry.fardRakats || FARD_RAKATS[p];
        totalSunnahRakats += entry.sunnahRakats || 0;
      } else if (entry.status === 'missed') {
        missedCount++;
        perPrayerMap[p].missed++;
        missedFardRakats += FARD_RAKATS[p];
      }
    }
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const elapsedDates =
    period === 'weekly'
      ? dates
      : dates.filter((d) => d.getTime() <= todayStart.getTime());
  const effectiveDates = elapsedDates.length > 0 ? elapsedDates : dates;

  const totalSlots = effectiveDates.length * 5;
  const completedCount = prayedCount + qazaCount;
  const completionRate = totalSlots > 0 ? Math.min(100, Math.round((completedCount / totalSlots) * 100)) : 0;

  const perPrayer: PerPrayerStat[] = FARD_PRAYERS.map((p) => {
    const row = perPrayerMap[p];
    const logged = row.prayed + row.qaza + row.missed;
    const denom = Math.max(1, effectiveDates.length);
    return {
      prayer: p,
      prayed: row.prayed,
      qaza: row.qaza,
      missed: row.missed,
      totalLogged: logged,
      percent: Math.min(100, Math.round(((row.prayed + row.qaza) / denom) * 100)),
    };
  });

  return {
    period,
    periodLabel,
    prayedCount,
    qazaCount,
    missedCount,
    missedFardRakats,
    totalFardRakats,
    totalSunnahRakats,
    totalRakats: totalFardRakats + totalSunnahRakats,
    totalSlots,
    completionRate,
    currentStreak: computeStreak(logs, new Date()),
    buckets,
    perPrayer,
  };
}
