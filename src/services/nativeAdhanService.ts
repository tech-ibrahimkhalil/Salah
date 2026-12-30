import { NativeModules, Platform } from 'react-native';

import type {
  CalculationMethodKey,
  FardPrayerName,
  MadhabKey,
  MuezzinId,
  PrayerAlertMode,
  PrayerTimeAdjustment,
} from '@/src/types';

export interface NativeAdhanScheduleConfig {
  latitude: number;
  longitude: number;
  city: string;
  calculationMethod: CalculationMethodKey;
  madhab: MadhabKey;
  muezzinId: MuezzinId;
  overrideSilent: boolean;
  fajrFadeIn?: boolean;
  autoSilentEnabled?: boolean;
  autoSilentDelayMin?: number;
  autoSilentDurationMin?: number;
  prayerAlerts: Record<FardPrayerName, PrayerAlertMode>;
  prayerAdjustments: Record<FardPrayerName, PrayerTimeAdjustment>;
}

export interface NativeAdhanAlarmPayload {
  id: number;
  triggerAtMs: number;
  prayerKey: FardPrayerName;
  prayerLabel: string;
  prayerArabic: string;
  muezzinId: MuezzinId;
  city: string;
  body: string;
  overrideSilent: boolean;
}

export interface NativeAdhanDiagnostics {
  rawAudioFound: boolean;
  rawResName: string;
  exactAlarmsAllowed: boolean;
  fullScreenIntentAllowed: boolean;
  dndAllowed: boolean;
  notificationsEnabled?: boolean;
  isTotalSilenceDnd?: boolean;
  lastTriggerLog: string;
}

interface NativeAdhanModuleSpec {
  syncScheduleConfig(configJson: string): Promise<number>;
  scheduleAlarms(alarmsJson: string, overrideSilent: boolean): Promise<number>;
  scheduleTestAlarm(
    muezzinId: string,
    prayerLabel: string,
    prayerArabic: string,
    city: string,
    delaySeconds: number,
    overrideSilent: boolean
  ): Promise<boolean>;
  stopAdhan(): Promise<boolean>;
  isAdhanPlaying(): Promise<boolean>;
  canScheduleExactAlarms(): Promise<boolean>;
  cancelAllAlarms(): Promise<boolean>;
  hasDndPolicyAccess(): Promise<boolean>;
  openDndPolicySettings(): Promise<boolean>;
  canUseFullScreenIntent(): Promise<boolean>;
  openFullScreenIntentSettings(): Promise<boolean>;
  getDiagnostics(): Promise<string>;
  refreshWidgets(): Promise<boolean>;
}

function getNativeModule(): NativeAdhanModuleSpec | null {
  if (Platform.OS !== 'android') return null;
  const mod = (NativeModules as { AdhanAlarmModule?: NativeAdhanModuleSpec }).AdhanAlarmModule;
  if (!mod || typeof mod.scheduleAlarms !== 'function') {
    return null;
  }
  return mod;
}

export function isNativeAdhanAvailable(): boolean {
  return getNativeModule() !== null;
}

export async function syncNativeAdhanConfig(
  config: NativeAdhanScheduleConfig
): Promise<number | null> {
  const mod = getNativeModule();
  if (!mod || typeof mod.syncScheduleConfig !== 'function') return null;
  try {
    return await mod.syncScheduleConfig(JSON.stringify(config));
  } catch (err) {
    console.warn('Native Adhan config sync failed:', err);
    return null;
  }
}

export async function scheduleNativeAdhanAlarms(
  alarms: NativeAdhanAlarmPayload[],
  overrideSilent: boolean
): Promise<number | null> {
  const mod = getNativeModule();
  if (!mod) return null;
  try {
    return await mod.scheduleAlarms(JSON.stringify(alarms), overrideSilent);
  } catch (err) {
    console.warn('Native Adhan scheduling failed:', err);
    return null;
  }
}

export async function scheduleNativeTestAdhan(
  muezzinId: MuezzinId,
  city: string,
  delaySeconds = 5,
  overrideSilent = true
): Promise<boolean | null> {
  const mod = getNativeModule();
  if (!mod) return null;
  try {
    return await mod.scheduleTestAlarm(
      muezzinId,
      'Test Adhan',
      'الأذان',
      city,
      delaySeconds,
      overrideSilent
    );
  } catch (err) {
    console.warn('Native test Adhan failed:', err);
    return null;
  }
}

export async function stopNativeAdhan(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod) return false;
  try {
    return await mod.stopAdhan();
  } catch {
    return false;
  }
}

export async function isNativeAdhanPlaying(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod) return false;
  try {
    return await mod.isAdhanPlaying();
  } catch {
    return false;
  }
}

export async function canScheduleNativeExactAlarms(): Promise<boolean | null> {
  const mod = getNativeModule();
  if (!mod) return null;
  try {
    return await mod.canScheduleExactAlarms();
  } catch {
    return null;
  }
}

export async function cancelAllNativeAdhanAlarms(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod) return false;
  try {
    return await mod.cancelAllAlarms();
  } catch {
    return false;
  }
}

export async function hasNativeDndPolicyAccess(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod || typeof mod.hasDndPolicyAccess !== 'function') return false;
  try {
    return await mod.hasDndPolicyAccess();
  } catch {
    return false;
  }
}

export async function openNativeDndPolicySettings(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod || typeof mod.openDndPolicySettings !== 'function') return false;
  try {
    return await mod.openDndPolicySettings();
  } catch {
    return false;
  }
}

export async function canUseNativeFullScreenIntent(): Promise<boolean | null> {
  const mod = getNativeModule();
  if (!mod || typeof mod.canUseFullScreenIntent !== 'function') return null;
  try {
    return await mod.canUseFullScreenIntent();
  } catch {
    return null;
  }
}

export async function openNativeFullScreenIntentSettings(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod || typeof mod.openFullScreenIntentSettings !== 'function') return false;
  try {
    return await mod.openFullScreenIntentSettings();
  } catch {
    return false;
  }
}

export async function getNativeAdhanDiagnostics(): Promise<NativeAdhanDiagnostics | null> {
  const mod = getNativeModule();
  if (!mod || typeof mod.getDiagnostics !== 'function') return null;
  try {
    const raw = await mod.getDiagnostics();
    return JSON.parse(raw) as NativeAdhanDiagnostics;
  } catch {
    return null;
  }
}

export async function refreshNativeWidgets(): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod || typeof mod.refreshWidgets !== 'function') return false;
  try {
    return await mod.refreshWidgets();
  } catch {
    return false;
  }
}
