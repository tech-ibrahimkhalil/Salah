export interface JuzInfo {
  juz: number;
  nameAr: string;
  nameEn: string;
  startPage: number;
  endPage: number;
  startSurah: number;
  startAyah: number;
}

export const JUZ_LIST: JuzInfo[] = [
  { juz: 1, nameAr: "آلم", nameEn: "Alif Lam Meem", startPage: 1, endPage: 21, startSurah: 1, startAyah: 1 },
  { juz: 2, nameAr: "سَيَقُولُ", nameEn: "Sayaqool", startPage: 22, endPage: 41, startSurah: 2, startAyah: 142 },
  { juz: 3, nameAr: "تِلْكَ الرُّسُلُ", nameEn: "Tilkal Rusul", startPage: 42, endPage: 61, startSurah: 2, startAyah: 253 },
  { juz: 4, nameAr: "لَنْ تَنَالُوا", nameEn: "Lan Tana Loo", startPage: 62, endPage: 81, startSurah: 3, startAyah: 93 },
  { juz: 5, nameAr: "وَالْمُحْصَنَاتُ", nameEn: "Wal Mohsanat", startPage: 82, endPage: 101, startSurah: 4, startAyah: 24 },
  { juz: 6, nameAr: "لَا يُحِبُّ اللَّهُ", nameEn: "La Yuhibbullah", startPage: 102, endPage: 120, startSurah: 4, startAyah: 148 },
  { juz: 7, nameAr: "وَإِذَا سَمِعُوا", nameEn: "Wa Iza Samiu", startPage: 121, endPage: 141, startSurah: 5, startAyah: 82 },
  { juz: 8, nameAr: "وَلَوْ أَنَّنَا", nameEn: "Wa Lau Annana", startPage: 142, endPage: 161, startSurah: 6, startAyah: 111 },
  { juz: 9, nameAr: "قَالَ الْمَلَأُ", nameEn: "Qalal Malao", startPage: 162, endPage: 181, startSurah: 7, startAyah: 88 },
  { juz: 10, nameAr: "وَاعْلَمُوا", nameEn: "Wa A'lamu", startPage: 182, endPage: 200, startSurah: 8, startAyah: 41 },
  { juz: 11, nameAr: "يَعْتَذِرُونَ", nameEn: "Yatazeroon", startPage: 201, endPage: 221, startSurah: 9, startAyah: 93 },
  { juz: 12, nameAr: "وَمَا مِنْ دَابَّةٍ", nameEn: "Wa Mamin Da'abat", startPage: 222, endPage: 241, startSurah: 11, startAyah: 6 },
  { juz: 13, nameAr: "وَمَا أُبَرِّئُ", nameEn: "Wa Ma Ubrioo", startPage: 242, endPage: 261, startSurah: 12, startAyah: 53 },
  { juz: 14, nameAr: "رُبَمَا", nameEn: "Rubama", startPage: 262, endPage: 281, startSurah: 15, startAyah: 1 },
  { juz: 15, nameAr: "سُبْحَانَ الَّذِي", nameEn: "Subhanallazi", startPage: 282, endPage: 301, startSurah: 17, startAyah: 1 },
  { juz: 16, nameAr: "قَالَ أَلَمْ", nameEn: "Qal Alam", startPage: 302, endPage: 321, startSurah: 18, startAyah: 75 },
  { juz: 17, nameAr: "اقْتَرَبَ", nameEn: "Iqtarabo", startPage: 322, endPage: 341, startSurah: 21, startAyah: 1 },
  { juz: 18, nameAr: "قَدْ أَفْلَحَ", nameEn: "Qadd Aflaha", startPage: 342, endPage: 361, startSurah: 23, startAyah: 1 },
  { juz: 19, nameAr: "وَقَالَ الَّذِينَ", nameEn: "Wa Qalallazina", startPage: 362, endPage: 381, startSurah: 25, startAyah: 21 },
  { juz: 20, nameAr: "أَمَّنْ خَلَقَ", nameEn: "A'man Khalaq", startPage: 382, endPage: 401, startSurah: 27, startAyah: 56 },
  { juz: 21, nameAr: "اتْلُ مَا أُوحِيَ", nameEn: "Utlu Ma Oohi", startPage: 402, endPage: 421, startSurah: 29, startAyah: 46 },
  { juz: 22, nameAr: "وَمَنْ يَقْنُتْ", nameEn: "Wa Manyaqnut", startPage: 422, endPage: 441, startSurah: 33, startAyah: 31 },
  { juz: 23, nameAr: "وَمَا لِيَ", nameEn: "Wa Mali", startPage: 442, endPage: 461, startSurah: 36, startAyah: 28 },
  { juz: 24, nameAr: "فَمَنْ أَظْلَمُ", nameEn: "Faman Azlam", startPage: 462, endPage: 481, startSurah: 39, startAyah: 32 },
  { juz: 25, nameAr: "إِلَيْهِ يُرَدُّ", nameEn: "Ilayhi Yuraddu", startPage: 482, endPage: 501, startSurah: 41, startAyah: 47 },
  { juz: 26, nameAr: "حم", nameEn: "Ha'a Meem", startPage: 502, endPage: 521, startSurah: 46, startAyah: 1 },
  { juz: 27, nameAr: "قَالَ فَمَا خَطْبُكُمْ", nameEn: "Qala Fama Khatbukum", startPage: 522, endPage: 541, startSurah: 51, startAyah: 31 },
  { juz: 28, nameAr: "قَدْ سَمِعَ اللَّهُ", nameEn: "Qadd Sami Allah", startPage: 542, endPage: 561, startSurah: 58, startAyah: 1 },
  { juz: 29, nameAr: "تَبَارَكَ الَّذِي", nameEn: "Tabarakallazi", startPage: 562, endPage: 581, startSurah: 67, startAyah: 1 },
  { juz: 30, nameAr: "عَمَّ", nameEn: "Amma Yatasa'aloon", startPage: 582, endPage: 604, startSurah: 78, startAyah: 1 },
];
