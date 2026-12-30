import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  HAJJ_DAYS,
  IHRAM_PROHIBITIONS,
  TALBIYAH_AND_DUAS,
  UMRAH_STEPS,
} from '@/src/data/hajjUmrah';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { HajjUmrahStep } from '@/src/types';

type GuideTab = 'umrah' | 'hajj' | 'duas';

export default function HajjUmrahScreen() {
  const { colors } = useAppTheme();
  const { isBn, t } = useAppStrings();
  const { settings } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();
  const [tab, setTab] = useState<GuideTab>('umrah');
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const showEn = settings.translationLanguage === 'en' || settings.translationLanguage === 'both';
  const showBn = settings.translationLanguage === 'bn' || settings.translationLanguage === 'both';
  const preferBn = showBn && !showEn;
  const bothLang = showEn && showBn;

  const stopOtherAudio = () => {
    stopAdhan();
    if (isPlaying) togglePlayPause();
  };

  const renderStepCard = (item: HajjUmrahStep) => {
    const speechId = `${tab}-${item.step}`;
    const speaking = activeSpeechId === speechId;

    return (
      <View
        key={item.step}
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={styles.cardHeader}>
          <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.stepNum, { color: colors.primary }]}>
              {item.step}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {preferBn ? item.titleBn : item.titleEn}
            </Text>
            {bothLang ? (
              <Text style={[styles.transTextBn, { color: colors.textMuted, fontSize: 12 }]}>
                {item.titleBn}
              </Text>
            ) : null}
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              {preferBn ? item.subtitleBn : item.subtitleEn}
            </Text>
          </View>
          <View style={[styles.rulingBadge, { backgroundColor: colors.goldSoft }]}>
            <Text style={[styles.rulingText, { color: colors.gold }]}>
              {preferBn ? item.rulingBn : item.rulingEn}
            </Text>
          </View>
        </View>

        <View style={styles.bullets}>
          {showEn
            ? item.detailsEn.map((line, i) => (
                <View key={`en-${i}`} style={styles.bulletRow}>
                  <View style={[styles.bulletDot, { backgroundColor: colors.gold }]} />
                  <Text style={[styles.bulletText, { color: colors.textSecondary, fontFamily: Fonts.regular }]}>
                    {line}
                  </Text>
                </View>
              ))
            : null}
          {showBn
            ? item.detailsBn.map((line, i) => (
                <View key={`bn-${i}`} style={styles.bulletRow}>
                  <View style={[styles.bulletDot, { backgroundColor: colors.gold }]} />
                  <Text style={[styles.bulletText, { color: colors.textSecondary, fontFamily: Fonts.bangla }]}>
                    {line}
                  </Text>
                </View>
              ))
            : null}
        </View>

        {item.dua ? (
          <View
            style={[
              styles.duaBox,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.goldBorder },
            ]}>
            <View style={styles.duaTopRow}>
              <Text style={[styles.duaLabel, { color: colors.gold }]}>
                {preferBn ? item.dua.titleBn : item.dua.titleEn}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Pressable
                  onPress={() =>
                    toggleSpeakText({
                      id: speechId,
                      text: item.dua!.arabic,
                      language: 'ar-SA',
                      onStartCallback: stopOtherAudio,
                    })
                  }
                  style={[
                    styles.miniBtn,
                    { backgroundColor: speaking ? colors.gold : colors.primarySoft },
                  ]}>
                  <Ionicons
                    name={speaking ? 'stop' : 'volume-high-outline'}
                    size={13}
                    color={speaking ? '#043528' : colors.primary}
                  />
                </Pressable>
                <Pressable
                  onPress={() =>
                    setSharePayload({
                      title: item.dua!.titleEn,
                      arabic: item.dua!.arabic,
                      translationEn: item.dua!.translationEn,
                      translationBn: item.dua!.translationBn,
                      reference: `Umrah & Hajj Guide • ${item.titleEn}`,
                    })
                  }
                  style={[styles.miniBtn, { backgroundColor: colors.surface }]}>
                  <Ionicons name="share-social-outline" size={13} color={colors.gold} />
                </Pressable>
              </View>
            </View>
            <Text style={[styles.arabicText, { color: colors.text }]}>
              {item.dua.arabic}
            </Text>
            <Text style={[styles.translitText, { color: colors.primary }]}>
              {item.dua.transliteration}
            </Text>
            {showEn ? (
              <Text style={[styles.transText, { color: colors.textSecondary }]}>
                {item.dua.translationEn}
              </Text>
            ) : null}
            {showBn ? (
              <Text style={[styles.transTextBn, { color: colors.textSecondary }]}>
                {item.dua.translationBn}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    );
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
            {t.umrahHajj}
          </Text>
          <Text style={[styles.navSub, { color: colors.textMuted }]}>
            {t.umrahHajjSub}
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
          <IslamicPattern color="#F2D67B" opacity={0.11} size={50} />
          <Text style={styles.bannerEyebrow}>HARAMAIN PILGRIMAGE GUIDE</Text>
          <Text style={styles.bannerTitle}>
            {isBn ? 'উমরাহ ও হজ্জ গাইড' : 'Umrah & Hajj Guide'}
          </Text>
          <Text style={styles.bannerSub}>
            {isBn
              ? 'ইহরাম, তাওয়াফ, সাঈ, আরাফাহ ও দোয়াসহ সহজ ধাপে ধাপে নির্দেশিকা'
              : 'Complete step-by-step rituals, rulings & authentic Duas'}
          </Text>
        </LinearGradient>

        <View
          style={[
            styles.segWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {(
            [
              { key: 'umrah', label: isBn ? 'উমরাহ (৬ ধাপ)' : 'Umrah (6)' },
              { key: 'hajj', label: isBn ? 'হজ্জ (৬ দিন)' : 'Hajj (6 Days)' },
              { key: 'duas', label: isBn ? 'তালবিয়া ও দোয়া' : 'Talbiyah & Duas' },
            ] as { key: GuideTab; label: string }[]
          ).map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  stopSpeaking().catch(() => {});
                  setTab(item.key);
                }}
                style={[
                  styles.segBtn,
                  active && { backgroundColor: colors.primary },
                ]}>
                <Text
                  style={{
                    fontFamily: Fonts.semiBold,
                    fontSize: 12,
                    color: active ? '#FAF6EE' : colors.textSecondary,
                  }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'umrah' ? UMRAH_STEPS.map(renderStepCard) : null}
        {tab === 'hajj' ? HAJJ_DAYS.map(renderStepCard) : null}

        {tab === 'duas' ? (
          <View style={{ gap: 12 }}>
            {TALBIYAH_AND_DUAS.map((d) => {
              const speaking = activeSpeechId === d.id;
              return (
                <View
                  key={d.id}
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                  ]}>
                  <View style={styles.duaTopRow}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      {preferBn ? d.titleBn : d.titleEn}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Pressable
                        onPress={() =>
                          toggleSpeakText({
                            id: d.id,
                            text: d.arabic,
                            language: 'ar-SA',
                            onStartCallback: stopOtherAudio,
                          })
                        }
                        style={[
                          styles.miniBtn,
                          { backgroundColor: speaking ? colors.gold : colors.primarySoft },
                        ]}>
                        <Ionicons
                          name={speaking ? 'stop' : 'volume-high-outline'}
                          size={14}
                          color={speaking ? '#043528' : colors.primary}
                        />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setSharePayload({
                            title: d.titleEn,
                            arabic: d.arabic,
                            translationEn: d.translationEn,
                            translationBn: d.translationBn,
                            reference: 'Umrah & Hajj Essentials',
                          })
                        }
                        style={[styles.miniBtn, { backgroundColor: colors.surfaceElevated }]}>
                        <Ionicons name="share-social-outline" size={14} color={colors.gold} />
                      </Pressable>
                    </View>
                  </View>
                  <Text style={[styles.arabicText, { color: colors.text }]}>{d.arabic}</Text>
                  <Text style={[styles.translitText, { color: colors.primary }]}>
                    {d.transliteration}
                  </Text>
                  {showEn ? (
                    <Text style={[styles.transText, { color: colors.textSecondary }]}>
                      {d.translationEn}
                    </Text>
                  ) : null}
                  {showBn ? (
                    <Text style={[styles.transTextBn, { color: colors.textSecondary }]}>
                      {d.translationBn}
                    </Text>
                  ) : null}
                </View>
              );
            })}

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {preferBn ? 'ইহরাম অবস্থায় নিষিদ্ধ কাজসমূহ' : 'Key Prohibitions During Ihram'}
              </Text>
              <View style={styles.bullets}>
                {IHRAM_PROHIBITIONS.map((p, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <Ionicons name="close-circle-outline" size={15} color="#E06C75" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1, gap: 2 }}>
                      {showEn ? (
                        <Text style={[styles.bulletText, { color: colors.textSecondary, fontFamily: Fonts.regular }]}>
                          {p.en}
                        </Text>
                      ) : null}
                      {showBn ? (
                        <Text style={[styles.bulletText, { color: colors.textSecondary, fontFamily: Fonts.bangla }]}>
                          {p.bn}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ) : null}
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
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 32,
    gap: 12,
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
  segWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  cardSub: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
  },
  rulingBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  rulingText: {
    fontFamily: Fonts.bold,
    fontSize: 10.5,
  },
  bullets: {
    gap: 7,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  duaBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  duaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  duaLabel: {
    fontFamily: Fonts.bold,
    fontSize: 11.5,
    flex: 1,
  },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arabicText: {
    fontFamily: Fonts.arabicBold,
    fontSize: 21,
    textAlign: 'right',
    lineHeight: 36,
  },
  translitText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    fontStyle: 'italic',
  },
  transText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
  },
  transTextBn: {
    fontFamily: Fonts.bangla,
    fontSize: 12.5,
    lineHeight: 20,
  },
});
