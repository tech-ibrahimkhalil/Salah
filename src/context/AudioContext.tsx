import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

import {
  getMuezzin,
  getSurahAudioUrl,
  getVerseAudioUrl,
} from '@/src/data/audioCatalog';
import { getSurahMeta } from '@/src/data/surahs';
import { getLocalSurahAudioSource } from '@/src/services/offlineMediaService';
import { stopNativeAdhan } from '@/src/services/nativeAdhanService';
import { stopSpeaking } from '@/src/services/speechService';
import type { AyahRepeatCount, MuezzinId, PlaybackSpeed, ReciterId, SleepTimerMode } from '@/src/types';

const SPEED_STEPS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export interface ActiveQuranTrack {
  mode: 'surah' | 'verse';
  surahNumber: number;
  surahName: string;
  surahArabicName: string;
  ayahNumber?: number; // 1-based within surah
  globalAyahNumber?: number;
  totalAyahs: number;
  startingGlobalAyah: number;
  reciterId: ReciterId;
  autoAdvance: boolean;
}

export interface ActiveAdhanState {
  prayerLabel: string;
  prayerArabic: string;
  muezzinId: MuezzinId;
  isPreview: boolean;
}

interface AudioContextValue {
  // Quran playback state
  quranTrack: ActiveQuranTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  repeatCount: AyahRepeatCount;
  repeatIteration: number;
  sleepTimerMode: SleepTimerMode;
  sleepTimerRemainingSec: number | null;
  playbackRate: PlaybackSpeed;

  // Adhan playback state
  activeAdhan: ActiveAdhanState | null;
  adhanPlaying: boolean;
  previewMuezzinId: MuezzinId | null;

  // Controls
  setRepeatCount: (count: AyahRepeatCount) => void;
  cycleRepeatCount: () => void;
  setSleepTimer: (mode: SleepTimerMode) => void;
  setPlaybackRate: (rate: PlaybackSpeed) => void;
  cyclePlaybackRate: () => void;
  playSurah: (surahNumber: number, reciterId: ReciterId) => Promise<void>;
  playVerse: (
    surahNumber: number,
    ayahNumber: number,
    globalAyahNumber: number,
    reciterId: ReciterId,
    autoAdvance?: boolean,
    isRepeatReplay?: boolean
  ) => Promise<void>;
  togglePlayPause: () => void;
  stopQuran: () => void;
  nextVerse: () => void;
  prevVerse: () => void;
  playAdhan: (options: ActiveAdhanState) => Promise<void>;
  togglePreviewMuezzin: (muezzinId: MuezzinId) => Promise<void>;
  stopAdhan: () => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

interface PlayerAdapter {
  play: (
    source: string | number,
    metadata?: { title: string; artist: string }
  ) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setRate: (rate: number) => void;
  setOnStatus: (
    cb: (status: {
      playing: boolean;
      loading: boolean;
      currentTime: number;
      duration: number;
      didFinish: boolean;
      error: string | null;
    }) => void
  ) => void;
  dispose: () => void;
}

function createWebAdapter(): PlayerAdapter {
  let audio: HTMLAudioElement | null = null;
  let currentRate = 1;
  let statusCb: ((s: {
    playing: boolean;
    loading: boolean;
    currentTime: number;
    duration: number;
    didFinish: boolean;
    error: string | null;
  }) => void) | null = null;

  const emit = (overrides?: Partial<{ playing: boolean; loading: boolean; didFinish: boolean; error: string | null }>) => {
    if (!statusCb) return;
    statusCb({
      playing: overrides?.playing ?? (audio ? !audio.paused && !audio.ended : false),
      loading: overrides?.loading ?? false,
      currentTime: audio?.currentTime ?? 0,
      duration: Number.isFinite(audio?.duration) ? audio?.duration ?? 0 : 0,
      didFinish: overrides?.didFinish ?? false,
      error: overrides?.error ?? null,
    });
  };

  const cleanupAudio = () => {
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.ontimeupdate = null;
      audio.onplaying = null;
      audio.onpause = null;
      audio.onwaiting = null;
      audio.oncanplay = null;
      audio.onerror = null;
      audio.src = '';
      audio = null;
    }
  };

