import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { getMuezzin } from '@/src/data/audioCatalog';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

const ADHAN_DUA = {
  arabic:
    'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
  en: 'O Allah, Lord of this perfect call and established prayer, grant Muhammad the Wasilah and excellence, and raise him to the praised station You promised him.',
  bn: 'হে আল্লাহ! এই পরিপূর্ণ আহ্বান ও প্রতিষ্ঠিত নামাজের প্রভু, হযরত মুহাম্মদ (ﷺ)-কে ওসীলা ও শ্রেষ্ঠত্ব দান করুন এবং তাঁকে প্রশংসিত স্থানে অধিষ্ঠিত করুন যার প্রতিশ্রুতি আপনি তাঁকে দিয়েছেন।',
};

export function AdhanOverlayModal() {
  const { activeAdhan, adhanPlaying, stopAdhan } = useAudio();
  const { settings } = useSettings();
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
  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';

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
        <ScrollView
          contentContainerStyle={styles.scrollCenter}
          showsVerticalScrollIndicator={false}>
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
                  size={34}
                  color="#042C22"
                />
              </View>
            </View>

            <Text style={styles.muezzinLabel}>Muezzin</Text>
            <Text style={styles.muezzinName}>{muezzin.name}</Text>
            <Text style={styles.muezzinOrigin}>{muezzin.origin}</Text>

            {/* Dua After Adhan */}
            <View style={styles.duaBox}>
              <Text style={styles.duaEyebrow}>DUA AFTER ADHAN • আজানের দোয়া</Text>
              <Text style={styles.duaArabic}>{ADHAN_DUA.arabic}</Text>
              {showEn ? <Text style={styles.duaMean}>{ADHAN_DUA.en}</Text> : null}
              {showBn ? (
                <Text style={[styles.duaMean, { fontFamily: Fonts.bangla, color: '#F2D67B' }]}>
                  {ADHAN_DUA.bn}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={stopAdhan}
              style={({ pressed }) => [styles.stopButton, pressed && { opacity: 0.88 }]}>
              <Ionicons name="stop-circle" size={22} color="#042C22" />
              <Text style={styles.stopButtonText}>
                {activeAdhan.isPreview ? 'Stop Preview' : 'Stop Adhan & Dismiss'}
              </Text>
            </Pressable>
          </LinearGradient>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 14, 11, 0.88)',
  },
  scrollCenter: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    paddingVertical: 26,
    paddingHorizontal: 20,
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
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  pulseRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: '#E5C158',
  },
  centerEmblem: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
    fontSize: 12.5,
    color: 'rgba(250, 246, 238, 0.72)',
    marginTop: 2,
  },
  duaBox: {
    width: '100%',
    backgroundColor: 'rgba(4, 38, 29, 0.72)',
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
    padding: 13,
    gap: 6,
    marginTop: 14,
    marginBottom: 16,
  },
  duaEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: '#F2D67B',
    textAlign: 'center',
  },
  duaArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 18,
    lineHeight: 33,
    color: '#FAF6EE',
    textAlign: 'center',
  },
  duaMean: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: 'rgba(214, 239, 230, 0.95)',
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
