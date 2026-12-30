import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { EVENING_ADHKAR, MORNING_ADHKAR } from '@/src/data/adhkar';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

type AdhkarMode = 'morning' | 'evening';

const ADHKAR_STORAGE_KEY = '@noor_salah_adhkar_v1';

interface StoredAdhkarState {
  dateKey: string;
  morning: Record<string, number>;
  evening: Record<string, number>;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export default function AdhkarScreen() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { isBn } = useAppStrings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  const [mode, setMode] = useState<AdhkarMode>(() =>
    new Date().getHours() < 15 ? 'morning' : 'evening'
  );
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState<{
    morning: Record<string, number>;
    evening: Record<string, number>;
  }>({ morning: {}, evening: {} });
  const [hydrated, setHydrated] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countsRef = useRef<{
    morning: Record<string, number>;
    evening: Record<string, number>;
  }>({ morning: {}, evening: {} });

  const list = mode === 'morning' ? MORNING_ADHKAR : EVENING_ADHKAR;
  const safeIndex = Math.max(0, Math.min(list.length - 1, index));
  const current = list[safeIndex];
  const modeCounts = counts[mode];
  const currentCount = modeCounts[current.id] ?? 0;

  // Hydrate daily progress (auto-resets every new calendar day)
  useEffect(() => {
    const today = getTodayKey();
    AsyncStorage.getItem(ADHKAR_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as StoredAdhkarState;
        if (parsed.dateKey === today) {
          const nextCounts = {
            morning: parsed.morning ?? {},
            evening: parsed.evening ?? {},
          };
          countsRef.current = nextCounts;
          setCounts(nextCounts);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: StoredAdhkarState = {
      dateKey: getTodayKey(),
      morning: counts.morning,
      evening: counts.evening,
    };
    AsyncStorage.setItem(ADHKAR_STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [counts, hydrated]);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const completedCount = useMemo(
    () => list.filter((item) => (modeCounts[item.id] ?? 0) >= item.targetCount).length,
    [list, modeCounts]
  );
  const allDone = completedCount === list.length;

  const handleSwitchMode = (nextMode: AdhkarMode) => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setMode(nextMode);
    setIndex(0);
    stopSpeaking().catch(() => {});
  };

  const navigateTo = (nextIdx: number) => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setIndex(Math.max(0, Math.min(list.length - 1, nextIdx)));
    stopSpeaking().catch(() => {});
  };

  const handleCountTap = useCallback(() => {
    const item = list[safeIndex];
    if (!item) return;
    const modeMap = countsRef.current[mode];
    const prev = modeMap[item.id] ?? 0;
    if (prev >= item.targetCount) return;

    const next = prev + 1;
    const updatedMode = { ...modeMap, [item.id]: next };
    countsRef.current = { ...countsRef.current, [mode]: updatedMode };
    setCounts((c) => ({ ...c, [mode]: { ...c[mode], [item.id]: next } }));

    if (next >= item.targetCount) {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      // Find next incomplete dhikr cleanly
      advanceTimerRef.current = setTimeout(() => {
        for (let offset = 1; offset < list.length; offset++) {
          const candidateIdx = (safeIndex + offset) % list.length;
          const candidate = list[candidateIdx];
          if ((updatedMode[candidate.id] ?? 0) < candidate.targetCount) {
            setIndex(candidateIdx);
            stopSpeaking().catch(() => {});
            return;
          }
        }
      }, 450);
    }
  }, [list, mode, safeIndex]);

  const handleResetItem = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    countsRef.current = {
      ...countsRef.current,
      [mode]: { ...countsRef.current[mode], [current.id]: 0 },
    };
    setCounts((c) => ({
      ...c,
      [mode]: { ...c[mode], [current.id]: 0 },
    }));
  };

  const handleResetMode = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    countsRef.current = { ...countsRef.current, [mode]: {} };
    setCounts((c) => ({ ...c, [mode]: {} }));
    setIndex(0);
    stopSpeaking().catch(() => {});
  };

