import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { HijriCalendarModal } from '@/src/components/HijriCalendarModal';
import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LocationPickerModal } from '@/src/components/LocationPickerModal';
import { PrayerActionModal } from '@/src/components/PrayerActionModal';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSalahLog } from '@/src/context/SalahLogContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { getMuezzin } from '@/src/data/audioCatalog';
import { DAILY_REFLECTIONS } from '@/src/data/duas';
import { formatGregorianDate, getHijriDate } from '@/src/services/hijriService';
import {
  formatCountdown,
  formatPrayerTime,
  getDailySchedule,
  getQiblaBearing,
  PRAYER_META,
} from '@/src/services/prayerService';
import { formatDateKey } from '@/src/services/salahStatsService';
import { useAppStrings } from '@/src/i18n/translations';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { FardPrayerName, PrayerAlertMode, PrayerLogStatus, PrayerName } from '@/src/types';

function getPrayerIcon(key: PrayerName): React.ComponentProps<typeof Ionicons>['name'] {
  switch (key) {
    case 'fajr':
      return 'partly-sunny-outline';
    case 'sunrise':
      return 'sunny-outline';
    case 'dhuhr':
      return 'sunny';
    case 'asr':
      return 'cloudy-outline';
    case 'maghrib':
      return 'moon-outline';
    case 'isha':
      return 'moon';
  }
}

function getAlertMeta(mode: PrayerAlertMode): {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
} {
  switch (mode) {
    case 'adhan':
      return { icon: 'volume-high', label: 'Adhan' };
    case 'vibrate':
      return { icon: 'notifications-outline', label: 'Vibrate' };
    case 'silent':
      return { icon: 'volume-mute-outline', label: 'Silent' };
  }
}

