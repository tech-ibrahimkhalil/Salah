import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getMuezzin } from '@/src/data/audioCatalog';
import { DAILY_REFLECTIONS } from '@/src/data/duas';
import {
  cancelAllNativeAdhanAlarms,
  isNativeAdhanAvailable,
  scheduleNativeTestAdhan,
  syncNativeAdhanConfig,
} from '@/src/services/nativeAdhanService';
import {
  formatPrayerTime,
  getAdjustedPrayerTimesForDate,
  getDailySchedule,
  PRAYER_META,
} from '@/src/services/prayerService';
import type { AppSettings, FardPrayerName, MuezzinId } from '@/src/types';

export const ADHAN_CHANNEL_MAKKAH = 'adhan-makkah-v2';
export const ADHAN_CHANNEL_MADINAH = 'adhan-madinah-v2';
export const ADHAN_CHANNEL_ALAQSA = 'adhan-alaqsa-v2';
export const ADHAN_CHANNEL_ALAFASY = 'adhan-alafasy-v2';
const LEGACY_ADHAN_CHANNELS = [
  'adhan-makkah',
  'adhan-madinah',
  'adhan-alaqsa',
  'adhan-alafasy',
];
export const VIBRATE_CHANNEL = 'prayer-vibrate';
export const DAILY_REFLECTION_CHANNEL = 'daily-reflection';
export const PRE_ADHAN_CHANNEL = 'pre-adhan-reminder';
export const JUMUAH_KAHF_CHANNEL = 'jumuah-kahf-reminder';
export const PRAYER_BAR_CHANNEL = 'prayer-countdown-bar';
const STICKY_PRAYER_BAR_ID = 'salah-sticky-prayer-bar';

function getAdhanChannelId(muezzinId: MuezzinId): string {
  switch (muezzinId) {
    case 'madinah':
      return ADHAN_CHANNEL_MADINAH;
    case 'alaqsa':
      return ADHAN_CHANNEL_ALAQSA;
    case 'alafasy':
      return ADHAN_CHANNEL_ALAFASY;
    default:
      return ADHAN_CHANNEL_MAKKAH;
  }
}

const FARD_PRAYERS: FardPrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_ARABIC_CALL: Record<FardPrayerName, string> = {
  fajr: 'As-salatu khayrun minan-nawm — Prayer is better than sleep.',
  dhuhr: 'Hayya ‘alas-Salah — Come to prayer.',
  asr: 'Hayya ‘alal-Falah — Come to success.',
  maghrib: 'Allahu Akbar — Time to pray Maghrib.',
  isha: 'Allahu Akbar — Time to pray Isha.',
};

