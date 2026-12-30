import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ArabicTracingPad } from '@/src/components/ArabicTracingPad';
import { IslamicPattern } from '@/src/components/IslamicPattern';
import { LanguageTogglePill } from '@/src/components/LanguageTogglePill';
import { ScreenContainer } from '@/src/components/ScreenContainer';
import { useAudio } from '@/src/context/AudioContext';
import { useSettings } from '@/src/context/SettingsContext';
import { useAppTheme } from '@/src/context/ThemeContext';
import {
  LEARN_QUIZ,
  MINIMAL_PAIRS,
  PRACTICE_SURAHS,
  SHAPE_FAMILIES,
  TAJWEED_RULES,
  VOWEL_LESSONS,
  WAQF_SIGNS,
  WORD_BUILDER_CARDS,
  type LearnLetterItem,
  type LearnTrack,
  type PracticeWord,
  type TajweedTag,
} from '@/src/data/quranLearn';
import { useAppStrings } from '@/src/i18n/translations';
import {
  stopSpeaking,
  subscribeSpeech,
  toggleSpeakText,
} from '@/src/services/speechService';
import { Fonts, Radii, Spacing } from '@/src/theme/colors';

const LEARN_STORAGE_KEY = '@noor_salah_quran_learn_v1';

type ModuleId =
  | 'shapes'
  | 'vowels'
  | 'words'
  | 'pairs'
  | 'tajweed'
  | 'surahs'
  | 'quiz';

interface LearnProgressState {
  track: LearnTrack;
  completedModules: ModuleId[];
  bestQuizScore: number;
  missedQuizIds: string[];
}

const DEFAULT_PROGRESS: LearnProgressState = {
  track: 'beginner',
  completedModules: [],
  bestQuizScore: 0,
  missedQuizIds: [],
};

const MODULES_META: {
  id: ModuleId;
  num: number;
  titleEn: string;
  titleBn: string;
  subEn: string;
  subBn: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  refresherRecommended: boolean;
}[] = [
  {
    id: 'shapes',
    num: 1,
    titleEn: '8 Shape Families & Tracing',
    titleBn: '৮টি আকৃতি পরিবার ও হাত ঘোরানো',
    subEn: '29 letters grouped by shape + 4 forms + Makhraj',
    subBn: '২৯ হরফ সহজ গ্রুপে, ৪ রূপ, মাখরাজ ও লেখা',
    icon: 'grid-outline',
    refresherRecommended: false,
  },
  {
    id: 'vowels',
    num: 2,
    titleEn: 'Harakat, Sukoon & Tashdeed',
    titleBn: 'হরকত, জযম ও তাশদীদ',
    subEn: 'Direct phonics + optional Noorani spelling',
    subBn: 'সরাসরি ধ্বনি + ঐচ্ছিক নূরানী বানান',
    icon: 'sparkles-outline',
    refresherRecommended: false,
  },
  {
    id: 'words',
    num: 3,
    titleEn: 'Color Word-Builder',
    titleBn: 'রঙিন যুক্তাক্ষর ও শব্দ গঠন',
    subEn: '16 real Quranic words broken into syllables',
    subBn: 'কুরআনের ১৬টি আসল শব্দ ভেঙে ভেঙে পড়া',
    icon: 'color-wand-outline',
    refresherRecommended: true,
  },
  {
    id: 'pairs',
    num: 4,
    titleEn: 'Minimal-Pair Ear Trainer',
    titleBn: 'কাছাকাছি হরফের পার্থক্য',
    subEn: 'Fix س/ص/ث, ز/ذ/ض, ح/ه, ع/أ & ق/ك traps',
    subBn: 'বাঙালিদের সাধারণ উচ্চারণ ভুল ঠিক করুন',
    icon: 'ear-outline',
    refresherRecommended: true,
  },
  {
    id: 'tajweed',
    num: 5,
    titleEn: '3-Color Tajweed & Waqf',
    titleBn: '৩ রঙের সহজ তাজবীদ ও ওয়াকফ',
    subEn: 'Green Ghunnah • Blue Qalqalah • Amber Madd',
    subBn: 'সবুজ গুন্নাহ • নীল কলকলাহ • কমলা মদ্দ',
    icon: 'color-palette-outline',
    refresherRecommended: true,
  },
  {
    id: 'surahs',
    num: 6,
    titleEn: 'Word-by-Word Prayer Surahs',
    titleBn: 'নামাজের সূরা (শব্দে শব্দে)',
    subEn: 'Al-Fatiha, Ikhlas, Falaq & An-Nas with audio',
    subBn: 'ফাতিহা, ইখলাস, ফালাক ও নাস অডিওসহ',
    icon: 'book-outline',
    refresherRecommended: true,
  },
  {
    id: 'quiz',
    num: 7,
    titleEn: 'Smart Quiz & Review',
    titleBn: 'কুইজ ও ভুল রিভিশন',
    subEn: '16 questions + spaced review of missed items',
    subBn: '১৬ প্রশ্ন ও ভুল করা উত্তরগুলোর রিভিশন',
    icon: 'trophy-outline',
    refresherRecommended: true,
  },
];

function getTajweedColor(tag?: TajweedTag): string | null {
  if (tag === 'ghunnah') return '#22C55E';
  if (tag === 'qalqalah') return '#38BDF8';
  if (tag === 'madd') return '#F59E0B';
  return null;
}

