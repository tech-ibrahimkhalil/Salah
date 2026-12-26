export interface ThemeColors {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  primary: string;
  primaryDeep: string;
  primaryLight: string;
  primarySoft: string;
  onPrimary: string;
  gold: string;
  goldBright: string;
  goldSoft: string;
  goldBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  tabBarBg: string;
  tabBarBorder: string;
  success: string;
  warning: string;
  danger: string;
  heroGradient: readonly [string, string, string];
  goldGradient: readonly [string, string];
  cardShadow: string;
  overlay: string;
}

export const LightTheme: ThemeColors = {
  isDark: false,
  background: '#FAF6EE',
  surface: '#FFFFFF',
  surfaceElevated: '#F4EDE0',
  surfaceMuted: '#EFE6D5',
  primary: '#064E3B',
  primaryDeep: '#043528',
  primaryLight: '#0B6E54',
  primarySoft: '#E6F2EE',
  onPrimary: '#FAF6EE',
  gold: '#C49A22',
  goldBright: '#DFBA49',
  goldSoft: '#FBF3DC',
  goldBorder: '#E5D5AE',
  text: '#14241E',
  textSecondary: '#3E564C',
  textMuted: '#6F827A',
  border: '#E6DAC0',
  borderSubtle: '#EFE6D3',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E6DAC0',
  success: '#0E7A56',
  warning: '#B97E12',
  danger: '#B43E3E',
  heroGradient: ['#043528', '#064E3B', '#0A6850'] as const,
  goldGradient: ['#DFBA49', '#B98E19'] as const,
  cardShadow: 'rgba(6, 78, 59, 0.08)',
  overlay: 'rgba(4, 24, 18, 0.78)',
};

export const DarkTheme: ThemeColors = {
  isDark: true,
  background: '#071612',
  surface: '#0E231D',
  surfaceElevated: '#143028',
  surfaceMuted: '#1A3A31',
  primary: '#168766',
  primaryDeep: '#064E3B',
  primaryLight: '#22A881',
  primarySoft: '#12382D',
  onPrimary: '#F7F2E8',
  gold: '#E5C158',
  goldBright: '#F2D67B',
  goldSoft: '#2A2514',
  goldBorder: '#473D20',
  text: '#F4EFE4',
  textSecondary: '#C2D1C9',
  textMuted: '#88A196',
  border: '#1F4036',
  borderSubtle: '#17322A',
  tabBarBg: '#0A1C17',
  tabBarBorder: '#1C3A31',
  success: '#34C18F',
  warning: '#E5B24C',
  danger: '#E06C6C',
  heroGradient: ['#031A14', '#063C2E', '#0D5E48'] as const,
  goldGradient: ['#F2D67B', '#C9A227'] as const,
  cardShadow: 'rgba(0, 0, 0, 0.45)',
  overlay: 'rgba(2, 10, 8, 0.88)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  arabic: 'Amiri_400Regular',
  arabicBold: 'Amiri_700Bold',
  bangla: 'NotoSansBengali_400Regular',
  banglaSemiBold: 'NotoSansBengali_600SemiBold',
  banglaBold: 'NotoSansBengali_700Bold',
} as const;