// Foreground notification handler (suppress duplicate sound when Home plays Adhan directly)
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: notification.request.content.data?.type !== 'prayer_adhan',
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    // Remove legacy notification-stream channels so Android creates fresh ALARM-stream channels
    for (const legacyId of LEGACY_ADHAN_CHANNELS) {
      await Notifications.deleteNotificationChannelAsync(legacyId).catch(() => {});
    }

    const alarmAudioAttributes = {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      flags: {
        enforceAudibility: true,
        requestHardwareAudioVideoSynchronization: false,
      },
    };

    await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_MAKKAH, {
      name: 'Adhan Alerts (Makkah)',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'adhan_makkah.mp3',
      audioAttributes: alarmAudioAttributes,
      bypassDnd: true,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#C49A22',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_MADINAH, {
      name: 'Adhan Alerts (Madinah)',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'adhan_madinah.mp3',
      audioAttributes: alarmAudioAttributes,
      bypassDnd: true,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#C49A22',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ALAQSA, {
      name: 'Adhan Alerts (Al-Aqsa)',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'adhan_alaqsa.mp3',
      audioAttributes: alarmAudioAttributes,
      bypassDnd: true,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#C49A22',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ALAFASY, {
      name: 'Adhan Alerts (Alafasy)',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'adhan_alafasy.mp3',
      audioAttributes: alarmAudioAttributes,
      bypassDnd: true,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#C49A22',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(VIBRATE_CHANNEL, {
      name: 'Prayer Reminders (Vibrate)',
      importance: Notifications.AndroidImportance.HIGH,
      sound: null,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#064E3B',
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(DAILY_REFLECTION_CHANNEL, {
      name: 'Daily Morning Reflection',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#E5C158',
      enableVibrate: false,
    });

    await Notifications.setNotificationChannelAsync(PRE_ADHAN_CHANNEL, {
      name: 'Pre-Adhan Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#E5C158',
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(JUMUAH_KAHF_CHANNEL, {
      name: 'Jumu‘ah Surah Al-Kahf Reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#064E3B',
      enableVibrate: true,
    });

    await Notifications.setNotificationChannelAsync(PRAYER_BAR_CHANNEL, {
      name: 'Prayer Schedule Bar',
      importance: Notifications.AndroidImportance.LOW,
      sound: null,
      lightColor: '#064E3B',
      enableVibrate: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch (err) {
    console.warn('Could not configure notification channels:', err);
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    await ensureNotificationChannels();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return requested.granted;
  } catch (err) {
    console.warn('Notification permission check failed:', err);
    return false;
  }
}

export async function syncStickyPrayerNotification(settings: AppSettings): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    if (!settings.stickyPrayerBar) {
      await Notifications.dismissNotificationAsync(STICKY_PRAYER_BAR_ID).catch(() => {});
      return;
    }
    const granted = await requestNotificationPermissions();
    if (!granted) return;
    await ensureNotificationChannels();

    const now = new Date();
    const summary = getDailySchedule(
      settings.location,
      now,
      settings.calculationMethod,
      settings.madhab,
      settings.prayerAdjustments
    );
    const fardLine = summary.schedule
      .filter((s) => s.isFard)
      .map((s) => `${s.label} ${formatPrayerTime(s.time)}`)
      .join(' • ');

    await Notifications.scheduleNotificationAsync({
      identifier: STICKY_PRAYER_BAR_ID,
      content: {
        title: `Next: ${summary.nextPrayerLabel} (${summary.nextPrayerArabic}) at ${formatPrayerTime(summary.nextPrayerTime)}`,
        body: fardLine,
        sticky: true,
        autoDismiss: false,
        sound: false,
        color: '#064E3B',
        data: { type: 'prayer_bar' },
      },
      trigger: { channelId: PRAYER_BAR_CHANNEL },
    });
  } catch (err) {
    console.warn('Could not sync sticky prayer bar:', err);
  }
}

let scheduleInFlight: Promise<{ scheduled: number; permissionGranted: boolean }> | null = null;
let queuedScheduleSettings: AppSettings | null = null;

async function cancelNonUpdateNotifications(): Promise<void> {
  try {
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of existing) {
      if (item.identifier && !item.identifier.startsWith('salah-update-')) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {});
      }
    }
  } catch {
    // Fallback if listing fails
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  }
}

