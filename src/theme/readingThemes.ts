import type { ThemeColors } from '@/src/theme/colors';
import type { ReadingTheme } from '@/src/types';

export interface ReadingPalette {
  screenBg: string;
  cardBg: string;
  cardBorder: string;
  paperBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  arabicColor: string;
  goldColor: string;
}

export function getReadingPalette(
  readingTheme: ReadingTheme,
  colors: ThemeColors,
  isDark: boolean
): ReadingPalette {
  if (readingTheme === 'sepia') {
    return {
      screenBg: '#EFE5CE',
      cardBg: '#F9F2E1',
      cardBorder: '#D8C7A2',
      paperBg: '#FBF5E6',
      textPrimary: '#2B2114',
      textSecondary: '#584730',
      textMuted: '#7A684D',
      arabicColor: '#1C140A',
      goldColor: '#9C7316',
    };
  }

  if (readingTheme === 'amoled') {
    return {
      screenBg: '#000000',
      cardBg: '#0A0D0C',
      cardBorder: '#1B2823',
      paperBg: '#000000',
      textPrimary: '#F3EFE4',
      textSecondary: '#B5BFA8',
      textMuted: '#7D8B83',
      arabicColor: '#FAF6EE',
      goldColor: '#E5C158',
    };
  }

  return {
    screenBg: colors.background,
    cardBg: colors.surface,
    cardBorder: colors.border,
    paperBg: isDark ? '#0A1E18' : '#FCF7EA',
    textPrimary: colors.text,
    textSecondary: colors.textSecondary,
    textMuted: colors.textMuted,
    arabicColor: isDark ? '#F5EFE0' : '#13241D',
    goldColor: colors.gold,
  };
}
