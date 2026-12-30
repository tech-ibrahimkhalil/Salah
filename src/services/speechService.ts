import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

type SpeechListener = (activeId: string | null) => void;

let currentSpeechId: string | null = null;
let speechSeq = 0;
const listeners = new Set<SpeechListener>();

function notify(id: string | null) {
  currentSpeechId = id;
  listeners.forEach((cb) => cb(id));
}

export function subscribeSpeech(listener: SpeechListener): () => void {
  listeners.add(listener);
  listener(currentSpeechId);
  return () => {
    listeners.delete(listener);
  };
}

export function getActiveSpeechId(): string | null {
  return currentSpeechId;
}

export async function stopSpeaking(): Promise<void> {
  speechSeq++;
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      await Speech.stop();
    }
  } catch {
    // Ignore stop errors
  } finally {
    notify(null);
  }
}

export interface SpeakOptions {
  id: string;
  text: string;
  language?: 'ar-SA' | 'en-US' | 'bn-BD';
  rate?: number;
  onStartCallback?: () => void;
}

export async function toggleSpeakText({
  id,
  text,
  language = 'ar-SA',
  rate = 0.85,
  onStartCallback,
}: SpeakOptions): Promise<void> {
  // Tapping the same active item stops playback
  if (currentSpeechId === id) {
    await stopSpeaking();
    return;
  }

  onStartCallback?.();
  // Set active ID synchronously so rapid double-taps cannot bypass the toggle check
  const mySeq = ++speechSeq;
  notify(id);

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else {
      await Speech.stop();
    }
  } catch {}

  if (mySeq !== speechSeq) return;

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language;
        utterance.rate = rate;
        utterance.onend = () => {
          if (mySeq === speechSeq && currentSpeechId === id) notify(null);
        };
        utterance.onerror = () => {
          if (mySeq === speechSeq && currentSpeechId === id) notify(null);
        };
        window.speechSynthesis.speak(utterance);
        return;
      }
      if (mySeq === speechSeq) notify(null);
      return;
    }

    Speech.speak(text, {
      language,
      rate,
      onDone: () => {
        if (mySeq === speechSeq && currentSpeechId === id) notify(null);
      },
      onStopped: () => {
        if (mySeq === speechSeq && currentSpeechId === id) notify(null);
      },
      onError: () => {
        if (mySeq === speechSeq && currentSpeechId === id) notify(null);
      },
    });
  } catch {
    if (mySeq === speechSeq) notify(null);
  }
}
