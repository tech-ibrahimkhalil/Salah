import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  formatCountdown,
  formatPrayerTime,
  getAdjustedPrayerTimesForDate,
} from '@/src/services/prayerService';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

const STORAGE_KEY = '@noor_salah_ramadan_v1';
type FastStatus = 'unmarked' | 'fasted' | 'qaza';
const ramadanListeners = new Set<(next: Record<number, FastStatus>) => void>();

function notifyRamadanListeners(next: Record<number, FastStatus>) {
  ramadanListeners.forEach((fn) => fn(next));
}

export async function reloadRamadanFromStorage(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      notifyRamadanListeners(parsed as Record<number, FastStatus>);
    }
  } catch {}
}

const FASTING_DUAS = [
  {
    id: 'sahri-niyyah',
    labelEn: 'Sahri Intention (Niyyah)',
    labelBn: 'সেহরির নিয়ত',
    arabic:
      'نَوَيْتُ اَنْ اَصُوْمَ غَدًا مِّنْ شَهْرِ رَمَضَانَ الْمُبَارَكِ فَرْضًا لَّكَ يَا اَللهُ فَتَقَبَّلْ مِنِّى اِنَّكَ اَنْتَ السَّمِيْعُ الْعَلِيْمُ',
    transEn:
      'Nawaytu an asuma ghadan min shahri Ramadan al-mubarak fardan laka ya Allah, fataqabbal minni innaka antas-Sami‘ul-‘Alim.',
    transBn:
      'নাওয়াইতু আন আসুমা গাদান মিন শাহরি রমাদানাল মুবারাক, ফারদান লাকা ইয়া আল্লাহু, ফাতাকাব্বাল মিন্নি ইন্নাকা আনতাস সামীউল আলীম।',
    meaningEn:
      'I intend to keep tomorrow’s fast of the blessed month of Ramadan, as an obligation to You, O Allah. Accept it from me; surely You are All-Hearing, All-Knowing.',
    meaningBn:
      'হে আল্লাহ, আমি আগামীকাল পবিত্র রমযানের ফরয রোযা রাখার নিয়ত করছি; আমার পক্ষ থেকে কবুল করুন, নিশ্চয়ই আপনি সর্বশ্রোতা ও সর্বজ্ঞ।',
  },
  {
    id: 'iftar-dua',
    labelEn: 'Iftar Dua (Breaking Fast)',
    labelBn: 'ইফতারের দোয়া',
    arabic:
      'اللَّهُمَّ اِنِّى لَكَ صُمْتُ وَبِكَ امَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ اَفْطَرْتُ',
    transEn:
      'Allahumma inni laka sumtu wa bika amantu wa ‘alayka tawakkaltu wa ‘ala rizqika aftartu.',
    transBn:
      'আল্লাহুম্মা ইন্নি লাকা সুমতু, ওয়া বিকা আমানতু, ওয়া আলাইকা তাওয়াক্কালতু, ওয়া আলা রিযকিকা আফতারতু।',
    meaningEn:
      'O Allah! I fasted for You, believed in You, put my trust in You, and broke my fast with Your provision.',
    meaningBn:
      'হে আল্লাহ! আমি আপনার জন্যই রোযা রেখেছি, আপনার ওপরই ঈমান এনেছি, আপনার ওপরই ভরসা করেছি এবং আপনার দেওয়া রিযিক দিয়েই ইফতার করছি।',
  },
];

export interface RamadanPanelProps {
  /** Include Sahri & Iftar Duas below the 30-day tracker (default true). */
  showDuas?: boolean;
  /** Optional quick hide button rendered in the hero corner (used on Home). */
  onHideFromHome?: () => void;
}

