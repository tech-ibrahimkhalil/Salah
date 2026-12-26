import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MiniAudioPlayer } from '@/src/components/MiniAudioPlayer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { useAppStrings } from '@/src/i18n/translations';
import { Fonts } from '@/src/theme/colors';

type TabRouteName = 'index' | 'quran' | 'duas' | 'tools' | 'settings';

const TAB_NAMES: TabRouteName[] = ['index', 'quran', 'duas', 'tools', 'settings'];

interface CustomTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
}

function renderTabIcon(name: TabRouteName, focused: boolean, color: string) {
  switch (name) {
    case 'index':
      return (
        <MaterialCommunityIcons
          name={focused ? 'mosque' : 'mosque-outline'}
          size={23}
          color={color}
        />
      );
    case 'quran':
      return (
        <Ionicons
          name={focused ? 'book' : 'book-outline'}
          size={21}
          color={color}
        />
      );
    case 'duas':
      return (
        <Ionicons
          name={focused ? 'heart' : 'heart-outline'}
          size={21}
          color={color}
        />
      );
    case 'tools':
      return (
        <Ionicons
          name={focused ? 'compass' : 'compass-outline'}
          size={22}
          color={color}
        />
      );
    case 'settings':
      return (
        <Ionicons
          name={focused ? 'settings' : 'settings-outline'}
          size={21}
          color={color}
        />
      );
  }
}

function CustomTabBar({ state, emitter, navigateToTab, insets }: CustomTabBarProps) {
  const { colors } = useAppTheme();
  const { t } = useAppStrings();
  const activeRouteName = state.routes[state.index]?.name;
  const bottomPad = Math.max(8, insets.bottom);

  const labelMap: Record<TabRouteName, string> = {
    index: t.tabSalah,
    quran: t.tabQuran,
    duas: t.tabDuas,
    tools: t.tabQibla,
    settings: t.tabSettings,
  };

  return (
    <View style={{ backgroundColor: colors.background }}>
      <MiniAudioPlayer />
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: colors.tabBarBg,
            borderTopColor: colors.tabBarBorder,
            paddingBottom: bottomPad,
            height: 56 + bottomPad,
          },
        ]}>
        {TAB_NAMES.map((name) => {
          const route = state.routes.find((r) => r.name === name);
          if (!route) return null;
          const focused = activeRouteName === name;
          const tint = focused ? colors.primary : colors.textMuted;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={name}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              style={styles.tabItem}>
              {focused ? (
                <View style={[styles.activeIndicator, { backgroundColor: colors.gold }]} />
              ) : (
                <View style={styles.activeIndicatorPlaceholder} />
              )}
              {renderTabIcon(name, focused, tint)}
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: tint,
                    fontFamily: focused ? Fonts.bold : Fonts.medium,
                  },
                ]}>
                {labelMap[name]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => (
        <CustomTabBar
          state={props.state}
          emitter={props.emitter}
          navigateToTab={props.navigateToTab}
          insets={props.insets}
        />
      )}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="index" options={{ title: 'Salah' }} />
      <Tabs.Screen name="quran" options={{ title: 'Quran' }} />
      <Tabs.Screen name="duas" options={{ title: 'Duas' }} />
      <Tabs.Screen name="tools" options={{ title: 'Qibla' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingBottom: 8,
    paddingTop: 4,
    height: 64,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeIndicator: {
    width: 24,
    height: 3,
    borderRadius: 2,
    marginBottom: 2,
  },
  activeIndicatorPlaceholder: {
    width: 24,
    height: 3,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 11,
  },
});
