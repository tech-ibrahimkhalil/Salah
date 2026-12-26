import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getSurahAudioUrl } from '@/src/data/audioCatalog';
import { INBUILT_SURAH_AUDIO } from '@/src/data/inbuiltSurahAudio';
import type { ReciterId } from '@/src/types';

export type OfflineAudioStatus = 'inbuilt' | 'downloaded' | 'online';

const MADINAH_DIR_NAME = 'salah_mushaf_madinah';
const AUDIO_ROOT_NAME = 'salah_audio';

function getMadinahDir(): Directory {
  return new Directory(Paths.document, MADINAH_DIR_NAME);
}

function getReciterAudioDir(reciterId: ReciterId): Directory {
  return new Directory(Paths.document, AUDIO_ROOT_NAME, reciterId);
}

function getMadinahPageFile(page: number): File {
  const pad = String(Math.max(1, Math.min(604, Math.round(page)))).padStart(3, '0');
  return new File(getMadinahDir(), `page${pad}.png`);
}

function getSurahAudioFile(reciterId: ReciterId, surahNumber: number): File {
  const pad = String(Math.max(1, Math.min(114, Math.round(surahNumber)))).padStart(3, '0');
  return new File(getReciterAudioDir(reciterId), `surah_${pad}.mp3`);
}

function ensureDirectory(dir: Directory): void {
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
}

export function getMadinahPageRemoteUrl(page: number): string {
  const pad = String(Math.max(1, Math.min(604, Math.round(page)))).padStart(3, '0');
  return `https://android.quran.com/data/width_1024/page${pad}.png`;
}

export function getMadinahPageUri(page: number): string {
  if (Platform.OS === 'web') {
    return getMadinahPageRemoteUrl(page);
  }
  try {
    const file = getMadinahPageFile(page);
    if (file.exists) {
      return file.uri;
    }
  } catch {
    // Fallback to remote CDN URL
  }
  return getMadinahPageRemoteUrl(page);
}

export function isMadinahPageDownloaded(page: number): boolean {
  if (Platform.OS === 'web') return false;
  try {
    return getMadinahPageFile(page).exists;
  } catch {
    return false;
  }
}

export function getDownloadedMadinahPageCount(): number {
  if (Platform.OS === 'web') return 0;
  try {
    const dir = getMadinahDir();
    if (!dir.exists) return 0;
    return dir.list().filter((entry) => entry instanceof File && entry.name.endsWith('.png')).length;
  } catch {
    return 0;
  }
}

export async function downloadMadinahPages(
  pages: number[],
  onProgress?: (done: number, total: number) => void,
  signal?: { cancelled: boolean }
): Promise<{ downloaded: number; failed: number }> {
  if (Platform.OS === 'web' || pages.length === 0) {
    return { downloaded: 0, failed: 0 };
  }

  ensureDirectory(getMadinahDir());
  let done = 0;
  let downloaded = 0;
  let failed = 0;
  const total = pages.length;
  const BATCH_SIZE = 4;

  for (let i = 0; i < total; i += BATCH_SIZE) {
    if (signal?.cancelled) break;
    const batch = pages.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (page) => {
        if (signal?.cancelled) return;
        const dest = getMadinahPageFile(page);
        if (dest.exists) {
          downloaded++;
          done++;
          onProgress?.(done, total);
          return;
        }
        try {
          await File.downloadFileAsync(getMadinahPageRemoteUrl(page), dest, {
            idempotent: true,
          });
          downloaded++;
        } catch {
          failed++;
        } finally {
          done++;
          onProgress?.(done, total);
        }
      })
    );
  }

  return { downloaded, failed };
}

export async function clearMadinahPages(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = getMadinahDir();
    if (dir.exists) {
      dir.delete();
    }
  } catch {
    // Non-fatal
  }
}

