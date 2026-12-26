import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern, StarMedallion } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { SIX_KALIMAS } from '@/src/data/kalimas';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export default function KalimasScreen() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { isBn } = useAppStrings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [copiedNum, setCopiedNum] = useState<number | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const handleCopy = async (k: (typeof SIX_KALIMAS)[number]) => {
    const text = [
      `${k.number}. ${k.titleEn} (${k.titleBn})`,
      k.arabic,
      showEn ? k.transliterationEn : '',
      showBn ? k.transliterationBn : '',
      showEn ? k.translationEn : '',
      showBn ? k.translationBn : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await Clipboard.setStringAsync(text);
      setCopiedNum(k.number);
      setTimeout(() => setCopiedNum((prev) => (prev === k.number ? null : prev)), 1500);
    } catch {}
  };

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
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
            {isBn ? '৬ কালিমা' : 'Six Kalimas'}
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
            {isBn ? 'আরবি, উচ্চারণ, অর্থ ও অডিও' : 'Arabic, pronunciation & audio'}
          </Text>
        </View>

        <LanguageTogglePill compact />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}>
          <IslamicPattern color="#F2D67B" opacity={0.11} size={48} />
          <Text style={styles.bannerEyebrow}>
            {isBn ? 'ঈমানের মূল স্তম্ভ' : 'FOUNDATIONS OF FAITH'}
          </Text>
          <Text style={styles.bannerTitle}>
            {isBn ? 'ইসলামের ৬ কালিমা' : 'The 6 Kalimas of Islam'}
          </Text>
          <Text style={styles.bannerSub}>
            {isBn
              ? 'তাইয়্যেবা, শাহাদাত, তামজীদ, তাওহীদ, ইস্তিগফার ও রদ্দে কুফর'
              : 'Tayyibah, Shahadat, Tamjeed, Tawheed, Istighfar & Radde Kufr'}
          </Text>
        </LinearGradient>

        {SIX_KALIMAS.map((k) => {
          const speechId = `kalima-${k.number}`;
          const speaking = activeSpeechId === speechId;
          return (
            <View
              key={k.number}
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={styles.cardHeader}>
                <StarMedallion
                  label={k.number}
                  size={36}
                  strokeColor={colors.gold}
                  fillColor={colors.goldSoft}
                  textColor={colors.gold}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {showBn && !showEn ? k.titleBn : k.titleEn}
                  </Text>
                  <Text style={[styles.cardSub, { color: colors.textMuted }]}>
                    {showBn && !showEn
                      ? k.meaningLabelBn
                      : lang === 'both'
                      ? `${k.titleBn} • ${k.meaningLabelEn}`
                      : k.meaningLabelEn}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() =>
                      toggleSpeakText({
                        id: speechId,
                        text: k.arabic,
                        language: 'ar-SA',
                        rate: 0.8,
                        onStartCallback: () => {
                          stopAdhan();
                          if (isPlaying) togglePlayPause();
                        },
                      })
                    }
                    style={[
                      styles.actionBtn,
                      { backgroundColor: speaking ? colors.primary : colors.primarySoft },
                    ]}>
                    <Ionicons
                      name={speaking ? 'stop' : 'volume-high-outline'}
                      size={16}
                      color={speaking ? '#F2D67B' : colors.primary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => handleCopy(k)}
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons
                      name={copiedNum === k.number ? 'checkmark' : 'copy-outline'}
                      size={15}
                      color={copiedNum === k.number ? colors.success : colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setSharePayload({
                        title: k.titleEn,
                        arabic: k.arabic,
                        translationEn: k.translationEn,
                        translationBn: k.translationBn,
                        reference: `Kalima ${k.number} • ${k.meaningLabelEn}`,
                      })
                    }
                    style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons name="share-social-outline" size={15} color={colors.gold} />
                  </Pressable>
                </View>
              </View>

              <Text style={[styles.arabicText, { color: colors.text }]}>{k.arabic}</Text>

              <View style={styles.block}>
                {showEn ? (
                  <Text style={[styles.translitEn, { color: colors.gold }]}>
                    {k.transliterationEn}
                  </Text>
                ) : null}
                {showBn ? (
                  <Text style={[styles.translitBn, { color: colors.gold }]}>
                    {k.transliterationBn}
                  </Text>
                ) : null}
              </View>

              <View style={styles.block}>
                {showEn ? (
                  <Text style={[styles.translationEn, { color: colors.textSecondary }]}>
                    {k.translationEn}
                  </Text>
                ) : null}
                {showBn ? (
                  <Text style={[styles.translationBn, { color: colors.textSecondary }]}>
                    {k.translationBn}
                  </Text>
                ) : null}
              </View>

              <View
                style={[
                  styles.notePill,
                  { backgroundColor: colors.primarySoft, borderColor: colors.borderSubtle },
                ]}>
                <Ionicons name="sparkles-outline" size={13} color={colors.primary} />
                <Text
                  style={[
                    styles.noteText,
                    {
                      color: colors.text,
                      fontFamily: showBn && !showEn ? Fonts.bangla : Fonts.medium,
                    },
                  ]}>
                  {showBn && !showEn ? k.significanceBn : k.significanceEn}
                </Text>
              </View>
            </View>
          );
        })}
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
    gap: 12,
  },
  banner: {
    borderRadius: 22,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.4)',
  },
  bannerEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  bannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: '#FAF6EE',
    marginTop: 4,
  },
  bannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.82)',
    marginTop: 4,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  cardSub: { fontFamily: Fonts.medium, fontSize: 11.5, marginTop: 1 },
  actions: { flexDirection: 'row', gap: 5 },
  actionBtn: {
    width: 31,
    height: 31,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicText: {
    fontFamily: Fonts.arabic,
    fontSize: 24,
    lineHeight: 46,
    textAlign: 'right',
  },
  block: { gap: 4 },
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
  notePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  noteText: { flex: 1, fontSize: 12, lineHeight: 17 },
});
