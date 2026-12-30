export type TajweedRule = 'normal' | 'ghunnah' | 'qalqalah' | 'madd';

export interface TajweedSegment {
  text: string;
  rule: TajweedRule;
}

export const TAJWEED_COLORS = {
  light: {
    ghunnah: '#0D9468',
    qalqalah: '#2563EB',
    madd: '#D93848',
  },
  dark: {
    ghunnah: '#34D399',
    qalqalah: '#60A5FA',
    madd: '#FB7185',
  },
} as const;

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const SHADDA = '\u0651';
const SUKOON = '\u0652';
const SUKOON_SMALL = '\u06E1';
const MADDAH = '\u0653';
const FATHATAN = '\u064B';
const DAMMATAN = '\u064C';
const KASRATAN = '\u064D';
const DAGGER_ALIF = '\u0670';
const TATWEEL = '\u0640';

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const GHUNNAH_NEXT_LETTERS = new Set([
  'ي', 'ى', 'ن', 'م', 'و', 'ب',
  'ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك',
]);
const SUN_LETTERS = new Set([
  'ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن',
]);

function isCombiningMark(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x0610 && code <= 0x061a) ||
    (code >= 0x064b && code <= 0x065f) ||
    code === 0x0670 ||
    (code >= 0x06d6 && code <= 0x06ed)
  );
}

function isSukoon(marks: string): boolean {
  return marks.includes(SUKOON) || marks.includes(SUKOON_SMALL);
}

function isTanween(marks: string): boolean {
  return (
    marks.includes(FATHATAN) ||
    marks.includes(DAMMATAN) ||
    marks.includes(KASRATAN)
  );
}

function isArabicLetter(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x0621 && code <= 0x063a) ||
    (code >= 0x0641 && code <= 0x064a) ||
    code === 0x066e || // ٮ dotless beh (Indo-Pak)
    code === 0x0671 || // ٱ alif wasla
    code === 0x067e || // پ
    code === 0x0686 || // چ
    code === 0x0698 || // ژ
    code === 0x06a9 || // ک keheh (Indo-Pak kaf)
    code === 0x06aa || // ڪ swash kaf (Indo-Pak)
    code === 0x06af || // گ
    code === 0x06be || // ھ heh doachashmee
    code === 0x06c1 || // ہ heh goal
    code === 0x06c3 || // ۃ teh marbuta goal
    code === 0x06cc || // ی farsi yeh (Indo-Pak ya)
    code === 0x06d2 // ے yeh barree
  );
}

interface GlyphCluster {
  base: string;
  marks: string;
  raw: string;
  isSpace: boolean;
}

function splitClusters(text: string): GlyphCluster[] {
  const clusters: GlyphCluster[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    let marks = '';
    let j = i + 1;
    while (j < text.length && isCombiningMark(text[j])) {
      marks += text[j];
      j++;
    }
    clusters.push({
      base: ch,
      marks,
      raw: text.slice(i, j),
      isSpace: /\s/.test(ch),
    });
    i = j;
  }
  return clusters;
}

/**
 * Deterministic color-coded Tajweed tokenizer highlighting:
 * - Madd (prolongation): red
 * - Ghunnah (nasalization: Shaddah on ن/م, Idgham, Iqlab, Ikhfa): emerald
 * - Qalqalah (echoing letters ق ط ب ج د with Sukoon): blue
 * Adjacent same-rule segments are merged to keep React <Text> span count minimal.
 */
