import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
import { useAppStrings } from '@/src/i18n/translations';
import { isSurahAudioOffline } from '@/src/services/offlineMediaService';
import {
  normalizeArabicForSearch,
  searchQuranAyahsWithTotal,
  type QuranSearchResult,
} from '@/src/services/quranService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { SurahMeta } from '@/src/types';

type FilterMode = 'all' | 'Meccan' | 'Medinan' | 'bookmarked';
type QuranViewMode = 'surahs' | 'hafezi' | 'madinah';
type QuranListItem =
  | { type: 'header'; key: string; label: string }
  | { type: 'surah'; data: SurahMeta }
  | { type: 'ayah'; data: QuranSearchResult };

const SEARCH_EXAMPLES = ['2:255', 'Yaseen', 'mercy', 'জান্নাত', 'الصلاة'];

export default function QuranDirectoryScreen() {
  const { colors } = useAppTheme();
  const { t, isBn } = useAppStrings();
  const { settings, setDefaultReciter } = useSettings();
  const { quranTrack, isPlaying, playSurah, togglePlayPause } = useAudio();

  const [viewMode, setViewMode] = useState<QuranViewMode>('surahs');
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [offlineTick, setOfflineTick] = useState(0);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAllAyahs, setShowAllAyahs] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('all');

  const trimmedQuery = query.trim();

  useEffect(() => {
    setShowAllAyahs(false);
  }, [trimmedQuery]);

  const bookmarkedSurahSet = useMemo(
    () => new Set(settings.bookmarks.map((b) => b.surahNumber)),
    [settings.bookmarks]
  );

  const filteredSurahs = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    const normAr = normalizeArabicForSearch(trimmedQuery);
    const hasArabic = /[\u0600-\u06FF]/.test(trimmedQuery);
    return SURAHS.filter((s) => {
      if (filter === 'Meccan' && s.revelationType !== 'Meccan') return false;
      if (filter === 'Medinan' && s.revelationType !== 'Medinan') return false;
      if (filter === 'bookmarked' && !bookmarkedSurahSet.has(s.number)) return false;
      if (!q) return true;
      if (hasArabic) {
        return normalizeArabicForSearch(s.name).includes(normAr);
      }
      return (
        String(s.number) === q ||
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q)
      );
    });
  }, [trimmedQuery, filter, bookmarkedSurahSet]);

  const ayahSearch = useMemo(() => {
    if (trimmedQuery.length < 2) return { results: [], totalCount: 0 };
    const raw = searchQuranAyahsWithTotal(
      trimmedQuery,
      filter === 'all' ? (showAllAyahs ? 6236 : 80) : 6236
    );
    if (filter === 'all') return raw;
    const allowedSurahs = new Set(
      SURAHS.filter((s) => {
        if (filter === 'Meccan') return s.revelationType === 'Meccan';
        if (filter === 'Medinan') return s.revelationType === 'Medinan';
        return bookmarkedSurahSet.has(s.number);
      }).map((s) => s.number)
    );
    const filtered = raw.results.filter((a) => allowedSurahs.has(a.surahNumber));
    return {
      totalCount: filtered.length,
      results: showAllAyahs ? filtered : filtered.slice(0, 80),
    };
  }, [trimmedQuery, showAllAyahs, filter, bookmarkedSurahSet]);
  const ayahResults = ayahSearch.results;
  const ayahTotalCount = ayahSearch.totalCount;

  const listData = useMemo<QuranListItem[]>(() => {
    if (!trimmedQuery) {
      return filteredSurahs.map((s) => ({ type: 'surah', data: s }));
    }
    const items: QuranListItem[] = [];
    if (filteredSurahs.length > 0) {
      items.push({
        type: 'header',
        key: 'hdr-surahs',
        label: isBn
          ? `সূরা (${filteredSurahs.length})`
          : `Surahs (${filteredSurahs.length})`,
      });
      filteredSurahs.forEach((s) => items.push({ type: 'surah', data: s }));
    }
    if (ayahTotalCount > 0) {
      items.push({
        type: 'header',
        key: 'hdr-ayahs',
        label: isBn
          ? `আয়াত (${ayahTotalCount})`
          : `Ayahs (${ayahTotalCount})`,
      });
      ayahResults.forEach((a) => items.push({ type: 'ayah', data: a }));
    }
    return items;
  }, [trimmedQuery, filteredSurahs, ayahResults, ayahTotalCount, isBn]);

  const handleOpenSurah = (surah: SurahMeta) => {
    router.push({
      pathname: '/surah/[id]',
      params: { id: String(surah.number) },
    });
  };

  const handleQuickPlay = (surah: SurahMeta) => {
    if (
      quranTrack?.surahNumber === surah.number &&
      quranTrack.mode === 'surah' &&
      quranTrack.reciterId === settings.defaultReciter
    ) {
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
            <Text style={styles.bannerEyebrow}>{t.quranBannerEyebrow}</Text>
            <Text style={styles.bannerTitle}>{t.quranBannerTitle}</Text>
            <Text style={styles.bannerSub}>{t.quranBannerSub}</Text>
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
                params: {
                  id: String(settings.lastRead!.surahNumber),
                  ayah: String(settings.lastRead!.ayahNumber),
                },
              })
            }
            style={styles.continueCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.continueEyebrow}>{t.continueReading}</Text>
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
            { key: 'surahs', label: t.modeSurahs, icon: 'list-outline' },
            { key: 'hafezi', label: t.modeHafezi, icon: 'book-outline' },
            { key: 'madinah', label: t.modeMadinah, icon: 'albums-outline' },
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
        <FlatList<QuranListItem>
          data={listData}
          keyExtractor={(item) =>
            item.type === 'header'
              ? item.key
              : item.type === 'ayah'
              ? `ayah-${item.data.globalNumber}`
              : `surah-${item.data.number}`
          }
          extraData={`${offlineTick}-${trimmedQuery}-${searchOpen}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              {renderTopBannerAndSwitcher()}

              {/* Clean Single-Row Entry Card: Quran Learning Academy */}
              <Pressable
                onPress={() => router.push('/quran-learn')}
                accessibilityRole="button"
                accessibilityLabel="Open Learn Quran academy"
                style={({ pressed }) => [
                  styles.learnEntryCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.goldBorder,
                  },
                  pressed && { opacity: 0.85 },
                ]}>
                <View style={[styles.learnIconBox, { backgroundColor: colors.goldSoft }]}>
                  <Ionicons name="school-outline" size={19} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.learnEntryTitle, { color: colors.text }]}>
                    {t.learnQuranTitle}
                  </Text>
                  <Text style={[styles.learnEntrySub, { color: colors.textMuted }]} numberOfLines={1}>
                    {t.learnQuranSub}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.gold} />
              </Pressable>

              {/* Filter Pills with Search Icon right next to All (114) */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}>
                {(
                  [
                    { key: 'all', label: t.all114 },
                    { key: 'Meccan', label: t.meccan },
                    { key: 'Medinan', label: t.medinan },
                    { key: 'bookmarked', label: `${t.bookmarked} (${bookmarkedSurahSet.size})` },
                  ] as { key: FilterMode; label: string }[]
                ).map((chip) => {
                  const active = filter === chip.key;
                  return (
                    <React.Fragment key={chip.key}>
                      <Pressable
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

                      {chip.key === 'all' ? (
                        <Pressable
                          onPress={() =>
                            setSearchOpen((prev) => {
                              if (prev) setQuery('');
                              return !prev;
                            })
                          }
                          accessibilityRole="button"
                          accessibilityLabel="Toggle unified Quran search"
                          style={[
                            styles.searchIconChip,
                            {
                              backgroundColor:
                                searchOpen || trimmedQuery.length > 0
                                  ? colors.primary
                                  : colors.surface,
                              borderColor:
                                searchOpen || trimmedQuery.length > 0
                                  ? colors.primary
                                  : colors.border,
                            },
                          ]}>
                          <Ionicons
                            name={searchOpen ? 'close' : 'search'}
                            size={15}
                            color={
                              searchOpen || trimmedQuery.length > 0
                                ? '#F2D67B'
                                : colors.textSecondary
                            }
                          />
                        </Pressable>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </ScrollView>

              {/* Expandable Unified Offline Search Bar */}
              {searchOpen || trimmedQuery.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <View
                    style={[
                      styles.searchWrap,
                      { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                    ]}>
                    <Ionicons name="search" size={18} color={colors.gold} />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      autoFocus={searchOpen}
                      placeholder={
                        isBn
                          ? 'সূরা, নম্বর, ২:২৫৫, আয়াত বা অর্থ খুঁজুন...'
                          : 'Search Surah, number, 2:255, word, or meaning...'
                      }
                      placeholderTextColor={colors.textMuted}
                      style={[styles.searchInput, { color: colors.text }]}
                    />
                    <Pressable
                      onPress={() => {
                        setQuery('');
                        setSearchOpen(false);
                      }}
                      accessibilityLabel="Clear and close search">
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </Pressable>
                  </View>

                  {!trimmedQuery ? (
                    <View style={styles.exampleChips}>
                      {SEARCH_EXAMPLES.map((ex) => (
                        <Pressable
                          key={ex}
                          onPress={() => setQuery(ex)}
                          style={[
                            styles.examplePill,
                            { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                          ]}>
                          <Text style={[styles.examplePillText, { color: colors.text }]}>
                            {ex}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Reciter Selector Bar (shown when not actively searching) */}
              {!trimmedQuery ? (
                <View style={styles.reciterSection}>
                  <Text style={[styles.reciterHeader, { color: colors.textMuted }]}>
                    {t.qariHeader}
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
              ) : null}
            </View>
          }
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <Text style={[styles.sectionHeaderLabel, { color: colors.gold }]}>
                  {item.label}
                </Text>
              );
            }

            if (item.type === 'ayah') {
              const ayah = item.data;
              return (
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/surah/[id]',
                      params: {
                        id: String(ayah.surahNumber),
                        ayah: String(ayah.numberInSurah),
                      },
                    })
                  }
                  style={({ pressed }) => [
                    styles.ayahResultCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.85 },
                  ]}>
                  <View style={styles.ayahResultTop}>
                    <View style={[styles.ayahRefBadge, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[styles.ayahRefText, { color: colors.primary }]}>
                        {ayah.surahEnglishName} {ayah.surahNumber}:{ayah.numberInSurah}
                      </Text>
                    </View>
                    <Text style={[styles.ayahResultMeta, { color: colors.textMuted }]}>
                      Juz {ayah.juz} • P.{ayah.page}
                    </Text>
                  </View>
                  <Text style={[styles.ayahResultAr, { color: colors.text }]} numberOfLines={2}>
                    {ayah.arabic}
                  </Text>
                  <Text style={[styles.ayahResultEn, { color: colors.textSecondary }]} numberOfLines={2}>
                    {ayah.translation}
                  </Text>
                  {ayah.translationBn ? (
                    <Text style={[styles.ayahResultBn, { color: colors.textMuted }]} numberOfLines={2}>
                      {ayah.translationBn}
                    </Text>
                  ) : null}
                </Pressable>
              );
            }

            const surah = item.data;
            const isThisPlaying =
              quranTrack?.surahNumber === surah.number &&
              quranTrack.mode === 'surah' &&
              isPlaying;
            const isMarked = bookmarkedSurahSet.has(surah.number);
            const audioOffline = isSurahAudioOffline(settings.defaultReciter, surah.number);

            return (
              <Pressable
                onPress={() => handleOpenSurah(surah)}
                style={({ pressed }) => [
                  styles.surahRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isThisPlaying ? colors.gold : colors.border,
                  },
                  pressed && { opacity: 0.85 },
                ]}>
                <StarMedallion
                  label={surah.number}
                  size={42}
                  strokeColor={isThisPlaying ? colors.gold : colors.primary}
                  fillColor={isThisPlaying ? colors.goldSoft : colors.primarySoft}
                  textColor={isThisPlaying ? colors.gold : colors.primary}
                />

                <View style={styles.surahCenter}>
                  <View style={styles.surahTitleLine}>
                    <Text style={[styles.surahEnglish, { color: colors.text }]}>
                      {surah.englishName}
                    </Text>
                    {isMarked ? (
                      <Ionicons name="bookmark" size={13} color={colors.gold} />
                    ) : null}
                    {audioOffline !== 'online' ? (
                      <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
                    ) : null}
                  </View>
                  <Text style={[styles.surahMeta, { color: colors.textMuted }]}>
                    {surah.englishNameTranslation} • {surah.revelationType} •{' '}
                    {surah.numberOfAyahs} Ayahs
                  </Text>
                </View>

                <View style={styles.surahRight}>
                  <Text style={[styles.surahArabic, { color: colors.primary }]}>
                    {surah.name.replace('سُورَةُ ', '')}
                  </Text>
                  <Pressable
                    onPress={() => handleQuickPlay(surah)}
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
                {trimmedQuery ? t.noAyahsFound : t.noSurahsFound}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Try searching a Surah name, number (e.g. 2:255), word, or meaning.
              </Text>
            </View>
          }
          ListFooterComponent={
            trimmedQuery && ayahTotalCount > ayahResults.length ? (
              <Pressable
                onPress={() => setShowAllAyahs(true)}
                accessibilityRole="button"
                accessibilityLabel={`Show all ${ayahTotalCount} matching ayahs`}
                style={[
                  styles.showAllBtn,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                  },
                ]}>
                <Text style={[styles.showAllBtnText, { color: colors.primary }]}>
                  {isBn
                    ? `সব ${ayahTotalCount}টি আয়াত দেখুন`
                    : `Show all ${ayahTotalCount} ayahs`}
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      ) : (
        <View style={styles.mushafPane}>
          {renderTopBannerAndSwitcher()}
          <MushafReaderView
            key={viewMode}
            edition={viewMode}
            refreshToken={offlineTick}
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
  searchIconChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderLabel: {
    fontFamily: Fonts.bold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 6,
    marginBottom: 6,
  },
  showAllBtn: {
    marginTop: 6,
    marginBottom: 14,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showAllBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 12.5,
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
  scopeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scopePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  scopePillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  resultCountText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  ayahResultCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 13,
    marginBottom: 10,
    gap: 6,
  },
  ayahResultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ayahRefBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  ayahRefText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  ayahResultMeta: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  ayahResultAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 20,
    textAlign: 'right',
    lineHeight: 34,
  },
  ayahResultEn: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  ayahResultBn: {
    fontFamily: Fonts.bangla,
    fontSize: 12.5,
    lineHeight: 19,
  },
  exampleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  examplePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  examplePillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  learnEntryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  learnIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  learnEntryTitle: {
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  learnEntrySub: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
  },
});
