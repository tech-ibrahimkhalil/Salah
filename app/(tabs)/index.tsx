import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { HijriCalendarModal } from '@/src/components/HijriCalendarModal';
import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LocationPickerModal } from '@/src/components/LocationPickerModal';
import { PrayerActionModal } from '@/src/components/PrayerActionModal';
import { RamadanPanel } from '@/src/components/RamadanPanel';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSalahLog } from '@/src/context/SalahLogContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { getMuezzin } from '@/src/data/audioCatalog';
import { DAILY_REFLECTIONS } from '@/src/data/duas';
import {
  formatBanglaDate,
  formatGregorianDate,
  getHijriDate,
} from '@/src/services/hijriService';
import {
  canUseNativeFullScreenIntent,
  isNativeAdhanAvailable,
  openNativeFullScreenIntentSettings,
} from '@/src/services/nativeAdhanService';
import {
  formatCountdown,
  formatPrayerTime,
  getDailySchedule,
  getExtraPrayerWindows,
  getQiblaBearing,
  PRAYER_META,
} from '@/src/services/prayerService';
import { formatDateKey } from '@/src/services/salahStatsService';
import { useAppStrings } from '@/src/i18n/translations';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { FardPrayerName, PrayerAlertMode, PrayerLogStatus, PrayerName } from '@/src/types';

function getPrayerIcon(key: PrayerName): React.ComponentProps<typeof Ionicons>['name'] {
  switch (key) {
    case 'fajr':
      return 'partly-sunny-outline';
    case 'sunrise':
      return 'sunny-outline';
    case 'dhuhr':
      return 'sunny';
    case 'asr':
      return 'cloudy-outline';
    case 'maghrib':
      return 'moon-outline';
    case 'isha':
      return 'moon';
  }
}

function getAlertMeta(mode: PrayerAlertMode): {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
} {
  switch (mode) {
    case 'adhan':
      return { icon: 'volume-high', label: 'Adhan' };
    case 'vibrate':
      return { icon: 'notifications-outline', label: 'Vibrate' };
    case 'silent':
      return { icon: 'volume-mute-outline', label: 'Silent' };
  }
}

type HomeSectionId =
  | 'hero'
  | 'prayer_times'
  | 'ramadan'
  | 'quick_tools'
  | 'salah_guide'
  | 'reflection';

const DEFAULT_HOME_SECTIONS: HomeSectionId[] = [
  'hero',
  'prayer_times',
  'ramadan',
  'quick_tools',
  'salah_guide',
  'reflection',
];

const HOLD_TO_ARRANGE_MS = 5000;
const HOLD_BANNER_DELAY_MS = 350;
const HOLD_MOVE_CANCEL_PX = 14;
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBanglaDigits(n: number): string {
  return String(n)
    .split('')
    .map((ch) => BN_DIGITS[Number(ch)] ?? ch)
    .join('');
}

function getSectionLabel(id: HomeSectionId, isBn: boolean): string {
  switch (id) {
    case 'hero':
      return isBn ? 'পরবর্তী নামাজ' : 'Next Prayer';
    case 'prayer_times':
      return isBn ? 'নামাজের সময়সূচী' : 'Prayer Times';
    case 'ramadan':
      return isBn ? 'রমজান' : 'Ramadan';
    case 'quick_tools':
      return isBn ? 'কুইক টুলস' : 'Quick Tools';
    case 'salah_guide':
      return isBn ? 'নামাজ গাইড' : 'Salah Guide';
    case 'reflection':
      return isBn ? 'আজকের আয়াত' : 'Verse of the Day';
  }
}

