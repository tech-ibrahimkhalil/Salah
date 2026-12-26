import * as IntentLauncher from 'expo-intent-launcher';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { ANDROID_PACKAGE } from '@/src/config/appConfig';

export interface PermissionSnapshot {
  notificationGranted: boolean;
  notificationCanAskAgain: boolean;
  locationGranted: boolean;
  locationCanAskAgain: boolean;
  platform: 'android' | 'ios' | 'web';
}

export async function getPermissionSnapshot(): Promise<PermissionSnapshot> {
  if (Platform.OS === 'web') {
    return {
      notificationGranted: false,
      notificationCanAskAgain: false,
      locationGranted: false,
      locationCanAskAgain: false,
      platform: 'web',
    };
  }

  let notificationGranted = false;
  let notificationCanAskAgain = true;
  let locationGranted = false;
  let locationCanAskAgain = true;

  try {
    const notif = await Notifications.getPermissionsAsync();
    notificationGranted = notif.granted;
    notificationCanAskAgain = notif.canAskAgain;
  } catch {
    // Ignore permission read errors
  }

  try {
    const loc = await Location.getForegroundPermissionsAsync();
    locationGranted = loc.granted;
    locationCanAskAgain = loc.canAskAgain;
  } catch {
    // Ignore permission read errors
  }

  return {
    notificationGranted,
    notificationCanAskAgain,
    locationGranted,
    locationCanAskAgain,
    platform: Platform.OS === 'android' ? 'android' : 'ios',
  };
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const res = await Location.requestForegroundPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

export async function openAppSettings(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Linking.openSettings();
  } catch {
    // No-op if settings cannot be opened
  }
}

export async function openNotificationSettings(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync(
        IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS,
        {
          extra: {
            'android.provider.extra.APP_PACKAGE': ANDROID_PACKAGE,
          },
        }
      );
      return;
    } catch {
      // Fallback below
    }
  }
  await openAppSettings();
}

export async function openExactAlarmSettings(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync(
        IntentLauncher.ActivityAction.REQUEST_SCHEDULE_EXACT_ALARM,
        {
          data: `package:${ANDROID_PACKAGE}`,
        }
      );
      return;
    } catch {
      // Fallback below
    }
  }
  await openAppSettings();
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync(
        IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS
      );
      return;
    } catch {
      // Fallback below
    }
  }
  await openAppSettings();
}
