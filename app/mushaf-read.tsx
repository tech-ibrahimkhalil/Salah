import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  MushafReaderView,
  type MushafEdition,
} from '@/src/components/MushafReaderView';
import { OfflineDownloadsModal } from '@/src/components/OfflineDownloadsModal';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Spacing } from '@/src/theme/colors';
import { getReadingPalette } from '@/src/theme/readingThemes';

export default function MushafReadScreen() {
  const { edition } = useLocalSearchParams<{ edition?: string }>();
  const { colors, isDark } = useAppTheme();
  const { settings } = useSettings();
  const palette = getReadingPalette(settings.readingTheme ?? 'default', colors, isDark);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const resolvedEdition: MushafEdition =
    edition === 'madinah' ? 'madinah' : 'hafezi';

  return (
    <ScreenContainer
      includeBottom
      extraTopPadding={8}
      style={[
        styles.root,
        {
          backgroundColor:
            resolvedEdition === 'madinah' ? '#F3ECD8' : palette.screenBg,
        },
      ]}>
      <MushafReaderView
        edition={resolvedEdition}
        refreshToken={refreshTick}
        isFullscreen
        onExitFullscreen={() =>
          router.canGoBack() ? router.back() : router.replace('/(tabs)/quran')
        }
        onOpenDownloads={() => setDownloadsOpen(true)}
      />

      <OfflineDownloadsModal
        visible={downloadsOpen}
        onClose={() => setDownloadsOpen(false)}
        onChanged={() => setRefreshTick((v) => v + 1)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingBottom: 6,
  },
});
