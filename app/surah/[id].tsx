import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import { fetchSurahDetail } from '@/src/services/quranService';
import {
  downloadSurahAudio,
  isSurahAudioOffline,
  type OfflineAudioStatus,
} from '@/src/services/offlineMediaService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { AyahItem, SurahDetail } from '@/src/types';

export default function SurahReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const surahNumber = Math.max(1, Math.min(114, Number.parseInt(id ?? '1', 10) || 1));
  const meta = getSurahMeta(surahNumber);

  const { colors } = useAppTheme();
  const {
    settings,
    setDefaultReciter,
    setArabicFontSize,
    toggleBookmark,
    isBookmarked,
    setLastRead,
  } = useSettings();
  const { quranTrack, isPlaying, playSurah, playVerse, togglePlayPause } = useAudio();

  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [source, setSource] = useState<'cache' | 'network' | 'offline' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [showReciters, setShowReciters] = useState(false);
  const [audioOfflineStatus, setAudioOfflineStatus] = useState<OfflineAudioStatus>('online');
  const [downloadingAudio, setDownloadingAudio] = useState(false);

  useEffect(() => {
    setAudioOfflineStatus(isSurahAudioOffline(settings.defaultReciter, surahNumber));
  }, [settings.defaultReciter, surahNumber]);

  const handleSaveAudio = async () => {
    if (Platform.OS === 'web' || downloadingAudio || audioOfflineStatus !== 'online') return;
    setDownloadingAudio(true);
    try {
      const ok = await downloadSurahAudio(settings.defaultReciter, surahNumber);
      if (ok) {
        setAudioOfflineStatus('downloaded');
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
      setLastRead({
        surahNumber: result.surah.number,
        surahName: result.surah.englishName,
        ayahNumber: 1,
        updatedAt: Date.now(),
      });
    } catch {
      setError('Unable to load this Surah right now. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  }, [surahNumber, setLastRead]);

  useEffect(() => {
    loadSurah();
  }, [loadSurah]);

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
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
      {/* Top Navigation Bar */}
      <View
        style={[
          styles.navBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.navIconBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.navCenter}>
          <Text style={[styles.navTitle, { color: colors.text }]} numberOfLines={1}>
            {meta?.englishName ?? `Surah ${surahNumber}`}
          </Text>
          <Text style={[styles.navSubtitle, { color: colors.textMuted }]}>
            {meta?.revelationType ?? ''} • {meta?.numberOfAyahs ?? 0} Ayahs
            {source === 'cache' || source === 'offline' ? ' • Offline' : ''}
          </Text>
        </View>

        <View style={styles.navActions}>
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

      {/* Toolbar Controls */}
      <View
        style={[
          styles.toolbar,
          { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
        ]}>
        <Pressable
          onPress={() => {
            if (quranTrack?.surahNumber === surahNumber && quranTrack.mode === 'surah') {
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
            size={13}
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
              backgroundColor: colors.goldSoft,
              borderColor: showReciters ? colors.gold : colors.goldBorder,
            },
          ]}>
          <Ionicons name="mic-outline" size={13} color={colors.gold} />
          <Text style={[styles.toolPillText, { color: colors.text }]}>Qari</Text>
        </Pressable>

        {audioOfflineStatus !== 'online' ? (
          <View
            accessibilityLabel={
              audioOfflineStatus === 'inbuilt' ? 'Available offline' : 'Saved offline'
            }
            style={[
              styles.toolPillBtn,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary },
            ]}>
            <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
            <Text style={[styles.toolPillText, { color: colors.primary }]}>
              {audioOfflineStatus === 'inbuilt' ? 'Offline' : 'Saved'}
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
              { backgroundColor: colors.surfaceElevated, borderColor: colors.goldBorder },
            ]}>
            {downloadingAudio ? (
              <ActivityIndicator size="small" color={colors.gold} />
            ) : (
              <Ionicons
                name={Platform.OS === 'web' ? 'cloud-outline' : 'cloud-download-outline'}
                size={13}
                color={colors.gold}
              />
            )}
            <Text style={[styles.toolPillText, { color: colors.textSecondary }]}>
              Online
            </Text>
          </Pressable>
        )}

        <View style={{ marginLeft: 'auto' }}>
          <LanguageTogglePill compact />
        </View>
      </View>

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
          onScrollToIndexFailed={() => {}}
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
            const marked = isBookmarked(surahNumber, item.numberInSurah);

            return (
              <View
                style={[
                  styles.ayahCard,
                  {
                    backgroundColor: activeVerse ? colors.goldSoft : colors.surface,
                    borderColor: activeVerse ? colors.gold : colors.border,
                  },
                ]}>
                <View style={styles.ayahHeader}>
                  <StarMedallion
                    label={item.numberInSurah}
                    size={34}
                    strokeColor={activeVerse ? colors.gold : colors.primary}
                    fillColor={activeVerse ? colors.surface : colors.primarySoft}
                    textColor={activeVerse ? colors.gold : colors.primary}
                  />

                  <View style={styles.ayahMetaInfo}>
                    <Text style={[styles.ayahMetaText, { color: colors.textMuted }]}>
                      Juz {item.juz} • Page {item.page}
                    </Text>
                  </View>

                  <View style={styles.ayahActions}>
                    <Pressable
                      onPress={() => {
                        if (activeVerse) {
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
                            : colors.primarySoft,
                        },
                      ]}>
                      <Ionicons
                        name={activeVerse && isPlaying ? 'pause' : 'play'}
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
                          arabicSnippet: item.arabic.slice(0, 60),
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
                            ? colors.goldSoft
                            : colors.surfaceElevated,
                        },
                      ]}>
                      <Ionicons
                        name={marked ? 'bookmark' : 'bookmark-outline'}
                        size={15}
                        color={marked ? colors.gold : colors.textSecondary}
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => handleCopyAyah(item)}
                      style={[
                        styles.ayahActionBtn,
                        { backgroundColor: colors.surfaceElevated },
                      ]}>
                      <Ionicons
                        name={copiedAyah === item.numberInSurah ? 'checkmark' : 'copy-outline'}
                        size={14}
                        color={
                          copiedAyah === item.numberInSurah
                            ? colors.success
                            : colors.textSecondary
                        }
                      />
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        setSharePayload({
                          title: surah.englishName,
                          arabic: item.arabic,
                          translationEn: item.translation,
                          translationBn: item.translationBn,
                          reference: `Surah ${surah.englishName} (${surahNumber}:${item.numberInSurah})`,
                        })
                      }
                      style={[
                        styles.ayahActionBtn,
                        { backgroundColor: colors.surfaceElevated },
                      ]}>
                      <Ionicons
                        name="share-social-outline"
                        size={14}
                        color={colors.gold}
                      />
                    </Pressable>
                  </View>
                </View>

                <Text
                  style={[
                    styles.arabicText,
                    {
                      color: colors.text,
                      fontSize: settings.arabicFontSize,
                      lineHeight: Math.round(settings.arabicFontSize * 1.95),
                    },
                  ]}>
                  {item.arabic}
                </Text>

                {settings.showTranslation ? (
                  <View style={{ gap: 6 }}>
                    {settings.translationLanguage === 'en' ||
                    settings.translationLanguage === 'both' ? (
                      <Text style={[styles.translationText, { color: colors.textSecondary }]}>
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
                            color: colors.textSecondary,
                            fontFamily: Fonts.bangla,
                            lineHeight: 24,
                          },
                        ]}>
                        {item.translationBn}
                      </Text>
                    ) : null}
                  </View>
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
    gap: 6,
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
