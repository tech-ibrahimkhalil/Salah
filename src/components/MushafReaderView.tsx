import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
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
}

type JumpTab = 'para' | 'surah' | 'page';

const STORAGE_KEY_HAFEZI = '@noor_salah_mushaf_page_hafezi';
const STORAGE_KEY_MADINAH = '@noor_salah_mushaf_page_madinah';
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => ARABIC_DIGITS[Number(ch)] ?? ch)
    .join('');
}

export function MushafReaderView({
  edition,
  onOpenDownloads,
  isFullscreen = false,
  onExitFullscreen,
}: MushafReaderViewProps) {
  const { colors, isDark } = useAppTheme();
  const { settings, setReadingTheme } = useSettings();
  const palette = getReadingPalette(settings.readingTheme ?? 'default', colors, isDark);
  const { width: windowWidth } = useWindowDimensions();
  const storageKey = edition === 'hafezi' ? STORAGE_KEY_HAFEZI : STORAGE_KEY_MADINAH;

  const [page, setPage] = useState(1);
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
  const cancelRef = useRef({ cancelled: false });

  // Two-layer physical page-turn state & animations
  const [stageWidth, setStageWidth] = useState(Math.max(320, windowWidth - 32));
  const [turnDir, setTurnDir] = useState<1 | -1 | null>(null);
  const turnDirRef = useRef<1 | -1 | null>(null);
  turnDirRef.current = turnDir;

  const dragX = useRef(new Animated.Value(0)).current;
  const isTurningRef = useRef(false);
  const pendingSwapRef = useRef(false);
  const pageRef = useRef(page);
  pageRef.current = page;
  const widthRef = useRef(stageWidth);
  widthRef.current = Math.max(320, stageWidth);
  const stageRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const loadedPagesRef = useRef<Set<number>>(new Set());

  // Load saved last page for this edition (also refreshes when returning from fullscreen Read screen)
  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem(storageKey)
        .then((val) => {
          if (!active || !val) return;
          const parsed = Number.parseInt(val, 10);
          if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
            setPage(parsed);
          } else {
            setPage(1);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [storageKey])
  );

  // Persist current page & pre-warm adjacent Madinah page images silently
  useEffect(() => {
    AsyncStorage.setItem(storageKey, String(page)).catch(() => {});
    setJumpPageInput(String(page));
    if (edition === 'madinah') {
      setPageSavedFlag(isMadinahPageDownloaded(page));
      setImgError(false);

      const neighbors = [page + 1, page + 2, page - 1].filter(
        (p) => p >= 1 && p <= 604 && !loadedPagesRef.current.has(p)
      );
      neighbors.forEach((p) => {
        const uri = getMadinahPageUri(p);
        if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.Image === 'function') {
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
  }, [page, storageKey, edition]);

  // Synchronously reset animated offset BEFORE paint after React swaps to the new page (zero flicker!)
  useLayoutEffect(() => {
    if (!pendingSwapRef.current) return;
    pendingSwapRef.current = false;
    dragX.setValue(0);
    turnDirRef.current = null;
    setTurnDir(null);
    isTurningRef.current = false;
  }, [page, dragX]);

  useEffect(() => {
    return () => {
      cancelRef.current.cancelled = true;
    };
  }, []);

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

  const goToPage = useCallback(
    (next: number) => {
      const clamped = Math.max(1, Math.min(604, Math.round(next)));
      pendingSwapRef.current = false;
      isTurningRef.current = false;
      dragX.setValue(0);
      turnDirRef.current = null;
      setTurnDir(null);
      setPage(clamped);
    },
    [dragX]
  );

  const setActiveTurnDirection = useCallback((dir: 1 | -1 | null) => {
    if (turnDirRef.current !== dir) {
      turnDirRef.current = dir;
      setTurnDir(dir);
    }
  }, []);

  const snapBack = useCallback(() => {
    Animated.spring(dragX, {
      toValue: 0,
      useNativeDriver: Platform.OS !== 'web',
      tension: 120,
      friction: 18,
    }).start(({ finished }) => {
      if (finished && !pendingSwapRef.current) {
        setActiveTurnDirection(null);
      }
    });
  }, [dragX, setActiveTurnDirection]);

  // Complete physical two-layer page flip (1 = next page, -1 = previous page)
  const commitPageTurn = useCallback(
    (direction: 1 | -1) => {
      if (isTurningRef.current) return;
      const target = pageRef.current + direction;
      if (target < 1 || target > 604) {
        snapBack();
        return;
      }

      isTurningRef.current = true;
      setActiveTurnDirection(direction);
      const w = widthRef.current;

      Animated.timing(dragX, {
        toValue: direction === 1 ? -w : w,
        duration: 340,
        easing: Easing.bezier(0.25, 0.9, 0.3, 1),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (!finished) {
          isTurningRef.current = false;
          return;
        }
        if (Platform.OS !== 'web') {
          Haptics.selectionAsync().catch(() => {});
        }
        // Defer dragX reset to useLayoutEffect([page]) so swap happens before paint with zero snap-back
        pendingSwapRef.current = true;
        setPage(target);
      });
    },
    [dragX, setActiveTurnDirection, snapBack]
  );

  // Web keyboard arrow support
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (jumpOpen) return;
      if (e.key === 'Escape' && isFullscreen) {
        onExitFullscreen?.();
      } else if (e.key === 'ArrowRight') {
        commitPageTurn(1);
      } else if (e.key === 'ArrowLeft') {
        commitPageTurn(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitPageTurn, jumpOpen, isFullscreen, onExitFullscreen]);

  // Native touch swipe handler (strictly horizontal-dominant so vertical ScrollView scrolling is never blocked)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          !isTurningRef.current &&
          Math.abs(g.dx) > 18 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
        onMoveShouldSetPanResponder: (_, g) =>
          !isTurningRef.current &&
          Math.abs(g.dx) > 18 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          if (isTurningRef.current) return;
          const cur = pageRef.current;
          const dir: 1 | -1 = g.dx < 0 ? 1 : -1;
          const atEdge = (cur <= 1 && dir === -1) || (cur >= 604 && dir === 1);
          setActiveTurnDirection(atEdge ? null : dir);
          dragX.setValue(atEdge ? g.dx * 0.22 : g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (isTurningRef.current) return;
          if (g.dx < -55 || g.vx < -0.35) {
            commitPageTurn(1);
          } else if (g.dx > 55 || g.vx > 0.35) {
            commitPageTurn(-1);
          } else {
            snapBack();
          }
        },
        onPanResponderTerminate: () => {
          if (!isTurningRef.current) snapBack();
        },
      }),
    [commitPageTurn, dragX, setActiveTurnDirection, snapBack]
  );

  // Interactive Web mouse-drag handler so preview users can physically drag pages left/right
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let dragging = false;
    let active = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;

    const onDown = (e: MouseEvent) => {
      if (isTurningRef.current || jumpOpen || e.button !== 0) return;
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
      if (!dragging || isTurningRef.current) return;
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
      const cur = pageRef.current;
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      const atEdge = (cur <= 1 && dir === -1) || (cur >= 604 && dir === 1);
      setActiveTurnDirection(atEdge ? null : dir);
      dragX.setValue(atEdge ? dx * 0.22 : dx);
      lastX = e.clientX;
      lastTime = Date.now();
    };

    const onUp = (e: MouseEvent) => {
      if (!dragging) return;
      dragging = false;
      if (!active || isTurningRef.current) return;
      active = false;
      const dx = e.clientX - startX;
      const dt = Math.max(16, Date.now() - lastTime);
      const vx = (e.clientX - lastX) / dt;
      if (dx < -55 || vx < -0.35) {
        commitPageTurn(1);
      } else if (dx > 55 || vx > 0.35) {
        commitPageTurn(-1);
      } else {
        snapBack();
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
  }, [commitPageTurn, dragX, jumpOpen, setActiveTurnDirection, snapBack]);

  // Smooth physical book leaf interpolations (rock-steady frame, zero pulse)
  const wAnim = Math.max(320, stageWidth);

  // Forward turn (turnDir === 1): current page peels off right -> left (0 -> -w)
  const fwdRotateY = dragX.interpolate({
    inputRange: [-wAnim, 0],
    outputRange: ['-14deg', '0deg'],
    extrapolate: 'clamp',
  });
  const fwdSheenOpacity = dragX.interpolate({
    inputRange: [-wAnim, -wAnim * 0.5, 0],
    outputRange: [0.1, 0.55, 0],
    extrapolate: 'clamp',
  });
  const fwdEdgeShadowOpacity = dragX.interpolate({
    inputRange: [-wAnim, -wAnim * 0.12, 0],
    outputRange: [0.22, 0.58, 0],
    extrapolate: 'clamp',
  });
  const fwdUnderShadowOpacity = dragX.interpolate({
    inputRange: [-wAnim, 0],
    outputRange: [0, 0.34],
    extrapolate: 'clamp',
  });

  // Backward turn (turnDir === -1): previous page glides IN left -> right (-w -> 0)
  const bwdTranslateX = useMemo(() => Animated.add(dragX, -wAnim), [dragX, wAnim]);
  const bwdRotateY = dragX.interpolate({
    inputRange: [0, wAnim],
    outputRange: ['-14deg', '0deg'],
    extrapolate: 'clamp',
  });
  const bwdSheenOpacity = dragX.interpolate({
    inputRange: [0, wAnim * 0.5, wAnim],
    outputRange: [0.1, 0.55, 0],
    extrapolate: 'clamp',
  });
  const bwdEdgeShadowOpacity = dragX.interpolate({
    inputRange: [0, wAnim * 0.85, wAnim],
    outputRange: [0.58, 0.42, 0],
    extrapolate: 'clamp',
  });
  const bwdUnderShadowOpacity = dragX.interpolate({
    inputRange: [0, wAnim],
    outputRange: [0, 0.34],
    extrapolate: 'clamp',
  });

  const handleSaveCurrentPara = async () => {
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
      setPageSavedFlag(isMadinahPageDownloaded(page));
    } finally {
      setSavingPara(false);
    }
  };

  const paperBg = edition === 'madinah' ? '#FAF4E4' : palette.paperBg;
  const inkColor = edition === 'madinah' ? '#13241D' : palette.arabicColor;

  // Renders the complete ornate 4-sided gold double-bordered Mushaf page for ANY page number
  const renderSinglePageSheet = (targetPage: number, isUnderLayer: boolean) => {
    const pJuz = getJuzForPage(targetPage);
    const pJuzInfo = JUZ_LIST.find((j) => j.juz === pJuz) ?? JUZ_LIST[0];
    const pData = edition === 'hafezi' ? getMushafPageAyahs(targetPage) : null;
    const isTargetSaved =
      edition === 'madinah' ? isMadinahPageDownloaded(targetPage) : true;

    return (
      <View
        style={[
          styles.pageOuterFrame,
          { backgroundColor: paperBg, borderColor: colors.gold },
        ]}>
        {/* Ornate 4 corner accents inside outer border */}
        <View style={[styles.cornerTick, styles.cornerTL, { borderColor: colors.gold }]} />
        <View style={[styles.cornerTick, styles.cornerTR, { borderColor: colors.gold }]} />
        <View style={[styles.cornerTick, styles.cornerBL, { borderColor: colors.gold }]} />
        <View style={[styles.cornerTick, styles.cornerBR, { borderColor: colors.gold }]} />

        <View style={[styles.pageInnerFrame, { borderColor: colors.goldBorder }]}>
          {edition === 'hafezi' ? (
            <>
              <View style={styles.pageMetaHeader}>
                <Text style={[styles.pageMetaText, { color: colors.gold }]}>
                  الجزء {toArabicDigits(pJuz)} • {pJuzInfo.nameEn}
                </Text>
                <Text style={[styles.pageMetaText, { color: colors.textMuted }]}>
                  Indo-Pak 15L
                </Text>
              </View>

              <ScrollView
                style={styles.hafeziScrollView}
                scrollEnabled={!isUnderLayer}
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
                          {
                            backgroundColor: colors.goldSoft,
                            borderColor: colors.goldBorder,
                          },
                        ]}>
                        <Text style={[styles.surahHeaderAr, { color: colors.gold }]}>
                          {group.surahName}
                        </Text>
                        <Text style={[styles.surahHeaderEn, { color: colors.textSecondary }]}>
                          {group.surahNumber}. {group.surahEnglishName} • {group.revelationType}
                        </Text>
                      </View>
                    ) : null}

                    {group.isSurahStart && group.surahNumber !== 1 && group.surahNumber !== 9 ? (
                      <Text style={[styles.bismillah, { color: colors.primary }]}>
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
                          <Text style={[styles.ayahRosette, { color: colors.gold }]}>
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
                <Text style={[styles.pageNumText, { color: colors.gold }]}>
                  صفحة {toArabicDigits(targetPage)} • {targetPage} / 604
                </Text>
                <Text style={[styles.swipeHint, { color: colors.textMuted }]}>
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
                {!isUnderLayer &&
                imgLoading &&
                !imgError &&
                !loadedPagesRef.current.has(targetPage) ? (
                  <View style={styles.madinahLoader}>
                    <ActivityIndicator size="large" color="#064E3B" />
                    <Text style={styles.madinahLoaderText}>Loading page {targetPage}...</Text>
                  </View>
                ) : null}

                {!isUnderLayer && imgError ? (
                  <View style={styles.madinahErrorBox}>
                    <Ionicons name="cloud-offline-outline" size={38} color="#064E3B" />
                    <Text style={styles.madinahErrorTitle}>
                      Page {targetPage} not downloaded
                    </Text>
                    <Text style={styles.madinahErrorSub}>
                      Connect to internet or save Para {pJuz} for offline reading. You can
                      also read Hafezi 15L anytime offline!
                    </Text>
                    <Pressable onPress={handleSaveCurrentPara} style={styles.madinahRetryBtn}>
                      <Text style={styles.madinahRetryText}>
                        Save Para {pJuz} Offline
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Image
                    key={`madinah-${targetPage}`}
                    source={{ uri: getMadinahPageUri(targetPage) }}
                    style={styles.madinahImage}
                    resizeMode="contain"
                    onLoadStart={
                      isUnderLayer
                        ? undefined
                        : () => {
                            if (!loadedPagesRef.current.has(targetPage)) {
                              setImgLoading(true);
                            }
                          }
                    }
                    onLoad={() => {
                      loadedPagesRef.current.add(targetPage);
                      if (!isUnderLayer) setImgLoading(false);
                    }}
                    onLoadEnd={
                      isUnderLayer
                        ? undefined
                        : () => {
                            setImgLoading(false);
                          }
                    }
                    onError={
                      isUnderLayer
                        ? undefined
                        : () => {
                            setImgLoading(false);
                            setImgError(true);
                          }
                    }
                  />
                )}
              </View>

              <Text style={styles.madinahSwipeHint}>Drag or swipe to flip page</Text>
            </>
          )}
        </View>
      </View>
    );
  };

  const adjacentPageNum =
    turnDir !== null ? Math.max(1, Math.min(604, page + turnDir)) : null;
  const isTurningForward = turnDir === 1 && adjacentPageNum !== null && adjacentPageNum !== page;
  const isTurningBackward = turnDir === -1 && adjacentPageNum !== null && adjacentPageNum !== page;

  const renderMushafPageSurface = () => (
    <View
      ref={stageRef}
      onLayout={(e) => {
        const measured = Math.round(e.nativeEvent.layout.width);
        if (measured > 100 && measured !== stageWidth) {
          setStageWidth(measured);
          widthRef.current = measured;
        }
      }}
      style={[
        styles.turnStage,
        Platform.OS === 'web'
          ? ({ userSelect: 'none', cursor: 'grab', touchAction: 'pan-y' } as object)
          : null,
      ]}
      {...panResponder.panHandlers}>
      {isTurningForward ? (
        <>
          {/* Rock-steady under-layer: next page revealed underneath */}
          <View pointerEvents="none" style={styles.underSheetWrap}>
            {renderSinglePageSheet(adjacentPageNum!, true)}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.underDimOverlay,
                { opacity: fwdUnderShadowOpacity },
              ]}
            />
          </View>

          {/* Moving top physical leaf: current page peels smoothly right -> left */}
          <Animated.View
            style={[
              styles.topSheetWrap,
              {
                transform: [
                  { perspective: 1600 },
                  { translateX: dragX },
                  { rotateY: fwdRotateY },
                ],
              },
            ]}>
            {renderSinglePageSheet(page, false)}

            <Animated.View
              pointerEvents="none"
              style={[styles.sheetOverlay, { opacity: fwdSheenOpacity }]}>
              <LinearGradient
                colors={[
                  'rgba(0,0,0,0.06)',
                  'rgba(255,248,220,0.22)',
                  'rgba(0,0,0,0)',
                  'rgba(0,0,0,0.18)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                locations={[0, 0.25, 0.72, 1]}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Animated.View
              pointerEvents="none"
              style={[styles.edgeShadowRight, { opacity: fwdEdgeShadowOpacity }]}>
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.52)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>
        </>
      ) : isTurningBackward ? (
        <>
          {/* Rock-steady base layer: current page softly shaded as previous page lands over it */}
          <View pointerEvents="none" style={styles.underSheetWrap}>
            {renderSinglePageSheet(page, false)}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.underDimOverlay,
                { opacity: bwdUnderShadowOpacity },
              ]}
            />
          </View>

          {/* Incoming physical leaf: previous page glides smoothly IN left -> right */}
          <Animated.View
            style={[
              styles.topSheetWrap,
              {
                transform: [
                  { perspective: 1600 },
                  { translateX: bwdTranslateX },
                  { rotateY: bwdRotateY },
                ],
              },
            ]}>
            {renderSinglePageSheet(adjacentPageNum!, true)}

            <Animated.View
              pointerEvents="none"
              style={[styles.sheetOverlay, { opacity: bwdSheenOpacity }]}>
              <LinearGradient
                colors={[
                  'rgba(0,0,0,0.06)',
                  'rgba(255,248,220,0.22)',
                  'rgba(0,0,0,0)',
                  'rgba(0,0,0,0.18)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                locations={[0, 0.25, 0.72, 1]}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Animated.View
              pointerEvents="none"
              style={[styles.edgeShadowRight, { opacity: bwdEdgeShadowOpacity }]}>
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.52)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>
        </>
      ) : (
        /* Resting rock-steady single sheet (zero perspective or extra layer overhead) */
        <View style={styles.topSheetWrap}>
          {renderSinglePageSheet(page, false)}
        </View>
      )}
    </View>
  );

  const renderControlBar = (isFullscreen: boolean) => (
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
            {!isFullscreen ? (
              <Pressable
                onPress={onOpenDownloads}
                style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="folder-outline" size={15} color={colors.gold} />
              </Pressable>
            ) : null}
          </>
        )}

        {/* Toggle Fullscreen Read / Exit Mode */}
        <Pressable
          onPress={() => {
            if (isFullscreen) {
              onExitFullscreen?.();
            } else {
              router.push({ pathname: '/mushaf-read', params: { edition } });
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={
            isFullscreen ? 'Exit fullscreen Read mode' : 'Enter fullscreen Read mode'
          }
          style={[
            styles.readBtn,
            { backgroundColor: isFullscreen ? colors.surfaceElevated : colors.primary },
            isFullscreen && { borderWidth: 1, borderColor: colors.goldBorder },
          ]}>
          <Ionicons
            name={isFullscreen ? 'contract-outline' : 'expand-outline'}
            size={13}
            color={isFullscreen ? colors.gold : colors.goldBright}
          />
          <Text style={[styles.readBtnText, isFullscreen && { color: colors.text }]}>
            {isFullscreen ? 'Exit' : 'Read'}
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
      {/* Compact Top Control Bar */}
      {renderControlBar(isFullscreen)}

      {/* Main Two-Layer Physical Swipeable Mushaf Page */}
      {renderMushafPageSurface()}

      {/* Para / Surah / Page Jumper Modal */}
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
  },
  underSheetWrap: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.xl,
    overflow: 'hidden',
  },
  underDimOverlay: {
    backgroundColor: '#000000',
    borderRadius: Radii.xl,
  },
  topSheetWrap: {
    flex: 1,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  sheetOverlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.xl,
  },
  edgeShadowRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 28,
  },
  edgeShadowLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 28,
  },
  pageOuterFrame: {
    flex: 1,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    padding: 5,
    marginVertical: 1,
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
  fullscreenRoot: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingBottom: 6,
    gap: 8,
  },
  fullscreenPageWrap: {
    flex: 1,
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
