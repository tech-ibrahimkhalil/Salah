export interface HijriDate {
  day: number;
  month: number; // 1..12
  year: number;
  monthName: string;
  formatted: string;
}

export interface HijriCalendarCell {
  gregorian: Date;
  hijri: HijriDate;
  isToday: boolean;
  isFriday: boolean;
  isWhiteDay: boolean; // 13, 14, 15 of Hijri month
}

export interface IslamicEventInfo {
  name: string;
  arabicName: string;
  hijriMonth: number;
  hijriDay: number;
  description: string;
  gregorianDate: Date;
  daysUntil: number;
}

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabi‘ al-Awwal',
  'Rabi‘ al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  'Sha‘ban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qi‘dah',
  'Dhu al-Hijjah',
] as const;

/**
 * Deterministic Kuwaiti tabular Hijri fallback in case Intl islamic-umalqura is unavailable.
 */
function tabularGregorianToHijri(date: Date): { day: number; month: number; year: number } {
  let d = date.getDate();
  let m = date.getMonth() + 1;
  let y = date.getFullYear();

  if (m < 3) {
    y -= 1;
    m += 12;
  }

  let a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582 && (m > 10 || (m === 10 && d > 4))) b = -10;

  const jd =
    Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;

  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const iy = 30 * cyc + j;
  z = z - Math.floor(j * iyear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = z - Math.floor(29.5001 * im - 29);

  return { day: Math.max(1, Math.min(30, id)), month: Math.max(1, Math.min(12, im)), year: iy };
}

export function getHijriDate(date: Date): HijriDate {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(date);
    const dayStr = parts.find((p) => p.type === 'day')?.value;
    const monthStr = parts.find((p) => p.type === 'month')?.value;
    const yearStr = parts.find((p) => p.type === 'year')?.value;

    const day = Number.parseInt(dayStr ?? '', 10);
    const month = Number.parseInt(monthStr ?? '', 10);
    const year = Number.parseInt((yearStr ?? '').replace(/\D/g, ''), 10);

    if (
      Number.isFinite(day) &&
      Number.isFinite(month) &&
      Number.isFinite(year) &&
      month >= 1 &&
      month <= 12
    ) {
      const monthName = HIJRI_MONTHS[month - 1];
      return {
        day,
        month,
        year,
        monthName,
        formatted: `${day} ${monthName} ${year} AH`,
      };
    }
  } catch {
    // Fallback below
  }

  const fb = tabularGregorianToHijri(date);
  const monthName = HIJRI_MONTHS[fb.month - 1];
  return {
    day: fb.day,
    month: fb.month,
    year: fb.year,
    monthName,
    formatted: `${fb.day} ${monthName} ${fb.year} AH`,
  };
}

export function formatGregorianDate(date: Date): string {
  try {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return date.toDateString();
  }
}

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Generates all calendar days for a given Hijri month (starting around anchorDate).
 */
export function buildHijriMonthGrid(anchorDate: Date): {
  monthName: string;
  month: number;
  year: number;
  firstDayWeekday: number; // 0=Sun..6=Sat
  days: HijriCalendarCell[];
  prevMonthAnchor: Date;
  nextMonthAnchor: Date;
} {
  const anchorHijri = getHijriDate(anchorDate);
  const targetMonth = anchorHijri.month;
  const targetYear = anchorHijri.year;

  // Step backward to find day 1 of this Hijri month
  const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
  for (let i = 0; i < 32; i++) {
    const prev = new Date(start);
    prev.setDate(start.getDate() - 1);
    const prevH = getHijriDate(prev);
    if (prevH.month !== targetMonth || prevH.year !== targetYear) {
      break;
    }
    start.setTime(prev.getTime());
  }

  const today = new Date();
  const days: HijriCalendarCell[] = [];
  const cursor = new Date(start);
  for (let i = 0; i < 31; i++) {
    const h = getHijriDate(cursor);
    if (h.month !== targetMonth || h.year !== targetYear) {
      break;
    }
    days.push({
      gregorian: new Date(cursor),
      hijri: h,
      isToday: isSameCalendarDay(cursor, today),
      isFriday: cursor.getDay() === 5,
      isWhiteDay: h.day === 13 || h.day === 14 || h.day === 15,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  const prevMonthAnchor = new Date(start);
  prevMonthAnchor.setDate(start.getDate() - 15);
  const nextMonthAnchor = new Date(cursor);
  nextMonthAnchor.setDate(cursor.getDate() + 15);

  return {
    monthName: HIJRI_MONTHS[targetMonth - 1],
    month: targetMonth,
    year: targetYear,
    firstDayWeekday: start.getDay(),
    days,
    prevMonthAnchor,
    nextMonthAnchor,
  };
}

const ISLAMIC_EVENTS_DEF = [
  {
    name: 'Islamic New Year',
    arabicName: 'رأس السنة الهجرية',
    hijriMonth: 1,
    hijriDay: 1,
    description: 'First day of Muharram marking the Hijrah',
  },
  {
    name: 'Day of Ashura',
    arabicName: 'يوم عاشوراء',
    hijriMonth: 1,
    hijriDay: 10,
    description: 'Recommended day of fasting and gratitude',
  },
  {
    name: 'Isra and Mi‘raj',
    arabicName: 'الإسراء والمعراج',
    hijriMonth: 7,
    hijriDay: 27,
    description: 'The Night Journey and gift of the 5 daily prayers',
  },
  {
    name: 'Start of Ramadan',
    arabicName: 'أول رمضان',
    hijriMonth: 9,
    hijriDay: 1,
    description: 'Blessed month of fasting, Quran, and mercy',
  },
  {
    name: 'Laylatul Qadr (27th)',
    arabicName: 'ليلة القدر',
    hijriMonth: 9,
    hijriDay: 27,
    description: 'The Night of Decree, better than a thousand months',
  },
  {
    name: 'Eid al-Fitr',
    arabicName: 'عيد الفطر',
    hijriMonth: 10,
    hijriDay: 1,
    description: 'Festival of breaking the fast of Ramadan',
  },
  {
    name: 'Day of Arafah',
    arabicName: 'يوم عرفة',
    hijriMonth: 12,
    hijriDay: 9,
    description: 'Best day of the year; fasting expiates two years',
  },
  {
    name: 'Eid al-Adha',
    arabicName: 'عيد الأضحى',
    hijriMonth: 12,
    hijriDay: 10,
    description: 'Festival of sacrifice honoring Prophet Ibrahim',
  },
];

export function getUpcomingIslamicEvents(fromDate: Date = new Date()): IslamicEventInfo[] {
  const startDay = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const found = new Map<string, { date: Date; daysUntil: number }>();

  // Scan the next 370 days to find exact upcoming Gregorian dates for each event
  for (let offset = 0; offset <= 370; offset++) {
    const d = new Date(startDay);
    d.setDate(startDay.getDate() + offset);
    const h = getHijriDate(d);
    for (const ev of ISLAMIC_EVENTS_DEF) {
      if (!found.has(ev.name) && h.month === ev.hijriMonth && h.day === ev.hijriDay) {
        found.set(ev.name, { date: d, daysUntil: offset });
      }
    }
    if (found.size === ISLAMIC_EVENTS_DEF.length) break;
  }

  return ISLAMIC_EVENTS_DEF.filter((ev) => found.has(ev.name))
    .map((ev) => {
      const match = found.get(ev.name)!;
      return {
        ...ev,
        gregorianDate: match.date,
        daysUntil: match.daysUntil,
      };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil);
}