export default function QuranLearnScreen() {
  const { colors, isDark } = useAppTheme();
  const { isBn, t } = useAppStrings();
  const { settings } = useSettings();

  const [progress, setProgress] = useState<LearnProgressState>(DEFAULT_PROGRESS);
  const [activeModule, setActiveModule] = useState<ModuleId | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  // Module 1 state
  const [selectedFamilyIdx, setSelectedFamilyIdx] = useState(0);
  const [selectedLetter, setSelectedLetter] = useState<LearnLetterItem>(
    SHAPE_FAMILIES[0].letters[0]
  );

  // Module 2 & 3 state
  const [showSpelling, setShowSpelling] = useState(false);

  // Module 6 state
  const [selectedSurahIdx, setSelectedSurahIdx] = useState(0);
  const [activeWord, setActiveWord] = useState<PracticeWord | null>(null);

  // Module 7 quiz state
  const [quizMode, setQuizMode] = useState<'all' | 'missed'>('all');
  const [sessionQuizPool, setSessionQuizPool] = useState(() => LEARN_QUIZ);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [sessionScore, setSessionScore] = useState(0);
  const [sessionMissed, setSessionMissed] = useState<string[]>([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [tracingActive, setTracingActive] = useState(false);

  const { stopAdhan, isPlaying, togglePlayPause } = useAudio();
  const showEn = settings.translationLanguage === 'en' || settings.translationLanguage === 'both';
  const showBn = settings.translationLanguage === 'bn' || settings.translationLanguage === 'both';
  const displayBn = showBn && !showEn ? true : isBn && showBn;

  // Load saved learner progress
  useEffect(() => {
    AsyncStorage.getItem(LEARN_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<LearnProgressState>;
        setProgress({
          track: parsed.track === 'refresher' ? 'refresher' : 'beginner',
          completedModules: Array.isArray(parsed.completedModules)
            ? parsed.completedModules
            : [],
          bestQuizScore: typeof parsed.bestQuizScore === 'number' ? parsed.bestQuizScore : 0,
          missedQuizIds: Array.isArray(parsed.missedQuizIds) ? parsed.missedQuizIds : [],
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const unsub = subscribeSpeech(setActiveSpeechId);
    return () => {
      unsub();
      stopSpeaking().catch(() => {});
    };
  }, []);

  const persistProgress = useCallback((updater: (prev: LearnProgressState) => LearnProgressState) => {
    setProgress((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(LEARN_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const speakArabic = (id: string, text: string) => {
    toggleSpeakText({
      id,
      text,
      language: 'ar-SA',
      rate: 0.78,
      onStartCallback: () => {
        stopAdhan();
        if (isPlaying) togglePlayPause();
      },
    });
  };

  const toggleModuleCompleted = (modId: ModuleId) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    persistProgress((prev) => {
      const exists = prev.completedModules.includes(modId);
      return {
        ...prev,
        completedModules: exists
          ? prev.completedModules.filter((m) => m !== modId)
          : [...prev.completedModules, modId],
      };
    });
  };

  const activeQuizPool = quizFinished ? sessionQuizPool : sessionQuizPool;

  const currentQuestion = activeQuizPool[quizIdx] ?? activeQuizPool[0];

  const startQuiz = (mode: 'all' | 'missed') => {
    const nextPool =
      mode === 'missed' && progress.missedQuizIds.length > 0
        ? LEARN_QUIZ.filter((q) => progress.missedQuizIds.includes(q.id))
        : LEARN_QUIZ;
    setQuizMode(mode);
    setSessionQuizPool(nextPool.length > 0 ? nextPool : LEARN_QUIZ);
    setQuizIdx(0);
    setSelectedOption(null);
    setSessionScore(0);
    setSessionMissed([]);
    setQuizFinished(false);
  };

  const handleAnswerQuiz = (optIndex: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optIndex);
    const isCorrect = optIndex === currentQuestion.correctIndex;
    if (isCorrect) {
      setSessionScore((s) => s + 1);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    } else {
      setSessionMissed((prev) =>
        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
      );
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      }
    }
  };

  const handleNextQuestion = () => {
    if (quizIdx + 1 >= activeQuizPool.length) {
      setQuizFinished(true);
      persistProgress((prev) => ({
        ...prev,
        bestQuizScore:
          quizMode === 'all' ? Math.max(prev.bestQuizScore, sessionScore) : prev.bestQuizScore,
        missedQuizIds: sessionMissed,
        completedModules: prev.completedModules.includes('quiz')
          ? prev.completedModules
          : [...prev.completedModules, 'quiz'],
      }));
    } else {
      setQuizIdx((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const completedCount = progress.completedModules.length;
  const pct = Math.round((completedCount / MODULES_META.length) * 100);
  const currentFamily = SHAPE_FAMILIES[selectedFamilyIdx] ?? SHAPE_FAMILIES[0];
  const currentPracticeSurah = PRACTICE_SURAHS[selectedSurahIdx] ?? PRACTICE_SURAHS[0];

  const renderMarkDoneButton = (modId: ModuleId) => {
    const done = progress.completedModules.includes(modId);
    return (
      <Pressable
        onPress={() => toggleModuleCompleted(modId)}
        style={[
          styles.markDoneBtn,
          {
            backgroundColor: done ? colors.primarySoft : colors.primary,
            borderColor: done ? colors.primary : colors.primary,
          },
        ]}>
        <Ionicons
          name={done ? 'checkmark-circle' : 'checkmark-circle-outline'}
          size={18}
          color={done ? colors.primary : colors.goldBright}
        />
        <Text
          style={[
            styles.markDoneText,
            { color: done ? colors.primary : '#FAF6EE' },
          ]}>
          {done
            ? isBn
              ? 'সম্পন্ন হিসেবে চিহ্নিত ✓'
              : 'Lesson Completed ✓'
            : isBn
            ? 'সম্পন্ন হিসেবে চিহ্নিত করুন'
            : 'Mark Lesson Completed'}
        </Text>
      </Pressable>
    );
  };

  const renderHub = () => (
    <View style={styles.sectionGap}>
      {/* Progress & Dual-Track Hero */}
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}>
        <IslamicPattern color="#F2D67B" opacity={0.1} size={52} />

        <View style={styles.heroTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>
              {isBn ? 'নূরানী + নূর আল-বায়ান হাইব্রিড' : 'HYBRID NOORANI & PHONICS'}
            </Text>
            <Text style={styles.heroTitle}>{t.learnQuranTitle}</Text>
            <Text style={styles.heroSub}>
              {completedCount} / {MODULES_META.length}{' '}
              {isBn ? 'টি ধাপ সম্পন্ন' : 'lessons completed'} •{' '}
              {isBn ? 'সর্বোচ্চ কুইজ:' : 'Best Quiz:'} {progress.bestQuizScore}/{LEARN_QUIZ.length}
            </Text>
          </View>
          <View style={styles.pctBadge}>
            <Text style={styles.pctText}>{pct}%</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(4, pct)}%` }]} />
        </View>

        {/* Dual-Track Selector: New Learner vs Quick Refresher */}
        <View style={styles.trackSwitch}>
          {(
            [
              {
                key: 'beginner',
                label: isBn ? 'একদম নতুন' : 'New Learner',
                icon: 'leaf-outline',
              },
              {
                key: 'refresher',
                label: isBn ? 'আগে পারতাম (রিভিশন)' : 'Quick Refresher',
                icon: 'flash-outline',
              },
            ] as {
              key: LearnTrack;
              label: string;
              icon: React.ComponentProps<typeof Ionicons>['name'];
            }[]
          ).map((tr) => {
            const active = progress.track === tr.key;
            return (
              <Pressable
                key={tr.key}
                onPress={() => persistProgress((p) => ({ ...p, track: tr.key }))}
                style={[
                  styles.trackBtn,
                  active && { backgroundColor: '#E5C158' },
                ]}>
                <Ionicons
                  name={tr.icon}
                  size={14}
                  color={active ? '#043528' : '#F2D67B'}
                />
                <Text
                  style={[
                    styles.trackBtnText,
                    { color: active ? '#043528' : '#FAF6EE' },
                  ]}>
                  {tr.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {progress.track === 'refresher' ? (
          <Pressable
            onPress={() => setActiveModule('words')}
            style={styles.quickJumpBtn}>
            <Text style={styles.quickJumpText}>
              {isBn
                ? 'আলিফ-বা স্কিপ করে সরাসরি রঙিন শব্দ গঠনে যান →'
                : 'Skip Alphabet & Jump to Color Word-Builder →'}
            </Text>
          </Pressable>
        ) : null}
      </LinearGradient>

      {/* 7 Structured Micro-Lessons */}
      {MODULES_META.map((mod) => {
        const done = progress.completedModules.includes(mod.id);
        const rec = progress.track === 'refresher' && mod.refresherRecommended;
        return (
          <Pressable
            key={mod.id}
            onPress={() => setActiveModule(mod.id)}
            style={({ pressed }) => [
              styles.moduleCard,
              {
                backgroundColor: colors.surface,
                borderColor: done ? colors.primary : rec ? colors.goldBorder : colors.border,
              },
              pressed && { opacity: 0.85 },
            ]}>
            <View
              style={[
                styles.moduleIconBox,
                { backgroundColor: done ? colors.primarySoft : colors.goldSoft },
              ]}>
              <Ionicons
                name={done ? 'checkmark-circle' : mod.icon}
                size={22}
                color={done ? colors.primary : colors.gold}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.moduleTitleRow}>
                <Text style={[styles.moduleTitle, { color: colors.text }]} numberOfLines={1}>
                  {mod.num}. {isBn ? mod.titleBn : mod.titleEn}
                </Text>
                {rec ? (
                  <View style={[styles.recBadge, { backgroundColor: colors.goldSoft }]}>
                    <Text style={[styles.recText, { color: colors.gold }]}>
                      {isBn ? 'রিভিশন' : 'Start'}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.moduleSub, { color: colors.textMuted }]}>
                {isBn ? mod.subBn : mod.subEn}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );

  const renderShapesModule = () => (
    <View style={styles.sectionGap}>
      <Text style={[styles.moduleIntro, { color: colors.textSecondary }]}>
        {isBn
          ? '২৯টি হরফ আলাদা মুখস্থ নয় — মাত্র ৮টি সহজ আকৃতি পরিবারে ভাগ করা হয়েছে। যেকোনো হরফে ট্যাপ করে উচ্চারণ শুনুন ও নিচে আঙুল ঘুরিয়ে প্র্যাকটিস করুন।'
          : 'Instead of memorizing 29 random symbols, master just 8 visual shape families. Tap any letter to listen and practice tracing below.'}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        {SHAPE_FAMILIES.map((fam, idx) => {
          const active = idx === selectedFamilyIdx;
          return (
            <Pressable
              key={fam.id}
              onPress={() => {
                setSelectedFamilyIdx(idx);
                setSelectedLetter(fam.letters[0]);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FAF6EE' : colors.textSecondary },
                ]}>
                {isBn ? fam.titleBn : fam.titleEn}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.infoBanner,
          { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
        ]}>
        <Ionicons name="bulb-outline" size={16} color={colors.gold} />
        <Text style={[styles.infoBannerText, { color: colors.text }]}>
          {isBn ? currentFamily.hintBn : currentFamily.hintEn}
        </Text>
      </View>

      {/* Letters in Family */}
      <View style={styles.letterGrid}>
        {currentFamily.letters.map((item) => {
          const selected = selectedLetter.letter === item.letter;
          const speaking = activeSpeechId === `let-${item.letter}`;
          return (
            <Pressable
              key={item.letter}
              onPress={() => {
                setSelectedLetter(item);
                speakArabic(`let-${item.letter}`, item.letter);
              }}
              style={[
                styles.letterTile,
                {
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                  borderColor: selected ? colors.gold : colors.border,
                },
              ]}>
              <Text style={[styles.letterGlyph, { color: speaking ? colors.gold : colors.text }]}>
                {item.letter}
              </Text>
              <Text style={[styles.letterName, { color: colors.text }]}>
                {isBn ? item.nameBn : item.nameEn}
              </Text>
              <Text style={[styles.letterSound, { color: colors.textMuted }]}>
                {isBn ? item.soundBn : item.soundEn}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 4-Form Allograph Strip & Makhraj Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {selectedLetter.nameEn} ({selectedLetter.nameBn}) — 4 Forms
          </Text>
          <View
            style={[
              styles.joinBadge,
              {
                backgroundColor: selectedLetter.forms.joinsLeft
                  ? colors.primarySoft
                  : colors.goldSoft,
              },
            ]}>
            <Text
              style={[
                styles.joinBadgeText,
                {
                  color: selectedLetter.forms.joinsLeft ? colors.primary : colors.gold,
                },
              ]}>
              {selectedLetter.forms.joinsLeft ? 'Joins Both' : 'Solo Left'}
            </Text>
          </View>
        </View>

        <View style={styles.formsRow}>
          {[
            { label: isBn ? 'আলাদা' : 'Isolated', glyph: selectedLetter.forms.isolated },
            { label: isBn ? 'শুরুতে' : 'Start', glyph: selectedLetter.forms.initial },
            { label: isBn ? 'মাঝে' : 'Middle', glyph: selectedLetter.forms.medial },
            { label: isBn ? 'শেষে' : 'End', glyph: selectedLetter.forms.final },
          ].map((f) => (
            <View
              key={f.label}
              style={[styles.formCell, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.formGlyph, { color: colors.primary }]}>{f.glyph}</Text>
              <Text style={[styles.formLabel, { color: colors.textMuted }]}>{f.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.makhrajBox}>
          <Text style={[styles.makhrajLabel, { color: colors.gold }]}>
            MAKHRAJ (WHERE SOUND COMES FROM)
          </Text>
          {showEn ? (
            <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>
              {selectedLetter.makhrajEn}
            </Text>
          ) : null}
          {showBn ? (
            <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>
              {selectedLetter.makhrajBn}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => speakArabic(`ex-${selectedLetter.letter}`, selectedLetter.exampleWord)}
          style={[
            styles.exampleRow,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}>
          <Ionicons name="volume-high-outline" size={16} color={colors.gold} />
          <Text style={[styles.exampleRead, { color: colors.textSecondary }]}>
            {isBn ? selectedLetter.exampleReadBn : selectedLetter.exampleReadEn}
          </Text>
          <Text style={[styles.exampleAr, { color: colors.text }]}>
            {selectedLetter.exampleWord}
          </Text>
        </Pressable>
      </View>

      {/* Interactive Finger-Tracing Pad */}
      <ArabicTracingPad
        letter={selectedLetter.letter}
        letterName={displayBn ? selectedLetter.nameBn : selectedLetter.nameEn}
        onListen={() => speakArabic(`trace-${selectedLetter.letter}`, selectedLetter.letter)}
        onDrawingChange={setTracingActive}
      />

      {renderMarkDoneButton('shapes')}
    </View>
  );

  const renderVowelsModule = () => (
    <View style={styles.sectionGap}>
      <View style={styles.toggleRow}>
        <Text style={[styles.moduleIntro, { color: colors.textSecondary, flex: 1 }]}>
          {isBn
            ? 'দেখামাত্র সরাসরি ধ্বনি পড়ুন — চাইলে নিচের বাটনে নূরানী বানান চালু করুন।'
            : 'Read sounds directly on sight — toggle optional Noorani spelling anytime.'}
        </Text>
        <Pressable
          onPress={() => setShowSpelling((v) => !v)}
          style={[
            styles.spellToggleBtn,
            {
              backgroundColor: showSpelling ? colors.primary : colors.surface,
              borderColor: showSpelling ? colors.primary : colors.goldBorder,
            },
          ]}>
          <Text
            style={[
              styles.spellToggleText,
              { color: showSpelling ? '#FAF6EE' : colors.text },
            ]}>
            {showSpelling ? (isBn ? 'বানান: চালু' : 'Spelling ON') : isBn ? 'বানান দেখুন' : 'Spelling'}
          </Text>
        </Pressable>
      </View>

      {VOWEL_LESSONS.map((v) => (
        <View
          key={v.id}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.symbolBadge, { backgroundColor: colors.goldSoft }]}>
              <Text style={[styles.symbolText, { color: colors.gold }]}>{v.symbol}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {isBn ? v.nameBn : v.nameEn}
              </Text>
              <Text style={[styles.bodySmall, { color: colors.textMuted }]}>
                {isBn ? v.ruleBn : v.ruleEn}
              </Text>
            </View>
          </View>

          <View style={styles.exGrid}>
            {v.examples.map((ex) => {
              const spId = `vow-${v.id}-${ex.arabic}`;
              const playing = activeSpeechId === spId;
              return (
                <Pressable
                  key={ex.arabic}
                  onPress={() => speakArabic(spId, ex.arabic)}
                  style={[
                    styles.exTile,
                    {
                      backgroundColor: playing ? colors.primarySoft : colors.surfaceElevated,
                      borderColor: playing ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text style={[styles.exAr, { color: colors.text }]}>{ex.arabic}</Text>
                  <Text style={[styles.exSound, { color: colors.primary }]}>
                    {isBn ? ex.soundBn : ex.soundEn}
                  </Text>
                  {showSpelling ? (
                    <Text style={[styles.exSpell, { color: colors.textMuted }]}>
                      {isBn ? ex.spellBn : ex.spellEn}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {renderMarkDoneButton('vowels')}
    </View>
  );

  const renderWordsModule = () => (
    <View style={styles.sectionGap}>
      <View style={styles.toggleRow}>
        <Text style={[styles.moduleIntro, { color: colors.textSecondary, flex: 1 }]}>
          {isBn
            ? 'কুরআনের প্রতিটি শব্দ রঙিন টুকরোয় ভেঙে দেওয়া হয়েছে — যেকোনো টুকরো বা পুরো শব্দে ট্যাপ করে শুনুন!'
            : 'Real Quranic words split into color-coded syllables — tap any piece or the full word to listen!'}
        </Text>
        <Pressable
          onPress={() => setShowSpelling((v) => !v)}
          style={[
            styles.spellToggleBtn,
            {
              backgroundColor: showSpelling ? colors.primary : colors.surface,
              borderColor: showSpelling ? colors.primary : colors.goldBorder,
            },
          ]}>
          <Text
            style={[
              styles.spellToggleText,
              { color: showSpelling ? '#FAF6EE' : colors.text },
            ]}>
            {showSpelling ? (isBn ? 'বানান: চালু' : 'Spelling ON') : isBn ? 'বানান দেখুন' : 'Spelling'}
          </Text>
        </Pressable>
      </View>

      {WORD_BUILDER_CARDS.map((w) => {
        const spId = `wb-${w.id}`;
        const playing = activeSpeechId === spId;
        return (
          <View
            key={w.id}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: playing ? colors.gold : colors.border,
              },
            ]}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.surahRefTag, { color: colors.gold }]}>{w.surahRef}</Text>
                <Text style={[styles.wordMeaning, { color: colors.text }]}>
                  {isBn ? `${w.readBn} • ${w.meaningBn}` : `${w.readEn} • ${w.meaningEn}`}
                </Text>
              </View>
              <Pressable
                onPress={() => speakArabic(spId, w.arabic)}
                style={[
                  styles.fullWordBtn,
                  { backgroundColor: playing ? colors.gold : colors.primarySoft },
                ]}>
                <Ionicons
                  name={playing ? 'stop' : 'volume-high-outline'}
                  size={15}
                  color={playing ? '#043528' : colors.primary}
                />
                <Text style={[styles.fullWordAr, { color: playing ? '#043528' : colors.text }]}>
                  {w.arabic}
                </Text>
              </Pressable>
            </View>

            {/* Color-coded RTL Syllable Pieces */}
            <View style={styles.syllableRow}>
              {w.parts.map((part, i) => (
                <Pressable
                  key={`${w.id}-${i}`}
                  onPress={() => speakArabic(`${spId}-p-${i}`, part.arabic)}
                  style={[
                    styles.syllableChip,
                    {
                      borderColor: part.color,
                      backgroundColor: `${part.color}1C`,
                    },
                  ]}>
                  <Text style={[styles.syllableAr, { color: colors.text }]}>
                    {part.arabic}
                  </Text>
                  <Text style={[styles.syllableSound, { color: part.color }]}>
                    {isBn ? part.soundBn : part.soundEn}
                  </Text>
                </Pressable>
              ))}
            </View>

            {showSpelling ? (
              <View style={[styles.spellBox, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.spellBoxText, { color: colors.textSecondary }]}>
                  {isBn ? w.nooraniSpellBn : w.nooraniSpellEn}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}

      {renderMarkDoneButton('words')}
    </View>
  );

  const renderPairsModule = () => (
    <View style={styles.sectionGap}>
      <Text style={[styles.moduleIntro, { color: colors.textSecondary }]}>
        {isBn
          ? 'পাশাপাশি থাকা কাছাকাছি হরফগুলোতে ট্যাপ করে কান ও মুখের পার্থক্য অনুশীলন করুন।'
          : 'Tap side-by-side similar letters to train your ear and fix common non-Arab pronunciation traps.'}
      </Text>

      {MINIMAL_PAIRS.map((grp) => (
        <View
          key={grp.id}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {isBn ? grp.titleBn : grp.titleEn}
          </Text>

          <View style={styles.pairItemsRow}>
            {grp.items.map((it) => {
              const spId = `pair-${grp.id}-${it.letter}`;
              const playing = activeSpeechId === spId;
              return (
                <Pressable
                  key={it.letter}
                  onPress={() => speakArabic(spId, it.example)}
                  style={[
                    styles.pairTile,
                    {
                      backgroundColor: playing ? colors.primarySoft : colors.surfaceElevated,
                      borderColor: playing ? colors.gold : colors.border,
                    },
                  ]}>
                  <Text style={[styles.pairAr, { color: colors.primary }]}>{it.letter}</Text>
                  <Text style={[styles.pairName, { color: colors.text }]}>
                    {isBn ? it.nameBn : it.nameEn}
                  </Text>
                  <Text style={[styles.pairCue, { color: colors.textMuted }]} numberOfLines={2}>
                    {isBn ? it.cueBn : it.cueEn}
                  </Text>
                  <Text style={[styles.pairExample, { color: colors.gold }]}>{it.example}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.trapBox, { backgroundColor: 'rgba(224,108,117,0.1)' }]}>
            <Text style={styles.trapText}>
              {isBn ? `ভুল: ${grp.trapBn}` : `Common trap: ${grp.trapEn}`}
            </Text>
          </View>
          <View style={[styles.fixBox, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.fixText, { color: colors.text }]}>
              {isBn ? `সমাধান: ${grp.fixBn}` : `Fix: ${grp.fixEn}`}
            </Text>
          </View>
        </View>
      ))}

      {renderMarkDoneButton('pairs')}
    </View>
  );

  const renderTajweedModule = () => (
    <View style={styles.sectionGap}>
      <Text style={[styles.moduleIntro, { color: colors.textSecondary }]}>
        {isBn
          ? 'কঠিন পরিভাষা নয় — মাত্র ৩টি রঙ মনে রাখলেই কুরআন পড়া অনেক শুদ্ধ হয়ে যাবে।'
          : 'Skip overwhelming jargon — just remember 3 simple colors to read beautifully and accurately.'}
      </Text>

      {TAJWEED_RULES.map((rule) => (
        <View
          key={rule.id}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: rule.color },
          ]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.colorDotLg, { backgroundColor: rule.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {isBn ? rule.titleBn : rule.titleEn}
              </Text>
              <Text style={[styles.countsTag, { color: rule.color }]}>
                {rule.countsLabel}
              </Text>
            </View>
          </View>

          {showEn ? (
            <Text style={[styles.bodyEn, { color: colors.textSecondary }]}>{rule.ruleEn}</Text>
          ) : null}
          {showBn ? (
            <Text style={[styles.bodyBn, { color: colors.textSecondary }]}>{rule.ruleBn}</Text>
          ) : null}

          <View style={[styles.tipStrip, { backgroundColor: rule.bgTint }]}>
            <Text style={[styles.tipStripText, { color: colors.text }]}>
              {isBn ? rule.tipBn : rule.tipEn}
            </Text>
          </View>

          <View style={styles.exGrid}>
            {rule.examples.map((ex) => {
              const spId = `tj-${rule.id}-${ex.arabic}`;
              return (
                <Pressable
                  key={ex.arabic}
                  onPress={() => speakArabic(spId, ex.arabic)}
                  style={[
                    styles.exTile,
                    { backgroundColor: colors.surfaceElevated, borderColor: rule.color },
                  ]}>
                  <Text style={[styles.exAr, { color: colors.text }]}>{ex.arabic}</Text>
                  <Text style={[styles.exSound, { color: rule.color }]}>
                    {isBn ? ex.readBn : ex.readEn}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {/* Waqf (Stopping Signs) Grid */}
      <Text style={[styles.subSectionHeader, { color: colors.text }]}>
        {isBn ? 'ওয়াকফ (থামার চিহ্নসমূহ)' : 'Essential Waqf (Stopping Signs)'}
      </Text>
      <View style={styles.waqfGrid}>
        {WAQF_SIGNS.map((w) => (
          <View
            key={w.symbol}
            style={[
              styles.waqfCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.waqfSymbol, { color: colors.gold }]}>{w.symbol}</Text>
            <Text style={[styles.waqfName, { color: colors.text }]}>
              {isBn ? w.nameBn : w.nameEn}
            </Text>
            <Text style={[styles.waqfAction, { color: colors.textMuted }]}>
              {isBn ? w.actionBn : w.actionEn}
            </Text>
          </View>
        ))}
      </View>

      {renderMarkDoneButton('tajweed')}
    </View>
  );

  const renderSurahsModule = () => (
    <View style={styles.sectionGap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hChips}>
        {PRACTICE_SURAHS.map((s, idx) => {
          const active = idx === selectedSurahIdx;
          return (
            <Pressable
              key={s.number}
              onPress={() => {
                setSelectedSurahIdx(idx);
                setActiveWord(null);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FAF6EE' : colors.textSecondary },
                ]}>
                {isBn ? s.nameBn : s.nameEn}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Active Selected Word Info Banner */}
      {activeWord ? (
        <View
          style={[
            styles.activeWordBanner,
            {
              backgroundColor: colors.goldSoft,
              borderColor: getTajweedColor(activeWord.tajweed) ?? colors.gold,
            },
          ]}>
          <Text style={[styles.activeWordAr, { color: colors.text }]}>{activeWord.arabic}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.activeWordRead, { color: colors.primary }]}>
              {isBn ? activeWord.readBn : activeWord.readEn}
              {activeWord.tajweed ? ` • ${activeWord.tajweed.toUpperCase()}` : ''}
            </Text>
            <Text style={[styles.activeWordMeaning, { color: colors.text }]}>
              {isBn ? activeWord.meaningBn : activeWord.meaningEn}
            </Text>
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.infoBanner,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Ionicons name="hand-left-outline" size={16} color={colors.gold} />
          <Text style={[styles.infoBannerText, { color: colors.textMuted }]}>
            {isBn
              ? 'যেকোনো আরবি শব্দে ট্যাপ করলে ওই শব্দের উচ্চারণ, অর্থ ও অডিও দেখাবে।'
              : 'Tap any Arabic word below to hear it and see its pronunciation & meaning.'}
          </Text>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legendRow}>
        {[
          { color: '#22C55E', label: isBn ? 'গুন্নাহ' : 'Ghunnah' },
          { color: '#38BDF8', label: isBn ? 'কলকলাহ' : 'Qalqalah' },
          { color: '#F59E0B', label: isBn ? 'মদ্দ' : 'Madd' },
        ].map((l) => (
          <View key={l.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: l.color }]} />
            <Text style={[styles.legendText, { color: colors.textMuted }]}>{l.label}</Text>
          </View>
        ))}
      </View>

      {currentPracticeSurah.ayahs.map((ayah) => (
        <View
          key={ayah.ayahNum}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.surahRefTag, { color: colors.gold }]}>
              {currentPracticeSurah.nameEn} • Ayah {ayah.ayahNum}
            </Text>
            <Pressable
              onPress={() =>
                speakArabic(`ayah-${currentPracticeSurah.number}-${ayah.ayahNum}`, ayah.fullArabic)
              }
              style={[styles.playAyahPill, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="play" size={12} color={colors.primary} />
              <Text style={[styles.playAyahText, { color: colors.primary }]}>
                {isBn ? 'পুরো আয়াত' : 'Play Ayah'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.wordChipsWrap}>
            {ayah.words.map((w, wi) => {
              const tColor = getTajweedColor(w.tajweed);
              const selected = activeWord?.arabic === w.arabic && activeWord?.readEn === w.readEn;
              return (
                <Pressable
                  key={`${ayah.ayahNum}-${wi}`}
                  onPress={() => {
                    setActiveWord(w);
                    speakArabic(`pw-${ayah.ayahNum}-${wi}`, w.arabic);
                  }}
                  style={[
                    styles.wordChip,
                    {
                      backgroundColor: selected
                        ? colors.primarySoft
                        : tColor
                        ? `${tColor}16`
                        : isDark
                        ? '#09241D'
                        : '#FAF6EE',
                      borderColor: selected ? colors.gold : tColor ?? colors.border,
                    },
                  ]}>
                  <Text style={[styles.wordChipAr, { color: colors.text }]}>{w.arabic}</Text>
                  <Text style={[styles.wordChipRead, { color: tColor ?? colors.textMuted }]}>
                    {isBn ? w.readBn : w.readEn}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {renderMarkDoneButton('surahs')}
    </View>
  );

  const renderQuizModule = () => (
    <View style={styles.sectionGap}>
      <View style={styles.filterRow}>
        <Pressable
          onPress={() => startQuiz('all')}
          style={[
            styles.chip,
            {
              backgroundColor: quizMode === 'all' ? colors.primary : colors.surface,
              borderColor: quizMode === 'all' ? colors.primary : colors.border,
            },
          ]}>
          <Text
            style={[
              styles.chipText,
              { color: quizMode === 'all' ? '#FAF6EE' : colors.textSecondary },
            ]}>
            {isBn ? `সব প্রশ্ন (${LEARN_QUIZ.length})` : `All (${LEARN_QUIZ.length})`}
          </Text>
        </Pressable>

        {progress.missedQuizIds.length > 0 ? (
          <Pressable
            onPress={() => startQuiz('missed')}
            style={[
              styles.chip,
              {
                backgroundColor: quizMode === 'missed' ? colors.gold : colors.surface,
                borderColor: colors.goldBorder,
              },
            ]}>
            <Text
              style={[
                styles.chipText,
                { color: quizMode === 'missed' ? '#043528' : colors.gold },
              ]}>
              {isBn
                ? `ভুল রিভিশন (${progress.missedQuizIds.length})`
                : `Review Missed (${progress.missedQuizIds.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {quizFinished ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.goldBorder, alignItems: 'center', gap: 12 },
          ]}>
          <Ionicons name="trophy" size={44} color={colors.gold} />
          <Text style={[styles.quizFinishTitle, { color: colors.text }]}>
            {isBn ? 'মাশাআল্লাহ! কুইজ সম্পন্ন' : 'MashaAllah! Quiz Complete'}
          </Text>
          <Text style={[styles.quizFinishScore, { color: colors.primary }]}>
            {sessionScore} / {activeQuizPool.length}
          </Text>
          <Text style={[styles.bodySmall, { color: colors.textMuted, textAlign: 'center' }]}>
            {sessionMissed.length > 0
              ? isBn
                ? `${sessionMissed.length}টি প্রশ্ন রিভিশনের জন্য সংরক্ষণ করা হয়েছে।`
                : `${sessionMissed.length} question(s) saved for spaced review.`
              : isBn
              ? 'সব উত্তরই সঠিক হয়েছে! দারুণ অগ্রগতি।'
              : 'Perfect score! Every answer was correct.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => startQuiz('all')}
              style={[styles.quizBtn, { backgroundColor: colors.primary }]}>
              <Text style={styles.quizBtnText}>{isBn ? 'আবার খেলুন' : 'Retake All'}</Text>
            </Pressable>
            {sessionMissed.length > 0 ? (
              <Pressable
                onPress={() => startQuiz('missed')}
                style={[styles.quizBtn, { backgroundColor: colors.gold }]}>
                <Text style={[styles.quizBtnText, { color: '#043528' }]}>
                  {isBn ? 'ভুল রিভিশন' : 'Review Missed'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : currentQuestion ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.surahRefTag, { color: colors.gold }]}>
              {currentQuestion.category.toUpperCase()} • {quizIdx + 1}/{activeQuizPool.length}
            </Text>
            <Text style={[styles.scoreTag, { color: colors.primary }]}>
              Score: {sessionScore}
            </Text>
          </View>

          <Text style={[styles.quizPrompt, { color: colors.text }]}>
            {isBn ? currentQuestion.promptBn : currentQuestion.promptEn}
          </Text>

          {currentQuestion.displayArabic ? (
            <Pressable
              onPress={() =>
                currentQuestion.audioText
                  ? speakArabic(`q-${currentQuestion.id}`, currentQuestion.audioText)
                  : undefined
              }
              style={[
                styles.quizDisplayBox,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.goldBorder },
              ]}>
              <Text style={[styles.quizDisplayAr, { color: colors.text }]}>
                {currentQuestion.displayArabic}
              </Text>
              {currentQuestion.audioText ? (
                <View style={styles.listenPillSmall}>
                  <Ionicons name="volume-high" size={14} color={colors.gold} />
                  <Text style={{ fontFamily: Fonts.semiBold, fontSize: 11, color: colors.gold }}>
                    {isBn ? 'শুনুন' : 'Listen'}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}

          <View style={{ gap: 8 }}>
            {currentQuestion.options.map((opt, oi) => {
              const answered = selectedOption !== null;
              const isCorrect = oi === currentQuestion.correctIndex;
              const isPicked = oi === selectedOption;
              let bg = colors.surfaceElevated;
              let border = colors.border;
              if (answered && isCorrect) {
                bg = 'rgba(34,197,94,0.18)';
                border = '#22C55E';
              } else if (answered && isPicked && !isCorrect) {
                bg = 'rgba(224,108,117,0.18)';
                border = '#E06C75';
              }
              return (
                <Pressable
                  key={opt}
                  onPress={() => handleAnswerQuiz(oi)}
                  style={[styles.quizOptBtn, { backgroundColor: bg, borderColor: border }]}>
                  <Text style={[styles.quizOptText, { color: colors.text }]}>{opt}</Text>
                  {answered && isCorrect ? (
                    <Ionicons name="checkmark-circle" size={18} color="#22C55E" />
                  ) : answered && isPicked ? (
                    <Ionicons name="close-circle" size={18} color="#E06C75" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {selectedOption !== null ? (
            <View style={[styles.explainBox, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.explainText, { color: colors.text }]}>
                {isBn ? currentQuestion.explanationBn : currentQuestion.explanationEn}
              </Text>
              <Pressable
                onPress={handleNextQuestion}
                style={[styles.quizBtn, { backgroundColor: colors.primary, marginTop: 8 }]}>
                <Text style={styles.quizBtnText}>
                  {quizIdx + 1 >= activeQuizPool.length
                    ? isBn
                      ? 'ফলাফল দেখুন'
                      : 'Finish Quiz'
                    : isBn
                    ? 'পরবর্তী প্রশ্ন →'
                    : 'Next Question →'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const activeMeta = activeModule
    ? MODULES_META.find((m) => m.id === activeModule)
    : null;

  return (
    <ScreenContainer includeBottom style={[styles.safe, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.navBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}>
        <Pressable
          onPress={() => {
            stopSpeaking().catch(() => {});
            setTracingActive(false);
            if (activeModule) {
              setActiveModule(null);
            } else {
              router.back();
            }
          }}
          style={[styles.navIconBtn, { backgroundColor: colors.surfaceElevated }]}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.navTitle, { color: colors.text }]} numberOfLines={1}>
            {activeMeta
              ? displayBn
                ? activeMeta.titleBn
                : activeMeta.titleEn
              : t.learnQuranTitle}
          </Text>
          <Text style={[styles.navSub, { color: colors.textMuted }]} numberOfLines={1}>
            {activeMeta
              ? displayBn
                ? 'সব লেসনে ফিরতে ← চাপুন'
                : 'Tap ← for all lessons'
              : t.learnQuranSub}
          </Text>
        </View>
        <LanguageTogglePill compact />
      </View>

      <ScrollView
        scrollEnabled={!tracingActive}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {activeModule === null ? renderHub() : null}
        {activeModule === 'shapes' ? renderShapesModule() : null}
        {activeModule === 'vowels' ? renderVowelsModule() : null}
        {activeModule === 'words' ? renderWordsModule() : null}
        {activeModule === 'pairs' ? renderPairsModule() : null}
        {activeModule === 'tajweed' ? renderTajweedModule() : null}
        {activeModule === 'surahs' ? renderSurahsModule() : null}
        {activeModule === 'quiz' ? renderQuizModule() : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: { fontFamily: Fonts.bold, fontSize: 15.5 },
  navSub: { fontFamily: Fonts.regular, fontSize: 11 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 34,
  },
  sectionGap: { gap: 12 },
  heroCard: {
    borderRadius: 22,
    padding: Spacing.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(229,193,88,0.4)',
    gap: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroEyebrow: {
    fontFamily: Fonts.bold,
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: '#F2D67B',
  },
  heroTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: '#FAF6EE',
    marginTop: 2,
  },
  heroSub: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: 'rgba(250,246,238,0.82)',
    marginTop: 2,
  },
  pctBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(242,214,123,0.18)',
    borderWidth: 1.5,
    borderColor: '#E5C158',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: '#F2D67B',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#E5C158',
  },
  trackSwitch: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.22)',
    padding: 4,
    borderRadius: Radii.pill,
  },
  trackBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  trackBtnText: { fontFamily: Fonts.bold, fontSize: 11.5 },
  quickJumpBtn: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: Radii.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(242,214,123,0.35)',
  },
  quickJumpText: { fontFamily: Fonts.semiBold, fontSize: 11.5, color: '#F2D67B' },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: 12,
  },
  moduleIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  moduleTitle: { fontFamily: Fonts.bold, fontSize: 14, flexShrink: 1 },
  moduleSub: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 2 },
  recBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radii.pill },
  recText: { fontFamily: Fonts.bold, fontSize: 9.5 },
  moduleIntro: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 19 },
  hChips: { gap: 8, paddingRight: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: { fontFamily: Fonts.semiBold, fontSize: 12 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  infoBannerText: { flex: 1, fontFamily: Fonts.medium, fontSize: 12, lineHeight: 18 },
  letterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  letterTile: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  letterGlyph: { fontFamily: Fonts.arabicBold, fontSize: 34, lineHeight: 46 },
  letterName: { fontFamily: Fonts.bold, fontSize: 12.5, marginTop: 2 },
  letterSound: { fontFamily: Fonts.regular, fontSize: 10.5, textAlign: 'center' },
  card: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 14.5 },
  joinBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radii.pill },
  joinBadgeText: { fontFamily: Fonts.bold, fontSize: 10 },
  formsRow: { flexDirection: 'row', gap: 6 },
  formCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  formGlyph: { fontFamily: Fonts.arabicBold, fontSize: 24, lineHeight: 34 },
  formLabel: { fontFamily: Fonts.medium, fontSize: 10, marginTop: 2 },
  makhrajBox: { gap: 3 },
  makhrajLabel: { fontFamily: Fonts.bold, fontSize: 9.5, letterSpacing: 1 },
  bodyEn: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 19 },
  bodyBn: { fontFamily: Fonts.bangla, fontSize: 12.5, lineHeight: 20 },
  bodySmall: { fontFamily: Fonts.regular, fontSize: 11.5, lineHeight: 17 },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  exampleRead: { flex: 1, fontFamily: Fonts.medium, fontSize: 12.5 },
  exampleAr: { fontFamily: Fonts.arabicBold, fontSize: 24 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  spellToggleBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  spellToggleText: { fontFamily: Fonts.bold, fontSize: 11 },
  symbolBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolText: { fontFamily: Fonts.arabicBold, fontSize: 24 },
  exGrid: { flexDirection: 'row', gap: 8 },
  exTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 2,
  },
  exAr: { fontFamily: Fonts.arabicBold, fontSize: 24, lineHeight: 34 },
  exSound: { fontFamily: Fonts.bold, fontSize: 12 },
  exSpell: { fontFamily: Fonts.regular, fontSize: 9.5, textAlign: 'center', marginTop: 2 },
  surahRefTag: { fontFamily: Fonts.bold, fontSize: 10, letterSpacing: 0.8 },
  wordMeaning: { fontFamily: Fonts.bold, fontSize: 13.5, marginTop: 2 },
  fullWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  fullWordAr: { fontFamily: Fonts.arabicBold, fontSize: 22 },
  syllableRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 8,
  },
  syllableChip: {
    minWidth: 68,
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    borderWidth: 1.5,
  },
  syllableAr: { fontFamily: Fonts.arabicBold, fontSize: 24, lineHeight: 34 },
  syllableSound: { fontFamily: Fonts.bold, fontSize: 11.5 },
  spellBox: { borderRadius: Radii.md, padding: 9 },
  spellBoxText: { fontFamily: Fonts.medium, fontSize: 11.5, textAlign: 'center' },
  pairItemsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pairTile: {
    flex: 1,
    minWidth: 74,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 2,
  },
  pairAr: { fontFamily: Fonts.arabicBold, fontSize: 30, lineHeight: 40 },
  pairName: { fontFamily: Fonts.bold, fontSize: 11.5 },
  pairCue: { fontFamily: Fonts.regular, fontSize: 10, textAlign: 'center' },
  pairExample: { fontFamily: Fonts.arabicBold, fontSize: 18, marginTop: 2 },
  trapBox: { padding: 9, borderRadius: Radii.md },
  trapText: { fontFamily: Fonts.medium, fontSize: 11.5, color: '#E06C75' },
  fixBox: { padding: 9, borderRadius: Radii.md },
  fixText: { fontFamily: Fonts.medium, fontSize: 11.5 },
  colorDotLg: { width: 16, height: 16, borderRadius: 8 },
  countsTag: { fontFamily: Fonts.bold, fontSize: 11 },
  tipStrip: { padding: 10, borderRadius: Radii.md },
  tipStripText: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 18 },
  subSectionHeader: { fontFamily: Fonts.bold, fontSize: 15, marginTop: 4 },
  waqfGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  waqfCard: {
    width: '31%',
    flexGrow: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 2,
  },
  waqfSymbol: { fontFamily: Fonts.arabicBold, fontSize: 24, lineHeight: 32 },
  waqfName: { fontFamily: Fonts.bold, fontSize: 10.5, textAlign: 'center' },
  waqfAction: { fontFamily: Fonts.regular, fontSize: 9.5, textAlign: 'center' },
  activeWordBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  activeWordAr: { fontFamily: Fonts.arabicBold, fontSize: 28 },
  activeWordRead: { fontFamily: Fonts.bold, fontSize: 13 },
  activeWordMeaning: { fontFamily: Fonts.medium, fontSize: 12.5, marginTop: 1 },
  legendRow: { flexDirection: 'row', gap: 14, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 9, height: 9, borderRadius: 4.5 },
  legendText: { fontFamily: Fonts.semiBold, fontSize: 11 },
  playAyahPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  playAyahText: { fontFamily: Fonts.bold, fontSize: 11 },
  wordChipsWrap: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordChip: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    minWidth: 68,
  },
  wordChipAr: { fontFamily: Fonts.arabicBold, fontSize: 24, lineHeight: 34 },
  wordChipRead: { fontFamily: Fonts.semiBold, fontSize: 10.5 },
  filterRow: { flexDirection: 'row', gap: 8 },
  scoreTag: { fontFamily: Fonts.bold, fontSize: 12 },
  quizPrompt: { fontFamily: Fonts.bold, fontSize: 15.5, lineHeight: 22 },
  quizDisplayBox: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 6,
  },
  quizDisplayAr: { fontFamily: Fonts.arabicBold, fontSize: 42, lineHeight: 58 },
  listenPillSmall: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  quizOptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  quizOptText: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  explainBox: { padding: 12, borderRadius: Radii.lg },
  explainText: { fontFamily: Fonts.medium, fontSize: 12.5, lineHeight: 19 },
  quizBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  quizBtnText: { fontFamily: Fonts.bold, fontSize: 12.5, color: '#FAF6EE' },
  quizFinishTitle: { fontFamily: Fonts.bold, fontSize: 19 },
  quizFinishScore: { fontFamily: Fonts.bold, fontSize: 36 },
  markDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: Radii.pill,
    borderWidth: 1,
    marginTop: 4,
  },
  markDoneText: { fontFamily: Fonts.bold, fontSize: 13.5 },
});
