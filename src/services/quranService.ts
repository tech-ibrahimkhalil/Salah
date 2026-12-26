import AsyncStorage from '@react-native-async-storage/async-storage';

import rawQuranData from '@/src/data/fullQuran.json';
import { JUZ_LIST } from '@/src/data/juzIndex';
import { getSurahMeta, SURAHS } from '@/src/data/surahs';
import type { AyahItem, SurahDetail } from '@/src/types';

const CACHE_PREFIX = '@noor_salah_surah_v2_';

// Tuple format: [globalNum, numInSurah, juz, page, uthmani, indopak, en, bn]
type CompactAyahRow = [number, number, number, number, string, string, string, string];

const FULL_SURAHS_MAP = (rawQuranData as unknown as { surahs: Record<string, CompactAyahRow[]> }).surahs;

export interface MushafPageGroup {
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  revelationType: 'Meccan' | 'Medinan';
  isSurahStart: boolean;
  ayahs: AyahItem[];
}

export interface MushafPageData {
  page: number;
  juz: number;
  groups: MushafPageGroup[];
}

let pageIndexCache: Map<number, MushafPageData> | null = null;
let surahFirstPageCache: Map<number, number> | null = null;

function mapRowToAyah(row: CompactAyahRow): AyahItem {
  return {
    number: row[0],
    numberInSurah: row[1],
    juz: row[2],
    page: row[3],
    arabic: row[4],
    arabicIndoPak: row[5],
    translation: row[6],
    translationBn: row[7],
  };
}

function ensurePageIndex(): {
  pages: Map<number, MushafPageData>;
  surahFirstPage: Map<number, number>;
} {
  if (pageIndexCache && surahFirstPageCache) {
    return { pages: pageIndexCache, surahFirstPage: surahFirstPageCache };
  }

  const pages = new Map<number, MushafPageData>();
  const surahFirstPage = new Map<number, number>();

  for (const meta of SURAHS) {
    const rows = FULL_SURAHS_MAP[String(meta.number)] ?? [];
    for (let i = 0; i < rows.length; i++) {
      const ayah = mapRowToAyah(rows[i]);
      if (i === 0) {
        surahFirstPage.set(meta.number, ayah.page);
      }

      let pData = pages.get(ayah.page);
      if (!pData) {
        pData = {
          page: ayah.page,
          juz: ayah.juz,
          groups: [],
        };
        pages.set(ayah.page, pData);
      }

      const lastGroup = pData.groups[pData.groups.length - 1];
      if (lastGroup && lastGroup.surahNumber === meta.number) {
        lastGroup.ayahs.push(ayah);
      } else {
        pData.groups.push({
          surahNumber: meta.number,
          surahName: meta.name,
          surahEnglishName: meta.englishName,
          revelationType: meta.revelationType,
          isSurahStart: ayah.numberInSurah === 1,
          ayahs: [ayah],
        });
      }
    }
  }

  pageIndexCache = pages;
  surahFirstPageCache = surahFirstPage;
  return { pages, surahFirstPage };
}

export function getBundledSurahDetail(surahNumber: number): SurahDetail | null {
  const meta = getSurahMeta(surahNumber);
  const rows = FULL_SURAHS_MAP[String(surahNumber)];
  if (!meta || !rows || rows.length === 0) return null;

  return {
    number: meta.number,
    name: meta.name,
    englishName: meta.englishName,
    englishNameTranslation: meta.englishNameTranslation,
    revelationType: meta.revelationType,
    numberOfAyahs: meta.numberOfAyahs,
    ayahs: rows.map(mapRowToAyah),
  };
}

/**
 * Returns complete Surah detail instantaneously from bundled offline Quran data
 * (Uthmani Arabic + Indo-Pak Script + English Sahih + Bangla Muhiuddin Khan).
 */
export async function fetchSurahDetail(surahNumber: number): Promise<{
  surah: SurahDetail;
  source: 'cache' | 'network' | 'offline';
}> {
  const bundled = getBundledSurahDetail(surahNumber);
  if (bundled) {
    return { surah: bundled, source: 'offline' };
  }
  throw new Error(`Surah ${surahNumber} not found in bundled Quran data.`);
}

export function getMushafPageAyahs(pageNumber: number): MushafPageData {
  const clamped = Math.max(1, Math.min(604, Math.round(pageNumber)));
  const { pages } = ensurePageIndex();
  return (
    pages.get(clamped) ?? {
      page: clamped,
      juz: 1,
      groups: [],
    }
  );
}

export function getPageForSurah(surahNumber: number): number {
  const { surahFirstPage } = ensurePageIndex();
  return surahFirstPage.get(surahNumber) ?? 1;
}

export function getPageForJuz(juzNumber: number): number {
  const info = JUZ_LIST.find((j) => j.juz === juzNumber);
  return info?.startPage ?? 1;
}

export function getJuzForPage(pageNumber: number): number {
  const clamped = Math.max(1, Math.min(604, Math.round(pageNumber)));
  for (let i = JUZ_LIST.length - 1; i >= 0; i--) {
    if (clamped >= JUZ_LIST[i].startPage) {
      return JUZ_LIST[i].juz;
    }
  }
  return 1;
}

export async function clearSurahCache(): Promise<number> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const surahKeys = keys.filter((k) => k.startsWith(CACHE_PREFIX));
    if (surahKeys.length > 0) {
      await AsyncStorage.multiRemove(surahKeys);
    }
    return surahKeys.length;
  } catch {
    return 0;
  }
}

export async function getCachedSurahCount(): Promise<number> {
  return 114;
}

export interface QuranSearchResult {
  surahNumber: number;
  surahEnglishName: string;
  surahArabicName: string;
  numberInSurah: number;
  globalNumber: number;
  arabic: string;
  translation: string;
  translationBn: string;
  juz: number;
  page: number;
}

export function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();
}

/**
 * Instant offline full-text search across all 6,236 Ayahs in English, বাংলা, and Arabic.
 */
export function searchQuranAyahs(query: string, limit = 60): QuranSearchResult[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const lower = trimmed.toLowerCase();
  const normAr = normalizeArabicForSearch(trimmed);
  const hasArabic = /[\u0600-\u06FF]/.test(trimmed);

  const results: QuranSearchResult[] = [];
  for (const meta of SURAHS) {
    const rows = FULL_SURAHS_MAP[String(meta.number)] ?? [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const uthmani = r[4] || '';
      const indopak = r[5] || '';
      const en = r[6] || '';
      const bn = r[7] || '';

      let matched = false;
      if (hasArabic) {
        if (
          normalizeArabicForSearch(uthmani).includes(normAr) ||
          normalizeArabicForSearch(indopak).includes(normAr)
        ) {
          matched = true;
        }
      } else {
        if (en.toLowerCase().includes(lower) || bn.includes(trimmed)) {
          matched = true;
        }
      }

      if (matched) {
        results.push({
          surahNumber: meta.number,
          surahEnglishName: meta.englishName,
          surahArabicName: meta.name,
          numberInSurah: r[1],
          globalNumber: r[0],
          arabic: uthmani,
          translation: en,
          translationBn: bn,
          juz: r[2],
          page: r[3],
        });
        if (results.length >= limit) {
          return results;
        }
      }
    }
  }
  return results;
}