export async function scheduleWeeklyAdhanNotifications(
  settings: AppSettings,
  options?: { requestPermission?: boolean }
): Promise<{ scheduled: number; permissionGranted: boolean }> {
  if (Platform.OS === 'web') {
    return { scheduled: 0, permissionGranted: false };
  }

  if (scheduleInFlight) {
    queuedScheduleSettings = settings;
    return scheduleInFlight;
  }

  const run = async (
    targetSettings: AppSettings
  ): Promise<{ scheduled: number; permissionGranted: boolean }> => {
    try {
      const useNativeAlarm = Platform.OS === 'android' && isNativeAdhanAvailable();
      const overrideSilent = targetSettings.adhanOverrideSilent ?? true;

      // ALWAYS sync native Kotlin config on Android standalone builds even if notification permission
      // is denied/revoked — keeps Widget city, Auto-Silent & silent/city edits accurate.
      let nativeCount: number | null = null;
      if (useNativeAlarm) {
        nativeCount = await syncNativeAdhanConfig({
          latitude: targetSettings.location.latitude,
          longitude: targetSettings.location.longitude,
          city: targetSettings.location.city,
          calculationMethod: targetSettings.calculationMethod,
          madhab: targetSettings.madhab,
          muezzinId: targetSettings.muezzin,
          overrideSilent,
          fajrFadeIn: targetSettings.fajrFadeIn ?? true,
          autoSilentEnabled: targetSettings.prayerAutoSilentEnabled ?? false,
          autoSilentDelayMin: targetSettings.prayerAutoSilentDelayMin ?? 10,
          autoSilentDurationMin: targetSettings.prayerAutoSilentDurationMin ?? 20,
          prayerAlerts: targetSettings.prayerAlerts,
          prayerAdjustments: targetSettings.prayerAdjustments,
        });
      }

      const shouldAsk = options?.requestPermission ?? true;
      let granted = false;
      if (shouldAsk) {
        granted = await requestNotificationPermissions();
      } else {
        const perm = await Notifications.getPermissionsAsync();
        granted = perm.granted;
        if (granted) await ensureNotificationChannels();
      }

      if (!granted) {
        return { scheduled: nativeCount ?? 0, permissionGranted: false };
      }

      await cancelNonUpdateNotifications();

      const muezzin = getMuezzin(targetSettings.muezzin);
      const channelId = getAdhanChannelId(targetSettings.muezzin);
      const now = new Date();
      let scheduled = 0;

      if (useNativeAlarm && nativeCount !== null) {
        scheduled += nativeCount;
        // Keep vibrate-only prayers on expo-notifications (next 3 days)
        for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
          const targetDate = new Date(now);
          targetDate.setDate(now.getDate() + dayOffset);
          const times = getAdjustedPrayerTimesForDate(
            targetSettings.location,
            targetDate,
            targetSettings.calculationMethod,
            targetSettings.madhab,
            targetSettings.prayerAdjustments
          );

          for (const prayerKey of FARD_PRAYERS) {
            if (targetSettings.prayerAlerts[prayerKey] !== 'vibrate') continue;
            const prayerTime = times[prayerKey];
            if (prayerTime.getTime() <= now.getTime() + 5000) continue;
            const meta = PRAYER_META[prayerKey];
            await Notifications.scheduleNotificationAsync({
              identifier: `salah-${prayerKey}-${dayOffset}`,
              content: {
                title: `Time for ${meta.label} (${meta.arabic})`,
                body: `${targetSettings.location.city} • ${PRAYER_ARABIC_CALL[prayerKey]}`,
                sound: false,
                priority: Notifications.AndroidNotificationPriority.MAX,
                color: '#064E3B',
                data: {
                  type: 'prayer_adhan',
                  prayer: prayerKey,
                  muezzin: targetSettings.muezzin,
                  mode: 'vibrate',
                },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: prayerTime,
                channelId: VIBRATE_CHANNEL,
                delivery: 'alarmClock',
              },
            });
            scheduled++;
          }
        }
      } else {
        if (useNativeAlarm) {
          // Cancel stale native alarms before falling back to expo-notifications so both never ring
          await cancelAllNativeAdhanAlarms().catch(() => {});
        }
        // iOS / Expo Go / fallback: schedule next 5 days (safely under iOS 64 notification limit)
        for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
          const targetDate = new Date(now);
          targetDate.setDate(now.getDate() + dayOffset);
          const times = getAdjustedPrayerTimesForDate(
            targetSettings.location,
            targetDate,
            targetSettings.calculationMethod,
            targetSettings.madhab,
            targetSettings.prayerAdjustments
          );

          for (const prayerKey of FARD_PRAYERS) {
            const mode = targetSettings.prayerAlerts[prayerKey];
            if (mode === 'silent') continue;

            const prayerTime = times[prayerKey];
            if (prayerTime.getTime() <= now.getTime() + 5000) continue;

            const isAdhan = mode === 'adhan';
            const meta = PRAYER_META[prayerKey];

            await Notifications.scheduleNotificationAsync({
              identifier: `salah-${prayerKey}-${dayOffset}`,
              content: {
                title: `Time for ${meta.label} (${meta.arabic})`,
                body: `${targetSettings.location.city} • ${PRAYER_ARABIC_CALL[prayerKey]}`,
                sound: isAdhan ? muezzin.iosSoundFile ?? 'default' : false,
                priority: Notifications.AndroidNotificationPriority.MAX,
                color: '#064E3B',
                data: {
                  type: 'prayer_adhan',
                  prayer: prayerKey,
                  muezzin: targetSettings.muezzin,
                  mode,
                },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: prayerTime,
                channelId: isAdhan ? channelId : VIBRATE_CHANNEL,
                delivery: Platform.OS === 'android' ? 'alarmClock' : undefined,
              },
            });
            scheduled++;
          }
        }
      }

      // Optional Pre-Adhan reminders (next 3 days, max 15 notifications)
      if (targetSettings.preAdhanMinutes > 0) {
        for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
          const targetDate = new Date(now);
          targetDate.setDate(now.getDate() + dayOffset);
          const times = getAdjustedPrayerTimesForDate(
            targetSettings.location,
            targetDate,
            targetSettings.calculationMethod,
            targetSettings.madhab,
            targetSettings.prayerAdjustments
          );

          for (const prayerKey of FARD_PRAYERS) {
            if (targetSettings.prayerAlerts[prayerKey] === 'silent') continue;
            const reminderTime = new Date(
              times[prayerKey].getTime() - targetSettings.preAdhanMinutes * 60 * 1000
            );
            if (reminderTime.getTime() <= now.getTime() + 5000) continue;
            const meta = PRAYER_META[prayerKey];

            await Notifications.scheduleNotificationAsync({
              identifier: `salah-pre-${prayerKey}-${dayOffset}`,
              content: {
                title: `${meta.label} in ${targetSettings.preAdhanMinutes} min`,
                body: `Prepare for Wudu & Salah • ${targetSettings.location.city}`,
                sound: 'default',
                color: '#C49A22',
                data: { type: 'pre_adhan', prayer: prayerKey },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: reminderTime,
                channelId: Platform.OS === 'android' ? PRE_ADHAN_CHANNEL : undefined,
              },
            });
          }
        }
      }

      // Optional Friday Surah Al-Kahf reminder (next Friday 09:00 AM local time)
      if (targetSettings.jumuahKahfReminder) {
        for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
          const friday = new Date(now);
          friday.setDate(now.getDate() + dayOffset);
          if (friday.getDay() !== 5) continue;
          friday.setHours(9, 0, 0, 0);
          if (friday.getTime() <= now.getTime() + 5000) continue;

          await Notifications.scheduleNotificationAsync({
            identifier: 'salah-jumuah-kahf',
            content: {
              title: 'Jumu‘ah Mubarak • Surah Al-Kahf',
              body: 'Recite Surah Al-Kahf and send abundant Durood upon the Prophet ﷺ today.',
              color: '#064E3B',
              data: { type: 'jumuah_kahf' },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: friday,
              channelId: Platform.OS === 'android' ? JUMUAH_KAHF_CHANNEL : undefined,
            },
          });
          break;
        }
      }

      // Optional daily morning Hadith / Ayah reflection notification (rotates by epoch day)
      if (targetSettings.dailyReflectionReminder && DAILY_REFLECTIONS.length > 0) {
        for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
          const morning = new Date(now);
          morning.setDate(now.getDate() + dayOffset);
          morning.setHours(7, 30, 0, 0);
          if (morning.getTime() <= now.getTime() + 5000) continue;

          const epochDay = Math.floor(morning.getTime() / (1000 * 60 * 60 * 24));
          const ref = DAILY_REFLECTIONS[epochDay % DAILY_REFLECTIONS.length];
          await Notifications.scheduleNotificationAsync({
            identifier: `salah-reflection-${dayOffset}`,
            content: {
              title: 'Salah • Daily Reflection',
              body: `${ref.translation} — ${ref.reference}`,
              color: '#064E3B',
              data: { type: 'daily_reflection' },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: morning,
              channelId: Platform.OS === 'android' ? DAILY_REFLECTION_CHANNEL : undefined,
            },
          });
        }
      }

      await syncStickyPrayerNotification(targetSettings);

      return { scheduled, permissionGranted: true };
    } catch (err) {
      console.warn('Failed to schedule Adhan notifications:', err);
      return { scheduled: 0, permissionGranted: false };
    }
  };

  scheduleInFlight = (async () => {
    let result = await run(settings);
    while (queuedScheduleSettings) {
      const next = queuedScheduleSettings;
      queuedScheduleSettings = null;
      result = await run(next);
    }
    return result;
  })().finally(() => {
    scheduleInFlight = null;
  });

  return scheduleInFlight;
}

