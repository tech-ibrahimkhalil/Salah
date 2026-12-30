import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getSurahAudioUrl } from '@/src/data/audioCatalog';
import { INBUILT_SURAH_AUDIO } from '@/src/data/inbuiltSurahAudio';
import type { ReciterId } from '@/src/types';

export type OfflineAudioStatus = 'inbuilt' | 'downloaded' | 'online';

const MADINAH_DIR_NAME = 'salah_mushaf_madinah';
const AUDIO_ROOT_NAME = 'salah_audio';
const MIN_VALID_MEDIA_BYTES = 1024;
let madinahGeneration = 0;
let audioGeneration = 0;

function isValidMediaFile(file: File): boolean {
  try {
    if (!file.exists) return false;
    const sz = typeof file.size === 'number' ? file.size : 0;
    if (sz < MIN_VALID_MEDIA_BYTES) {
      try {
        file.delete();
      } catch {}
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function downloadToFileAtomically(
  url: string,
  dest: File,
  signal?: { cancelled: boolean },
  isStale?: () => boolean
): Promise<boolean> {
  const tmp = new File(dest.parentDirectory, `${dest.name}.tmp`);
  try {
    if (tmp.exists) {
      try {
        tmp.delete();
      } catch {}
    }
    await File.downloadFileAsync(url, tmp, { idempotent: true });
    if (signal?.cancelled || isStale?.()) {
      try {
        if (tmp.exists) tmp.delete();
      } catch {}
      return false;
    }
    if (!isValidMediaFile(tmp)) {
      return false;
    }
    if (dest.exists) {
      try {
        dest.delete();
      } catch {}
    }
    tmp.move(dest);
    return isValidMediaFile(dest);
  } catch {
    try {
      if (tmp.exists) tmp.delete();
    } catch {}
    return false;
  }
}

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
    if (isValidMediaFile(file)) {
      return file.uri;
    }
  } catch {
    // Fallback to remote CDN URL
  }
  return getMadinahPageRemoteUrl(page);
}

export function isMadinahPageDownloaded(page: number): boolean {
  if (Platform.OS === 'web') return false;
  return isValidMediaFile(getMadinahPageFile(page));
}

export function getDownloadedMadinahPageCount(): number {
  if (Platform.OS === 'web') return 0;
  try {
    const dir = getMadinahDir();
    if (!dir.exists) return 0;
    return dir
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.name.endsWith('.png') && isValidMediaFile(entry))
      .length;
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
  const myGen = madinahGeneration;
  let done = 0;
  let downloaded = 0;
  let failed = 0;
  const total = pages.length;
  const BATCH_SIZE = 4;

  for (let i = 0; i < total; i += BATCH_SIZE) {
    if (signal?.cancelled || myGen !== madinahGeneration) break;
    const batch = pages.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (page) => {
        if (signal?.cancelled || myGen !== madinahGeneration) return;
        const dest = getMadinahPageFile(page);
        if (isValidMediaFile(dest)) {
          downloaded++;
          done++;
          onProgress?.(done, total);
          return;
        }
        const ok = await downloadToFileAtomically(
          getMadinahPageRemoteUrl(page),
          dest,
          signal,
          () => myGen !== madinahGeneration
        );
        if (ok) {
          downloaded++;
        } else if (!signal?.cancelled && myGen === madinahGeneration) {
          failed++;
        }
        done++;
        onProgress?.(done, total);
      })
    );
  }

  return { downloaded, failed };
}

export async function clearMadinahPages(): Promise<void> {
  if (Platform.OS === 'web') return;
  madinahGeneration++;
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
    if (isValidMediaFile(getSurahAudioFile(reciterId, surahNumber))) {
      return 'downloaded';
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

  const file = getSurahAudioFile(reciterId, surahNumber);
  if (isValidMediaFile(file)) {
    return file.uri;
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
      .filter((entry): entry is File => entry instanceof File && entry.name.endsWith('.mp3') && isValidMediaFile(entry))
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
  surahNumber: number,
  signal?: { cancelled: boolean }
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (reciterId === 'alafasy' && INBUILT_SURAH_AUDIO[surahNumber]) {
    return true;
  }

  try {
    ensureDirectory(getReciterAudioDir(reciterId));
    const dest = getSurahAudioFile(reciterId, surahNumber);
    if (isValidMediaFile(dest)) return true;
    const myGen = audioGeneration;
    return await downloadToFileAtomically(
      getSurahAudioUrl(reciterId, surahNumber),
      dest,
      signal,
      () => myGen !== audioGeneration
    );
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

  const myGen = audioGeneration;
  let downloaded = 0;
  let failed = 0;
  const total = 114;

  for (let s = 1; s <= total; s++) {
    if (signal?.cancelled || myGen !== audioGeneration) break;
    onProgress?.(s - 1, total, s);
    const status = isSurahAudioOffline(reciterId, s);
    if (status === 'inbuilt' || status === 'downloaded') {
      downloaded++;
      onProgress?.(s, total, s);
      continue;
    }
    const ok = await downloadSurahAudio(reciterId, s, signal);
    if (ok) {
      downloaded++;
    } else if (!signal?.cancelled && myGen === audioGeneration) {
      failed++;
    }
    onProgress?.(s, total, s);
  }

  return { downloaded, failed };
}

export async function clearReciterAudio(reciterId: ReciterId): Promise<void> {
  if (Platform.OS === 'web') return;
  audioGeneration++;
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
