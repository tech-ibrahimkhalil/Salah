import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Radii } from '@/src/theme/colors';
import type { TranslationLanguage } from '@/src/types';

const OPTIONS: { key: TranslationLanguage; label: string }[] = [
  { key: 'en', label: 'EN' },
  { key: 'bn', label: 'বাংলা' },
  { key: 'both', label: 'Both' },
];

export function LanguageTogglePill({ compact = false }: { compact?: boolean }) {
  const { colors } = useAppTheme();
  const { settings, setTranslationLanguage } = useSettings();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
        },
      ]}>
      {OPTIONS.map((opt) => {
        const active = settings.translationLanguage === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => setTranslationLanguage(opt.key)}
            style={[
              compact ? styles.btnCompact : styles.btn,
              active && { backgroundColor: colors.primary },
            ]}>
            <Text
              style={[
                styles.label,
                {
                  color: active ? '#FAF6EE' : colors.textSecondary,
                  fontFamily:
                    opt.key === 'bn'
                      ? active
                        ? Fonts.banglaBold
                        : Fonts.banglaSemiBold
                      : active
                      ? Fonts.bold
                      : Fonts.semiBold,
                },
              ]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: Radii.pill,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  btnCompact: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  label: {
    fontSize: 11,
  },
});