export default function SalahHomeScreen() {
  const { colors } = useAppTheme();
  const isFocused = useIsFocused();
  const { t } = useAppStrings();
  const {
    settings,
    cyclePrayerAlert,
    setRamadanHomeMode,
    setHomeQuickCardOrder,
    setHomeSectionOrder,
  } = useSettings();
  const { playAdhan, activeAdhan } = useAudio();
  const { getEntry, cyclePrayerLog, todaySummary } = useSalahLog();

  const [now, setNow] = useState(() => new Date());
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [lockScreenAlertMissing, setLockScreenAlertMissing] = useState(false);
  const [lockScreenBannerDismissed, setLockScreenBannerDismissed] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [extraTimesOpen, setExtraTimesOpen] = useState(false);
  const [homeArrangeMode, setHomeArrangeMode] = useState(false);
  const [pickedSectionId, setPickedSectionId] = useState<HomeSectionId | null>(null);
  const [pickedHomeCardId, setPickedHomeCardId] = useState<string | null>(null);
  const [draggingSectionId, setDraggingSectionId] = useState<HomeSectionId | null>(null);
  const [hoverSectionId, setHoverSectionId] = useState<HomeSectionId | null>(null);
  const [sectionDragOffsetY, setSectionDragOffsetY] = useState(0);
  const [draggingQuickCardId, setDraggingQuickCardId] = useState<string | null>(null);
  const [hoverQuickCardId, setHoverQuickCardId] = useState<string | null>(null);
  const [quickDragOffset, setQuickDragOffset] = useState({ x: 0, y: 0 });
  const [holdProgress, setHoldProgress] = useState<{ elapsedMs: number; label: string } | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<{
    key: FardPrayerName;
    calculatedTime: Date;
  } | null>(null);
  const triggeredPrayersRef = useRef<Set<string>>(new Set());

  const homeArrangeModeRef = useRef(false);
  const ctrlPressedRef = useRef(false);
  const skipNextPressRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdInfoRef = useRef<{
    kind: 'section' | 'quick';
    id: string;
    label: string;
    startX: number;
    startY: number;
    startAt: number;
    source: 'web' | 'native';
  } | null>(null);
  const sectionRectsRef = useRef<Record<string, { y: number; height: number }>>({});
  const quickRectsRef = useRef<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const visibleSectionIdsRef = useRef<HomeSectionId[]>(DEFAULT_HOME_SECTIONS);
  const quickIdsRef = useRef<string[]>([]);
  const sectionTouchIdRef = useRef<HomeSectionId | null>(null);
  const quickTouchIdRef = useRef<string | null>(null);
  const moveHomeSectionToIndexRef = useRef<(fromIdx: number, toIdx: number) => void>(() => {});
  const moveHomeQuickCardToIndexRef = useRef<(fromIdx: number, toIdx: number) => void>(() => {});
  const dragSectionRef = useRef<{
    active: boolean;
    id: HomeSectionId | null;
    startY: number;
    hoverId: HomeSectionId | null;
  }>({ active: false, id: null, startY: 0, hoverId: null });
  const dragQuickRef = useRef<{
    active: boolean;
    id: string | null;
    startX: number;
    startY: number;
    hoverId: string | null;
  }>({ active: false, id: null, startX: 0, startY: 0, hoverId: null });

  homeArrangeModeRef.current = homeArrangeMode;

  useEffect(() => {
    if (!homeArrangeMode) {
      ctrlPressedRef.current = false;
      sectionTouchIdRef.current = null;
      quickTouchIdRef.current = null;
    }
  }, [homeArrangeMode]);

  // Track foreground state so 1s clock timer pauses in background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  // Check Android 14+ Lock-Screen Full Alert permission for sideloaded APKs
  useEffect(() => {
    if (Platform.OS !== 'android' || !isNativeAdhanAvailable() || !appActive) return;
    let alive = true;
    canUseNativeFullScreenIntent()
      .then((ok) => {
        if (alive) setLockScreenAlertMissing(ok === false);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [appActive, isFocused]);

  // Live 1-second clock tick (only while Home is focused and app is foregrounded)
  useEffect(() => {
    if (!isFocused || !appActive) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [isFocused, appActive]);

  const todayKey = useMemo(
    () => formatDateKey(now),
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );

  const daily = useMemo(
    () =>
      getDailySchedule(
        settings.location,
        now,
        settings.calculationMethod,
        settings.madhab,
        settings.prayerAdjustments
      ),
    [settings.location, now, settings.calculationMethod, settings.madhab, settings.prayerAdjustments]
  );

  const extraWindows = useMemo(
    () =>
      getExtraPrayerWindows(
        settings.location,
        now,
        settings.calculationMethod,
        settings.madhab,
        settings.prayerAdjustments
      ),
    [
      settings.location,
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getMinutes(),
      settings.calculationMethod,
      settings.madhab,
      settings.prayerAdjustments,
    ]
  );

  const hijriOffsetDays = settings.hijriOffsetDays ?? 0;
  const hijri = useMemo(
    () => getHijriDate(now, hijriOffsetDays),
    [now.getFullYear(), now.getMonth(), now.getDate(), hijriOffsetDays]
  );
  const gregorianLabel = useMemo(
    () => formatGregorianDate(now),
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );
  const banglaDateLabel = useMemo(
    () => formatBanglaDate(now),
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );
  const qiblaBearing = useMemo(() => getQiblaBearing(settings.location), [settings.location]);
  const muezzin = getMuezzin(settings.muezzin);

  const dailyReflection = useMemo(() => {
    const dayIndex =
      Math.floor(now.getTime() / (1000 * 60 * 60 * 24)) % DAILY_REFLECTIONS.length;
    return DAILY_REFLECTIONS[dayIndex];
  }, [now.getDate()]);

  // In-app prayer arrival watcher: automatically trigger Adhan modal & sound when time arrives
  // (skipped on Android standalone builds where the native AlarmManager + AdhanPlaybackService fires directly)
  useEffect(() => {
    if (Platform.OS === 'android' && isNativeAdhanAvailable()) return;
    const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    for (const item of daily.schedule) {
      if (!item.isFard) continue;
      const fardKey = item.key as FardPrayerName;
      const mode = settings.prayerAlerts[fardKey];
      if (mode !== 'adhan') continue;

      const diffMs = now.getTime() - item.time.getTime();
      const triggerId = `${dateKey}:${fardKey}`;
      if (diffMs >= 0 && diffMs < 15000 && !triggeredPrayersRef.current.has(triggerId)) {
        triggeredPrayersRef.current.add(triggerId);
        playAdhan({
          prayerLabel: item.label,
          prayerArabic: item.arabicLabel,
          muezzinId: settings.muezzin,
          isPreview: false,
        });
        break;
      }
    }
  }, [now, daily.schedule, settings.prayerAlerts, settings.muezzin, playAdhan]);

  const greetingText = useMemo(() => {
    const hour = now.getHours();
    if (hour < 5) return 'Peaceful Night';
    if (hour < 12) return 'Sabah al-Khayr';
    if (hour < 17) return 'As-Salamu Alaykum';
    return 'Masa al-Khayr';
  }, [now.getHours()]);

  const nextMeta = PRAYER_META[daily.nextPrayer];
  const fardEnabledCount = Object.values(settings.prayerAlerts).filter(
    (m) => m === 'adhan'
  ).length;
  const ramadanHomeMode = settings.ramadanHomeMode ?? 'show';
  const isRamadanNow = hijri.month === 9;
  const showRamadanCard =
    ramadanHomeMode === 'show' || (ramadanHomeMode === 'auto' && isRamadanNow);

  const homeQuickCards = useMemo(() => {
    const base = [
      {
        id: 'qibla',
        label: t.qibla,
        sub: `${Math.round(qiblaBearing)}°`,
        icon: 'compass',
        iconLib: 'ion' as const,
        isGold: false,
        onPress: () => router.push('/(tabs)/tools'),
      },
      {
        id: 'tasbih',
        label: t.tasbih,
        sub: `${settings.tasbih.total} ${t.dhikrLabel}`,
        icon: 'counter',
        iconLib: 'mci' as const,
        isGold: true,
        onPress: () =>
          router.push({ pathname: '/(tabs)/tools', params: { tab: 'tasbih' } }),
      },
      {
        id: 'quran',
        label: t.quran,
        sub: t.surahsCountLabel,
        icon: 'book',
        iconLib: 'ion' as const,
        isGold: false,
        onPress: () => router.push('/(tabs)/quran'),
      },
      {
        id: 'hijri',
        label: t.hijri,
        sub: `${hijri.day} ${hijri.monthName.split(' ')[0]}`,
        icon: 'calendar',
        iconLib: 'ion' as const,
        isGold: true,
        onPress: () => setCalendarModalOpen(true),
      },
      {
        id: 'names99',
        label: t.names99,
        sub: t.asmaHusna,
        icon: 'sparkles',
        iconLib: 'ion' as const,
        isGold: false,
        onPress: () => router.push('/names-of-allah'),
      },
      {
        id: 'zakat',
        label: t.zakat,
        sub: t.calculator,
        icon: 'calculator',
        iconLib: 'ion' as const,
        isGold: true,
        onPress: () => router.push('/zakat'),
      },
    ];
    const saved = settings.homeQuickCardOrder ?? [];
    if (saved.length === 0) return base;
    const byId = new Map(base.map((c) => [c.id, c]));
    const ordered: typeof base = [];
    for (const id of saved) {
      const c = byId.get(id);
      if (c) {
        ordered.push(c);
        byId.delete(id);
      }
    }
    for (const rem of byId.values()) ordered.push(rem);
    return ordered;
  }, [t, qiblaBearing, settings.tasbih.total, hijri, settings.homeQuickCardOrder]);

  const isBnOnly = settings.translationLanguage === 'bn';

  const orderedSectionIds = useMemo<HomeSectionId[]>(() => {
    const saved = settings.homeSectionOrder ?? [];
    const validSet = new Set<string>(DEFAULT_HOME_SECTIONS);
    const out: HomeSectionId[] = [];
    for (const id of saved) {
      if (validSet.has(id) && !out.includes(id as HomeSectionId)) {
        out.push(id as HomeSectionId);
      }
    }
    for (const id of DEFAULT_HOME_SECTIONS) {
      if (!out.includes(id)) out.push(id);
    }
    return out;
  }, [settings.homeSectionOrder]);

  const visibleSectionIds = useMemo<HomeSectionId[]>(
    () => orderedSectionIds.filter((id) => id !== 'ramadan' || showRamadanCard),
    [orderedSectionIds, showRamadanCard]
  );

  visibleSectionIdsRef.current = visibleSectionIds;

  const moveHomeSectionToIndex = (fromVisibleIdx: number, toVisibleIdx: number) => {
    const vis = visibleSectionIdsRef.current;
    if (fromVisibleIdx < 0 || fromVisibleIdx >= vis.length) return;
    const clamped = Math.max(0, Math.min(vis.length - 1, toVisibleIdx));
    if (fromVisibleIdx === clamped) return;

    const nextVis = vis.slice();
    const [moved] = nextVis.splice(fromVisibleIdx, 1);
    nextVis.splice(clamped, 0, moved);

    // Re-insert any hidden sections (e.g. 'ramadan' when hidden) back into their saved positions
    const visSet = new Set<HomeSectionId>(nextVis);
    const nextFull: HomeSectionId[] = [];
    let vi = 0;
    for (const id of orderedSectionIds) {
      if (visSet.has(id)) {
        nextFull.push(nextVis[vi++]);
      } else {
        nextFull.push(id);
      }
    }
    setHomeSectionOrder(nextFull);
  };

  const moveHomeSection = (visibleIdx: number, action: 'first' | 'up' | 'down') => {
    const len = visibleSectionIds.length;
    let toIdx = -1;
    if (action === 'first' && visibleIdx > 0) toIdx = 0;
    else if (action === 'up' && visibleIdx > 0) toIdx = visibleIdx - 1;
    else if (action === 'down' && visibleIdx < len - 1) toIdx = visibleIdx + 1;
    if (toIdx === -1) return;
    setPickedSectionId(null);
    moveHomeSectionToIndex(visibleIdx, toIdx);
  };

  const handleSectionHeaderPress = (sectionId: HomeSectionId) => {
    if (skipNextPressRef.current) {
      skipNextPressRef.current = false;
      return;
    }
    setPickedHomeCardId(null);
    if (!pickedSectionId) {
      setPickedSectionId(sectionId);
      return;
    }
    if (pickedSectionId === sectionId) {
      setPickedSectionId(null);
      return;
    }
    const vis = visibleSectionIdsRef.current;
    const fromIdx = vis.indexOf(pickedSectionId);
    const toIdx = vis.indexOf(sectionId);
    setPickedSectionId(null);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveHomeSectionToIndex(fromIdx, toIdx);
    }
  };

  const moveHomeQuickCardToIndex = (fromIdx: number, toIdx: number) => {
    const ids = quickIdsRef.current.slice();
    if (fromIdx < 0 || fromIdx >= ids.length) return;
    const clamped = Math.max(0, Math.min(ids.length - 1, toIdx));
    if (fromIdx === clamped) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(clamped, 0, moved);
    setHomeQuickCardOrder(ids);
  };

  quickIdsRef.current = homeQuickCards.map((c) => c.id);
  moveHomeSectionToIndexRef.current = moveHomeSectionToIndex;
  moveHomeQuickCardToIndexRef.current = moveHomeQuickCardToIndex;

  const moveHomeQuickCard = (index: number, action: 'first' | 'up' | 'down' | 'left' | 'right') => {
    const len = homeQuickCards.length;
    let toIdx = -1;
    if (action === 'first' && index > 0) toIdx = 0;
    else if (action === 'up' && index >= 3) toIdx = index - 3;
    else if (action === 'down' && index + 3 < len) toIdx = index + 3;
    else if (action === 'left' && index > 0) toIdx = index - 1;
    else if (action === 'right' && index < len - 1) toIdx = index + 1;
    if (toIdx === -1) return;
    setPickedHomeCardId(null);
    moveHomeQuickCardToIndex(index, toIdx);
  };

  const handleHomeCardPressInArrange = (cardId: string) => {
    if (skipNextPressRef.current) {
      skipNextPressRef.current = false;
      return;
    }
    setPickedSectionId(null);
    if (!pickedHomeCardId) {
      setPickedHomeCardId(cardId);
      return;
    }
    if (pickedHomeCardId === cardId) {
      setPickedHomeCardId(null);
      return;
    }
    const ids = quickIdsRef.current;
    const fromIdx = ids.indexOf(pickedHomeCardId);
    const toIdx = ids.indexOf(cardId);
    setPickedHomeCardId(null);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveHomeQuickCardToIndex(fromIdx, toIdx);
    }
  };

  const findSectionAtY = (cy: number, excludeId: HomeSectionId | null): HomeSectionId | null => {
    const rects = sectionRectsRef.current;
    const ids = visibleSectionIdsRef.current;
    for (const id of ids) {
      if (id === excludeId) continue;
      const r = rects[id];
      if (!r) continue;
      if (cy >= r.y && cy <= r.y + r.height) {
        return id;
      }
    }
    return null;
  };

  const findQuickAtPoint = (cx: number, cy: number, excludeId: string | null): string | null => {
    const rects = quickRectsRef.current;
    const ids = quickIdsRef.current;
    for (const id of ids) {
      if (id === excludeId) continue;
      const r = rects[id];
      if (!r) continue;
      if (cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height) {
        return id;
      }
    }
    return null;
  };

  const cancelHoldTimer = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdInfoRef.current = null;
    setHoldProgress(null);
  };

  const startHoldTimer = (
    kind: 'section' | 'quick',
    id: string,
    label: string,
    startX: number,
    startY: number,
    source: 'web' | 'native'
  ) => {
    if (homeArrangeModeRef.current) return;
    cancelHoldTimer();
    const startAt = Date.now();
    holdInfoRef.current = { kind, id, label, startX, startY, startAt, source };
    holdTimerRef.current = setInterval(() => {
      const info = holdInfoRef.current;
      if (!info) {
        cancelHoldTimer();
        return;
      }
      const elapsedMs = Date.now() - info.startAt;
      if (elapsedMs >= HOLD_TO_ARRANGE_MS) {
        const completed = info;
        cancelHoldTimer();
        skipNextPressRef.current = true;
        setHomeArrangeMode(true);
        if (completed.kind === 'quick') {
          setPickedSectionId(null);
          setPickedHomeCardId(completed.id);
          if (completed.source === 'web') {
            dragQuickRef.current = {
              active: false,
              id: completed.id,
              startX: completed.startX,
              startY: completed.startY,
              hoverId: null,
            };
          }
        } else {
          setPickedHomeCardId(null);
          setPickedSectionId(completed.id as HomeSectionId);
          if (completed.source === 'web') {
            dragSectionRef.current = {
              active: false,
              id: completed.id as HomeSectionId,
              startY: completed.startY,
              hoverId: null,
            };
          }
        }
        return;
      }
      if (elapsedMs >= HOLD_BANNER_DELAY_MS) {
        setHoldProgress({ elapsedMs, label: info.label });
      }
    }, 80);
  };

  const resetSectionDrag = () => {
    dragSectionRef.current = { active: false, id: null, startY: 0, hoverId: null };
    sectionTouchIdRef.current = null;
    setDraggingSectionId(null);
    setHoverSectionId(null);
    setSectionDragOffsetY(0);
  };

  const resetQuickDrag = () => {
    dragQuickRef.current = { active: false, id: null, startX: 0, startY: 0, hoverId: null };
    quickTouchIdRef.current = null;
    setDraggingQuickCardId(null);
    setHoverQuickCardId(null);
    setQuickDragOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!homeArrangeMode) {
      setPickedSectionId(null);
      setPickedHomeCardId(null);
      resetSectionDrag();
      resetQuickDrag();
    } else {
      cancelHoldTimer();
    }
  }, [homeArrangeMode]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleMouseMove = (e: MouseEvent) => {
      // Cancel pending 5s hold if user moved mouse to scroll
      const hold = holdInfoRef.current;
      if (hold && hold.source === 'web') {
        if (Math.hypot(e.clientX - hold.startX, e.clientY - hold.startY) > HOLD_MOVE_CANCEL_PX) {
          cancelHoldTimer();
        }
      }

      // Quick card 2D drag takes priority over section drag
      const dq = dragQuickRef.current;
      if (dq.id) {
        const dx = e.clientX - dq.startX;
        const dy = e.clientY - dq.startY;
        if (!dq.active) {
          if (Math.hypot(dx, dy) <= 8) return;
          dq.active = true;
          setPickedHomeCardId(null);
          setPickedSectionId(null);
          setDraggingQuickCardId(dq.id);
        }
        e.preventDefault();
        setQuickDragOffset({ x: dx, y: dy });
        const orig = quickRectsRef.current[dq.id];
        if (orig) {
          const hit = findQuickAtPoint(orig.x + orig.width / 2 + dx, orig.y + orig.height / 2 + dy, dq.id);
          dq.hoverId = hit;
          setHoverQuickCardId(hit);
        }
        return;
      }

      // Section vertical drag
      const ds = dragSectionRef.current;
      if (ds.id) {
        const dy = e.clientY - ds.startY;
        if (!ds.active) {
          if (Math.abs(dy) <= 8) return;
          ds.active = true;
          setPickedSectionId(null);
          setPickedHomeCardId(null);
          setDraggingSectionId(ds.id);
        }
        e.preventDefault();
        setSectionDragOffsetY(dy);
        const orig = sectionRectsRef.current[ds.id];
        if (orig) {
          const hit = findSectionAtY(orig.y + orig.height / 2 + dy, ds.id);
          ds.hoverId = hit;
          setHoverSectionId(hit);
        }
      }
    };

    const handleMouseUp = () => {
      if (holdInfoRef.current?.source === 'web') {
        cancelHoldTimer();
      }

      const dq = dragQuickRef.current;
      if (dq.id) {
        if (dq.active) {
          skipNextPressRef.current = true;
          setTimeout(() => {
            skipNextPressRef.current = false;
          }, 160);
          if (dq.hoverId && dq.hoverId !== dq.id) {
            const ids = quickIdsRef.current;
            const fromIdx = ids.indexOf(dq.id);
            const toIdx = ids.indexOf(dq.hoverId);
            if (fromIdx !== -1 && toIdx !== -1) {
              moveHomeQuickCardToIndexRef.current(fromIdx, toIdx);
            }
          }
        } else if (skipNextPressRef.current) {
          setTimeout(() => {
            skipNextPressRef.current = false;
          }, 180);
        }
        resetQuickDrag();
      }

      const ds = dragSectionRef.current;
      if (ds.id) {
        if (ds.active) {
          skipNextPressRef.current = true;
          setTimeout(() => {
            skipNextPressRef.current = false;
          }, 160);
          if (ds.hoverId && ds.hoverId !== ds.id) {
            const vis = visibleSectionIdsRef.current;
            const fromIdx = vis.indexOf(ds.id);
            const toIdx = vis.indexOf(ds.hoverId);
            if (fromIdx !== -1 && toIdx !== -1) {
              moveHomeSectionToIndexRef.current(fromIdx, toIdx);
            }
          }
        } else if (skipNextPressRef.current) {
          setTimeout(() => {
            skipNextPressRef.current = false;
          }, 180);
        }
        resetSectionDrag();
      } else if (skipNextPressRef.current) {
        setTimeout(() => {
          skipNextPressRef.current = false;
        }, 180);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const quickGridPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, g) =>
          Platform.OS !== 'web' &&
          homeArrangeModeRef.current &&
          !ctrlPressedRef.current &&
          Boolean(quickTouchIdRef.current) &&
          Math.hypot(g.dx, g.dy) > 8,
        onPanResponderGrant: () => {
          const cardId = quickTouchIdRef.current;
          if (!cardId) return;
          dragQuickRef.current = { active: true, id: cardId, startX: 0, startY: 0, hoverId: null };
          setPickedHomeCardId(null);
          setPickedSectionId(null);
          setDraggingQuickCardId(cardId);
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_evt, g) => {
          const dq = dragQuickRef.current;
          if (!dq.active || !dq.id) return;
          setQuickDragOffset({ x: g.dx, y: g.dy });
          const orig = quickRectsRef.current[dq.id];
          if (orig) {
            const hit = findQuickAtPoint(orig.x + orig.width / 2 + g.dx, orig.y + orig.height / 2 + g.dy, dq.id);
            dq.hoverId = hit;
            setHoverQuickCardId(hit);
          }
        },
        onPanResponderRelease: () => {
          const dq = dragQuickRef.current;
          if (dq.active && dq.id) {
            skipNextPressRef.current = true;
            setTimeout(() => {
              skipNextPressRef.current = false;
            }, 160);
            if (dq.hoverId && dq.hoverId !== dq.id) {
              const ids = quickIdsRef.current;
              const fromIdx = ids.indexOf(dq.id);
              const toIdx = ids.indexOf(dq.hoverId);
              if (fromIdx !== -1 && toIdx !== -1) {
                moveHomeQuickCardToIndexRef.current(fromIdx, toIdx);
              }
            }
          }
          resetQuickDrag();
        },
        onPanResponderTerminate: () => {
          resetQuickDrag();
        },
      }),
    []
  );

  const sectionsPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, g) =>
          Platform.OS !== 'web' &&
          homeArrangeModeRef.current &&
          !ctrlPressedRef.current &&
          !quickTouchIdRef.current &&
          Boolean(sectionTouchIdRef.current) &&
          Math.abs(g.dy) > 8,
        onPanResponderGrant: () => {
          const sectionId = sectionTouchIdRef.current;
          if (!sectionId) return;
          dragSectionRef.current = { active: true, id: sectionId, startY: 0, hoverId: null };
          setPickedSectionId(null);
          setPickedHomeCardId(null);
          setDraggingSectionId(sectionId);
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_evt, g) => {
          const ds = dragSectionRef.current;
          if (!ds.active || !ds.id) return;
          setSectionDragOffsetY(g.dy);
          const orig = sectionRectsRef.current[ds.id];
          if (orig) {
            const hit = findSectionAtY(orig.y + orig.height / 2 + g.dy, ds.id);
            ds.hoverId = hit;
            setHoverSectionId(hit);
          }
        },
        onPanResponderRelease: () => {
          const ds = dragSectionRef.current;
          if (ds.active && ds.id) {
            skipNextPressRef.current = true;
            setTimeout(() => {
              skipNextPressRef.current = false;
            }, 160);
            if (ds.hoverId && ds.hoverId !== ds.id) {
              const vis = visibleSectionIdsRef.current;
              const fromIdx = vis.indexOf(ds.id);
              const toIdx = vis.indexOf(ds.hoverId);
              if (fromIdx !== -1 && toIdx !== -1) {
                moveHomeSectionToIndexRef.current(fromIdx, toIdx);
              }
            }
          }
          resetSectionDrag();
        },
        onPanResponderTerminate: () => {
          resetSectionDrag();
        },
      }),
    []
  );

  const handleWebSectionMouseDown = (sectionId: HomeSectionId, label: string, e: unknown) => {
    if (Platform.OS !== 'web') return;
    const ev = e as {
      button?: number;
      clientX?: number;
      clientY?: number;
      target?: { closest?: (sel: string) => Element | null } | null;
    };
    if (typeof ev.button === 'number' && ev.button !== 0) return;
    if (ctrlPressedRef.current || ev.target?.closest?.('[data-home-ctrl="true"]')) return;
    if (ev.target?.closest?.('[data-quick-card="true"]')) return;
    if (typeof ev.clientX !== 'number' || typeof ev.clientY !== 'number') return;

    if (homeArrangeModeRef.current) {
      dragSectionRef.current = { active: false, id: sectionId, startY: ev.clientY, hoverId: null };
    } else {
      startHoldTimer('section', sectionId, label, ev.clientX, ev.clientY, 'web');
    }
  };

  const handleWebQuickMouseDown = (cardId: string, label: string, e: unknown) => {
    if (Platform.OS !== 'web') return;
    const ev = e as {
      button?: number;
      clientX?: number;
      clientY?: number;
      stopPropagation?: () => void;
      target?: { closest?: (sel: string) => Element | null } | null;
    };
    if (typeof ev.button === 'number' && ev.button !== 0) return;
    if (ctrlPressedRef.current || ev.target?.closest?.('[data-home-ctrl="true"]')) return;
    if (typeof ev.clientX !== 'number' || typeof ev.clientY !== 'number') return;
    ev.stopPropagation?.();

    if (homeArrangeModeRef.current) {
      dragQuickRef.current = {
        active: false,
        id: cardId,
        startX: ev.clientX,
        startY: ev.clientY,
        hoverId: null,
      };
    } else {
      startHoldTimer('quick', cardId, label, ev.clientX, ev.clientY, 'web');
    }
  };

  const webCtrlProps =
    Platform.OS === 'web'
      ? ({ 'data-home-ctrl': 'true' } as Record<string, unknown>)
      : {};
  const webQuickProps =
    Platform.OS === 'web'
      ? ({ 'data-quick-card': 'true' } as Record<string, unknown>)
      : {};

  const renderSectionContent = (sectionId: HomeSectionId) => {
    switch (sectionId) {
      case 'hero':
        return (
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}>
            <IslamicPattern color="#F2D67B" opacity={0.1} size={58} />

            <View style={styles.heroHeader}>
              <Pressable
                onPress={() => {
                  if (homeArrangeMode || skipNextPressRef.current) return;
                  setCalendarModalOpen(true);
                }}
                style={styles.hijriPill}>
                <Ionicons name="moon" size={12} color="#F2D67B" />
                <Text style={styles.hijriText}>{hijri.formatted}</Text>
              </Pressable>
              <View style={styles.adhanActivePill}>
                <Ionicons name="notifications" size={11} color="#043528" />
                <Text style={styles.adhanActiveText}>
                  {fardEnabledCount}/5 {t.adhanActiveSuffix}
                </Text>
              </View>
            </View>

            <Text style={styles.gregorianText}>{gregorianLabel}</Text>
            <Text style={styles.banglaDateText}>{banglaDateLabel}</Text>

            <View style={styles.heroMainRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.nextLabel}>{t.nextPrayer}</Text>
                <View style={styles.nextTitleRow}>
                  <Text style={styles.nextPrayerName}>{daily.nextPrayerLabel}</Text>
                  <Text style={styles.nextPrayerArabic}>{daily.nextPrayerArabic}</Text>
                </View>
                <Text style={styles.nextPrayerClock}>
                  {t.atLabel} {formatPrayerTime(daily.nextPrayerTime)}
                </Text>
              </View>

              <View style={styles.countdownBox}>
                <Text style={styles.countdownLabel}>{t.inLabel}</Text>
                <Text style={styles.countdownTime}>
                  {formatCountdown(daily.remainingMs)}
                </Text>
              </View>
            </View>

            {/* Interval Progress Bar */}
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.max(4, daily.progress * 100)}%` },
                ]}
              />
            </View>

            <View style={styles.heroFooter}>
              <View style={styles.heroMetaItem}>
                <Ionicons name="compass-outline" size={13} color="#F2D67B" />
                <Text style={styles.heroMetaText}>
                  Qibla {Math.round(qiblaBearing)}°
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  if (homeArrangeMode || skipNextPressRef.current) return;
                  playAdhan({
                    prayerLabel: daily.nextPrayerLabel,
                    prayerArabic: daily.nextPrayerArabic,
                    muezzinId: settings.muezzin,
                    isPreview: true,
                  });
                }}
                style={({ pressed }) => [
                  styles.previewAdhanBtn,
                  pressed && !homeArrangeMode && { opacity: 0.85 },
                ]}>
                <Ionicons
                  name={activeAdhan ? 'volume-high' : 'play'}
                  size={13}
                  color="#043528"
                />
                <Text style={styles.previewAdhanText}>{t.previewAdhan}</Text>
              </Pressable>
            </View>
          </LinearGradient>
        );

      case 'prayer_times':
        return (
          <View style={{ gap: Spacing.lg }}>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t.todaysPrayerTimes}
                </Text>
                <Pressable
                  onPress={() => {
                    if (homeArrangeMode || skipNextPressRef.current) return;
                    router.push({ pathname: '/(tabs)/tools', params: { tab: 'calendar' } });
                  }}
                  style={[styles.todayBadge, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
                  <Text style={[styles.todayBadgeText, { color: colors.primary }]}>
                    {todaySummary.completed}/5 • {todaySummary.totalRakats}R
                  </Text>
                </Pressable>
              </View>
              <Text style={[styles.methodChip, { color: colors.textMuted }]}>
                {settings.calculationMethod} • {settings.madhab === 'hanafi' ? 'Hanafi' : 'Shafi‘i'}
              </Text>
            </View>

            <View
              style={[
                styles.scheduleCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              {daily.schedule.map((item, idx) => {
                const fardKey = item.isFard ? (item.key as FardPrayerName) : null;
                const alertMode = fardKey ? settings.prayerAlerts[fardKey] : null;
                const alertMeta = alertMode ? getAlertMeta(alertMode) : null;
                const logEntry = fardKey ? getEntry(todayKey, fardKey) : undefined;
                const logStatus: PrayerLogStatus = logEntry?.status ?? 'unmarked';
                const isHighlighted = item.isNext;

                return (
                  <Pressable
                    key={item.key}
                    disabled={!item.isFard}
                    onPress={() => {
                      if (homeArrangeMode || skipNextPressRef.current) return;
                      if (fardKey) {
                        setSelectedPrayer({ key: fardKey, calculatedTime: item.calculatedTime });
                      }
                    }}
                    style={({ pressed }) => [
                      styles.prayerRow,
                      idx < daily.schedule.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.borderSubtle,
                      },
                      isHighlighted && {
                        backgroundColor: colors.primarySoft,
                      },
                      pressed && item.isFard && !homeArrangeMode && { opacity: 0.85 },
                    ]}>
                    <View style={styles.prayerLeft}>
                      {fardKey ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            if (homeArrangeMode || skipNextPressRef.current) return;
                            if (Platform.OS !== 'web') {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            }
                            cyclePrayerLog(todayKey, fardKey);
                          }}
                          hitSlop={8}
                          accessibilityLabel={`Mark ${item.label} status`}
                          style={[
                            styles.checkCircle,
                            {
                              backgroundColor:
                                logStatus === 'prayed'
                                  ? colors.success
                                  : logStatus === 'qaza'
                                  ? colors.gold
                                  : logStatus === 'missed'
                                  ? colors.danger
                                  : 'transparent',
                              borderColor:
                                logStatus === 'prayed'
                                  ? colors.success
                                  : logStatus === 'qaza'
                                  ? colors.gold
                                  : logStatus === 'missed'
                                  ? colors.danger
                                  : colors.border,
                            },
                          ]}>
                          {logStatus === 'prayed' ? (
                            <Ionicons name="checkmark" size={14} color="#FAF6EE" />
                          ) : logStatus === 'qaza' ? (
                            <Ionicons name="refresh" size={13} color="#042C22" />
                          ) : logStatus === 'missed' ? (
                            <Ionicons name="close" size={14} color="#FAF6EE" />
                          ) : null}
                        </Pressable>
                      ) : (
                        <View
                          style={[
                            styles.prayerIconBox,
                            { backgroundColor: colors.surfaceElevated },
                          ]}>
                          <Ionicons
                            name={getPrayerIcon(item.key)}
                            size={16}
                            color={colors.textSecondary}
                          />
                        </View>
                      )}

                      <View>
                        <View style={styles.prayerNameLine}>
                          <Text
                            style={[
                              styles.prayerName,
                              {
                                color: isHighlighted ? colors.primary : colors.text,
                                opacity: item.isPassed && !item.isCurrent ? 0.65 : 1,
                              },
                            ]}>
                            {item.label}
                          </Text>
                          <Text
                            style={[
                              styles.prayerArabicSmall,
                              { color: colors.textMuted },
                            ]}>
                            {item.arabicLabel}
                          </Text>
                          {isHighlighted ? (
                            <View
                              style={[
                                styles.nextBadge,
                                { backgroundColor: colors.gold },
                              ]}>
                              <Text style={styles.nextBadgeText}>NEXT</Text>
                            </View>
                          ) : null}
                        </View>
                        {!item.isFard ? (
                          <Text style={[styles.sunriseNote, { color: colors.textMuted }]}>
                            End of Fajr time
                          </Text>
                        ) : logEntry && logStatus !== 'unmarked' && logStatus !== 'missed' ? (
                          <Text style={[styles.sunriseNote, { color: logStatus === 'qaza' ? colors.gold : colors.success }]}>
                            {logStatus === 'qaza' ? 'Qaza' : 'Prayed'} • {logEntry.fardRakats + logEntry.sunnahRakats} Rakats
                          </Text>
                        ) : logStatus === 'missed' ? (
                          <Text style={[styles.sunriseNote, { color: colors.danger }]}>
                            Missed • Qaza pending
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.prayerRight}>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text
                          style={[
                            styles.prayerTime,
                            {
                              color: isHighlighted ? colors.primary : colors.text,
                              opacity: item.isPassed && !item.isCurrent ? 0.65 : 1,
                            },
                          ]}>
                          {formatPrayerTime(item.time)}
                        </Text>
                        {item.adjustmentTag ? (
                          <Text style={[styles.customTagText, { color: colors.gold }]}>
                            {item.adjustmentTag}
                          </Text>
                        ) : null}
                      </View>

                      {item.isFard && alertMeta ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            if (homeArrangeMode || skipNextPressRef.current) return;
                            cyclePrayerAlert(item.key as FardPrayerName);
                          }}
                          accessibilityLabel={`Toggle ${item.label} alert mode`}
                          style={({ pressed }) => [
                            styles.alertBtn,
                            {
                              backgroundColor:
                                alertMode === 'adhan'
                                  ? colors.goldSoft
                                  : alertMode === 'vibrate'
                                  ? colors.surfaceElevated
                                  : 'transparent',
                              borderColor:
                                alertMode === 'adhan' ? colors.goldBorder : colors.border,
                            },
                            pressed && !homeArrangeMode && { opacity: 0.7 },
                          ]}>
                          <Ionicons
                            name={alertMeta.icon}
                            size={16}
                            color={
                              alertMode === 'adhan'
                                ? colors.gold
                                : alertMode === 'vibrate'
                                ? colors.primary
                                : colors.textMuted
                            }
                          />
                        </Pressable>
                      ) : (
                        <View style={styles.alertPlaceholder} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.muezzinHint, { color: colors.textMuted }]}>
              Tap any prayer to log Rakats or customize Adhan time • Tap ○ to quick-check
            </Text>

            {/* Clean Collapsible Tahajjud, Ishraq & Makruh Times */}
            <Pressable
              onPress={() => {
                if (homeArrangeMode || skipNextPressRef.current) return;
                setExtraTimesOpen((v) => !v);
              }}
              accessibilityRole="button"
              accessibilityLabel="Toggle Tahajjud, Ishraq and Makruh times"
              style={[
                styles.extraTogglePill,
                {
                  backgroundColor: extraWindows.isMakruhNow ? colors.goldSoft : colors.surface,
                  borderColor: extraWindows.isMakruhNow ? colors.gold : colors.border,
                },
              ]}>
              <Ionicons
                name={extraWindows.isMakruhNow ? 'warning-outline' : 'moon-outline'}
                size={13}
                color={extraWindows.isMakruhNow ? colors.gold : colors.primary}
              />
              <Text
                style={[
                  styles.extraToggleText,
                  { color: colors.text, fontFamily: isBnOnly ? Fonts.banglaSemiBold : Fonts.semiBold },
                ]}>
                {isBnOnly
                  ? 'তাহাজ্জুদ, ইশরাক ও নিষিদ্ধ ওয়াক্ত'
                  : 'Tahajjud, Ishraq & Makruh Times'}
              </Text>
              {extraWindows.isMakruhNow ? (
                <View style={[styles.makruhDotBadge, { backgroundColor: colors.gold }]}>
                  <Text style={styles.makruhDotText}>
                    {isBnOnly ? 'নিষিদ্ধ' : 'Makruh Now'}
                  </Text>
                </View>
              ) : null}
              <Ionicons
                name={extraTimesOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.textMuted}
              />
            </Pressable>

            {extraTimesOpen ? (
              <View
                style={[
                  styles.extraTimesCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <Text style={[styles.extraSectionLabel, { color: colors.primary }]}>
                  {isBnOnly ? 'নফল ও সুন্নাহ ওয়াক্ত' : 'RECOMMENDED NAFL WINDOWS'}
                </Text>
                <View style={styles.extraRow}>
                  <Text style={[styles.extraRowLabel, { color: colors.text }]}>
                    {isBnOnly ? 'তাহাজ্জুদ (শেষ তৃতীয়াংশ)' : 'Tahajjud (Last Third)'}
                  </Text>
                  <Text style={[styles.extraRowTime, { color: colors.primary }]}>
                    {formatPrayerTime(extraWindows.tahajjudStart)} – {formatPrayerTime(extraWindows.tahajjudEnd)}
                  </Text>
                </View>
                <View style={styles.extraRow}>
                  <Text style={[styles.extraRowLabel, { color: colors.text }]}>
                    {isBnOnly ? 'ইশরাক' : 'Ishraq'}
                  </Text>
                  <Text style={[styles.extraRowTime, { color: colors.primary }]}>
                    {formatPrayerTime(extraWindows.ishraqStart)} – {formatPrayerTime(extraWindows.ishraqEnd)}
                  </Text>
                </View>
                <View style={styles.extraRow}>
                  <Text style={[styles.extraRowLabel, { color: colors.text }]}>
                    {isBnOnly ? 'চাশত / দুহা' : 'Duha / Chasht'}
                  </Text>
                  <Text style={[styles.extraRowTime, { color: colors.primary }]}>
                    {formatPrayerTime(extraWindows.duhaStart)} – {formatPrayerTime(extraWindows.duhaEnd)}
                  </Text>
                </View>

                <View style={[styles.extraDivider, { backgroundColor: colors.borderSubtle }]} />

                <Text style={[styles.extraSectionLabel, { color: colors.gold }]}>
                  {isBnOnly ? 'নিষিদ্ধ (মাকরুহ) সময়' : 'FORBIDDEN / MAKRUH TIMES'}
                </Text>
                {extraWindows.makruhWindows.map((w) => (
                  <View key={w.key} style={styles.extraRow}>
                    <Text
                      style={[
                        styles.extraRowLabel,
                        { color: w.isActiveNow ? colors.danger : colors.textSecondary },
                      ]}>
                      {isBnOnly ? w.labelBn : w.labelEn}
                    </Text>
                    <Text
                      style={[
                        styles.extraRowTime,
                        { color: w.isActiveNow ? colors.danger : colors.textMuted },
                      ]}>
                      {formatPrayerTime(w.start)} – {formatPrayerTime(w.end)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        );

      case 'ramadan':
        return (
          <View
            pointerEvents={homeArrangeMode ? 'none' : 'auto'}
            style={!homeArrangeMode ? { marginTop: 14 } : undefined}>
            <RamadanPanel
              showDuas={false}
              onHideFromHome={() => {
                if (homeArrangeMode || skipNextPressRef.current) return;
                setRamadanHomeMode(isRamadanNow ? 'hide' : 'auto');
              }}
            />
          </View>
        );

      case 'quick_tools':
        return (
          <View
            style={styles.quickGrid}
            {...(Platform.OS !== 'web' && homeArrangeMode ? quickGridPanResponder.panHandlers : {})}>
            {homeQuickCards.map((card, idx) => {
              const isPicked = pickedHomeCardId === card.id;
              const isDragging = draggingQuickCardId === card.id;
              const isHover = hoverQuickCardId === card.id;
              const canUp = idx >= 3;
              const canDown = idx + 3 < homeQuickCards.length;
              const canLeft = idx > 0;
              const canRight = idx < homeQuickCards.length - 1;
              const webQuickDragProps =
                Platform.OS === 'web'
                  ? ({
                      onMouseDown: (e: unknown) => handleWebQuickMouseDown(card.id, card.label, e),
                    } as Record<string, unknown>)
                  : {};

              return (
                <View
                  key={card.id}
                  {...webQuickProps}
                  {...webQuickDragProps}
                  onLayout={(e) => {
                    const { x, y, width, height } = e.nativeEvent.layout;
                    quickRectsRef.current[card.id] = { x, y, width, height };
                  }}
                  onTouchStart={(e) => {
                    if (ctrlPressedRef.current) return;
                    if (homeArrangeMode) {
                      quickTouchIdRef.current = card.id;
                    } else {
                      const { pageX, pageY } = e.nativeEvent;
                      quickTouchIdRef.current = card.id;
                      startHoldTimer('quick', card.id, card.label, pageX, pageY, 'native');
                    }
                  }}
                  style={[
                    styles.quickCard,
                    {
                      backgroundColor: isHover
                        ? colors.goldSoft
                        : isPicked
                        ? colors.primarySoft
                        : colors.surface,
                      borderColor: isHover || isPicked || isDragging
                        ? colors.gold
                        : homeArrangeMode
                        ? colors.gold
                        : colors.border,
                      borderWidth: isHover || isPicked || isDragging ? 1.8 : 1,
                      zIndex: isDragging ? 60 : 1,
                      opacity: isDragging ? 0.94 : 1,
                    },
                    Platform.OS === 'web'
                      ? ({
                          cursor: homeArrangeMode
                            ? isDragging
                              ? 'grabbing'
                              : 'grab'
                            : 'pointer',
                          userSelect: homeArrangeMode || holdProgress ? 'none' : undefined,
                        } as object)
                      : null,
                    isDragging
                      ? {
                          transform: [
                            { translateX: quickDragOffset.x },
                            { translateY: quickDragOffset.y },
                            { scale: 1.04 },
                          ],
                          shadowColor: '#000',
                          shadowOpacity: 0.22,
                          shadowRadius: 10,
                          shadowOffset: { width: 0, height: 6 },
                          elevation: 10,
                        }
                      : null,
                  ]}>
                  <Pressable
                    onPress={() => {
                      if (homeArrangeMode) {
                        handleHomeCardPressInArrange(card.id);
                      } else if (skipNextPressRef.current) {
                        skipNextPressRef.current = false;
                      } else {
                        card.onPress();
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      homeArrangeMode
                        ? isPicked
                          ? `Selected ${card.label}, tap destination`
                          : `Move ${card.label}`
                        : `Open ${card.label}`
                    }
                    style={styles.quickCardInner}>
                    <View
                      style={[
                        styles.quickIcon,
                        {
                          backgroundColor: card.isGold
                            ? colors.goldSoft
                            : colors.primarySoft,
                        },
                      ]}>
                      {card.iconLib === 'mci' ? (
                        <MaterialCommunityIcons
                          name={card.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
                          size={19}
                          color={card.isGold ? colors.gold : colors.primary}
                        />
                      ) : (
                        <Ionicons
                          name={card.icon as React.ComponentProps<typeof Ionicons>['name']}
                          size={18}
                          color={card.isGold ? colors.gold : colors.primary}
                        />
                      )}
                    </View>
                    <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                      {card.label}
                    </Text>
                    <Text style={[styles.quickSub, { color: colors.textMuted }]} numberOfLines={1}>
                      {card.sub}
                    </Text>
                  </Pressable>

                  {homeArrangeMode ? (
                    <View
                      {...webCtrlProps}
                      onTouchStart={() => {
                        ctrlPressedRef.current = true;
                      }}
                      onTouchEnd={() => {
                        setTimeout(() => {
                          ctrlPressedRef.current = false;
                        }, 60);
                      }}
                      onTouchCancel={() => {
                        ctrlPressedRef.current = false;
                      }}
                      style={styles.quickCtrlWrap}>
                      <Pressable
                        onPress={() => moveHomeQuickCard(idx, 'first')}
                        disabled={idx === 0}
                        accessibilityLabel={`Move ${card.label} to first`}
                        style={[
                          styles.quickFirstBtn,
                          {
                            backgroundColor: idx === 0 ? colors.surfaceElevated : colors.goldSoft,
                            opacity: idx === 0 ? 0.4 : 1,
                          },
                        ]}>
                        <Text
                          style={{
                            fontFamily: Fonts.bold,
                            fontSize: 9.5,
                            color: idx === 0 ? colors.textMuted : colors.gold,
                          }}>
                          1st
                        </Text>
                      </Pressable>
                      <View style={styles.quickCtrlRow}>
                        <Pressable
                          onPress={() => moveHomeQuickCard(idx, 'left')}
                          disabled={!canLeft}
                          accessibilityLabel={`Move ${card.label} left`}
                          style={[
                            styles.quickMiniBtn,
                            { backgroundColor: colors.surfaceElevated, opacity: canLeft ? 1 : 0.35 },
                          ]}>
                          <Ionicons name="arrow-back" size={11} color={colors.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => moveHomeQuickCard(idx, 'up')}
                          disabled={!canUp}
                          accessibilityLabel={`Move ${card.label} up`}
                          style={[
                            styles.quickMiniBtn,
                            { backgroundColor: colors.surfaceElevated, opacity: canUp ? 1 : 0.35 },
                          ]}>
                          <Ionicons name="arrow-up" size={11} color={colors.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => moveHomeQuickCard(idx, 'down')}
                          disabled={!canDown}
                          accessibilityLabel={`Move ${card.label} down`}
                          style={[
                            styles.quickMiniBtn,
                            { backgroundColor: colors.surfaceElevated, opacity: canDown ? 1 : 0.35 },
                          ]}>
                          <Ionicons name="arrow-down" size={11} color={colors.text} />
                        </Pressable>
                        <Pressable
                          onPress={() => moveHomeQuickCard(idx, 'right')}
                          disabled={!canRight}
                          accessibilityLabel={`Move ${card.label} right`}
                          style={[
                            styles.quickMiniBtn,
                            { backgroundColor: colors.surfaceElevated, opacity: canRight ? 1 : 0.35 },
                          ]}>
                          <Ionicons name="arrow-forward" size={11} color={colors.text} />
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        );

      case 'salah_guide':
        return (
          <View
            style={[
              styles.guideCard,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <View style={styles.guideHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.guideEyebrow, { color: colors.gold }]}>
                  {settings.translationLanguage === 'bn'
                    ? 'নামাজ ও সুন্নাহ গাইড'
                    : 'SALAH GUIDE & SUNNAH'}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  if (homeArrangeMode || skipNextPressRef.current) return;
                  router.push('/salah-guide');
                }}
                style={[styles.guideOpenBtn, { backgroundColor: colors.primary }]}>
                <Ionicons name="arrow-forward" size={16} color="#F2D67B" />
              </Pressable>
            </View>

            <View style={styles.guideGrid}>
              {(
                [
                  { key: 'rakats', labelEn: 'Rakat Chart', labelBn: 'রাকাত ছক', icon: 'grid-outline' },
                  { key: 'steps', labelEn: 'How to Pray', labelBn: 'নামাজের নিয়ম', icon: 'walk-outline' },
                  { key: 'special', labelEn: 'Eid / Janazah', labelBn: 'ঈদ / জানাযা', icon: 'star-outline' },
                  { key: 'sunnah', labelEn: 'Prophet ﷺ Day', labelBn: 'নবীজীর ﷺ আমল', icon: 'sunny-outline' },
                ] as {
                  key: string;
                  labelEn: string;
                  labelBn: string;
                  icon: React.ComponentProps<typeof Ionicons>['name'];
                }[]
              ).map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    if (homeArrangeMode || skipNextPressRef.current) return;
                    router.push({ pathname: '/salah-guide', params: { section: item.key } });
                  }}
                  style={({ pressed }) => [
                    styles.guideTile,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.borderSubtle,
                    },
                    pressed && !homeArrangeMode && { opacity: 0.8 },
                  ]}>
                  <Ionicons name={item.icon} size={16} color={colors.primary} />
                  <Text
                    style={[
                      styles.guideTileText,
                      {
                        color: colors.text,
                        fontFamily:
                          settings.translationLanguage === 'bn'
                            ? Fonts.banglaSemiBold
                            : Fonts.semiBold,
                      },
                    ]}>
                    {settings.translationLanguage === 'bn' ? item.labelBn : item.labelEn}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        );

      case 'reflection':
        return (
          <View
            style={[
              styles.reflectionCard,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <View style={styles.reflectionTop}>
              <View style={[styles.reflectionBadge, { backgroundColor: colors.goldSoft }]}>
                <Ionicons name="sparkles" size={12} color={colors.gold} />
                <Text style={[styles.reflectionBadgeText, { color: colors.gold }]}>
                  VERSE OF THE DAY
                </Text>
              </View>
              <Text style={[styles.reflectionRef, { color: colors.textMuted }]}>
                {dailyReflection.reference}
              </Text>
            </View>
            <Text style={[styles.reflectionArabic, { color: colors.primary }]}>
              {dailyReflection.arabic}
            </Text>
            {settings.translationLanguage === 'en' || settings.translationLanguage === 'both' ? (
              <Text style={[styles.reflectionTranslation, { color: colors.textSecondary }]}>
                “{dailyReflection.translation}”
              </Text>
            ) : null}
            {settings.translationLanguage === 'bn' || settings.translationLanguage === 'both' ? (
              <Text
                style={[
                  styles.reflectionTranslation,
                  { color: colors.textSecondary, fontFamily: Fonts.bangla, lineHeight: 24 },
                ]}>
                “{dailyReflection.translationBn}”
              </Text>
            ) : null}
          </View>
        );
    }
  };

  const holdSecondsLeft = holdProgress
    ? Math.max(1, Math.ceil((HOLD_TO_ARRANGE_MS - holdProgress.elapsedMs) / 1000))
    : 0;
  const holdFraction = holdProgress
    ? Math.min(1, holdProgress.elapsedMs / HOLD_TO_ARRANGE_MS)
    : 0;

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!draggingSectionId && !draggingQuickCardId}>
        {/* Top Greeting Bar */}
        <View style={styles.topRow}>
          <View style={styles.brandGroup}>
            <View style={[styles.logoFrame, { borderColor: colors.goldBorder }]}>
              <Image
                source={require('../../assets/images/icon.png')}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={[styles.greeting, { color: colors.textMuted }]}>
                {greetingText}
              </Text>
              <Text style={[styles.brandTitle, { color: colors.text }]}>
                {t.appName}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setLocationModalOpen(true)}
            style={({ pressed }) => [
              styles.locationPill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldBorder,
              },
              pressed && { opacity: 0.8 },
            ]}>
            <Ionicons name="location" size={14} color={colors.gold} />
            <Text
              style={[styles.locationText, { color: colors.text }]}
              numberOfLines={1}>
              {settings.location.city}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Android 14+ Lock-Screen Adhan Banner (shown only if disabled on sideloaded APK) */}
        {lockScreenAlertMissing && !lockScreenBannerDismissed && !homeArrangeMode ? (
          <View
            style={[
              styles.homeArrangeBar,
              {
                backgroundColor: colors.goldSoft,
                borderColor: colors.goldBorder,
              },
            ]}>
            <Ionicons name="phone-portrait-outline" size={16} color={colors.gold} />
            <Text
              style={{
                flex: 1,
                fontFamily: isBnOnly ? Fonts.banglaSemiBold : Fonts.semiBold,
                fontSize: 11.5,
                color: colors.text,
              }}
              numberOfLines={2}>
              {isBnOnly
                ? 'লক স্ক্রিনে আজান চালু করুন (Android 14+)'
                : 'Enable Lock-Screen Adhan (Android 14+)'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable
                onPress={() => {
                  openNativeFullScreenIntentSettings().catch(() => {});
                }}
                accessibilityRole="button"
                accessibilityLabel="Enable Lock-Screen Adhan permission"
                style={[
                  styles.quickArrangeBtn,
                  { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}>
                <Text
                  style={{
                    fontFamily: isBnOnly ? Fonts.banglaSemiBold : Fonts.bold,
                    fontSize: 10.5,
                    color: '#FAF6EE',
                  }}>
                  {isBnOnly ? 'চালু করুন' : 'Allow'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setLockScreenBannerDismissed(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Dismiss lock-screen banner">
                <Ionicons name="close" size={16} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Unified Home Arrange Mode Bar */}
        {homeArrangeMode ? (
          <View
            style={[
              styles.homeArrangeBar,
              { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
            ]}>
            <Text
              style={{ flex: 1, fontFamily: Fonts.semiBold, fontSize: 11, color: colors.text }}
              numberOfLines={2}>
              {pickedSectionId || pickedHomeCardId
                ? isBnOnly
                  ? 'যেখানে সরাতে চান সেই কার্ডে ট্যাপ করুন'
                  : 'Tap destination card to move here'
                : isBnOnly
                ? 'কার্ড টেনে, ট্যাপ করে বা তীর চিহ্নে সরান'
                : 'Drag any card, tap to move, or use arrows'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pressable
                onPress={() => {
                  setPickedSectionId(null);
                  setPickedHomeCardId(null);
                  setHomeSectionOrder([]);
                  setHomeQuickCardOrder([]);
                }}
                style={[
                  styles.quickArrangeBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 10.5, color: colors.textSecondary }}>
                  {isBnOnly ? 'রিসেট' : 'Reset'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setPickedSectionId(null);
                  setPickedHomeCardId(null);
                  setHomeArrangeMode(false);
                }}
                style={[
                  styles.quickArrangeBtn,
                  { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 10.5, color: '#FAF6EE' }}>
                  {isBnOnly ? 'শেষ' : 'Done'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Reorderable Home Sections */}
        <View
          style={styles.sectionsContainer}
          {...(Platform.OS !== 'web' && homeArrangeMode ? sectionsPanResponder.panHandlers : {})}
          onTouchMove={(e) => {
            const hold = holdInfoRef.current;
            if (hold && hold.source === 'native') {
              const { pageX, pageY } = e.nativeEvent;
              if (Math.hypot(pageX - hold.startX, pageY - hold.startY) > HOLD_MOVE_CANCEL_PX) {
                cancelHoldTimer();
              }
            }
          }}
          onTouchEnd={() => {
            if (holdInfoRef.current?.source === 'native') cancelHoldTimer();
            if (!draggingQuickCardId) quickTouchIdRef.current = null;
            if (!draggingSectionId) sectionTouchIdRef.current = null;
            if (skipNextPressRef.current) {
              setTimeout(() => {
                skipNextPressRef.current = false;
              }, 220);
            }
          }}
          onTouchCancel={() => {
            if (holdInfoRef.current?.source === 'native') cancelHoldTimer();
            quickTouchIdRef.current = null;
            sectionTouchIdRef.current = null;
          }}>
          {visibleSectionIds.map((sectionId, vIdx) => {
            const label = getSectionLabel(sectionId, isBnOnly);
            const isPicked = pickedSectionId === sectionId;
            const isDragging = draggingSectionId === sectionId;
            const isHover = hoverSectionId === sectionId;
            const hasActiveQuickDrag =
              sectionId === 'quick_tools' && Boolean(draggingQuickCardId);
            const webSectionMouseProps =
              Platform.OS === 'web'
                ? ({
                    onMouseDown: (e: unknown) => handleWebSectionMouseDown(sectionId, label, e),
                  } as Record<string, unknown>)
                : {};

            return (
              <View
                key={sectionId}
                {...webSectionMouseProps}
                onLayout={(e) => {
                  const { y, height } = e.nativeEvent.layout;
                  sectionRectsRef.current[sectionId] = { y, height };
                }}
                onTouchStart={(e) => {
                  if (ctrlPressedRef.current || quickTouchIdRef.current) return;
                  if (homeArrangeMode) {
                    sectionTouchIdRef.current = sectionId;
                  } else {
                    const { pageX, pageY } = e.nativeEvent;
                    sectionTouchIdRef.current = sectionId;
                    startHoldTimer('section', sectionId, label, pageX, pageY, 'native');
                  }
                }}
                style={[
                  homeArrangeMode && styles.sectionArrangeWrap,
                  homeArrangeMode && {
                    backgroundColor: isHover
                      ? colors.goldSoft
                      : isPicked
                      ? colors.primarySoft
                      : colors.surfaceElevated,
                    borderColor: colors.gold,
                    borderWidth: isHover || isPicked || isDragging ? 2 : 1.2,
                  },
                  {
                    zIndex: hasActiveQuickDrag ? 80 : isDragging ? 50 : 1,
                    opacity: isDragging ? 0.94 : 1,
                  },
                  Platform.OS === 'web' && (homeArrangeMode || holdProgress)
                    ? ({ userSelect: 'none' } as object)
                    : null,
                  isDragging
                    ? {
                        transform: [{ translateY: sectionDragOffsetY }, { scale: 1.01 }],
                        shadowColor: '#000',
                        shadowOpacity: 0.22,
                        shadowRadius: 12,
                        shadowOffset: { width: 0, height: 6 },
                        elevation: 10,
                      }
                    : null,
                ]}>
                {homeArrangeMode ? (
                  <View style={styles.sectionArrangeHeader}>
                    <Pressable
                      onPress={() => handleSectionHeaderPress(sectionId)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isPicked
                          ? `Selected ${label}, tap another section to move`
                          : `Select ${label} section to move`
                      }
                      style={[
                        styles.sectionGripBtn,
                        Platform.OS === 'web'
                          ? ({ cursor: isDragging ? 'grabbing' : 'grab' } as object)
                          : null,
                      ]}>
                      <Ionicons name="reorder-three" size={18} color={colors.gold} />
                      <Text
                        style={[
                          styles.sectionArrangeTitle,
                          {
                            color: colors.text,
                            fontFamily: isBnOnly ? Fonts.banglaSemiBold : Fonts.bold,
                          },
                        ]}
                        numberOfLines={1}>
                        {label}
                      </Text>
                    </Pressable>

                    <View
                      {...webCtrlProps}
                      onTouchStart={() => {
                        ctrlPressedRef.current = true;
                      }}
                      onTouchEnd={() => {
                        setTimeout(() => {
                          ctrlPressedRef.current = false;
                        }, 60);
                      }}
                      onTouchCancel={() => {
                        ctrlPressedRef.current = false;
                      }}
                      style={styles.sectionCtrlGroup}>
                      <Pressable
                        onPress={() => moveHomeSection(vIdx, 'first')}
                        disabled={vIdx === 0}
                        accessibilityLabel={`Move ${label} to first`}
                        style={[
                          styles.sectionFirstBtn,
                          {
                            backgroundColor: vIdx === 0 ? colors.surface : colors.goldSoft,
                            opacity: vIdx === 0 ? 0.4 : 1,
                          },
                        ]}>
                        <Text
                          style={{
                            fontFamily: Fonts.bold,
                            fontSize: 10,
                            color: vIdx === 0 ? colors.textMuted : colors.gold,
                          }}>
                          1st
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => moveHomeSection(vIdx, 'up')}
                        disabled={vIdx === 0}
                        accessibilityLabel={`Move ${label} up`}
                        style={[
                          styles.sectionArrowBtn,
                          { backgroundColor: colors.surface, opacity: vIdx === 0 ? 0.35 : 1 },
                        ]}>
                        <Ionicons name="arrow-up" size={13} color={colors.text} />
                      </Pressable>
                      <Pressable
                        onPress={() => moveHomeSection(vIdx, 'down')}
                        disabled={vIdx === visibleSectionIds.length - 1}
                        accessibilityLabel={`Move ${label} down`}
                        style={[
                          styles.sectionArrowBtn,
                          {
                            backgroundColor: colors.surface,
                            opacity: vIdx === visibleSectionIds.length - 1 ? 0.35 : 1,
                          },
                        ]}>
                        <Ionicons name="arrow-down" size={13} color={colors.text} />
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                {renderSectionContent(sectionId)}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating 5-Second Hold Progress Pill */}
      {holdProgress ? (
        <View style={styles.holdPillContainer} pointerEvents="none">
          <View style={styles.holdPillCard}>
            <View style={styles.holdPillRow}>
              <Ionicons name="hand-left-outline" size={14} color="#F2D67B" />
              <Text style={styles.holdPillText} numberOfLines={1}>
                {isBnOnly
                  ? `কার্ড সরাতে ধরে রাখুন… ${toBanglaDigits(holdSecondsLeft)} সে.`
                  : `Hold to arrange cards… ${holdSecondsLeft}s`}
              </Text>
            </View>
            <View style={styles.holdProgressTrack}>
              <View
                style={[
                  styles.holdProgressFill,
                  { width: `${Math.max(4, holdFraction * 100)}%` },
                ]}
              />
            </View>
          </View>
        </View>
      ) : null}

      <LocationPickerModal
        visible={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
      />
      <HijriCalendarModal
        visible={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
      />
      <PrayerActionModal
        visible={selectedPrayer !== null}
        prayer={selectedPrayer?.key ?? null}
        dateKey={todayKey}
        calculatedTime={selectedPrayer?.calculatedTime ?? now}
        onClose={() => setSelectedPrayer(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 28,
    gap: Spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1.2,
    backgroundColor: '#0D352B',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  greeting: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  brandTitle: {
    fontFamily: Fonts.bold,
    fontSize: 24,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    maxWidth: 180,
  },
  locationText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  heroCard: {
    borderRadius: 24,
    padding: Spacing.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hijriPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(242, 214, 123, 0.25)',
  },
  hijriText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#FAF6EE',
  },
  adhanActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E5C158',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  adhanActiveText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: '#043528',
  },
  gregorianText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.75)',
    marginTop: 8,
  },
  banglaDateText: {
    fontFamily: Fonts.bangla,
    fontSize: 12,
    color: 'rgba(242, 214, 123, 0.9)',
    marginTop: 2,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 12,
  },
  nextLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
  },
  nextTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 2,
  },
  nextPrayerName: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    color: '#FAF6EE',
  },
  nextPrayerArabic: {
    fontFamily: Fonts.arabic,
    fontSize: 22,
    color: 'rgba(242,214,123,0.9)',
  },
  nextPrayerClock: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: 'rgba(250,246,238,0.86)',
    marginTop: 1,
  },
  countdownBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.25)',
  },
  countdownLabel: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  countdownTime: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: '#FAF6EE',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#E5C158',
    borderRadius: 3,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetaText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: 'rgba(250,246,238,0.88)',
  },
  previewAdhanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E5C158',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  homeArrangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  sectionsContainer: {
    gap: Spacing.lg,
  },
  sectionArrangeWrap: {
    borderRadius: 20,
    padding: 8,
    gap: 8,
  },
  sectionArrangeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  sectionGripBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  sectionArrangeTitle: {
    fontSize: 12.5,
  },
  sectionCtrlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sectionFirstBtn: {
    paddingHorizontal: 8,
    height: 24,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionArrowBtn: {
    width: 26,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holdPillContainer: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    zIndex: 120,
    alignItems: 'center',
  },
  holdPillCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#063B2C',
    borderRadius: Radii.pill,
    borderWidth: 1.2,
    borderColor: 'rgba(229, 193, 88, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  holdPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  holdPillText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  holdProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  holdProgressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#E5C158',
  },
  quickArrangeBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  quickCtrlWrap: {
    alignItems: 'center',
    gap: 4,
    marginTop: 7,
    width: '100%',
  },
  quickFirstBtn: {
    paddingHorizontal: 10,
    height: 18,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCtrlRow: {
    flexDirection: 'row',
    gap: 2,
    justifyContent: 'center',
  },
  quickMiniBtn: {
    width: 20,
    height: 20,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAdhanText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#043528',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  quickCard: {
    width: '31.7%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  quickCardInner: {
    alignItems: 'center',
    width: '100%',
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  quickSub: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    marginTop: 1,
  },
  featureStripRow: {
    flexDirection: 'row',
    gap: 10,
  },
  featureStripCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  featureStripTitle: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  learnBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  learnBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  learnBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: -6,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  methodChip: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  scheduleCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prayerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prayerName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  prayerArabicSmall: {
    fontFamily: Fonts.arabic,
    fontSize: 16,
  },
  nextBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  nextBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: '#043528',
    letterSpacing: 0.6,
  },
  sunriseNote: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: -2,
  },
  prayerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prayerTime: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  alertBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertPlaceholder: {
    width: 34,
    height: 34,
  },
  muezzinHint: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    textAlign: 'center',
    marginTop: -8,
  },
  extraTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    marginTop: -6,
  },
  extraToggleText: {
    fontSize: 11.5,
  },
  makruhDotBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  makruhDotText: {
    fontFamily: Fonts.bold,
    fontSize: 9.5,
    color: '#043528',
  },
  extraTimesCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 7,
    marginTop: -6,
  },
  extraSectionLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  extraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  extraRowLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    flex: 1,
  },
  extraRowTime: {
    fontFamily: Fonts.bold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  extraDivider: {
    height: 1,
    marginVertical: 3,
  },
  todayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  todayBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  customTagText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 0.4,
    marginTop: -1,
  },
  reflectionCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  reflectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reflectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  reflectionBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  reflectionRef: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  reflectionArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 26,
    lineHeight: 44,
    textAlign: 'right',
  },
  reflectionTranslation: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  guideCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  guideEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  guideTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    marginTop: 2,
  },
  guideOpenBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  guideTile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  guideTileText: {
    fontSize: 12,
  },
});
