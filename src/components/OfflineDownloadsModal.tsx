import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { RECITERS } from '@/src/data/audioCatalog';
import { INBUILT_SURAH_NUMBERS } from '@/src/data/inbuiltSurahAudio';
import { SURAHS } from '@/src/data/surahs';
import {
  clearMadinahPages,
  clearReciterAudio,
  downloadAllSurahsAudio,
  downloadMadinahPages,
  downloadSurahAudio,
  getOfflineStorageSummary,
  isSurahAudioOffline,
} from '@/src/services/offlineMediaService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { ReciterId } from '@/src/types';

interface OfflineDownloadsModalProps {
  visible: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

export function OfflineDownloadsModal({
  visible,
  onClose,
  onChanged,
}: OfflineDownloadsModalProps) {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const [selectedReciter, setSelectedReciter] = useState<ReciterId>(settings.defaultReciter);
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState({
    madinahPages: 0,
    downloadedSurahs: 0,
    inbuiltSurahs: INBUILT_SURAH_NUMBERS.length,
    totalOfflineSurahs: INBUILT_SURAH_NUMBERS.length,
  });

  // Batch download state
  const [madinahBusy, setMadinahBusy] = useState(false);
  const [madinahProg, setMadinahProg] = useState({ done: 0, total: 604 });
  const madinahCancelRef = useRef({ cancelled: false });

  const [audioBusy, setAudioBusy] = useState(false);
  const [audioProg, setAudioProg] = useState({ done: 0, total: 114, surah: 1 });
  const audioCancelRef = useRef({ cancelled: false });

  const [singleBusy, setSingleBusy] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isWeb = Platform.OS === 'web';

  const refreshSummary = useCallback(() => {
    setSummary(getOfflineStorageSummary(selectedReciter));
  }, [selectedReciter]);

  useEffect(() => {
    if (visible) {
      setSelectedReciter(settings.defaultReciter);
    }
  }, [visible, settings.defaultReciter]);

  useEffect(() => {
    if (visible) {
      refreshSummary();
    }
  }, [visible, selectedReciter, refreshSummary]);

  const handleDownloadAllMadinah = async () => {
    if (isWeb) {
      setFeedback('Offline downloads are available on the Android & iOS mobile app.');
      return;
    }
    if (madinahBusy) {
      madinahCancelRef.current.cancelled = true;
      return;
    }
    madinahCancelRef.current = { cancelled: false };
    const pages = Array.from({ length: 604 }, (_, i) => i + 1);
    setMadinahBusy(true);
    setFeedback(null);
    setMadinahProg({ done: summary.madinahPages, total: 604 });
    try {
      const res = await downloadMadinahPages(
        pages,
        (done, total) => setMadinahProg({ done, total }),
        madinahCancelRef.current
      );
      refreshSummary();
      onChanged?.();
      setFeedback(
        madinahCancelRef.current.cancelled
          ? `Paused — ${getOfflineStorageSummary(selectedReciter).madinahPages}/604 pages saved.`
          : `Madinah Mushaf ready offline (${res.downloaded} saved${res.failed ? `, ${res.failed} failed` : ''}).`
      );
    } finally {
      setMadinahBusy(false);
    }
  };

  const handleClearMadinah = async () => {
    await clearMadinahPages();
    refreshSummary();
    onChanged?.();
    setFeedback('Cleared downloaded Madinah Mushaf pages.');
  };

  const handleDownloadAllAudio = async () => {
    if (isWeb) {
      setFeedback('Offline audio downloads are available on the Android & iOS mobile app.');
      return;
    }
    if (audioBusy) {
      audioCancelRef.current.cancelled = true;
      return;
    }
    audioCancelRef.current = { cancelled: false };
    setAudioBusy(true);
    setFeedback(null);
    setAudioProg({ done: summary.totalOfflineSurahs, total: 114, surah: 1 });
    try {
      const res = await downloadAllSurahsAudio(
        selectedReciter,
        (done, total, currentSurah) => setAudioProg({ done, total, surah: currentSurah }),
        audioCancelRef.current
      );
      refreshSummary();
      onChanged?.();
      setFeedback(
        audioCancelRef.current.cancelled
          ? `Paused — ${getOfflineStorageSummary(selectedReciter).totalOfflineSurahs}/114 Surahs offline.`
          : `Offline audio updated (${res.downloaded} ready${res.failed ? `, ${res.failed} failed` : ''}).`
      );
    } finally {
      setAudioBusy(false);
    }
  };

  const handleClearAudio = async () => {
    await clearReciterAudio(selectedReciter);
    refreshSummary();
    onChanged?.();
    setFeedback('Cleared downloaded Tilawat audio for this Qari (inbuilt 13 Surahs stay safe).');
  };

  const handleDownloadSingle = async (surahNumber: number) => {
    if (isWeb) {
      setFeedback('Offline audio downloads are available on the Android & iOS mobile app.');
      return;
    }
    setSingleBusy(surahNumber);
    try {
      const ok = await downloadSurahAudio(selectedReciter, surahNumber);
      refreshSummary();
      onChanged?.();
      setFeedback(
        ok
          ? `Surah ${surahNumber} saved for offline playback.`
          : `Could not download Surah ${surahNumber}. Check your connection.`
      );
    } finally {
      setSingleBusy(null);
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q)
    );
  }, [search]);

  const madinahPct = Math.min(100, Math.round((summary.madinahPages / 604) * 100));
  const audioPct = Math.min(100, Math.round((summary.totalOfflineSurahs / 114) * 100));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScreenContainer includeBottom style={{ backgroundColor: colors.background }}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>Offline Library</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Saved files persist across app updates
            </Text>
          </View>
          <Pressable
            onPress={() => {
              madinahCancelRef.current.cancelled = true;
              audioCancelRef.current.cancelled = true;
              onClose();
            }}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {feedback ? (
            <View
              style={[
                styles.toast,
                { backgroundColor: colors.primarySoft, borderColor: colors.primary },
              ]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              <Text style={[styles.toastText, { color: colors.text }]}>{feedback}</Text>
            </View>
          ) : null}

          {/* Always Offline Built-In Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.cardHeader}>
              <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Always Offline (Built-In)
              </Text>
            </View>
            <Text style={[styles.builtinLine, { color: colors.textSecondary }]}>
              • Complete 114-Surah Quran (Uthmani + Indo-Pak + EN + বাংলা)
            </Text>
            <Text style={[styles.builtinLine, { color: colors.textSecondary }]}>
              • 604-Page Hafezi 15-Line Mushaf Reader
            </Text>
            <Text style={[styles.builtinLine, { color: colors.textSecondary }]}>
              • All 4 Adhan Voices (Makkah, Madinah, Al-Aqsa, Alafasy)
            </Text>
            <Text style={[styles.builtinLine, { color: colors.textSecondary }]}>
              • 13 Prayer Surahs Tilawat (Al-Fatiha & Surahs 103–114)
            </Text>
          </View>

          {/* Madinah HD 604-Page Mushaf Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.goldBorder },
            ]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Madinah Mushaf HD (604 Pages)
                </Text>
                <Text style={[styles.cardSub, { color: colors.textMuted }]}>
                  {summary.madinahPages} / 604 pages saved ({madinahPct}%) • ~35 MB total
                </Text>
              </View>
              <Ionicons name="book" size={20} color={colors.gold} />
            </View>

            <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${madinahPct}%`, backgroundColor: colors.gold },
                ]}
              />
            </View>

            <View style={styles.btnRow}>
              <Pressable
                onPress={handleDownloadAllMadinah}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                <Ionicons
                  name={madinahBusy ? 'stop' : 'cloud-download-outline'}
                  size={15}
                  color="#F2D67B"
                />
                <Text style={styles.primaryBtnText}>
                  {madinahBusy
                    ? `Stop (${madinahProg.done}/${madinahProg.total})`
                    : summary.madinahPages >= 604
                    ? 'All Pages Ready'
                    : 'Download All 30 Paras'}
                </Text>
              </Pressable>
              {summary.madinahPages > 0 && !madinahBusy ? (
                <Pressable
                  onPress={handleClearMadinah}
                  style={[styles.clearBtn, { borderColor: colors.border }]}>
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Full 114-Surah Audio Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Full 114-Surah Tilawat Audio
                </Text>
                <Text style={[styles.cardSub, { color: colors.textMuted }]}>
                  {summary.totalOfflineSurahs} / 114 Surahs offline ({audioPct}%)
                </Text>
              </View>
              <Ionicons name="headset" size={20} color={colors.primary} />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.reciterRow}>
              {RECITERS.map((r) => {
                const active = selectedReciter === r.id;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => setSelectedReciter(r.id)}
                    style={[
                      styles.reciterChip,
                      {
                        backgroundColor: active ? colors.goldSoft : colors.surfaceElevated,
                        borderColor: active ? colors.gold : colors.border,
                      },
                    ]}>
                    <Text
                      style={{
                        fontFamily: Fonts.semiBold,
                        fontSize: 11,
                        color: active ? colors.text : colors.textSecondary,
                      }}>
                      {r.name.split(' ').slice(-1)[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
              <View
                style={[
                  styles.fill,
                  { width: `${audioPct}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>

            <View style={styles.btnRow}>
              <Pressable
                onPress={handleDownloadAllAudio}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                <Ionicons
                  name={audioBusy ? 'stop' : 'cloud-download-outline'}
                  size={15}
                  color="#F2D67B"
                />
                <Text style={styles.primaryBtnText}>
                  {audioBusy
                    ? `Stop (S${audioProg.surah}: ${audioProg.done}/114)`
                    : summary.totalOfflineSurahs >= 114
                    ? 'All 114 Ready'
                    : 'Download All 114'}
                </Text>
              </Pressable>
              {summary.downloadedSurahs > 0 && !audioBusy ? (
                <Pressable
                  onPress={handleClearAudio}
                  style={[styles.clearBtn, { borderColor: colors.border }]}>
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>

            {/* Quick Individual Surah Search & Download */}
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}>
              <Ionicons name="search" size={15} color={colors.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Find Surah to save individually..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>

            <View style={styles.surahGrid}>
              {filteredSurahs.slice(0, search.trim() ? 30 : 20).map((s) => {
                const st = isSurahAudioOffline(selectedReciter, s.number);
                const busy = singleBusy === s.number;
                return (
                  <View
                    key={s.number}
                    style={[
                      styles.surahLine,
                      { borderBottomColor: colors.borderSubtle },
                    ]}>
                    <Text style={[styles.surahLineNum, { color: colors.textMuted }]}>
                      {s.number}.
                    </Text>
                    <Text style={[styles.surahLineName, { color: colors.text }]}>
                      {s.englishName}
                    </Text>
                    {st === 'inbuilt' || st === 'downloaded' ? (
                      <View
                        style={[
                          styles.statusTag,
                          { backgroundColor: colors.primarySoft },
                        ]}>
                        <Ionicons name="checkmark" size={11} color={colors.primary} />
                        <Text style={[styles.statusTagText, { color: colors.primary }]}>
                          {st === 'inbuilt' ? 'Inbuilt' : 'Saved'}
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => handleDownloadSingle(s.number)}
                        disabled={busy || audioBusy}
                        style={[
                          styles.statusTag,
                          { backgroundColor: colors.goldSoft },
                        ]}>
                        {busy ? (
                          <ActivityIndicator size="small" color={colors.gold} />
                        ) : (
                          <>
                            <Ionicons
                              name="download-outline"
                              size={12}
                              color={colors.gold}
                            />
                            <Text style={[styles.statusTagText, { color: colors.text }]}>
                              Save
                            </Text>
                          </>
                        )}
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 19,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: Spacing.lg,
    gap: 12,
    paddingBottom: 36,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  toastText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  cardSub: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    marginTop: 2,
  },
  builtinLine: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  track: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.lg,
  },
  primaryBtnText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  clearBtn: {
    width: 42,
    height: 40,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reciterRow: {
    gap: 6,
  },
  reciterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    padding: 0,
  },
  surahGrid: {
    marginTop: 2,
  },
  surahLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  surahLineNum: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    width: 28,
  },
  surahLineName: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  statusTagText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
  },
});
