import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { RamadanPanel } from '@/src/components/RamadanPanel';
import { useSalahLog } from '@/src/context/SalahLogContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { useAppStrings } from '@/src/i18n/translations';
import {
  buildHijriMonthGrid,
  getAyyamAlBeedForGrid,
  getHijriDate,
  getUpcomingIslamicEvents,
} from '@/src/services/hijriService';
import {
  EXTRA_RAKAT_PRESETS,
  FARD_PRAYERS,
  FARD_RAKATS,
  PRAYER_META,
} from '@/src/services/prayerService';
import {
  computePeriodStats,
  formatDateKey,
  parseDateKey,
  type StatsPeriod,
} from '@/src/services/salahStatsService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { FardPrayerName, PrayerLogStatus } from '@/src/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type CalendarSubView = 'log' | 'overview' | 'ramadan';

export function HijriCalendarView() {
  const { colors } = useAppTheme();
  const { settings, setHijriOffsetDays } = useSettings();
  const { t, isBn } = useAppStrings();
  const {
    logs,
    getDayLog,
    setPrayerLog,
    markQazaDone,
    pendingQazaList,
  } = useSalahLog();

  const isFocused = useIsFocused();
  const hijriOffsetDays = settings.hijriOffsetDays ?? 0;

  const [subView, setSubView] = useState<CalendarSubView>('log');
  const [todayDate, setTodayDate] = useState(() => new Date());
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => formatDateKey(new Date()));
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('weekly');
  const [editingExtraPrayer, setEditingExtraPrayer] = useState<FardPrayerName | null>(null);
  const [showAllQaza, setShowAllQaza] = useState(false);

  useEffect(() => {
    if (!isFocused) return;
    const now = new Date();
    if (formatDateKey(now) !== formatDateKey(todayDate)) {
      setTodayDate(now);
    }
  }, [isFocused, todayDate]);

  const grid = useMemo(
    () => buildHijriMonthGrid(anchorDate, hijriOffsetDays),
    [anchorDate, hijriOffsetDays]
  );
  const ayyamAlBeed = useMemo(() => getAyyamAlBeedForGrid(grid.days), [grid.days]);
  const events = useMemo(
    () => getUpcomingIslamicEvents(todayDate, hijriOffsetDays),
    [todayDate, hijriOffsetDays]
  );
  const selectedDayLog = getDayLog(selectedDateKey);
  const selectedDateObj = useMemo(() => parseDateKey(selectedDateKey), [selectedDateKey]);
  const selectedHijri = useMemo(
    () => getHijriDate(selectedDateObj, hijriOffsetDays),
    [selectedDateObj, hijriOffsetDays]
  );

  const stats = useMemo(
    () => computePeriodStats(logs, statsPeriod, todayDate),
    [logs, statsPeriod, todayDate]
  );

  const selectedDaySummary = useMemo(() => {
    let prayed = 0;
    let qaza = 0;
    let missed = 0;
    let totalRakats = 0;
    let missedRakats = 0;
    for (const p of FARD_PRAYERS) {
      const e = selectedDayLog[p];
      if (!e) continue;
      if (e.status === 'prayed') {
        prayed++;
        totalRakats += e.fardRakats + e.sunnahRakats;
      } else if (e.status === 'qaza') {
        qaza++;
        totalRakats += e.fardRakats + e.sunnahRakats;
      } else if (e.status === 'missed') {
        missed++;
        missedRakats += FARD_RAKATS[p];
      }
    }
    return { prayed, qaza, missed, totalRakats, missedRakats };
  }, [selectedDayLog]);

  const paddedCells = useMemo(() => {
    const blanks = Array.from({ length: grid.firstDayWeekday }, (_, i) => ({
      blank: true as const,
      key: `blank-${i}`,
    }));
    const dayItems = grid.days.map((d) => ({
      blank: false as const,
      key: formatDateKey(d.gregorian),
      dateKey: formatDateKey(d.gregorian),
      cell: d,
    }));
    return [...blanks, ...dayItems];
  }, [grid]);

  const monthRangeLabel = useMemo(() => {
    if (grid.days.length === 0) return '';
    const first = grid.days[0].gregorian;
    const last = grid.days[grid.days.length - 1].gregorian;
    const fmt = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const a = fmt(first);
    const b = fmt(last);
    return a === b ? a : `${first.toLocaleDateString('en-US', { month: 'short' })} – ${b}`;
  }, [grid]);

  const renderStatusDotColor = (status?: PrayerLogStatus) => {
    if (status === 'prayed') return colors.success;
    if (status === 'qaza') return colors.gold;
    if (status === 'missed') return colors.danger;
    return colors.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(6,78,59,0.14)';
  };

  // SVG stacked bar chart for Weekly / Monthly / Yearly overview
  const renderOverviewChart = () => {
    const chartWidth = 340;
    const chartHeight = 148;
    const padBottom = 24;
    const padTop = 10;
    const plotH = chartHeight - padBottom - padTop;
    const count = stats.buckets.length;
    const step = chartWidth / Math.max(1, count);
    const barW = statsPeriod === 'monthly' ? Math.max(4, step - 3.5) : statsPeriod === 'yearly' ? Math.max(12, step - 8) : Math.max(18, step - 16);

    return (
      <View style={styles.chartWrap}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {stats.buckets.map((b, i) => {
            const x = i * step + (step - barW) / 2;
            const maxVal = Math.max(1, b.max);
            const prayedH = (b.prayed / maxVal) * plotH;
            const qazaH = (b.qaza / maxVal) * plotH;
            const missedH = (b.missed / maxVal) * plotH;

            const showLabel =
              statsPeriod !== 'monthly' || i === 0 || (i + 1) % 5 === 0 || i === count - 1;

            return (
              <React.Fragment key={b.key}>
                {/* Subtle empty track */}
                <Rect
                  x={x}
                  y={padTop}
                  width={barW}
                  height={plotH}
                  rx={Math.min(5, barW / 2)}
                  fill={colors.surfaceElevated}
                />
                {/* Prayed On Time (Emerald, bottom) */}
                {prayedH > 0 ? (
                  <Rect
                    x={x}
                    y={padTop + plotH - prayedH}
                    width={barW}
                    height={prayedH}
                    rx={Math.min(4, barW / 2)}
                    fill={colors.success}
                  />
                ) : null}
                {/* Qaza Done (Gold, stacked above prayed) */}
                {qazaH > 0 ? (
                  <Rect
                    x={x}
                    y={padTop + plotH - prayedH - qazaH}
                    width={barW}
                    height={qazaH}
                    rx={Math.min(3, barW / 2)}
                    fill={colors.gold}
                  />
                ) : null}
                {/* Missed (Coral, top segment) */}
                {missedH > 0 ? (
                  <Rect
                    x={x}
                    y={padTop + plotH - prayedH - qazaH - missedH}
                    width={barW}
                    height={missedH}
                    rx={Math.min(3, barW / 2)}
                    fill={colors.danger}
                  />
                ) : null}
                {/* X-Axis label */}
                {showLabel ? (
                  <SvgText
                    x={x + barW / 2}
                    y={chartHeight - 6}
                    fontSize={statsPeriod === 'monthly' ? '8.5' : '9.5'}
                    fill={colors.textMuted}
                    textAnchor="middle">
                    {b.label}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>On Time</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.gold }]} />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>Qaza Done</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>Missed</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* Clean 3-pill Sub-View Switcher: Calendar | Overview | Ramadan */}
      <View
        style={[
          styles.subSwitch,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Pressable
          onPress={() => setSubView('log')}
          style={[
            styles.subBtn,
            subView === 'log' && { backgroundColor: colors.primary },
          ]}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={subView === 'log' ? '#F2D67B' : colors.textMuted}
          />
          <Text
            style={[
              styles.subBtnText,
              { color: subView === 'log' ? '#FAF6EE' : colors.textSecondary },
            ]}>
            {isBn ? 'ক্যালেন্ডার' : 'Calendar'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSubView('overview')}
          style={[
            styles.subBtn,
            subView === 'overview' && { backgroundColor: colors.primary },
          ]}>
          <Ionicons
            name="bar-chart-outline"
            size={14}
            color={subView === 'overview' ? '#F2D67B' : colors.textMuted}
          />
          <Text
            style={[
              styles.subBtnText,
              { color: subView === 'overview' ? '#FAF6EE' : colors.textSecondary },
            ]}>
            {isBn ? 'ওভারভিউ' : 'Overview'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSubView('ramadan')}
          style={[
            styles.subBtn,
            subView === 'ramadan' && { backgroundColor: colors.primary },
          ]}>
          <Ionicons
            name="moon-outline"
            size={14}
            color={subView === 'ramadan' ? '#F2D67B' : colors.textMuted}
          />
          <Text
            style={[
              styles.subBtnText,
              { color: subView === 'ramadan' ? '#FAF6EE' : colors.textSecondary },
            ]}>
            {isBn ? 'রমজান' : 'Ramadan'}
          </Text>
        </Pressable>
      </View>

      {/* ================= VIEW 1: CALENDAR & LOG ================= */}
      {subView === 'log' ? (
        <View style={styles.stack}>
          {/* Month Calendar with 5-Dot Micro Bar */}
          <View
            style={[
              styles.calendarCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.monthHeader}>
              <Pressable
                onPress={() => setAnchorDate(grid.prevMonthAnchor)}
                style={[styles.navBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>

              <View style={styles.monthTitleWrap}>
                <Text style={[styles.monthTitle, { color: colors.text }]}>
                  {grid.monthName} {grid.year} AH
                </Text>
                <Text style={[styles.monthSubtitle, { color: colors.textMuted }]}>
                  {monthRangeLabel}
                </Text>
              </View>

              <Pressable
                onPress={() => setAnchorDate(grid.nextMonthAnchor)}
                style={[styles.navBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Ionicons name="chevron-forward" size={20} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((day, idx) => (
                <Text
                  key={day}
                  style={[
                    styles.weekdayText,
                    {
                      color: idx === 5 ? colors.primary : colors.textMuted,
                      fontFamily: idx === 5 ? Fonts.bold : Fonts.semiBold,
                    },
                  ]}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {paddedCells.map((item) => {
                if (item.blank) {
                  return <View key={item.key} style={styles.cell} />;
                }
                const { cell, dateKey } = item;
                const isSelected = selectedDateKey === dateKey;
                const dayLog = logs[dateKey];

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setSelectedDateKey(dateKey)}
                    style={[
                      styles.cell,
                      isSelected && {
                        backgroundColor: colors.primary,
                        borderColor: colors.gold,
                        borderWidth: 1.5,
                      },
                      !isSelected &&
                        cell.isToday && {
                          borderColor: colors.primary,
                          borderWidth: 1.5,
                          backgroundColor: colors.primarySoft,
                        },
                      !isSelected &&
                        !cell.isToday &&
                        cell.isWhiteDay && {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.goldBorder,
                          borderWidth: 1,
                        },
                      !isSelected &&
                        !cell.isToday &&
                        !cell.isWhiteDay &&
                        cell.isFriday && {
                          backgroundColor: colors.primarySoft,
                        },
                    ]}>
                    <Text
                      style={[
                        styles.hijriNum,
                        {
                          color: isSelected
                            ? '#FAF6EE'
                            : cell.isFriday
                            ? colors.primary
                            : colors.text,
                        },
                      ]}>
                      {cell.hijri.day}
                    </Text>
                    <Text
                      style={[
                        styles.gregNum,
                        {
                          color: isSelected
                            ? 'rgba(250,246,238,0.82)'
                            : colors.textMuted,
                        },
                      ]}>
                      {cell.gregorian.getDate()}
                    </Text>
                    {/* Minimal 5-Dot Micro Prayer Bar */}
                    <View style={styles.dotsRow}>
                      {FARD_PRAYERS.map((p) => (
                        <View
                          key={p}
                          style={[
                            styles.microDot,
                            {
                              backgroundColor: isSelected && !dayLog?.[p]
                                ? 'rgba(255,255,255,0.28)'
                                : renderStatusDotColor(dayLog?.[p]?.status),
                            },
                          ]}
                        />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.legendRow, { borderTopColor: colors.borderSubtle }]}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>Prayed</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.gold }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>Qaza</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
                <Text style={[styles.legendText, { color: colors.textMuted }]}>Missed</Text>
              </View>
              <Pressable
                onPress={() => {
                  const now = new Date();
                  setAnchorDate(now);
                  setSelectedDateKey(formatDateKey(now));
                }}>
                <Text style={[styles.todayLink, { color: colors.primary }]}>Today</Text>
              </Pressable>
            </View>

            {/* Compact Moon-Sighting Offset Control (±2 days) */}
            <View
              style={[
                styles.moonAdjustRow,
                { borderTopColor: colors.borderSubtle },
              ]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Ionicons name="moon-outline" size={13} color={colors.gold} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                  {t.moonAdjust}:
                </Text>
              </View>
              <View style={styles.moonStepper}>
                <Pressable
                  onPress={() => setHijriOffsetDays(hijriOffsetDays - 1)}
                  disabled={hijriOffsetDays <= -2}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease Hijri date by 1 day"
                  style={[
                    styles.moonStepBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      opacity: hijriOffsetDays <= -2 ? 0.4 : 1,
                    },
                  ]}>
                  <Ionicons name="remove" size={13} color={colors.text} />
                </Pressable>
                <Text style={[styles.moonOffsetVal, { color: colors.gold }]}>
                  {hijriOffsetDays > 0 ? `+${hijriOffsetDays}d` : `${hijriOffsetDays}d`}
                </Text>
                <Pressable
                  onPress={() => setHijriOffsetDays(hijriOffsetDays + 1)}
                  disabled={hijriOffsetDays >= 2}
                  accessibilityRole="button"
                  accessibilityLabel="Increase Hijri date by 1 day"
                  style={[
                    styles.moonStepBtn,
                    {
                      backgroundColor: colors.surfaceElevated,
                      opacity: hijriOffsetDays >= 2 ? 0.4 : 1,
                    },
                  ]}>
                  <Ionicons name="add" size={13} color={colors.text} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Ayyam al-Beed (13, 14, 15 Hijri White Days Fasting Card) */}
          {ayyamAlBeed ? (
            <View
              style={[
                styles.ayyamCard,
                { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
              ]}>
              <View style={[styles.eventIcon, { backgroundColor: colors.surface }]}>
                <Ionicons name="ellipse" size={14} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.eventName, { color: colors.text }]}>
                  {t.ayyamAlBeed}
                </Text>
                <Text style={[styles.eventDesc, { color: colors.textSecondary }]}>
                  {grid.monthName} 13–15 • {ayyamAlBeed.label}
                </Text>
              </View>
              <View style={[styles.daysPill, { backgroundColor: colors.primary }]}>
                <Text style={[styles.daysNum, { color: '#F2D67B' }]}>
                  {ayyamAlBeed.isActiveNow
                    ? isBn
                      ? 'আজ'
                      : 'Now'
                    : ayyamAlBeed.daysUntilStart > 0
                    ? `${ayyamAlBeed.daysUntilStart}d`
                    : isBn
                    ? 'শেষ'
                    : 'Past'}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Selected Day Salah & Rakat Log Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <View style={styles.dayLogHeader}>
              <View>
                <Text style={[styles.dayLogTitle, { color: colors.text }]}>
                  {selectedDateObj.toLocaleDateString('en-US', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
                <Text style={[styles.dayLogSub, { color: colors.gold }]}>
                  {selectedHijri.formatted}
                </Text>
              </View>
              <View style={[styles.summaryChip, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.summaryChipText, { color: colors.primary }]}>
                  {selectedDaySummary.prayed + selectedDaySummary.qaza}/5 •{' '}
                  {selectedDaySummary.totalRakats} R
                </Text>
              </View>
            </View>

            {FARD_PRAYERS.map((prayer, idx) => {
              const entry = selectedDayLog[prayer];
              const status: PrayerLogStatus = entry?.status ?? 'unmarked';
              const fard = FARD_RAKATS[prayer];
              const sunnah = entry?.sunnahRakats ?? 0;
              const isEditingExtra = editingExtraPrayer === prayer;

              return (
                <View
                  key={prayer}
                  style={[
                    styles.logRowWrap,
                    idx < FARD_PRAYERS.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}>
                  <View style={styles.logRow}>
                    <Pressable
                      onPress={() => {
                        if (status === 'prayed' || status === 'qaza') {
                          setEditingExtraPrayer(isEditingExtra ? null : prayer);
                        }
                      }}
                      style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                        <Text style={[styles.logPrayerName, { color: colors.text }]}>
                          {PRAYER_META[prayer].label}
                        </Text>
                        <Text style={[styles.logPrayerMeta, { color: colors.textMuted }]}>
                          {status === 'missed'
                            ? `${fard}F missed`
                            : status === 'prayed' || status === 'qaza'
                            ? `${fard}F${sunnah > 0 ? ` + ${sunnah}S` : ''}`
                            : `${fard} Fard`}
                        </Text>
                      </View>
                    </Pressable>

                    <View style={styles.logBtns}>
                      {(
                        [
                          { key: 'prayed', label: 'Done', color: colors.success },
                          { key: 'qaza', label: 'Qaza', color: colors.gold },
                          { key: 'missed', label: 'Miss', color: colors.danger },
                        ] as { key: PrayerLogStatus; label: string; color: string }[]
                      ).map((b) => {
                        const active = status === b.key;
                        return (
                          <Pressable
                            key={b.key}
                            onPress={() =>
                              setPrayerLog(
                                selectedDateKey,
                                prayer,
                                active ? 'unmarked' : b.key
                              )
                            }
                            style={[
                              styles.logPill,
                              {
                                backgroundColor: active ? b.color : colors.surfaceElevated,
                                borderColor: active ? b.color : colors.borderSubtle,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.logPillText,
                                { color: active ? '#FAF6EE' : colors.textSecondary },
                              ]}>
                              {b.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {isEditingExtra && (status === 'prayed' || status === 'qaza') ? (
                    <View style={styles.extraRow}>
                      <Text style={[styles.extraHint, { color: colors.textMuted }]}>
                        Sunnah / Nafl:
                      </Text>
                      {EXTRA_RAKAT_PRESETS[prayer].map((n) => (
                        <Pressable
                          key={n}
                          onPress={() => {
                            setPrayerLog(selectedDateKey, prayer, status, n);
                            setEditingExtraPrayer(null);
                          }}
                          style={[
                            styles.extraChip,
                            {
                              backgroundColor:
                                sunnah === n ? colors.primary : colors.surfaceElevated,
                              borderColor: sunnah === n ? colors.primary : colors.border,
                            },
                          ]}>
                          <Text
                            style={{
                              fontFamily: Fonts.semiBold,
                              fontSize: 11,
                              color: sunnah === n ? '#FAF6EE' : colors.text,
                            }}>
                            {n === 0 ? '0' : `+${n}`}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          {/* Pending Qaza Tracker Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor:
                  pendingQazaList.length > 0 ? colors.danger : colors.border,
              },
            ]}>
            <View style={styles.dayLogHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Pending Qaza Tracker
              </Text>
              <View
                style={[
                  styles.summaryChip,
                  {
                    backgroundColor:
                      pendingQazaList.length > 0
                        ? 'rgba(180,62,62,0.14)'
                        : colors.primarySoft,
                  },
                ]}>
                <Text
                  style={[
                    styles.summaryChipText,
                    {
                      color:
                        pendingQazaList.length > 0
                          ? colors.danger
                          : colors.success,
                    },
                  ]}>
                  {pendingQazaList.length} pending
                </Text>
              </View>
            </View>

            {pendingQazaList.length === 0 ? (
              <View style={styles.emptyQaza}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text style={[styles.emptyQazaText, { color: colors.textMuted }]}>
                  No missed prayers pending Qaza — Alhamdulillah!
                </Text>
              </View>
            ) : (
              <>
                {(showAllQaza ? pendingQazaList : pendingQazaList.slice(0, 8)).map((q, idx, arr) => (
                <View
                  key={`${q.dateKey}-${q.prayer}`}
                  style={[
                    styles.qazaRow,
                    idx < arr.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderSubtle,
                    },
                  ]}>
                  <View>
                    <Text style={[styles.logPrayerName, { color: colors.text }]}>
                      {PRAYER_META[q.prayer].label} ({q.fardRakats} Fard)
                    </Text>
                    <Text style={[styles.logPrayerMeta, { color: colors.textMuted }]}>
                      {parseDateKey(q.dateKey).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => markQazaDone(q.dateKey, q.prayer)}
                    style={[styles.qazaDoneBtn, { backgroundColor: colors.gold }]}>
                    <Ionicons name="checkmark" size={14} color="#042C22" />
                    <Text style={styles.qazaDoneText}>Mark Qaza Done</Text>
                  </Pressable>
                </View>
                ))}
                {pendingQazaList.length > 8 ? (
                  <Pressable
                    onPress={() => setShowAllQaza((v) => !v)}
                    style={{ paddingVertical: 10, alignItems: 'center' }}>
                    <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: colors.primary }}>
                      {showAllQaza
                        ? 'Show fewer'
                        : `Show all (${pendingQazaList.length})`}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>

          {/* Upcoming Islamic Events */}
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 4 }]}>
            Upcoming Islamic Dates
          </Text>
          {events.map((ev) => (
            <View
              key={ev.name}
              style={[
                styles.eventCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={[styles.eventIcon, { backgroundColor: colors.goldSoft }]}>
                <Ionicons name="moon" size={18} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.eventTopRow}>
                  <Text style={[styles.eventName, { color: colors.text }]}>
                    {isBn ? ev.nameBn : ev.name}
                  </Text>
                  <Text style={[styles.eventArabic, { color: colors.gold }]}>
                    {ev.arabicName}
                  </Text>
                </View>
                <Text style={[styles.eventDesc, { color: colors.textMuted }]}>
                  {ev.gregorianDate.toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}{' '}
                  • {isBn ? ev.descriptionBn : ev.description}
                </Text>
              </View>
              <View style={[styles.daysPill, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.daysNum, { color: colors.primary }]}>
                  {ev.daysUntil === 0 ? 'Today' : `${ev.daysUntil}d`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : subView === 'ramadan' ? (
        <RamadanPanel />
      ) : (
        /* ================= VIEW 2: WEEKLY / MONTHLY / YEARLY OVERVIEW ================= */
        <View style={styles.stack}>
          {/* 3-Period Selector */}
          <View
            style={[
              styles.periodWrap,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            {(['weekly', 'monthly', 'yearly'] as StatsPeriod[]).map((p) => {
              const active = statsPeriod === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setStatsPeriod(p)}
                  style={[
                    styles.periodBtn,
                    active && { backgroundColor: colors.primary },
                  ]}>
                  <Text
                    style={{
                      fontFamily: active ? Fonts.bold : Fonts.semiBold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.textSecondary,
                      textTransform: 'capitalize',
                    }}>
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 4 Spacious KPI Cards (2×2 Grid) */}
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>PRAYED ON TIME</Text>
              <Text style={[styles.kpiVal, { color: colors.success }]}>
                {stats.prayedCount}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {stats.completionRate}% completion
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>QAZA COMPLETED</Text>
              <Text style={[styles.kpiVal, { color: colors.gold }]}>
                {stats.qazaCount}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                Made up prayers
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>MISSED / PENDING</Text>
              <Text style={[styles.kpiVal, { color: colors.danger }]}>
                {stats.missedCount}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {stats.missedFardRakats} Fard Rakats
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>TOTAL RAKATS</Text>
              <Text style={[styles.kpiVal, { color: colors.primary }]}>
                {stats.totalRakats}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textMuted }]}>
                {stats.totalFardRakats}F + {stats.totalSunnahRakats}S
              </Text>
            </View>
          </View>

          {/* Visual Stacked Bar Chart */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.dayLogHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {stats.periodLabel} Progress
              </Text>
              <View style={[styles.summaryChip, { backgroundColor: colors.goldSoft }]}>
                <Ionicons name="flame" size={12} color={colors.gold} />
                <Text style={[styles.summaryChipText, { color: colors.gold }]}>
                  {stats.currentStreak}d streak
                </Text>
              </View>
            </View>

            {renderOverviewChart()}
          </View>

          {/* Per-Prayer Consistency Bars */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 4 }]}>
              Per-Prayer Consistency
            </Text>
            {stats.perPrayer.map((row) => (
              <View key={row.prayer} style={styles.consistRow}>
                <Text style={[styles.consistLabel, { color: colors.text }]}>
                  {PRAYER_META[row.prayer].label}
                </Text>
                <View style={[styles.consistTrack, { backgroundColor: colors.surfaceElevated }]}>
                  <View
                    style={[
                      styles.consistFill,
                      {
                        width: `${Math.min(100, row.percent)}%`,
                        backgroundColor: row.percent >= 80 ? colors.success : colors.gold,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.consistPct, { color: colors.textMuted }]}>
                  {row.percent}%
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  stack: { gap: 12 },
  subSwitch: {
    flexDirection: 'row',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  subBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  subBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  calendarCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleWrap: { alignItems: 'center' },
  monthTitle: { fontFamily: Fonts.bold, fontSize: 17 },
  monthSubtitle: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 2 },
  moonAdjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  moonStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moonStepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moonOffsetVal: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    minWidth: 26,
    textAlign: 'center',
  },
  ayyamCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.xl,
    borderWidth: 1,
  },
  weekdayRow: { flexDirection: 'row', marginBottom: 6 },
  weekdayText: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 0.88,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.md,
    gap: 1,
  },
  hijriNum: { fontFamily: Fonts.bold, fontSize: 13, fontVariant: ['tabular-nums'] },
  gregNum: { fontFamily: Fonts.regular, fontSize: 9, fontVariant: ['tabular-nums'] },
  dotsRow: { flexDirection: 'row', gap: 2, marginTop: 2 },
  microDot: { width: 4, height: 4, borderRadius: 2 },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: Fonts.regular, fontSize: 11 },
  todayLink: { fontFamily: Fonts.semiBold, fontSize: 11, marginLeft: 'auto' },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 8,
  },
  dayLogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dayLogTitle: { fontFamily: Fonts.bold, fontSize: 15 },
  dayLogSub: { fontFamily: Fonts.medium, fontSize: 11, marginTop: 1 },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  summaryChipText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  logRowWrap: { paddingVertical: 8 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logPrayerName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  logPrayerMeta: { fontFamily: Fonts.regular, fontSize: 11 },
  logBtns: { flexDirection: 'row', gap: 5 },
  logPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  logPillText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  extraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  extraHint: { fontFamily: Fonts.medium, fontSize: 11 },
  extraChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  emptyQaza: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  emptyQazaText: { fontFamily: Fonts.regular, fontSize: 12 },
  qazaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  qazaDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  qazaDoneText: { fontFamily: Fonts.bold, fontSize: 11, color: '#042C22' },
  sectionTitle: { fontFamily: Fonts.bold, fontSize: 15 },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  eventIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  eventName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  eventArabic: { fontFamily: Fonts.arabic, fontSize: 15 },
  eventDesc: { fontFamily: Fonts.regular, fontSize: 12, marginTop: 2 },
  daysPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radii.pill },
  daysNum: { fontFamily: Fonts.bold, fontSize: 12, fontVariant: ['tabular-nums'] },
  periodWrap: {
    flexDirection: 'row',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 14,
    gap: 2,
  },
  kpiLabel: { fontFamily: Fonts.bold, fontSize: 9, letterSpacing: 1 },
  kpiVal: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  kpiSub: { fontFamily: Fonts.regular, fontSize: 11 },
  chartWrap: { gap: 8, marginTop: 4 },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  consistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  consistLabel: { fontFamily: Fonts.semiBold, fontSize: 13, width: 64 },
  consistTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  consistFill: {
    height: '100%',
    borderRadius: 4,
  },
  consistPct: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    width: 36,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
