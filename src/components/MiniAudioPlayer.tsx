import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAudio } from '@/src/context/AudioContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { getReciter } from '@/src/data/audioCatalog';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

function formatSecs(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MiniAudioPlayer() {
  const {
    quranTrack,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    audioError,
    togglePlayPause,
    stopQuran,
    nextVerse,
    prevVerse,
    sleepTimerMode,
    sleepTimerRemainingSec,
    setSleepTimer,
    playbackRate,
    cyclePlaybackRate,
  } = useAudio();
  const { colors } = useAppTheme();
  const pathname = usePathname();

  if (!quranTrack) return null;

  const reciter = getReciter(quranTrack.reciterId);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const handleOpenSurah = () => {
    const target = {
      pathname: '/surah/[id]' as const,
      params:
        quranTrack.mode === 'verse' && quranTrack.ayahNumber
          ? { id: String(quranTrack.surahNumber), ayah: String(quranTrack.ayahNumber) }
          : { id: String(quranTrack.surahNumber) },
    };
    if (pathname.startsWith('/surah/')) {
      router.replace(target);
    } else {
      router.push(target);
    }
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.isDark ? '#0B2820' : '#064E3B',
          borderColor: colors.gold,
        },
      ]}>
      {/* Thin gold progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.row}>
        <Pressable
          onPress={handleOpenSurah}
          style={styles.infoArea}>
          <View style={styles.iconCircle}>
            <Ionicons name="book" size={16} color="#064E3B" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {quranTrack.surahName}
              {quranTrack.mode === 'verse' && quranTrack.ayahNumber
                ? ` • Ayah ${quranTrack.ayahNumber}`
                : ' • Full Surah'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text
                style={[
                  styles.subtitle,
                  { flexShrink: 1 },
                  audioError ? { color: '#FCD34D' } : null,
                ]}
                numberOfLines={1}>
                {audioError
                  ? audioError
                  : `${reciter.name}${
                      duration > 0 ? `  (${formatSecs(currentTime)} / ${formatSecs(duration)})` : ''
                    }`}
              </Text>
              {sleepTimerMode !== 'off' ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation?.();
                    setSleepTimer('off');
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel sleep timer"
                  style={styles.sleepBadge}>
                  <Ionicons name="moon" size={10} color="#F2D67B" />
                  <Text style={styles.sleepBadgeText}>
                    {sleepTimerMode === 'end_of_surah'
                      ? 'End'
                      : formatSecs(sleepTimerRemainingSec ?? 0)}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Pressable>

        <View style={styles.controls}>
          <Pressable
            onPress={cyclePlaybackRate}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Change Tilawat playback speed"
            style={[
              styles.speedPill,
              playbackRate !== 1 && styles.speedPillActive,
            ]}>
            <Text style={styles.speedPillText}>{playbackRate}×</Text>
          </Pressable>
          <Pressable onPress={prevVerse} hitSlop={8} style={styles.ctrlBtn}>
            <Ionicons name="play-skip-back" size={18} color="#FAF6EE" />
          </Pressable>
          <Pressable
            onPress={togglePlayPause}
            style={[styles.playBtn, { backgroundColor: colors.goldBright }]}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#043528" />
            ) : (
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={18} color="#043528" />
            )}
          </Pressable>
          <Pressable onPress={nextVerse} hitSlop={8} style={styles.ctrlBtn}>
            <Ionicons name="play-skip-forward" size={18} color="#FAF6EE" />
          </Pressable>
          <Pressable onPress={stopQuran} hitSlop={8} style={styles.ctrlBtn}>
            <Ionicons name="close" size={20} color="#E5C158" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  progressTrack: {
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#E5C158',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  infoArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E5C158',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: '#FAF6EE',
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: 'rgba(250,246,238,0.78)',
    marginTop: 1,
  },
  sleepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(242,214,123,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.45)',
  },
  sleepBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    color: '#F2D67B',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  speedPill: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.45)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  speedPillActive: {
    backgroundColor: 'rgba(242,214,123,0.22)',
    borderColor: '#F2D67B',
  },
  speedPillText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: '#F2D67B',
  },
  ctrlBtn: {
    padding: 4,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
