import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { MiniAudioPlayer } from '@/src/components/MiniAudioPlayer';
import { SalahPostureSvg } from '@/src/components/SalahPostureSvg';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { PROPHETIC_ROUTINE } from '@/src/data/propheticRoutine';
import { PURITY_GUIDE } from '@/src/data/purityGuide';
import {
  FORBIDDEN_TIMES,
  PRE_SALAH_RULES,
  RAKAT_WALKTHROUGHS,
  SALAH_RAKAT_CHART,
  SALAH_STEPS,
  SPECIAL_PRAYERS,
  WHEN_TO_RECITE_MAP,
} from '@/src/data/salahGuide';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

type GuideSection = 'purity' | 'rakats' | 'steps' | 'special' | 'sunnah';

export default function SalahGuideScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { playSurah, stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  const [activeSection, setActiveSection] = useState<GuideSection>(
    section === 'purity' ||
      section === 'steps' ||
      section === 'special' ||
      section === 'sunnah'
      ? section
      : 'rakats'
  );
  const [selectedPurityId, setSelectedPurityId] = useState<'wudu' | 'ghusl' | 'tayammum'>('wudu');
  const [selectedRakatId, setSelectedRakatId] = useState(RAKAT_WALKTHROUGHS[0].id);
  const [expandedSpecialId, setExpandedSpecialId] = useState<string>('jumuah');
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  useEffect(() => {
    if (
      section === 'purity' ||
      section === 'rakats' ||
      section === 'steps' ||
      section === 'special' ||
      section === 'sunnah'
    ) {
      setActiveSection(section);
    }
  }, [section]);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const handleListen = (id: string, text: string, language: 'ar-SA' | 'bn-BD' | 'en-US' = 'ar-SA') => {
    toggleSpeakText({
      id,
      text,
      language,
      rate: language === 'ar-SA' ? 0.82 : 0.92,
      onStartCallback: () => {
        stopAdhan();
        if (isPlaying) togglePlayPause();
      },
    });
  };

  const selectedWalkthrough =
    RAKAT_WALKTHROUGHS.find((r) => r.id === selectedRakatId) ?? RAKAT_WALKTHROUGHS[0];

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
      {/* Sticky Top Header */}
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
            Salah Guide
          </Text>
          <Text
            style={[
              styles.headerSub,
              {
                color: colors.textMuted,
                fontFamily: showBn && !showEn ? Fonts.bangla : Fonts.regular,
              },
            ]}
            numberOfLines={1}>
            {showBn && !showEn ? 'নামাজের নিয়ম ও নবীজীর ﷺ আমল' : 'Rules, postures & Sunnah'}
          </Text>
        </View>

        <LanguageTogglePill compact />
      </View>

      {/* 5-Tab Horizontal Scrollable Section Bar */}
      <View
        style={[
          { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle, borderBottomWidth: 1 },
        ]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 8, gap: 6 }}>
          {(
            [
              { key: 'purity', labelEn: 'Purity', labelBn: 'অযু-গোসল', icon: 'water-outline' },
              { key: 'rakats', labelEn: 'Rakats', labelBn: 'রাকাত', icon: 'grid-outline' },
              { key: 'steps', labelEn: 'How to Pray', labelBn: 'নিয়ম', icon: 'walk-outline' },
              { key: 'special', labelEn: 'Special', labelBn: 'বিশেষ', icon: 'star-outline' },
              { key: 'sunnah', labelEn: 'Prophet ﷺ', labelBn: 'নবীজী ﷺ', icon: 'sunny-outline' },
            ] as {
              key: GuideSection;
              labelEn: string;
              labelBn: string;
              icon: React.ComponentProps<typeof Ionicons>['name'];
            }[]
          ).map((tab) => {
            const active = activeSection === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  stopSpeaking().catch(() => {});
                  setActiveSection(tab.key);
                }}
                style={[
                  styles.secTab,
                  active && { backgroundColor: colors.primary },
                ]}>
                <Ionicons
                  name={tab.icon}
                  size={13}
                  color={active ? '#F2D67B' : colors.textMuted}
                />
                <Text
                  style={[
                    styles.secTabText,
                    {
                      color: active ? '#FAF6EE' : colors.textSecondary,
                      fontFamily:
                        showBn && !showEn ? Fonts.banglaSemiBold : Fonts.semiBold,
                    },
                  ]}>
                  {showBn && !showEn ? tab.labelBn : tab.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* ================= PURITY TAB (WUDU / GHUSL / TAYAMMUM) ================= */}
        {activeSection === 'purity' ? (() => {
          const purity =
            PURITY_GUIDE.find((p) => p.id === selectedPurityId) ?? PURITY_GUIDE[0];
          return (
            <View style={styles.stack}>
              <LinearGradient
                colors={colors.heroGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.introBanner}>
                <IslamicPattern color="#F2D67B" opacity={0.1} size={48} />
                <Text style={styles.bannerEyebrow}>
                  {showBn && !showEn ? 'পবিত্রতা গাইড' : 'TAHARAH & PURIFICATION'}
                </Text>
                <Text
                  style={[
                    styles.bannerTitle,
                    showBn && !showEn && { fontFamily: Fonts.banglaBold },
                  ]}>
                  {showBn && !showEn ? purity.titleBn : purity.titleEn}
                </Text>
                <Text style={styles.bannerSub}>
                  {showBn && !showEn ? purity.summaryBn : purity.summaryEn}
                </Text>
              </LinearGradient>

              {/* 3 Sub-Pills: Wudu | Ghusl | Tayammum */}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {PURITY_GUIDE.map((item) => {
                  const active = item.id === selectedPurityId;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setSelectedPurityId(item.id)}
                      style={[
                        {
                          flex: 1,
                          paddingVertical: 10,
                          borderRadius: Radii.lg,
                          borderWidth: 1,
                          alignItems: 'center',
                          backgroundColor: active ? colors.primary : colors.surface,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}>
                      <Text
                        style={{
                          fontFamily: showBn && !showEn ? Fonts.banglaSemiBold : Fonts.semiBold,
                          fontSize: 12.5,
                          color: active ? '#FAF6EE' : colors.textSecondary,
                        }}>
                        {showBn && !showEn
                          ? item.id === 'wudu'
                            ? 'অযু'
                            : item.id === 'ghusl'
                            ? 'গোসল'
                            : 'তায়াম্মুম'
                          : item.id === 'wudu'
                          ? 'Wudu'
                          : item.id === 'ghusl'
                          ? 'Ghusl'
                          : 'Tayammum'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Fard Summary Card */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                ]}>
                <Text style={[styles.cardTitle, { color: colors.gold, marginBottom: 6 }]}>
                  {showBn && !showEn ? purity.fardTitleBn : purity.fardTitleEn}
                </Text>
                {showEn
                  ? purity.fardItemsEn.map((line, i) => (
                      <Text
                        key={`en-${i}`}
                        style={[styles.bodyEn, { color: colors.text, marginBottom: 4 }]}>
                        {i + 1}. {line}
                      </Text>
                    ))
                  : null}
                {showBn
                  ? purity.fardItemsBn.map((line, i) => (
                      <Text
                        key={`bn-${i}`}
                        style={[styles.bodyBn, { color: lang === 'both' ? colors.textSecondary : colors.text, marginBottom: 4 }]}>
                        {i + 1}. {line}
                      </Text>
                    ))
                  : null}
              </View>

              {/* Step-by-Step Cards */}
              {purity.steps.map((st) => {
                const speechKey = `purity-${purity.id}-${st.step}`;
                const speaking = activeSpeechId === speechKey;
                return (
                  <View
                    key={st.step}
                    style={[
                      styles.card,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: colors.primarySoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: colors.primary }}>
                          {st.step}
                        </Text>
                      </View>
                      <Text style={[styles.cardTitle, { color: colors.text, flex: 1 }]}>
                        {showBn && !showEn ? st.titleBn : st.titleEn}
                      </Text>
                    </View>
                    {showEn ? (
                      <Text style={[styles.bodyEn, { color: colors.textSecondary, marginTop: 6 }]}>
                        {st.detailEn}
                      </Text>
                    ) : null}
                    {showBn ? (
                      <Text style={[styles.bodyBn, { color: colors.textSecondary, marginTop: 4 }]}>
                        {st.detailBn}
                      </Text>
                    ) : null}

                    {st.dua ? (
                      <View
                        style={[
                          styles.duaHighlightBox,
                          { backgroundColor: colors.primarySoft, borderColor: colors.border },
                        ]}>
                        <View style={styles.duaHighlightTop}>
                          <Text style={[styles.itemTitleEn, { color: colors.primary, flex: 1 }]}>
                            {showBn && !showEn ? 'দুআ' : 'Dua'}
                          </Text>
                          <Pressable
                            onPress={() => handleListen(speechKey, st.dua!.arabic, 'ar-SA')}
                            style={[styles.listenBtn, { backgroundColor: colors.primary }]}>
                            <Ionicons
                              name={speaking ? 'stop' : 'volume-high'}
                              size={13}
                              color="#FAF6EE"
                            />
                            <Text style={styles.listenBtnText}>
                              {speaking ? 'Stop' : 'Audio'}
                            </Text>
                          </Pressable>
                        </View>
                        <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                          {st.dua.arabic}
                        </Text>
                        {showEn ? (
                          <Text style={[styles.bodyEn, { color: colors.text }]}>
                            {st.dua.transliterationEn} — {st.dua.translationEn}
                          </Text>
                        ) : null}
                        {showBn ? (
                          <Text style={[styles.bodyBn, { color: colors.text }]}>
                            {st.dua.transliterationBn} — {st.dua.translationBn}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}

              {/* Extra Nullifiers Card (Wudu) */}
              {purity.extraTitleEn && purity.extraItemsEn && purity.extraItemsBn ? (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.danger },
                  ]}>
                  <Text style={[styles.cardTitle, { color: colors.danger, marginBottom: 6 }]}>
                    {showBn && !showEn ? purity.extraTitleBn : purity.extraTitleEn}
                  </Text>
                  {showEn
                    ? purity.extraItemsEn.map((line, i) => (
                        <Text
                          key={`en-${i}`}
                          style={[styles.bodyEn, { color: colors.textSecondary, marginBottom: 4 }]}>
                          • {line}
                        </Text>
                      ))
                    : null}
                  {showBn
                    ? purity.extraItemsBn.map((line, i) => (
                        <Text
                          key={`bn-${i}`}
                          style={[styles.bodyBn, { color: lang === 'both' ? colors.textMuted : colors.textSecondary, marginBottom: 4 }]}>
                          • {line}
                        </Text>
                      ))
                    : null}
                </View>
              ) : null}
            </View>
          );
        })() : null}

        {/* ================= RAKATS TAB ================= */}
        {activeSection === 'rakats' ? (
          <View style={styles.stack}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.introBanner}>
              <IslamicPattern color="#F2D67B" opacity={0.1} size={48} />
              <Text style={styles.bannerEyebrow}>
                {showBn && !showEn ? 'দৈনিক নামাজের রাকাত ছক' : 'COMPLETE RAKAT CHART'}
              </Text>
              <Text
                style={[
                  styles.bannerTitle,
                  showBn && !showEn && { fontFamily: Fonts.banglaBold },
                ]}>
                {showBn && !showEn
                  ? 'কোন ওয়াক্তে কত রাকাত নামাজ'
                  : 'Daily Rakat Breakdown'}
              </Text>
              <Text style={styles.bannerSub}>
                {showBn && !showEn
                  ? 'ফরজ, সুন্নাতে মুয়াক্কাদাহ, গায়রে মুয়াক্কাদাহ, ওয়াজিব ও নফল'
                  : 'Fard, Sunnat-e-Muakkadah, Ghayr-Muakkadah, Wajib & Nafl'}
              </Text>
            </LinearGradient>

            {SALAH_RAKAT_CHART.map((row) => (
              <View
                key={row.key}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <View style={styles.rakatHeader}>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>
                        {showBn && !showEn ? row.nameBn : row.nameEn}
                      </Text>
                      {lang === 'both' ? (
                        <Text style={[styles.bnInline, { color: colors.textMuted }]}>
                          ({row.nameBn})
                        </Text>
                      ) : null}
                      <Text style={[styles.arabicLabel, { color: colors.gold }]}>
                        {row.arabic}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.totalPill, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.totalText, { color: colors.primary }]}>
                      {row.totalLabel}
                    </Text>
                  </View>
                </View>

                <View style={styles.badgesGrid}>
                  <View style={[styles.miniStat, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.miniLbl, { color: colors.textMuted }]}>
                      {showBn && !showEn ? 'আগে' : lang === 'both' ? 'Before (আগে)' : 'Before'}
                    </Text>
                    <Text style={[styles.miniVal, { color: colors.text }]}>{row.sunnatBefore}</Text>
                  </View>
                  <View style={[styles.miniStat, { backgroundColor: colors.primarySoft, borderColor: colors.primary, borderWidth: 1 }]}>
                    <Text style={[styles.miniLbl, { color: colors.primary }]}>
                      {showBn && !showEn ? 'ফরজ' : lang === 'both' ? 'Fard (ফরজ)' : 'Fard'}
                    </Text>
                    <Text style={[styles.miniVal, { color: colors.primary }]}>{row.fard}</Text>
                  </View>
                  <View style={[styles.miniStat, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.miniLbl, { color: colors.textMuted }]}>
                      {showBn && !showEn ? 'পরে' : 'After'}
                    </Text>
                    <Text style={[styles.miniVal, { color: colors.text }]}>{row.sunnatAfter}</Text>
                  </View>
                  {row.wajib !== '—' ? (
                    <View style={[styles.miniStat, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder, borderWidth: 1 }]}>
                      <Text style={[styles.miniLbl, { color: colors.gold }]}>
                        {showBn && !showEn ? 'ওয়াজিব' : lang === 'both' ? 'Wajib (ওয়াজিব)' : 'Wajib'}
                      </Text>
                      <Text style={[styles.miniVal, { color: colors.text }]}>{row.wajib}</Text>
                    </View>
                  ) : null}
                  {row.nafl !== '—' ? (
                    <View style={[styles.miniStat, { backgroundColor: colors.surfaceElevated }]}>
                      <Text style={[styles.miniLbl, { color: colors.textMuted }]}>
                        {showBn && !showEn ? 'নফল' : lang === 'both' ? 'Nafl (নফল)' : 'Nafl'}
                      </Text>
                      <Text style={[styles.miniVal, { color: colors.text }]}>{row.nafl}</Text>
                    </View>
                  ) : null}
                </View>

                {showEn ? (
                  <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>{row.noteEn}</Text>
                ) : null}
                {showBn ? (
                  <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>{row.noteBn}</Text>
                ) : null}
              </View>
            ))}

            {/* Forbidden / Makruh Times */}
            <Text style={[styles.groupTitle, { color: colors.danger }]}>
              {showBn && !showEn ? 'নিষিদ্ধ সময় (নফল নামাজ নয়)' : 'Forbidden / Makruh Prayer Times'}
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.danger },
              ]}>
              {FORBIDDEN_TIMES.map((ft, idx) => (
                <View
                  key={ft.titleEn}
                  style={[
                    styles.listItem,
                    idx < FORBIDDEN_TIMES.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}>
                  <Ionicons name="ban-outline" size={16} color={colors.danger} />
                  <View style={{ flex: 1, gap: 2 }}>
                    {showEn ? (
                      <>
                        <Text style={[styles.itemTitleEn, { color: colors.text }]}>{ft.titleEn}</Text>
                        <Text style={[styles.bodyEn, { color: colors.textMuted }]}>{ft.descEn}</Text>
                      </>
                    ) : null}
                    {showBn ? (
                      <>
                        <Text style={[styles.itemTitleBn, { color: colors.text }]}>{ft.titleBn}</Text>
                        <Text style={[styles.bodyBn, { color: colors.textMuted }]}>{ft.descBn}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            {/* When to Recite Which Dua */}
            <Text style={[styles.groupTitle, { color: colors.text }]}>
              {showBn && !showEn ? 'কোন সময়ে কোন দুআ পড়তে হয়' : 'When to Recite Which Dua'}
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              {WHEN_TO_RECITE_MAP.map((m, idx) => (
                <View
                  key={m.occasionEn}
                  style={[
                    styles.listItem,
                    idx < WHEN_TO_RECITE_MAP.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}>
                  <Ionicons name="sparkles-outline" size={15} color={colors.gold} />
                  <View style={{ flex: 1, gap: 2 }}>
                    {showEn ? (
                      <>
                        <Text style={[styles.itemTitleEn, { color: colors.primary }]}>{m.occasionEn}</Text>
                        <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>{m.duaEn}</Text>
                      </>
                    ) : null}
                    {showBn ? (
                      <>
                        <Text style={[styles.itemTitleBn, { color: colors.primary }]}>{m.occasionBn}</Text>
                        <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>{m.duaBn}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* ================= STEP-BY-STEP HOW TO PRAY TAB ================= */}
        {activeSection === 'steps' ? (
          <View style={styles.stack}>
            {/* Pre-Salah Rules */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.goldBorder },
              ]}>
              <Text style={[styles.cardTitle, { color: colors.primary }]}>
                {showBn && !showEn ? 'ওযুর ৪ ফরজ ও নামাজের শর্ত' : 'Wudu (4 Fard) & Pre-Salah Conditions'}
              </Text>
              {(showEn ? PRE_SALAH_RULES.wuduFardEn : PRE_SALAH_RULES.wuduFardBn).map((line, i) => (
                <Text
                  key={i}
                  style={[
                    showEn ? styles.bodyEn : styles.bodyBn,
                    { color: colors.textSecondary },
                  ]}>
                  {i + 1}. {line}
                </Text>
              ))}
              {lang === 'both'
                ? PRE_SALAH_RULES.wuduFardBn.map((line, i) => (
                    <Text key={`bn-${i}`} style={[styles.bodyBn, { color: colors.textMuted }]}>
                      {i + 1}. {line}
                    </Text>
                  ))
                : null}

              <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />
              <Text style={[styles.itemTitleEn, { color: colors.gold }]}>
                {showBn && !showEn ? 'নামাজের ৬ শর্ত:' : '6 Essential Conditions:'}
              </Text>
              {showEn
                ? PRE_SALAH_RULES.conditionsEn.map((c, i) => (
                    <Text key={`cen-${i}`} style={[styles.bodyEn, { color: colors.textSecondary }]}>
                      • {c}
                    </Text>
                  ))
                : null}
              {showBn
                ? PRE_SALAH_RULES.conditionsBn.map((c, i) => (
                    <Text
                      key={`cbn-${i}`}
                      style={[styles.bodyBn, { color: lang === 'both' ? colors.textMuted : colors.textSecondary }]}>
                      • {c}
                    </Text>
                  ))
                : null}
            </View>

            {/* Rakat-by-Rakat Interactive Selector */}
            <Text style={[styles.groupTitle, { color: colors.text }]}>
              {showBn && !showEn
                ? 'কোন রাকাতে কী পড়বেন (২ / ৩ / বিতর / ৪)'
                : 'What to Recite in Each Rakat'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {RAKAT_WALKTHROUGHS.map((rw) => {
                const active = rw.id === selectedWalkthrough.id;
                return (
                  <Pressable
                    key={rw.id}
                    onPress={() => setSelectedRakatId(rw.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text
                      style={{
                        color: active ? '#FAF6EE' : colors.textSecondary,
                        fontFamily: showBn && !showEn ? Fonts.banglaSemiBold : Fonts.semiBold,
                        fontSize: 12,
                      }}>
                      {showBn && !showEn ? rw.labelBn : rw.labelEn}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              {showEn ? (
                <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>
                  {selectedWalkthrough.summaryEn}
                </Text>
              ) : null}
              {showBn ? (
                <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>
                  {selectedWalkthrough.summaryBn}
                </Text>
              ) : null}

              {selectedWalkthrough.rakats.map((rk) => (
                <View
                  key={rk.rakatNum}
                  style={[
                    styles.rakatStepBox,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                  ]}>
                  <View style={[styles.numBadge, { backgroundColor: colors.primary }]}>
                    <Text style={styles.numBadgeText}>{rk.rakatNum}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={[styles.itemTitleEn, { color: colors.primary }]}>
                      {showBn && !showEn ? rk.titleBn : rk.titleEn}
                    </Text>
                    {showEn ? (
                      <>
                        <View style={styles.seqWrap}>
                          {rk.reciteEn.split('→').map((part, idx, arr) => (
                            <React.Fragment key={idx}>
                              <View
                                style={[
                                  styles.seqChip,
                                  {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                  },
                                ]}>
                                <Text style={[styles.seqChipTextEn, { color: colors.text }]}>
                                  {part.trim()}
                                </Text>
                              </View>
                              {idx < arr.length - 1 ? (
                                <Ionicons
                                  name="chevron-forward"
                                  size={12}
                                  color={colors.gold}
                                />
                              ) : null}
                            </React.Fragment>
                          ))}
                        </View>
                        <View style={styles.endingRow}>
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={14}
                            color={colors.primary}
                            style={{ marginTop: 2 }}
                          />
                          <Text style={[styles.bodyEn, { color: colors.textMuted, flex: 1 }]}>
                            {rk.endingEn.replace(/→/g, ', ')}
                          </Text>
                        </View>
                      </>
                    ) : null}
                    {showBn ? (
                      <>
                        <View style={styles.seqWrap}>
                          {rk.reciteBn.split('→').map((part, idx, arr) => (
                            <React.Fragment key={idx}>
                              <View
                                style={[
                                  styles.seqChip,
                                  {
                                    backgroundColor: colors.surface,
                                    borderColor: colors.border,
                                  },
                                ]}>
                                <Text style={[styles.seqChipTextBn, { color: colors.text }]}>
                                  {part.trim()}
                                </Text>
                              </View>
                              {idx < arr.length - 1 ? (
                                <Ionicons
                                  name="chevron-forward"
                                  size={12}
                                  color={colors.gold}
                                />
                              ) : null}
                            </React.Fragment>
                          ))}
                        </View>
                        <View style={styles.endingRow}>
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={14}
                            color={colors.primary}
                            style={{ marginTop: 3 }}
                          />
                          <Text style={[styles.bodyBn, { color: colors.textMuted, flex: 1 }]}>
                            {rk.endingBn.replace(/→/g, ', ')}
                          </Text>
                        </View>
                      </>
                    ) : null}
                  </View>
                </View>
              ))}

              {selectedWalkthrough.extraDua ? (
                <View
                  style={[
                    styles.duaHighlightBox,
                    { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                  ]}>
                  <View style={styles.duaHighlightTop}>
                    <Text style={[styles.itemTitleEn, { color: colors.gold, flex: 1 }]}>
                      {showBn && !showEn
                        ? selectedWalkthrough.extraDua.titleBn
                        : selectedWalkthrough.extraDua.titleEn}
                    </Text>
                    <Pressable
                      onPress={() =>
                        handleListen(
                          `walkthrough-${selectedWalkthrough.id}`,
                          selectedWalkthrough.extraDua!.arabic,
                          'ar-SA'
                        )
                      }
                      style={[styles.listenBtn, { backgroundColor: colors.primary }]}>
                      <Ionicons
                        name={
                          activeSpeechId === `walkthrough-${selectedWalkthrough.id}`
                            ? 'stop'
                            : 'volume-high'
                        }
                        size={13}
                        color="#FAF6EE"
                      />
                      <Text style={styles.listenBtnText}>
                        {activeSpeechId === `walkthrough-${selectedWalkthrough.id}`
                          ? 'Stop'
                          : 'Audio'}
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                    {selectedWalkthrough.extraDua.arabic}
                  </Text>
                  {showEn ? (
                    <>
                      <Text style={[styles.translitEn, { color: colors.textSecondary }]}>
                        {selectedWalkthrough.extraDua.transliterationEn}
                      </Text>
                      <Text style={[styles.bodyEn, { color: colors.text }]}>
                        {selectedWalkthrough.extraDua.translationEn}
                      </Text>
                    </>
                  ) : null}
                  {showBn ? (
                    <>
                      <Text style={[styles.translitBn, { color: colors.textSecondary }]}>
                        {selectedWalkthrough.extraDua.transliterationBn}
                      </Text>
                      <Text style={[styles.bodyBn, { color: colors.text }]}>
                        {selectedWalkthrough.extraDua.translationBn}
                      </Text>
                    </>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* 13-Step Illustrated Walkthrough */}
            <Text style={[styles.groupTitle, { color: colors.text }]}>
              {showBn && !showEn
                ? '১৩ ধাপে সম্পূর্ণ নামাজের নিয়ম (চিত্র ও অডিও)'
                : '13-Step Illustrated Salah Walkthrough'}
            </Text>

            {SALAH_STEPS.map((st) => {
              const speechKey = `salah-step-${st.step}`;
              const isSpeakingThis = activeSpeechId === speechKey;

              return (
                <View
                  key={st.step}
                  style={[
                    styles.stepCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <View style={styles.stepTopRow}>
                    <SalahPostureSvg posture={st.posture} size={96} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.stepPill, { backgroundColor: colors.primary }]}>
                          <Text style={styles.stepPillText}>STEP {st.step}</Text>
                        </View>
                        {st.repeatNote ? (
                          <View style={[styles.stepPill, { backgroundColor: colors.goldSoft }]}>
                            <Text style={[styles.stepPillText, { color: colors.gold }]}>
                              {st.repeatNote}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {showEn ? (
                        <Text style={[styles.stepTitleEn, { color: colors.text }]}>{st.titleEn}</Text>
                      ) : null}
                      {showBn ? (
                        <Text style={[styles.stepTitleBn, { color: colors.text }]}>{st.titleBn}</Text>
                      ) : null}
                      <Text style={[styles.bodyEn, { color: colors.textMuted }]}>
                        {showBn && !showEn ? st.subtitleBn : st.subtitleEn}
                      </Text>
                    </View>
                  </View>

                  {showEn ? (
                    <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>{st.instructionEn}</Text>
                  ) : null}
                  {showBn ? (
                    <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>{st.instructionBn}</Text>
                  ) : null}

                  <View
                    style={[
                      styles.recitationBox,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                    ]}>
                    <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                      {st.arabic}
                    </Text>

                    {showEn ? (
                      <>
                        <Text style={[styles.translitEn, { color: colors.textSecondary }]}>
                          {st.transliterationEn}
                        </Text>
                        <Text style={[styles.bodyEn, { color: colors.text }]}>
                          {st.translationEn}
                        </Text>
                      </>
                    ) : null}
                    {showBn ? (
                      <>
                        <Text style={[styles.translitBn, { color: colors.textSecondary }]}>
                          {st.transliterationBn}
                        </Text>
                        <Text style={[styles.bodyBn, { color: colors.text }]}>
                          {st.translationBn}
                        </Text>
                      </>
                    ) : null}

                    <View style={styles.audioRow}>
                      <Pressable
                        onPress={() => handleListen(speechKey, st.arabic, 'ar-SA')}
                        style={[
                          styles.listenBtn,
                          {
                            backgroundColor: isSpeakingThis
                              ? colors.gold
                              : colors.primary,
                          },
                        ]}>
                        <Ionicons
                          name={isSpeakingThis ? 'stop' : 'volume-high'}
                          size={14}
                          color={isSpeakingThis ? '#043528' : '#FAF6EE'}
                        />
                        <Text
                          style={[
                            styles.listenBtnText,
                            isSpeakingThis && { color: '#043528' },
                          ]}>
                          {isSpeakingThis ? 'Stop Audio' : 'Listen Arabic'}
                        </Text>
                      </Pressable>

                      {st.surahAudioNumber ? (
                        <Pressable
                          onPress={() => playSurah(st.surahAudioNumber!, settings.defaultReciter)}
                          style={[
                            styles.listenBtn,
                            {
                              backgroundColor: colors.goldSoft,
                              borderColor: colors.goldBorder,
                              borderWidth: 1,
                            },
                          ]}>
                          <Ionicons name="play" size={13} color={colors.gold} />
                          <Text style={[styles.listenBtnText, { color: colors.text }]}>
                            Qari Tilawat
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* ================= SPECIAL PRAYERS TAB ================= */}
        {activeSection === 'special' ? (
          <View style={styles.stack}>
            {SPECIAL_PRAYERS.map((sp) => {
              const expanded = expandedSpecialId === sp.id;
              return (
                <View
                  key={sp.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: expanded ? colors.gold : colors.border,
                    },
                  ]}>
                  <Pressable
                    onPress={() => setExpandedSpecialId(expanded ? '' : sp.id)}
                    style={styles.specialHeader}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={[styles.cardTitle, { color: colors.text, flex: 1 }]}>
                          {showBn && !showEn ? sp.titleBn : sp.titleEn}
                        </Text>
                        <Text style={[styles.arabicLabel, { color: colors.gold }]}>
                          {sp.arabicTitle}
                        </Text>
                      </View>
                      {lang === 'both' ? (
                        <Text style={[styles.bodyBn, { color: colors.textMuted }]}>{sp.titleBn}</Text>
                      ) : null}
                      <Text style={[styles.rulingTag, { color: colors.primary }]}>
                        {showBn && !showEn ? sp.rulingBn : sp.rulingEn}
                      </Text>
                    </View>
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={colors.textMuted}
                    />
                  </Pressable>

                  {expanded ? (
                    <View style={styles.specialBody}>
                      <View style={[styles.metaRow, { backgroundColor: colors.surfaceElevated }]}>
                        <Text style={[styles.metaText, { color: colors.text }]}>
                          <Text style={{ fontFamily: Fonts.bold }}>Rakats: </Text>
                          {showBn && !showEn ? sp.rakatsBn : sp.rakatsEn}
                        </Text>
                        <Text style={[styles.metaText, { color: colors.textMuted }]}>
                          <Text style={{ fontFamily: Fonts.bold }}>Time: </Text>
                          {showBn && !showEn ? sp.timeBn : sp.timeEn}
                        </Text>
                      </View>

                      {showEn
                        ? sp.stepsEn.map((step, i) => (
                            <Text key={`en-${i}`} style={[styles.bodyEn, { color: colors.textSecondary }]}>
                              {i + 1}. {step}
                            </Text>
                          ))
                        : null}
                      {showBn
                        ? sp.stepsBn.map((step, i) => (
                            <Text key={`bn-${i}`} style={[styles.bodyBn, { color: colors.textSecondary }]}>
                              {i + 1}. {step}
                            </Text>
                          ))
                        : null}

                      {sp.dua ? (
                        <View
                          style={[
                            styles.duaHighlightBox,
                            { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                          ]}>
                          <View style={styles.duaHighlightTop}>
                            <Text style={[styles.itemTitleEn, { color: colors.gold, flex: 1 }]}>
                              {showBn && !showEn ? sp.dua.titleBn : sp.dua.titleEn}
                            </Text>
                            <Pressable
                              onPress={() => handleListen(`sp-${sp.id}`, sp.dua!.arabic, 'ar-SA')}
                              style={[styles.listenBtn, { backgroundColor: colors.primary }]}>
                              <Ionicons
                                name={activeSpeechId === `sp-${sp.id}` ? 'stop' : 'volume-high'}
                                size={13}
                                color="#FAF6EE"
                              />
                              <Text style={styles.listenBtnText}>
                                {activeSpeechId === `sp-${sp.id}` ? 'Stop' : 'Audio'}
                              </Text>
                            </Pressable>
                          </View>
                          <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                            {sp.dua.arabic}
                          </Text>
                          {showEn ? (
                            <>
                              <Text style={[styles.translitEn, { color: colors.textSecondary }]}>
                                {sp.dua.transliterationEn}
                              </Text>
                              <Text style={[styles.bodyEn, { color: colors.text }]}>
                                {sp.dua.translationEn}
                              </Text>
                            </>
                          ) : null}
                          {showBn ? (
                            <>
                              <Text style={[styles.translitBn, { color: colors.textSecondary }]}>
                                {sp.dua.transliterationBn}
                              </Text>
                              <Text style={[styles.bodyBn, { color: colors.text }]}>
                                {sp.dua.translationBn}
                              </Text>
                            </>
                          ) : null}
                          <Text style={[styles.refMini, { color: colors.textMuted }]}>
                            Source: {sp.dua.reference}
                          </Text>
                        </View>
                      ) : null}

                      {sp.extraDuas?.map((ed, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.duaHighlightBox,
                            { backgroundColor: colors.primarySoft, borderColor: colors.border },
                          ]}>
                          <View style={styles.duaHighlightTop}>
                            <Text style={[styles.itemTitleEn, { color: colors.primary, flex: 1 }]}>
                              {showBn && !showEn ? ed.titleBn : ed.titleEn}
                            </Text>
                            <Pressable
                              onPress={() => handleListen(`sp-${sp.id}-${idx}`, ed.arabic, 'ar-SA')}
                              style={[styles.listenBtn, { backgroundColor: colors.primary }]}>
                              <Ionicons
                                name={
                                  activeSpeechId === `sp-${sp.id}-${idx}`
                                    ? 'stop'
                                    : 'volume-high'
                                }
                                size={13}
                                color="#FAF6EE"
                              />
                              <Text style={styles.listenBtnText}>
                                {activeSpeechId === `sp-${sp.id}-${idx}` ? 'Stop' : 'Audio'}
                              </Text>
                            </Pressable>
                          </View>
                          <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                            {ed.arabic}
                          </Text>
                          {showEn ? (
                            <>
                              <Text style={[styles.translitEn, { color: colors.textSecondary }]}>
                                {ed.transliterationEn}
                              </Text>
                              <Text style={[styles.bodyEn, { color: colors.text }]}>{ed.translationEn}</Text>
                            </>
                          ) : null}
                          {showBn ? (
                            <>
                              <Text style={[styles.translitBn, { color: colors.textSecondary }]}>
                                {ed.transliterationBn}
                              </Text>
                              <Text style={[styles.bodyBn, { color: colors.text }]}>{ed.translationBn}</Text>
                            </>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {/* ================= PROPHETIC ROUTINE TAB ================= */}
        {activeSection === 'sunnah' ? (
          <View style={styles.stack}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.introBanner}>
              <IslamicPattern color="#F2D67B" opacity={0.1} size={48} />
              <Text style={styles.bannerEyebrow}>24-HOUR SUNNAH TIMELINE</Text>
              <Text
                style={[
                  styles.bannerTitle,
                  showBn && !showEn && { fontFamily: Fonts.banglaBold },
                ]}>
                {showBn && !showEn
                  ? 'নবীজীর (ﷺ) দৈনন্দিন আমল ও সালাত'
                  : 'Prophet’s (ﷺ) Daily Routine'}
              </Text>
              <Text style={styles.bannerSub}>
                {showBn && !showEn
                  ? 'তাহাজ্জুদ থেকে ঘুমানো পর্যন্ত কখন কোন সালাত, আমল ও দুআ পড়তেন'
                  : 'When he prayed, his daily Sunnah actions, and authentic Duas'}
              </Text>
            </LinearGradient>

            {PROPHETIC_ROUTINE.map((stage, idx) => {
              const speechKey = `sunnah-${stage.id}`;
              const playing = activeSpeechId === speechKey;
              return (
                <View key={stage.id} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View style={[styles.timelineDot, { backgroundColor: colors.primary, borderColor: colors.gold }]}>
                      <Ionicons
                        name={stage.icon as React.ComponentProps<typeof Ionicons>['name']}
                        size={14}
                        color="#F2D67B"
                      />
                    </View>
                    {idx < PROPHETIC_ROUTINE.length - 1 ? (
                      <View style={[styles.timelineLine, { backgroundColor: colors.goldBorder }]} />
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.timelineCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.timeTag, { color: colors.gold }]}>
                      {showBn && !showEn ? stage.timeBn : stage.timeEn}
                    </Text>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>
                      {showBn && !showEn ? stage.titleBn : stage.titleEn}
                    </Text>
                    {lang === 'both' ? (
                      <Text style={[styles.bodyBn, { color: colors.textMuted }]}>{stage.titleBn}</Text>
                    ) : null}

                    <View style={[styles.salahPill, { backgroundColor: colors.primarySoft }]}>
                      <Ionicons name="time-outline" size={14} color={colors.primary} />
                      <Text style={[styles.salahPillText, { color: colors.primary }]}>
                        {showBn && !showEn ? stage.salahBn : stage.salahEn}
                      </Text>
                    </View>

                    {showEn
                      ? stage.amolsEn.map((a, i) => (
                          <Text key={`e-${i}`} style={[styles.bodyEn, { color: colors.textSecondary }]}>
                            • {a}
                          </Text>
                        ))
                      : null}
                    {showBn
                      ? stage.amolsBn.map((a, i) => (
                          <Text key={`b-${i}`} style={[styles.bodyBn, { color: colors.textSecondary }]}>
                            • {a}
                          </Text>
                        ))
                      : null}

                    <View
                      style={[
                        styles.duaHighlightBox,
                        { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                      ]}>
                      <View style={styles.duaHighlightTop}>
                        <Text style={[styles.itemTitleEn, { color: colors.gold, flex: 1 }]}>
                          {showBn && !showEn ? stage.dua.titleBn : stage.dua.titleEn}
                        </Text>
                        <Pressable
                          onPress={() => handleListen(speechKey, stage.dua.arabic, 'ar-SA')}
                          style={[styles.listenBtn, { backgroundColor: colors.primary }]}>
                          <Ionicons
                            name={playing ? 'stop' : 'volume-high'}
                            size={13}
                            color="#FAF6EE"
                          />
                          <Text style={styles.listenBtnText}>
                            {playing ? 'Stop' : 'Audio'}
                          </Text>
                        </Pressable>
                      </View>
                      <Text style={[styles.arabicBlock, { color: colors.primary }]}>
                        {stage.dua.arabic}
                      </Text>
                      {showEn ? (
                        <>
                          <Text style={[styles.translitEn, { color: colors.textSecondary }]}>
                            {stage.dua.transliterationEn}
                          </Text>
                          <Text style={[styles.bodyEn, { color: colors.text }]}>
                            {stage.dua.translationEn}
                          </Text>
                        </>
                      ) : null}
                      {showBn ? (
                        <>
                          <Text style={[styles.translitBn, { color: colors.textSecondary }]}>
                            {stage.dua.transliterationBn}
                          </Text>
                          <Text style={[styles.bodyBn, { color: colors.text }]}>
                            {stage.dua.translationBn}
                          </Text>
                        </>
                      ) : null}
                      <Text style={[styles.refMini, { color: colors.textMuted }]}>
                        Source: {stage.dua.reference}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>

      <MiniAudioPlayer />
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
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  headerSub: {
    fontSize: 11,
  },
  sectionBar: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
  },
  secTab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  secTabText: {
    fontSize: 11.5,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 38,
  },
  stack: {
    gap: 12,
  },
  introBanner: {
    borderRadius: 20,
    padding: Spacing.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.35)',
  },
  bannerEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  bannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    color: '#FAF6EE',
    marginTop: 2,
  },
  bannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.82)',
    marginTop: 3,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 8,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  bnInline: {
    fontFamily: Fonts.banglaSemiBold,
    fontSize: 13,
  },
  arabicLabel: {
    fontFamily: Fonts.arabic,
    fontSize: 17,
  },
  rakatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  totalPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  totalText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  miniStat: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    minWidth: 68,
  },
  miniLbl: {
    fontFamily: Fonts.medium,
    fontSize: 9,
  },
  miniVal: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    marginTop: 1,
  },
  groupTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    marginTop: 6,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 8,
  },
  itemTitleEn: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  itemTitleBn: {
    fontFamily: Fonts.banglaBold,
    fontSize: 13,
  },
  bodyEn: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  bodyBn: {
    fontFamily: Fonts.bangla,
    fontSize: 13,
    lineHeight: 22,
  },
  translitEn: {
    fontFamily: Fonts.medium,
    fontStyle: 'italic',
    fontSize: 12,
    lineHeight: 18,
  },
  translitBn: {
    fontFamily: Fonts.banglaSemiBold,
    fontSize: 12,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  rakatStepBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  seqWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  seqChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  seqChipTextEn: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  seqChipTextBn: {
    fontFamily: Fonts.banglaSemiBold,
    fontSize: 11,
  },
  endingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 2,
  },
  numBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  stepCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  stepPillText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 0.6,
    color: '#FAF6EE',
  },
  stepTitleEn: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  stepTitleBn: {
    fontFamily: Fonts.banglaBold,
    fontSize: 15,
  },
  recitationBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  arabicBlock: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    paddingTop: 2,
  },
  audioRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  listenBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#FAF6EE',
  },
  duaHighlightBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 6,
    marginTop: 4,
  },
  duaHighlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  specialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rulingTag: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    marginTop: 2,
  },
  specialBody: {
    gap: 8,
    paddingTop: 8,
  },
  metaRow: {
    padding: 10,
    borderRadius: Radii.md,
    gap: 3,
  },
  metaText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  refMini: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timelineRail: {
    alignItems: 'center',
    width: 30,
  },
  timelineDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  timelineCard: {
    flex: 1,
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 7,
    marginBottom: 4,
  },
  timeTag: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  salahPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
  },
  salahPillText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
});
