import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { RamadanPanel } from '@/src/components/RamadanPanel';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Fonts, Spacing } from '@/src/theme/colors';

export default function RamadanScreen() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();

  return (
    <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Ramadan & Fasting
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]}>
            {settings.location.city} • Sahri, Iftar & 30-Day Log
          </Text>
        </View>
        <LanguageTogglePill compact />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <RamadanPanel />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  headerSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  scroll: {
    padding: Spacing.lg,
    paddingBottom: 32,
  },
});