export default function SalahHomeScreen() {
  const { colors } = useAppTheme();
  const { t } = useAppStrings();
  const { settings, cyclePrayerAlert } = useSettings();
  const { playAdhan, activeAdhan } = useAudio();
  const { getEntry, cyclePrayerLog, todaySummary } = useSalahLog();

  const [now, setNow] = useState(() => new Date());
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [selectedPrayer, setSelectedPrayer] = useState<{
    key: FardPrayerName;
    calculatedTime: Date;
  } | null>(null);
  const triggeredPrayersRef = useRef<Set<string>>(new Set());

  // Live 1-second clock tick
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const todayKey = useMemo(
    () => formatDateKey(now),
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );

  const daily = useMemo(
    () =>
      getDailySchedule(
        settings.location,
        now,
        settings.calculationMethod,
        settings.madhab,
        settings.prayerAdjustments
      ),
    [settings.location, now, settings.calculationMethod, settings.madhab, settings.prayerAdjustments]
  );

  const hijri = useMemo(() => getHijriDate(now), [now.getFullYear(), now.getMonth(), now.getDate()]);
  const gregorianLabel = useMemo(
    () => formatGregorianDate(now),
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );
  const qiblaBearing = useMemo(() => getQiblaBearing(settings.location), [settings.location]);
  const muezzin = getMuezzin(settings.muezzin);

  const dailyReflection = useMemo(() => {
    const dayIndex =
      Math.floor(now.getTime() / (1000 * 60 * 60 * 24)) % DAILY_REFLECTIONS.length;
    return DAILY_REFLECTIONS[dayIndex];
  }, [now.getDate()]);

  // In-app prayer arrival watcher: automatically trigger Adhan modal & sound when time arrives
  useEffect(() => {
    const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    for (const item of daily.schedule) {
      if (!item.isFard) continue;
      const fardKey = item.key as FardPrayerName;
      const mode = settings.prayerAlerts[fardKey];
      if (mode !== 'adhan') continue;

      const diffMs = now.getTime() - item.time.getTime();
      const triggerId = `${dateKey}:${fardKey}`;
      if (diffMs >= 0 && diffMs < 15000 && !triggeredPrayersRef.current.has(triggerId)) {
        triggeredPrayersRef.current.add(triggerId);
        playAdhan({
          prayerLabel: item.label,
          prayerArabic: item.arabicLabel,
          muezzinId: settings.muezzin,
          isPreview: false,
        });
        break;
      }
    }
  }, [now, daily.schedule, settings.prayerAlerts, settings.muezzin, playAdhan]);

  const greetingText = useMemo(() => {
    const hour = now.getHours();
    if (hour < 5) return 'Peaceful Night';
    if (hour < 12) return 'Sabah al-Khayr';
    if (hour < 17) return 'As-Salamu Alaykum';
    return 'Masa al-Khayr';
  }, [now.getHours()]);

  const nextMeta = PRAYER_META[daily.nextPrayer];
  const fardEnabledCount = Object.values(settings.prayerAlerts).filter(
    (m) => m === 'adhan'
  ).length;

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Top Greeting Bar */}
        <View style={styles.topRow}>
          <View style={styles.brandGroup}>
            <View style={[styles.logoFrame, { borderColor: colors.goldBorder }]}>
              <Image
                source={require('../../assets/images/icon.png')}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={[styles.greeting, { color: colors.textMuted }]}>
                {greetingText}
              </Text>
              <Text style={[styles.brandTitle, { color: colors.text }]}>
                {t.appName}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setLocationModalOpen(true)}
            style={({ pressed }) => [
              styles.locationPill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldBorder,
              },
              pressed && { opacity: 0.8 },
            ]}>
            <Ionicons name="location" size={14} color={colors.gold} />
            <Text
              style={[styles.locationText, { color: colors.text }]}
              numberOfLines={1}>
              {settings.location.city}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Emerald & Gold Hero Prayer Card */}
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}>
          <IslamicPattern color="#F2D67B" opacity={0.1} size={58} />

          <View style={styles.heroHeader}>
            <Pressable
              onPress={() => setCalendarModalOpen(true)}
              style={styles.hijriPill}>
              <Ionicons name="moon" size={12} color="#F2D67B" />
              <Text style={styles.hijriText}>{hijri.formatted}</Text>
            </Pressable>
            <View style={styles.adhanActivePill}>
              <Ionicons name="notifications" size={11} color="#043528" />
              <Text style={styles.adhanActiveText}>
                {fardEnabledCount}/5 {t.adhanActiveSuffix}
              </Text>
            </View>
          </View>

          <Text style={styles.gregorianText}>{gregorianLabel}</Text>

          <View style={styles.heroMainRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextLabel}>{t.nextPrayer}</Text>
              <View style={styles.nextTitleRow}>
                <Text style={styles.nextPrayerName}>{nextMeta.label}</Text>
                <Text style={styles.nextPrayerArabic}>{nextMeta.arabic}</Text>
              </View>
              <Text style={styles.nextPrayerClock}>
                {t.atLabel} {formatPrayerTime(daily.nextPrayerTime)}
              </Text>
            </View>

            <View style={styles.countdownBox}>
              <Text style={styles.countdownLabel}>{t.inLabel}</Text>
              <Text style={styles.countdownTime}>
                {formatCountdown(daily.remainingMs)}
              </Text>
            </View>
          </View>

          {/* Interval Progress Bar */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(4, daily.progress * 100)}%` },
              ]}
            />
          </View>

          <View style={styles.heroFooter}>
            <View style={styles.heroMetaItem}>
              <Ionicons name="compass-outline" size={13} color="#F2D67B" />
              <Text style={styles.heroMetaText}>
                Qibla {Math.round(qiblaBearing)}°
              </Text>
            </View>

            <Pressable
              onPress={() =>
                playAdhan({
                  prayerLabel: nextMeta.label,
                  prayerArabic: nextMeta.arabic,
                  muezzinId: settings.muezzin,
                  isPreview: true,
                })
              }
              style={({ pressed }) => [
                styles.previewAdhanBtn,
                pressed && { opacity: 0.85 },
              ]}>
              <Ionicons
                name={activeAdhan ? 'volume-high' : 'play'}
                size={13}
                color="#043528"
              />
              <Text style={styles.previewAdhanText}>{t.previewAdhan}</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Quick Tools Strip */}
        <View style={styles.quickStrip}>
          <Pressable
            onPress={() => router.push('/(tabs)/tools')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="compass" size={19} color={colors.primary} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.qibla}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {Math.round(qiblaBearing)}°
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({ pathname: '/(tabs)/tools', params: { tab: 'tasbih' } })
            }
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
              <MaterialCommunityIcons
                name="counter"
                size={19}
                color={colors.gold}
              />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.tasbih}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {settings.tasbih.total} {t.dhikrLabel}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/quran')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="book" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.quran}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {t.surahsCountLabel}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setCalendarModalOpen(true)}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="calendar" size={18} color={colors.gold} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.hijri}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {hijri.day} {hijri.monthName.split(' ')[0]}
            </Text>
          </Pressable>
        </View>

        {/* Islamic Essentials Row (4x2 symmetry with zero tab clutter) */}
        <View style={styles.quickStrip}>
          <Pressable
            onPress={() => router.push('/ramadan')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="moon" size={18} color={colors.gold} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.ramadan}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {t.sahriIftar}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/names-of-allah')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.names99}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {t.asmaHusna}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/zakat')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="calculator" size={18} color={colors.gold} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.zakat}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {t.calculator}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/khatam')}
            style={[
              styles.quickCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="ribbon" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickLabel, { color: colors.text }]}>{t.khatam}</Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]}>
              {t.plan30Day}
            </Text>
          </Pressable>
        </View>

        {/* Clean 2-Card Strip: 40 Sahih Hadith & Umrah/Hajj Guide */}
        <View style={styles.featureStripRow}>
          <Pressable
            onPress={() => router.push('/hadith')}
            style={({ pressed }) => [
              styles.featureStripCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.85 },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="library-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureStripTitle, { color: colors.text }]} numberOfLines={1}>
                {t.hadith40}
              </Text>
              <Text style={[styles.quickSub, { color: colors.textMuted }]} numberOfLines={1}>
                {t.hadith40Sub}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => router.push('/hajj-umrah')}
            style={({ pressed }) => [
              styles.featureStripCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.85 },
            ]}>
            <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
              <MaterialCommunityIcons name="cube-outline" size={19} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.featureStripTitle, { color: colors.text }]} numberOfLines={1}>
                {t.umrahHajj}
              </Text>
              <Text style={[styles.quickSub, { color: colors.textMuted }]} numberOfLines={1}>
                {t.umrahHajjSub}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Compact Single-Row Banner: Quran Learning Academy */}
        <Pressable
          onPress={() => router.push('/quran-learn')}
          accessibilityRole="button"
          accessibilityLabel="Open Learn Quran Noorani Qaida and Tajweed"
          style={({ pressed }) => [
            styles.learnBannerCard,
            { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            pressed && { opacity: 0.85 },
          ]}>
          <View style={[styles.quickIcon, { backgroundColor: colors.goldSoft }]}>
            <Ionicons name="school-outline" size={19} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.featureStripTitle, { color: colors.text }]} numberOfLines={1}>
              {t.learnQuranTitle}
            </Text>
            <Text style={[styles.quickSub, { color: colors.textMuted }]} numberOfLines={1}>
              {t.learnQuranSub}
            </Text>
          </View>
          <View style={[styles.learnBadgePill, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.learnBadgeText, { color: colors.primary }]}>7</Text>
          </View>
          <Ionicons name="chevron-forward" size={15} color={colors.gold} />
        </Pressable>

        {/* Daily 5 Prayers Schedule */}
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t.todaysPrayerTimes}
            </Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/(tabs)/tools', params: { tab: 'calendar' } })
              }
              style={[styles.todayBadge, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
              <Text style={[styles.todayBadgeText, { color: colors.primary }]}>
                {todaySummary.completed}/5 • {todaySummary.totalRakats}R
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.methodChip, { color: colors.textMuted }]}>
            {settings.calculationMethod} • {settings.madhab === 'hanafi' ? 'Hanafi' : 'Shafi‘i'}
          </Text>
        </View>

        <View
          style={[
            styles.scheduleCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {daily.schedule.map((item, idx) => {
            const fardKey = item.isFard ? (item.key as FardPrayerName) : null;
            const alertMode = fardKey ? settings.prayerAlerts[fardKey] : null;
            const alertMeta = alertMode ? getAlertMeta(alertMode) : null;
            const logEntry = fardKey ? getEntry(todayKey, fardKey) : undefined;
            const logStatus: PrayerLogStatus = logEntry?.status ?? 'unmarked';
            const isHighlighted = item.isNext;

            return (
              <Pressable
                key={item.key}
                disabled={!item.isFard}
                onPress={() => {
                  if (fardKey) {
                    setSelectedPrayer({ key: fardKey, calculatedTime: item.calculatedTime });
                  }
                }}
                style={({ pressed }) => [
                  styles.prayerRow,
                  idx < daily.schedule.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderSubtle,
                  },
                  isHighlighted && {
                    backgroundColor: colors.primarySoft,
                  },
                  pressed && item.isFard && { opacity: 0.85 },
                ]}>
                <View style={styles.prayerLeft}>
                  {fardKey ? (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        if (Platform.OS !== 'web') {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        }
                        cyclePrayerLog(todayKey, fardKey);
                      }}
                      hitSlop={8}
                      accessibilityLabel={`Mark ${item.label} status`}
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor:
                            logStatus === 'prayed'
                              ? colors.success
                              : logStatus === 'qaza'
                              ? colors.gold
                              : logStatus === 'missed'
                              ? colors.danger
                              : 'transparent',
                          borderColor:
                            logStatus === 'prayed'
                              ? colors.success
                              : logStatus === 'qaza'
                              ? colors.gold
                              : logStatus === 'missed'
                              ? colors.danger
                              : colors.border,
                        },
                      ]}>
                      {logStatus === 'prayed' ? (
                        <Ionicons name="checkmark" size={14} color="#FAF6EE" />
                      ) : logStatus === 'qaza' ? (
                        <Ionicons name="refresh" size={13} color="#042C22" />
                      ) : logStatus === 'missed' ? (
                        <Ionicons name="close" size={14} color="#FAF6EE" />
                      ) : null}
                    </Pressable>
                  ) : (
                    <View
                      style={[
                        styles.prayerIconBox,
                        { backgroundColor: colors.surfaceElevated },
                      ]}>
                      <Ionicons
                        name={getPrayerIcon(item.key)}
                        size={16}
                        color={colors.textSecondary}
                      />
                    </View>
                  )}

                  <View>
                    <View style={styles.prayerNameLine}>
                      <Text
                        style={[
                          styles.prayerName,
                          {
                            color: isHighlighted ? colors.primary : colors.text,
                            opacity: item.isPassed && !item.isCurrent ? 0.65 : 1,
                          },
                        ]}>
                        {item.label}
                      </Text>
                      <Text
                        style={[
                          styles.prayerArabicSmall,
                          { color: colors.textMuted },
                        ]}>
                        {item.arabicLabel}
                      </Text>
                      {isHighlighted ? (
                        <View
                          style={[
                            styles.nextBadge,
                            { backgroundColor: colors.gold },
                          ]}>
                          <Text style={styles.nextBadgeText}>NEXT</Text>
                        </View>
                      ) : null}
                    </View>
                    {!item.isFard ? (
                      <Text style={[styles.sunriseNote, { color: colors.textMuted }]}>
                        End of Fajr time
                      </Text>
                    ) : logEntry && logStatus !== 'unmarked' && logStatus !== 'missed' ? (
                      <Text style={[styles.sunriseNote, { color: logStatus === 'qaza' ? colors.gold : colors.success }]}>
                        {logStatus === 'qaza' ? 'Qaza' : 'Prayed'} • {logEntry.fardRakats + logEntry.sunnahRakats} Rakats
                      </Text>
                    ) : logStatus === 'missed' ? (
                      <Text style={[styles.sunriseNote, { color: colors.danger }]}>
                        Missed • Qaza pending
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.prayerRight}>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.prayerTime,
                        {
                          color: isHighlighted ? colors.primary : colors.text,
                          opacity: item.isPassed && !item.isCurrent ? 0.65 : 1,
                        },
                      ]}>
                      {formatPrayerTime(item.time)}
                    </Text>
                    {item.adjustmentTag ? (
                      <Text style={[styles.customTagText, { color: colors.gold }]}>
                        {item.adjustmentTag}
                      </Text>
                    ) : null}
                  </View>

                  {item.isFard && alertMeta ? (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        cyclePrayerAlert(item.key as FardPrayerName);
                      }}
                      accessibilityLabel={`Toggle ${item.label} alert mode`}
                      style={({ pressed }) => [
                        styles.alertBtn,
                        {
                          backgroundColor:
                            alertMode === 'adhan'
                              ? colors.goldSoft
                              : alertMode === 'vibrate'
                              ? colors.surfaceElevated
                              : 'transparent',
                          borderColor:
                            alertMode === 'adhan' ? colors.goldBorder : colors.border,
                        },
                        pressed && { opacity: 0.7 },
                      ]}>
                      <Ionicons
                        name={alertMeta.icon}
                        size={16}
                        color={
                          alertMode === 'adhan'
                            ? colors.gold
                            : alertMode === 'vibrate'
                            ? colors.primary
                            : colors.textMuted
                        }
                      />
                    </Pressable>
                  ) : (
                    <View style={styles.alertPlaceholder} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.muezzinHint, { color: colors.textMuted }]}>
          Tap any prayer to log Rakats or customize Adhan time • Tap ○ to quick-check
        </Text>

        {/* Salah Guide & Prophetic Sunnah Card */}
        <View
          style={[
            styles.guideCard,
            { backgroundColor: colors.surface, borderColor: colors.goldBorder },
          ]}>
          <View style={styles.guideHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.guideEyebrow, { color: colors.gold }]}>
                {settings.translationLanguage === 'bn'
                  ? 'নামাজ ও সুন্নাহ গাইড'
                  : 'SALAH GUIDE & SUNNAH'}
              </Text>
              <Text style={[styles.guideTitle, { color: colors.text }]}>
                {settings.translationLanguage === 'bn'
                  ? 'নামাজের নিয়ম, বিশেষ সালাত ও নবীজীর ﷺ আমল'
                  : 'Rules, Special Prayers & Prophet’s ﷺ Day'}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/salah-guide')}
              style={[styles.guideOpenBtn, { backgroundColor: colors.primary }]}>
              <Ionicons name="arrow-forward" size={16} color="#F2D67B" />
            </Pressable>
          </View>

          <View style={styles.guideGrid}>
            {(
              [
                { key: 'rakats', labelEn: 'Rakat Chart', labelBn: 'রাকাত ছক', icon: 'grid-outline' },
                { key: 'steps', labelEn: 'How to Pray', labelBn: 'নামাজের নিয়ম', icon: 'walk-outline' },
                { key: 'special', labelEn: 'Eid / Janazah', labelBn: 'ঈদ / জানাযা', icon: 'star-outline' },
                { key: 'sunnah', labelEn: 'Prophet ﷺ Day', labelBn: 'নবীজীর ﷺ আমল', icon: 'sunny-outline' },
              ] as {
                key: string;
                labelEn: string;
                labelBn: string;
                icon: React.ComponentProps<typeof Ionicons>['name'];
              }[]
            ).map((item) => (
              <Pressable
                key={item.key}
                onPress={() =>
                  router.push({ pathname: '/salah-guide', params: { section: item.key } })
                }
                style={({ pressed }) => [
                  styles.guideTile,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.borderSubtle,
                  },
                  pressed && { opacity: 0.8 },
                ]}>
                <Ionicons name={item.icon} size={16} color={colors.primary} />
                <Text
                  style={[
                    styles.guideTileText,
                    {
                      color: colors.text,
                      fontFamily:
                        settings.translationLanguage === 'bn'
                          ? Fonts.banglaSemiBold
                          : Fonts.semiBold,
                    },
                  ]}>
                  {settings.translationLanguage === 'bn' ? item.labelBn : item.labelEn}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Daily Reflection Card */}
        <View
          style={[
            styles.reflectionCard,
            { backgroundColor: colors.surface, borderColor: colors.goldBorder },
          ]}>
          <View style={styles.reflectionTop}>
            <View style={[styles.reflectionBadge, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="sparkles" size={12} color={colors.gold} />
              <Text style={[styles.reflectionBadgeText, { color: colors.gold }]}>
                VERSE OF THE DAY
              </Text>
            </View>
            <Text style={[styles.reflectionRef, { color: colors.textMuted }]}>
              {dailyReflection.reference}
            </Text>
          </View>
          <Text style={[styles.reflectionArabic, { color: colors.primary }]}>
            {dailyReflection.arabic}
          </Text>
          {settings.translationLanguage === 'en' || settings.translationLanguage === 'both' ? (
            <Text style={[styles.reflectionTranslation, { color: colors.textSecondary }]}>
              “{dailyReflection.translation}”
            </Text>
          ) : null}
          {settings.translationLanguage === 'bn' || settings.translationLanguage === 'both' ? (
            <Text
              style={[
                styles.reflectionTranslation,
                { color: colors.textSecondary, fontFamily: Fonts.bangla, lineHeight: 24 },
              ]}>
              “{dailyReflection.translationBn}”
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <LocationPickerModal
        visible={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
      />
      <HijriCalendarModal
        visible={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
      />
      <PrayerActionModal
        visible={selectedPrayer !== null}
        prayer={selectedPrayer?.key ?? null}
        dateKey={todayKey}
        calculatedTime={selectedPrayer?.calculatedTime ?? now}
        onClose={() => setSelectedPrayer(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 28,
    gap: Spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1.2,
    backgroundColor: '#0D352B',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  greeting: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    letterSpacing: 0.3,
  },
  brandTitle: {
    fontFamily: Fonts.bold,
    fontSize: 24,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    maxWidth: 180,
  },
  locationText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  heroCard: {
    borderRadius: 24,
    padding: Spacing.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hijriPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(242, 214, 123, 0.25)',
  },
  hijriText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#FAF6EE',
  },
  adhanActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E5C158',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  adhanActiveText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: '#043528',
  },
  gregorianText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.75)',
    marginTop: 8,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 12,
  },
  nextLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
  },
  nextTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 2,
  },
  nextPrayerName: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    color: '#FAF6EE',
  },
  nextPrayerArabic: {
    fontFamily: Fonts.arabic,
    fontSize: 22,
    color: 'rgba(242,214,123,0.9)',
  },
  nextPrayerClock: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: 'rgba(250,246,238,0.86)',
    marginTop: 1,
  },
  countdownBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.25)',
  },
  countdownLabel: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  countdownTime: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: '#FAF6EE',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#E5C158',
    borderRadius: 3,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetaText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: 'rgba(250,246,238,0.88)',
  },
  previewAdhanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E5C158',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  previewAdhanText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#043528',
  },
  quickStrip: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  quickSub: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    marginTop: 1,
  },
  featureStripRow: {
    flexDirection: 'row',
    gap: 10,
  },
  featureStripCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  featureStripTitle: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  learnBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  learnBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  learnBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: -6,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  methodChip: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  scheduleCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  prayerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  prayerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prayerName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  prayerArabicSmall: {
    fontFamily: Fonts.arabic,
    fontSize: 16,
  },
  nextBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  nextBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: '#043528',
    letterSpacing: 0.6,
  },
  sunriseNote: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: -2,
  },
  prayerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prayerTime: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  alertBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertPlaceholder: {
    width: 34,
    height: 34,
  },
  muezzinHint: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    textAlign: 'center',
    marginTop: -8,
  },
  todayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  todayBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  customTagText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 0.4,
    marginTop: -1,
  },
  reflectionCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  reflectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reflectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  reflectionBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  reflectionRef: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  reflectionArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 26,
    lineHeight: 44,
    textAlign: 'right',
  },
  reflectionTranslation: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  guideCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  guideEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  guideTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    marginTop: 2,
  },
  guideOpenBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  guideTile: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  guideTileText: {
    fontSize: 12,
  },
});
