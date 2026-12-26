import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useAudio } from '@/src/context/AudioContext';
import { getMuezzin } from '@/src/data/audioCatalog';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export function AdhanOverlayModal() {
  const { activeAdhan, adhanPlaying, stopAdhan } = useAudio();
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!activeAdhan) return;

    const createLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const a1 = createLoop(pulse1, 0);
    const a2 = createLoop(pulse2, 1100);
    a1.start();
    a2.start();
    return () => {
      a1.stop();
      a2.stop();
    };
  }, [activeAdhan, pulse1, pulse2]);

  if (!activeAdhan) return null;

  const muezzin = getMuezzin(activeAdhan.muezzinId);

  const ringStyle = (val: Animated.Value) => ({
    transform: [
      {
        scale: val.interpolate({
          inputRange: [0, 1],
          outputRange: [0.85, 1.85],
        }),
      },
    ],
    opacity: val.interpolate({
      inputRange: [0, 0.2, 1],
      outputRange: [0.55, 0.35, 0],
    }),
  });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={stopAdhan}>
      <View style={styles.backdrop}>
        <LinearGradient
          colors={['#031E17', '#064E3B', '#0A6950']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}>
          <IslamicPattern color="#F2D67B" opacity={0.11} size={60} />

          <View style={styles.badge}>
            <Ionicons name="notifications" size={14} color="#042C22" />
            <Text style={styles.badgeText}>
              {activeAdhan.isPreview ? 'ADHAN PREVIEW' : 'TIME FOR SALAH'}
            </Text>
          </View>

          <Text style={styles.arabicTakbir}>اللَّهُ أَكْبَرُ</Text>
          <Text style={styles.prayerTitle}>{activeAdhan.prayerLabel}</Text>
          <Text style={styles.prayerArabic}>{activeAdhan.prayerArabic}</Text>

          <View style={styles.pulseContainer}>
            <Animated.View style={[styles.pulseRing, ringStyle(pulse1)]} />
            <Animated.View style={[styles.pulseRing, ringStyle(pulse2)]} />
            <View style={styles.centerEmblem}>
              <Ionicons
                name={adhanPlaying ? 'volume-high' : 'moon'}
                size={38}
                color="#042C22"
              />
            </View>
          </View>

          <Text style={styles.muezzinLabel}>Muezzin</Text>
          <Text style={styles.muezzinName}>{muezzin.name}</Text>
          <Text style={styles.muezzinOrigin}>{muezzin.origin}</Text>

          <Text style={styles.callPhrase}>
            Hayya ‘alas-Salah • Hayya ‘alal-Falah
          </Text>

          <Pressable
            onPress={stopAdhan}
            style={({ pressed }) => [styles.stopButton, pressed && { opacity: 0.88 }]}>
            <Ionicons name="stop-circle" size={22} color="#042C22" />
            <Text style={styles.stopButtonText}>
              {activeAdhan.isPreview ? 'Stop Preview' : 'Stop Adhan & Dismiss'}
            </Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 14, 11, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(229, 193, 88, 0.45)',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E5C158',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    marginBottom: Spacing.lg,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: '#042C22',
  },
  arabicTakbir: {
    fontFamily: Fonts.arabicBold,
    fontSize: 36,
    color: '#F2D67B',
    marginBottom: 4,
    textAlign: 'center',
  },
  prayerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 30,
    color: '#FAF6EE',
  },
  prayerArabic: {
    fontFamily: Fonts.arabic,
    fontSize: 22,
    color: 'rgba(250, 246, 238, 0.82)',
    marginTop: 2,
  },
  pulseContainer: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  pulseRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: '#E5C158',
  },
  centerEmblem: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#E5C158',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muezzinLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: 'rgba(242, 214, 123, 0.85)',
  },
  muezzinName: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: '#FAF6EE',
    marginTop: 2,
  },
  muezzinOrigin: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: 'rgba(250, 246, 238, 0.72)',
    marginTop: 2,
  },
  callPhrase: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: '#F2D67B',
    marginTop: Spacing.lg,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  stopButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#E5C158',
    paddingVertical: 15,
    borderRadius: Radii.pill,
  },
  stopButtonText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#042C22',
  },
});