export function tokenizeTajweed(arabic: string): TajweedSegment[] {
  if (!arabic) return [];
  const clusters = splitClusters(arabic);
  const rules: TajweedRule[] = new Array(clusters.length).fill('normal');

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    if (c.isSpace) continue;

    // 1. Madd (Alif Maddah or combining Maddah)
    if (c.base === 'آ' || c.marks.includes(MADDAH)) {
      rules[i] = 'madd';
      continue;
    }

    // 2. Ghunnah on Noon/Meem Mushaddad (نّ / مّ)
    if ((c.base === 'ن' || c.base === 'م') && c.marks.includes(SHADDA)) {
      rules[i] = 'ghunnah';
      continue;
    }

    // 3. Noon Sakinah / Tanween before Idgham, Iqlab (ۢ/ۭ), or Ikhfa letters
    const isIqlab =
      c.base === 'ن' && (c.marks.includes('\u06E2') || c.marks.includes('\u06ED'));
    if (isIqlab) {
      rules[i] = 'ghunnah';
      continue;
    }

    const isNoonSakin = c.base === 'ن' && (isSukoon(c.marks) || c.marks === '');
    const hasTanween = isTanween(c.marks);
    if (isNoonSakin || hasTanween) {
      let nextIdx = i + 1;
      let crossedSpace = false;
      // Skip decorative alif/ya carrier after fathatan or whitespace
      while (
        nextIdx < clusters.length &&
        (clusters[nextIdx].isSpace ||
          clusters[nextIdx].base === TATWEEL ||
          (hasTanween &&
            (clusters[nextIdx].base === 'ا' || clusters[nextIdx].base === 'ى') &&
            clusters[nextIdx].marks === ''))
      ) {
        if (clusters[nextIdx].isSpace) crossedSpace = true;
        nextIdx++;
      }
      if (nextIdx < clusters.length) {
        const nextBase = clusters[nextIdx].base;
        // Izhar Mutlaq: explicit noon sakinah before ي or و inside the same word (e.g. دُنْيَا, بُنْيَان)
        const isIzharMutlaq =
          isNoonSakin &&
          !crossedSpace &&
          isSukoon(c.marks) &&
          (nextBase === 'ي' || nextBase === 'ى' || nextBase === 'و');
        if (!isIzharMutlaq && GHUNNAH_NEXT_LETTERS.has(nextBase)) {
          rules[i] = 'ghunnah';
          continue;
        }
      }
    }

    // 4. Qalqalah (ق ط ب ج د with Sukoon)
    if (QALQALAH_LETTERS.has(c.base) && isSukoon(c.marks)) {
      rules[i] = 'qalqalah';
      continue;
    }
  }

  const merged: TajweedSegment[] = [];
  for (let i = 0; i < clusters.length; i++) {
    const r = rules[i];
    const t = clusters[i].raw;
    const prev = merged[merged.length - 1];
    if (prev && prev.rule === r) {
      prev.text += t;
    } else {
      merged.push({ text: t, rule: r });
    }
  }
  return merged;
}

const EXACT_WORD_EN: Record<string, string> = {
  بسم: 'Bismi',
  اللهم: 'Allahumma',
  لله: 'Lillahi',
  في: 'fi',
  على: '‘ala',
  إلى: 'ila',
  عن: '‘an',
  هو: 'huwa',
  هي: 'hiya',
  هم: 'hum',
  لا: 'la',
  ما: 'ma',
  الذي: 'alladhi',
  الذين: 'alladhina',
  قل: 'Qul',
  يا: 'Ya',
  ثم: 'thumma',
  كان: 'kana',
  الم: 'Alif-Lam-Meem',
  المص: 'Alif-Lam-Meem-Sad',
  الر: 'Alif-Lam-Ra',
  كهيعص: 'Kaf-Ha-Ya-‘Ayn-Sad',
  طه: 'Ta-Ha',
  طسم: 'Ta-Seen-Meem',
  طس: 'Ta-Seen',
  يس: 'Ya-Seen',
  ص: 'Sad',
  حم: 'Ha-Meem',
  عسق: '‘Ayn-Seen-Qaf',
  ق: 'Qaf',
  ن: 'Noon',
};

const EXACT_WORD_BN: Record<string, string> = {
  بسم: 'বিসমি',
  اللهم: 'আল্লাহুম্মা',
  لله: 'লিল্লাহি',
  في: 'ফী',
  على: '‘আলা',
  إلى: 'ইলা',
  عن: '‘আন',
  هو: 'হুওয়া',
  هي: 'হিয়া',
  هم: 'হুম',
  لا: 'লা',
  ما: 'মা',
  الذي: 'আল্লাযী',
  الذين: 'আল্লাযীনা',
  قل: 'কুল',
  يا: 'ইয়া',
  ثم: 'ছুম্মা',
  كان: 'কানা',
  الم: 'আলিফ-লাম-মীম',
  المص: 'আলিফ-লাম-মীম-সদ',
  الر: 'আলিফ-লাম-রা',
  كهيعص: 'কাফ-হা-ইয়া-আইন-সদ',
  طه: 'ত্বা-হা',
  طسم: 'ত্বা-সীন-মীম',
  طس: 'ত্বা-সীন',
  يس: 'ইয়া-সীন',
  ص: 'সদ',
  حم: 'হা-মীম',
  عسق: 'আইন-সীন-ক্বাফ',
  ق: 'ক্বাফ',
  ن: 'নূন',
};

