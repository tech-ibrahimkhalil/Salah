import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import {
  APP_VERSION,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_RELEASES_PAGE,
} from '@/src/config/appConfig';

const UPDATE_META_KEY = '@noor_salah_update_meta_v1';
const CHECK_THROTTLE_MS = 6 * 60 * 60 * 1000; // 6 hours
export const UPDATE_NOTIFICATION_CHANNEL = 'app-updates';

export interface GitHubReleaseInfo {
  tagName: string;
  version: string;
  releaseName: string;
  notes: string;
  publishedAt: string;
  htmlUrl: string;
  apkUrl: string | null;
  apkName: string | null;
  apkSizeBytes: number;
}

export interface UpdateMetaState {
  lastCheckedAt: number;
  lastNotifiedTag: string | null;
  skippedTag: string | null;
}

export type UpdateCheckOutcome =
  | { status: 'available'; release: GitHubReleaseInfo }
  | { status: 'up_to_date'; latestTag: string | null }
  | { status: 'no_releases' }
  | { status: 'throttled' }
  | { status: 'error'; message: string };

function normalizeVersion(raw: string): number[] {
  const cleaned = raw.trim().replace(/^v/i, '').split('-')[0].split('+')[0];
  return cleaned
    .split('.')
    .map((part) => {
      const n = Number.parseInt(part, 10);
      return Number.isFinite(n) ? n : 0;
    });
}

/**
 * Returns >0 if `a` is newer than `b`, 0 if equal, <0 if older.
 */
