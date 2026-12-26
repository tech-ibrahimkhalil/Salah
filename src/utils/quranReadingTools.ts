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
    code === 0x0671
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

    // 3. Noon Sakinah / Tanween before Idgham, Iqlab, or Ikhfa letters
    const isNoonSakin = c.base === 'ن' && (isSukoon(c.marks) || c.marks === '');
    const hasTanween = isTanween(c.marks);
    if (isNoonSakin || hasTanween) {
      let nextIdx = i + 1;
      // Skip decorative alif/ya carrier after fathatan or whitespace
      while (
        nextIdx < clusters.length &&
        (clusters[nextIdx].isSpace ||
          clusters[nextIdx].base === TATWEEL ||
          (hasTanween &&
            (clusters[nextIdx].base === 'ا' || clusters[nextIdx].base === 'ى') &&
            clusters[nextIdx].marks === ''))
      ) {
        nextIdx++;
      }
      if (nextIdx < clusters.length) {
        const nextBase = clusters[nextIdx].base;
        if (GHUNNAH_NEXT_LETTERS.has(nextBase)) {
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
  الله: 'Allahi',
  اللهم: 'Allahumma',
  الرحمن: 'Ar-Rahmani',
  الرحيم: 'Ar-Rahimi',
  رب: 'Rabbi',
  العالمين: 'Al-‘Alamin',
  الحمد: 'Al-Hamdu',
  لله: 'Lillahi',
  مالك: 'Maliki',
  ملك: 'Maliki',
  يوم: 'Yawmi',
  الدين: 'Ad-Din',
  إياك: 'Iyyaka',
  نعبد: 'Na‘budu',
  نستعين: 'Nasta‘in',
  اهدنا: 'Ihdina',
  الصراط: 'As-Sirata',
  المستقيم: 'Al-Mustaqim',
  في: 'fi',
  من: 'min',
  على: '‘ala',
  إلى: 'ila',
  عن: '‘an',
  هو: 'huwa',
  هي: 'hiya',
  هم: 'hum',
  لا: 'la',
  ما: 'ma',
  إن: 'inna',
  أن: 'an',
  الذي: 'alladhi',
  الذين: 'alladhina',
  والله: 'Wallahu',
  قل: 'Qul',
  يا: 'Ya',
  و: 'wa',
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
  الله: 'আল্লাহি',
  اللهم: 'আল্লাহুম্মা',
  الرحمن: 'আর-রাহমানি',
  الرحيم: 'আর-রাহীমি',
  رب: 'রাব্বি',
  العالمين: 'আল-আলামীন',
  الحمد: 'আল-হামদু',
  لله: 'লিল্লাহি',
  مالك: 'মালিকি',
  ملك: 'মালিকি',
  يوم: 'ইয়াওমি',
  الدين: 'আদ-দীন',
  إياك: 'ইয়্যাকা',
  نعبد: 'না‘বুদু',
  نستعين: 'নাস্তা‘ঈন',
  اهدنا: 'ইহদিনা',
  الصراط: 'আস-সিরাতা',
  المستقيم: 'আল-মুস্তাকীম',
  في: 'ফী',
  من: 'মিন',
  على: '‘আলা',
  إلى: 'ইলা',
  عن: '‘আন',
  هو: 'হুওয়া',
  هي: 'হিয়া',
  هم: 'হুম',
  لا: 'লা',
  ما: 'মা',
  إن: 'ইন্না',
  أن: 'আন',
  الذي: 'আল্লাযী',
  الذين: 'আল্লাযীনা',
  والله: 'ওয়াল্লাহু',
  قل: 'কুল',
  يا: 'ইয়া',
  و: 'ওয়া',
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
  ة: 'h',
  ت: 't',
  ث: 'th',
  ج: 'j',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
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
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  و: 'w',
  ى: 'a',
  ي: 'y',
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
  ة: 'হ',
  ت: 'ত',
  ث: 'ছ',
  ج: 'জ',
  ح: 'হ',
  خ: 'খ',
  د: 'দ',
  ذ: 'য',
  ر: 'র',
  ز: 'য',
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
  ل: 'ল',
  م: 'ম',
  ن: 'ন',
  ه: 'হ',
  و: 'ও',
  ى: 'আ',
  ي: 'ইয়',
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
    } else if (ch === 'ى') {
      out += 'ي';
    } else {
      out += ch;
    }
  }
  return out;
}