const LETTER_EN: Record<string, string> = {
  ء: '’',
  آ: 'ā',
  أ: 'a',
  ؤ: '’',
  إ: 'i',
  ئ: '’',
  ا: 'a',
  ٱ: 'a',
  ب: 'b',
  ٮ: 'b',
  پ: 'p',
  ة: 'h',
  ۃ: 'h',
  ت: 't',
  ث: 'th',
  ج: 'j',
  چ: 'ch',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  ژ: 'zh',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: '‘',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ک: 'k',
  ڪ: 'k',
  گ: 'g',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ہ: 'h',
  ھ: 'h',
  و: 'w',
  ى: 'a',
  ي: 'y',
  ی: 'y',
  ے: 'e',
};

const LETTER_BN_CONS: Record<string, string> = {
  ء: '’',
  آ: 'আ',
  أ: 'আ',
  ؤ: '’',
  إ: 'ই',
  ئ: '’',
  ا: 'আ',
  ٱ: 'আ',
  ب: 'ব',
  ٮ: 'ব',
  پ: 'প',
  ة: 'হ',
  ۃ: 'হ',
  ت: 'ত',
  ث: 'ছ',
  ج: 'জ',
  چ: 'চ',
  ح: 'হ',
  خ: 'খ',
  د: 'দ',
  ذ: 'য',
  ر: 'র',
  ز: 'য',
  ژ: 'ঝ',
  س: 'স',
  ش: 'শ',
  ص: 'স',
  ض: 'দ',
  ط: 'ত',
  ظ: 'য',
  ع: '‘',
  غ: 'গ',
  ف: 'ফ',
  ق: 'ক',
  ك: 'ক',
  ک: 'ক',
  ڪ: 'ক',
  گ: 'গ',
  ل: 'ল',
  م: 'ম',
  ن: 'ন',
  ه: 'হ',
  ہ: 'হ',
  ھ: 'হ',
  و: 'ও',
  ى: 'আ',
  ي: 'ইয়',
  ی: 'ইয়',
  ے: 'এ',
};

const BN_VOWEL_SIGN = {
  a: 'া',
  aa: 'া',
  i: 'ি',
  ii: 'ী',
  u: 'ু',
  uu: 'ূ',
};

function stripDiacriticsForLookup(word: string): string {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (isCombiningMark(ch) || ch === TATWEEL) continue;
    if (ch === 'ٱ' || ch === 'أ' || ch === 'إ' || ch === 'آ') {
      out += 'ا';
    } else if (ch === 'ى' || ch === 'ی') {
      out += 'ي';
    } else if (ch === 'ک' || ch === 'ڪ') {
      out += 'ك';
    } else if (ch === 'ہ' || ch === 'ھ') {
      out += 'ه';
    } else if (ch === 'ۃ') {
      out += 'ة';
    } else {
      out += ch;
    }
  }
  return out;
}

