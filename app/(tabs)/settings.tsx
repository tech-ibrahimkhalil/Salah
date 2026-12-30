import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AdhanAdjustModal } from '@/src/components/AdhanAdjustModal';
import { DeveloperCard } from '@/src/components/DeveloperCard';
import { LocationPickerModal } from '@/src/components/LocationPickerModal';
import { PermissionsCheckCard } from '@/src/components/PermissionsCheckCard';
import { reloadRamadanFromStorage } from '@/src/components/RamadanPanel';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { APP_VERSION, GITHUB_OWNER, GITHUB_REPO } from '@/src/config/appConfig';
import { useAudio } from '@/src/context/AudioContext';
import { useSalahLog } from '@/src/context/SalahLogContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { useUpdate } from '@/src/context/UpdateContext';
import { MUEZZINS, RECITERS } from '@/src/data/audioCatalog';
import { scheduleTestAdhanNotification } from '@/src/services/notificationService';
import {
  canUseNativeFullScreenIntent,
  hasNativeDndPolicyAccess,
  isNativeAdhanAvailable,
  isNativeAdhanPlaying,
  openNativeDndPolicySettings,
} from '@/src/services/nativeAdhanService';
import { CALCULATION_METHODS, FARD_PRAYERS, PRAYER_META } from '@/src/services/prayerService';
import { getCachedSurahCount } from '@/src/services/quranService';
import { exportUserDataBackup, importUserDataBackup } from '@/src/services/updateService';
import { useAppStrings } from '@/src/i18n/translations';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type {
  AutoSilentDelayMin,
  AutoSilentDurationMin,
  FardPrayerName,
  PrayerAlertMode,
  RamadanHomeMode,
  ThemeMode,
  TranslationLanguage,
} from '@/src/types';