  return {
    play(source) {
      cleanupAudio();
      if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
      const src = typeof source === 'string' ? source : '';
      if (!src) {
        emit({ playing: false, loading: false, error: 'Audio stream unavailable' });
        return;
      }
      audio = new Audio(src);
      audio.preload = 'auto';
      audio.playbackRate = currentRate;
      emit({ playing: false, loading: true, error: null });

      audio.onwaiting = () => emit({ loading: true });
      audio.oncanplay = () => emit({ loading: false });
      audio.onplaying = () => emit({ playing: true, loading: false, error: null });
      audio.onpause = () => emit({ playing: false, loading: false });
      audio.ontimeupdate = () => emit();
      audio.onended = () => emit({ playing: false, loading: false, didFinish: true });
      audio.onerror = () =>
        emit({ playing: false, loading: false, error: 'Unable to load audio stream.' });

      audio.play().catch(() => {
        emit({
          playing: false,
          loading: false,
          error: 'Tap play to allow audio playback.',
        });
      });
    },
    pause() {
      audio?.pause();
    },
    resume() {
      audio?.play().catch(() => {
        emit({ playing: false, error: 'Tap play to resume audio.' });
      });
    },
    stop() {
      cleanupAudio();
      emit({ playing: false, loading: false, error: null });
    },
    setRate(rate) {
      currentRate = rate;
      if (audio) {
        try {
          audio.playbackRate = rate;
        } catch {}
      }
    },
    setOnStatus(cb) {
      statusCb = cb;
    },
    dispose() {
      cleanupAudio();
      statusCb = null;
    },
  };
}