export async function scheduleTestAdhanNotification(
  muezzinId: MuezzinId,
  options?: { city?: string; overrideSilent?: boolean }
): Promise<{ ok: boolean; mode: 'native_alarm' | 'notification' | 'failed' }> {
  if (Platform.OS === 'web') return { ok: false, mode: 'failed' };

  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return { ok: false, mode: 'failed' };

    if (Platform.OS === 'android' && isNativeAdhanAvailable()) {
      const nativeOk = await scheduleNativeTestAdhan(
        muezzinId,
        options?.city ?? '',
        5,
        options?.overrideSilent ?? true
      );
      if (nativeOk) {
        return { ok: true, mode: 'native_alarm' };
      }
    }

    const muezzin = getMuezzin(muezzinId);
    const channelId = getAdhanChannelId(muezzinId);

    await Notifications.scheduleNotificationAsync({
      identifier: `salah-test-${Date.now()}`,
      content: {
        title: 'Salah • Test Adhan Alert',
        body: `Hayya ‘alas-Salah — Muezzin: ${muezzin.name}`,
        sound: muezzin.iosSoundFile ?? 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: '#064E3B',
        data: {
          type: 'prayer_adhan',
          prayer: 'fajr',
          muezzin: muezzinId,
          mode: 'adhan',
          isTest: true,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId,
      },
    });
    return { ok: true, mode: 'notification' };
  } catch (err) {
    console.warn('Failed to schedule test notification:', err);
    return { ok: false, mode: 'failed' };
  }
}
