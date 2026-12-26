import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  MushafReaderView,
  type MushafEdition,
} from '@/src/components/MushafReaderView';
import { OfflineDownloadsModal } from '@/src/components/OfflineDownloadsModal';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { Spacing } from '@/src/theme/colors';

export default function MushafReadScreen() {
  const { edition } = useLocalSearchParams<{ edition?: string }>();
  const { colors } = useAppTheme();
  const [downloadsOpen, setDownloadsOpen] = useState(false);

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
            resolvedEdition === 'madinah' ? '#F3ECD8' : colors.background,
        },
      ]}>
      <MushafReaderView
        edition={resolvedEdition}
        isFullscreen
        onExitFullscreen={() => router.back()}
        onOpenDownloads={() => setDownloadsOpen(true)}
      />

      <OfflineDownloadsModal
        visible={downloadsOpen}
        onClose={() => setDownloadsOpen(false)}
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