function createNativeAdapter(): PlayerAdapter {
  let player: AudioPlayer | null = null;
  let currentRate = 1;
  let didFinishFlag = false;
  let subscription: { remove: () => void } | null = null;
  let statusCb: ((s: {
    playing: boolean;
    loading: boolean;
    currentTime: number;
    duration: number;
    didFinish: boolean;
    error: string | null;
  }) => void) | null = null;

  const cleanup = () => {
    didFinishFlag = false;
    try {
      subscription?.remove();
    } catch {}
    subscription = null;
    if (player) {
      try {
        player.setActiveForLockScreen(false);
      } catch {}
      try {
        player.pause();
      } catch {}
      try {
        player.remove();
      } catch {}
      try {
        (player as unknown as { release?: () => void }).release?.();
      } catch {}
      player = null;
    }
  };

  return {
    play(source, metadata) {
      didFinishFlag = false;
      try {
        if (!player) {
          player = createAudioPlayer(source, { updateInterval: 400 });
          subscription = player.addListener('playbackStatusUpdate', (s) => {
            if (s.didJustFinish) didFinishFlag = true;
            else if (s.playing) didFinishFlag = false;
            statusCb?.({
              playing: s.playing,
              loading: s.isBuffering && !s.playing,
              currentTime: s.currentTime ?? 0,
              duration: s.duration ?? 0,
              didFinish: s.didJustFinish ?? false,
              error: s.error ?? null,
            });
          });
        } else {
          player.replace(source);
        }
        statusCb?.({
          playing: false,
          loading: true,
          currentTime: 0,
          duration: 0,
          didFinish: false,
          error: null,
        });
        player.shouldCorrectPitch = true;
        if (currentRate !== 1) {
          try {
            player.setPlaybackRate(currentRate);
          } catch {}
        }
        if (metadata) {
          try {
            player.setActiveForLockScreen(true, metadata, {
              showSeekBackward: false,
              showSeekForward: false,
            });
          } catch {}
        }
        player.play();
      } catch (err) {
        cleanup();
        statusCb?.({
          playing: false,
          loading: false,
          currentTime: 0,
          duration: 0,
          didFinish: false,
          error: err instanceof Error ? err.message : 'Playback error',
        });
      }
    },
    pause() {
      try {
        player?.pause();
      } catch {}
    },
    resume() {
      if (!player) return;
      try {
        if (didFinishFlag || (player.duration > 0 && player.currentTime >= player.duration - 0.25)) {
          didFinishFlag = false;
          player.seekTo(0).catch(() => {});
        }
        player.play();
      } catch {}
    },
    stop() {
      cleanup();
      statusCb?.({
        playing: false,
        loading: false,
        currentTime: 0,
        duration: 0,
        didFinish: false,
        error: null,
      });
    },
    setRate(rate) {
      currentRate = rate;
      if (player) {
        try {
          player.shouldCorrectPitch = true;
          player.setPlaybackRate(rate);
        } catch {}
      }
    },
    setOnStatus(cb) {
      statusCb = cb;
    },
    dispose() {
      cleanup();
      statusCb = null;
    },
  };
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [quranTrack, setQuranTrack] = useState<ActiveQuranTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [repeatCount, setRepeatCountState] = useState<AyahRepeatCount>(1);
  const [repeatIteration, setRepeatIteration] = useState(1);
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>('off');
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<number | null>(null);
  const [playbackRate, setPlaybackRateState] = useState<PlaybackSpeed>(1);

  const [activeAdhan, setActiveAdhan] = useState<ActiveAdhanState | null>(null);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [previewMuezzinId, setPreviewMuezzinId] = useState<MuezzinId | null>(null);

  const quranAdapterRef = useRef<PlayerAdapter | null>(null);
  const adhanAdapterRef = useRef<PlayerAdapter | null>(null);
  const quranTrackRef = useRef<ActiveQuranTrack | null>(null);
  quranTrackRef.current = quranTrack;
  const repeatCountRef = useRef<AyahRepeatCount>(1);
  repeatCountRef.current = repeatCount;
  const repeatIterationRef = useRef(1);
  repeatIterationRef.current = repeatIteration;
  const sleepTimerModeRef = useRef<SleepTimerMode>('off');
  sleepTimerModeRef.current = sleepTimerMode;
  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sleepEndAtMsRef = useRef<number | null>(null);
  const stopQuranRef = useRef<(() => void) | null>(null);
  const playbackRateRef = useRef<PlaybackSpeed>(1);
  playbackRateRef.current = playbackRate;

  const setPlaybackRate = useCallback((rate: PlaybackSpeed) => {
    playbackRateRef.current = rate;
    setPlaybackRateState(rate);
    quranAdapterRef.current?.setRate(rate);
  }, []);

  const cyclePlaybackRate = useCallback(() => {
    const idx = SPEED_STEPS.indexOf(playbackRateRef.current);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    setPlaybackRate(next);
  }, [setPlaybackRate]);

  const clearSleepTimer = useCallback(() => {
    if (sleepIntervalRef.current !== null) {
      clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    sleepEndAtMsRef.current = null;
    sleepTimerModeRef.current = 'off';
    setSleepTimerMode('off');
    setSleepTimerRemainingSec(null);
  }, []);

  const setSleepTimer = useCallback(
    (mode: SleepTimerMode) => {
      if (sleepIntervalRef.current !== null) {
        clearInterval(sleepIntervalRef.current);
        sleepIntervalRef.current = null;
      }
      sleepEndAtMsRef.current = null;
      sleepTimerModeRef.current = mode;
      setSleepTimerMode(mode);

      if (mode === 'off' || mode === 'end_of_surah') {
        setSleepTimerRemainingSec(null);
        return;
      }

      const minutes = mode === '15m' ? 15 : mode === '30m' ? 30 : 60;
      const totalSecs = minutes * 60;
      sleepEndAtMsRef.current = Date.now() + totalSecs * 1000;
      setSleepTimerRemainingSec(totalSecs);
      sleepIntervalRef.current = setInterval(() => {
        const endAt = sleepEndAtMsRef.current;
        if (endAt === null) return;
        const remaining = Math.ceil((endAt - Date.now()) / 1000);
        if (remaining <= 0) {
          if (sleepIntervalRef.current !== null) {
            clearInterval(sleepIntervalRef.current);
            sleepIntervalRef.current = null;
          }
          sleepEndAtMsRef.current = null;
          sleepTimerModeRef.current = 'off';
          setSleepTimerMode('off');
          setSleepTimerRemainingSec(null);
          stopQuranRef.current?.();
          return;
        }
        setSleepTimerRemainingSec(remaining);
      }, 1000);
    },
    []
  );

  const playVerseInternalRef = useRef<
    ((
      surahNumber: number,
      ayahNumber: number,
      globalAyahNumber: number,
      reciterId: ReciterId,
      autoAdvance?: boolean,
      isRepeatReplay?: boolean
    ) => Promise<void>) | null
  >(null);

  const setRepeatCount = useCallback((count: AyahRepeatCount) => {
    repeatCountRef.current = count;
    setRepeatCountState(count);
    repeatIterationRef.current = 1;
    setRepeatIteration(1);
  }, []);

  const cycleRepeatCount = useCallback(() => {
    const prev = repeatCountRef.current;
    const next: AyahRepeatCount = prev === 1 ? 3 : prev === 3 ? 5 : prev === 5 ? 0 : 1;
    repeatCountRef.current = next;
    repeatIterationRef.current = 1;
    setRepeatCountState(next);
    setRepeatIteration(1);
  }, []);

  // Configure native audio mode once
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      }).catch(() => {});
    }

    const qAdapter = Platform.OS === 'web' ? createWebAdapter() : createNativeAdapter();
    const aAdapter = Platform.OS === 'web' ? createWebAdapter() : createNativeAdapter();

    qAdapter.setOnStatus((s) => {
      setIsPlaying(s.playing);
      setIsLoading(s.loading);
      setCurrentTime(s.currentTime);
      setDuration(s.duration);
      if (s.error) setAudioError(s.error);
      if (s.didFinish) {
        const track = quranTrackRef.current;
        const stopAtEndOfSurah = sleepTimerModeRef.current === 'end_of_surah';
        if (
          track &&
          track.mode === 'verse' &&
          track.ayahNumber !== undefined &&
          track.globalAyahNumber !== undefined
        ) {
          const targetRepeat = repeatCountRef.current;
          const curIter = repeatIterationRef.current;
          if (stopAtEndOfSurah && track.ayahNumber >= track.totalAyahs && (targetRepeat !== 0 && curIter >= targetRepeat)) {
            repeatIterationRef.current = 1;
            setRepeatIteration(1);
            stopQuranRef.current?.();
          } else if (targetRepeat === 0 || curIter < targetRepeat) {
            if (stopAtEndOfSurah && targetRepeat === 0 && track.ayahNumber >= track.totalAyahs) {
              repeatIterationRef.current = 1;
              setRepeatIteration(1);
              stopQuranRef.current?.();
            } else {
              const nextIter = curIter + 1;
              repeatIterationRef.current = nextIter;
              setRepeatIteration(nextIter);
              playVerseInternalRef.current?.(
                track.surahNumber,
                track.ayahNumber,
                track.globalAyahNumber,
                track.reciterId,
                track.autoAdvance,
                true
              );
            }
          } else if (track.autoAdvance && track.ayahNumber < track.totalAyahs) {
            repeatIterationRef.current = 1;
            setRepeatIteration(1);
            playVerseInternalRef.current?.(
              track.surahNumber,
              track.ayahNumber + 1,
              track.globalAyahNumber + 1,
              track.reciterId,
              true,
              false
            );
          } else {
            repeatIterationRef.current = 1;
            setRepeatIteration(1);
            setIsPlaying(false);
          }
        } else if (stopAtEndOfSurah) {
          stopQuranRef.current?.();
        } else {
          setIsPlaying(false);
        }
      }
    });

    aAdapter.setOnStatus((s) => {
      setAdhanPlaying(s.playing);
      if (s.didFinish || s.error) {
        setAdhanPlaying(false);
        setPreviewMuezzinId(null);
        if (s.didFinish) {
          setActiveAdhan(null);
        }
      }
    });

    quranAdapterRef.current = qAdapter;
    adhanAdapterRef.current = aAdapter;

    return () => {
      if (sleepIntervalRef.current !== null) {
        clearInterval(sleepIntervalRef.current);
        sleepIntervalRef.current = null;
      }
      qAdapter.dispose();
      aAdapter.dispose();
    };
  }, []);

  const stopAdhan = useCallback(() => {
    adhanAdapterRef.current?.stop();
    stopNativeAdhan().catch(() => {});
    setAdhanPlaying(false);
    setActiveAdhan(null);
    setPreviewMuezzinId(null);
  }, []);

  const stopQuran = useCallback(() => {
    clearSleepTimer();
    quranAdapterRef.current?.stop();
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
    setQuranTrack(null);
  }, [clearSleepTimer]);
  stopQuranRef.current = stopQuran;

  const playSurah = useCallback(
    async (surahNumber: number, reciterId: ReciterId) => {
      const meta = getSurahMeta(surahNumber);
      if (!meta) return;
      stopAdhan();
      stopSpeaking().catch(() => {});
      setAudioError(null);
      const track: ActiveQuranTrack = {
        mode: 'surah',
        surahNumber: meta.number,
        surahName: meta.englishName,
        surahArabicName: meta.name,
        totalAyahs: meta.numberOfAyahs,
        startingGlobalAyah: meta.startingGlobalAyah,
        reciterId,
        autoAdvance: false,
      };
      quranTrackRef.current = track;
      setQuranTrack(track);
      setCurrentTime(0);
      setDuration(0);
      const localSource = getLocalSurahAudioSource(reciterId, surahNumber);
      quranAdapterRef.current?.play(
        localSource ?? getSurahAudioUrl(reciterId, surahNumber),
        { title: meta.englishName, artist: 'Salah • Holy Quran' }
      );
    },
    [stopAdhan]
  );

  const playVerse = useCallback(
    async (
      surahNumber: number,
      ayahNumber: number,
      globalAyahNumber: number,
      reciterId: ReciterId,
      autoAdvance = true,
      isRepeatReplay = false
    ) => {
      const meta = getSurahMeta(surahNumber);
      if (!meta) return;
      stopAdhan();
      stopSpeaking().catch(() => {});
      setAudioError(null);
      if (!isRepeatReplay) {
        repeatIterationRef.current = 1;
        setRepeatIteration(1);
      }
      const track: ActiveQuranTrack = {
        mode: 'verse',
        surahNumber: meta.number,
        surahName: meta.englishName,
        surahArabicName: meta.name,
        ayahNumber,
        globalAyahNumber,
        totalAyahs: meta.numberOfAyahs,
        startingGlobalAyah: meta.startingGlobalAyah,
        reciterId,
        autoAdvance,
      };
      quranTrackRef.current = track;
      setQuranTrack(track);
      setCurrentTime(0);
      setDuration(0);
      quranAdapterRef.current?.play(
        getVerseAudioUrl(reciterId, globalAyahNumber),
        { title: `${meta.englishName} • Ayah ${ayahNumber}`, artist: 'Salah • Holy Quran' }
      );
    },
    [stopAdhan]
  );
  playVerseInternalRef.current = playVerse;

  const togglePlayPause = useCallback(() => {
    if (!quranTrack) return;
    if (isPlaying) {
      quranAdapterRef.current?.pause();
    } else {
      quranAdapterRef.current?.resume();
    }
  }, [quranTrack, isPlaying]);

  const nextVerse = useCallback(() => {
    const track = quranTrackRef.current;
    if (!track) return;
    if (
      track.mode === 'verse' &&
      track.ayahNumber !== undefined &&
      track.globalAyahNumber !== undefined &&
      track.ayahNumber < track.totalAyahs
    ) {
      playVerse(
        track.surahNumber,
        track.ayahNumber + 1,
        track.globalAyahNumber + 1,
        track.reciterId,
        true
      );
    } else if (track.mode === 'surah' && track.surahNumber < 114) {
      playSurah(track.surahNumber + 1, track.reciterId);
    }
  }, [playVerse, playSurah]);

  const prevVerse = useCallback(() => {
    const track = quranTrackRef.current;
    if (!track) return;
    if (
      track.mode === 'verse' &&
      track.ayahNumber !== undefined &&
      track.globalAyahNumber !== undefined &&
      track.ayahNumber > 1
    ) {
      playVerse(
        track.surahNumber,
        track.ayahNumber - 1,
        track.globalAyahNumber - 1,
        track.reciterId,
        true
      );
    } else if (track.mode === 'surah' && track.surahNumber > 1) {
      playSurah(track.surahNumber - 1, track.reciterId);
    }
  }, [playVerse, playSurah]);

  const playAdhan = useCallback(
    async (options: ActiveAdhanState) => {
      // Pause Quran and stop any running native/TTS audio to avoid overlapping streams
      quranAdapterRef.current?.pause();
      stopNativeAdhan().catch(() => {});
      stopSpeaking().catch(() => {});
      setActiveAdhan(options);
      setPreviewMuezzinId(options.isPreview ? options.muezzinId : null);

      const muezzin = getMuezzin(options.muezzinId);
      const source: string | number =
        Platform.OS !== 'web' && muezzin.localAsset
          ? muezzin.localAsset
          : muezzin.streamUrl;
      adhanAdapterRef.current?.play(source);
    },
    []
  );

  const togglePreviewMuezzin = useCallback(
    async (muezzinId: MuezzinId) => {
      if (previewMuezzinId === muezzinId) {
        stopAdhan();
        return;
      }
      quranAdapterRef.current?.pause();
      stopNativeAdhan().catch(() => {});
      stopSpeaking().catch(() => {});
      setActiveAdhan(null); // inline preview without modal overlay
      setPreviewMuezzinId(muezzinId);
      const muezzin = getMuezzin(muezzinId);
      const source: string | number =
        Platform.OS !== 'web' && muezzin.localAsset
          ? muezzin.localAsset
          : muezzin.streamUrl;
      adhanAdapterRef.current?.play(source);
    },
    [previewMuezzinId, stopAdhan]
  );

  const value = useMemo<AudioContextValue>(
    () => ({
      quranTrack,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      audioError,
      repeatCount,
      repeatIteration,
      sleepTimerMode,
      sleepTimerRemainingSec,
      playbackRate,
      activeAdhan,
      adhanPlaying,
      previewMuezzinId,
      setRepeatCount,
      cycleRepeatCount,
      setSleepTimer,
      setPlaybackRate,
      cyclePlaybackRate,
      playSurah,
      playVerse,
      togglePlayPause,
      stopQuran,
      nextVerse,
      prevVerse,
      playAdhan,
      togglePreviewMuezzin,
      stopAdhan,
    }),
    [
      quranTrack,
      isPlaying,
      isLoading,
      currentTime,
      duration,
      audioError,
      repeatCount,
      repeatIteration,
      sleepTimerMode,
      sleepTimerRemainingSec,
      playbackRate,
      activeAdhan,
      adhanPlaying,
      previewMuezzinId,
      setRepeatCount,
      cycleRepeatCount,
      setSleepTimer,
      setPlaybackRate,
      cyclePlaybackRate,
      playSurah,
      playVerse,
      togglePlayPause,
      stopQuran,
      nextVerse,
      prevVerse,
      playAdhan,
      togglePreviewMuezzin,
      stopAdhan,
    ]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within AudioProvider');
  }
  return ctx;
}
