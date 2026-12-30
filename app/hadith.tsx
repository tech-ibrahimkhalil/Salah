import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { HADITH_40 } from '@/src/data/hadith40';
import { useAppStrings } from '@/src/i18n/translations';
import { normalizeArabicForSearch } from '@/src/services/quranService';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export default function HadithScreen() {
  const { colors } = useAppTheme();
  const { t, isBn } = useAppStrings();
  const { settings, toggleFavoriteHadith } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [copiedNum, setCopiedNum] = useState<number | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const favList = settings.favoriteHadiths ?? [];
  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';
  const preferBn = showBn && !showEn;

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    const normAr = normalizeArabicForSearch(trimmed);
    const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
    return HADITH_40.filter((h) => {
      if (filter === 'favorites' && !favList.includes(h.number)) return false;
      if (!q) return true;
      return (
        String(h.number).includes(q) ||
        h.titleEn.toLowerCase().includes(q) ||
        h.titleBn.includes(trimmed) ||
        h.topicEn.toLowerCase().includes(q) ||
        h.topicBn.includes(trimmed) ||
        h.translationEn.toLowerCase().includes(q) ||
        h.translationBn.includes(trimmed) ||
        (hasArabic ? normalizeArabicForSearch(h.arabic).includes(normAr) : h.arabic.includes(trimmed)) ||
        h.reference.toLowerCase().includes(q)
      );
    });
  }, [query, filter, favList]);

  const handleCopy = async (num: number, title: string, arabic: string, en: string, bn: string, ref: string) => {
    try {
      await Clipboard.setStringAsync(`${title}\n\n${arabic}\n\n${en}\n${bn}\n(${ref})`);
      setCopiedNum(num);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(
        () => setCopiedNum((prev) => (prev === num ? null : prev)),
        1500
      );
    } catch {}
  };

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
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
        <View style={{ flex: 1 }}>
          <Text style={[styles.navTitle, { color: colors.text }]}>
            {t.hadith40}
          </Text>
          <Text style={[styles.navSub, { color: colors.textMuted }]}>
            {t.hadith40Sub}
          </Text>
        </View>
        <LanguageTogglePill compact />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}>
              <IslamicPattern color="#F2D67B" opacity={0.11} size={50} />
              <Text style={styles.bannerEyebrow}>IMAM AN-NAWAWI’S COLLECTION</Text>
              <Text style={styles.bannerTitle}>
                {isBn ? 'চল্লিশটি সহীহ হাদিস' : '40 Authentic Hadiths'}
              </Text>
              <Text style={styles.bannerSub}>
                {isBn
                  ? 'আরবি, বাংলা ও ইংরেজি অর্থ, অডিও এবং শেয়ার কার্ডসহ'
                  : 'Foundational Prophetic wisdom with Arabic, EN, বাংলা & audio'}
              </Text>
            </LinearGradient>

            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={
                  isBn
                    ? 'হাদিস খুঁজুন (বিষয়, অর্থ বা নম্বর)...'
                    : 'Search Hadith by topic, text, or number...'
                }
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.filterRow}>
              <Pressable
                onPress={() => setFilter('all')}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: filter === 'all' ? colors.primary : colors.surface,
                    borderColor: filter === 'all' ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: filter === 'all' ? '#FAF6EE' : colors.textSecondary },
                  ]}>
                  {isBn ? 'সব (৪০)' : 'All (40)'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFilter('favorites')}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: filter === 'favorites' ? colors.primary : colors.surface,
                    borderColor: filter === 'favorites' ? colors.primary : colors.border,
                  },
                ]}>
                <Ionicons
                  name="heart"
                  size={13}
                  color={filter === 'favorites' ? '#F2D67B' : colors.gold}
                />
                <Text
                  style={[
                    styles.filterText,
                    { color: filter === 'favorites' ? '#FAF6EE' : colors.textSecondary },
                  ]}>
                  {isBn ? `পছন্দ (${favList.length})` : `Favorites (${favList.length})`}
                </Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isFav = favList.includes(item.number);
          const speechId = `hadith-${item.number}`;
          const speaking = activeSpeechId === speechId;

          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={styles.cardTop}>
                <View style={[styles.numBadge, { backgroundColor: colors.goldSoft }]}>
                  <Text style={[styles.numText, { color: colors.gold }]}>
                    #{item.number}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.topicTag, { color: colors.gold }]}>
                    {preferBn
                      ? item.topicBn
                      : lang === 'both'
                      ? `${item.topicEn.toUpperCase()} • ${item.topicBn}`
                      : item.topicEn.toUpperCase()}
                  </Text>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {preferBn ? item.titleBn : item.titleEn}
                  </Text>
                  {lang === 'both' ? (
                    <Text style={[styles.translationBn, { color: colors.textMuted, fontSize: 13 }]}>
                      {item.titleBn}
                    </Text>
                  ) : null}
                </View>
              </View>

              <Text style={[styles.arabicText, { color: colors.text }]}>
                {item.arabic}
              </Text>

              {showEn ? (
                <Text style={[styles.translationEn, { color: colors.textSecondary }]}>
                  {item.translationEn}
                </Text>
              ) : null}
              {showBn ? (
                <Text style={[styles.translationBn, { color: colors.textSecondary }]}>
                  {item.translationBn}
                </Text>
              ) : null}

              <Text style={[styles.narratorText, { color: colors.textMuted }]}>
                {preferBn ? `বর্ণনায়: ${item.narratorBn}` : `Narrated by ${item.narratorEn}`} •{' '}
                {item.reference}
              </Text>

              <View style={[styles.actionsRow, { borderTopColor: colors.borderSubtle }]}>
                <Pressable
                  onPress={() =>
                    toggleSpeakText({
                      id: speechId,
                      text: item.arabic,
                      language: 'ar-SA',
                      onStartCallback: () => {
                        stopAdhan();
                        if (isPlaying) togglePlayPause();
                      },
                    })
                  }
                  style={[
                    styles.actionBtn,
                    { backgroundColor: speaking ? colors.gold : colors.surfaceElevated },
                  ]}>
                  <Ionicons
                    name={speaking ? 'stop' : 'volume-high-outline'}
                    size={14}
                    color={speaking ? '#043528' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.actionText,
                      { color: speaking ? '#043528' : colors.text },
                    ]}>
                    {speaking ? (preferBn ? 'বন্ধ' : 'Stop') : preferBn ? 'শুনুন' : 'Listen'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => toggleFavoriteHadith(item.number)}
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                  <Ionicons
                    name={isFav ? 'heart' : 'heart-outline'}
                    size={16}
                    color={isFav ? colors.gold : colors.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={() =>
                    handleCopy(
                      item.number,
                      item.titleEn,
                      item.arabic,
                      item.translationEn,
                      item.translationBn,
                      item.reference
                    )
                  }
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                  <Ionicons
                    name={copiedNum === item.number ? 'checkmark' : 'copy-outline'}
                    size={15}
                    color={copiedNum === item.number ? colors.success : colors.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={() =>
                    setSharePayload({
                      title: `Hadith #${item.number} • ${item.titleEn}`,
                      arabic: item.arabic,
                      translationEn: item.translationEn,
                      translationBn: item.translationBn,
                      reference: `${item.reference} — Imam An-Nawawi`,
                    })
                  }
                  style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                  <Ionicons name="share-social-outline" size={15} color={colors.gold} />
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="book-outline" size={36} color={colors.textMuted} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {preferBn ? 'কোনো মিল পাওয়া যায়নি।' : 'No matching Hadiths found.'}
            </Text>
          </View>
        }
      />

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
  navTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  navSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: 32,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 14,
  },
  banner: {
    borderRadius: 22,
    padding: Spacing.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.35)',
  },
  bannerEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: '#F2D67B',
  },
  bannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: '#FAF6EE',
    marginTop: 2,
  },
  bannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.8)',
    marginTop: 3,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: 12,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  numBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
  },
  numText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  topicTag: {
    fontFamily: Fonts.bold,
    fontSize: 9.5,
    letterSpacing: 1,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  arabicText: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
    textAlign: 'right',
    lineHeight: 38,
  },
  translationEn: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 21,
  },
  translationBn: {
    fontFamily: Fonts.bangla,
    fontSize: 13.5,
    lineHeight: 22,
  },
  narratorText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    marginRight: 'auto',
  },
  actionText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11.5,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
});