function getAllahWord(rawWord: string, mode: 'en' | 'bn'): string | null {
  const bare = stripDiacriticsForLookup(rawWord);
  if (bare !== 'الله' && bare !== 'والله' && bare !== 'فالله' && bare !== 'تالله') {
    return null;
  }
  const clusters = splitClusters(rawWord).filter(
    (c) => c.base !== TATWEEL && isArabicLetter(c.base)
  );
  const lastMarks = clusters[clusters.length - 1]?.marks ?? '';
  const suffixEn = lastMarks.includes(KASRA)
    ? 'i'
    : lastMarks.includes(FATHA)
    ? 'a'
    : lastMarks.includes(DAMMA)
    ? 'u'
    : 'u';
  const suffixBn = lastMarks.includes(KASRA)
    ? 'ি'
    : lastMarks.includes(FATHA)
    ? 'া'
    : 'ু';
  const prefixEn = bare.startsWith('و')
    ? 'Wallāh'
    : bare.startsWith('ف')
    ? 'Fallāh'
    : bare.startsWith('ت')
    ? 'Tallāh'
    : 'Allāh';
  const prefixBn = bare.startsWith('و')
    ? 'ওয়াল্লাহ'
    : bare.startsWith('ف')
    ? 'ফাল্লাহ'
    : bare.startsWith('ت')
    ? 'তাল্লাহ'
    : 'আল্লাহ';
  return mode === 'bn' ? `${prefixBn}${suffixBn}` : `${prefixEn}${suffixEn}`;
}

function isDefiniteArticleStart(clusters: GlyphCluster[]): boolean {
  if (clusters.length < 3) return false;
  const c0 = clusters[0];
  const c1 = clusters[1];
  const isAlifWaslaOrPlainAlif =
    c0.base === 'ٱ' ||
    (c0.base === 'ا' &&
      !c0.marks.includes(KASRA) &&
      !c0.marks.includes(FATHA) &&
      !c0.marks.includes(DAMMA));
  const isUnvowelledLam =
    c1.base === 'ل' &&
    !c1.marks.includes(FATHA) &&
    !c1.marks.includes(KASRA) &&
    !c1.marks.includes(DAMMA) &&
    !c1.marks.includes(SHADDA);
  return isAlifWaslaOrPlainAlif && isUnvowelledLam;
}

function isShortVowelOnAlif(c: GlyphCluster): boolean {
  return (
    c.base === 'ا' ||
    c.base === 'ٱ' ||
    c.base === 'أ' ||
    c.base === 'إ' ||
    c.base === 'آ'
  );
}

function isYaLetter(base: string): boolean {
  return base === 'ي' || base === 'ی' || base === 'ى';
}

function transliterateWordEn(rawWord: string): string {
  const allah = getAllahWord(rawWord, 'en');
  if (allah) return allah;
  const bare = stripDiacriticsForLookup(rawWord);
  if (EXACT_WORD_EN[bare]) return EXACT_WORD_EN[bare];

  const clusters = splitClusters(rawWord).filter(
    (c) => c.base !== TATWEEL && (isArabicLetter(c.base) || c.base === 'ء')
  );
  if (clusters.length === 0) return '';

  let out = '';
  let idx = 0;
  let skipShaddaAtIdx = -1;

  // Handle definite article ال only when unvowelled (prevents mangling اِلٰهَ / اِلَّا)
  if (isDefiniteArticleStart(clusters)) {
    const nextLetter = clusters[2].base;
    if (SUN_LETTERS.has(nextLetter)) {
      out += `a${LETTER_EN[nextLetter] ?? ''}-`;
      skipShaddaAtIdx = 2;
    } else {
      out += 'al-';
    }
    idx = 2;
  }

  for (; idx < clusters.length; idx++) {
    const c = clusters[idx];
    const next = clusters[idx + 1];
    const prev = clusters[idx - 1];
    const hasShadda = c.marks.includes(SHADDA) && idx !== skipShaddaAtIdx;
    const hasFatha = c.marks.includes(FATHA) || c.marks.includes(DAGGER_ALIF);
    const hasKasra = c.marks.includes(KASRA);
    const hasDamma = c.marks.includes(DAMMA);
    const hasFathatan = c.marks.includes(FATHATAN);
    const hasKasratan = c.marks.includes(KASRATAN);
    const hasDammatan = c.marks.includes(DAMMATAN);

    // Silent prolongation letters handled with previous vowel
    if (
      idx > 0 &&
      (c.base === 'ا' || c.base === 'ى') &&
      c.marks === '' &&
      prev &&
      (prev.marks.includes(FATHA) || prev.marks.includes(FATHATAN))
    ) {
      continue;
    }
    if (
      idx > 0 &&
      c.base === 'و' &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(DAMMA)
    ) {
      continue;
    }
    if (
      idx > 0 &&
      isYaLetter(c.base) &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(KASRA)
    ) {
      continue;
    }

    // Bare alif / hamza-bearing alif (emit vowel once — never "aahadun" / "iilāha")
    if (isShortVowelOnAlif(c)) {
      if (c.base === 'آ' || c.marks.includes(MADDAH)) out += 'ā';
      else if (hasFathatan) out += 'an';
      else if (hasKasratan) out += 'in';
      else if (hasDammatan) out += 'un';
      else if (c.base === 'إ' || hasKasra) out += 'i';
      else if (hasDamma) out += 'u';
      else if (c.marks.includes(DAGGER_ALIF)) out += 'ā';
      else out += 'a';
      continue;
    }

    // Dotless-ya with vowel or shadda (e.g. ٱلْحَىُّ, ٱلْعَلِىُّ) acts as consonant 'y'
    const cons =
      c.base === 'ى' && (hasShadda || hasFatha || hasKasra || hasDamma || hasFathatan || hasKasratan || hasDammatan)
        ? 'y'
        : LETTER_EN[c.base] ?? '';
    out += hasShadda && cons && cons !== '’' && cons !== '‘' ? cons + cons : cons;

    if (hasFathatan) out += 'an';
    else if (hasKasratan) out += 'in';
    else if (hasDammatan) out += 'un';
    else if (hasFatha) {
      const isLong =
        c.marks.includes(DAGGER_ALIF) ||
        (next && (next.base === 'ا' || next.base === 'ى') && next.marks === '');
      out += isLong ? 'ā' : 'a';
    } else if (hasKasra) {
      const isLong = next && isYaLetter(next.base) && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? 'ī' : 'i';
    } else if (hasDamma) {
      const isLong = next && next.base === 'و' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? 'ū' : 'u';
    }
  }

  return out;
}