export function RamadanPanel({
  showDuas = true,
  onHideFromHome,
}: RamadanPanelProps = {}) {
  const { colors } = useAppTheme();
  const isFocused = useIsFocused();
  const { settings } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const [days, setDays] = useState<Record<number, FastStatus>>({});
  const [now, setNow] = useState(() => new Date());
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

  useEffect(() => {
    const sync = (next: Record<number, FastStatus>) => setDays(next);
    ramadanListeners.add(sync);
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setDays(parsed as Record<number, FastStatus>);
        }
      })
      .catch(() => {});
    return () => {
      ramadanListeners.delete(sync);
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isFocused || !appActive) return;
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, [isFocused, appActive]);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const persistDays = (next: Record<number, FastStatus>) => {
    notifyRamadanListeners(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  };

  const toggleDay = (day: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    const cur = days[day] ?? 'unmarked';
    const nextStatus: FastStatus =
      cur === 'unmarked' ? 'fasted' : cur === 'fasted' ? 'qaza' : 'unmarked';
    persistDays({ ...days, [day]: nextStatus });
  };

  const handleReset = () => {
    if (Platform.OS === 'web') {
      if (!confirmReset) {
        setConfirmReset(true);
        setTimeout(() => setConfirmReset(false), 3500);
        return;
      }
      setConfirmReset(false);
      persistDays({});
      return;
    }
    Alert.alert(
      'Reset Ramadan Log?',
      'This will clear all 30 fasting days.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => persistDays({}) },
      ]
    );
  };

  const schedule = useMemo(() => {
    const todayTimes = getAdjustedPrayerTimesForDate(
      settings.location,
      now,
      settings.calculationMethod,
      settings.madhab,
      settings.prayerAdjustments
    );
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowTimes = getAdjustedPrayerTimesForDate(
      settings.location,
      tomorrow,
      settings.calculationMethod,
      settings.madhab,
      settings.prayerAdjustments
    );

    const sahriTime = todayTimes.fajr;
    const iftarTime = todayTimes.maghrib;
    let nextLabel = 'SAHRI ENDS IN';
    let target = sahriTime;

    if (now.getTime() < sahriTime.getTime()) {
      nextLabel = 'SAHRI ENDS IN';
      target = sahriTime;
    } else if (now.getTime() < iftarTime.getTime()) {
      nextLabel = 'IFTAR IN';
      target = iftarTime;
    } else {
      nextLabel = 'NEXT SAHRI IN';
      target = tomorrowTimes.fajr;
    }

    return {
      sahriTime,
      iftarTime,
      nextLabel,
      remainingMs: Math.max(0, target.getTime() - now.getTime()),
    };
  }, [
    settings.location,
    settings.calculationMethod,
    settings.madhab,
    settings.prayerAdjustments,
    now,
  ]);

  const counts = useMemo(() => {
    let fasted = 0;
    let qaza = 0;
    for (let d = 1; d <= 30; d++) {
      if (days[d] === 'fasted') fasted++;
      else if (days[d] === 'qaza') qaza++;
    }
    return { fasted, qaza, left: Math.max(0, 30 - fasted - qaza) };
  }, [days]);

  const handleListen = (id: string, text: string) => {
    toggleSpeakText({
      id,
      text,
      language: 'ar-SA',
      rate: 0.82,
      onStartCallback: () => {
        stopAdhan();
        if (isPlaying) togglePlayPause();
      },
    });
  };

  return (
    <View style={styles.root}>
      {/* Hero Countdown Card */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <IslamicPattern color="#F2D67B" opacity={0.1} size={52} />
        {onHideFromHome ? (
          <Pressable
            onPress={onHideFromHome}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Hide Ramadan card from Home"
            style={styles.hideCornerBtn}>
            <Ionicons name="eye-off-outline" size={14} color="#F2D67B" />
          </Pressable>
        ) : null}
        <Text style={styles.heroEyebrow}>{schedule.nextLabel}</Text>
        <Text style={styles.heroCountdown}>
          {formatCountdown(schedule.remainingMs)}
        </Text>

        <View style={styles.timesRow}>
          <View style={styles.timeBox}>
            <Ionicons name="moon-outline" size={16} color="#F2D67B" />
            <Text style={styles.timeLabel}>Sahri Ends</Text>
            <Text style={styles.timeValue}>
              {formatPrayerTime(schedule.sahriTime)}
            </Text>
          </View>
          <View style={styles.timeDivider} />
          <View style={styles.timeBox}>
            <Ionicons name="sunny-outline" size={16} color="#F2D67B" />
            <Text style={styles.timeLabel}>Iftar Time</Text>
            <Text style={styles.timeValue}>
              {formatPrayerTime(schedule.iftarTime)}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* 30-Day Fasting Tracker */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={styles.cardTopRow}>
          <View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              30-Day Fasting Tracker
            </Text>
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              Tap a day: Fasted → Qaza → Unmarked
            </Text>
          </View>
          <Pressable
            onPress={handleReset}
            style={[styles.resetPill, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.resetText, { color: colors.textSecondary }]}>
              {confirmReset ? 'Tap Again' : 'Reset'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.summaryRow}>
          <View style={[styles.statPill, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.statNum, { color: colors.primary }]}>
              {counts.fasted}
            </Text>
            <Text style={[styles.statLbl, { color: colors.primary }]}>Fasted</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.goldSoft }]}>
            <Text style={[styles.statNum, { color: colors.gold }]}>
              {counts.qaza}
            </Text>
            <Text style={[styles.statLbl, { color: colors.gold }]}>Qaza</Text>
          </View>
          <View
            style={[styles.statPill, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.statNum, { color: colors.text }]}>
              {counts.left}
            </Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>Left</Text>
          </View>
        </View>

        <View style={styles.grid}>
          {Array.from({ length: 30 }, (_, i) => {
            const d = i + 1;
            const st = days[d] ?? 'unmarked';
            const bg =
              st === 'fasted'
                ? colors.primary
                : st === 'qaza'
                ? colors.gold
                : colors.surfaceElevated;
            const border =
              st === 'fasted'
                ? colors.primary
                : st === 'qaza'
                ? colors.gold
                : colors.border;
            const fg =
              st === 'fasted'
                ? '#FAF6EE'
                : st === 'qaza'
                ? '#043528'
                : colors.text;
            return (
              <Pressable
                key={d}
                onPress={() => toggleDay(d)}
                style={[styles.dayCell, { backgroundColor: bg, borderColor: border }]}>
                <Text style={[styles.dayText, { color: fg }]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Sahri & Iftar Duas */}
      {showDuas
        ? FASTING_DUAS.map((dua) => {
            const speaking = activeSpeechId === dua.id;
            return (
              <View
                key={dua.id}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                ]}>
                <View style={styles.cardTopRow}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {showBn && !showEn ? dua.labelBn : dua.labelEn}
                  </Text>
                  <Pressable
                    onPress={() => handleListen(dua.id, dua.arabic)}
                    style={[
                      styles.audioPill,
                      {
                        backgroundColor: speaking ? colors.gold : colors.primarySoft,
                      },
                    ]}>
                    <Ionicons
                      name={speaking ? 'stop' : 'volume-high-outline'}
                      size={14}
                      color={speaking ? '#043528' : colors.primary}
                    />
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 11,
                        color: speaking ? '#043528' : colors.primary,
                      }}>
                      {speaking ? 'Stop' : 'Listen'}
                    </Text>
                  </Pressable>
                </View>

                <Text style={[styles.arabicText, { color: colors.text }]}>
                  {dua.arabic}
                </Text>

                {showEn ? (
                  <View style={styles.transBlock}>
                    <Text style={[styles.transText, { color: colors.gold }]}>
                      {dua.transEn}
                    </Text>
                    <Text style={[styles.meaningText, { color: colors.textSecondary }]}>
                      {dua.meaningEn}
                    </Text>
                  </View>
                ) : null}

                {showBn ? (
                  <View style={styles.transBlock}>
                    <Text style={[styles.transBn, { color: colors.gold }]}>
                      {dua.transBn}
                    </Text>
                    <Text style={[styles.meaningBn, { color: colors.textSecondary }]}>
                      {dua.meaningBn}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  hero: {
    borderRadius: 22,
    padding: Spacing.lg,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.38)',
    position: 'relative',
  },
  hideCornerBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242, 214, 123, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  heroEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: '#F2D67B',
  },
  heroCountdown: {
    fontFamily: Fonts.bold,
    fontSize: 34,
    color: '#FAF6EE',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  timesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(242, 214, 123, 0.22)',
  },
  timeBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  timeDivider: {
    width: 1,
    height: 44,
    backgroundColor: 'rgba(242, 214, 123, 0.25)',
  },
  timeLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: 'rgba(250, 246, 238, 0.78)',
  },
  timeValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: '#FAF6EE',
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  cardSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 1,
  },
  resetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  resetText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: Radii.md,
  },
  statNum: {
    fontFamily: Fonts.bold,
    fontSize: 18,
  },
  statLbl: {
    fontFamily: Fonts.semiBold,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  dayCell: {
    width: '14%',
    aspectRatio: 1,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  arabicText: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
    lineHeight: 40,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  transBlock: {
    gap: 3,
  },
  transText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  meaningText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  transBn: {
    fontFamily: Fonts.banglaSemiBold,
    fontSize: 12,
    lineHeight: 19,
  },
  meaningBn: {
    fontFamily: Fonts.bangla,
    fontSize: 12,
    lineHeight: 19,
  },
});
