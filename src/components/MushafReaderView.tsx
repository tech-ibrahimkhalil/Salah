import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { PageCurlOverlay } from '@/src/components/PageCurlOverlay';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { JUZ_LIST } from '@/src/data/juzIndex';
import { SURAHS } from '@/src/data/surahs';
import {
  downloadMadinahPages,
  getMadinahPageUri,
  isMadinahPageDownloaded,
} from '@/src/services/offlineMediaService';
import {
  getJuzForPage,
  getMushafPageAyahs,
  getPageForSurah,
} from '@/src/services/quranService';
import { recordKhatamPageRead } from '@/src/services/khatamService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import { getReadingPalette } from '@/src/theme/readingThemes';
import type { ReadingTheme } from '@/src/types';

const READING_DOTS: { key: ReadingTheme; color: string; border: string; label: string }[] = [
  { key: 'default', color: '#0B3A2C', border: '#E5C158', label: 'Default' },
  { key: 'sepia', color: '#F5EBD3', border: '#9C7316', label: 'Sepia' },
  { key: 'amoled', color: '#000000', border: '#5CE4B4', label: 'AMOLED' },
];

export type MushafEdition = 'hafezi' | 'madinah';

export interface MushafReaderViewProps {
  edition: MushafEdition;
  onOpenDownloads: () => void;
  isFullscreen?: boolean;
  onExitFullscreen?: () => void;
  refreshToken?: number;
}

type JumpTab = 'para' | 'surah' | 'page';
type CurlMode = 'idle' | 'forward' | 'backward';

const STORAGE_KEY_HAFEZI = '@noor_salah_mushaf_page_hafezi';
const STORAGE_KEY_MADINAH = '@noor_salah_mushaf_page_madinah';
const STORAGE_KEY_FONT_SIZE = '@noor_salah_mushaf_font_size';
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => ARABIC_DIGITS[Number(ch)] ?? ch)
    .join('');
}

interface MushafPageSheetProps {
  targetPage: number;
  edition: MushafEdition;
  fontSize: number;
  paperBg: string;
  inkColor: string;
  goldColor: string;
  goldBorder: string;
  goldSoft: string;
  primaryColor: string;
  textSecondary: string;
  textMuted: string;
  isInteractive: boolean;
  sheetWidth: number;
  sheetHeight: number;
  imgLoading: boolean;
  imgError: boolean;
  isPageLoaded: boolean;
  reloadTick: number;
  onLoadStart: (pageNum: number) => void;
  onLoadSuccess: (pageNum: number) => void;
  onLoadEnd: (pageNum: number) => void;
  onLoadError: (pageNum: number) => void;
  onSavePara: () => void;
}

