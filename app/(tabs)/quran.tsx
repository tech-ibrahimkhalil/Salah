import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IslamicPattern, StarMedallion } from '@/src/components/IslamicPattern';
import { MushafReaderView } from '@/src/components/MushafReaderView';
import { OfflineDownloadsModal } from '@/src/components/OfflineDownloadsModal';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { RECITERS } from '@/src/data/audioCatalog';
import { SURAHS } from '@/src/data/surahs';
import { isSurahAudioOffline } from '@/src/services/offlineMediaService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { SurahMeta } from '@/src/types';

type FilterMode = 'all' | 'Meccan' | 'Medinan' | 'bookmarked';
type QuranViewMode = 'surahs' | 'hafezi' | 'madinah';

export default function QuranDirectoryScreen() {
  const { colors } = useAppTheme();
  const { settings, setDefaultReciter } = useSettings();
  const { quranTrack, isPlaying, playSurah, togglePlayPause } = useAudio();

  const [viewMode, setViewMode] = useState<QuranViewMode>('surahs');
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [offlineTick, setOfflineTick] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  const bookmarkedSurahSet = useMemo(
    () => new Set(settings.bookmarks.map((b) => b.surahNumber)),
    [settings.bookmarks]
  );

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SURAHS.filter((s) => {
      if (filter === 'Meccan' && s.revelationType !== 'Meccan') return false;
      if (filter === 'Medinan' && s.revelationType !== 'Medinan') return false;
      if (filter === 'bookmarked' && !bookmarkedSurahSet.has(s.number)) return false;
      if (!q) return true;
      return (
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [query, filter, bookmarkedSurahSet]);

  const handleOpenSurah = (surah: SurahMeta) => {
    router.push({
      pathname: '/surah/[id]',
      params: { id: String(surah.number) },
    });
  };

  const handleQuickPlay = (surah: SurahMeta) => {
    if (quranTrack?.surahNumber === surah.number && quranTrack.mode === 'surah') {
      togglePlayPause();
    } else {
      playSurah(surah.number, settings.defaultReciter);
    }
  };

  const renderTopBannerAndSwitcher = () => (
    <View style={styles.topHeaderArea}>
      {/* Ornamental Header Banner */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}>
        <IslamicPattern color="#F2D67B" opacity={0.11} size={52} />
        <View style={styles.bannerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>AL-QUR’AN AL-KARIM</Text>
            <Text style={styles.bannerTitle}>Quran & Tilawat</Text>
            <Text style={styles.bannerSub}>
              114 Surahs Offline • Hafezi & Madinah
            </Text>
          </View>
          <View style={styles.bannerRightGroup}>
            <Pressable
              onPress={() => setDownloadsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Open Offline Library"
              style={styles.downloadIconBtn}>
              <Ionicons name="cloud-download-outline" size={18} color="#F2D67B" />
            </Pressable>
            <Text style={styles.bannerArabic}>القرآن</Text>
          </View>
        </View>

        {viewMode === 'surahs' && settings.lastRead ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/surah/[id]',
                params: { id: String(settings.lastRead!.surahNumber) },
              })
            }
            style={styles.continueCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.continueEyebrow}>CONTINUE READING</Text>
              <Text style={styles.continueTitle}>
                {settings.lastRead.surahName} • Ayah {settings.lastRead.ayahNumber}
              </Text>
            </View>
            <View style={styles.continueArrow}>
              <Ionicons name="arrow-forward" size={16} color="#043528" />
            </View>
          </Pressable>
        ) : null}
      </LinearGradient>

      {/* Clean 3-in-1 Mode Switcher */}
      <View
        style={[
          styles.modeSwitcher,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        {(
          [
            { key: 'surahs', label: 'Surahs', icon: 'list-outline' },
            { key: 'hafezi', label: 'Hafezi 15L', icon: 'book-outline' },
            { key: 'madinah', label: 'Madinah', icon: 'albums-outline' },
          ] as {
            key: QuranViewMode;
            label: string;
            icon: React.ComponentProps<typeof Ionicons>['name'];
          }[]
        ).map((tab) => {
          const active = viewMode === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setViewMode(tab.key)}
              style={[
                styles.modeTab,
                active && { backgroundColor: colors.primary },
              ]}>
              <Ionicons
                name={tab.icon}
                size={14}
                color={active ? '#F2D67B' : colors.textMuted}
              />
              <Text
                style={[
                  styles.modeTabText,
                  { color: active ? '#FAF6EE' : colors.textSecondary },
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      {viewMode === 'surahs' ? (
        <FlatList
          data={filteredSurahs}
          keyExtractor={(item) => String(item.number)}
          extraData={offlineTick}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              {renderTopBannerAndSwitcher()}

              {/* Search Input */}
              <View
                style={[
                  styles.searchWrap,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <Ionicons name="search" size={18} color={colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search Surah by name, meaning, or number..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {query.length > 0 ? (
                  <Pressable onPress={() => setQuery('')}>
                    <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              {/* Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}>
                {(
                  [
                    { key: 'all', label: 'All (114)' },
                    { key: 'Meccan', label: 'Meccan' },
                    { key: 'Medinan', label: 'Medinan' },
                    { key: 'bookmarked', label: `Bookmarked (${bookmarkedSurahSet.size})` },
                  ] as { key: FilterMode; label: string }[]
                ).map((chip) => {
                  const active = filter === chip.key;
                  return (
                    <Pressable
                      key={chip.key}
                      onPress={() => setFilter(chip.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.primary : colors.surface,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? '#FAF6EE' : colors.textSecondary },
                        ]}>
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Reciter Selector Bar */}
              <View style={styles.reciterSection}>
                <Text style={[styles.reciterHeader, { color: colors.textMuted }]}>
                  QARI (TILAWAT RECITER)
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}>
                  {RECITERS.map((r) => {
                    const selected = settings.defaultReciter === r.id;
                    return (
                      <Pressable
                        key={r.id}
                        onPress={() => setDefaultReciter(r.id)}
                        style={[
                          styles.reciterPill,
                          {
                            backgroundColor: selected ? colors.goldSoft : colors.surface,
                            borderColor: selected ? colors.gold : colors.border,
                          },
                        ]}>
                        <Ionicons
                          name="mic-outline"
                          size={13}
                          color={selected ? colors.gold : colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.reciterPillText,
                            { color: selected ? colors.text : colors.textSecondary },
                          ]}>
                          {r.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const isThisPlaying =
              quranTrack?.surahNumber === item.number &&
              quranTrack.mode === 'surah' &&
              isPlaying;
            const isMarked = bookmarkedSurahSet.has(item.number);
            const audioOffline = isSurahAudioOffline(settings.defaultReciter, item.number);

            return (
              <Pressable
                onPress={() => handleOpenSurah(item)}
                style={({ pressed }) => [
                  styles.surahRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isThisPlaying ? colors.gold : colors.border,
                  },
                  pressed && { opacity: 0.85 },
                ]}>
                <StarMedallion
                  label={item.number}
                  size={42}
                  strokeColor={isThisPlaying ? colors.gold : colors.primary}
                  fillColor={isThisPlaying ? colors.goldSoft : colors.primarySoft}
                  textColor={isThisPlaying ? colors.gold : colors.primary}
                />

                <View style={styles.surahCenter}>
                  <View style={styles.surahTitleLine}>
                    <Text style={[styles.surahEnglish, { color: colors.text }]}>
                      {item.englishName}
                    </Text>
                    {isMarked ? (
                      <Ionicons name="bookmark" size={13} color={colors.gold} />
                    ) : null}
                    {audioOffline !== 'online' ? (
                      <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
                    ) : null}
                  </View>
                  <Text style={[styles.surahMeta, { color: colors.textMuted }]}>
                    {item.englishNameTranslation} • {item.revelationType} •{' '}
                    {item.numberOfAyahs} Ayahs
                  </Text>
                </View>

                <View style={styles.surahRight}>
                  <Text style={[styles.surahArabic, { color: colors.primary }]}>
                    {item.name.replace('سُورَةُ ', '')}
                  </Text>
                  <Pressable
                    onPress={() => handleQuickPlay(item)}
                    hitSlop={6}
                    style={[
                      styles.playIconBtn,
                      {
                        backgroundColor: isThisPlaying
                          ? colors.gold
                          : colors.primarySoft,
                      },
                    ]}>
                    <Ionicons
                      name={isThisPlaying ? 'pause' : 'play'}
                      size={14}
                      color={isThisPlaying ? '#043528' : colors.primary}
                    />
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="book-outline" size={38} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No Surahs found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Try clearing your search query or switching filter tabs.
              </Text>
            </View>
          }
        />
      ) : (
        <View style={styles.mushafPane}>
          {renderTopBannerAndSwitcher()}
          <MushafReaderView
            edition={viewMode}
            onOpenDownloads={() => setDownloadsOpen(true)}
          />
        </View>
      )}

      <OfflineDownloadsModal
        visible={downloadsOpen}
        onClose={() => setDownloadsOpen(false)}
        onChanged={() => setOfflineTick((t) => t + 1)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 12,
  },
  topHeaderArea: {
    gap: 10,
  },
  mushafPane: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 12,
    gap: 10,
  },
  bannerRightGroup: {
    alignItems: 'flex-end',
    gap: 6,
  },
  downloadIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitcher: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  modeTabText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  banner: {
    borderRadius: 22,
    padding: Spacing.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bannerEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
  },
  bannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 25,
    color: '#FAF6EE',
    marginTop: 2,
  },
  bannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.8)',
    marginTop: 3,
  },
  bannerArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 34,
    color: '#F2D67B',
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.3)',
  },
  continueEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  continueTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: '#FAF6EE',
    marginTop: 1,
  },
  continueArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E5C158',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    padding: 0,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  reciterSection: {
    gap: 6,
  },
  reciterHeader: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  reciterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  reciterPillText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
    marginBottom: 9,
    gap: 12,
  },
  surahCenter: {
    flex: 1,
  },
  surahTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  surahEnglish: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  surahMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 2,
  },
  surahRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  surahArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 21,
  },
  playIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginTop: 6,
  },
  emptySub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    textAlign: 'center',
  },
});