export function compareVersions(a: string, b: string): number {
  const pa = normalizeVersion(a);
  const pb = normalizeVersion(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return 0;
}

export async function getUpdateMeta(): Promise<UpdateMetaState> {
  try {
    const raw = await AsyncStorage.getItem(UPDATE_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UpdateMetaState>;
      return {
        lastCheckedAt: parsed.lastCheckedAt ?? 0,
        lastNotifiedTag: parsed.lastNotifiedTag ?? null,
        skippedTag: parsed.skippedTag ?? null,
      };
    }
  } catch {}
  return { lastCheckedAt: 0, lastNotifiedTag: null, skippedTag: null };
}

export async function saveUpdateMeta(patch: Partial<UpdateMetaState>): Promise<void> {
  const current = await getUpdateMeta();
  const next = { ...current, ...patch };
  await AsyncStorage.setItem(UPDATE_META_KEY, JSON.stringify(next)).catch(() => {});
}

export async function skipReleaseTag(tagName: string): Promise<void> {
  await saveUpdateMeta({ skippedTag: tagName });
}

export async function checkForGitHubUpdate(options?: {
  force?: boolean;
}): Promise<UpdateCheckOutcome> {
  const force = options?.force ?? false;
  const meta = await getUpdateMeta();

  if (!force && Date.now() - meta.lastCheckedAt < CHECK_THROTTLE_MS) {
    return { status: 'throttled' };
  }

  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    await saveUpdateMeta({ lastCheckedAt: Date.now() });

    if (res.status === 404) {
      return { status: 'no_releases' };
    }

    if (!res.ok) {
      return {
        status: 'error',
        message: `GitHub returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      published_at?: string;
      html_url?: string;
      assets?: {
        name?: string;
        browser_download_url?: string;
        size?: number;
      }[];
    };

    const tagName = data.tag_name ?? '';
    if (!tagName) {
      return { status: 'no_releases' };
    }

    const version = tagName.replace(/^v/i, '');
    const isNewer = compareVersions(version, APP_VERSION) > 0;
    if (!isNewer) {
      return { status: 'up_to_date', latestTag: tagName };
    }

    if (!force && meta.skippedTag === tagName) {
      return { status: 'up_to_date', latestTag: tagName };
    }

    const apkAsset = (data.assets ?? []).find((a) =>
      (a.name ?? '').toLowerCase().endsWith('.apk')
    );

    const release: GitHubReleaseInfo = {
      tagName,
      version,
      releaseName: data.name || `Salah ${tagName}`,
      notes: (data.body ?? '').trim() || 'Performance improvements, bug fixes, and new features.',
      publishedAt: data.published_at ?? '',
      htmlUrl: data.html_url || GITHUB_RELEASES_PAGE,
      apkUrl: apkAsset?.browser_download_url ?? null,
      apkName: apkAsset?.name ?? null,
      apkSizeBytes: apkAsset?.size ?? 0,
    };

    return { status: 'available', release };
  } catch {
    return {
      status: 'error',
      message: 'Could not reach GitHub. Check your internet connection.',
    };
  }
}

export async function notifyUpdateAvailable(release: GitHubReleaseInfo): Promise<void> {
  if (Platform.OS === 'web') return;

  const meta = await getUpdateMeta();
  if (meta.lastNotifiedTag === release.tagName) return;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(UPDATE_NOTIFICATION_CHANNEL, {
        name: 'App Updates',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#E5C158',
        enableVibrate: true,
      });
    }

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) return;

    await Notifications.scheduleNotificationAsync({
      identifier: `salah-update-${release.tagName}`,
      content: {
        title: `Salah ${release.tagName} Available`,
        body: 'Tap to update safely without losing any Salah logs, Qaza records, or settings.',
        color: '#064E3B',
        data: {
          type: 'app_update',
          release,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
        channelId: Platform.OS === 'android' ? UPDATE_NOTIFICATION_CHANNEL : undefined,
      },
    });

    await saveUpdateMeta({ lastNotifiedTag: release.tagName });
  } catch {
    // Non-fatal
  }
}

/**
 * Downloads the release APK on Android and launches the native Package Installer
 * so the app updates in-place while preserving 100% of AsyncStorage user data.
 * Falls back cleanly to opening the download/release URL on iOS, Web, or Expo Go.
 */
export async function downloadAndInstallUpdate(
  release: GitHubReleaseInfo,
  onProgress?: (progress: number) => void
): Promise<{ launched: 'installer' | 'browser' }> {
  if (Platform.OS === 'android' && release.apkUrl) {
    try {
      const safeFileName = (release.apkName || `salah-${release.tagName}.apk`).replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );
      const destination = new File(Paths.cache, safeFileName);
      if (destination.exists) {
        try {
          destination.delete();
        } catch {}
      }

      const task = File.createDownloadTask(release.apkUrl, destination, {
        onProgress: ({ bytesWritten, totalBytes }) => {
          if (totalBytes > 0) {
            onProgress?.(Math.min(1, Math.max(0, bytesWritten / totalBytes)));
          }
        },
      });

      const downloaded = await task.downloadAsync();
      if (!downloaded) {
        throw new Error('Download did not complete.');
      }
      onProgress?.(1);

      const contentUri = downloaded.contentUri;
      // FLAG_GRANT_READ_URI_PERMISSION (1) | FLAG_ACTIVITY_NEW_TASK (268435456)
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: contentUri,
        flags: 1 | 268435456,
        type: 'application/vnd.android.package-archive',
      });
      return { launched: 'installer' };
    } catch {
      // Fallback (e.g., running inside Expo Go or unknown-sources blocked)
      await Linking.openURL(release.apkUrl || release.htmlUrl).catch(() => {});
      return { launched: 'browser' };
    }
  }

  await Linking.openURL(release.apkUrl || release.htmlUrl).catch(() => {});
  return { launched: 'browser' };
}

/**
 * Exports all persistent user data (settings, custom Adhan times, Salah/Qaza logs, theme)
 * as a clean JSON backup string so users never lose data even when switching devices.
 */
export async function exportUserDataBackup(): Promise<string> {
  const keys = [
    '@noor_salah_settings_v1',
    '@noor_salah_logs_v1',
    '@noor_salah_theme_mode',
  ];
  const entries = await AsyncStorage.multiGet(keys);
  const payload: Record<string, unknown> = {
    app: 'Salah',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {} as Record<string, string | null>,
  };
  for (const [k, v] of entries) {
    if (v !== null) {
      (payload.data as Record<string, string>)[k] = v;
    }
  }
  return JSON.stringify(payload, null, 2);
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
