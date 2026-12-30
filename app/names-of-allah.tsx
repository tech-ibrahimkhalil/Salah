import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { StarMedallion } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { NAMES_OF_ALLAH } from '@/src/data/namesOfAllah';
import { normalizeArabicForSearch } from '@/src/services/quranService';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export default function NamesOfAllahScreen() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const [query, setQuery] = useState('');
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    if (!q) return NAMES_OF_ALLAH;
    const normAr = normalizeArabicForSearch(trimmed);
    const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
    return NAMES_OF_ALLAH.filter(
      (n) =>
        String(n.number).includes(q) ||
        n.transliteration.toLowerCase().includes(q) ||
        n.transliterationBn.includes(trimmed) ||
        n.meaningEn.toLowerCase().includes(q) ||
        n.meaningBn.includes(trimmed) ||
        (hasArabic ? normalizeArabicForSearch(n.arabic).includes(normAr) : n.arabic.includes(trimmed))
    );
  }, [query]);

  const handleListen = (number: number, arabic: string) => {
    toggleSpeakText({
      id: `name-${number}`,
      text: arabic,
      language: 'ar-SA',
      rate: 0.78,
      onStartCallback: () => {
        stopAdhan();
        if (isPlaying) togglePlayPause();
      },
    });
  };

  return (
    <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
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
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            99 Names of Allah
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]}>
            Asma-ul-Husna • أسماء الله الحسنى
          </Text>
        </View>
        <LanguageTogglePill compact />
      </View>

      <View style={styles.searchOuter}>
        <View
          style={[
            styles.searchWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Ionicons name="search" size={17} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by number, name or meaning..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={17} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const speaking = activeSpeechId === `name-${item.number}`;
          return (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: speaking ? colors.gold : colors.border,
                },
              ]}>
              <View style={styles.topRow}>
                <StarMedallion
                  label={item.number}
                  size={38}
                  strokeColor={speaking ? colors.gold : colors.primary}
                  fillColor={speaking ? colors.goldSoft : colors.primarySoft}
                  textColor={speaking ? colors.gold : colors.primary}
                />

                <View style={{ flex: 1 }}>
                  <Text style={[styles.nameAr, { color: colors.gold }]}>
                    {item.arabic}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleListen(item.number, item.arabic)}
                  style={[
                    styles.audioBtn,
                    { backgroundColor: speaking ? colors.gold : colors.primarySoft },
                  ]}>
                  <Ionicons
                    name={speaking ? 'stop' : 'volume-high-outline'}
                    size={16}
                    color={speaking ? '#043528' : colors.primary}
                  />
                </Pressable>
              </View>

              {showEn ? (
                <View style={styles.textBlock}>
                  <Text style={[styles.titleEn, { color: colors.text }]}>
                    {item.transliteration} — {item.meaningEn}
                  </Text>
                  <Text style={[styles.refEn, { color: colors.textMuted }]}>
                    {item.reflectionEn}
                  </Text>
                </View>
              ) : null}

              {showBn ? (
                <View style={styles.textBlock}>
                  <Text style={[styles.titleBn, { color: colors.text }]}>
                    {item.transliterationBn} — {item.meaningBn}
                  </Text>
                  <Text style={[styles.refBn, { color: colors.textMuted }]}>
                    {item.reflectionBn}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="sparkles-outline" size={32} color={colors.textMuted} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {showBn && !showEn ? 'কোনো নাম পাওয়া যায়নি।' : 'No matching names found.'}
            </Text>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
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
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  headerSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  searchOuter: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 6,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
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
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 6,
    paddingBottom: 30,
    gap: 10,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 28,
    textAlign: 'center',
  },
  audioBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: 2,
  },
  titleEn: {
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  refEn: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  titleBn: {
    fontFamily: Fonts.banglaBold,
    fontSize: 14,
  },
  refBn: {
    fontFamily: Fonts.bangla,
    fontSize: 12,
    lineHeight: 18,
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
