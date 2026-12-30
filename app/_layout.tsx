import {
  Amiri_400Regular,
  Amiri_700Bold,
} from '@expo-google-fonts/amiri';
import {
  NotoSansBengali_400Regular,
  NotoSansBengali_600SemiBold,
  NotoSansBengali_700Bold,
} from '@expo-google-fonts/noto-sans-bengali';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { AdhanOverlayModal } from '@/src/components/AdhanOverlayModal';
import { UpdateModal } from '@/src/components/UpdateModal';
import { AudioProvider, useAudio } from '@/src/context/AudioContext';
import { SalahLogProvider } from '@/src/context/SalahLogContext';
import { SettingsProvider, useSettings } from '@/src/context/SettingsContext';
import { ThemeProvider, useAppTheme } from '@/src/context/ThemeContext';
import { UpdateProvider, useUpdate } from '@/src/context/UpdateContext';
import { PRAYER_META } from '@/src/services/prayerService';
import type { GitHubReleaseInfo } from '@/src/services/updateService';
import type { MuezzinId, PrayerName } from '@/src/types';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppShell() {
  const { isDark, colors } = useAppTheme();
  const { playAdhan } = useAudio();
  const { settings } = useSettings();
  const { openUpdateModal } = useUpdate();

  const handledNotifIdsRef = useRef<Set<string>>(new Set());

  // Listen for notification taps (both warm & cold-start) on native
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const handleResponse = (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response) return;
      const notifId = response.notification.request.identifier;
      if (notifId && handledNotifIdsRef.current.has(notifId)) return;
      if (notifId) handledNotifIdsRef.current.add(notifId);

      const data = response.notification.request.content.data as {
        type?: string;
        prayer?: PrayerName;
        muezzin?: MuezzinId;
        mode?: string;
        release?: GitHubReleaseInfo;
      };
      if (data?.type === 'app_update' && data.release) {
        openUpdateModal(data.release);
        return;
      }
      if (data?.type === 'prayer_adhan' && data.mode === 'adhan') {
        const prayerKey: PrayerName =
          data.prayer && data.prayer in PRAYER_META ? data.prayer : 'fajr';
        playAdhan({
          prayerLabel: PRAYER_META[prayerKey].label,
          prayerArabic: PRAYER_META[prayerKey].arabic,
          muezzinId: data.muezzin ?? settings.muezzin,
          isPreview: false,
        });
      }
    };

    try {
      const last = Notifications.getLastNotificationResponse?.();
      if (last) handleResponse(last);
    } catch {}

    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);

    return () => sub.remove();
  }, [playAdhan, openUpdateModal, settings.muezzin]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="surah/[id]"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="salah-guide"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="ramadan"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="names-of-allah"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="zakat"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="khatam"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="mushaf-read"
          options={{
            headerShown: false,
            animation: 'fade',
          }}
        />
        <Stack.Screen
          name="hadith"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="hajj-umrah"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="quran-learn"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="adhkar"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen
          name="kalimas"
          options={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
      <AdhanOverlayModal />
      <UpdateModal />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Amiri_400Regular,
    Amiri_700Bold,
    NotoSansBengali_400Regular,
    NotoSansBengali_600SemiBold,
    NotoSansBengali_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const [timedOut, setTimedOut] = useState(false);

  // Never block rendering if custom fonts are slow or offline
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const ready = fontsLoaded || Boolean(fontError) || timedOut;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <SettingsProvider>
          <SalahLogProvider>
            <UpdateProvider>
              <AudioProvider>
                <AppShell />
              </AudioProvider>
            </UpdateProvider>
          </SalahLogProvider>
        </SettingsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
