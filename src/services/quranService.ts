import AsyncStorage from '@react-native-async-storage/async-storage';

import { OFFLINE_SURAHS } from '@/src/data/offlineSurahs';
import type { SurahDetail } from '@/src/types';

const CACHE_PREFIX = '@noor_salah_surah_v2_';

export async function fetchSurahDetail(surahNumber: number): Promise<{
  surah: SurahDetail;
  source: 'cache' | 'network' | 'offline';
}> {
  const cacheKey = `${CACHE_PREFIX}${surahNumber}`;

  // 1. Check AsyncStorage cache first for instant load & offline support
  try {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as SurahDetail;
      if (
        parsed &&
        Array.isArray(parsed.ayahs) &&
        parsed.ayahs.length > 0 &&
        typeof parsed.ayahs[0].translationBn === 'string'
      ) {
        return { surah: parsed, source: 'cache' };
      }
    }
  } catch {
    // Continue to network fetch
  }

  // 2. Fetch Arabic Uthmani + Sahih International English + Muhiuddin Khan Bangla
  try {
    const response = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,en.sahih,bn.bengali`
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const json = await response.json();
    if (json?.code === 200 && Array.isArray(json?.data) && json.data.length >= 2) {
      const ar = json.data[0];
      const en = json.data[1];
      const bn = json.data[2];
      const detail: SurahDetail = {
        number: ar.number,
        name: ar.name,
        englishName: ar.englishName,
        englishNameTranslation: ar.englishNameTranslation,
        revelationType: ar.revelationType === 'Medinan' ? 'Medinan' : 'Meccan',
        numberOfAyahs: ar.numberOfAyahs,
        ayahs: ar.ayahs.map(
          (
            a: { number: number; numberInSurah: number; text: string; juz: number; page: number },
            idx: number
          ) => ({
            number: a.number,
            numberInSurah: a.numberInSurah,
            arabic: a.text,
            translation: en.ayahs?.[idx]?.text ?? '',
            translationBn: bn?.ayahs?.[idx]?.text ?? '',
            juz: a.juz,
            page: a.page,
          })
        ),
      };

      // Cache for future offline reading
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify(detail));
      } catch {
        // Ignore storage quota errors
      }

      return { surah: detail, source: 'network' };
    }
    throw new Error('Unexpected API response format');
  } catch (err) {
    // 3. Fallback to bundled offline surahs (1, 112, 113, 114)
    const fallback = OFFLINE_SURAHS[surahNumber];
    if (fallback) {
      return { surah: fallback, source: 'offline' };
    }
    throw err;
  }
}

export async function clearSurahCache(): Promise<number> {
  const keys = await AsyncStorage.getAllKeys();
  const surahKeys = keys.filter((k) => k.startsWith(CACHE_PREFIX));
  if (surahKeys.length > 0) {
    await AsyncStorage.multiRemove(surahKeys);
  }
  return surahKeys.length;
}

export async function getCachedSurahCount(): Promise<number> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    return keys.filter((k) => k.startsWith(CACHE_PREFIX)).length;
  } catch {
    return 0;
  }
}
