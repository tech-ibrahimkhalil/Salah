import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { JUZ_LIST } from '@/src/data/juzIndex';
import {
  DEFAULT_KHATAM_STATE,
  KHATAM_TOTAL_PAGES,
  loadKhatamState,
  saveKhatamState,
  type KhatamState,
} from '@/src/services/khatamService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

const TOTAL_PAGES = KHATAM_TOTAL_PAGES;
const DEFAULT_STATE: KhatamState = DEFAULT_KHATAM_STATE;
const GOAL_OPTIONS = [15, 30, 60, 90];

export default function KhatamScreen() {
  const { colors } = useAppTheme();
  const [state, setState] = useState<KhatamState>(DEFAULT_STATE);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadKhatamState().then((loaded) => {
        if (active) setState(loaded);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const persist = (next: KhatamState) => {
    setState(next);
    saveKhatamState(next).catch(() => {});
  };

  const addPages = (delta: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    const nextPages = Math.max(0, Math.min(TOTAL_PAGES, state.pagesRead + delta));
    const approxCompleted = Math.min(30, Math.floor((nextPages / TOTAL_PAGES) * 30));
    const paras = Array.from({ length: approxCompleted }, (_, i) => i + 1);
    persist({ ...state, pagesRead: nextPages, completedParas: paras });
  };

  const getJuzPageRange = (juz: number): [number, number] => {
    const idx = JUZ_LIST.findIndex((j) => j.juz === juz);
    if (idx < 0) return [1, 1];
    const startPage = JUZ_LIST[idx].startPage;
    const endPage = idx < JUZ_LIST.length - 1 ? JUZ_LIST[idx + 1].startPage - 1 : TOTAL_PAGES;
    return [startPage, endPage];
  };

  const togglePara = (juz: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    const exists = state.completedParas.includes(juz);
    const completedParas = exists
      ? state.completedParas.filter((p) => p !== juz)
      : [...state.completedParas, juz].sort((a, b) => a - b);
    let nextReadPages = state.readPages ?? [];
    if (exists) {
      const [startPage, endPage] = getJuzPageRange(juz);
      nextReadPages = nextReadPages.filter((p) => p < startPage || p > endPage);
    }
    const pagesRead = Math.min(
      TOTAL_PAGES,
      Math.round((completedParas.length / 30) * TOTAL_PAGES)
    );
    persist({ ...state, completedParas, pagesRead, readPages: nextReadPages });
  };

  const dailyPages = Math.ceil(TOTAL_PAGES / state.goalDays);
  const perSalahPages = Math.max(1, Math.ceil(dailyPages / 5));
  const pct = Math.min(100, Math.round((state.pagesRead / TOTAL_PAGES) * 100));

  return (
    <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Khatam Quran Planner
          </Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]}>
            Daily target & 30-Para completion tracker
          </Text>
        </View>
        <Pressable
          onPress={() => persist({ ...DEFAULT_STATE, goalDays: state.goalDays })}
          style={[styles.resetPill, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.resetText, { color: colors.textSecondary }]}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Progress Hero */}
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <IslamicPattern color="#F2D67B" opacity={0.1} size={50} />
          <Text style={styles.heroEyebrow}>
            {state.goalDays}-DAY KHATAM GOAL
          </Text>
          <Text style={styles.heroBig}>
            {state.pagesRead} <Text style={styles.heroOf}>/ 604 pages</Text>
          </Text>
          <Text style={styles.heroTarget}>
            Read {dailyPages} pages/day • ~{perSalahPages} page{perSalahPages > 1 ? 's' : ''} after each Salah
          </Text>

          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(2, pct)}%` }]} />
          </View>
          <Text style={styles.pctText}>
            {pct}% Complete • {state.completedParas.length} / 30 Paras • Auto-synced
          </Text>

          <View style={styles.quickRow}>
            <Pressable
              onPress={() => addPages(4)}
              style={styles.quickGoldBtn}>
              <Ionicons name="add" size={14} color="#043528" />
              <Text style={styles.quickGoldText}>+4 Pages</Text>
            </Pressable>
            <Pressable
              onPress={() => addPages(20)}
              style={styles.quickOutlineBtn}>
              <Ionicons name="add" size={14} color="#FAF6EE" />
              <Text style={styles.quickOutlineText}>+1 Para</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/quran')}
              style={styles.quickOutlineBtn}>
              <Ionicons name="book-outline" size={14} color="#F2D67B" />
              <Text style={styles.quickOutlineText}>Mushaf</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Goal Presets */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Target Duration
          </Text>
          <View style={[styles.seg, { backgroundColor: colors.surfaceElevated }]}>
            {GOAL_OPTIONS.map((g) => {
              const active = state.goalDays === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => persist({ ...state, goalDays: g })}
                  style={[styles.segBtn, active && { backgroundColor: colors.primary }]}>
                  <Text
                    style={{
                      fontFamily: Fonts.bold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.textSecondary,
                    }}>
                    {g} Days
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 30-Para Checklist */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            30-Para Checklist
          </Text>
          <View style={styles.paraList}>
            {JUZ_LIST.map((j) => {
              const done = state.completedParas.includes(j.juz);
              return (
                <Pressable
                  key={j.juz}
                  onPress={() => togglePara(j.juz)}
                  style={[
                    styles.paraRow,
                    {
                      backgroundColor: done
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                      borderColor: done ? colors.primary : colors.border,
                    },
                  ]}>
                  <Ionicons
                    name={done ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={done ? colors.primary : colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.paraTitle, { color: colors.text }]}>
                      Para {j.juz} • {j.nameEn}
                    </Text>
                    <Text style={[styles.paraSub, { color: colors.textMuted }]}>
                      Pages {j.startPage}–{j.endPage}
                    </Text>
                  </View>
                  <Text style={[styles.paraAr, { color: colors.gold }]}>
                    {j.nameAr}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  headerSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  resetPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  resetText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  scroll: {
    padding: Spacing.lg,
    gap: 14,
    paddingBottom: 32,
  },
  hero: {
    borderRadius: 22,
    padding: Spacing.lg,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.38)',
  },
  heroEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
  },
  heroBig: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    color: '#FAF6EE',
    marginTop: 4,
  },
  heroOf: {
    fontSize: 16,
    color: 'rgba(250, 246, 238, 0.72)',
  },
  heroTarget: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: 'rgba(250, 246, 238, 0.85)',
    marginTop: 4,
  },
  track: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginTop: 14,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#E5C158',
  },
  pctText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#F2D67B',
    marginTop: 6,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    width: '100%',
  },
  quickGoldBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#E5C158',
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  quickGoldText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#043528',
  },
  quickOutlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242, 214, 123, 0.35)',
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  quickOutlineText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  seg: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radii.md,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  paraList: {
    gap: 8,
  },
  paraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 10,
  },
  paraTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  paraSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  paraAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 18,
  },
});
