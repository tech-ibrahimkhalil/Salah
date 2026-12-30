import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  canScheduleNativeExactAlarms,
  canUseNativeFullScreenIntent,
  getNativeAdhanDiagnostics,
  isNativeAdhanAvailable,
  openNativeFullScreenIntentSettings,
  type NativeAdhanDiagnostics,
} from '@/src/services/nativeAdhanService';
import { requestNotificationPermissions } from '@/src/services/notificationService';
import {
  getPermissionSnapshot,
  openAppSettings,
  openBatteryOptimizationSettings,
  openExactAlarmSettings,
  openNotificationSettings,
  type PermissionSnapshot,
  requestLocationPermission,
} from '@/src/services/permissionService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

interface PermissionsCheckCardProps {
  onStatusMessage?: (msg: string) => void;
}

type BadgeTone = 'ok' | 'warn' | 'muted';

interface CheckRowItem {
  key: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  badge: string;
  badgeTone: BadgeTone;
  actionLabel: string;
  onPress: () => void;
}

export function PermissionsCheckCard({ onStatusMessage }: PermissionsCheckCardProps) {
  const { colors } = useAppTheme();
  const { rescheduleAdhanNotifications } = useSettings();
  const [snapshot, setSnapshot] = useState<PermissionSnapshot>({
    notificationGranted: false,
    notificationCanAskAgain: true,
    locationGranted: false,
    locationCanAskAgain: true,
    platform: Platform.OS === 'android' ? 'android' : Platform.OS === 'ios' ? 'ios' : 'web',
  });
  const [checking, setChecking] = useState(false);
  const [exactAlarmAllowed, setExactAlarmAllowed] = useState<boolean | null>(null);
  const [fullScreenAllowed, setFullScreenAllowed] = useState<boolean | null>(null);
  const [diagnostics, setDiagnostics] = useState<NativeAdhanDiagnostics | null>(null);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const next = await getPermissionSnapshot();
      setSnapshot(next);
      if (Platform.OS === 'android' && isNativeAdhanAvailable()) {
        const [exactOk, fullScreenOk, diag] = await Promise.all([
          canScheduleNativeExactAlarms(),
          canUseNativeFullScreenIntent(),
          getNativeAdhanDiagnostics(),
        ]);
        setExactAlarmAllowed(exactOk);
        setFullScreenAllowed(fullScreenOk);
        setDiagnostics(diag);
      } else {
        setExactAlarmAllowed(null);
        setFullScreenAllowed(null);
        setDiagnostics(null);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refresh();
      }
    });
    return () => sub.remove();
  }, [refresh]);

  const isWeb = snapshot.platform === 'web';

  const handleNotifications = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'Native notification permissions are checked automatically on Android & iOS builds.'
      );
      return;
    }
    if (!snapshot.notificationGranted && snapshot.notificationCanAskAgain) {
      const granted = await requestNotificationPermissions();
      if (granted) {
        await rescheduleAdhanNotifications();
        onStatusMessage?.('Notifications allowed! 7-day Adhan alerts scheduled.');
      } else {
        onStatusMessage?.('Notification permission denied. Tap again to open Settings.');
      }
      await refresh();
      return;
    }
    await openNotificationSettings();
  };

  const handleSoundVibrate = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'Adhan sound (Makkah & Madinah) and vibration channels activate automatically on Android.'
      );
      return;
    }
    await openNotificationSettings();
  };

  const handleExactAlarm = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'Exact Adhan Alarms (Android 12+) can be verified from App Info -> Alarms & reminders on Android.'
      );
      return;
    }
    await openExactAlarmSettings();
  };

  const handleFullScreenAlert = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'Lock-Screen Full Alert (Android 14+) lets Adhan wake the screen with a Stop button on Android.'
      );
      return;
    }
    const opened = await openNativeFullScreenIntentSettings();
    if (!opened) {
      await openAppSettings();
    }
  };

  const handleBattery = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'Set Battery usage to Unrestricted on Android devices so Adhan alerts arrive on time.'
      );
      return;
    }
    await openBatteryOptimizationSettings();
  };

  const handleLocation = async () => {
    if (isWeb) {
      onStatusMessage?.(
        'GPS location permission is managed on Android & iOS, or select any city in Location & Calculation.'
      );
      return;
    }
    if (!snapshot.locationGranted && snapshot.locationCanAskAgain) {
      const granted = await requestLocationPermission();
      onStatusMessage?.(
        granted
          ? 'Location (GPS) permission granted!'
          : 'Location permission denied. You can still select any city manually.'
      );
      await refresh();
      return;
    }
    await openAppSettings();
  };

  const badgeColors = (tone: BadgeTone) => {
    if (tone === 'ok') {
      return { bg: colors.primarySoft, fg: colors.primary, border: colors.primary };
    }
    if (tone === 'warn') {
      return { bg: colors.goldSoft, fg: colors.gold, border: colors.goldBorder };
    }
    return { bg: colors.surfaceElevated, fg: colors.textMuted, border: colors.border };
  };

  const rows: CheckRowItem[] = [
    {
      key: 'notifications',
      icon: 'notifications-outline',
      title: 'Notifications & Adhan Alerts',
      subtitle: 'Required for 5× daily prayer reminders',
      badge: isWeb
        ? 'Native Only'
        : snapshot.notificationGranted
        ? 'Allowed'
        : 'Action Needed',
      badgeTone: isWeb ? 'muted' : snapshot.notificationGranted ? 'ok' : 'warn',
      actionLabel: isWeb
        ? 'Info'
        : snapshot.notificationGranted
        ? 'Manage'
        : 'Allow',
      onPress: handleNotifications,
    },
    {
      key: 'sound_vibrate',
      icon: 'volume-high-outline',
      title: 'Adhan Sound & Vibration',
      subtitle: isWeb
        ? 'Makkah/Madinah channels with vibrate enabled'
        : !snapshot.notificationGranted
        ? 'Allow notifications so Adhan sound & Stop controls appear'
        : diagnostics
        ? diagnostics.rawAudioFound
          ? `Inbuilt Adhan audio ready (${diagnostics.rawResName}) • Alarm stream`
          : 'Adhan audio resource missing — reinstall latest APK'
        : 'Makkah/Madinah channels with vibrate enabled',
      badge: isWeb
        ? 'Native Only'
        : !snapshot.notificationGranted || diagnostics?.rawAudioFound === false
        ? 'Action Needed'
        : diagnostics?.isTotalSilenceDnd
        ? 'DND Total Silence'
        : 'Ready',
      badgeTone: isWeb
        ? 'muted'
        : !snapshot.notificationGranted ||
          diagnostics?.rawAudioFound === false ||
          diagnostics?.isTotalSilenceDnd
        ? 'warn'
        : 'ok',
      actionLabel: 'Channels',
      onPress: handleSoundVibrate,
    },
    {
      key: 'exact_alarm',
      icon: 'alarm-outline',
      title: 'Exact Adhan Alarms (Android 12+)',
      subtitle: 'Ensures Adhan rings at the exact minute',
      badge: isWeb
        ? 'Android'
        : exactAlarmAllowed === true
        ? 'Allowed'
        : exactAlarmAllowed === false
        ? 'Action Needed'
        : 'Recommended',
      badgeTone: isWeb
        ? 'muted'
        : exactAlarmAllowed === true
        ? 'ok'
        : 'warn',
      actionLabel: exactAlarmAllowed === true ? 'Manage' : 'Allow',
      onPress: handleExactAlarm,
    },
    {
      key: 'full_screen_alert',
      icon: 'phone-portrait-outline',
      title: 'Lock-Screen Full Alert (Android 14+)',
      subtitle: 'Shows full-screen Adhan & Stop button on lock screen',
      badge: isWeb
        ? 'Android'
        : fullScreenAllowed === true
        ? 'Allowed'
        : fullScreenAllowed === false
        ? 'Action Needed'
        : 'Check',
      badgeTone: isWeb
        ? 'muted'
        : fullScreenAllowed === true
        ? 'ok'
        : fullScreenAllowed === false
        ? 'warn'
        : 'muted',
      actionLabel: fullScreenAllowed === true ? 'Manage' : 'Allow',
      onPress: handleFullScreenAlert,
    },
    {
      key: 'battery',
      icon: 'battery-charging-outline',
      title: 'Battery Optimization',
      subtitle: 'Set Battery to Unrestricted for timely Adhan',
      badge: isWeb ? 'Android' : 'Check',
      badgeTone: isWeb ? 'muted' : 'muted',
      actionLabel: 'Configure',
      onPress: handleBattery,
    },
    {
      key: 'location',
      icon: 'locate-outline',
      title: 'Location (GPS)',
      subtitle: 'Optional for automatic prayer times & Qibla',
      badge: isWeb
        ? 'City Mode'
        : snapshot.locationGranted
        ? 'Allowed'
        : 'City Mode',
      badgeTone: isWeb ? 'muted' : snapshot.locationGranted ? 'ok' : 'muted',
      actionLabel: isWeb
        ? 'Info'
        : snapshot.locationGranted
        ? 'Settings'
        : 'Allow',
      onPress: handleLocation,
    },
  ];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}>
      <View
        style={[
          styles.headerBar,
          { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
        ]}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.gold} />
          <Text style={[styles.headerText, { color: colors.textSecondary }]}>
            {isWeb
              ? 'Preview mode — native permissions activate on Android/iOS'
              : 'Keep these enabled for reliable Adhan timing'}
          </Text>
        </View>
        <Pressable
          onPress={refresh}
          accessibilityRole="button"
          accessibilityLabel="Refresh permissions status"
          style={({ pressed }) => [
            styles.refreshBtn,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            pressed && { opacity: 0.7 },
          ]}>
          <Ionicons
            name="refresh"
            size={14}
            color={checking ? colors.gold : colors.primary}
          />
        </Pressable>
      </View>

      {rows.map((item, idx) => {
        const badgeStyle = badgeColors(item.badgeTone);
        return (
          <View
            key={item.key}
            style={[
              styles.row,
              idx < rows.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: colors.borderSubtle,
              },
            ]}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.surfaceElevated },
              ]}>
              <Ionicons name={item.icon} size={18} color={colors.primary} />
            </View>

            <View style={styles.textCol}>
              <View style={styles.titleLine}>
                <Text
                  style={[styles.rowTitle, { color: colors.text }]}
                  numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
              <Text style={[styles.rowSub, { color: colors.textMuted }]}>
                {item.subtitle}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: badgeStyle.bg,
                    borderColor: badgeStyle.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: badgeStyle.fg },
                  ]}>
                  {item.badge}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor:
                    item.badgeTone === 'warn' ? colors.primary : colors.surfaceElevated,
                  borderColor:
                    item.badgeTone === 'warn' ? colors.primary : colors.border,
                },
                pressed && { opacity: 0.8 },
              ]}>
              <Text
                style={[
                  styles.actionPillText,
                  {
                    color:
                      item.badgeTone === 'warn' ? '#FAF6EE' : colors.text,
                  },
                ]}>
                {item.actionLabel}
              </Text>
            </Pressable>
          </View>
        );
      })}

      {Platform.OS === 'android' && diagnostics ? (
        <View
          style={[
            styles.diagFooter,
            { borderTopColor: colors.borderSubtle, backgroundColor: colors.surfaceElevated },
          ]}>
          <Text style={[styles.diagText, { color: colors.textMuted }]} numberOfLines={2}>
            {`Native check: Audio ${diagnostics.rawAudioFound ? 'OK' : 'Missing'} • Exact ${
              diagnostics.exactAlarmsAllowed ? 'OK' : 'Off'
            } • Lock-Screen ${diagnostics.fullScreenIntentAllowed ? 'OK' : 'Off'}${
              diagnostics.lastTriggerLog ? ` • Last: ${diagnostics.lastTriggerLog}` : ''
            }`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 15,
  },
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    flexShrink: 1,
  },
  rowSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 15,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  actionPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  actionPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  diagFooter: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  diagText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    lineHeight: 14,
  },
});
