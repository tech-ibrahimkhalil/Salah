import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { ShareCardModal, type ShareCardPayload } from '@/src/components/ShareCardModal';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import { DUA_CATEGORY_META, DUAS } from '@/src/data/duas';
import { useAppStrings } from '@/src/i18n/translations';
import { normalizeArabicForSearch } from '@/src/services/quranService';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';
import type { DuaCategory } from '@/src/types';

type FilterTab = 'All' | 'Favorites' | 'My Duas' | DuaCategory;

export default function DuasScreen() {
  const { colors } = useAppTheme();
  const { t } = useAppStrings();
  const {
    settings,
    toggleFavoriteDua,
    addCustomDua,
    deleteCustomDua,
    setDuaCardOrder,
  } = useSettings();
  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [arrangeMode, setArrangeMode] = useState(false);
  const [pickedCardId, setPickedCardId] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [hoverCardId, setHoverCardId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedCategory, setSelectedCategory] = useState<FilterTab | null>(null);

  const cardRectsRef = useRef<Record<string, { x: number; y: number; width: number; height: number }>>({});
  const gridIdsRef = useRef<string[]>([]);
  const moveHubCardToIndexRef = useRef<(fromIdx: number, toIdx: number) => void>(() => {});
  const arrangeModeRef = useRef(false);
  const ctrlPressedRef = useRef(false);
  const skipNextPressRef = useRef(false);
  const touchCardIdRef = useRef<string | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    cardId: string | null;
    startX: number;
    startY: number;
    hoverId: string | null;
  }>({ active: false, cardId: null, startX: 0, startY: 0, hoverId: null });

  arrangeModeRef.current = arrangeMode;
  const [repeatCounts, setRepeatCounts] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArabic, setNewArabic] = useState('');
  const [newTranslit, setNewTranslit] = useState('');
  const [newTranslation, setNewTranslation] = useState('');

  const myDuas = settings.customDuas ?? [];

  const handleSaveCustomDua = () => {
    const titleTrim = newTitle.trim();
    const transTrim = newTranslation.trim();
    if (!titleTrim || !transTrim) return;
    addCustomDua({
      title: titleTrim,
      arabic: newArabic.trim(),
      transliteration: newTranslit.trim(),
      translation: transTrim,
    });
    setNewTitle('');
    setNewArabic('');
    setNewTranslit('');
    setNewTranslation('');
    setAddModalOpen(false);
    setSelectedCategory('My Duas');
  };

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const lang = settings.translationLanguage;
  const showEn = lang === 'en' || lang === 'both';
  const showBn = lang === 'bn' || lang === 'both';
  const trimmedQuery = query.trim();
  const isHubView = selectedCategory === null && trimmedQuery.length === 0;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of DUAS) {
      map[d.category] = (map[d.category] ?? 0) + 1;
    }
    return map;
  }, []);

  const filteredDuas = useMemo(() => {
    if (isHubView || selectedCategory === 'My Duas') {
      return [];
    }
    const q = trimmedQuery.toLowerCase();
    const normAr = normalizeArabicForSearch(trimmedQuery);
    const hasArabic = /[\u0600-\u06FF]/.test(trimmedQuery);
    return DUAS.filter((d) => {
      if (selectedCategory === 'Favorites' && !settings.favoriteDuas.includes(d.id)) {
        return false;
      }
      if (
        selectedCategory &&
        selectedCategory !== 'All' &&
        selectedCategory !== 'Favorites' &&
        d.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      if (hasArabic && normalizeArabicForSearch(d.arabic).includes(normAr)) {
        return true;
      }
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.transliteration.toLowerCase().includes(q) ||
        d.translationBn.includes(trimmedQuery) ||
        d.transliterationBn.includes(trimmedQuery) ||
        d.arabic.includes(trimmedQuery) ||
        d.category.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
      );
    });
  }, [isHubView, trimmedQuery, selectedCategory, settings.favoriteDuas]);

  const filteredMyDuas = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return myDuas;
    const normAr = normalizeArabicForSearch(trimmedQuery);
    const hasArabic = /[\u0600-\u06FF]/.test(trimmedQuery);
    return myDuas.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.arabic.includes(trimmedQuery) ||
        (hasArabic && normalizeArabicForSearch(d.arabic).includes(normAr))
    );
  }, [myDuas, trimmedQuery]);

  const handleTapRepeat = (duaId: string, target: number) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setRepeatCounts((prev) => {
      const current = prev[duaId] ?? 0;
      const next = current >= target ? 0 : current + 1;
      return { ...prev, [duaId]: next };
    });
  };

  const handleCopy = async (id: string, title: string, arabic: string, transliteration: string, translation: string, reference: string) => {
    try {
      await Clipboard.setStringAsync(
        `${title}\n\n${arabic}\n\n${transliteration}\n\n${translation}\n(${reference})`
      );
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {}
  };

  // Build unified reorderable Hub card list (4 companion cards + 16 Dua categories = 20 cards)
  const hubCards = useMemo(() => {
    const companionCards = [
      {
        id: 'nav:adhkar',
        title: t.adhkarTitle,
        subtitle: showBn && !showEn ? 'সকাল ও সন্ধ্যা' : 'Morning/Evening',
        icon: 'sunny-outline',
        iconLib: 'ion' as const,
        isGold: true,
        onPress: () => router.push('/adhkar'),
      },
      {
        id: 'nav:kalimas',
        title: t.kalimasTitle,
        subtitle: showBn && !showEn ? 'অডিও ও অর্থ' : 'Audio & Meaning',
        icon: 'shield-checkmark-outline',
        iconLib: 'ion' as const,
        isGold: false,
        onPress: () => router.push('/kalimas'),
      },
      {
        id: 'nav:hadith',
        title: t.hadith40,
        subtitle: showBn && !showEn ? 'ইমাম নববী' : 'Imam Nawawi',
        icon: 'library-outline',
        iconLib: 'ion' as const,
        isGold: false,
        onPress: () => router.push('/hadith'),
      },
      {
        id: 'nav:hajj-umrah',
        title: showBn && !showEn ? 'উমরাহ ও হজ্জ' : 'Umrah & Hajj',
        subtitle: showBn && !showEn ? 'ধাপে ধাপে' : 'Step-by-Step',
        icon: 'cube-outline',
        iconLib: 'mci' as const,
        isGold: true,
        onPress: () => router.push('/hajj-umrah'),
      },
    ];

    const categoryCards = DUA_CATEGORY_META.map((meta) => {
      const count = categoryCounts[meta.category] ?? 0;
      return {
        id: `cat:${meta.category}`,
        title: showBn && !showEn ? meta.titleBn : meta.titleEn,
        subtitle: `${count} ${showBn && !showEn ? 'টি দোয়া' : count === 1 ? 'Dua' : 'Duas'}`,
        icon: meta.icon,
        iconLib: 'ion' as const,
        isGold: meta.accent === 'gold',
        onPress: () => setSelectedCategory(meta.category),
      };
    });

    const allCards = [...companionCards, ...categoryCards];
    const saved = settings.duaCardOrder ?? [];
    if (saved.length === 0) return allCards;

    const byId = new Map(allCards.map((c) => [c.id, c]));
    const ordered: typeof allCards = [];
    for (const id of saved) {
      const card = byId.get(id);
      if (card) {
        ordered.push(card);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      ordered.push(remaining);
    }
    return ordered;
  }, [t, showBn, showEn, categoryCounts, settings.duaCardOrder]);

  const moveHubCardToIndex = (fromIdx: number, toIdx: number) => {
    const ids = gridIdsRef.current.slice();
    if (fromIdx < 0 || fromIdx >= ids.length) return;
    const clamped = Math.max(0, Math.min(ids.length - 1, toIdx));
    if (fromIdx === clamped) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(clamped, 0, moved);
    setDuaCardOrder(ids);
  };

  gridIdsRef.current = hubCards.map((c) => c.id);
  moveHubCardToIndexRef.current = moveHubCardToIndex;

  const findCardAtPoint = (cx: number, cy: number, excludeId: string | null): string | null => {
    const rects = cardRectsRef.current;
    const ids = gridIdsRef.current;
    for (const id of ids) {
      if (id === excludeId) continue;
      const r = rects[id];
      if (!r) continue;
      if (cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height) {
        return id;
      }
    }
    return null;
  };

  const moveHubCard = (index: number, action: 'first' | 'up' | 'down' | 'left' | 'right') => {
    const len = hubCards.length;
    let toIdx = -1;
    if (action === 'first' && index > 0) toIdx = 0;
    else if (action === 'up' && index >= 2) toIdx = index - 2;
    else if (action === 'down' && index + 2 < len) toIdx = index + 2;
    else if (action === 'left' && index > 0) toIdx = index - 1;
    else if (action === 'right' && index < len - 1) toIdx = index + 1;
    if (toIdx === -1) return;
    setPickedCardId(null);
    moveHubCardToIndex(index, toIdx);
  };

  const handleCardPressInArrange = (cardId: string) => {
    if (skipNextPressRef.current) {
      skipNextPressRef.current = false;
      return;
    }
    if (!pickedCardId) {
      setPickedCardId(cardId);
      return;
    }
    if (pickedCardId === cardId) {
      setPickedCardId(null);
      return;
    }
    const ids = gridIdsRef.current;
    const fromIdx = ids.indexOf(pickedCardId);
    const toIdx = ids.indexOf(cardId);
    setPickedCardId(null);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveHubCardToIndex(fromIdx, toIdx);
    }
  };

  const resetDragState = () => {
    dragStateRef.current = { active: false, cardId: null, startX: 0, startY: 0, hoverId: null };
    touchCardIdRef.current = null;
    setDraggingCardId(null);
    setHoverCardId(null);
    setDragOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!arrangeMode) {
      setPickedCardId(null);
      resetDragState();
    }
  }, [arrangeMode]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleMouseMove = (e: MouseEvent) => {
      const st = dragStateRef.current;
      if (!st.cardId) return;
      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      if (!st.active) {
        if (Math.hypot(dx, dy) <= 8) return;
        st.active = true;
        setPickedCardId(null);
        setDraggingCardId(st.cardId);
      }
      e.preventDefault();
      setDragOffset({ x: dx, y: dy });
      const orig = cardRectsRef.current[st.cardId];
      if (orig) {
        const hit = findCardAtPoint(orig.x + orig.width / 2 + dx, orig.y + orig.height / 2 + dy, st.cardId);
        st.hoverId = hit;
        setHoverCardId(hit);
      }
    };
    const handleMouseUp = () => {
      const st = dragStateRef.current;
      if (!st.cardId) return;
      if (st.active) {
        skipNextPressRef.current = true;
        setTimeout(() => {
          skipNextPressRef.current = false;
        }, 120);
        if (st.hoverId && st.hoverId !== st.cardId) {
          const ids = gridIdsRef.current;
          const fromIdx = ids.indexOf(st.cardId);
          const toIdx = ids.indexOf(st.hoverId);
          if (fromIdx !== -1 && toIdx !== -1) {
            moveHubCardToIndexRef.current(fromIdx, toIdx);
          }
        }
      }
      resetDragState();
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const gridPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, g) =>
          Platform.OS !== 'web' &&
          arrangeModeRef.current &&
          !ctrlPressedRef.current &&
          Boolean(touchCardIdRef.current) &&
          Math.hypot(g.dx, g.dy) > 8,
        onPanResponderGrant: () => {
          const cardId = touchCardIdRef.current;
          if (!cardId) return;
          dragStateRef.current = { active: true, cardId, startX: 0, startY: 0, hoverId: null };
          setPickedCardId(null);
          setDraggingCardId(cardId);
        },
        onPanResponderMove: (_evt, g) => {
          const st = dragStateRef.current;
          if (!st.active || !st.cardId) return;
          setDragOffset({ x: g.dx, y: g.dy });
          const orig = cardRectsRef.current[st.cardId];
          if (orig) {
            const hit = findCardAtPoint(orig.x + orig.width / 2 + g.dx, orig.y + orig.height / 2 + g.dy, st.cardId);
            st.hoverId = hit;
            setHoverCardId(hit);
          }
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: () => {
          const st = dragStateRef.current;
          if (st.active && st.cardId) {
            skipNextPressRef.current = true;
            setTimeout(() => {
              skipNextPressRef.current = false;
            }, 120);
            if (st.hoverId && st.hoverId !== st.cardId) {
              const ids = gridIdsRef.current;
              const fromIdx = ids.indexOf(st.cardId);
              const toIdx = ids.indexOf(st.hoverId);
              if (fromIdx !== -1 && toIdx !== -1) {
                moveHubCardToIndexRef.current(fromIdx, toIdx);
              }
            }
          }
          resetDragState();
        },
        onPanResponderTerminate: () => {
          resetDragState();
        },
      }),
    []
  );

  const startWebDrag = (cardId: string, e: unknown) => {
    if (Platform.OS !== 'web' || !arrangeModeRef.current) return;
    const ev = e as {
      button?: number;
      clientX?: number;
      clientY?: number;
      target?: { closest?: (sel: string) => Element | null } | null;
    };
    if (typeof ev.button === 'number' && ev.button !== 0) return;
    if (ctrlPressedRef.current || ev.target?.closest?.('[data-card-ctrl="true"]')) return;
    if (typeof ev.clientX !== 'number' || typeof ev.clientY !== 'number') return;
    dragStateRef.current = {
      active: false,
      cardId,
      startX: ev.clientX,
      startY: ev.clientY,
      hoverId: null,
    };
  };

  const activeCategoryMeta =
    selectedCategory &&
    selectedCategory !== 'All' &&
    selectedCategory !== 'Favorites' &&
    selectedCategory !== 'My Duas'
      ? DUA_CATEGORY_META.find((m) => m.category === selectedCategory)
      : null;

  const activeListTitle = trimmedQuery
    ? `${showBn && !showEn ? 'সার্চ ফলাফল' : 'Search Results'} (${
        selectedCategory === 'My Duas'
          ? filteredMyDuas.length
          : filteredDuas.length + (selectedCategory === null ? filteredMyDuas.length : 0)
      })`
    : selectedCategory === 'All'
    ? `${t.catAll} (${DUAS.length})`
    : selectedCategory === 'Favorites'
    ? `${t.catFavorites} (${settings.favoriteDuas.length})`
    : selectedCategory === 'My Duas'
    ? `${t.catMyDuas} (${myDuas.length})`
    : activeCategoryMeta
    ? `${showBn && !showEn ? activeCategoryMeta.titleBn : activeCategoryMeta.titleEn} (${categoryCounts[activeCategoryMeta.category] ?? 0})`
    : '';

  return (
    <ScreenContainer style={[styles.safe, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredDuas}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!draggingCardId}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <LinearGradient
              colors={colors.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}>
              <IslamicPattern color="#F2D67B" opacity={0.11} size={52} />
              <View style={styles.bannerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerEyebrow}>{t.duasBannerEyebrow}</Text>
                  <Text style={styles.bannerTitle}>{t.duasBannerTitle}</Text>
                  <Text style={styles.bannerSub}>
                    {DUAS.length} {t.duasBannerSub}
                  </Text>
                </View>
                <Text style={styles.bannerArabic}>الدعاء</Text>
              </View>
            </LinearGradient>

            {/* Top Utility Row: Search • Arrange • Favorites • My Duas | Language Toggle */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Pressable
                  onPress={() =>
                    setSearchOpen((prev) => {
                      if (prev) setQuery('');
                      return !prev;
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Toggle Dua search"
                  style={[
                    styles.searchIconChip,
                    {
                      backgroundColor:
                        searchOpen || trimmedQuery.length > 0
                          ? colors.primary
                          : colors.surface,
                      borderColor:
                        searchOpen || trimmedQuery.length > 0
                          ? colors.primary
                          : colors.border,
                    },
                  ]}>
                  <Ionicons
                    name={searchOpen ? 'close' : 'search'}
                    size={14}
                    color={
                      searchOpen || trimmedQuery.length > 0
                        ? '#F2D67B'
                        : colors.textSecondary
                    }
                  />
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (!isHubView) {
                      setSelectedCategory(null);
                      setQuery('');
                      setSearchOpen(false);
                      setArrangeMode(true);
                    } else {
                      setArrangeMode((v) => !v);
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Rearrange Dua cards"
                  style={[
                    styles.searchIconChip,
                    {
                      backgroundColor: arrangeMode ? colors.gold : colors.surface,
                      borderColor: arrangeMode ? colors.gold : colors.border,
                    },
                  ]}>
                  <Ionicons
                    name="swap-vertical"
                    size={14}
                    color={arrangeMode ? '#043528' : colors.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={() => {
                    setArrangeMode(false);
                    setSelectedCategory((prev) =>
                      prev === 'Favorites' ? null : 'Favorites'
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Open Favorite Duas"
                  style={[
                    styles.topFilterPill,
                    {
                      backgroundColor:
                        selectedCategory === 'Favorites'
                          ? colors.primary
                          : colors.surface,
                      borderColor:
                        selectedCategory === 'Favorites'
                          ? colors.primary
                          : colors.border,
                    },
                  ]}>
                  <Ionicons
                    name="heart"
                    size={11}
                    color={
                      selectedCategory === 'Favorites' ? '#F2D67B' : colors.gold
                    }
                  />
                  <Text
                    style={[
                      styles.topFilterPillText,
                      {
                        color:
                          selectedCategory === 'Favorites'
                            ? '#FAF6EE'
                            : colors.textSecondary,
                      },
                    ]}>
                    {t.catFavorites}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setArrangeMode(false);
                    setSelectedCategory((prev) =>
                      prev === 'My Duas' ? null : 'My Duas'
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Open My Duas"
                  style={[
                    styles.topFilterPill,
                    {
                      backgroundColor:
                        selectedCategory === 'My Duas'
                          ? colors.primary
                          : colors.surface,
                      borderColor:
                        selectedCategory === 'My Duas'
                          ? colors.primary
                          : colors.border,
                    },
                  ]}>
                  <Ionicons
                    name="create-outline"
                    size={11}
                    color={
                      selectedCategory === 'My Duas' ? '#F2D67B' : colors.gold
                    }
                  />
                  <Text
                    style={[
                      styles.topFilterPillText,
                      {
                        color:
                          selectedCategory === 'My Duas'
                            ? '#FAF6EE'
                            : colors.textSecondary,
                      },
                    ]}>
                    {t.catMyDuas}
                  </Text>
                </Pressable>
              </View>
              <LanguageTogglePill compact />
            </View>

            {/* Collapsible Search Bar (English, বাংলা & Arabic) */}
            {searchOpen || trimmedQuery.length > 0 ? (
              <View
                style={[
                  styles.searchWrap,
                  { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                ]}>
                <Ionicons name="search" size={18} color={colors.gold} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoFocus={searchOpen}
                  placeholder={t.searchDuaPlaceholder}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                <Pressable
                  onPress={() => {
                    setQuery('');
                    setSearchOpen(false);
                  }}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            ) : null}

            {isHubView ? (
              <View style={{ gap: 8 }}>
                {/* Gold Arrange Mode Bar */}
                {arrangeMode ? (
                  <View
                    style={[
                      styles.arrangeBar,
                      { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                    ]}>
                    <Text style={[styles.arrangeBarText, { color: colors.text, flex: 1 }]} numberOfLines={2}>
                      {pickedCardId
                        ? showBn && !showEn
                          ? 'যেখানে সরাতে চান সেই কার্ডে ট্যাপ করুন'
                          : 'Tap destination card to move here'
                        : showBn && !showEn
                        ? 'কার্ড টেনে বা তীর চিহ্নে যেকোনো দিকে সরান'
                        : 'Drag any card, tap to move, or use arrows'}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Pressable
                        onPress={() => {
                          setPickedCardId(null);
                          setDuaCardOrder([]);
                        }}
                        style={[
                          styles.arrangeSmallBtn,
                          { backgroundColor: colors.surface, borderColor: colors.border },
                        ]}>
                        <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: colors.textSecondary }}>
                          {showBn && !showEn ? 'রিসেট' : 'Reset'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setPickedCardId(null);
                          setArrangeMode(false);
                        }}
                        style={[styles.arrangeSmallBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                        <Text style={{ fontFamily: Fonts.bold, fontSize: 11, color: '#FAF6EE' }}>
                          {showBn && !showEn ? 'শেষ' : 'Done'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                {/* Unified Reorderable 2-Column Hub Grid (20 Cards) */}
                <View
                  style={styles.catGrid}
                  {...(Platform.OS !== 'web' && arrangeMode ? gridPanResponder.panHandlers : {})}>
                  {hubCards.map((card, idx) => {
                    const isPicked = pickedCardId === card.id;
                    const isDragging = draggingCardId === card.id;
                    const isHover = hoverCardId === card.id;
                    const canUp = idx >= 2;
                    const canDown = idx + 2 < hubCards.length;
                    const canLeft = idx > 0;
                    const canRight = idx < hubCards.length - 1;
                    const webDragProps =
                      Platform.OS === 'web' && arrangeMode
                        ? ({
                            onMouseDown: (e: unknown) => startWebDrag(card.id, e),
                          } as Record<string, unknown>)
                        : {};
                    const webCtrlProps =
                      Platform.OS === 'web'
                        ? ({ 'data-card-ctrl': 'true' } as Record<string, unknown>)
                        : {};

                    return (
                      <View
                        key={card.id}
                        onLayout={(e) => {
                          const { x, y, width, height } = e.nativeEvent.layout;
                          cardRectsRef.current[card.id] = { x, y, width, height };
                        }}
                        onTouchStart={() => {
                          if (arrangeMode && !ctrlPressedRef.current) {
                            touchCardIdRef.current = card.id;
                          }
                        }}
                        onTouchEnd={() => {
                          touchCardIdRef.current = null;
                        }}
                        onTouchCancel={() => {
                          touchCardIdRef.current = null;
                        }}
                        {...webDragProps}
                        style={[
                          styles.catCardWrap,
                          {
                            backgroundColor: isHover
                              ? colors.goldSoft
                              : isPicked
                              ? colors.primarySoft
                              : colors.surface,
                            borderColor: isHover || isPicked || isDragging
                              ? colors.gold
                              : arrangeMode
                              ? colors.gold
                              : card.isGold
                              ? colors.goldBorder
                              : colors.border,
                            borderWidth: isHover || isPicked || isDragging ? 1.8 : 1,
                            zIndex: isDragging ? 50 : 1,
                            opacity: isDragging ? 0.94 : 1,
                          },
                          Platform.OS === 'web' && arrangeMode
                            ? ({
                                cursor: isDragging ? 'grabbing' : 'grab',
                                userSelect: 'none',
                              } as object)
                            : null,
                          isDragging
                            ? {
                                transform: [
                                  { translateX: dragOffset.x },
                                  { translateY: dragOffset.y },
                                  { scale: 1.04 },
                                ],
                                shadowColor: '#000',
                                shadowOpacity: 0.2,
                                shadowRadius: 10,
                                shadowOffset: { width: 0, height: 6 },
                                elevation: 8,
                              }
                            : null,
                        ]}>
                        <Pressable
                          onPress={() => {
                            if (arrangeMode) {
                              handleCardPressInArrange(card.id);
                            } else {
                              card.onPress();
                            }
                          }}
                          onLongPress={() => setArrangeMode(true)}
                          delayLongPress={260}
                          accessibilityRole="button"
                          accessibilityLabel={
                            arrangeMode
                              ? isPicked
                                ? `Selected ${card.title}, tap another card to move`
                                : `Pick up or move ${card.title}`
                              : `Open ${card.title}`
                          }
                          style={({ pressed }) => [
                            styles.catCardInner,
                            pressed && !arrangeMode && { opacity: 0.85 },
                          ]}>
                          <View
                            style={[
                              styles.catIconBox,
                              {
                                backgroundColor: card.isGold
                                  ? colors.goldSoft
                                  : colors.primarySoft,
                              },
                            ]}>
                            {card.iconLib === 'mci' ? (
                              <MaterialCommunityIcons
                                name={card.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
                                size={19}
                                color={card.isGold ? colors.gold : colors.primary}
                              />
                            ) : (
                              <Ionicons
                                name={card.icon as React.ComponentProps<typeof Ionicons>['name']}
                                size={18}
                                color={card.isGold ? colors.gold : colors.primary}
                              />
                            )}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.catCardTitle,
                                {
                                  color: colors.text,
                                  fontFamily:
                                    showBn && !showEn ? Fonts.banglaSemiBold : Fonts.bold,
                                },
                              ]}
                              numberOfLines={1}>
                              {card.title}
                            </Text>
                            <Text style={[styles.catCardCount, { color: colors.textMuted }]} numberOfLines={1}>
                              {card.subtitle}
                            </Text>
                          </View>
                        </Pressable>

                        {arrangeMode ? (
                          <View
                            {...webCtrlProps}
                            onTouchStart={() => {
                              ctrlPressedRef.current = true;
                            }}
                            onTouchEnd={() => {
                              setTimeout(() => {
                                ctrlPressedRef.current = false;
                              }, 60);
                            }}
                            onTouchCancel={() => {
                              ctrlPressedRef.current = false;
                            }}
                            style={[styles.cardCtrlRow, { borderTopColor: colors.borderSubtle }]}>
                            <Pressable
                              onPress={() => moveHubCard(idx, 'first')}
                              disabled={idx === 0}
                              accessibilityLabel={`Move ${card.title} to first`}
                              style={[
                                styles.cardCtrlBtn,
                                {
                                  backgroundColor: idx === 0 ? colors.surfaceElevated : colors.goldSoft,
                                  opacity: idx === 0 ? 0.4 : 1,
                                },
                              ]}>
                              <Text style={[styles.cardCtrlText, { color: idx === 0 ? colors.textMuted : colors.gold }]}>
                                1st
                              </Text>
                            </Pressable>
                            <View style={styles.cardArrowGroup}>
                              <Pressable
                                onPress={() => moveHubCard(idx, 'left')}
                                disabled={!canLeft}
                                accessibilityLabel={`Move ${card.title} left`}
                                style={[
                                  styles.cardCtrlIcon,
                                  {
                                    backgroundColor: colors.surfaceElevated,
                                    opacity: canLeft ? 1 : 0.35,
                                  },
                                ]}>
                                <Ionicons name="arrow-back" size={12} color={colors.text} />
                              </Pressable>
                              <Pressable
                                onPress={() => moveHubCard(idx, 'up')}
                                disabled={!canUp}
                                accessibilityLabel={`Move ${card.title} up`}
                                style={[
                                  styles.cardCtrlIcon,
                                  {
                                    backgroundColor: colors.surfaceElevated,
                                    opacity: canUp ? 1 : 0.35,
                                  },
                                ]}>
                                <Ionicons name="arrow-up" size={12} color={colors.text} />
                              </Pressable>
                              <Pressable
                                onPress={() => moveHubCard(idx, 'down')}
                                disabled={!canDown}
                                accessibilityLabel={`Move ${card.title} down`}
                                style={[
                                  styles.cardCtrlIcon,
                                  {
                                    backgroundColor: colors.surfaceElevated,
                                    opacity: canDown ? 1 : 0.35,
                                  },
                                ]}>
                                <Ionicons name="arrow-down" size={12} color={colors.text} />
                              </Pressable>
                              <Pressable
                                onPress={() => moveHubCard(idx, 'right')}
                                disabled={!canRight}
                                accessibilityLabel={`Move ${card.title} right`}
                                style={[
                                  styles.cardCtrlIcon,
                                  {
                                    backgroundColor: colors.surfaceElevated,
                                    opacity: canRight ? 1 : 0.35,
                                  },
                                ]}>
                                <Ionicons name="arrow-forward" size={12} color={colors.text} />
                              </Pressable>
                            </View>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              /* Active Category / Search Drill-Down Bar */
              <View style={styles.activeBar}>
                <Pressable
                  onPress={() => {
                    setSelectedCategory(null);
                    setQuery('');
                    setSearchOpen(false);
                  }}
                  style={[
                    styles.backCatBtn,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}>
                  <Ionicons name="arrow-back" size={14} color={colors.primary} />
                  <Text style={[styles.backCatText, { color: colors.primary }]}>
                    {showBn && !showEn ? 'ক্যাটাগরি' : 'Categories'}
                  </Text>
                </Pressable>
                <Text
                  style={[styles.activeBarTitle, { color: colors.text }]}
                  numberOfLines={1}>
                  {activeListTitle}
                </Text>
                {selectedCategory === 'My Duas' ? (
                  <Pressable
                    onPress={() => setAddModalOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Add personal Dua"
                    style={[styles.addDuaPill, { backgroundColor: colors.primary }]}>
                    <Ionicons name="add" size={14} color={colors.goldBright} />
                    <Text style={styles.addDuaPillText}>{t.addDua}</Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isFav = settings.favoriteDuas.includes(item.id);
          const currentCount = repeatCounts[item.id] ?? 0;
          const completed = currentCount >= item.recommendedCount;

          return (
            <View
              style={[
                styles.duaCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: completed ? colors.primary : colors.border,
                },
              ]}>
              <View style={styles.duaTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.duaCategory, { color: colors.gold }]}>
                    {item.category.toUpperCase()}
                  </Text>
                  <Text style={[styles.duaTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                </View>

                <View style={styles.iconActions}>
                  <Pressable
                    onPress={() =>
                      toggleSpeakText({
                        id: `dua-${item.id}`,
                        text: item.arabic,
                        language: 'ar-SA',
                        rate: 0.82,
                        onStartCallback: () => {
                          stopAdhan();
                          if (isPlaying) togglePlayPause();
                        },
                      })
                    }
                    style={[
                      styles.iconBtn,
                      {
                        backgroundColor:
                          activeSpeechId === `dua-${item.id}`
                            ? colors.primary
                            : colors.primarySoft,
                      },
                    ]}>
                    <Ionicons
                      name={activeSpeechId === `dua-${item.id}` ? 'stop' : 'volume-high'}
                      size={16}
                      color={activeSpeechId === `dua-${item.id}` ? '#FAF6EE' : colors.primary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      handleCopy(
                        item.id,
                        item.title,
                        item.arabic,
                        showBn && !showEn ? item.transliterationBn : item.transliteration,
                        showBn && !showEn ? item.translationBn : item.translation,
                        item.reference
                      )
                    }
                    style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons
                      name={copiedId === item.id ? 'checkmark' : 'copy-outline'}
                      size={16}
                      color={copiedId === item.id ? colors.success : colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setSharePayload({
                        title: item.title,
                        arabic: item.arabic,
                        translationEn: item.translation,
                        translationBn: item.translationBn,
                        reference: item.reference,
                      })
                    }
                    style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                    <Ionicons name="share-social-outline" size={16} color={colors.gold} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleFavoriteDua(item.id)}
                    style={[
                      styles.iconBtn,
                      {
                        backgroundColor: isFav ? colors.goldSoft : colors.surfaceElevated,
                      },
                    ]}>
                    <Ionicons
                      name={isFav ? 'heart' : 'heart-outline'}
                      size={17}
                      color={isFav ? colors.gold : colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>

              <Text style={[styles.duaArabic, { color: colors.primary }]}>
                {item.arabic}
              </Text>

              {showEn ? (
                <>
                  <Text style={[styles.duaTranslit, { color: colors.textSecondary }]}>
                    {item.transliteration}
                  </Text>
                  <Text style={[styles.duaTranslation, { color: colors.text }]}>
                    {item.translation}
                  </Text>
                </>
              ) : null}

              {showBn ? (
                <>
                  <Text
                    style={[
                      styles.duaTranslit,
                      { color: colors.textSecondary, fontFamily: Fonts.banglaSemiBold, fontStyle: 'normal', lineHeight: 22 },
                    ]}>
                    {item.transliterationBn}
                  </Text>
                  <Text
                    style={[
                      styles.duaTranslation,
                      { color: colors.text, fontFamily: Fonts.bangla, lineHeight: 24 },
                    ]}>
                    {item.translationBn}
                  </Text>
                </>
              ) : null}

              <View style={[styles.duaFooter, { borderTopColor: colors.borderSubtle }]}>
                <View style={styles.refWrap}>
                  <Ionicons name="bookmark-outline" size={13} color={colors.textMuted} />
                  <Text style={[styles.refText, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.reference}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleTapRepeat(item.id, item.recommendedCount)}
                  style={({ pressed }) => [
                    styles.counterBtn,
                    {
                      backgroundColor: completed
                        ? colors.primary
                        : colors.primarySoft,
                      borderColor: completed ? colors.primary : colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <Ionicons
                    name={completed ? 'checkmark-circle' : 'add-circle-outline'}
                    size={15}
                    color={completed ? '#FAF6EE' : colors.primary}
                  />
                  <Text
                    style={[
                      styles.counterText,
                      { color: completed ? '#FAF6EE' : colors.primary },
                    ]}>
                    {currentCount} / {item.recommendedCount}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          isHubView ? undefined : selectedCategory === 'My Duas' ? (
            filteredMyDuas.length > 0 ? (
              <View style={{ gap: 12 }}>
                {filteredMyDuas.map((d) => (
                  <View
                    key={d.id}
                    style={[
                      styles.duaCard,
                      { backgroundColor: colors.surface, borderColor: colors.goldBorder },
                    ]}>
                    <View style={styles.duaTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.duaCategory, { color: colors.gold }]}>
                          MY PERSONAL DUA
                        </Text>
                        <Text style={[styles.duaTitle, { color: colors.text }]}>
                          {d.title}
                        </Text>
                      </View>
                      <View style={styles.iconActions}>
                        <Pressable
                          onPress={() =>
                            setSharePayload({
                              title: d.title,
                              arabic: d.arabic,
                              translationEn: d.translation,
                              reference: 'Personal Dua • Salah App',
                            })
                          }
                          style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                          <Ionicons name="share-social-outline" size={16} color={colors.gold} />
                        </Pressable>
                        <Pressable
                          onPress={() => deleteCustomDua(d.id)}
                          style={[styles.iconBtn, { backgroundColor: colors.surfaceElevated }]}>
                          <Ionicons name="trash-outline" size={16} color="#E06C75" />
                        </Pressable>
                      </View>
                    </View>
                    {d.arabic ? (
                      <Text style={[styles.duaArabic, { color: colors.primary }]}>
                        {d.arabic}
                      </Text>
                    ) : null}
                    {d.transliteration ? (
                      <Text style={[styles.duaTranslit, { color: colors.textSecondary }]}>
                        {d.transliteration}
                      </Text>
                    ) : null}
                    <Text style={[styles.duaTranslation, { color: colors.text }]}>
                      {d.translation}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyBox}>
                <Ionicons name="create-outline" size={38} color={colors.gold} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {t.noMyDuasTitle}
                </Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                  {t.noMyDuasSub}
                </Text>
                <Pressable
                  onPress={() => setAddModalOpen(true)}
                  style={[styles.emptyAddBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons name="add" size={16} color={colors.goldBright} />
                  <Text style={styles.addDuaPillText}>{t.addPersonalDua}</Text>
                </Pressable>
              </View>
            )
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="heart-outline" size={38} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No Duas found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                {selectedCategory === 'Favorites'
                  ? 'Tap the heart icon on any Dua to save it here.'
                  : 'Try adjusting your search or category filter.'}
              </Text>
            </View>
          )
        }
      />
      <ShareCardModal
        visible={Boolean(sharePayload)}
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />

      {/* Add Personal Dua Modal */}
      <Modal
        visible={addModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.addModalBackdrop}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View
              style={[
                styles.addModalCard,
                { backgroundColor: colors.surface, borderColor: colors.goldBorder },
              ]}>
            <Text style={[styles.addModalTitle, { color: colors.text }]}>
              {t.addPersonalDua}
            </Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Title (e.g. Dua for Parents) *"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text },
              ]}
            />
            <TextInput
              value={newArabic}
              onChangeText={setNewArabic}
              placeholder="Arabic text (optional)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text, textAlign: 'right' },
              ]}
            />
            <TextInput
              value={newTranslit}
              onChangeText={setNewTranslit}
              placeholder="Transliteration (optional)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text },
              ]}
            />
            <TextInput
              value={newTranslation}
              onChangeText={setNewTranslation}
              placeholder="Meaning / Personal Prayer *"
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.modalField,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.text, minHeight: 84, textAlignVertical: 'top' },
              ]}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                style={[styles.modalBtn, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ fontFamily: Fonts.semiBold, fontSize: 12, color: colors.textSecondary }}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveCustomDua}
                disabled={!newTitle.trim() || !newTranslation.trim()}
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor:
                      newTitle.trim() && newTranslation.trim()
                        ? colors.primary
                        : colors.border,
                  },
                ]}>
                <Text style={{ fontFamily: Fonts.bold, fontSize: 12, color: '#FAF6EE' }}>
                  Save Dua
                </Text>
              </Pressable>
            </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 28,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 14,
  },
  quickGrid: {
    gap: 8,
  },
  quickGridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickGridCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: Radii.xl,
    borderWidth: 1,
  },
  quickGridIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGridTitle: {
    fontFamily: Fonts.bold,
    fontSize: 12.5,
  },
  quickGridSub: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    marginTop: 1,
  },
  searchIconChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  topFilterPillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 10.5,
  },
  arrangeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  arrangeBarText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
  },
  arrangeSmallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  catCardWrap: {
    width: '48.7%',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: 8,
  },
  catCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  cardCtrlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 7,
    borderTopWidth: 1,
    gap: 4,
  },
  cardArrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardCtrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    height: 22,
    borderRadius: Radii.pill,
  },
  cardCtrlText: {
    fontFamily: Fonts.bold,
    fontSize: 10,
  },
  cardCtrlIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickActionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  quickActionText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11.5,
  },
  catSectionLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1,
    marginTop: 2,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catCard: {
    width: '48.7%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: Radii.xl,
    borderWidth: 1,
  },
  catIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCardTitle: {
    fontSize: 12.5,
  },
  catCardCount: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    marginTop: 1,
  },
  activeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  backCatText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  activeBarTitle: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  banner: {
    borderRadius: 22,
    padding: Spacing.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229, 193, 88, 0.35)',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bannerEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#F2D67B',
  },
  bannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 25,
    color: '#FAF6EE',
    marginTop: 2,
  },
  bannerSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.8)',
    marginTop: 3,
  },
  bannerArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 34,
    color: '#F2D67B',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  langHint: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 14,
    padding: 0,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  duaCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    marginBottom: 12,
    gap: 10,
  },
  duaTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  duaCategory: {
    fontFamily: Fonts.bold,
    fontSize: 10,
    letterSpacing: 1,
  },
  duaTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginTop: 2,
  },
  iconActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duaArabic: {
    fontFamily: Fonts.arabicBold,
    fontSize: 24,
    lineHeight: 50,
    textAlign: 'right',
    marginTop: 10,
    paddingTop: 4,
    paddingHorizontal: 4,
  },
  duaTranslit: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  duaTranslation: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  duaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  refWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  refText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
  },
  counterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  counterText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginTop: 6,
  },
  emptySub: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  addDuaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  addDuaPillText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: '#FAF6EE',
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    marginTop: 8,
  },
  addModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  addModalCard: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: 10,
  },
  addModalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    marginBottom: 2,
  },
  modalField: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 13,
  },
  modalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
});
