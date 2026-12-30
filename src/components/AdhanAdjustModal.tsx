import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrayerActionModal } from '@/src/components/PrayerActionModal';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  applyPrayerAdjustment,
  FARD_PRAYERS,
  formatAdjustmentTag,
  formatPrayerTime,
  getPrayerTimesForDate,
  PRAYER_META,
} from '@/src/services/prayerService';
import { formatDateKey } from '@/src/services/salahStatsService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { FardPrayerName } from '@/src/types';

interface AdhanAdjustModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AdhanAdjustModal({ visible, onClose }: AdhanAdjustModalProps) {
  const { colors } = useAppTheme();
  const { settings, resetAllPrayerAdjustments } = useSettings();
  const [editingPrayer, setEditingPrayer] = useState<FardPrayerName | null>(null);

  const today = useMemo(() => new Date(), [visible]);
  const baseTimes = useMemo(
    () =>
      getPrayerTimesForDate(
        settings.location,
        today,
        settings.calculationMethod,
        settings.madhab
      ),
    [settings.location, today, settings.calculationMethod, settings.madhab]
  );

  const customCount = FARD_PRAYERS.filter((p) => {
    const adj = settings.prayerAdjustments[p];
    if (!adj || adj.mode === 'auto') return false;
    if (adj.mode === 'offset' && adj.offsetMinutes === 0) return false;
    return true;
  }).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScreenContainer includeBottom style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Adjust Adhan Times</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Tap any prayer to set a minute offset or exact Masjid time
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            {FARD_PRAYERS.map((prayer, idx) => {
              const adj = settings.prayerAdjustments[prayer];
              const calcTime = baseTimes[prayer];
              const activeTime = applyPrayerAdjustment(calcTime, adj);
              const tag = formatAdjustmentTag(adj);

              return (
                <Pressable
                  key={prayer}
                  onPress={() => setEditingPrayer(prayer)}
                  style={[
                    styles.row,
                    idx < FARD_PRAYERS.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameLine}>
                      <Text style={[styles.prayerName, { color: colors.text }]}>
                        {PRAYER_META[prayer].label}
                      </Text>
                      <Text style={[styles.arabic, { color: colors.textMuted }]}>
                        {PRAYER_META[prayer].arabic}
                      </Text>
                      {tag ? (
                        <View style={[styles.badge, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
                          <Text style={[styles.badgeText, { color: colors.gold }]}>{tag}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.calcSub, { color: colors.textMuted }]}>
                      Calculated: {formatPrayerTime(calcTime)}
                    </Text>
                  </View>

                  <View style={styles.right}>
                    <Text style={[styles.activeTime, { color: tag ? colors.primary : colors.text }]}>
                      {formatPrayerTime(activeTime)}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  </View>
                </Pressable>
              );
            })}
          </View>

          {customCount > 0 ? (
            <Pressable
              onPress={resetAllPrayerAdjustments}
              style={[
                styles.resetBtn,
                { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
              ]}>
              <Ionicons name="refresh" size={16} color={colors.gold} />
              <Text style={[styles.resetText, { color: colors.text }]}>
                Reset All ({customCount}) to Auto
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>

        <PrayerActionModal
          visible={editingPrayer !== null}
          prayer={editingPrayer}
          dateKey={formatDateKey(today)}
          calculatedTime={editingPrayer ? baseTimes[editingPrayer] : today}
          onClose={() => setEditingPrayer(null)}
          timeOnly
          asOverlay
        />
      </ScreenContainer>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Spacing.lg,
    gap: 14,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 10,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prayerName: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  arabic: {
    fontFamily: Fonts.arabic,
    fontSize: 16,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
  },
  calcSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeTime: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  resetText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
});
