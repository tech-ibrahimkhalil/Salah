import AsyncStorage from '@react-native-async-storage/async-storage';

import { JUZ_LIST } from '@/src/data/juzIndex';

export const KHATAM_STORAGE_KEY = '@noor_salah_khatam_v1';
export const KHATAM_TOTAL_PAGES = 604;

export interface KhatamState {
  goalDays: number;
  pagesRead: number;
  completedParas: number[];
  readPages?: number[];
}

export const DEFAULT_KHATAM_STATE: KhatamState = {
  goalDays: 30,
  pagesRead: 0,
  completedParas: [],
  readPages: [],
};

export async function loadKhatamState(): Promise<KhatamState> {
  try {
    const raw = await AsyncStorage.getItem(KHATAM_STORAGE_KEY);
    if (!raw) return DEFAULT_KHATAM_STATE;
    const parsed = JSON.parse(raw) as Partial<KhatamState>;
    const readPages = Array.isArray(parsed.readPages)
      ? Array.from(
          new Set(
            parsed.readPages.filter(
              (n): n is number =>
                typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= KHATAM_TOTAL_PAGES
            )
          )
        ).sort((a, b) => a - b)
      : [];
    const completedParas = Array.isArray(parsed.completedParas)
      ? Array.from(
          new Set(
            parsed.completedParas.filter(
              (n): n is number => typeof n === 'number' && n >= 1 && n <= 30
            )
          )
        ).sort((a, b) => a - b)
      : [];
    return {
      goalDays: typeof parsed.goalDays === 'number' && parsed.goalDays > 0 ? parsed.goalDays : 30,
      pagesRead: Math.max(
        0,
        Math.min(
          KHATAM_TOTAL_PAGES,
          typeof parsed.pagesRead === 'number' && Number.isFinite(parsed.pagesRead)
            ? parsed.pagesRead
            : readPages.length
        )
      ),
      completedParas,
      readPages,
    };
  } catch {
    return DEFAULT_KHATAM_STATE;
  }
}

export async function saveKhatamState(state: KhatamState): Promise<void> {
  try {
    await AsyncStorage.setItem(KHATAM_STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/**
 * Automatically records a Quran page as read when the user spends a few seconds
 * on it in Mushaf Reader or Surah Reader. Marks a Para complete once >=90% of its pages are read.
 */
export async function recordKhatamPageRead(pageNum: number): Promise<KhatamState | null> {
  const clamped = Math.round(pageNum);
  if (!Number.isFinite(clamped) || clamped < 1 || clamped > KHATAM_TOTAL_PAGES) return null;

  const state = await loadKhatamState();
  const pageSet = new Set(state.readPages ?? []);
  if (pageSet.has(clamped)) return state;
  pageSet.add(clamped);

  const readPages = Array.from(pageSet).sort((a, b) => a - b);
  const completedSet = new Set(state.completedParas);

  for (let i = 0; i < JUZ_LIST.length; i++) {
    const juz = JUZ_LIST[i];
    const startPage = juz.startPage;
    const endPage = i < JUZ_LIST.length - 1 ? JUZ_LIST[i + 1].startPage - 1 : KHATAM_TOTAL_PAGES;
    const totalInJuz = Math.max(1, endPage - startPage + 1);
    let readInJuz = 0;
    for (let p = startPage; p <= endPage; p++) {
      if (pageSet.has(p)) readInJuz++;
    }
    if (readInJuz / totalInJuz >= 0.9) {
      completedSet.add(juz.juz);
    }
  }

  const next: KhatamState = {
    ...state,
    readPages,
    pagesRead: Math.max(state.pagesRead, readPages.length),
    completedParas: Array.from(completedSet).sort((a, b) => a - b),
  };
  await saveKhatamState(next);
  return next;
}