const MushafPageSheet = React.memo(function MushafPageSheet({
  targetPage,
  edition,
  fontSize,
  paperBg,
  inkColor,
  goldColor,
  goldBorder,
  goldSoft,
  primaryColor,
  textSecondary,
  textMuted,
  isInteractive,
  sheetWidth,
  sheetHeight,
  imgLoading,
  imgError,
  isPageLoaded,
  reloadTick,
  onLoadStart,
  onLoadSuccess,
  onLoadEnd,
  onLoadError,
  onSavePara,
}: MushafPageSheetProps) {
  const pJuz = getJuzForPage(targetPage);
  const pJuzInfo = JUZ_LIST.find((j) => j.juz === pJuz) ?? JUZ_LIST[0];
  const pData = useMemo(
    () => (edition === 'hafezi' ? getMushafPageAyahs(targetPage) : null),
    [edition, targetPage]
  );
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [targetPage]);

  return (
    <View
      style={[
        styles.pageOuterFrame,
        {
          width: sheetWidth,
          height: sheetHeight,
          backgroundColor: paperBg,
          borderColor: goldColor,
        },
      ]}>
      {/* Ornate 4 corner accents inside outer border */}
      <View style={[styles.cornerTick, styles.cornerTL, { borderColor: goldColor }]} />
      <View style={[styles.cornerTick, styles.cornerTR, { borderColor: goldColor }]} />
      <View style={[styles.cornerTick, styles.cornerBL, { borderColor: goldColor }]} />
      <View style={[styles.cornerTick, styles.cornerBR, { borderColor: goldColor }]} />

      <View style={[styles.pageInnerFrame, { borderColor: goldBorder }]}>
        {edition === 'hafezi' ? (
          <>
            <View style={styles.pageMetaHeader}>
              <Text style={[styles.pageMetaText, { color: goldColor }]}>
                الجزء {toArabicDigits(pJuz)} • {pJuzInfo.nameEn}
              </Text>
              <Text style={[styles.pageMetaText, { color: textMuted }]}>
                Indo-Pak 15L
              </Text>
            </View>

            <ScrollView
              ref={scrollRef}
              style={styles.hafeziScrollView}
              scrollEnabled={isInteractive}
              nestedScrollEnabled
              overScrollMode="always"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[styles.hafeziScroll, { flexGrow: 1 }]}>
              {pData?.groups.map((group) => (
                <View key={`${targetPage}-${group.surahNumber}`} style={styles.surahBlock}>
                  {group.isSurahStart ? (
                    <View
                      style={[
                        styles.surahHeaderBanner,
                        { backgroundColor: goldSoft, borderColor: goldBorder },
                      ]}>
                      <Text style={[styles.surahHeaderAr, { color: goldColor }]}>
                        {group.surahName}
                      </Text>
                      <Text style={[styles.surahHeaderEn, { color: textSecondary }]}>
                        {group.surahNumber}. {group.surahEnglishName} • {group.revelationType}
                      </Text>
                    </View>
                  ) : null}

                  {group.isSurahStart && group.surahNumber !== 1 && group.surahNumber !== 9 ? (
                    <Text style={[styles.bismillah, { color: primaryColor }]}>
                      بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                    </Text>
                  ) : null}

                  <Text
                    style={[
                      styles.hafeziParagraph,
                      {
                        color: inkColor,
                        fontSize,
                        lineHeight: Math.round(fontSize * 1.92),
                      },
                    ]}>
                    {group.ayahs.map((a) => (
                      <Text key={a.number}>
                        {a.arabicIndoPak || a.arabic}{' '}
                        <Text style={[styles.ayahRosette, { color: goldColor }]}>
                          {'\uFD3F'}
                          {toArabicDigits(a.numberInSurah)}
                          {'\uFD3E'}{' '}
                        </Text>
                      </Text>
                    ))}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.pageMetaFooter}>
              <Text style={[styles.pageNumText, { color: goldColor }]}>
                صفحة {toArabicDigits(targetPage)} • {targetPage} / 604
              </Text>
              <Text style={[styles.swipeHint, { color: textMuted }]}>
                Drag or swipe to flip page
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.madinahMetaRow}>
              <Text style={styles.madinahMetaText}>
                Madinah Mushaf • Para {pJuz}
              </Text>
              <Text style={styles.madinahMetaText}>Page {targetPage} / 604</Text>
            </View>

            <View style={styles.madinahImageWrap}>
              {isInteractive && imgLoading && !imgError && !isPageLoaded ? (
                <View style={styles.madinahLoader}>
                  <ActivityIndicator size="large" color="#064E3B" />
                  <Text style={styles.madinahLoaderText}>Loading page {targetPage}...</Text>
                </View>
              ) : null}

              {isInteractive && imgError ? (
                <View style={styles.madinahErrorBox}>
                  <Ionicons name="cloud-offline-outline" size={38} color="#064E3B" />
                  <Text style={styles.madinahErrorTitle}>
                    Page {targetPage} not downloaded
                  </Text>
                  <Text style={styles.madinahErrorSub}>
                    Connect to internet or save Para {pJuz} for offline reading. You can
                    also read Hafezi 15L anytime offline!
                  </Text>
                  <Pressable onPress={onSavePara} style={styles.madinahRetryBtn}>
                    <Text style={styles.madinahRetryText}>
                      Save Para {pJuz} Offline
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <Image
                  key={`madinah-${targetPage}-${reloadTick}`}
                  source={{ uri: getMadinahPageUri(targetPage) }}
                  style={styles.madinahImage}
                  resizeMode="contain"
                  fadeDuration={0}
                  onLoadStart={() => onLoadStart(targetPage)}
                  onLoad={() => onLoadSuccess(targetPage)}
                  onLoadEnd={() => onLoadEnd(targetPage)}
                  onError={() => onLoadError(targetPage)}
                />
              )}
            </View>

            <Text style={styles.madinahSwipeHint}>Drag or swipe to flip page</Text>
          </>
        )}
      </View>
    </View>
  );
});