function transliterateWordBn(rawWord: string): string {
  const allah = getAllahWord(rawWord, 'bn');
  if (allah) return allah;
  const bare = stripDiacriticsForLookup(rawWord);
  if (EXACT_WORD_BN[bare]) return EXACT_WORD_BN[bare];

  const clusters = splitClusters(rawWord).filter(
    (c) => c.base !== TATWEEL && (isArabicLetter(c.base) || c.base === 'ء')
  );
  if (clusters.length === 0) return '';

  let out = '';
  let idx = 0;
  let skipShaddaAtIdx = -1;

  if (isDefiniteArticleStart(clusters)) {
    const nextLetter = clusters[2].base;
    if (SUN_LETTERS.has(nextLetter)) {
      out += `আ${LETTER_BN_CONS[nextLetter] ?? ''}-`;
      skipShaddaAtIdx = 2;
    } else {
      out += 'আল-';
    }
    idx = 2;
  }

  for (; idx < clusters.length; idx++) {
    const c = clusters[idx];
    const next = clusters[idx + 1];
    const prev = clusters[idx - 1];
    const hasShadda = c.marks.includes(SHADDA) && idx !== skipShaddaAtIdx;
    const hasFatha = c.marks.includes(FATHA) || c.marks.includes(DAGGER_ALIF);
    const hasKasra = c.marks.includes(KASRA);
    const hasDamma = c.marks.includes(DAMMA);
    const hasFathatan = c.marks.includes(FATHATAN);
    const hasKasratan = c.marks.includes(KASRATAN);
    const hasDammatan = c.marks.includes(DAMMATAN);

    // Prolongation letters absorbed by preceding vowel
    if (
      idx > 0 &&
      (c.base === 'ا' || c.base === 'ى') &&
      c.marks === '' &&
      prev &&
      (prev.marks.includes(FATHA) || prev.marks.includes(FATHATAN))
    ) {
      continue;
    }
    if (
      idx > 0 &&
      c.base === 'و' &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(DAMMA)
    ) {
      continue;
    }
    if (
      idx > 0 &&
      isYaLetter(c.base) &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(KASRA)
    ) {
      continue;
    }

    if (isShortVowelOnAlif(c)) {
      if (hasKasra || c.base === 'إ') out += 'ই';
      else if (hasDamma) out += 'উ';
      else out += 'আ';
      continue;
    }

    // Special Bangla handling for و (waw) to avoid illegal vowel signs like "ওা"
    if (c.base === 'و') {
      if (hasFathatan) out += 'ওয়ান';
      else if (hasKasratan) out += 'ওয়িন';
      else if (hasDammatan) out += 'উন';
      else if (hasFatha) out += hasShadda ? 'ওয়্যা' : 'ওয়া';
      else if (hasKasra) out += 'ওয়ি';
      else if (hasDamma) out += 'উ';
      else out += hasShadda ? 'ওয়্‌ও' : 'ও';
      continue;
    }

    // Special Bangla handling for glottal/ayn ('‘' / '’') to avoid broken dotted circle like "‘া"
    if (c.base === 'ع' || c.base === 'ء' || c.base === 'ؤ' || c.base === 'ئ') {
      const mark = c.base === 'ع' ? '‘' : '’';
      if (hasFathatan) out += `${mark}আন`;
      else if (hasKasratan) out += `${mark}ইন`;
      else if (hasDammatan) out += `${mark}উন`;
      else if (hasFatha) out += `${mark}আ`;
      else if (hasKasra) out += `${mark}ই`;
      else if (hasDamma) out += `${mark}উ`;
      else out += mark;
      continue;
    }

    // Dotless-ya with vowel or shadda (e.g. ٱلْحَىُّ) acts as consonant 'ইয়'
    const cons =
      c.base === 'ى' && (hasShadda || hasFatha || hasKasra || hasDamma || hasFathatan || hasKasratan || hasDammatan)
        ? 'ইয়'
        : LETTER_BN_CONS[c.base] ?? '';
    const isRealCons = cons && cons !== '’' && cons !== '‘';
    out += hasShadda && isRealCons ? `${cons}্${cons}` : cons;

    if (hasFathatan) out += 'ান';
    else if (hasKasratan) out += 'িন';
    else if (hasDammatan) out += 'ুন';
    else if (hasFatha) {
      const isLong =
        c.marks.includes(DAGGER_ALIF) ||
        (next && (next.base === 'ا' || next.base === 'ى') && next.marks === '');
      out += isLong ? BN_VOWEL_SIGN.aa : BN_VOWEL_SIGN.a;
    } else if (hasKasra) {
      const isLong = next && isYaLetter(next.base) && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? BN_VOWEL_SIGN.ii : BN_VOWEL_SIGN.i;
    } else if (hasDamma) {
      const isLong = next && next.base === 'و' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? BN_VOWEL_SIGN.uu : BN_VOWEL_SIGN.u;
    }
  }

  return out;
}

