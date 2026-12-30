import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IslamicPattern, StarMedallion } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { MiniAudioPlayer } from '@/src/components/MiniAudioPlayer';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { RECITERS } from '@/src/data/audioCatalog';
import { getSurahMeta } from '@/src/data/surahs';
import { fetchSurahDetail, getPageForSurah } from '@/src/services/quranService';
import { recordKhatamPageRead } from '@/src/services/khatamService';
import {
  downloadSurahAudio,
  isSurahAudioOffline,
  type OfflineAudioStatus,
} from '@/src/services/offlineMediaService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import { getReadingPalette } from '@/src/theme/readingThemes';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stripLeadingBismillah,
  TAJWEED_COLORS,
  tokenizeTajweed,
  transliterateArabic,
} from '@/src/utils/quranReadingTools';
import type { AyahItem, ReadingTheme, SleepTimerMode, SurahDetail } from '@/src/types';

function formatCountdownShort(sec: number | null): string {
  if (sec === null || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const SLEEP_OPTIONS: { key: SleepTimerMode; labelEn: string; labelBn: string }[] = [
  { key: 'off', labelEn: 'Off', labelBn: 'বন্ধ' },
  { key: '15m', labelEn: '15 min', labelBn: '১৫ মিনিট' },
  { key: '30m', labelEn: '30 min', labelBn: '৩০ মিনিট' },
  { key: '60m', labelEn: '60 min', labelBn: '৬০ মিনিট' },
  { key: 'end_of_surah', labelEn: 'End of Surah', labelBn: 'সূরা শেষে বন্ধ' },
];

const READING_THEME_DOTS: { key: ReadingTheme; color: string; border: string; label: string }[] = [
  { key: 'default', color: '#0B3A2C', border: '#E5C158', label: 'Default' },
  { key: 'sepia', color: '#F5EBD3', border: '#9C7316', label: 'Sepia' },
  { key: 'amoled', color: '#000000', border: '#5CE4B4', label: 'AMOLED' },
];

export default function SurahReaderScreen() {
  const { id, ayah: ayahParam } = useLocalSearchParams<{ id: string; ayah?: string }>();
  const surahNumber = Math.max(1, Math.min(114, Number.parseInt(id ?? '1', 10) || 1));
  const initialAyahTarget = ayahParam ? Number.parseInt(ayahParam, 10) : null;
  const meta = getSurahMeta(surahNumber);

  const { colors, isDark } = useAppTheme();
  const { t, isBn } = useAppStrings();
  const {
    settings,
    setDefaultReciter,
    setArabicFontSize,
    setReadingTheme,
    setShowTajweedColors,
    setShowTransliteration,
    setAyahNote,
    toggleBookmark,
    isBookmarked,
    setLastRead,
  } = useSettings();
  const palette = getReadingPalette(settings.readingTheme ?? 'default', colors, isDark);
  const {
    quranTrack,
    isPlaying,
    repeatCount,
    repeatIteration,
    sleepTimerMode,
    sleepTimerRemainingSec,
    setSleepTimer,
    playbackRate,
    cyclePlaybackRate,
    cycleRepeatCount,
    playSurah,
    playVerse,
    togglePlayPause,
  } = useAudio();

  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [source, setSource] = useState<'cache' | 'network' | 'offline' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [showReciters, setShowReciters] = useState(false);
  const [audioOfflineStatus, setAudioOfflineStatus] = useState<OfflineAudioStatus>('online');
  const [downloadingAudio, setDownloadingAudio] = useState(false);
  const [noteAyah, setNoteAyah] = useState<AyahItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [sleepModalOpen, setSleepModalOpen] = useState(false);
  const didInitialScrollRef = useRef(false);
  const reciterRef = useRef(settings.defaultReciter);
  reciterRef.current = settings.defaultReciter;
  const scrollRetryCountRef = useRef(0);
  const scrollRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (scrollRetryTimerRef.current) clearTimeout(scrollRetryTimerRef.current);
    };
  }, []);

  const showTajweed = Boolean(settings.showTajweedColors);
  const showTranslit = Boolean(settings.showTransliteration);
  const isReaderDark =
    settings.readingTheme === 'amoled' ||
    (settings.readingTheme !== 'sepia' && isDark);
  const tajweedPalette = isReaderDark ? TAJWEED_COLORS.dark : TAJWEED_COLORS.light;
  // Reading-theme-safe surface tokens so Light+AMOLED & Dark+Sepia always keep high contrast
  const readerPillBg =
    settings.readingTheme === 'amoled'
      ? '#161616'
      : settings.readingTheme === 'sepia'
      ? '#EBE0C6'
      : colors.surfaceElevated;
  const readerGoldSoftBg =
    settings.readingTheme === 'amoled'
      ? '#211C0D'
      : settings.readingTheme === 'sepia'
      ? '#EEDFB7'
      : colors.goldSoft;
  const readerPrimarySoftBg =
    settings.readingTheme === 'amoled'
      ? '#0A251D'
      : settings.readingTheme === 'sepia'
      ? '#DCE7DF'
      : colors.primarySoft;

  useEffect(() => {
    setAudioOfflineStatus(isSurahAudioOffline(settings.defaultReciter, surahNumber));
  }, [settings.defaultReciter, surahNumber]);

  // Auto-sync Khatam progress after reading a Surah for 4 seconds
  useEffect(() => {
    const startPage = getPageForSurah(surahNumber);
    const timer = setTimeout(() => {
      recordKhatamPageRead(startPage).catch(() => {});
    }, 4000);
    return () => clearTimeout(timer);
  }, [surahNumber]);

  const handleSaveAudio = async () => {
    if (Platform.OS === 'web' || downloadingAudio || audioOfflineStatus !== 'online') return;
    const targetReciter = settings.defaultReciter;
    setDownloadingAudio(true);
    try {
      const ok = await downloadSurahAudio(targetReciter, surahNumber);
      if (reciterRef.current === targetReciter) {
        if (ok) {
          setAudioOfflineStatus('downloaded');
        }
      }
    } finally {
      setDownloadingAudio(false);
    }
  };

  const flatListRef = useRef<FlatList<AyahItem> | null>(null);

  const loadSurah = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSurahDetail(surahNumber);
      setSurah(result.surah);
      setSource(result.source);
      const targetAyah =
        initialAyahTarget &&
        initialAyahTarget >= 1 &&
        initialAyahTarget <= result.surah.numberOfAyahs
          ? initialAyahTarget
          : 1;
      setLastRead({
        surahNumber: result.surah.number,
        surahName: result.surah.englishName,
        ayahNumber: targetAyah,
        updatedAt: Date.now(),
      });
    } catch {
      setError('Unable to load this Surah right now. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  }, [surahNumber, initialAyahTarget, setLastRead]);

  useEffect(() => {
    didInitialScrollRef.current = false;
    loadSurah();
  }, [loadSurah]);

  // Deep-link scroll to target Ayah when opened from Offline Quran Search
  useEffect(() => {
    if (!surah || !initialAyahTarget || didInitialScrollRef.current) return;
    const idx = surah.ayahs.findIndex((a) => a.numberInSurah === initialAyahTarget);
    if (idx < 0) return;
    didInitialScrollRef.current = true;
    const t = setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index: idx,
        animated: true,
        viewPosition: 0.2,
      });
    }, 220);
    return () => clearTimeout(t);
  }, [surah, initialAyahTarget]);

  // Auto-scroll to currently reciting Ayah during verse-by-verse playback
  useEffect(() => {
    if (
      !surah ||
      !quranTrack ||
      quranTrack.mode !== 'verse' ||
      quranTrack.surahNumber !== surahNumber ||
      !quranTrack.ayahNumber
    ) {
      return;
    }
    const idx = surah.ayahs.findIndex((a) => a.numberInSurah === quranTrack.ayahNumber);
    if (idx >= 0) {
      flatListRef.current?.scrollToIndex({
        index: idx,
        animated: true,
        viewPosition: 0.25,
      });
    }
  }, [quranTrack?.ayahNumber, quranTrack?.mode, quranTrack?.surahNumber, surah, surahNumber]);

  const handleCopyAyah = async (ayah: AyahItem) => {
    const lang = settings.translationLanguage;
    const parts = [ayah.arabic];
    if (lang === 'en' || lang === 'both') parts.push(ayah.translation);
    if ((lang === 'bn' || lang === 'both') && ayah.translationBn) parts.push(ayah.translationBn);
    parts.push(`— ${surah?.englishName ?? ''} (${surahNumber}:${ayah.numberInSurah})`);
    try {
      await Clipboard.setStringAsync(parts.join('\n\n'));
      setCopiedAyah(ayah.numberInSurah);
      setTimeout(() => setCopiedAyah((prev) => (prev === ayah.numberInSurah ? null : prev)), 1500);
    } catch {}
  };

  const isThisSurahPlaying =
    quranTrack?.surahNumber === surahNumber && quranTrack.mode === 'surah' && isPlaying;

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: palette.screenBg }]}>
      {/* Top Navigation Bar */}
      <View
        style={[
          styles.navBar,
          { backgroundColor: palette.cardBg, borderBottomColor: palette.cardBorder },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.navIconBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.navCenter}>
          <Text style={[styles.navTitle, { color: palette.textPrimary }]} numberOfLines={1}>
            {meta?.englishName ?? `Surah ${surahNumber}`}
          </Text>
          <Text style={[styles.navSubtitle, { color: palette.textMuted }]}>
            {meta?.revelationType ?? ''} • {meta?.numberOfAyahs ?? 0} Ayahs
            {source === 'cache' || source === 'offline' ? ' • Offline' : ''}
          </Text>
        </View>

        <View style={styles.navActions}>
          <View style={styles.themeDotsWrap}>
            {READING_THEME_DOTS.map((d) => {
              const active = (settings.readingTheme ?? 'default') === d.key;
              return (
                <Pressable
                  key={d.key}
                  onPress={() => setReadingTheme(d.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.label} reading theme`}
                  style={[
                    styles.themeDot,
                    {
                      backgroundColor: d.color,
                      borderColor: active ? d.border : 'rgba(150,150,150,0.4)',
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                />
              );
            })}
          </View>
          <Pressable
            onPress={() => setArabicFontSize(settings.arabicFontSize - 2)}
            style={[styles.fontBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.fontBtnText, { color: colors.text }]}>A-</Text>
          </Pressable>
          <Pressable
            onPress={() => setArabicFontSize(settings.arabicFontSize + 2)}
            style={[styles.fontBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.fontBtnText, { color: colors.text }]}>A+</Text>
          </Pressable>
        </View>
      </View>

      {/* Toolbar Controls (Single clean row at 412px) */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: palette.cardBg, borderBottomColor: palette.cardBorder },
        ]}>
        <Pressable
          onPress={() => {
            if (
              quranTrack?.surahNumber === surahNumber &&
              quranTrack.mode === 'surah' &&
              quranTrack.reciterId === settings.defaultReciter
            ) {
              togglePlayPause();
            } else {
              playSurah(surahNumber, settings.defaultReciter);
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={isThisSurahPlaying ? 'Pause Surah' : 'Play Surah'}
          style={[
            styles.toolPillBtn,
            { backgroundColor: colors.primary, borderColor: colors.primary },
          ]}>
          <Ionicons
            name={isThisSurahPlaying ? 'pause' : 'play'}
            size={12}
            color={colors.goldBright}
          />
          <Text style={styles.toolPlayText}>
            {isThisSurahPlaying ? 'Pause' : 'Play'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShowReciters((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel="Select Qari reciter"
          style={[
            styles.toolPillBtn,
            {
              backgroundColor: readerGoldSoftBg,
              borderColor: showReciters ? palette.goldColor : palette.cardBorder,
            },
          ]}>
          <Ionicons name="mic-outline" size={12} color={palette.goldColor} />
          <Text style={[styles.toolPillText, { color: palette.textPrimary }]}>Qari</Text>
        </Pressable>

        <Pressable
          onPress={cycleRepeatCount}
          accessibilityRole="button"
          accessibilityLabel="Cycle Hifz Ayah repeat count"
          style={[
            styles.toolPillBtn,
            {
              backgroundColor: repeatCount !== 1 ? readerPrimarySoftBg : readerPillBg,
              borderColor: repeatCount !== 1 ? colors.primary : palette.cardBorder,
            },
          ]}>
          <Ionicons
            name="repeat"
            size={12}
            color={repeatCount !== 1 ? colors.primary : palette.textSecondary}
          />
          <Text
            style={[
              styles.toolPillText,
              { color: repeatCount !== 1 ? colors.primary : palette.textPrimary },
            ]}>
            {repeatCount === 0 ? '∞' : `${repeatCount}×`}
          </Text>
        </Pressable>

        {audioOfflineStatus !== 'online' ? (
          <View
            accessibilityLabel={
              audioOfflineStatus === 'inbuilt' ? 'Available offline' : 'Saved offline'
            }
            style={[
              styles.toolPillBtn,
              { backgroundColor: readerPrimarySoftBg, borderColor: colors.primary },
            ]}>
            <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
            <Text style={[styles.toolPillText, { color: colors.primary }]}>
              {audioOfflineStatus === 'inbuilt' ? 'Off' : 'Saved'}
            </Text>
          </View>
        ) : (
          <Pressable
            onPress={handleSaveAudio}
            disabled={downloadingAudio || Platform.OS === 'web'}
            accessibilityRole="button"
            accessibilityLabel={
              Platform.OS === 'web'
                ? 'Online audio stream'
                : 'Online — tap to download Surah offline'
            }
            style={[
              styles.toolPillBtn,
              { backgroundColor: readerPillBg, borderColor: palette.cardBorder },
            ]}>
            {downloadingAudio ? (
              <ActivityIndicator size="small" color={palette.goldColor} />
            ) : (
              <Ionicons
                name={Platform.OS === 'web' ? 'cloud-outline' : 'cloud-download-outline'}
                size={12}
                color={palette.goldColor}
              />
            )}
          </Pressable>
        )}

        <View style={{ marginLeft: 'auto' }}>
          <LanguageTogglePill compact />
        </View>
      </View>

      {/* Slim Utility Strip: Color Tajweed • Pronunciation • Sleep Timer */}
      <View
        style={[
          styles.utilityBar,
          { backgroundColor: palette.cardBg, borderBottomColor: palette.cardBorder },
        ]}>
        <Pressable
          onPress={() => setShowTajweedColors(!showTajweed)}
          accessibilityRole="button"
          accessibilityLabel="Toggle color-coded Tajweed"
          style={[
            styles.utilPill,
            {
              backgroundColor: showTajweed ? readerPrimarySoftBg : readerPillBg,
              borderColor: showTajweed ? colors.primary : palette.cardBorder,
            },
          ]}>
          <Ionicons
            name="color-palette-outline"
            size={12}
            color={showTajweed ? colors.primary : palette.textSecondary}
          />
          <Text
            style={[
              styles.utilPillText,
              { color: showTajweed ? colors.primary : palette.textPrimary },
            ]}>
            {t.tajweedLabel}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShowTransliteration(!showTranslit)}
          accessibilityRole="button"
          accessibilityLabel="Toggle phonetic pronunciation"
          style={[
            styles.utilPill,
            {
              backgroundColor: showTranslit ? readerGoldSoftBg : readerPillBg,
              borderColor: showTranslit ? palette.goldColor : palette.cardBorder,
            },
          ]}>
          <Ionicons
            name="text-outline"
            size={12}
            color={showTranslit ? palette.goldColor : palette.textSecondary}
          />
          <Text
            style={[
              styles.utilPillText,
              { color: showTranslit ? palette.goldColor : palette.textPrimary },
            ]}>
            {t.translitLabel}
          </Text>
        </Pressable>

        <Pressable
          onPress={cyclePlaybackRate}
          accessibilityRole="button"
          accessibilityLabel="Cycle Tilawat playback speed"
          style={[
            styles.utilPill,
            {
              backgroundColor: playbackRate !== 1 ? readerGoldSoftBg : readerPillBg,
              borderColor: playbackRate !== 1 ? palette.goldColor : palette.cardBorder,
            },
          ]}>
          <Ionicons
            name="speedometer-outline"
            size={12}
            color={playbackRate !== 1 ? palette.goldColor : palette.textSecondary}
          />
          <Text
            style={[
              styles.utilPillText,
              { color: playbackRate !== 1 ? palette.goldColor : palette.textPrimary },
            ]}>
            {playbackRate}×
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSleepModalOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Set Tilawat sleep timer"
          style={[
            styles.utilPill,
            {
              backgroundColor: sleepTimerMode !== 'off' ? colors.primary : readerPillBg,
              borderColor: sleepTimerMode !== 'off' ? colors.primary : palette.cardBorder,
              marginLeft: 'auto',
            },
          ]}>
          <Ionicons
            name={sleepTimerMode !== 'off' ? 'moon' : 'moon-outline'}
            size={12}
            color={sleepTimerMode !== 'off' ? colors.goldBright : palette.textSecondary}
          />
          <Text
            style={[
              styles.utilPillText,
              { color: sleepTimerMode !== 'off' ? '#FAF6EE' : palette.textPrimary },
            ]}>
            {sleepTimerMode === 'off'
              ? t.sleepTimerLabel
              : sleepTimerMode === 'end_of_surah'
              ? 'End'
              : formatCountdownShort(sleepTimerRemainingSec)}
          </Text>
        </Pressable>
      </View>

      {/* Tajweed 3-Color Key Strip */}
      {showTajweed ? (
        <View
          style={[
            styles.tajweedLegendBar,
            { backgroundColor: palette.cardBg, borderBottomColor: palette.cardBorder },
          ]}>
          <View style={styles.tajweedKeyItem}>
            <View style={[styles.tajweedDot, { backgroundColor: tajweedPalette.ghunnah }]} />
            <Text style={[styles.tajweedKeyText, { color: palette.textSecondary }]}>
              {isBn ? 'গুন্নাহ / ইদগাম' : 'Ghunnah / Idgham'}
            </Text>
          </View>
          <View style={styles.tajweedKeyItem}>
            <View style={[styles.tajweedDot, { backgroundColor: tajweedPalette.qalqalah }]} />
            <Text style={[styles.tajweedKeyText, { color: palette.textSecondary }]}>
              {isBn ? 'ক্বলক্বলাহ' : 'Qalqalah'}
            </Text>
          </View>
          <View style={styles.tajweedKeyItem}>
            <View style={[styles.tajweedDot, { backgroundColor: tajweedPalette.madd }]} />
            <Text style={[styles.tajweedKeyText, { color: palette.textSecondary }]}>
              {isBn ? 'মাদ্দ' : 'Madd'}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Expandable Reciter Strip */}
      {showReciters ? (
        <View
          style={[
            styles.reciterDrawer,
            { backgroundColor: colors.surfaceElevated, borderBottomColor: colors.border },
          ]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {RECITERS.map((r) => {
              const active = settings.defaultReciter === r.id;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => setDefaultReciter(r.id)}
                  style={[
                    styles.reciterChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text
                    style={{
                      fontFamily: Fonts.semiBold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.text,
                    }}>
                    {r.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.textMuted }]}>
            Loading Surah {meta?.englishName ?? surahNumber}...
          </Text>
        </View>
      ) : error || !surah ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.textMuted} />
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Could not load Surah
          </Text>
          <Text style={[styles.stateText, { color: colors.textMuted, textAlign: 'center' }]}>
            {error}
          </Text>
          <Pressable
            onPress={loadSurah}
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={surah.ayahs}
          keyExtractor={(item) => String(item.numberInSurah)}
          contentContainerStyle={styles.listContent}
          onScrollToIndexFailed={(info) => {
            if (scrollRetryCountRef.current >= 4) return;
            scrollRetryCountRef.current++;
            flatListRef.current?.scrollToOffset({
              offset: Math.max(0, info.averageItemLength * info.index),
              animated: false,
            });
            if (scrollRetryTimerRef.current) clearTimeout(scrollRetryTimerRef.current);
            scrollRetryTimerRef.current = setTimeout(() => {
              flatListRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
                viewPosition: 0.2,
              });
            }, 180);
          }}
          ListHeaderComponent={
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.surahBanner}>
              <IslamicPattern color="#F2D67B" opacity={0.12} size={50} />
              <Text style={styles.bannerArabicTitle}>{surah.name}</Text>
              <Text style={styles.bannerEnglishTitle}>{surah.englishName}</Text>
              <Text style={styles.bannerTranslation}>
                {surah.englishNameTranslation} • {surah.revelationType} •{' '}
                {surah.numberOfAyahs} Verses
              </Text>
              {surah.number !== 9 && surah.number !== 1 ? (
                <Text style={styles.bismillah}>
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </Text>
              ) : null}
            </LinearGradient>
          }
          renderItem={({ item }) => {
            const activeVerse =
              quranTrack?.surahNumber === surahNumber &&
              quranTrack.mode === 'verse' &&
              quranTrack.ayahNumber === item.numberInSurah;
            const activeVerseSameReciter =
              activeVerse && quranTrack?.reciterId === settings.defaultReciter;
            const displayArabic = stripLeadingBismillah(
              item.arabic,
              surahNumber,
              item.numberInSurah
            );
            const marked = isBookmarked(surahNumber, item.numberInSurah);
            const noteKey = `${surahNumber}:${item.numberInSurah}`;
            const savedNote = settings.ayahNotes?.[noteKey] ?? '';

            return (
              <View
                style={[
                  styles.ayahCard,
                  {
                    backgroundColor: activeVerse ? readerGoldSoftBg : palette.cardBg,
                    borderColor: activeVerse ? palette.goldColor : palette.cardBorder,
                  },
                ]}>
                <View style={styles.ayahHeader}>
                  <StarMedallion
                    label={item.numberInSurah}
                    size={34}
                    strokeColor={activeVerse ? palette.goldColor : colors.primary}
                    fillColor={activeVerse ? palette.cardBg : readerPrimarySoftBg}
                    textColor={activeVerse ? palette.goldColor : colors.primary}
                  />

                  <View style={styles.ayahMetaInfo}>
                    <Text style={[styles.ayahMetaText, { color: palette.textMuted }]}>
                      Juz {item.juz} • P.{item.page}
                    </Text>
                    {activeVerse && repeatCount !== 1 ? (
                      <Text style={[styles.repeatPassText, { color: palette.goldColor }]}>
                        {repeatCount === 0
                          ? `Loop ∞ • #${repeatIteration}`
                          : `Pass ${repeatIteration}/${repeatCount}`}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.ayahActions}>
                    <Pressable
                      onPress={() => {
                        if (activeVerseSameReciter) {
                          togglePlayPause();
                        } else {
                          playVerse(
                            surahNumber,
                            item.numberInSurah,
                            item.number,
                            settings.defaultReciter,
                            true
                          );
                        }
                      }}
                      style={[
                        styles.ayahActionBtn,
                        {
                          backgroundColor: activeVerse
                            ? colors.gold
                            : readerPrimarySoftBg,
                        },
                      ]}>
                      <Ionicons
                        name={activeVerseSameReciter && isPlaying ? 'pause' : 'play'}
                        size={14}
                        color={activeVerse ? '#043528' : colors.primary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        toggleBookmark({
                          surahNumber,
                          surahName: surah.englishName,
                          ayahNumber: item.numberInSurah,
                          arabicSnippet: displayArabic.slice(0, 60),
                        });
                        setLastRead({
                          surahNumber,
                          surahName: surah.englishName,
                          ayahNumber: item.numberInSurah,
                          updatedAt: Date.now(),
                        });
                      }}
                      style={[
                        styles.ayahActionBtn,
                        {
                          backgroundColor: marked
                            ? readerGoldSoftBg
                            : readerPillBg,
                        },
                      ]}>
                      <Ionicons
                        name={marked ? 'bookmark' : 'bookmark-outline'}
                        size={15}
                        color={marked ? palette.goldColor : palette.textSecondary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => handleCopyAyah(item)}
                      style={[
                        styles.ayahActionBtn,
                        { backgroundColor: readerPillBg },
                      ]}>
                      <Ionicons
                        name={copiedAyah === item.numberInSurah ? 'checkmark' : 'copy-outline'}
                        size={14}
                        color={
                          copiedAyah === item.numberInSurah
                            ? colors.success
                            : palette.textSecondary
                        }
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setNoteAyah(item);
                        setNoteDraft(savedNote);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Add or edit personal Ayah note"
                      style={[
                        styles.ayahActionBtn,
                        {
                          backgroundColor: savedNote
                            ? readerGoldSoftBg
                            : readerPillBg,
                        },
                      ]}>
                      <Ionicons
                        name={savedNote ? 'document-text' : 'create-outline'}
                        size={14}
                        color={savedNote ? palette.goldColor : palette.textSecondary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        setSharePayload({
                          title: surah.englishName,
                          arabic: displayArabic,
                          translationEn: item.translation,
                          translationBn: item.translationBn,
                          reference: `Surah ${surah.englishName} (${surahNumber}:${item.numberInSurah})`,
                        })
                      }
                      style={[
                        styles.ayahActionBtn,
                        { backgroundColor: readerPillBg },
                      ]}>
                      <Ionicons
                        name="share-social-outline"
                        size={14}
                        color={palette.goldColor}
                      />
                    </Pressable>
                  </View>
                </View>

                <Text
                  style={[
                    styles.arabicText,
                    {
                      color: palette.arabicColor,
                      fontSize: settings.arabicFontSize,
                      lineHeight: Math.round(settings.arabicFontSize * 1.95),
                    },
                  ]}>
                  {showTajweed
                    ? tokenizeTajweed(displayArabic).map((seg, segIdx) => (
                        <Text
                          key={segIdx}
                          style={
                            seg.rule === 'normal'
                              ? undefined
                              : { color: tajweedPalette[seg.rule] }
                          }>
                          {seg.text}
                        </Text>
                      ))
                    : displayArabic}
                </Text>

                {showTranslit ? (
                  <View style={styles.translitBox}>
                    {settings.translationLanguage === 'en' ||
                    settings.translationLanguage === 'both' ? (
                      <Text style={[styles.translitTextEn, { color: palette.goldColor }]}>
                        {transliterateArabic(displayArabic, 'en')}
                      </Text>
                    ) : null}
                    {settings.translationLanguage === 'bn' ||
                    settings.translationLanguage === 'both' ? (
                      <Text style={[styles.translitTextBn, { color: palette.goldColor }]}>
                        {transliterateArabic(item.arabicIndoPak || displayArabic, 'bn')}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {settings.showTranslation ? (
                  <View style={{ gap: 6 }}>
                    {settings.translationLanguage === 'en' ||
                    settings.translationLanguage === 'both' ? (
                      <Text style={[styles.translationText, { color: palette.textSecondary }]}>
                        {item.translation}
                      </Text>
                    ) : null}
                    {(settings.translationLanguage === 'bn' ||
                      settings.translationLanguage === 'both') &&
                    item.translationBn ? (
                      <Text
                        style={[
                          styles.translationText,
                          {
                            color: palette.textSecondary,
                            fontFamily: Fonts.bangla,
                            lineHeight: 24,
                          },
                        ]}>
                        {item.translationBn}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {savedNote ? (
                  <Pressable
                    onPress={() => {
                      setNoteAyah(item);
                      setNoteDraft(savedNote);
                    }}
                    style={[
                      styles.savedNoteBox,
                      {
                        backgroundColor: readerGoldSoftBg,
                        borderColor: palette.cardBorder,
                      },
                    ]}>
                    <Ionicons name="document-text-outline" size={13} color={palette.goldColor} />
                    <Text style={[styles.savedNoteText, { color: palette.textPrimary }]}>
                      {savedNote}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      )}

      <MiniAudioPlayer />
      <ShareCardModal
        visible={Boolean(sharePayload)}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      {/* Personal Ayah Note Editor Modal */}
      <Modal
        visible={Boolean(noteAyah)}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteAyah(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.noteModalBackdrop}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View
              style={[
                styles.noteModalCard,
                { backgroundColor: colors.surface, borderColor: colors.goldBorder },
              ]}>
            <Text style={[styles.noteModalTitle, { color: colors.text }]}>
              Ayah Note • {surah?.englishName ?? ''} {surahNumber}:{noteAyah?.numberInSurah}
            </Text>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              placeholder="Write your reflection, tafsir summary, or personal reminder..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.noteInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <View style={styles.noteActionsRow}>
              {noteAyah && settings.ayahNotes?.[`${surahNumber}:${noteAyah.numberInSurah}`] ? (
                <Pressable
                  onPress={() => {
                    if (noteAyah) setAyahNote(surahNumber, noteAyah.numberInSurah, '');
                    setNoteAyah(null);
                  }}
                  style={[styles.noteBtn, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: '#E06C75' }}>
                    Delete
                  </Text>
                </Pressable>
              ) : (
                <View />
              )}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={() => setNoteAyah(null)}
                  style={[styles.noteBtn, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: colors.textSecondary }}>
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (noteAyah) setAyahNote(surahNumber, noteAyah.numberInSurah, noteDraft);
                    setNoteAyah(null);
                  }}
                  style={[styles.noteBtn, { backgroundColor: colors.primary }]}>
                  <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#FAF6EE' }}>
                    Save Note
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
      {/* Sleep Timer Modal */}
      <Modal
        visible={sleepModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSleepModalOpen(false)}>
        <Pressable
          onPress={() => setSleepModalOpen(false)}
          style={styles.noteModalBackdrop}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.noteModalCard,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="moon" size={18} color={colors.gold} />
              <Text style={[styles.noteModalTitle, { color: colors.text }]}>
                {isBn ? 'তিলাওয়াত স্লিপ টাইমার' : 'Tilawat Sleep Timer'}
              </Text>
            </View>
            <Text style={{ fontFamily: Fonts.regular, fontSize: 12, color: colors.textMuted }}>
              {isBn
                ? 'নির্ধারিত সময় পর কুরআন তিলাওয়াত নিজে থেকেই বন্ধ হয়ে যাবে।'
                : 'Automatically stop Quran playback after the chosen time.'}
            </Text>
            <View style={{ gap: 8 }}>
              {SLEEP_OPTIONS.map((opt) => {
                const active = sleepTimerMode === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      setSleepTimer(opt.key);
                      setSleepModalOpen(false);
                    }}
                    style={[
                      styles.sleepOptRow,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text
                      style={{
                        fontFamily: isBn ? Fonts.banglaSemiBold : Fonts.semiBold,
                        fontSize: 14,
                        color: active ? '#FAF6EE' : colors.text,
                      }}>
                      {isBn ? opt.labelBn : opt.labelEn}
                    </Text>
                    {active ? (
                      <Ionicons name="checkmark-circle" size={18} color={colors.goldBright} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: {
    flex: 1,
  },
  navTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  navSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  themeDotsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 2,
  },
  themeDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  repeatPassText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    marginTop: 1,
  },
  savedNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  savedNoteText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  noteModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  noteModalCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 12,
  },
  noteModalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  noteInput: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    minHeight: 100,
    fontFamily: Fonts.regular,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  noteActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  fontBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
  },
  fontBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
  },
  toolPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  toolPlayText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#FAF6EE',
  },
  toolPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  utilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    gap: 5,
    borderBottomWidth: 1,
  },
  utilPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  utilPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 10.5,
  },
  tajweedLegendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 5,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  tajweedKeyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tajweedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tajweedKeyText: {
    fontFamily: Fonts.medium,
    fontSize: 10.5,
  },
  translitBox: {
    marginBottom: 8,
    gap: 3,
  },
  translitTextEn: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  translitTextBn: {
    fontFamily: Fonts.bangla,
    fontSize: 13,
    lineHeight: 21,
  },
  sleepOptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  reciterDrawer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  reciterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 10,
  },
  errorTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
  },
  stateText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    marginTop: 6,
  },
  retryBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: '#FAF6EE',
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: 32,
  },
  surahBanner: {
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.4)',
  },
  bannerArabicTitle: {
    fontFamily: Fonts.arabicBold,
    fontSize: 32,
    color: '#F2D67B',
  },
  bannerEnglishTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: '#FAF6EE',
    marginTop: 2,
  },
  bannerTranslation: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.8)',
    marginTop: 2,
  },
  bismillah: {
    fontFamily: Fonts.arabic,
    fontSize: 26,
    color: '#FAF6EE',
    marginTop: 14,
    textAlign: 'center',
  },
  ayahCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: 12,
  },
  ayahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  ayahMetaInfo: {
    flex: 1,
  },
  ayahMetaText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  ayahActions: {
    flexDirection: 'row',
    gap: 6,
  },
  ayahActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicText: {
    fontFamily: Fonts.arabic,
    textAlign: 'right',
    marginBottom: 12,
  },
  translationText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 22,
  },
});
