import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSalahLog } from '@/src/context/SalahLogContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  applyPrayerAdjustment,
  EXTRA_RAKAT_PRESETS,
  FARD_RAKATS,
  formatPrayerTime,
  PRAYER_META,
} from '@/src/services/prayerService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type {
  FardPrayerName,
  PrayerAdjustmentMode,
  PrayerAlertMode,
  PrayerLogStatus,
  PrayerTimeAdjustment,
} from '@/src/types';

interface PrayerActionModalProps {
  visible: boolean;
  prayer: FardPrayerName | null;
  dateKey: string;
  calculatedTime: Date;
  onClose: () => void;
  timeOnly?: boolean;
  asOverlay?: boolean;
}

export function PrayerActionModal({
  visible,
  prayer,
  dateKey,
  calculatedTime,
  onClose,
  timeOnly = false,
  asOverlay = false,
}: PrayerActionModalProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { settings, setPrayerAdjustment, setPrayerAlert } = useSettings();
  const { getEntry, setPrayerLog } = useSalahLog();

  const [draftAdj, setDraftAdj] = useState<PrayerTimeAdjustment>({
    mode: 'auto',
    offsetMinutes: 0,
    fixedHour: 12,
    fixedMinute: 45,
  });

  useEffect(() => {
    if (!prayer || !visible) return;
    const saved = settings.prayerAdjustments[prayer];
    setDraftAdj(
      saved ?? {
        mode: 'auto',
        offsetMinutes: 0,
        fixedHour: calculatedTime.getHours(),
        fixedMinute: calculatedTime.getMinutes(),
      }
    );
  }, [prayer, visible, settings.prayerAdjustments, calculatedTime]);

  if (!prayer) return null;

  const meta = PRAYER_META[prayer];
  const fardCount = FARD_RAKATS[prayer];
  const entry = getEntry(dateKey, prayer);
  const currentStatus: PrayerLogStatus = entry?.status ?? 'unmarked';
  const currentSunnah = entry?.sunnahRakats ?? 0;
  const activeAlert = settings.prayerAlerts[prayer];

  const previewTime = applyPrayerAdjustment(calculatedTime, draftAdj);

  const hour24 = draftAdj.fixedHour;
  const isPM = hour24 >= 12;
  const hour12 = hour24 % 12 || 12;

  const applyAdj = (next: PrayerTimeAdjustment) => {
    setDraftAdj(next);
    setPrayerAdjustment(prayer, next);
  };

  const adjustOffset = (delta: number) => {
    const nextOffset = Math.max(-60, Math.min(90, draftAdj.offsetMinutes + delta));
    applyAdj({ ...draftAdj, mode: 'offset', offsetMinutes: nextOffset });
  };

  const adjustFixedHour = (delta: number) => {
    const nextH = (draftAdj.fixedHour + delta + 24) % 24;
    applyAdj({ ...draftAdj, mode: 'fixed', fixedHour: nextH });
  };

  const adjustFixedMinute = (delta: number) => {
    let nextM = draftAdj.fixedMinute + delta;
    let nextH = draftAdj.fixedHour;
    if (nextM >= 60) {
      nextM -= 60;
      nextH = (nextH + 1) % 24;
    } else if (nextM < 0) {
      nextM += 60;
      nextH = (nextH + 23) % 24;
    }
    applyAdj({ ...draftAdj, mode: 'fixed', fixedHour: nextH, fixedMinute: nextM });
  };

  const toggleAmPm = (targetPM: boolean) => {
    if (targetPM === isPM) return;
    const nextH = targetPM ? (hour24 + 12) % 24 : (hour24 + 12) % 24;
    applyAdj({ ...draftAdj, mode: 'fixed', fixedHour: nextH });
  };

  const handleSetMode = (mode: PrayerAdjustmentMode) => {
    if (mode === 'fixed' && draftAdj.mode !== 'fixed') {
      // Pre-fill fixed picker with the calculated time so tweaking is effortless
      applyAdj({
        mode: 'fixed',
        offsetMinutes: draftAdj.offsetMinutes,
        fixedHour: calculatedTime.getHours(),
        fixedMinute: calculatedTime.getMinutes(),
      });
    } else {
      applyAdj({ ...draftAdj, mode });
    }
  };

  if (asOverlay && !visible) return null;

  const extraPresets = EXTRA_RAKAT_PRESETS[prayer];

  const backdropContent = (
    <Pressable
      style={[
        styles.backdrop,
        asOverlay && [StyleSheet.absoluteFill, { zIndex: 100 }],
      ]}
      onPress={onClose}>
      <Pressable
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, borderColor: colors.goldBorder },
        ]}
        onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <View>
              <View style={styles.titleRow}>
                <Text style={[styles.title, { color: colors.text }]}>{meta.label}</Text>
                <Text style={[styles.arabicTitle, { color: colors.gold }]}>{meta.arabic}</Text>
              </View>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Calculated: {formatPrayerTime(calculatedTime)} • Active:{' '}
                <Text style={{ color: colors.primary, fontFamily: Fonts.bold }}>
                  {formatPrayerTime(previewTime)}
                </Text>
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: Math.max(24, insets.bottom + 12) },
            ]}>
            {/* Section 1: Today's Salah Log (hidden in timeOnly mode from Settings) */}
            {!timeOnly ? (
              <View style={styles.section}>
                <View style={styles.sectionTop}>
                  <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                    TODAY’S SALAH LOG ({fardCount} FARD)
                  </Text>
                  {currentStatus !== 'unmarked' ? (
                    <Pressable onPress={() => setPrayerLog(dateKey, prayer, 'unmarked')}>
                      <Text style={[styles.clearLink, { color: colors.textMuted }]}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.statusRow}>
                  {(
                    [
                      { key: 'prayed', label: 'On Time', icon: 'checkmark-circle', activeColor: colors.success },
                      { key: 'qaza', label: 'Qaza Done', icon: 'refresh-circle', activeColor: colors.gold },
                      { key: 'missed', label: 'Missed', icon: 'close-circle', activeColor: colors.danger },
                    ] as {
                      key: PrayerLogStatus;
                      label: string;
                      icon: React.ComponentProps<typeof Ionicons>['name'];
                      activeColor: string;
                    }[]
                  ).map((st) => {
                    const active = currentStatus === st.key;
                    return (
                      <Pressable
                        key={st.key}
                        onPress={() => setPrayerLog(dateKey, prayer, st.key)}
                        style={[
                          styles.statusBtn,
                          {
                            backgroundColor: active ? st.activeColor : colors.surfaceElevated,
                            borderColor: active ? st.activeColor : colors.border,
                          },
                        ]}>
                        <Ionicons
                          name={st.icon}
                          size={18}
                          color={active ? '#FAF6EE' : st.activeColor}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: active ? '#FAF6EE' : colors.text },
                          ]}>
                          {st.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {currentStatus === 'prayed' || currentStatus === 'qaza' ? (
                  <View style={styles.rakatPickerWrap}>
                    <Text style={[styles.rakatHint, { color: colors.textMuted }]}>
                      Extra Rakats (Sunnah / Wajib / Nafl) • Total:{' '}
                      <Text style={{ color: colors.primary, fontFamily: Fonts.bold }}>
                        {fardCount + currentSunnah} Rakats
                      </Text>
                    </Text>
                    <View style={styles.chipRow}>
                      {extraPresets.map((n) => {
                        const active = currentSunnah === n;
                        return (
                          <Pressable
                            key={n}
                            onPress={() => setPrayerLog(dateKey, prayer, currentStatus, n)}
                            style={[
                              styles.presetChip,
                              {
                                backgroundColor: active ? colors.primary : colors.surfaceElevated,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}>
                            <Text
                              style={{
                                fontFamily: Fonts.semiBold,
                                fontSize: 12,
                                color: active ? '#FAF6EE' : colors.text,
                              }}>
                              {n === 0 ? 'Fard only' : `+${n}`}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Section 2: Custom Adhan Time Adjustment */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                ADHAN TIME FOR {meta.label.toUpperCase()}
              </Text>

              <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
                {(
                  [
                    { key: 'auto', label: 'Auto' },
                    { key: 'offset', label: 'Offset (±m)' },
                    { key: 'fixed', label: 'Fixed Time' },
                  ] as { key: PrayerAdjustmentMode; label: string }[]
                ).map((m) => {
                  const active = draftAdj.mode === m.key;
                  return (
                    <Pressable
                      key={m.key}
                      onPress={() => handleSetMode(m.key)}
                      style={[
                        styles.modeBtn,
                        active && { backgroundColor: colors.primary },
                      ]}>
                      <Text
                        style={{
                          fontFamily: Fonts.semiBold,
                          fontSize: 12,
                          color: active ? '#FAF6EE' : colors.textSecondary,
                        }}>
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {draftAdj.mode === 'auto' ? (
                <Text style={[styles.modeDesc, { color: colors.textMuted }]}>
                  Uses automatic astronomical calculation ({formatPrayerTime(calculatedTime)}).
                </Text>
              ) : null}

              {draftAdj.mode === 'offset' ? (
                <View
                  style={[
                    styles.adjustBox,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                  ]}>
                  <Text style={[styles.adjustPreview, { color: colors.primary }]}>
                    {draftAdj.offsetMinutes > 0 ? `+${draftAdj.offsetMinutes}` : draftAdj.offsetMinutes} min  •  {formatPrayerTime(previewTime)}
                  </Text>
                  <View style={styles.stepperRow}>
                    {[-15, -5, -1, 1, 5, 15].map((delta) => (
                      <Pressable
                        key={delta}
                        onPress={() => adjustOffset(delta)}
                        style={[
                          styles.stepPill,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}>
                        <Text style={[styles.stepPillText, { color: colors.text }]}>
                          {delta > 0 ? `+${delta}` : delta}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              {draftAdj.mode === 'fixed' ? (
                <View
                  style={[
                    styles.adjustBox,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
                  ]}>
                  <View style={styles.fixedPickerRow}>
                    {/* Hour */}
                    <View style={styles.timeCol}>
                      <Pressable
                        onPress={() => adjustFixedHour(1)}
                        style={[styles.arrowBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Ionicons name="chevron-up" size={18} color={colors.text} />
                      </Pressable>
                      <Text style={[styles.bigDigit, { color: colors.primary }]}>
                        {String(hour12).padStart(2, '0')}
                      </Text>
                      <Pressable
                        onPress={() => adjustFixedHour(-1)}
                        style={[styles.arrowBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Ionicons name="chevron-down" size={18} color={colors.text} />
                      </Pressable>
                    </View>

                    <Text style={[styles.colon, { color: colors.gold }]}>:</Text>

                    {/* Minute */}
                    <View style={styles.timeCol}>
                      <Pressable
                        onPress={() => adjustFixedMinute(1)}
                        style={[styles.arrowBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Ionicons name="chevron-up" size={18} color={colors.text} />
                      </Pressable>
                      <Text style={[styles.bigDigit, { color: colors.primary }]}>
                        {String(draftAdj.fixedMinute).padStart(2, '0')}
                      </Text>
                      <Pressable
                        onPress={() => adjustFixedMinute(-1)}
                        style={[styles.arrowBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Ionicons name="chevron-down" size={18} color={colors.text} />
                      </Pressable>
                    </View>

                    {/* AM/PM */}
                    <View style={styles.ampmCol}>
                      <Pressable
                        onPress={() => toggleAmPm(false)}
                        style={[
                          styles.ampmBtn,
                          {
                            backgroundColor: !isPM ? colors.primary : colors.surface,
                            borderColor: !isPM ? colors.primary : colors.border,
                          },
                        ]}>
                        <Text
                          style={{
                            fontFamily: Fonts.bold,
                            fontSize: 12,
                            color: !isPM ? '#FAF6EE' : colors.textSecondary,
                          }}>
                          AM
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => toggleAmPm(true)}
                        style={[
                          styles.ampmBtn,
                          {
                            backgroundColor: isPM ? colors.primary : colors.surface,
                            borderColor: isPM ? colors.primary : colors.border,
                          },
                        ]}>
                        <Text
                          style={{
                            fontFamily: Fonts.bold,
                            fontSize: 12,
                            color: isPM ? '#FAF6EE' : colors.textSecondary,
                          }}>
                          PM
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.stepperRow}>
                    {[-5, 5, 15].map((delta) => (
                      <Pressable
                        key={delta}
                        onPress={() => adjustFixedMinute(delta)}
                        style={[
                          styles.stepPill,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}>
                        <Text style={[styles.stepPillText, { color: colors.text }]}>
                          {delta > 0 ? `+${delta}m` : `${delta}m`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>

            {/* Section 3: Alert Mode */}
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                ALERT MODE
              </Text>
              <View style={[styles.modeSeg, { backgroundColor: colors.surfaceElevated }]}>
                {(['adhan', 'vibrate', 'silent'] as PrayerAlertMode[]).map((mode) => {
                  const active = activeAlert === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setPrayerAlert(prayer, mode)}
                      style={[
                        styles.modeBtn,
                        active && { backgroundColor: colors.primary },
                      ]}>
                      <Text
                        style={{
                          fontFamily: Fonts.semiBold,
                          fontSize: 12,
                          color: active ? '#FAF6EE' : colors.textSecondary,
                          textTransform: 'capitalize',
                        }}>
                        {mode}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={[styles.doneBtn, { backgroundColor: colors.primary }]}>
              <Text style={styles.doneBtnText}>Done</Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
  );

  if (asOverlay) return backdropContent;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {backdropContent}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 12, 9, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  arabicTitle: {
    fontFamily: Fonts.arabic,
    fontSize: 20,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: Spacing.lg,
    gap: 18,
    paddingBottom: 28,
  },
  section: {
    gap: 9,
  },
  sectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  clearLink: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  rakatPickerWrap: {
    gap: 6,
    marginTop: 2,
  },
  rakatHint: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  modeSeg: {
    flexDirection: 'row',
    borderRadius: Radii.md,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  modeDesc: {
    fontFamily: Fonts.regular,
    fontSize: 12,
  },
  adjustBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    alignItems: 'center',
  },
  adjustPreview: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  stepperRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  stepPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  fixedPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  timeCol: {
    alignItems: 'center',
    gap: 6,
  },
  arrowBtn: {
    width: 44,
    height: 32,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigDigit: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
  colon: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    marginBottom: 4,
  },
  ampmCol: {
    gap: 6,
    marginLeft: 6,
  },
  ampmBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  doneBtn: {
    paddingVertical: 14,
    borderRadius: Radii.pill,
    alignItems: 'center',
    marginTop: 4,
  },
  doneBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#FAF6EE',
  },
});