/**
 * Strips leading Bismillah from Ayah 1 of Surahs 2..114 (excluding Surah 9)
 * because Uthmani JSON rows include it inside Ayah 1 while the UI renders a Bismillah banner.
 */
export function stripLeadingBismillah(
  arabic: string,
  surahNumber: number,
  numberInSurah: number
): string {
  if (!arabic || surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) {
    return arabic;
  }
  const stripped = arabic.replace(
    /^\s*بِسْمِ\s+[\u0627\u0671]لل[\u064E-\u0670\u06D6-\u06ED]*هِ\s+[\u0627\u0671]لر[\u064E-\u0670\u06D6-\u06ED]*حْم[\u064E-\u0670\u06D6-\u06ED]*نِ\s+[\u0627\u0671]لر[\u064E-\u0670\u06D6-\u06ED]*حِيمِ\s*/,
    ''
  );
  return stripped.length > 0 ? stripped : arabic;
}

/**
 * Offline rule-based phonetic transliteration for any Quranic Ayah (English or Bangla).
 */
export function transliterateArabic(arabic: string, mode: 'en' | 'bn'): string {
  if (!arabic) return '';
  const words = arabic
    .replace(/[\u06D6-\u06ED]/g, (m) => (m === SUKOON_SMALL ? SUKOON_SMALL : ''))
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const fn = mode === 'bn' ? transliterateWordBn : transliterateWordEn;
  const result = words.map(fn).filter(Boolean).join(' ');
  if (mode === 'en' && result.length > 0) {
    return result[0].toUpperCase() + result.slice(1);
  }
  return result;
}
