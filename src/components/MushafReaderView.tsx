import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAppTheme } from '@/src/context/ThemeContext';
import { JUZ_LIST } from '@/src/data/juzIndex';
import { SURAHS } from '@/src/data/surahs';
import {
  downloadMadinahPages,
  getMadinahPageUri,
  isMadinahPageDownloaded,
} from '@/src/services/offlineMediaService';
import {
  getJuzForPage,
  getMushafPageAyahs,
  getPageForSurah,
} from '@/src/services/quranService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

export type MushafEdition = 'hafezi' | 'madinah';

interface MushafReaderViewProps {
  edition: MushafEdition;
  onOpenDownloads: () => void;
}

type JumpTab = 'para' | 'surah' | 'page';

const STORAGE_KEY_HAFEZI = '@noor_salah_mushaf_page_hafezi';
const STORAGE_KEY_MADINAH = '@noor_salah_mushaf_page_madinah';
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => ARABIC_DIGITS[Number(ch)] ?? ch)
    .join('');
}

export function MushafReaderView({ edition, onOpenDownloads }: MushafReaderViewProps) {
  const { colors, isDark } = useAppTheme();
  const storageKey = edition === 'hafezi' ? STORAGE_KEY_HAFEZI : STORAGE_KEY_MADINAH;

  const [page, setPage] = useState(1);
  const [fontSize, setFontSize] = useState(24);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpTab, setJumpTab] = useState<JumpTab>('para');
  const [jumpPageInput, setJumpPageInput] = useState('1');
  const [surahQuery, setSurahQuery] = useState('');

  // Madinah page image state
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [savingPara, setSavingPara] = useState(false);
  const [paraProgress, setParaProgress] = useState({ done: 0, total: 0 });
  const [pageSavedFlag, setPageSavedFlag] = useState(false);
  const cancelRef = useRef({ cancelled: false });

  // Load saved last page for this edition
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((val) => {
        if (!active || !val) return;
        const parsed = Number.parseInt(val, 10);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 604) {
          setPage(parsed);
        } else {
          setPage(1);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [storageKey]);

  // Persist current page
  useEffect(() => {
    AsyncStorage.setItem(storageKey, String(page)).catch(() => {});
    setJumpPageInput(String(page));
    if (edition === 'madinah') {
      setPageSavedFlag(isMadinahPageDownloaded(page));
      setImgError(false);
    }
  }, [page, storageKey, edition]);

  useEffect(() => {
    return () => {
      cancelRef.current.cancelled = true;
    };
  }, []);

  const currentJuz = useMemo(() => getJuzForPage(page), [page]);
  const currentJuzInfo = useMemo(
    () => JUZ_LIST.find((j) => j.juz === currentJuz) ?? JUZ_LIST[0],
    [currentJuz]
  );

  const pageData = useMemo(
    () => (edition === 'hafezi' ? getMushafPageAyahs(page) : null),
    [edition, page]
  );

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q)
    );
  }, [surahQuery]);

  const goToPage = useCallback((next: number) => {
    const clamped = Math.max(1, Math.min(604, Math.round(next)));
    setPage(clamped);
  }, []);

  const handleSaveCurrentPara = async () => {
    if (Platform.OS === 'web') {
      onOpenDownloads();
      return;
    }
    if (savingPara) {
      cancelRef.current.cancelled = true;
      return;
    }
    cancelRef.current = { cancelled: false };
    const pages: number[] = [];
    for (let p = currentJuzInfo.startPage; p <= currentJuzInfo.endPage; p++) {
      pages.push(p);
    }
    setSavingPara(true);
    setParaProgress({ done: 0, total: pages.length });
    try {
      await downloadMadinahPages(
        pages,
        (done, total) => setParaProgress({ done, total }),
        cancelRef.current
      );
      setPageSavedFlag(isMadinahPageDownloaded(page));
    } finally {
      setSavingPara(false);
    }
  };

  const paperBg =
    edition === 'madinah'
      ? '#FAF4E4'
      : isDark
      ? '#0A1E18'
      : '#FCF7EA';
  const inkColor = isDark ? '#F5EFE0' : '#13241D';

  return (
    <View style={styles.root}>
      {/* Compact Top Control Bar */}
      <View
        style={[
          styles.controlBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Pressable
          onPress={() => setJumpOpen(true)}
          style={[styles.jumpPill, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="book-outline" size={14} color={colors.gold} />
          <Text style={[styles.jumpText, { color: colors.text }]} numberOfLines={1}>
            Para {currentJuz} • Page {page}/604
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
        </Pressable>

        {edition === 'hafezi' ? (
          <View style={styles.rightControls}>
            <View style={[styles.offlinePill, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
              <Text style={[styles.offlinePillText, { color: colors.primary }]}>
                Offline
              </Text>
            </View>
            <Pressable
              onPress={() => setFontSize((s) => Math.max(18, s - 2))}
              style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.zoomText, { color: colors.text }]}>A-</Text>
            </Pressable>
            <Pressable
              onPress={() => setFontSize((s) => Math.min(34, s + 2))}
              style={[styles.zoomBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.zoomText, { color: colors.text }]}>A+</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.rightControls}>
            {pageSavedFlag ? (
              <View style={[styles.offlinePill, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
                <Text style={[styles.offlinePillText, { color: colors.primary }]}>
                  Saved
                </Text>
              </View>
            ) : (
              <Pressable
                onPress={handleSaveCurrentPara}
                style={[styles.saveParaBtn, { backgroundColor: colors.primary }]}>
                <Ionicons
                  name={savingPara ? 'stop' : 'cloud-download-outline'}
                  size={13}
                  color="#F2D67B"
                />
                <Text style={styles.saveParaText}>
                  {savingPara
                    ? `${paraProgress.done}/${paraProgress.total}`
                    : `Save P${currentJuz}`}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={onOpenDownloads}
              style={[styles.zoomBtn, { backgroundColor: colors.goldSoft }]}>
              <Ionicons name="folder-outline" size={15} color={colors.gold} />
            </Pressable>
          </View>
        )}
      </View>

      {/* Mushaf Page Surface */}
      {edition === 'hafezi' ? (
        <View
          style={[
            styles.pageOuterFrame,
            { backgroundColor: paperBg, borderColor: colors.goldBorder },
          ]}>
          <View style={[styles.pageInnerFrame, { borderColor: colors.borderSubtle }]}>
            <View style={styles.pageMetaHeader}>
              <Text style={[styles.pageMetaText, { color: colors.gold }]}>
                الجزء {toArabicDigits(currentJuz)} • {currentJuzInfo.nameEn}
              </Text>
              <Text style={[styles.pageMetaText, { color: colors.textMuted }]}>
                Indo-Pak 15L
              </Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.hafeziScroll}>
              {pageData?.groups.map((group) => (
                <View key={`${page}-${group.surahNumber}`} style={styles.surahBlock}>
                  {group.isSurahStart ? (
                    <View
                      style={[
                        styles.surahHeaderBanner,
                        {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.goldBorder,
                        },
                      ]}>
                      <Text style={[styles.surahHeaderAr, { color: colors.gold }]}>
                        {group.surahName}
                      </Text>
                      <Text style={[styles.surahHeaderEn, { color: colors.textSecondary }]}>
                        {group.surahNumber}. {group.surahEnglishName} • {group.revelationType}
                      </Text>
                    </View>
                  ) : null}

                  {group.isSurahStart && group.surahNumber !== 1 && group.surahNumber !== 9 ? (
                    <Text style={[styles.bismillah, { color: colors.primary }]}>
                      بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                    </Text>
                  ) : null}

                  <Text
                    style={[
                      styles.hafeziParagraph,
                      {
                        color: inkColor,
                        fontSize,
                        lineHeight: Math.round(fontSize * 1.98),
                      },
                    ]}>
                    {group.ayahs.map((a) => (
                      <Text key={a.number}>
                        {a.arabicIndoPak || a.arabic}{' '}
                        <Text style={[styles.ayahRosette, { color: colors.gold }]}>
                          {'\uFD3F'}{toArabicDigits(a.numberInSurah)}{'\uFD3E'}{' '}
                        </Text>
                      </Text>
                    ))}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.pageMetaFooter}>
              <Text style={[styles.pageNumText, { color: colors.gold }]}>
                صفحة {toArabicDigits(page)}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.madinahCard,
            { backgroundColor: paperBg, borderColor: colors.goldBorder },
          ]}>
          <View style={styles.madinahMetaRow}>
            <Text style={[styles.madinahMetaText]}>
              Madinah Mushaf • Para {currentJuz}
            </Text>
            <Text style={[styles.madinahMetaText]}>Page {page}</Text>
          </View>

          <View style={styles.madinahImageWrap}>
            {imgLoading && !imgError ? (
              <View style={styles.madinahLoader}>
                <ActivityIndicator size="large" color="#064E3B" />
                <Text style={styles.madinahLoaderText}>Loading page {page}...</Text>
              </View>
            ) : null}

            {imgError ? (
              <View style={styles.madinahErrorBox}>
                <Ionicons name="cloud-offline-outline" size={38} color="#064E3B" />
                <Text style={styles.madinahErrorTitle}>Page {page} not downloaded</Text>
                <Text style={styles.madinahErrorSub}>
                  Connect to internet or save Para {currentJuz} for offline reading. You can
                  also read Hafezi 15L anytime offline!
                </Text>
                <Pressable
                  onPress={handleSaveCurrentPara}
                  style={styles.madinahRetryBtn}>
                  <Text style={styles.madinahRetryText}>
                    Save Para {currentJuz} Offline
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Image
                key={`madinah-${page}-${pageSavedFlag}`}
                source={{ uri: getMadinahPageUri(page) }}
                style={styles.madinahImage}
                resizeMode="contain"
                onLoadStart={() => setImgLoading(true)}
                onLoadEnd={() => setImgLoading(false)}
                onError={() => {
                  setImgLoading(false);
                  setImgError(true);
                }}
              />
            )}
          </View>
        </View>
      )}

      {/* Bottom Page Navigation Bar */}
      <View
        style={[
          styles.navBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <Pressable
          onPress={() => goToPage(page - 1)}
          disabled={page <= 1}
          style={[
            styles.navBtn,
            { backgroundColor: colors.surfaceElevated },
            page <= 1 && { opacity: 0.4 },
          ]}>
          <Ionicons name="chevron-back" size={16} color={colors.text} />
          <Text style={[styles.navBtnText, { color: colors.text }]}>Prev</Text>
        </Pressable>

        <Pressable onPress={() => setJumpOpen(true)} style={styles.navCenter}>
          <Text style={[styles.navPageLabel, { color: colors.text }]}>
            Page {page} <Text style={{ color: colors.textMuted }}>/ 604</Text>
          </Text>
        </Pressable>

        <Pressable
          onPress={() => goToPage(page + 1)}
          disabled={page >= 604}
          style={[
            styles.navBtn,
            { backgroundColor: colors.primary },
            page >= 604 && { opacity: 0.4 },
          ]}>
          <Text style={[styles.navBtnText, { color: '#FAF6EE' }]}>Next</Text>
          <Ionicons name="chevron-forward" size={16} color="#F2D67B" />
        </Pressable>
      </View>

      {/* Para / Surah / Page Jumper Modal */}
      <Modal visible={jumpOpen} animationType="slide" onRequestClose={() => setJumpOpen(false)}>
        <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Go to Para, Surah or Page
            </Text>
            <Pressable
              onPress={() => setJumpOpen(false)}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <View style={[styles.jumpSegWrap, { backgroundColor: colors.surface }]}>
            {(
              [
                { key: 'para', label: 'Para (30)' },
                { key: 'surah', label: 'Surah (114)' },
                { key: 'page', label: 'Page (604)' },
              ] as { key: JumpTab; label: string }[]
            ).map((t) => {
              const active = jumpTab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setJumpTab(t.key)}
                  style={[
                    styles.jumpSegBtn,
                    active && { backgroundColor: colors.primary },
                  ]}>
                  <Text
                    style={{
                      fontFamily: Fonts.semiBold,
                      fontSize: 12,
                      color: active ? '#FAF6EE' : colors.textSecondary,
                    }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {jumpTab === 'para' ? (
            <FlatList
              data={JUZ_LIST}
              keyExtractor={(item) => String(item.juz)}
              contentContainerStyle={styles.modalList}
              renderItem={({ item }) => {
                const isCurrent = item.juz === currentJuz;
                return (
                  <Pressable
                    onPress={() => {
                      goToPage(item.startPage);
                      setJumpOpen(false);
                    }}
                    style={[
                      styles.jumpRow,
                      {
                        backgroundColor: isCurrent ? colors.primarySoft : colors.surface,
                        borderColor: isCurrent ? colors.primary : colors.border,
                      },
                    ]}>
                    <View style={[styles.numBadge, { backgroundColor: colors.goldSoft }]}>
                      <Text style={[styles.numBadgeText, { color: colors.gold }]}>
                        {item.juz}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.jumpRowTitle, { color: colors.text }]}>
                        Para {item.juz} • {item.nameEn}
                      </Text>
                      <Text style={[styles.jumpRowSub, { color: colors.textMuted }]}>
                        Pages {item.startPage}–{item.endPage}
                      </Text>
                    </View>
                    <Text style={[styles.jumpRowAr, { color: colors.primary }]}>
                      {item.nameAr}
                    </Text>
                  </Pressable>
                );
              }}
            />
          ) : jumpTab === 'surah' ? (
            <View style={{ flex: 1 }}>
              <View
                style={[
                  styles.modalSearch,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}>
                <Ionicons name="search" size={16} color={colors.textMuted} />
                <TextInput
                  value={surahQuery}
                  onChangeText={setSurahQuery}
                  placeholder="Search Surah..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.modalSearchInput, { color: colors.text }]}
                />
              </View>
              <FlatList
                data={filteredSurahs}
                keyExtractor={(item) => String(item.number)}
                contentContainerStyle={styles.modalList}
                renderItem={({ item }) => {
                  const targetPage = getPageForSurah(item.number);
                  return (
                    <Pressable
                      onPress={() => {
                        goToPage(targetPage);
                        setJumpOpen(false);
                      }}
                      style={[
                        styles.jumpRow,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}>
                      <View style={[styles.numBadge, { backgroundColor: colors.primarySoft }]}>
                        <Text style={[styles.numBadgeText, { color: colors.primary }]}>
                          {item.number}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.jumpRowTitle, { color: colors.text }]}>
                          {item.englishName}
                        </Text>
                        <Text style={[styles.jumpRowSub, { color: colors.textMuted }]}>
                          Starts at Page {targetPage}
                        </Text>
                      </View>
                      <Text style={[styles.jumpRowAr, { color: colors.primary }]}>
                        {item.name.replace('سُورَةُ ', '')}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>
          ) : (
            <View style={styles.pageInputPane}>
              <Text style={[styles.pageInputLabel, { color: colors.textSecondary }]}>
                Enter a Mushaf page number (1 to 604)
              </Text>
              <TextInput
                value={jumpPageInput}
                onChangeText={setJumpPageInput}
                keyboardType="number-pad"
                maxLength={3}
                style={[
                  styles.pageTextInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.goldBorder,
                    color: colors.text,
                  },
                ]}
              />
              <Pressable
                onPress={() => {
                  const num = Number.parseInt(jumpPageInput, 10);
                  if (Number.isFinite(num)) {
                    goToPage(num);
                    setJumpOpen(false);
                  }
                }}
                style={[styles.goPageBtn, { backgroundColor: colors.primary }]}>
                <Text style={styles.goPageBtnText}>Open Page</Text>
              </Pressable>
            </View>
          )}
        </ScreenContainer>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: 10,
  },
  controlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 8,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  jumpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.md,
    flexShrink: 1,
  },
  jumpText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  offlinePillText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
  },
  zoomBtn: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  saveParaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  saveParaText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    color: '#FAF6EE',
  },
  pageOuterFrame: {
    flex: 1,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    padding: 6,
    minHeight: 420,
  },
  pageInnerFrame: {
    flex: 1,
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pageMetaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pageMetaText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  hafeziScroll: {
    paddingBottom: 12,
    gap: 10,
  },
  surahBlock: {
    gap: 8,
  },
  surahHeaderBanner: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  surahHeaderAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
  },
  surahHeaderEn: {
    fontFamily: Fonts.medium,
    fontSize: 11,
  },
  bismillah: {
    fontFamily: Fonts.arabicBold,
    fontSize: 22,
    textAlign: 'center',
    marginVertical: 2,
  },
  hafeziParagraph: {
    fontFamily: Fonts.arabic,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  ayahRosette: {
    fontFamily: Fonts.arabicBold,
    fontSize: 18,
  },
  pageMetaFooter: {
    alignItems: 'center',
    paddingTop: 6,
  },
  pageNumText: {
    fontFamily: Fonts.arabicBold,
    fontSize: 15,
  },
  madinahCard: {
    flex: 1,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    minHeight: 440,
  },
  madinahMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(6, 78, 59, 0.12)',
  },
  madinahMetaText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: '#064E3B',
  },
  madinahImageWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  madinahImage: {
    width: '100%',
    height: '100%',
    minHeight: 420,
  },
  madinahLoader: {
    position: 'absolute',
    alignItems: 'center',
    gap: 8,
    zIndex: 2,
  },
  madinahLoaderText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: '#064E3B',
  },
  madinahErrorBox: {
    alignItems: 'center',
    padding: 24,
    gap: 8,
  },
  madinahErrorTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: '#064E3B',
  },
  madinahErrorSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: '#315447',
    textAlign: 'center',
    lineHeight: 18,
  },
  madinahRetryBtn: {
    marginTop: 6,
    backgroundColor: '#064E3B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  madinahRetryText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  navBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  navCenter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  navPageLabel: {
    fontFamily: Fonts.bold,
    fontSize: 13,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpSegWrap: {
    flexDirection: 'row',
    margin: Spacing.lg,
    marginBottom: 8,
    padding: 4,
    borderRadius: Radii.md,
    gap: 4,
  },
  jumpSegBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  modalList: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 28,
    gap: 8,
  },
  jumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 12,
  },
  numBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
  },
  jumpRowTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  jumpRowSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 1,
  },
  jumpRowAr: {
    fontFamily: Fonts.arabicBold,
    fontSize: 20,
  },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.lg,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  modalSearchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 13,
    padding: 0,
  },
  pageInputPane: {
    padding: Spacing.xl,
    gap: 14,
    alignItems: 'center',
  },
  pageInputLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
  },
  pageTextInput: {
    width: 140,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 26,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  goPageBtn: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: Radii.pill,
  },
  goPageBtnText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: '#FAF6EE',
  },
});