function transliterateWordEn(rawWord: string): string {
  const bare = stripDiacriticsForLookup(rawWord);
  if (EXACT_WORD_EN[bare]) return EXACT_WORD_EN[bare];

  const clusters = splitClusters(rawWord).filter(
    (c) => c.base !== TATWEEL && (isArabicLetter(c.base) || c.base === 'ء')
  );
  if (clusters.length === 0) return '';

  let out = '';
  let idx = 0;

  // Handle definite article ال / وَال / فَال
  if (
    clusters.length >= 3 &&
    (clusters[0].base === 'ا' || clusters[0].base === 'ٱ') &&
    clusters[1].base === 'ل'
  ) {
    const nextLetter = clusters[2].base;
    if (SUN_LETTERS.has(nextLetter)) {
      out += `a${LETTER_EN[nextLetter] ?? ''}-`;
    } else {
      out += 'al-';
    }
    idx = 2;
  }

  for (; idx < clusters.length; idx++) {
    const c = clusters[idx];
    const next = clusters[idx + 1];
    const prev = clusters[idx - 1];
    const hasShadda = c.marks.includes(SHADDA);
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
      c.base === 'ي' &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(KASRA)
    ) {
      continue;
    }

    // Bare alif at start or after prefix
    if (c.base === 'ا' || c.base === 'ٱ') {
      if (hasKasra) out += 'i';
      else if (hasDamma) out += 'u';
      else out += 'a';
      continue;
    }

    const cons = LETTER_EN[c.base] ?? '';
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
      const isLong = next && next.base === 'ي' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? 'ī' : 'i';
    } else if (hasDamma) {
      const isLong = next && next.base === 'و' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? 'ū' : 'u';
    }
  }

  return out;
}

function transliterateWordBn(rawWord: string): string {
  const bare = stripDiacriticsForLookup(rawWord);
  if (EXACT_WORD_BN[bare]) return EXACT_WORD_BN[bare];

  const clusters = splitClusters(rawWord).filter(
    (c) => c.base !== TATWEEL && (isArabicLetter(c.base) || c.base === 'ء')
  );
  if (clusters.length === 0) return '';

  let out = '';
  let idx = 0;

  if (
    clusters.length >= 3 &&
    (clusters[0].base === 'ا' || clusters[0].base === 'ٱ') &&
    clusters[1].base === 'ل'
  ) {
    const nextLetter = clusters[2].base;
    if (SUN_LETTERS.has(nextLetter)) {
      out += `আ${LETTER_BN_CONS[nextLetter] ?? ''}-`;
    } else {
      out += 'আল-';
    }
    idx = 2;
  }

  for (; idx < clusters.length; idx++) {
    const c = clusters[idx];
    const next = clusters[idx + 1];
    const prev = clusters[idx - 1];
    const hasShadda = c.marks.includes(SHADDA);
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
      c.base === 'ي' &&
      (c.marks === '' || isSukoon(c.marks)) &&
      prev &&
      prev.marks.includes(KASRA)
    ) {
      continue;
    }

    if (
      c.base === 'ا' ||
      c.base === 'ٱ' ||
      c.base === 'أ' ||
      c.base === 'إ' ||
      c.base === 'آ'
    ) {
      if (hasKasra) out += 'ই';
      else if (hasDamma) out += 'উ';
      else out += 'আ';
      continue;
    }

    const cons = LETTER_BN_CONS[c.base] ?? '';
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
      const isLong = next && next.base === 'ي' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? BN_VOWEL_SIGN.ii : BN_VOWEL_SIGN.i;
    } else if (hasDamma) {
      const isLong = next && next.base === 'و' && (next.marks === '' || isSukoon(next.marks));
      out += isLong ? BN_VOWEL_SIGN.uu : BN_VOWEL_SIGN.u;
    }
  }

  return out;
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