export function MushafReaderView({
  edition,
  onOpenDownloads,
  isFullscreen = false,
  onExitFullscreen,
  refreshToken = 0,
}: MushafReaderViewProps) {
  const isFocused = useIsFocused();
  const { colors, isDark } = useAppTheme();
  const { settings, setReadingTheme } = useSettings();
  const palette = getReadingPalette(settings.readingTheme ?? 'default', colors, isDark);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const storageKey = edition === 'hafezi' ? STORAGE_KEY_HAFEZI : STORAGE_KEY_MADINAH;

  // Permanent 2-slot ping-pong state (zero unmounts, zero frame-swap flicker!)
  const [slots, setSlots] = useState<[number, number]>([1, 2]);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [curlMode, setCurlMode] = useState<CurlMode>('idle');
  const [curlProgress, setCurlProgress] = useState(0);

  const [stageSize, setStageSize] = useState({
    width: Math.max(300, Math.round(windowWidth - 32)),
    height: Math.max(360, Math.round(windowHeight - 280)),
  });

  const [fontSize, setFontSize] = useState(23);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpTab, setJumpTab] = useState<JumpTab>('para');
  const [jumpPageInput, setJumpPageInput] = useState('1');
  const [surahQuery, setSurahQuery] = useState('');

  // Madinah page image state
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [savingPara, setSavingPara] = useState(false);
  const [paraProgress, setParaProgress] = useState({ done: 0, total: 0 });
  const [pageSavedFlag, setPageSavedFlag] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const hydratedRef = useRef(false);
  const failedPagesRef = useRef<Set<number>>(new Set());
  const cancelRef = useRef({ cancelled: false });
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  const slotsRef = useRef<[number, number]>(slots);
  slotsRef.current = slots;
  const activeSlotRef = useRef<0 | 1>(activeSlot);
  activeSlotRef.current = activeSlot;
  const curlModeRef = useRef<CurlMode>(curlMode);
  curlModeRef.current = curlMode;
  const curlProgressRef = useRef(0);
  curlProgressRef.current = curlProgress;
  const stageSizeRef = useRef(stageSize);
  stageSizeRef.current = stageSize;
  const stageRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const loadedPagesRef = useRef<Set<number>>(new Set());

  const page = slots[activeSlot];
  const otherSlot: 0 | 1 = activeSlot === 0 ? 1 : 0;

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    animatingRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      cancelRef.current.cancelled = true;
      cancelAnimation();
    };
  }, [cancelAnimation]);

  // Smooth cubic ease-out animation driver using requestAnimationFrame
  const animateCurl = useCallback(
    (from: number, to: number, durationMs: number, onDone: () => void) => {
      cancelAnimation();
      animatingRef.current = true;
      const startTime = Date.now();
      const delta = to - from;

      const tick = () => {
        const elapsed = Date.now() - startTime;
        const rawT = Math.min(1, elapsed / durationMs);
        // Smooth cubic ease-out (zero overshoot, zero bounce/shake)
        const eased = 1 - Math.pow(1 - rawT, 3);
        const val = from + delta * eased;
        curlProgressRef.current = val;
        setCurlProgress(val);

        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          animatingRef.current = false;
          onDone();
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelAnimation]
  );

  // Direct jump to any page (updates active slot & prepares next page in hidden slot)
  const goToPage = useCallback(
    (next: number) => {
      const clamped = Math.max(1, Math.min(604, Math.round(next)));
      cancelAnimation();
      const act = activeSlotRef.current;
      const oth: 0 | 1 = act === 0 ? 1 : 0;
      const updated: [number, number] = [...slotsRef.current] as [number, number];
      updated[act] = clamped;
      updated[oth] = clamped < 604 ? clamped + 1 : clamped;
      slotsRef.current = updated;
      setSlots(updated);
      curlModeRef.current = 'idle';
      setCurlMode('idle');
      curlProgressRef.current = 0;
      setCurlProgress(0);
    },
    [cancelAnimation]
  );

  // Load saved last page & Hafezi font size (also refreshes when returning from fullscreen)
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        AsyncStorage.getItem(storageKey),
        AsyncStorage.getItem(STORAGE_KEY_FONT_SIZE),
      ])
        .then(([val, fVal]) => {
          if (!active) return;
          if (fVal) {
            const pf = Number.parseInt(fVal, 10);
            if (Number.isFinite(pf) && pf >= 18 && pf <= 34) setFontSize(pf);
          }
          if (val) {
            const parsed = Number.parseInt(val, 10);
            const target =
              Number.isFinite(parsed) && parsed >= 1 && parsed <= 604 ? parsed : 1;
            if (target !== slotsRef.current[activeSlotRef.current]) {
              goToPage(target);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) hydratedRef.current = true;
        });
      return () => {
        active = false;
      };
    }, [storageKey, goToPage])
  );

  // Persist Hafezi font size
  useEffect(() => {
    if (!hydratedRef.current) return;
    AsyncStorage.setItem(STORAGE_KEY_FONT_SIZE, String(fontSize)).catch(() => {});
  }, [fontSize]);

  // Refresh Madinah saved state & clear error whenever OfflineDownloadsModal finishes changes
  useEffect(() => {
    if (refreshToken <= 0 || edition !== 'madinah') return;
    failedPagesRef.current.clear();
    loadedPagesRef.current.clear();
    setImgError(false);
    setPageSavedFlag(isMadinahPageDownloaded(slotsRef.current[activeSlotRef.current]));
    setReloadTick((v) => v + 1);
  }, [refreshToken, edition]);

  // Auto-sync Khatam progress after staying on a Mushaf page for 2.5 seconds
  useEffect(() => {
    const khatamTimer = setTimeout(() => {
      recordKhatamPageRead(page).catch(() => {});
    }, 2500);
    return () => clearTimeout(khatamTimer);
  }, [page]);

  // Persist current page (only after hydration!), keep hidden slot ready & preload neighbors
  useEffect(() => {
    if (hydratedRef.current) {
      AsyncStorage.setItem(storageKey, String(page)).catch(() => {});
    }
    setJumpPageInput(String(page));

    if (curlMode === 'idle' && page < 604) {
      const oth: 0 | 1 = activeSlot === 0 ? 1 : 0;
      if (slots[oth] !== page + 1) {
        const updated: [number, number] = [...slots] as [number, number];
        updated[oth] = page + 1;
        slotsRef.current = updated;
        setSlots(updated);
      }
    }

    if (edition === 'madinah') {
      const saved = isMadinahPageDownloaded(page);
      setPageSavedFlag(saved);
      setImgError(!saved && failedPagesRef.current.has(page));

      const neighbors = [page + 1, page + 2, page - 1].filter(
        (p) => p >= 1 && p <= 604 && !loadedPagesRef.current.has(p)
      );
      neighbors.forEach((p) => {
        const uri = getMadinahPageUri(p);
        if (
          Platform.OS === 'web' &&
          typeof window !== 'undefined' &&
          typeof window.Image === 'function'
        ) {
          const pre = new window.Image();
          pre.onload = () => {
            loadedPagesRef.current.add(p);
          };
          pre.src = uri;
        } else if (Platform.OS !== 'web') {
          Image.prefetch(uri)
            .then((ok) => {
              if (ok) loadedPagesRef.current.add(p);
            })
            .catch(() => {});
        }
      });
    }
  }, [page, storageKey, edition, curlMode, activeSlot, slots]);

  // Complete a forward or backward curl turn cleanly with zero vibration & zero unmount
  const finishTurn = useCallback(
    (direction: 1 | -1) => {
      if (animatingRef.current) return;
      const curPage = slotsRef.current[activeSlotRef.current];
      const target = curPage + direction;
      if (target < 1 || target > 604) return;

      const act = activeSlotRef.current;
      const oth: 0 | 1 = act === 0 ? 1 : 0;

      // Ensure the hidden slot holds the exact target page before curling
      if (slotsRef.current[oth] !== target) {
        const updated: [number, number] = [...slotsRef.current] as [number, number];
        updated[oth] = target;
        slotsRef.current = updated;
        setSlots(updated);
      }

      if (direction === 1) {
        const startT = curlModeRef.current === 'forward' ? curlProgressRef.current : 0;
        curlModeRef.current = 'forward';
        setCurlMode('forward');
        animateCurl(startT, 1, Math.max(150, Math.round(350 * (1 - startT))), () => {
          // Target is already rendered at full size inside `oth` — promote it with ZERO unmount!
          activeSlotRef.current = oth;
          setActiveSlot(oth);
          curlModeRef.current = 'idle';
          setCurlMode('idle');
          curlProgressRef.current = 0;
          setCurlProgress(0);
        });
      } else {
        const startT = curlModeRef.current === 'backward' ? curlProgressRef.current : 0;
        curlModeRef.current = 'backward';
        setCurlMode('backward');
        animateCurl(startT, 1, Math.max(150, Math.round(350 * (1 - startT))), () => {
          // Target is already rendered at full size inside `oth` — promote it with ZERO unmount!
          activeSlotRef.current = oth;
          setActiveSlot(oth);
          curlModeRef.current = 'idle';
          setCurlMode('idle');
          curlProgressRef.current = 0;
          setCurlProgress(0);
        });
      }
    },
    [animateCurl]
  );

  const cancelCurlBack = useCallback(() => {
    const mode = curlModeRef.current;
    if (mode === 'idle') return;
    animateCurl(curlProgressRef.current, 0, 200, () => {
      curlModeRef.current = 'idle';
      setCurlMode('idle');
      curlProgressRef.current = 0;
      setCurlProgress(0);
    });
  }, [animateCurl]);

  const applyDragDelta = useCallback((dx: number) => {
    const act = activeSlotRef.current;
    const oth: 0 | 1 = act === 0 ? 1 : 0;
    const curPage = slotsRef.current[act];
    const w = Math.max(240, stageSizeRef.current.width);

    if (dx < 0) {
      if (curPage >= 604) {
        if (curlModeRef.current !== 'idle') {
          curlModeRef.current = 'idle';
          setCurlMode('idle');
          curlProgressRef.current = 0;
          setCurlProgress(0);
        }
        return;
      }
      if (slotsRef.current[oth] !== curPage + 1) {
        const updated: [number, number] = [...slotsRef.current] as [number, number];
        updated[oth] = curPage + 1;
        slotsRef.current = updated;
        setSlots(updated);
      }
      if (curlModeRef.current !== 'forward') {
        curlModeRef.current = 'forward';
        setCurlMode('forward');
      }
      const nextT = Math.max(0.005, Math.min(0.995, -dx / w));
      curlProgressRef.current = nextT;
      setCurlProgress(nextT);
    } else if (dx > 0) {
      if (curPage <= 1) {
        if (curlModeRef.current !== 'idle') {
          curlModeRef.current = 'idle';
          setCurlMode('idle');
          curlProgressRef.current = 0;
          setCurlProgress(0);
        }
        return;
      }
      if (slotsRef.current[oth] !== curPage - 1) {
        const updated: [number, number] = [...slotsRef.current] as [number, number];
        updated[oth] = curPage - 1;
        slotsRef.current = updated;
        setSlots(updated);
      }
      if (curlModeRef.current !== 'backward') {
        curlModeRef.current = 'backward';
        setCurlMode('backward');
      }
      const nextT = Math.max(0.005, Math.min(0.995, dx / w));
      curlProgressRef.current = nextT;
      setCurlProgress(nextT);
    }
  }, []);

  // Web keyboard arrow support (only when screen is focused & user is not typing in an input)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !isFocused) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (jumpOpen) return;
      const activeTag = document.activeElement?.tagName?.toUpperCase();
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if (e.key === 'Escape' && isFullscreen) {
        onExitFullscreen?.();
      } else if (e.key === 'ArrowRight') {
        finishTurn(1);
      } else if (e.key === 'ArrowLeft') {
        finishTurn(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishTurn, jumpOpen, isFullscreen, onExitFullscreen, isFocused]);

  // Native touch swipe handler (horizontal-only so vertical Hafezi scrolling is never blocked)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          !animatingRef.current &&
          Math.abs(g.dx) > 16 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onMoveShouldSetPanResponder: (_, g) =>
          !animatingRef.current &&
          Math.abs(g.dx) > 16 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          if (animatingRef.current) return;
          applyDragDelta(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (animatingRef.current) return;
          const mode = curlModeRef.current;
          if (mode === 'forward' && (g.dx < -48 || g.vx < -0.3)) {
            finishTurn(1);
          } else if (mode === 'backward' && (g.dx > 48 || g.vx > 0.3)) {
            finishTurn(-1);
          } else {
            cancelCurlBack();
          }
        },
        onPanResponderTerminate: () => {
          if (!animatingRef.current) cancelCurlBack();
        },
      }),
    [applyDragDelta, finishTurn, cancelCurlBack]
  );

  // Interactive Web mouse-drag handler so preview users can physically curl pages
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let dragging = false;
    let active = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;

    const onDown = (e: MouseEvent) => {
      if (animatingRef.current || jumpOpen || e.button !== 0) return;
      const el = stageRef.current as unknown as HTMLElement | null;
      if (!el || !el.contains(e.target as Node)) return;
      dragging = true;
      active = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastTime = Date.now();
    };

    const onMove = (e: MouseEvent) => {
      if (!dragging || animatingRef.current) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!active) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          active = true;
        } else if (Math.abs(dy) > 14) {
          dragging = false;
          return;
        } else {
          return;
        }
      }
      e.preventDefault();
      applyDragDelta(dx);
      lastX = e.clientX;
      lastTime = Date.now();
    };

    const onUp = (e: MouseEvent) => {
      if (!dragging) return;
      dragging = false;
      if (!active || animatingRef.current) return;
      active = false;
      const dx = e.clientX - startX;
      const dt = Math.max(16, Date.now() - lastTime);
      const vx = (e.clientX - lastX) / dt;
      const mode = curlModeRef.current;
      if (mode === 'forward' && (dx < -48 || vx < -0.3)) {
        finishTurn(1);
      } else if (mode === 'backward' && (dx > 48 || vx > 0.3)) {
        finishTurn(-1);
      } else {
        cancelCurlBack();
      }
    };

    window.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [applyDragDelta, finishTurn, cancelCurlBack, jumpOpen]);

  const currentJuz = useMemo(() => getJuzForPage(page), [page]);
  const currentJuzInfo = useMemo(
    () => JUZ_LIST.find((j) => j.juz === currentJuz) ?? JUZ_LIST[0],
    [currentJuz]
  );

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q)
    );
  }, [surahQuery]);

  const handleSaveCurrentPara = useCallback(async () => {
    if (Platform.OS === 'web') {
      onOpenDownloads();
      return;
    }
    if (savingPara) {
      cancelRef.current.cancelled = true;
      return;
    }
    cancelRef.current = { cancelled: false };
    const pages: number[] = [];
    for (let p = currentJuzInfo.startPage; p <= currentJuzInfo.endPage; p++) {
      pages.push(p);
    }
    setSavingPara(true);
    setParaProgress({ done: 0, total: pages.length });
    try {
      await downloadMadinahPages(
        pages,
        (done, total) => setParaProgress({ done, total }),
        cancelRef.current
      );
      const savedNow = isMadinahPageDownloaded(slotsRef.current[activeSlotRef.current]);
      setPageSavedFlag(savedNow);
      if (savedNow) {
        for (const p of pages) failedPagesRef.current.delete(p);
        setImgError(false);
        setReloadTick((v) => v + 1);
      }
    } finally {
      setSavingPara(false);
    }
  }, [onOpenDownloads, savingPara, currentJuzInfo]);

  const handleImgLoadStart = useCallback((pageNum: number) => {
    if (pageNum === slotsRef.current[activeSlotRef.current] && !loadedPagesRef.current.has(pageNum)) {
      setImgLoading(true);
    }
  }, []);

  const handleImgLoadSuccess = useCallback((pageNum: number) => {
    loadedPagesRef.current.add(pageNum);
    failedPagesRef.current.delete(pageNum);
    if (pageNum === slotsRef.current[activeSlotRef.current]) {
      setImgLoading(false);
      setImgError(false);
    }
  }, []);

  const handleImgLoadEnd = useCallback((pageNum: number) => {
    if (pageNum === slotsRef.current[activeSlotRef.current]) {
      setImgLoading(false);
    }
  }, []);

  const handleImgLoadError = useCallback((pageNum: number) => {
    failedPagesRef.current.add(pageNum);
    if (pageNum === slotsRef.current[activeSlotRef.current]) {
      setImgLoading(false);
      setImgError(true);
    }
  }, []);

  const paperBg = edition === 'madinah' ? '#FAF4E4' : palette.paperBg;
  const inkColor = edition === 'madinah' ? '#13241D' : palette.arabicColor;
  const isPaperDark =
    edition === 'hafezi' &&
    (settings.readingTheme === 'amoled' ||
      (settings.readingTheme !== 'sepia' && isDark));

  // Active page stays on top and peels away in BOTH directions; otherSlot stays revealed underneath
  const topSlot: 0 | 1 = activeSlot;
  let clipLeft = 0;
  let clipWidth = stageSize.width;
  let innerShiftX = 0;
  if (curlMode === 'forward') {
    clipLeft = 0;
    clipWidth = Math.max(0, Math.min(stageSize.width, stageSize.width * (1 - curlProgress)));
    innerShiftX = 0;
  } else if (curlMode === 'backward') {
    clipLeft = Math.max(0, Math.min(stageSize.width, stageSize.width * curlProgress));
    clipWidth = Math.max(0, stageSize.width - clipLeft);
    innerShiftX = -clipLeft;
  }

  const renderSlot = (slotIndex: 0 | 1) => {
    const isTop = slotIndex === topSlot;
    const isCurlingTop = curlMode !== 'idle' && isTop;
    const targetPage = slots[slotIndex];
    const isInteractive = slotIndex === activeSlot && curlMode === 'idle';

    return (
      <View
        key={`slot-${slotIndex}`}
        pointerEvents={isInteractive ? 'auto' : 'none'}
        style={[
          styles.slotClipWrap,
          {
            zIndex: isTop ? 2 : 1,
            left: isCurlingTop ? clipLeft : 0,
            width: isCurlingTop ? clipWidth : stageSize.width,
            height: stageSize.height,
            opacity: curlMode === 'idle' && !isTop ? 0 : 1,
          },
        ]}>
        <View
          style={{
            width: stageSize.width,
            height: stageSize.height,
            transform: [{ translateX: isCurlingTop ? innerShiftX : 0 }],
          }}>
          <MushafPageSheet
            targetPage={targetPage}
            edition={edition}
            fontSize={fontSize}
            paperBg={paperBg}
            inkColor={inkColor}
            goldColor={colors.gold}
            goldBorder={colors.goldBorder}
            goldSoft={colors.goldSoft}
            primaryColor={colors.primary}
            textSecondary={colors.textSecondary}
            textMuted={colors.textMuted}
            isInteractive={isInteractive}
            sheetWidth={stageSize.width}
            sheetHeight={stageSize.height}
            imgLoading={imgLoading}
            imgError={imgError}
            isPageLoaded={loadedPagesRef.current.has(targetPage)}
            reloadTick={reloadTick}
            onLoadStart={handleImgLoadStart}
            onLoadSuccess={handleImgLoadSuccess}
            onLoadEnd={handleImgLoadEnd}
            onLoadError={handleImgLoadError}
            onSavePara={handleSaveCurrentPara}
          />
        </View>
      </View>
    );
  };

  const renderMushafPageSurface = () => (
    <View
      ref={stageRef}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        const h = Math.round(e.nativeEvent.layout.height);
        if (
          w > 100 &&
          h > 100 &&
          (Math.abs(w - stageSize.width) > 1 || Math.abs(h - stageSize.height) > 1)
        ) {
          const next = { width: w, height: h };
          stageSizeRef.current = next;
          setStageSize(next);
        }
      }}
      style={[
        styles.turnStage,
        Platform.OS === 'web'
          ? ({ userSelect: 'none', cursor: 'grab', touchAction: 'pan-y' } as object)
          : null,
      ]}
      {...panResponder.panHandlers}>
      {/* Permanent 2-slot ping-pong layers — never unmounted, zero flicker */}
      {renderSlot(0)}
      {renderSlot(1)}

      {/* Tapered cylindrical paper corner-curl overlay above both slots */}
      {curlMode !== 'idle' ? (
        <View style={styles.curlOverlayWrap} pointerEvents="none">
          <PageCurlOverlay
            width={stageSize.width}
            height={stageSize.height}
            progress={curlProgress}
            isDark={isPaperDark}
            direction={curlMode === 'backward' ? 'ltr' : 'rtl'}
          />
        </View>
      ) : null}
    </View>
  );

  const renderControlBar = (fullscreen: boolean) => (
    <View
      style={[
        styles.controlBar,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}>
      <Pressable
        onPress={() => setJumpOpen(true)}
        style={[styles.jumpPill, { backgroundColor: colors.surfaceElevated }]}>
        <Ionicons name="book-outline" size={14} color={colors.gold} />
        <Text style={[styles.jumpText, { color: colors.text }]} numberOfLines={1}>
          Para {currentJuz} • P.{page}
        </Text>
        <Ionicons name="chevron-down" size={13} color={colors.textMuted} />
      </Pressable>

      <View style={styles.rightControls}>
        {edition === 'hafezi' ? (
          <>
            <View style={styles.mushafThemeDots}>
              {READING_DOTS.map((d) => {
                const active = (settings.readingTheme ?? 'default') === d.key;
                return (
                  <Pressable
                    key={d.key}
                    onPress={() => setReadingTheme(d.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${d.label} reading mode`}
                    style={[
                      styles.mushafThemeDot,
                      {
                        backgroundColor: d.color,
                        borderColor: active ? d.border : 'rgba(150,150,150,0.45)',
                        borderWidth: active ? 2 : 1,
                      },
                    ]}
                  />
                );
              })}
            </View>
            <Pressable
              onPress={() => setFontSize((s) => Math.max(18, s - 2))}
              style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.zoomText, { color: colors.text }]}>A-</Text>
            </Pressable>
            <Pressable
              onPress={() => setFontSize((s) => Math.min(34, s + 2))}
              style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.zoomText, { color: colors.text }]}>A+</Text>
            </Pressable>
          </>
        ) : (
          <>
            {pageSavedFlag ? (
              <View style={[styles.zoomBtn, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
              </View>
            ) : (
              <Pressable
                onPress={handleSaveCurrentPara}
                style={[styles.saveParaBtn, { backgroundColor: colors.goldSoft }]}>
                <Ionicons
                  name={savingPara ? 'stop' : 'cloud-download-outline'}
                  size={13}
                  color={colors.gold}
                />
                <Text style={[styles.saveParaText, { color: colors.text }]}>
                  {savingPara ? `${paraProgress.done}/${paraProgress.total}` : `P${currentJuz}`}
                </Text>
              </Pressable>
            )}
            {!fullscreen ? (
              <Pressable
                onPress={onOpenDownloads}
                style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="folder-outline" size={15} color={colors.gold} />
              </Pressable>
            ) : null}
          </>
        )}

        <Pressable
          onPress={() => {
            if (fullscreen) {
              onExitFullscreen?.();
            } else {
              router.push({ pathname: '/mushaf-read', params: { edition } });
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={
            fullscreen ? 'Exit fullscreen Read mode' : 'Enter fullscreen Read mode'
          }
          style={[
            styles.readBtn,
            { backgroundColor: fullscreen ? colors.surfaceElevated : colors.primary },
            fullscreen && { borderWidth: 1, borderColor: colors.goldBorder },
          ]}>
          <Ionicons
            name={fullscreen ? 'contract-outline' : 'expand-outline'}
            size={13}
            color={fullscreen ? colors.gold : colors.goldBright}
          />
          <Text style={[styles.readBtnText, fullscreen && { color: colors.text }]}>
            {fullscreen ? 'Exit' : 'Read'}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const renderJumpContent = () => (
    <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
      <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
        <Text style={[styles.modalTitle, { color: colors.text }]}>
          Go to Para, Surah or Page
        </Text>
        <Pressable
          onPress={() => setJumpOpen(false)}
          style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="close" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={[styles.jumpSegWrap, { backgroundColor: colors.surface }]}>
        {(
          [
            { key: 'para', label: 'Para (30)' },
            { key: 'surah', label: 'Surah (114)' },
            { key: 'page', label: 'Page (604)' },
          ] as { key: JumpTab; label: string }[]
        ).map((t) => {
          const active = jumpTab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setJumpTab(t.key)}
              style={[
                styles.jumpSegBtn,
                active && { backgroundColor: colors.primary },
              ]}>
              <Text
                style={{
                  fontFamily: Fonts.semiBold,
                  fontSize: 12,
                  color: active ? '#FAF6EE' : colors.textSecondary,
                }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {jumpTab === 'para' ? (
        <FlatList
          data={JUZ_LIST}
          keyExtractor={(item) => String(item.juz)}
          contentContainerStyle={styles.modalList}
          renderItem={({ item }) => {
            const isCurrent = item.juz === currentJuz;
            return (
              <Pressable
                onPress={() => {
                  goToPage(item.startPage);
                  setJumpOpen(false);
                }}
                style={[
                  styles.jumpRow,
                  {
                    backgroundColor: isCurrent ? colors.primarySoft : colors.surface,
                    borderColor: isCurrent ? colors.primary : colors.border,
                  },
                ]}>
                <View style={[styles.numBadge, { backgroundColor: colors.goldSoft }]}>
                  <Text style={[styles.numBadgeText, { color: colors.gold }]}>
                    {item.juz}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.jumpRowTitle, { color: colors.text }]}>
                    Para {item.juz} • {item.nameEn}
                  </Text>
                  <Text style={[styles.jumpRowSub, { color: colors.textMuted }]}>
                    Pages {item.startPage}–{item.endPage}
                  </Text>
                </View>
                <Text style={[styles.jumpRowAr, { color: colors.primary }]}>
                  {item.nameAr}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : jumpTab === 'surah' ? (
        <View style={{ flex: 1 }}>
          <View
            style={[
              styles.modalSearch,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              value={surahQuery}
              onChangeText={setSurahQuery}
              placeholder="Search Surah..."
              placeholderTextColor={colors.textMuted}
              style={[styles.modalSearchInput, { color: colors.text }]}
            />
          </View>
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={styles.modalList}
            renderItem={({ item }) => {
              const targetPage = getPageForSurah(item.number);
              return (
                <Pressable
                  onPress={() => {
                    goToPage(targetPage);
                    setJumpOpen(false);
                  }}
                  style={[
                    styles.jumpRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <View style={[styles.numBadge, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.numBadgeText, { color: colors.primary }]}>
                      {item.number}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.jumpRowTitle, { color: colors.text }]}>
                      {item.englishName}
                    </Text>
                    <Text style={[styles.jumpRowSub, { color: colors.textMuted }]}>
                      Starts at Page {targetPage}
                    </Text>
                  </View>
                  <Text style={[styles.jumpRowAr, { color: colors.primary }]}>
                    {item.name.replace('سُورَةُ ', '')}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      ) : (
        <View style={styles.pageInputPane}>
          <Text style={[styles.pageInputLabel, { color: colors.textSecondary }]}>
            Enter a Mushaf page number (1 to 604)
          </Text>
          <TextInput
            value={jumpPageInput}
            onChangeText={setJumpPageInput}
            keyboardType="number-pad"
            maxLength={3}
            style={[
              styles.pageTextInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldBorder,
                color: colors.text,
              },
            ]}
          />
          <Pressable
            onPress={() => {
              const num = Number.parseInt(jumpPageInput, 10);
              if (Number.isFinite(num)) {
                goToPage(num);
                setJumpOpen(false);
              }
            }}
            style={[styles.goPageBtn, { backgroundColor: colors.primary }]}>
            <Text style={styles.goPageBtnText}>Open Page</Text>
          </Pressable>
        </View>
      )}
    </ScreenContainer>
  );

  return (
    <View style={styles.root}>
      {renderControlBar(isFullscreen)}
      {renderMushafPageSurface()}
      <Modal
        visible={jumpOpen}
        animationType="slide"
        onRequestClose={() => setJumpOpen(false)}>
        {renderJumpContent()}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: 8,
  },
  controlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 7,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  jumpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
    flexShrink: 1,
  },
  jumpText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mushafThemeDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 2,
  },
  mushafThemeDot: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
  },
  zoomBtn: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  saveParaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: Radii.sm,
  },
  saveParaText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
  },
  readBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  readBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: '#FAF6EE',
  },
  turnStage: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    borderRadius: Radii.xl,
  },
  slotClipWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  curlOverlayWrap: {
    ...StyleSheet.absoluteFill,
    zIndex: 4,
    overflow: 'hidden',
    borderRadius: Radii.xl,
  },
  pageOuterFrame: {
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    padding: 5,
    position: 'relative',
  },
  cornerTick: {
    position: 'absolute',
    width: 14,
    height: 14,
    zIndex: 2,
  },
  cornerTL: {
    top: 2,
    left: 2,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: Radii.lg,
  },
  cornerTR: {
    top: 2,
    right: 2,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: Radii.lg,
  },
  cornerBL: {
    bottom: 2,
    left: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: Radii.lg,
  },
  cornerBR: {
    bottom: 2,
    right: 2,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: Radii.lg,
  },
  pageInnerFrame: {
    flex: 1,
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
    overflow: 'hidden',
  },
  pageMetaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pageMetaText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  hafeziScrollView: {
    flex: 1,
  },
  hafeziScroll: {
    paddingBottom: 14,
    gap: 8,
  },
  surahBlock: {
    gap: 6,
  },
  surahHeaderBanner: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  surahHeaderAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 21,
  },
  surahHeaderEn: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  bismillah: {
    fontFamily: Fonts.arabicBold,
    fontSize: 21,
    textAlign: 'center',
    marginVertical: 2,
  },
  hafeziParagraph: {
    fontFamily: Fonts.arabic,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  ayahRosette: {
    fontFamily: Fonts.arabicBold,
    fontSize: 17,
  },
  pageMetaFooter: {
    alignItems: 'center',
    paddingTop: 5,
    gap: 1,
  },
  pageNumText: {
    fontFamily: Fonts.arabicBold,
    fontSize: 13,
  },
  swipeHint: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    opacity: 0.72,
  },
  madinahMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(6, 78, 59, 0.14)',
  },
  madinahMetaText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#064E3B',
  },
  madinahImageWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
  },
  madinahImage: {
    width: '100%',
    height: '100%',
  },
  madinahLoader: {
    position: 'absolute',
    alignItems: 'center',
    gap: 8,
    zIndex: 2,
  },
  madinahLoaderText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: '#064E3B',
  },
  madinahErrorBox: {
    alignItems: 'center',
    padding: 20,
    gap: 8,
  },
  madinahErrorTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#064E3B',
  },
  madinahErrorSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: '#315447',
    textAlign: 'center',
    lineHeight: 18,
  },
  madinahRetryBtn: {
    marginTop: 6,
    backgroundColor: '#064E3B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  madinahRetryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  madinahSwipeHint: {
    textAlign: 'center',
    fontFamily: Fonts.regular,
    fontSize: 10,
    color: '#5A7369',
    paddingTop: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpSegWrap: {
    flexDirection: 'row',
    margin: Spacing.lg,
    marginBottom: 8,
    padding: 4,
    borderRadius: Radii.md,
    gap: 4,
  },
  jumpSegBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  modalList: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 28,
    gap: 8,
  },
  jumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 12,
  },
  numBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  jumpRowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  jumpRowSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 1,
  },
  jumpRowAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 20,
  },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.lg,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  modalSearchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    padding: 0,
  },
  pageInputPane: {
    padding: Spacing.xl,
    gap: 14,
    alignItems: 'center',
  },
  pageInputLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
  },
  pageTextInput: {
    width: 140,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 26,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  goPageBtn: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radii.pill,
  },
  goPageBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: '#FAF6EE',
  },
});
