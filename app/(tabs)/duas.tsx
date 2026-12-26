import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import { DUA_CATEGORIES, DUAS } from '@/src/data/duas';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { DuaCategory } from '@/src/types';

type FilterTab = 'All' | 'Favorites' | 'My Duas' | DuaCategory;

export default function DuasScreen() {
  const { colors } = useAppTheme();
  const { t } = useAppStrings();
  const { settings, toggleFavoriteDua, addCustomDua, deleteCustomDua } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterTab>('All');
  const [repeatCounts, setRepeatCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArabic, setNewArabic] = useState('');
  const [newTranslit, setNewTranslit] = useState('');
  const [newTranslation, setNewTranslation] = useState('');

  const myDuas = settings.customDuas ?? [];

  const handleSaveCustomDua = () => {
    const titleTrim = newTitle.trim();
    const transTrim = newTranslation.trim();
    if (!titleTrim || !transTrim) return;
    addCustomDua({
      title: titleTrim,
      arabic: newArabic.trim(),
      transliteration: newTranslit.trim(),
      translation: transTrim,
    });
    setNewTitle('');
    setNewArabic('');
    setNewTranslit('');
    setNewTranslation('');
    setAddModalOpen(false);
    setSelectedCategory('My Duas');
  };

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  const filteredDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (selectedCategory === 'My Duas') {
      return [];
    }
    return DUAS.filter((d) => {
      if (selectedCategory === 'Favorites' && !settings.favoriteDuas.includes(d.id)) {
        return false;
      }
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Favorites' &&
        d.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, settings.favoriteDuas]);

  const filteredMyDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return myDuas;
    return myDuas.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.arabic.includes(query.trim())
    );
  }, [myDuas, query]);

  const handleTapRepeat = (duaId: string, target: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setRepeatCounts((prev) => {
      const current = prev[duaId] ?? 0;
      const next = current >= target ? 0 : current + 1;
      return { ...prev, [duaId]: next };
    });
  };

  const handleCopy = async (id: string, title: string, arabic: string, transliteration: string, translation: string, reference: string) => {
    try {
      await Clipboard.setStringAsync(
        `${title}\n\n${arabic}\n\n${transliteration}\n\n${translation}\n(${reference})`
      );
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {}
  };

  const categories: FilterTab[] = ['All', 'Favorites', 'My Duas', ...DUA_CATEGORIES];

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredDuas}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}>
              <IslamicPattern color="#F2D67B" opacity={0.11} size={52} />
              <View style={styles.bannerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerEyebrow}>{t.duasBannerEyebrow}</Text>
                  <Text style={styles.bannerTitle}>{t.duasBannerTitle}</Text>
                  <Text style={styles.bannerSub}>
                    {DUAS.length} {t.duasBannerSub}
                  </Text>
                </View>
                <Text style={styles.bannerArabic}>الدعاء</Text>
              </View>
            </LinearGradient>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Pressable
                onPress={() => setAddModalOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Add personal Dua"
                style={[styles.addDuaPill, { backgroundColor: colors.primary }]}>
                <Ionicons name="add" size={15} color={colors.goldBright} />
                <Text style={styles.addDuaPillText}>{t.addDua}</Text>
              </Pressable>
              <LanguageTogglePill />
            </View>

            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.searchDuaPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    {cat === 'Favorites' ? (
                      <Ionicons
                        name="heart"
                        size={12}
                        color={active ? '#F2D67B' : colors.gold}
                        style={{ marginRight: 4 }}
                      />
                    ) : cat === 'My Duas' ? (
                      <Ionicons
                        name="create-outline"
                        size={12}
                        color={active ? '#F2D67B' : colors.gold}
                        style={{ marginRight: 4 }}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FAF6EE' : colors.textSecondary },
                      ]}>
                      {cat === 'All'
                        ? t.catAll
                        : cat === 'Favorites'
                        ? `${t.catFavorites} (${settings.favoriteDuas.length})`
                        : cat === 'My Duas'
                        ? `${t.catMyDuas} (${myDuas.length})`
                        : cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const isFav = settings.favoriteDuas.includes(item.id);
          const currentCount = repeatCounts[item.id] ?? 0;
          const completed = currentCount >= item.recommendedCount;

          return (
            <View
              style={[
                styles.duaCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: completed ? colors.primary : colors.border,
                },
              ]}>
              <View style={styles.duaTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.duaCategory, { color: colors.gold }]}>
                    {item.category.toUpperCase()}
                  </Text>
                  <Text style={[styles.duaTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                </View>

                <View style={styles.iconActions}>
                  <Pressable
                    onPress={() =>
                      toggleSpeakText({
                        id: `dua-${item.id}`,
                        text: item.arabic,
                        language: 'ar-SA',
                        rate: 0.82,
                        onStartCallback: () => {
                          stopAdhan();
                          if (isPlaying) togglePlayPause();
                        },
                      })
                    }
                    style={[
                      styles.iconBtn,
                      {
                        backgroundColor:
                          activeSpeechId === `dua-${item.id}`
                            ? colors.primary
                            : colors.primarySoft,
                      },
                    ]}>
                    <Ionicons
                      name={activeSpeechId === `dua-${item.id}` ? 'stop' : 'volume-high'}
                      size={16}
                      color={activeSpeechId === `dua-${item.id}` ? '#FAF6EE' : colors.primary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      handleCopy(
                        item.id,
                        item.title,
                        item.arabic,
                        showBn && !showEn ? item.transliterationBn : item.transliteration,
                        showBn && !showEn ? item.translationBn : item.translation,
                        item.reference
                      )
                    }
                    style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons
                      name={copiedId === item.id ? 'checkmark' : 'copy-outline'}
                      size={16}
                      color={copiedId === item.id ? colors.success : colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setSharePayload({
                        title: item.title,
                        arabic: item.arabic,
                        translationEn: item.translation,
                        translationBn: item.translationBn,
                        reference: item.reference,
                      })
                    }
                    style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons name="share-social-outline" size={16} color={colors.gold} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleFavoriteDua(item.id)}
                    style={[
                      styles.iconBtn,
                      {
                        backgroundColor: isFav ? colors.goldSoft : colors.surfaceElevated,
                      },
                    ]}>
                    <Ionicons
                      name={isFav ? 'heart' : 'heart-outline'}
                      size={17}
                      color={isFav ? colors.gold : colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              <Text style={[styles.duaArabic, { color: colors.primary }]}>
                {item.arabic}
              </Text>

              {showEn ? (
                <>
                  <Text style={[styles.duaTranslit, { color: colors.textSecondary }]}>
                    {item.transliteration}
                  </Text>
                  <Text style={[styles.duaTranslation, { color: colors.text }]}>
                    {item.translation}
                  </Text>
                </>
              ) : null}

              {showBn ? (
                <>
                  <Text
                    style={[
                      styles.duaTranslit,
                      { color: colors.textSecondary, fontFamily: Fonts.banglaSemiBold, fontStyle: 'normal', lineHeight: 22 },
                    ]}>
                    {item.transliterationBn}
                  </Text>
                  <Text
                    style={[
                      styles.duaTranslation,
                      { color: colors.text, fontFamily: Fonts.bangla, lineHeight: 24 },
                    ]}>
                    {item.translationBn}
                  </Text>
                </>
              ) : null}

              <View style={[styles.duaFooter, { borderTopColor: colors.borderSubtle }]}>
                <View style={styles.refWrap}>
                  <Ionicons name="bookmark-outline" size={13} color={colors.textMuted} />
                  <Text style={[styles.refText, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.reference}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleTapRepeat(item.id, item.recommendedCount)}
                  style={({ pressed }) => [
                    styles.counterBtn,
                    {
                      backgroundColor: completed
                        ? colors.primary
                        : colors.primarySoft,
                      borderColor: completed ? colors.primary : colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Ionicons
                    name={completed ? 'checkmark-circle' : 'add-circle-outline'}
                    size={15}
                    color={completed ? '#FAF6EE' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.counterText,
                      { color: completed ? '#FAF6EE' : colors.primary },
                    ]}>
                    {currentCount} / {item.recommendedCount}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          selectedCategory === 'My Duas' ? (
            filteredMyDuas.length > 0 ? (
              <View style={{ gap: 12 }}>
                {filteredMyDuas.map((d) => (
                  <View
                    key={d.id}
                    style={[
                      styles.duaCard,
                      { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                    ]}>
                    <View style={styles.duaTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.duaCategory, { color: colors.gold }]}>
                          MY PERSONAL DUA
                        </Text>
                        <Text style={[styles.duaTitle, { color: colors.text }]}>
                          {d.title}
                        </Text>
                      </View>
                      <View style={styles.iconActions}>
                        <Pressable
                          onPress={() =>
                            setSharePayload({
                              title: d.title,
                              arabic: d.arabic,
                              translationEn: d.translation,
                              reference: 'Personal Dua • Salah App',
                            })
                          }
                          style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                          <Ionicons name="share-social-outline" size={16} color={colors.gold} />
                        </Pressable>
                        <Pressable
                          onPress={() => deleteCustomDua(d.id)}
                          style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                          <Ionicons name="trash-outline" size={16} color="#E06C75" />
                        </Pressable>
                      </View>
                    </View>
                    {d.arabic ? (
                      <Text style={[styles.duaArabic, { color: colors.primary }]}>
                        {d.arabic}
                      </Text>
                    ) : null}
                    {d.transliteration ? (
                      <Text style={[styles.duaTranslit, { color: colors.textSecondary }]}>
                        {d.transliteration}
                      </Text>
                    ) : null}
                    <Text style={[styles.duaTranslation, { color: colors.text }]}>
                      {d.translation}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="create-outline" size={38} color={colors.gold} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {t.noMyDuasTitle}
                </Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                  {t.noMyDuasSub}
                </Text>
                <Pressable
                  onPress={() => setAddModalOpen(true)}
                  style={[styles.emptyAddBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons name="add" size={16} color={colors.goldBright} />
                  <Text style={styles.addDuaPillText}>{t.addPersonalDua}</Text>
                </Pressable>
              </View>
            )
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="heart-outline" size={38} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No Duas found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {selectedCategory === 'Favorites'
                  ? 'Tap the heart icon on any Dua to save it here.'
                  : 'Try adjusting your search or category filter.'}
              </Text>
            </View>
          )
        }
      />
      <ShareCardModal
        visible={Boolean(sharePayload)}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      {/* Add Personal Dua Modal */}
      <Modal
        visible={addModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalOpen(false)}>
        <View style={styles.addModalBackdrop}>
          <View
            style={[
              styles.addModalCard,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <Text style={[styles.addModalTitle, { color: colors.text }]}>
              {t.addPersonalDua}
            </Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Title (e.g. Dua for Parents) *"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text },
              ]}
            />
            <TextInput
              value={newArabic}
              onChangeText={setNewArabic}
              placeholder="Arabic text (optional)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text, textAlign: 'right' },
              ]}
            />
            <TextInput
              value={newTranslit}
              onChangeText={setNewTranslit}
              placeholder="Transliteration (optional)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text },
              ]}
            />
            <TextInput
              value={newTranslation}
              onChangeText={setNewTranslation}
              placeholder="Meaning / Personal Prayer *"
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text, minHeight: 84, textAlignVertical: 'top' },
              ]}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                style={[styles.modalBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: colors.textSecondary }}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveCustomDua}
                disabled={!newTitle.trim() || !newTranslation.trim()}
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor:
                      newTitle.trim() && newTranslation.trim()
                        ? colors.primary
                        : colors.border,
                  },
                ]}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#FAF6EE' }}>
                  Save Dua
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 14,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  langHint: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  duaCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: 12,
    gap: 10,
  },
  duaTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  duaCategory: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1,
  },
  duaTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginTop: 2,
  },
  iconActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duaArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 24,
    lineHeight: 50,
    textAlign: 'right',
    marginTop: 10,
    paddingTop: 4,
    paddingHorizontal: 4,
  },
  duaTranslit: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  duaTranslation: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  duaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  refWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  refText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  counterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  counterText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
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
  addDuaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  addDuaPillText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    marginTop: 8,
  },
  addModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  addModalCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  addModalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginBottom: 2,
  },
  modalField: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 13,
  },
  modalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
});
