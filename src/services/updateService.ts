import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import {
  APP_VERSION,
  GITHUB_LATEST_MANIFEST_URL,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_LATEST_RELEASE_WEB_URL,
  GITHUB_OWNER,
  GITHUB_RELEASES_PAGE,
  GITHUB_REPO,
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
  return cleaned.split('.').map((part) => {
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

function finalizeRelease(
  release: GitHubReleaseInfo,
  force: boolean,
  skippedTag: string | null
): UpdateCheckOutcome {
  if (!release.tagName) {
    return { status: 'no_releases' };
  }
  const version = release.version || release.tagName.replace(/^v/i, '');
  const isNewer = compareVersions(version, APP_VERSION) > 0;
  if (!isNewer) {
    return { status: 'up_to_date', latestTag: release.tagName };
  }
  if (!force && skippedTag === release.tagName) {
    return { status: 'up_to_date', latestTag: release.tagName };
  }
  return {
    status: 'available',
    release: { ...release, version },
  };
}

/**
 * Checks for updates using a 3-tier resilient strategy:
 * 1) GitHub Releases CDN `latest.json` (no API rate limit)
 * 2) GitHub Releases `/releases/latest` web redirect on native (no API rate limit)
 * 3) GitHub REST API `/releases/latest` fallback
 */
export async function checkForGitHubUpdate(options?: {
  force?: boolean;
}): Promise<UpdateCheckOutcome> {
  const force = options?.force ?? false;
  const meta = await getUpdateMeta();

  if (!force && Date.now() - meta.lastCheckedAt < CHECK_THROTTLE_MS) {
    return { status: 'throttled' };
  }

  let sawRateLimit = false;
  let sawNetworkError = false;

  // Tier 1: Zero rate-limit CDN manifest (native only — browsers block CORS on github.com release redirects)
  if (Platform.OS !== 'web') {
    try {
      const res = await fetch(`${GITHUB_LATEST_MANIFEST_URL}?t=${Date.now()}`, {
        headers: {
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        const manifest = (await res.json()) as Partial<GitHubReleaseInfo>;
        const tagName = (manifest.tagName ?? '').trim();
        if (tagName) {
          await saveUpdateMeta({ lastCheckedAt: Date.now() });
          const apkName = manifest.apkName ?? `salah-${tagName}-arm64.apk`;
          const release: GitHubReleaseInfo = {
            tagName,
            version: (manifest.version ?? tagName).replace(/^v/i, ''),
            releaseName: manifest.releaseName || `Salah ${tagName}`,
            notes:
              (manifest.notes ?? '').trim() ||
              'Performance improvements, bug fixes, and new features.',
            publishedAt: manifest.publishedAt ?? '',
            htmlUrl:
              manifest.htmlUrl ||
              `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/${tagName}`,
            apkUrl:
              manifest.apkUrl ??
              `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${tagName}/${apkName}`,
            apkName,
            apkSizeBytes: Number(manifest.apkSizeBytes ?? 0),
          };
          return finalizeRelease(release, force, meta.skippedTag);
        }
      } else if (res.status === 403 || res.status === 429) {
        sawRateLimit = true;
      }
    } catch {
      sawNetworkError = true;
    }
  }

  // Tier 2: Zero rate-limit web redirect check (native only — browsers block CORS on github.com HTML)
  if (Platform.OS !== 'web') {
    try {
      const res = await fetch(GITHUB_LATEST_RELEASE_WEB_URL, {
        headers: {
          Accept: 'text/html',
        },
      });
      if (res.ok) {
        let tagName = '';
        const urlMatch = res.url?.match(/\/releases\/tag\/([^/?#]+)/i);
        if (urlMatch?.[1]) {
          tagName = decodeURIComponent(urlMatch[1]);
        } else {
          const html = await res.text();
          const bodyMatch = html.match(/\/releases\/tag\/(v\d+\.\d+\.\d+[^"'\s/?#]*)/i);
          if (bodyMatch?.[1]) {
            tagName = decodeURIComponent(bodyMatch[1]);
          }
        }
        if (tagName) {
          await saveUpdateMeta({ lastCheckedAt: Date.now() });
          const apkName = `salah-${tagName}-arm64.apk`;
          const release: GitHubReleaseInfo = {
            tagName,
            version: tagName.replace(/^v/i, ''),
            releaseName: `Salah ${tagName}`,
            notes: `New release ${tagName} is available on GitHub Releases. Tap Update Now to download and install safely without losing your data.`,
            publishedAt: '',
            htmlUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/${tagName}`,
            apkUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${tagName}/${apkName}`,
            apkName,
            apkSizeBytes: 0,
          };
          return finalizeRelease(release, force, meta.skippedTag);
        }
      } else if (res.status === 404) {
        await saveUpdateMeta({ lastCheckedAt: Date.now() });
        return { status: 'no_releases' };
      } else if (res.status === 403 || res.status === 429) {
        sawRateLimit = true;
      }
    } catch {
      sawNetworkError = true;
    }
  }

  // Tier 3: GitHub REST API fallback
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

    if (res.status === 403 || res.status === 429) {
      return {
        status: 'error',
        message: 'Update server is temporarily busy. Please try again in a few minutes.',
      };
    }

    if (!res.ok) {
      return {
        status: 'error',
        message: 'Could not check for updates right now. Please try again later.',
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

    const tagName = (data.tag_name ?? '').trim();
    if (!tagName) {
      return { status: 'no_releases' };
    }

    const apkAsset = (data.assets ?? []).find((a) =>
      (a.name ?? '').toLowerCase().endsWith('.apk')
    );

    const release: GitHubReleaseInfo = {
      tagName,
      version: tagName.replace(/^v/i, ''),
      releaseName: data.name || `Salah ${tagName}`,
      notes:
        (data.body ?? '').trim() ||
        'Performance improvements, bug fixes, and new features.',
      publishedAt: data.published_at ?? '',
      htmlUrl: data.html_url || GITHUB_RELEASES_PAGE,
      apkUrl: apkAsset?.browser_download_url ?? null,
      apkName: apkAsset?.name ?? null,
      apkSizeBytes: apkAsset?.size ?? 0,
    };

    return finalizeRelease(release, force, meta.skippedTag);
  } catch {
    if (sawRateLimit) {
      return {
        status: 'error',
        message: 'Update server is temporarily busy. Please try again in a few minutes.',
      };
    }
    return {
      status: 'error',
      message: sawNetworkError
        ? 'Could not check for updates. Please check your internet connection and try again.'
        : 'Could not check for updates. Please check your internet connection and try again.',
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
      const safeFileName = (release.apkName || `salah-${release.tagName}-arm64.apk`).replace(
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

      const downloaded = await (async () => {
        try {
          return await task.downloadAsync();
        } finally {
          try {
            (task as unknown as { release?: () => void }).release?.();
          } catch {}
        }
      })();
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
      await Linking.openURL(release.apkUrl || release.htmlUrl).catch(() => {});
      return { launched: 'browser' };
    }
  }

  await Linking.openURL(release.apkUrl || release.htmlUrl).catch(() => {});
  return { launched: 'browser' };
}

const BACKUP_KEYS = [
  '@noor_salah_settings_v1',
  '@noor_salah_logs_v1',
  '@noor_salah_theme_mode',
  '@noor_salah_ramadan_v1',
  '@noor_salah_khatam_v1',
  '@noor_salah_quran_learn_v1',
  '@noor_salah_adhkar_v1',
  '@noor_salah_mushaf_page_hafezi',
  '@noor_salah_mushaf_page_madinah',
  '@noor_salah_mushaf_font_size',
];

/**
 * Exports all persistent user data (settings, custom Adhan times, Salah/Qaza logs,
 * Ramadan tracker, Khatam progress, theme) as a clean JSON backup string.
 */
export async function exportUserDataBackup(): Promise<string> {
  const entries = await AsyncStorage.multiGet(BACKUP_KEYS);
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

/**
 * Validates and restores a JSON backup created by exportUserDataBackup().
 * Only whitelisted @noor_salah_* keys are ever written.
 */
export async function importUserDataBackup(
  rawJson: string
): Promise<{ restoredKeys: number }> {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    throw new Error('Backup JSON is empty.');
  }
  let parsed: { app?: string; data?: Record<string, unknown> };
  try {
    parsed = JSON.parse(trimmed) as { app?: string; data?: Record<string, unknown> };
  } catch {
    throw new Error('Invalid JSON format. Please paste a valid Salah backup.');
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('Backup file is missing the "data" section.');
  }
  if (parsed.app && parsed.app !== 'Salah') {
    throw new Error('This backup does not belong to the Salah app.');
  }

  const JSON_OBJECT_KEYS = new Set([
    '@noor_salah_settings_v1',
    '@noor_salah_logs_v1',
    '@noor_salah_ramadan_v1',
    '@noor_salah_khatam_v1',
    '@noor_salah_quran_learn_v1',
    '@noor_salah_adhkar_v1',
  ]);
  const pairs: [string, string][] = [];
  for (const key of BACKUP_KEYS) {
    const val = parsed.data[key];
    if (typeof val !== 'string' || val.length === 0) continue;
    if (JSON_OBJECT_KEYS.has(key)) {
      try {
        const inner = JSON.parse(val);
        if (!inner || typeof inner !== 'object' || Array.isArray(inner)) continue;
      } catch {
        continue;
      }
    } else if (key === '@noor_salah_theme_mode') {
      if (val !== 'system' && val !== 'light' && val !== 'dark') continue;
    } else if (
      key === '@noor_salah_mushaf_page_hafezi' ||
      key === '@noor_salah_mushaf_page_madinah'
    ) {
      const p = Number.parseInt(val, 10);
      if (!Number.isFinite(p) || p < 1 || p > 604) continue;
    } else if (key === '@noor_salah_mushaf_font_size') {
      const fs = Number.parseInt(val, 10);
      if (!Number.isFinite(fs) || fs < 16 || fs > 40) continue;
    }
    pairs.push([key, val]);
  }
  if (pairs.length === 0) {
    throw new Error('No restorable Salah data found in this backup.');
  }
  await AsyncStorage.multiSet(pairs);
  return { restoredKeys: pairs.length };
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