  const handleCopy = async () => {
    const text = [
      `${current.titleEn} (${current.titleBn})`,
      current.arabic,
      showEn ? current.transliterationEn : '',
      showBn ? current.transliterationBn : '',
      showEn ? current.translationEn : '',
      showBn ? current.translationBn : '',
      `(${current.reference})`,
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await Clipboard.setStringAsync(text);
      setCopiedId(current.id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(
        () => setCopiedId((prev) => (prev === current.id ? null : prev)),
        1500
      );
    } catch {}
  };

  const handleListen = () => {
    toggleSpeakText({
      id: `adhkar-${current.id}`,
      text: current.arabic,
      language: 'ar-SA',
      rate: 0.82,
      onStartCallback: () => {
        stopAdhan();
        if (isPlaying) togglePlayPause();
      },
    });
  };

  // SVG progress ring geometry
  const ringSize = 112;
  const strokeW = 7;
  const radius = (ringSize - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, currentCount / Math.max(1, current.targetCount));
  const strokeDashoffset = circumference * (1 - ratio);
  const itemDone = currentCount >= current.targetCount;

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
      {/* Sticky Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {isBn ? 'সকাল ও সন্ধ্যার আযকার' : 'Morning & Evening Adhkar'}
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
            {completedCount}/{list.length} {isBn ? 'আজ সম্পন্ন' : 'completed today'}
          </Text>
        </View>

        <LanguageTogglePill compact />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Morning / Evening Switcher */}
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Pressable
            onPress={() => handleSwitchMode('morning')}
            style={[
              styles.modeBtn,
              mode === 'morning' && { backgroundColor: colors.primary },
            ]}>
            <Ionicons
              name="sunny-outline"
              size={15}
              color={mode === 'morning' ? '#F2D67B' : colors.textMuted}
            />
            <Text
              style={[
                styles.modeBtnText,
                { color: mode === 'morning' ? '#FAF6EE' : colors.textSecondary },
              ]}>
              {isBn ? 'সকালের আযকার' : 'Morning'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => handleSwitchMode('evening')}
            style={[
              styles.modeBtn,
              mode === 'evening' && { backgroundColor: colors.primary },
            ]}>
            <Ionicons
              name="moon-outline"
              size={15}
              color={mode === 'evening' ? '#F2D67B' : colors.textMuted}
            />
            <Text
              style={[
                styles.modeBtnText,
                { color: mode === 'evening' ? '#FAF6EE' : colors.textSecondary },
              ]}>
              {isBn ? 'সন্ধ্যার আযকার' : 'Evening'}
            </Text>
          </Pressable>
        </View>

        {/* Overall Progress Strip */}
        <View style={styles.progressWrap}>
          <View style={styles.progressRow}>
            <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
              {isBn ? 'দৈনিক অগ্রগতি' : 'Daily Progress'}
            </Text>
            <Pressable onPress={handleResetMode} hitSlop={6}>
              <Text style={[styles.resetAllLink, { color: colors.textMuted }]}>
                {isBn ? 'রিসেট' : 'Reset all'}
              </Text>
            </Pressable>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${(completedCount / Math.max(1, list.length)) * 100}%`,
                  backgroundColor: allDone ? colors.success : colors.gold,
                },
              ]}
            />
          </View>

          {/* Horizontal Jump Dots */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dotsRow}>
            {list.map((item, idx) => {
              const done = (modeCounts[item.id] ?? 0) >= item.targetCount;
              const active = idx === safeIndex;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => navigateTo(idx)}
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: done
                        ? colors.success
                        : active
                        ? colors.primary
                        : colors.surface,
                      borderColor: active
                        ? colors.gold
                        : done
                        ? colors.success
                        : colors.border,
                    },
                  ]}>
                  {done ? (
                    <Ionicons name="checkmark" size={12} color="#FAF6EE" />
                  ) : (
                    <Text
                      style={[
                        styles.stepDotText,
                        { color: active ? '#FAF6EE' : colors.textMuted },
                      ]}>
                      {idx + 1}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Completion Banner */}
        {allDone ? (
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.doneBanner}>
            <IslamicPattern color="#F2D67B" opacity={0.1} size={42} />
            <Ionicons name="sparkles" size={24} color="#F2D67B" />
            <View style={{ flex: 1 }}>
              <Text style={styles.doneBannerTitle}>
                {isBn ? 'মাশাআল্লাহ! সব আযকার সম্পন্ন' : 'MashaAllah! Session Complete'}
              </Text>
              <Text style={styles.doneBannerSub}>
                {mode === 'morning'
                  ? isBn
                    ? 'আল্লাহ আপনাকে সারাদিন নিরাপদ ও বরকতময় রাখুন।'
                    : 'May Allah protect and bless your entire day.'
                  : isBn
                  ? 'আল্লাহ আপনাকে সারারাত শান্তি ও হেফাজতে রাখুন।'
                  : 'May Allah grant you a peaceful, protected night.'}
              </Text>
            </View>
          </LinearGradient>
        ) : null}

        {/* Active Dhikr Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: itemDone ? colors.success : colors.goldBorder },
          ]}>
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemCounterTag, { color: colors.gold }]}>
                {safeIndex + 1} / {list.length} • {current.targetCount}×
              </Text>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {showBn && !showEn ? current.titleBn : current.titleEn}
              </Text>
              {lang === 'both' ? (
                <Text style={[styles.cardTitleBn, { color: colors.textMuted }]}>
                  {current.titleBn}
                </Text>
              ) : null}
            </View>

            <View style={styles.iconActions}>
              <Pressable
                onPress={handleListen}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor:
                      activeSpeechId === `adhkar-${current.id}`
                        ? colors.primary
                        : colors.primarySoft,
                  },
                ]}>
                <Ionicons
                  name={
                    activeSpeechId === `adhkar-${current.id}`
                      ? 'stop'
                      : 'volume-high-outline'
                  }
                  size={16}
                  color={
                    activeSpeechId === `adhkar-${current.id}`
                      ? '#F2D67B'
                      : colors.primary
                  }
                />
              </Pressable>
              <Pressable
                onPress={handleCopy}
                style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons
                  name={copiedId === current.id ? 'checkmark' : 'copy-outline'}
                  size={15}
                  color={copiedId === current.id ? colors.success : colors.textSecondary}
                />
              </Pressable>
              <Pressable
                onPress={() =>
                  setSharePayload({
                    title: current.titleEn,
                    arabic: current.arabic,
                    translationEn: current.translationEn,
                    translationBn: current.translationBn,
                    reference: current.reference,
                  })
                }
                style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="share-social-outline" size={15} color={colors.gold} />
              </Pressable>
            </View>
          </View>

          <Text style={[styles.arabicText, { color: colors.text }]}>
            {current.arabic}
          </Text>

          {/* Pronunciation */}
          <View style={styles.textBlock}>
            {showEn ? (
              <Text style={[styles.translitEn, { color: colors.gold }]}>
                {current.transliterationEn}
              </Text>
            ) : null}
            {showBn ? (
              <Text style={[styles.translitBn, { color: colors.gold }]}>
                {current.transliterationBn}
              </Text>
            ) : null}
          </View>

          {/* Translation */}
          <View style={styles.textBlock}>
            {showEn ? (
              <Text style={[styles.translationEn, { color: colors.textSecondary }]}>
                {current.translationEn}
              </Text>
            ) : null}
            {showBn ? (
              <Text style={[styles.translationBn, { color: colors.textSecondary }]}>
                {current.translationBn}
              </Text>
            ) : null}
          </View>

          {/* Virtue Pill */}
          <View
            style={[
              styles.virtueBox,
              { backgroundColor: colors.primarySoft, borderColor: colors.border },
            ]}>
            <Ionicons name="leaf-outline" size={14} color={colors.primary} />
            <Text
              style={[
                styles.virtueText,
                {
                  color: colors.text,
                  fontFamily: showBn && !showEn ? Fonts.bangla : Fonts.medium,
                },
              ]}>
              {showBn && !showEn ? current.virtueBn : current.virtueEn}
            </Text>
          </View>

          <Text style={[styles.refText, { color: colors.textMuted }]}>
            {current.reference}
          </Text>
        </View>

        {/* Tactile Circular Tap-to-Count Section (ZERO vibration) */}
        <View style={styles.counterSection}>
          <Pressable
            onPress={() => navigateTo(safeIndex - 1)}
            disabled={safeIndex === 0}
            style={[
              styles.navCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: safeIndex === 0 ? 0.4 : 1,
              },
            ]}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={handleCountTap}
            accessibilityRole="button"
            accessibilityLabel={`Count dhikr, ${currentCount} of ${current.targetCount}`}
            style={({ pressed }) => [
              styles.countRingBtn,
              pressed && { transform: [{ scale: 0.94 }] },
            ]}>
            <Svg width={ringSize} height={ringSize} style={StyleSheet.absoluteFill}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={colors.surfaceElevated}
                strokeWidth={strokeW}
                fill={itemDone ? colors.success : colors.primary}
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={itemDone ? '#FAF6EE' : '#F2D67B'}
                strokeWidth={strokeW}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={
                  Platform.OS === 'web'
                    ? `rotate(-90 ${ringSize / 2} ${ringSize / 2})`
                    : undefined
                }
                rotation={Platform.OS === 'web' ? undefined : -90}
                originX={Platform.OS === 'web' ? undefined : ringSize / 2}
                originY={Platform.OS === 'web' ? undefined : ringSize / 2}
              />
            </Svg>
            {itemDone ? (
              <View style={{ alignItems: 'center' }}>
                <Ionicons name="checkmark" size={30} color="#FAF6EE" />
                <Text style={styles.ringSubText}>
                  {isBn ? 'সম্পন্ন' : 'Done'}
                </Text>
              </View>
            ) : (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.ringMainNum}>{currentCount}</Text>
                <Text style={styles.ringSubText}>/ {current.targetCount}</Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => navigateTo(safeIndex + 1)}
            disabled={safeIndex === list.length - 1}
            style={[
              styles.navCircleBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: safeIndex === list.length - 1 ? 0.4 : 1,
              },
            ]}>
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.counterFooterRow}>
          <Text style={[styles.tapHint, { color: colors.textMuted }]}>
            {itemDone
              ? isBn
                ? 'এই জিকিরটি সম্পন্ন হয়েছে'
                : 'Completed for today'
              : isBn
              ? 'গণনা করতে বৃত্তে ট্যাপ করুন'
              : 'Tap circle to count'}
          </Text>
          {currentCount > 0 ? (
            <Pressable onPress={handleResetItem} hitSlop={8}>
              <Text style={[styles.resetItemText, { color: colors.gold }]}>
                {isBn ? 'পুনরায় গণনা' : 'Reset'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <ShareCardModal
        visible={Boolean(sharePayload)}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  headerSub: { fontFamily: Fonts.regular, fontSize: 11, marginTop: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 36,
    gap: 14,
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  modeBtnText: { fontFamily: Fonts.semiBold, fontSize: 13 },
  progressWrap: { gap: 8 },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { fontFamily: Fonts.semiBold, fontSize: 12 },
  resetAllLink: { fontFamily: Fonts.medium, fontSize: 12 },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  dotsRow: { gap: 6, paddingVertical: 2 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotText: { fontFamily: Fonts.bold, fontSize: 11 },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.45)',
    overflow: 'hidden',
  },
  doneBannerTitle: { fontFamily: Fonts.bold, fontSize: 14, color: '#F2D67B' },
  doneBannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.85)',
    marginTop: 2,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1.2,
    padding: Spacing.lg,
    gap: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemCounterTag: { fontFamily: Fonts.bold, fontSize: 11, marginBottom: 2 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 17 },
  cardTitleBn: { fontFamily: Fonts.bangla, fontSize: 13, marginTop: 1 },
  iconActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicText: {
    fontFamily: Fonts.arabic,
    fontSize: 25,
    lineHeight: 46,
    textAlign: 'right',
  },
  textBlock: { gap: 4 },
  translitEn: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  translitBn: {
    fontFamily: Fonts.bangla,
    fontSize: 13,
    lineHeight: 20,
  },
  translationEn: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 21 },
  translationBn: { fontFamily: Fonts.bangla, fontSize: 13.5, lineHeight: 22 },
  virtueBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  virtueText: { flex: 1, fontSize: 12, lineHeight: 18 },
  refText: { fontFamily: Fonts.medium, fontSize: 11 },
  counterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    marginTop: 4,
  },
  navCircleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countRingBtn: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  ringMainNum: { fontFamily: Fonts.bold, fontSize: 32, color: '#FAF6EE', lineHeight: 36 },
  ringSubText: { fontFamily: Fonts.semiBold, fontSize: 12, color: '#F2D67B' },
  counterFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  tapHint: { fontFamily: Fonts.medium, fontSize: 12 },
  resetItemText: { fontFamily: Fonts.bold, fontSize: 12 },
});