export default function SettingsScreen() {
  const { colors, themeMode, setThemeMode, reloadThemeFromStorage } = useAppTheme();
  const isFocused = useIsFocused();
  const { reloadLogsFromStorage } = useSalahLog();
  const { t } = useAppStrings();
  const {
    settings,
    setCalculationMethod,
    setMadhab,
    setMuezzin,
    setPrayerAlert,
    setDefaultReciter,
    setArabicFontSize,
    setShowTranslation,
    setTranslationLanguage,
    setDailyReflectionReminder,
    setAppLanguage,
    setReadingTheme,
    setRamadanHomeMode,
    setPreAdhanMinutes,
    setJumuahKahfReminder,
    setStickyPrayerBar,
    setAdhanOverrideSilent,
    setFajrFadeIn,
    setPrayerAutoSilentEnabled,
    setPrayerAutoSilentDelayMin,
    setPrayerAutoSilentDurationMin,
    reloadSettingsFromStorage,
  } = useSettings();
  const { previewMuezzinId, adhanPlaying, togglePreviewMuezzin, stopAdhan } = useAudio();
  const { updateInfo, checkStatus, statusMessage: updateStatusMsg, checkNow, openUpdateModal } =
    useUpdate();

  const [locationOpen, setLocationOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [cachedSurahs, setCachedSurahs] = useState(0);
  const [nativeAdhanActive, setNativeAdhanActive] = useState(false);
  const [dndAllowed, setDndAllowed] = useState<boolean | null>(null);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => {
      sub.remove();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isNativeAdhanAvailable() || !isFocused || !appActive) return;
    const poll = () => {
      isNativeAdhanPlaying().then(setNativeAdhanActive).catch(() => {});
      hasNativeDndPolicyAccess().then(setDndAllowed).catch(() => {});
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [isFocused, appActive]);

  const handlePasteRestore = async () => {
    try {
      const txt = await Clipboard.getStringAsync();
      if (txt) setRestoreText(txt);
    } catch {}
  };

  const handleRestoreBackup = async () => {
    try {
      const res = await importUserDataBackup(restoreText);
      await Promise.all([
        reloadSettingsFromStorage(),
        reloadLogsFromStorage(),
        reloadThemeFromStorage(),
        reloadRamadanFromStorage(),
      ]);
      setRestoreMsg(`Restored ${res.restoredKeys} data section(s) and applied immediately!`);
      flashStatus(`Backup restored & applied (${res.restoredKeys} sections).`);
    } catch (err) {
      setRestoreMsg(err instanceof Error ? err.message : 'Restore failed.');
    }
  };

  const handleCopyBackup = async () => {
    try {
      const json = await exportUserDataBackup();
      await Clipboard.setStringAsync(json);
      flashStatus('Data backup copied to clipboard (Salah logs, Qaza, custom Adhan times & settings).');
    } catch {
      flashStatus('Could not export backup right now.');
    }
  };

  const customAdjustedCount = FARD_PRAYERS.filter((p) => {
    const adj = settings.prayerAdjustments[p];
    if (!adj || adj.mode === 'auto') return false;
    if (adj.mode === 'offset' && adj.offsetMinutes === 0) return false;
    return true;
  }).length;

  useEffect(() => {
    getCachedSurahCount().then(setCachedSurahs).catch(() => {});
  }, []);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(
      () => setStatusMessage((prev) => (prev === msg ? null : prev)),
      4000
    );
  };

  const handleTestNotification = async () => {
    if (Platform.OS === 'web') {
      flashStatus('Native loud Adhan alarms run on Android APK builds. Use the Play buttons above to preview Adhan audio on web.');
      return;
    }
    const res = await scheduleTestAdhanNotification(settings.muezzin, {
      city: settings.location.city,
      overrideSilent: settings.adhanOverrideSilent ?? true,
    });
    if (res.ok && res.mode === 'native_alarm') {
      const fullScreenOk = await canUseNativeFullScreenIntent();
      if (fullScreenOk === false) {
        flashStatus(
          'Loud Adhan scheduled in 5s! Allow "Lock-Screen Full Alert" in Permissions below so it wakes your lock screen on Android 14+.'
        );
      } else {
        flashStatus('Loud Adhan alarm scheduled in 5s! Lock your screen now to test full alarm playback.');
      }
    } else if (res.ok) {
      flashStatus('Test Adhan notification scheduled! It will arrive in 5 seconds.');
    } else {
      flashStatus('Please allow notifications & exact alarms in device settings to test Adhan.');
    }
  };

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>{t.settingsTitle}</Text>
        <Text style={[styles.pageSub, { color: colors.textMuted }]}>
          {t.settingsSub}
        </Text>

        {/* App Language & Reading Comfort */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          {t.sectionLanguageReading}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.appLanguageTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {t.appLanguageSub}
              </Text>
            </View>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(['en', 'bn'] as const).map((lng) => {
                const active = (settings.appLanguage ?? 'en') === lng;
                return (
                  <Pressable
                    key={lng}
                    onPress={() => setAppLanguage(lng)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily: lng === 'bn' ? Fonts.banglaSemiBold : Fonts.semiBold,
                        fontSize: 11,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {lng === 'en' ? 'English' : 'বাংলা'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.readingThemeTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {t.readingThemeSub}
              </Text>
            </View>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(
                [
                  { key: 'default', label: t.themeDefault },
                  { key: 'sepia', label: t.themeSepia },
                  { key: 'amoled', label: t.themeAmoled },
                ] as const
              ).map((rt) => {
                const active = (settings.readingTheme ?? 'default') === rt.key;
                return (
                  <Pressable
                    key={rt.key}
                    onPress={() => setReadingTheme(rt.key)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 10.5,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {rt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.alertRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.ramadanHomeTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {(() => {
                  const m = settings.ramadanHomeMode ?? 'show';
                  const isBn = (settings.appLanguage ?? 'en') === 'bn';
                  if (m === 'auto') {
                    return isBn
                      ? 'রমজান মাসে অটো চালু হবে (অন্য সময়ে লুকানো)'
                      : 'Auto-shows during Ramadan, hidden otherwise';
                  }
                  if (m === 'hide') {
                    return isBn
                      ? 'হোম পেজে লুকানো থাকবে (রমজানেও)'
                      : 'Hidden on Home (even during Ramadan)';
                  }
                  return t.ramadanHomeSub;
                })()}
              </Text>
            </View>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(
                [
                  { key: 'auto', label: t.modeAuto },
                  { key: 'show', label: t.modeShow },
                  { key: 'hide', label: t.modeHide },
                ] as { key: RamadanHomeMode; label: string }[]
              ).map((opt) => {
                const active = (settings.ramadanHomeMode ?? 'show') === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setRamadanHomeMode(opt.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ramadan card on Home: ${opt.label}`}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 10.5,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Muezzin Adhan Studio */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          {t.sectionMuezzin}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {MUEZZINS.map((m, idx) => {
            const selected = settings.muezzin === m.id;
            const previewing = previewMuezzinId === m.id && adhanPlaying;
            return (
              <View
                key={m.id}
                style={[
                  styles.row,
                  idx < MUEZZINS.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderSubtle,
                  },
                ]}>
                <Pressable
                  onPress={() => setMuezzin(m.id)}
                  style={styles.rowLeft}>
                  <Ionicons
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={21}
                    color={selected ? colors.primary : colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      {m.name}
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                      {m.origin}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => togglePreviewMuezzin(m.id)}
                  style={[
                    styles.previewPill,
                    {
                      backgroundColor: previewing
                        ? colors.gold
                        : colors.primarySoft,
                    },
                  ]}>
                  <Ionicons
                    name={previewing ? 'stop' : 'play'}
                    size={13}
                    color={previewing ? '#043528' : colors.primary}
                  />
                  <Text
                    style={{
                      fontFamily: Fonts.semiBold,
                      fontSize: 11,
                      color: previewing ? '#043528' : colors.primary,
                    }}>
                    {previewing ? 'Stop' : 'Play'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
          {previewMuezzinId && adhanPlaying ? (
            <Pressable
              onPress={stopAdhan}
              style={[styles.stopAllBar, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.stopAllText, { color: colors.text }]}>
                Playing Adhan preview — tap to stop
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* 5x Prayer Alert Controls */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          {t.sectionPrayerAlerts}
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {FARD_PRAYERS.map((prayer, idx) => {
            const current = settings.prayerAlerts[prayer];
            return (
              <View
                key={prayer}
                style={[
                  styles.alertRow,
                  idx < FARD_PRAYERS.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.borderSubtle,
                  },
                ]}>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    {PRAYER_META[prayer].label}
                  </Text>
                  <Text style={[styles.arabicMini, { color: colors.textMuted }]}>
                    {PRAYER_META[prayer].arabic}
                  </Text>
                </View>

                <View
                  style={[
                    styles.modeSeg,
                    { backgroundColor: colors.surfaceElevated },
                  ]}>
                  {(['adhan', 'vibrate', 'silent'] as PrayerAlertMode[]).map((mode) => {
                    const active = current === mode;
                    return (
                      <Pressable
                        key={mode}
                        onPress={() => setPrayerAlert(prayer, mode)}
                        style={[
                          styles.modeBtn,
                          active && { backgroundColor: colors.primary },
                        ]}>
                        <Text
                          style={{
                            fontFamily: Fonts.semiBold,
                            fontSize: 11,
                            color: active ? '#FAF6EE' : colors.textSecondary,
                            textTransform: 'capitalize',
                          }}>
                          {mode}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}

          <View
            style={[
              styles.alertRow,
              {
                borderTopWidth: 1,
                borderTopColor: colors.borderSubtle,
              },
            ]}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Daily Morning Reflection
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                Authentic Hadith or Ayah reminder at 7:30 AM
              </Text>
            </View>
            <Switch
              value={settings.dailyReflectionReminder}
              onValueChange={setDailyReflectionReminder}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {/* Pre-Adhan Reminder */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.preAdhanTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {t.preAdhanSub}
              </Text>
            </View>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {([0, 10, 15] as const).map((mins) => {
                const active = (settings.preAdhanMinutes ?? 0) === mins;
                return (
                  <Pressable
                    key={mins}
                    onPress={() => setPreAdhanMinutes(mins)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 11,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {mins === 0 ? t.off : `${mins}m`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Jumu'ah Surah Al-Kahf Reminder */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.jumuahKahfTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {t.jumuahKahfSub}
              </Text>
            </View>
            <Switch
              value={settings.jumuahKahfReminder ?? true}
              onValueChange={setJumuahKahfReminder}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {/* Persistent Prayer Bar (Android) */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t.stickyBarTitle}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {t.stickyBarSub}
              </Text>
            </View>
            <Switch
              value={settings.stickyPrayerBar ?? false}
              onValueChange={setStickyPrayerBar}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {/* Loud Alarm Mode (Override Silent / Vibrate on Android) */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'লাউড অ্যালার্ম মোড (সাইলেন্ট ওভাররাইড)'
                  : 'Loud Alarm Mode (Override Silent)'}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'ফোন সাইলেন্ট বা লক থাকলেও Alarm ভলিউমে পূর্ণ আজান বাজবে'
                  : 'Plays full Adhan on the Alarm stream even when muted or locked'}
              </Text>
            </View>
            <Switch
              value={settings.adhanOverrideSilent ?? true}
              onValueChange={setAdhanOverrideSilent}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {/* Fajr Gentle Fade-In */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'ফজরে ধীরে ধীরে সাউন্ড বৃদ্ধি (Fade-In)'
                  : 'Fajr Gentle Fade-In'}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'ভোরের আজান ১৫ সেকেন্ডে ধীরে ধীরে লাউড হবে'
                  : 'Gradually raises Fajr Adhan volume over 15 seconds'}
              </Text>
            </View>
            <Switch
              value={settings.fajrFadeIn ?? true}
              onValueChange={setFajrFadeIn}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {/* Prayer Auto-Silent (Masjid Mode) */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'মসজিদ অটো-সাইলেন্ট মোড'
                  : 'Prayer Auto-Silent (Masjid Mode)'}
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {(settings.appLanguage ?? 'en') === 'bn'
                  ? 'নামাজের সময় ফোন অটো ভাইব্রেট হয়ে পরে নরমাল হবে'
                  : 'Auto-switches phone to Vibrate during Salah, then restores'}
              </Text>
            </View>
            <Switch
              value={settings.prayerAutoSilentEnabled ?? false}
              onValueChange={setPrayerAutoSilentEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          {settings.prayerAutoSilentEnabled ? (
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 10,
                gap: 10,
                borderBottomWidth: 1,
                borderBottomColor: colors.borderSubtle,
                backgroundColor: colors.surfaceElevated,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: colors.textSecondary }}>
                  {(settings.appLanguage ?? 'en') === 'bn' ? 'আজানের পর শুরু' : 'Start after Adhan'}
                </Text>
                <View style={[styles.modeSeg, { backgroundColor: colors.surface }]}>
                  {([5, 10, 15] as AutoSilentDelayMin[]).map((m) => {
                    const active = (settings.prayerAutoSilentDelayMin ?? 10) === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setPrayerAutoSilentDelayMin(m)}
                        style={[styles.modeBtn, active && { backgroundColor: colors.primary }]}>
                        <Text
                          style={{
                            fontFamily: Fonts.semiBold,
                            fontSize: 10.5,
                            color: active ? '#FAF6EE' : colors.textSecondary,
                          }}>
                          {m}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontFamily: Fonts.medium, fontSize: 12, color: colors.textSecondary }}>
                  {(settings.appLanguage ?? 'en') === 'bn' ? 'সাইলেন্ট থাকবে' : 'Duration'}
                </Text>
                <View style={[styles.modeSeg, { backgroundColor: colors.surface }]}>
                  {([15, 20, 30, 45] as AutoSilentDurationMin[]).map((m) => {
                    const active = (settings.prayerAutoSilentDurationMin ?? 20) === m;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => setPrayerAutoSilentDurationMin(m)}
                        style={[styles.modeBtn, active && { backgroundColor: colors.primary }]}>
                        <Text
                          style={{
                            fontFamily: Fonts.semiBold,
                            fontSize: 10.5,
                            color: active ? '#FAF6EE' : colors.textSecondary,
                          }}>
                          {m}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {Platform.OS === 'android' && isNativeAdhanAvailable() ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ fontFamily: Fonts.medium, fontSize: 11.5, color: colors.textMuted, flex: 1 }}>
                    DND / Ringer Access
                  </Text>
                  <Pressable
                    onPress={() => {
                      openNativeDndPolicySettings().catch(() => {});
                    }}
                    style={[
                      styles.modeBtn,
                      {
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: Radii.pill,
                        backgroundColor: dndAllowed ? colors.primarySoft : colors.goldSoft,
                        borderWidth: 1,
                        borderColor: dndAllowed ? colors.primary : colors.goldBorder,
                      },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.bold,
                        fontSize: 10.5,
                        color: dndAllowed ? colors.primary : colors.gold,
                      }}>
                      {dndAllowed ? 'Allowed' : 'Allow'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.alertRow}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: 10 }}>
              <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {(settings.appLanguage ?? 'en') === 'bn'
                    ? 'অটো-আজান চালু আছে'
                    : 'Auto-Adhan Active'}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  {(settings.appLanguage ?? 'en') === 'bn'
                    ? 'অ্যাপ না খুললেও প্রতিদিন অটোমেটিক আজান বাজবে'
                    : 'Plays automatically every day — even without opening the app'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={handleTestNotification}
              accessibilityRole="button"
              accessibilityLabel="Test Adhan in 5 seconds"
              style={[
                styles.modeBtn,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: Radii.pill,
                  backgroundColor: colors.primary,
                },
              ]}>
              <Ionicons name="notifications-outline" size={14} color={colors.goldBright} />
              <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#FAF6EE' }}>
                Test (5s)
              </Text>
            </Pressable>
          </View>

          {nativeAdhanActive ? (
            <Pressable
              onPress={() => {
                stopAdhan();
                setNativeAdhanActive(false);
                flashStatus('Adhan stopped.');
              }}
              style={[
                styles.actionBtn,
                {
                  marginHorizontal: 14,
                  marginBottom: 12,
                  backgroundColor: colors.danger,
                },
              ]}>
              <Ionicons name="stop-circle-outline" size={16} color="#FAF6EE" />
              <Text style={styles.actionBtnText}>Stop Adhan</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Permissions & Exact Alarm Check */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          PERMISSIONS & EXACT ALARM CHECK
        </Text>
        <PermissionsCheckCard onStatusMessage={flashStatus} />

        {/* Location & Calculation */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          LOCATION & CALCULATION
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Pressable
            onPress={() => setLocationOpen(true)}
            style={[
              styles.row,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={styles.rowLeft}>
              <Ionicons name="location" size={20} color={colors.gold} />
              <View>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {settings.location.city}, {settings.location.country}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  {settings.location.latitude.toFixed(3)}°,{' '}
                  {settings.location.longitude.toFixed(3)}° ({settings.location.source.toUpperCase()})
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => setAdjustOpen(true)}
            style={[
              styles.row,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={styles.rowLeft}>
              <Ionicons name="time-outline" size={20} color={colors.primary} />
              <View>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Adjust Adhan Times
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  {customAdjustedCount > 0
                    ? `${customAdjustedCount} prayer${customAdjustedCount === 1 ? '' : 's'} customized for your Masjid`
                    : 'All prayers using automatic calculation'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          {/* Madhab Selector */}
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                Asr School (Madhab)
              </Text>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                Standard vs Hanafi shadow ratio
              </Text>
            </View>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(['shafi', 'hanafi'] as const).map((m) => {
                const active = settings.madhab === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setMadhab(m)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 11,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {m === 'shafi' ? 'Shafi‘i' : 'Hanafi'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Calculation Method List */}
          <View style={styles.methodWrap}>
            <Text style={[styles.rowTitle, { color: colors.text, marginBottom: 6 }]}>
              Calculation Method
            </Text>
            <View style={styles.methodGrid}>
              {CALCULATION_METHODS.map((m) => {
                const active = settings.calculationMethod === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setCalculationMethod(m.key)}
                    style={[
                      styles.methodPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 12,
                        color: active ? '#FAF6EE' : colors.text,
                      }}>
                      {m.key === 'MuslimWorldLeague'
                        ? 'MWL'
                        : m.key === 'NorthAmerica'
                        ? 'ISNA'
                        : m.key === 'UmmAlQura'
                        ? 'Umm al-Qura'
                        : m.key}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Appearance Theme */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border, padding: 14 },
          ]}>
          <Text style={[styles.rowTitle, { color: colors.text, marginBottom: 10 }]}>
            Emerald & Gold Theme
          </Text>
          <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
            {(
              [
                { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
                { key: 'light', label: 'Parchment', icon: 'sunny-outline' },
                { key: 'dark', label: 'Night', icon: 'moon-outline' },
              ] as {
                key: ThemeMode;
                label: string;
                icon: React.ComponentProps<typeof Ionicons>['name'];
              }[]
            ).map((t) => {
              const active = themeMode === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setThemeMode(t.key)}
                  style={[
                    styles.themeBtn,
                    active && { backgroundColor: colors.primary },
                  ]}>
                  <Ionicons
                    name={t.icon}
                    size={14}
                    color={active ? '#F2D67B' : colors.textSecondary}
                  />
                  <Text
                    style={{
                      fontFamily: Fonts.semiBold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.textSecondary,
                    }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Quran Defaults & Offline Cache */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          QURAN & STORAGE
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              Show Translation
            </Text>
            <Switch
              value={settings.showTranslation}
              onValueChange={setShowTranslation}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.goldBright}
            />
          </View>

          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              Translation Language
            </Text>
            <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
              {(
                [
                  { key: 'en', label: 'English' },
                  { key: 'bn', label: 'বাংলা' },
                  { key: 'both', label: 'Both' },
                ] as { key: TranslationLanguage; label: string }[]
              ).map((opt) => {
                const active = settings.translationLanguage === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setTranslationLanguage(opt.key)}
                    style={[
                      styles.modeBtn,
                      active && { backgroundColor: colors.primary },
                    ]}>
                    <Text
                      style={{
                        fontFamily:
                          opt.key === 'bn' ? Fonts.banglaSemiBold : Fonts.semiBold,
                        fontSize: 11,
                        color: active ? '#FAF6EE' : colors.textSecondary,
                      }}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.alertRow,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              Arabic Font Size ({settings.arabicFontSize}px)
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setArabicFontSize(settings.arabicFontSize - 2)}
                style={[styles.stepBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.stepText, { color: colors.text }]}>A-</Text>
              </Pressable>
              <Pressable
                onPress={() => setArabicFontSize(settings.arabicFontSize + 2)}
                style={[styles.stepBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.stepText, { color: colors.text }]}>A+</Text>
              </Pressable>
            </View>
          </View>

          <View
            style={[
              styles.methodWrap,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <Text style={[styles.rowTitle, { color: colors.text, marginBottom: 6 }]}>
              Default Qari (Reciter)
            </Text>
            <View style={styles.methodGrid}>
              {RECITERS.map((r) => {
                const active = settings.defaultReciter === r.id;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => setDefaultReciter(r.id)}
                    style={[
                      styles.methodPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 11,
                        color: active ? '#FAF6EE' : colors.text,
                      }}>
                      {r.name.split(' ').slice(-1)[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.primary} />
              <View>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Offline Quran Library
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  All {cachedSurahs} Surahs & Hafezi 15L are inbuilt offline
                </Text>
              </View>
            </View>
            <Text style={{ fontFamily: Fonts.bold, fontSize: 11, color: colors.primary }}>
              Ready
            </Text>
          </View>
        </View>

        {/* App Updates & Data Backup */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          APP UPDATES & DATA BACKUP
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: updateInfo ? colors.gold : colors.border },
          ]}>
          <View
            style={[
              styles.row,
              { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
            ]}>
            <View style={styles.rowLeft}>
              <View style={[styles.appLogoThumb, { borderColor: colors.goldBorder }]}>
                <Image
                  source={require('../../assets/images/icon.png')}
                  style={styles.appLogoThumbImg}
                  resizeMode="cover"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Salah v{APP_VERSION}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                  {GITHUB_OWNER}/{GITHUB_REPO}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.previewPill,
                {
                  backgroundColor: updateInfo
                    ? colors.goldSoft
                    : colors.primarySoft,
                },
              ]}>
              <Text
                style={{
                  fontFamily: Fonts.bold,
                  fontSize: 10,
                  color: updateInfo ? colors.gold : colors.primary,
                }}>
                {updateInfo
                  ? `${updateInfo.tagName} New`
                  : checkStatus === 'up_to_date'
                  ? 'Up to date'
                  : 'GitHub'}
              </Text>
            </View>
          </View>

          {updateStatusMsg ? (
            <View
              style={[
                styles.updateStatusBanner,
                {
                  backgroundColor:
                    checkStatus === 'available'
                      ? colors.goldSoft
                      : checkStatus === 'error'
                      ? colors.surfaceElevated
                      : colors.primarySoft,
                  borderColor:
                    checkStatus === 'available'
                      ? colors.goldBorder
                      : checkStatus === 'error'
                      ? colors.danger
                      : colors.primary,
                },
              ]}>
              <Ionicons
                name={
                  checkStatus === 'available'
                    ? 'cloud-download-outline'
                    : checkStatus === 'error'
                    ? 'alert-circle-outline'
                    : 'checkmark-circle'
                }
                size={16}
                color={
                  checkStatus === 'available'
                    ? colors.gold
                    : checkStatus === 'error'
                    ? colors.danger
                    : colors.primary
                }
              />
              <Text style={[styles.updateStatusText, { color: colors.text }]}>
                {updateStatusMsg}
              </Text>
            </View>
          ) : null}

          <View style={styles.notifActions}>
            <Pressable
              onPress={() => (updateInfo ? openUpdateModal() : checkNow(false))}
              disabled={checkStatus === 'checking'}
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
              {checkStatus === 'checking' ? (
                <ActivityIndicator size="small" color="#F2D67B" />
              ) : (
                <Ionicons
                  name={updateInfo ? 'cloud-download-outline' : 'refresh'}
                  size={15}
                  color={colors.goldBright}
                />
              )}
              <Text style={styles.actionBtnText}>
                {checkStatus === 'checking'
                  ? 'Checking...'
                  : updateInfo
                  ? `Update to ${updateInfo.tagName}`
                  : 'Check for Updates'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCopyBackup}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.goldSoft,
                  borderColor: colors.goldBorder,
                  borderWidth: 1,
                },
              ]}>
              <Ionicons name="copy-outline" size={15} color={colors.gold} />
              <Text style={[styles.actionBtnText, { color: colors.text }]}>
                Backup
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setRestoreMsg(null);
                setRestoreOpen(true);
              }}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderWidth: 1,
                },
              ]}>
              <Ionicons name="cloud-upload-outline" size={15} color={colors.primary} />
              <Text style={[styles.actionBtnText, { color: colors.text }]}>
                Restore
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.notifNote, { color: colors.textMuted }]}>
            Updates install in-place using the same app signature, keeping all your Salah
            logs, Qaza records, custom Adhan times & bookmarks safe.
          </Text>
        </View>

        {/* Developer Card */}
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          DEVELOPER
        </Text>
        <DeveloperCard />

        <Text style={[styles.footerCredit, { color: colors.textMuted }]}>
          Salah v{APP_VERSION} • Call for Prayer, Call for Jannah
        </Text>
      </ScrollView>

      <LocationPickerModal
        visible={locationOpen}
        onClose={() => setLocationOpen(false)}
      />
      <AdhanAdjustModal
        visible={adjustOpen}
        onClose={() => setAdjustOpen(false)}
      />

      {statusMessage ? (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              position: 'absolute',
              left: Spacing.lg,
              right: Spacing.lg,
              bottom: 16,
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              shadowColor: '#000',
              shadowOpacity: 0.18,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 8,
            },
          ]}>
          <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
          <Text style={[styles.toastText, { color: colors.text }]}>
            {statusMessage}
          </Text>
        </View>
      ) : null}

      {/* Restore Backup Modal */}
      <Modal
        visible={restoreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRestoreOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.restoreBackdrop}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View
              style={[
                styles.restoreSheet,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
            <View style={styles.restoreHeader}>
              <Text style={[styles.rowTitle, { color: colors.text, fontSize: 16 }]}>
                Restore Backup Data
              </Text>
              <Pressable onPress={() => setRestoreOpen(false)}>
                <Ionicons name="close" size={20} color={colors.text} />
              </Pressable>
            </View>
            <Text style={[styles.rowSub, { color: colors.textMuted, lineHeight: 17 }]}>
              Paste your previously copied Salah backup JSON to restore Salah logs, Qaza
              records, Ramadan tracker, Khatam progress & settings.
            </Text>
            <TextInput
              value={restoreText}
              onChangeText={setRestoreText}
              multiline
              placeholder='{"app":"Salah","data":{...}}'
              placeholderTextColor={colors.textMuted}
              style={[
                styles.restoreInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            {restoreMsg ? (
              <Text style={[styles.restoreMsg, { color: colors.gold }]}>{restoreMsg}</Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={handlePasteRestore}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    borderWidth: 1,
                  },
                ]}>
                <Ionicons name="clipboard-outline" size={14} color={colors.gold} />
                <Text style={[styles.actionBtnText, { color: colors.text }]}>Paste</Text>
              </Pressable>
              <Pressable
                onPress={handleRestoreBackup}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
                <Ionicons name="checkmark-circle-outline" size={14} color="#F2D67B" />
                <Text style={styles.actionBtnText}>Restore Now</Text>
              </Pressable>
            </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 36,
    gap: 12,
  },
  pageTitle: {
    fontFamily: Fonts.bold,
    fontSize: 25,
  },
  pageSub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    marginTop: -8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  toastText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  sectionHeader: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 1.1,
    marginTop: 6,
    marginBottom: -4,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  rowSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 1,
  },
  arabicMini: {
    fontFamily: Fonts.arabic,
    fontSize: 14,
    marginTop: -2,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  stopAllBar: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  stopAllText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  modeSeg: {
    flexDirection: 'row',
    borderRadius: Radii.md,
    padding: 3,
    gap: 2,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radii.sm,
  },
  notifActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    paddingBottom: 6,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.lg,
  },
  actionBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  notifNote: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 4,
  },
  updateStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: -2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  updateStatusText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  appLogoThumb: {
    width: 38,
    height: 38,
    borderRadius: 11,
    overflow: 'hidden',
    borderWidth: 1,
    backgroundColor: '#0D352B',
  },
  appLogoThumbImg: {
    width: '100%',
    height: '100%',
  },
  methodWrap: {
    padding: 14,
  },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  methodPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.md,
  },
  stepText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  footerCredit: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
  restoreBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  restoreSheet: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  restoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  restoreInput: {
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: 10,
    minHeight: 110,
    maxHeight: 180,
    fontFamily: Fonts.regular,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  restoreMsg: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    lineHeight: 17,
  },
});