export function isSurahAudioOffline(
  reciterId: ReciterId,
  surahNumber: number
): OfflineAudioStatus {
  if (Platform.OS !== 'web') {
    try {
      if (getSurahAudioFile(reciterId, surahNumber).exists) {
        return 'downloaded';
      }
    } catch {
      // Ignore file errors
    }
  }
  if (reciterId === 'alafasy' && INBUILT_SURAH_AUDIO[surahNumber]) {
    return 'inbuilt';
  }
  return 'online';
}

export function getLocalSurahAudioSource(
  reciterId: ReciterId,
  surahNumber: number
): string | number | null {
  if (Platform.OS === 'web') return null;

  try {
    const file = getSurahAudioFile(reciterId, surahNumber);
    if (file.exists) {
      return file.uri;
    }
  } catch {
    // Continue to inbuilt check
  }

  if (reciterId === 'alafasy' && INBUILT_SURAH_AUDIO[surahNumber]) {
    return INBUILT_SURAH_AUDIO[surahNumber];
  }

  return null;
}

export function getDownloadedSurahNumbers(reciterId: ReciterId): number[] {
  if (Platform.OS === 'web') return [];
  try {
    const dir = getReciterAudioDir(reciterId);
    if (!dir.exists) return [];
    return dir
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.name.endsWith('.mp3'))
      .map((f) => {
        const match = f.name.match(/surah_(\d{3})\.mp3/);
        return match ? Number.parseInt(match[1], 10) : 0;
      })
      .filter((n) => n >= 1 && n <= 114)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export async function downloadSurahAudio(
  reciterId: ReciterId,
  surahNumber: number
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (reciterId === 'alafasy' && INBUILT_SURAH_AUDIO[surahNumber]) {
    return true;
  }

  try {
    ensureDirectory(getReciterAudioDir(reciterId));
    const dest = getSurahAudioFile(reciterId, surahNumber);
    if (dest.exists) return true;
    await File.downloadFileAsync(getSurahAudioUrl(reciterId, surahNumber), dest, {
      idempotent: true,
    });
    return dest.exists;
  } catch {
    return false;
  }
}

export async function downloadAllSurahsAudio(
  reciterId: ReciterId,
  onProgress?: (done: number, total: number, currentSurah: number) => void,
  signal?: { cancelled: boolean }
): Promise<{ downloaded: number; failed: number }> {
  if (Platform.OS === 'web') {
    return { downloaded: 0, failed: 0 };
  }

  let downloaded = 0;
  let failed = 0;
  const total = 114;

  for (let s = 1; s <= total; s++) {
    if (signal?.cancelled) break;
    onProgress?.(s - 1, total, s);
    const status = isSurahAudioOffline(reciterId, s);
    if (status === 'inbuilt' || status === 'downloaded') {
      downloaded++;
      onProgress?.(s, total, s);
      continue;
    }
    const ok = await downloadSurahAudio(reciterId, s);
    if (ok) {
      downloaded++;
    } else {
      failed++;
    }
    onProgress?.(s, total, s);
  }

  return { downloaded, failed };
}

export async function clearReciterAudio(reciterId: ReciterId): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const dir = getReciterAudioDir(reciterId);
    if (dir.exists) {
      dir.delete();
    }
  } catch {
    // Non-fatal
  }
}

export function getOfflineStorageSummary(reciterId: ReciterId): {
  madinahPages: number;
  downloadedSurahs: number;
  inbuiltSurahs: number;
  totalOfflineSurahs: number;
} {
  const madinahPages = getDownloadedMadinahPageCount();
  const downloadedList = getDownloadedSurahNumbers(reciterId);
  const inbuiltCount = reciterId === 'alafasy' ? Object.keys(INBUILT_SURAH_AUDIO).length : 0;

  const unique = new Set<number>(downloadedList);
  if (reciterId === 'alafasy') {
    for (const k of Object.keys(INBUILT_SURAH_AUDIO)) {
      unique.add(Number(k));
    }
  }

  return {
    madinahPages,
    downloadedSurahs: downloadedList.length,
    inbuiltSurahs: inbuiltCount,
    totalOfflineSurahs: unique.size,
  };
}
