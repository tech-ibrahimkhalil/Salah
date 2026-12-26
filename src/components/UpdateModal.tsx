import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { APP_VERSION } from '@/src/config/appConfig';
import { useAppTheme } from '@/src/context/ThemeContext';
import { useUpdate } from '@/src/context/UpdateContext';
import { formatBytesMb } from '@/src/services/updateService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export function UpdateModal() {
  const { colors } = useAppTheme();
  const {
    updateInfo,
    modalVisible,
    downloading,
    downloadProgress,
    dismissModal,
    skipVersion,
    startUpdate,
  } = useUpdate();

  if (!modalVisible || !updateInfo) return null;

  const sizeLabel = formatBytesMb(updateInfo.apkSizeBytes);
  const pct = Math.round(downloadProgress * 100);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissModal}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.goldBorder },
          ]}>
          {/* Top Emerald & Gold Banner */}
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.banner}>
            <IslamicPattern color="#F2D67B" opacity={0.1} size={46} />
            <View style={styles.badge}>
              <Ionicons name="sparkles" size={12} color="#042C22" />
              <Text style={styles.badgeText}>NEW RELEASE AVAILABLE</Text>
            </View>
            <Text style={styles.title}>{updateInfo.releaseName}</Text>

            <View style={styles.versionRow}>
              <View style={styles.verPill}>
                <Text style={styles.verPillText}>v{APP_VERSION}</Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color="#F2D67B" />
              <View style={[styles.verPill, styles.verPillNew]}>
                <Text style={[styles.verPillText, { color: '#042C22' }]}>
                  {updateInfo.tagName}
                </Text>
              </View>
              {sizeLabel ? (
                <Text style={styles.sizeText}>• {sizeLabel}</Text>
              ) : null}
            </View>
          </LinearGradient>

          <View style={styles.body}>
            {/* Data Safety Reassurance */}
            <View
              style={[
                styles.safeBox,
                { backgroundColor: colors.primarySoft, borderColor: colors.border },
              ]}>
              <Ionicons name="shield-checkmark" size={18} color={colors.success} />
              <Text style={[styles.safeText, { color: colors.text }]}>
                Safe In-Place Update — Your Salah logs, Qaza records, custom Adhan
                times, bookmarks & settings stay completely intact.
              </Text>
            </View>

            {/* Release Notes */}
            <Text style={[styles.notesHeader, { color: colors.textMuted }]}>
              WHAT’S NEW
            </Text>
            <ScrollView
              style={[
                styles.notesBox,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
              ]}
              contentContainerStyle={{ padding: 12 }}>
              <Text style={[styles.notesText, { color: colors.textSecondary }]}>
                {updateInfo.notes}
              </Text>
            </ScrollView>

            {/* Download Progress */}
            {downloading ? (
              <View style={styles.progressWrap}>
                <View style={styles.progressTop}>
                  <Text style={[styles.progressLabel, { color: colors.primary }]}>
                    Downloading update...
                  </Text>
                  <Text style={[styles.progressPct, { color: colors.text }]}>
                    {pct}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.max(4, pct)}%`, backgroundColor: colors.gold },
                    ]}
                  />
                </View>
              </View>
            ) : null}

            {/* Primary CTA */}
            <Pressable
              onPress={startUpdate}
              disabled={downloading}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                (pressed || downloading) && { opacity: 0.85 },
              ]}>
              <Ionicons
                name={downloading ? 'hourglass-outline' : 'cloud-download-outline'}
                size={18}
                color="#F2D67B"
              />
              <Text style={styles.primaryBtnText}>
                {downloading
                  ? 'Downloading APK...'
                  : Platform.OS === 'android' && updateInfo.apkUrl
                  ? 'Update Now'
                  : 'Download from GitHub'}
              </Text>
            </Pressable>

            {/* Secondary Controls */}
            {!downloading ? (
              <View style={styles.secondaryRow}>
                <Pressable onPress={dismissModal} style={styles.secBtn}>
                  <Text style={[styles.secText, { color: colors.textSecondary }]}>
                    Later
                  </Text>
                </Pressable>
                <Text style={{ color: colors.border }}>•</Text>
                <Pressable
                  onPress={() => skipVersion(updateInfo.tagName)}
                  style={styles.secBtn}>
                  <Text style={[styles.secText, { color: colors.textMuted }]}>
                    Skip {updateInfo.tagName}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 12, 9, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  banner: {
    padding: Spacing.lg,
    gap: 8,
    overflow: 'hidden',
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E5C158',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 9,
    letterSpacing: 1,
    color: '#042C22',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: '#FAF6EE',
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  verPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  verPillNew: {
    backgroundColor: '#F2D67B',
  },
  verPillText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    color: '#FAF6EE',
    fontVariant: ['tabular-nums'],
  },
  sizeText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: 'rgba(250,246,238,0.8)',
  },
  body: {
    padding: Spacing.lg,
    gap: 12,
  },
  safeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  safeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  notesHeader: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.1,
    marginBottom: -4,
  },
  notesBox: {
    maxHeight: 150,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  notesText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 19,
  },
  progressWrap: {
    gap: 5,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  progressPct: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.pill,
    marginTop: 2,
  },
  primaryBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#FAF6EE',
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  secBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  secText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
});
