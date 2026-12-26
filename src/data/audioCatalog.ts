import type { MuezzinId, MuezzinInfo, ReciterId, ReciterInfo } from '@/src/types';

export const MUEZZINS: MuezzinInfo[] = [
  {
    id: 'makkah',
    name: 'Makkah (Al-Haram)',
    origin: 'Masjid al-Haram, Saudi Arabia',
    streamUrl: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
    localAsset: require('../../assets/sounds/adhan_makkah.mp3'),
    iosSoundFile: 'adhan_makkah.mp3',
  },
  {
    id: 'madinah',
    name: 'Madinah (An-Nabawi)',
    origin: 'Masjid an-Nabawi, Saudi Arabia',
    streamUrl: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
    localAsset: require('../../assets/sounds/adhan_madinah.mp3'),
    iosSoundFile: 'adhan_madinah.mp3',
  },
  {
    id: 'alaqsa',
    name: 'Al-Aqsa',
    origin: 'Masjid al-Aqsa, Jerusalem',
    streamUrl: 'https://www.islamcan.com/audio/adhan/azan3.mp3',
    localAsset: require('../../assets/sounds/adhan_alaqsa.mp3'),
    iosSoundFile: 'adhan_alaqsa.mp3',
  },
  {
    id: 'alafasy',
    name: 'Mishary Alafasy',
    origin: 'Kuwait Grand Mosque',
    streamUrl: 'https://www.islamcan.com/audio/adhan/azan21.mp3',
    localAsset: require('../../assets/sounds/adhan_alafasy.mp3'),
    iosSoundFile: 'adhan_alafasy.mp3',
  },
];

export function getMuezzin(id: MuezzinId): MuezzinInfo {
  return MUEZZINS.find((m) => m.id === id) ?? MUEZZINS[0];
}

export const RECITERS: ReciterInfo[] = [
  {
    id: 'alafasy',
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal',
    origin: 'Kuwait',
    verseUrlTemplate: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/{ayah}.mp3',
    surahUrlTemplate: 'https://server8.mp3quran.net/afs/{surah3}.mp3',
  },
  {
    id: 'husary',
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Murattal',
    origin: 'Egypt',
    verseUrlTemplate: 'https://cdn.islamic.network/quran/audio/128/ar.husary/{ayah}.mp3',
    surahUrlTemplate: 'https://server13.mp3quran.net/husr/{surah3}.mp3',
  },
  {
    id: 'maher',
    name: 'Maher Al-Muaiqly',
    style: 'Murattal',
    origin: 'Saudi Arabia',
    verseUrlTemplate: 'https://cdn.islamic.network/quran/audio/128/ar.mahermuaiqly/{ayah}.mp3',
    surahUrlTemplate: 'https://server12.mp3quran.net/maher/{surah3}.mp3',
  },
  {
    id: 'basit',
    name: 'Abdul Basit Abdus Samad',
    style: 'Murattal',
    origin: 'Egypt',
    verseUrlTemplate: 'https://cdn.islamic.network/quran/audio/64/ar.abdulbasitmurattal/{ayah}.mp3',
    surahUrlTemplate: 'https://server7.mp3quran.net/basit/{surah3}.mp3',
  },
  {
    id: 'minshawi',
    name: 'Muhammad Siddiq Al-Minshawi',
    style: 'Murattal',
    origin: 'Egypt',
    verseUrlTemplate: 'https://cdn.islamic.network/quran/audio/128/ar.minshawi/{ayah}.mp3',
    surahUrlTemplate: 'https://server10.mp3quran.net/minsh/{surah3}.mp3',
  },
];

export function getReciter(id: ReciterId): ReciterInfo {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}

export function getVerseAudioUrl(reciterId: ReciterId, globalAyahNumber: number): string {
  return getReciter(reciterId).verseUrlTemplate.replace('{ayah}', String(globalAyahNumber));
}

export function getSurahAudioUrl(reciterId: ReciterId, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  return getReciter(reciterId).surahUrlTemplate.replace('{surah3}', padded);
}
