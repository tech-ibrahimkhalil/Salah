import React from 'react';
import { Platform, StatusBar, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenContainerProps extends ViewProps {
  /** Adds extra vertical breathing room below the system status bar / camera cutout. */
  extraTopPadding?: number;
  /** Set true on non-tab stack screens and full-screen modals so content stays above the bottom gesture bar. */
  includeBottom?: boolean;
}

export function ScreenContainer({
  children,
  style,
  extraTopPadding = 12,
  includeBottom = false,
  ...rest
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();

  const topInset =
    Platform.OS === 'web'
      ? 8
      : Math.max(
          insets.top,
          Platform.OS === 'android' ? StatusBar.currentHeight ?? 32 : 0
        ) + extraTopPadding;

  const bottomInset =
    includeBottom && Platform.OS !== 'web' ? Math.max(insets.bottom, 12) : 0;

  return (
    <View
      style={[{ flex: 1, paddingTop: topInset, paddingBottom: bottomInset }, style]}
      {...rest}>
      {children}
    </View>
  );
}
