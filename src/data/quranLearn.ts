export type LearnTrack = 'beginner' | 'refresher';

export type TajweedTag = 'ghunnah' | 'qalqalah' | 'madd';

export interface LearnLetterItem {
  letter: string;
  nameEn: string;
  nameBn: string;
  soundEn: string;
  soundBn: string;
  forms: {
    isolated: string;
    initial: string;
    medial: string;
    final: string;
    joinsLeft: boolean;
  };
  makhrajEn: string;
  makhrajBn: string;
  exampleWord: string;
  exampleReadEn: string;
  exampleReadBn: string;
}

export interface ShapeFamily {
  id: number;
  titleEn: string;
  titleBn: string;
  hintEn: string;
  hintBn: string;
  letters: LearnLetterItem[];
}

export interface VowelLessonItem {
  id: string;
  symbol: string;
  nameEn: string;
  nameBn: string;
  ruleEn: string;
  ruleBn: string;
  examples: {
    arabic: string;
    soundEn: string;
    soundBn: string;
    spellEn: string;
    spellBn: string;
  }[];
}

export interface WordBuilderPart {
  arabic: string;
  soundEn: string;
  soundBn: string;
  color: string;
}

export interface WordBuilderCard {
  id: string;
  arabic: string;
  readEn: string;
  readBn: string;
  meaningEn: string;
  meaningBn: string;
  surahRef: string;
  nooraniSpellEn: string;
  nooraniSpellBn: string;
  parts: WordBuilderPart[];
}

export interface MinimalPairGroup {
  id: string;
  titleEn: string;
  titleBn: string;
  trapEn: string;
  trapBn: string;
  fixEn: string;
  fixBn: string;
  items: {
    letter: string;
    nameEn: string;
    nameBn: string;
    cueEn: string;
    cueBn: string;
    example: string;
  }[];
}

export interface TajweedRuleItem {
  id: TajweedTag;
  color: string;
  bgTint: string;
  titleEn: string;
  titleBn: string;
  countsLabel: string;
  ruleEn: string;
  ruleBn: string;
  tipEn: string;
  tipBn: string;
  examples: {
    arabic: string;
    readEn: string;
    readBn: string;
  }[];
}

export interface WaqfSignItem {
  symbol: string;
  nameEn: string;
  nameBn: string;
  actionEn: string;
  actionBn: string;
}

export interface PracticeWord {
  arabic: string;
  readEn: string;
  readBn: string;
  meaningEn: string;
  meaningBn: string;
  tajweed?: TajweedTag;
}

export interface PracticeSurah {
  number: number;
  nameEn: string;
  nameBn: string;
  nameAr: string;
  ayahs: {
    ayahNum: number;
    fullArabic: string;
    words: PracticeWord[];
  }[];
}

export interface LearnQuizQuestion {
  id: string;
  category: 'Shape' | 'Phonics' | 'Minimal Pair' | 'Tajweed' | 'Waqf';
  promptEn: string;
  promptBn: string;
  displayArabic?: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
}

export const SHAPE_FAMILIES: ShapeFamily[] = [
  {
    id: 1,
    titleEn: '1. Straight & Solo',
    titleBn: '১. সোজা ও লম্বা হরফ',
    hintEn: 'Tall vertical strokes — Alif never connects to the left.',
    hintBn: 'লম্বা খাড়া দাগ — আলিফ কখনো বামের হরফের সাথে জোড়া লাগে না।',
    letters: [
      {
        letter: 'ا',
        nameEn: 'Alif',
        nameBn: 'আলিফ',
        soundEn: 'a / aa',
        soundBn: 'আ / আ-কার',
        forms: { isolated: 'ا', initial: 'ا', medial: 'ـا', final: 'ـا', joinsLeft: false },
        makhrajEn: 'Open empty space of the mouth & throat.',
        makhrajBn: 'মুখ ও গলার ফাঁকা স্থান থেকে স্বাভাবিক শ্বাসে।',
        exampleWord: 'أَمَرَ',
        exampleReadEn: 'Amara',
        exampleReadBn: 'আমারা',
      },
      {
        letter: 'ل',
        nameEn: 'Laam',
        nameBn: 'লাম',
        soundEn: 'l',
        soundBn: 'ল',
        forms: { isolated: 'ل', initial: 'لـ', medial: 'ـلـ', final: 'ـل', joinsLeft: true },
        makhrajEn: 'Side edge of the tongue tip against upper front gums.',
        makhrajBn: 'জিহ্বার আগার কিনারা উপরের দাঁতের মাড়িতে লাগিয়ে।',
        exampleWord: 'لَهَبٍ',
        exampleReadEn: 'Lahabin',
        exampleReadBn: 'লাহাবিন',
      },
      {
        letter: 'ك',
        nameEn: 'Kaaf',
        nameBn: 'কাফ',
        soundEn: 'k (light)',
        soundBn: 'ক (হালকা)',
        forms: { isolated: 'ك', initial: 'كـ', medial: 'ـكـ', final: 'ـك', joinsLeft: true },
        makhrajEn: 'Back of tongue touching hard/soft palate (lighter than Qaaf).',
        makhrajBn: 'জিহ্বার গোড়ার একটু সামনে থেকে উপরের তালুতে লাগিয়ে (হালকা ক)।',
        exampleWord: 'كَتَبَ',
        exampleReadEn: 'Kataba',
        exampleReadBn: 'কাতাবা',
      },
    ],
  },
  {
    id: 2,
    titleEn: '2. Boat Family',
    titleBn: '২. নৌকা পরিবার',
    hintEn: 'Same curved base — only the dot count & position changes the letter!',
    hintBn: 'একই নৌকার আকৃতি — শুধু ফোঁটা (নুকতা) বদলালেই নতুন হরফ!',
    letters: [
      {
        letter: 'ب',
        nameEn: 'Baa',
        nameBn: 'বা',
        soundEn: 'b',
        soundBn: 'ব (১ নিচে)',
        forms: { isolated: 'ب', initial: 'بـ', medial: 'ـبـ', final: 'ـب', joinsLeft: true },
        makhrajEn: 'Closing the wet parts of both lips together.',
        makhrajBn: 'দুই ঠোঁটের ভেজা অংশ একসাথে মিলিয়ে।',
        exampleWord: 'بِسْمِ',
        exampleReadEn: 'Bismi',
        exampleReadBn: 'বিসমি',
      },
      {
        letter: 'ت',
        nameEn: 'Taa',
        nameBn: 'তা',
        soundEn: 't (soft)',
        soundBn: 'ত (২ উপরে)',
        forms: { isolated: 'ت', initial: 'تـ', medial: 'ـتـ', final: 'ـت', joinsLeft: true },
        makhrajEn: 'Tip of tongue touching base of upper front teeth.',
        makhrajBn: 'জিহ্বার আগা উপরের সামনের দুই দাঁতের গোড়ায় লাগিয়ে।',
        exampleWord: 'تَبَّ',
        exampleReadEn: 'Tabba',
        exampleReadBn: 'তাব্বা',
      },
      {
        letter: 'ث',
        nameEn: 'Thaa',
        nameBn: 'ছা',
        soundEn: 'th (thin)',
        soundBn: 'ছা (৩ উপরে)',
        forms: { isolated: 'ث', initial: 'ثـ', medial: 'ـثـ', final: 'ـث', joinsLeft: true },
        makhrajEn: 'Tip of tongue gently touching edge of upper front teeth.',
        makhrajBn: 'জিহ্বার আগা উপরের সামনের দাঁতের কিনারায় (দাঁতের মাঝে) রেখে।',
        exampleWord: 'ثُمَّ',
        exampleReadEn: 'Thumma',
        exampleReadBn: 'ছুম্মা',
      },
      {
        letter: 'ن',
        nameEn: 'Noon',
        nameBn: 'নূন',
        soundEn: 'n',
        soundBn: 'ন (১ উপরে)',
        forms: { isolated: 'ن', initial: 'نـ', medial: 'ـنـ', final: 'ـن', joinsLeft: true },
        makhrajEn: 'Tip of tongue touching upper gums with light nasal resonance.',
        makhrajBn: 'জিহ্বার আগা উপরের মাড়িতে লাগিয়ে।',
        exampleWord: 'نَصْرُ',
        exampleReadEn: 'Nasru',
        exampleReadBn: 'নাসরু',
      },
      {
        letter: 'ي',
        nameEn: 'Yaa',
        nameBn: 'ইয়া',
        soundEn: 'y / ee',
        soundBn: 'ইয় / ঈ (২ নিচে)',
        forms: { isolated: 'ي', initial: 'يـ', medial: 'ـيـ', final: 'ـي', joinsLeft: true },
        makhrajEn: 'Middle of tongue raised toward middle of hard palate.',
        makhrajBn: 'জিহ্বার মাঝখান উপরের তালুর মাঝখানে লাগিয়ে।',
        exampleWord: 'يَدَ',
        exampleReadEn: 'Yada',
        exampleReadBn: 'ইয়াদা',
      },
    ],
  },
  {
    id: 3,
    titleEn: '3. Belly Family',
    titleBn: '৩. পেটওয়ালা পরিবার',
    hintEn: 'Identical wave shape — dot inside, no dot, or dot above.',
    hintBn: 'একই আকৃতি — পেটে ১ ফোঁটা (জিম), ফাঁকা (হা), উপরে ১ ফোঁটা (খা)।',
    letters: [
      {
        letter: 'ج',
        nameEn: 'Jeem',
        nameBn: 'জীম',
        soundEn: 'j',
        soundBn: 'জ (পেটে ১ ফোঁটা)',
        forms: { isolated: 'ج', initial: 'جـ', medial: 'ـجـ', final: 'ـج', joinsLeft: true },
        makhrajEn: 'Middle of tongue firmly touching middle of upper palate.',
        makhrajBn: 'জিহ্বার মাঝখান উপরের তালুর সাথে শক্তভাবে লাগিয়ে।',
        exampleWord: 'جَمَلَ',
        exampleReadEn: 'Jamala',
        exampleReadBn: 'জামালা',
      },
      {
        letter: 'ح',
        nameEn: 'Haa',
        nameBn: 'হা (গলার)',
        soundEn: 'ḥ (sharp breath)',
        soundBn: 'হা (ফাঁকা — গলার মাঝ থেকে)',
        forms: { isolated: 'ح', initial: 'حـ', medial: 'ـحـ', final: 'ـح', joinsLeft: true },
        makhrajEn: 'Middle of throat — like gently fogging a mirror.',
        makhrajBn: 'কণ্ঠনালীর মাঝখান থেকে (আয়নায় ভাপ দেওয়ার মতো)।',
        exampleWord: 'حَمْدُ',
        exampleReadEn: 'Hamdu',
        exampleReadBn: 'হামদু',
      },
      {
        letter: 'خ',
        nameEn: 'Khaa',
        nameBn: 'খা',
        soundEn: 'kh (heavy)',
        soundBn: 'খ (উপরে ১ ফোঁটা)',
        forms: { isolated: 'خ', initial: 'خـ', medial: 'ـخـ', final: 'ـخ', joinsLeft: true },
        makhrajEn: 'Uppermost throat closest to mouth with heavy rasp.',
        makhrajBn: 'কণ্ঠনালীর উপরের অংশ থেকে হালকা ঘর্ষণসহ।',
        exampleWord: 'خَلَقَ',
        exampleReadEn: 'Khalaqa',
        exampleReadBn: 'খালাক্বা',
      },
    ],
  },
  {
    id: 4,
    titleEn: '4. Bent & Solo Pairs',
    titleBn: '৪. বাঁকা জোড়া (বামে জোড়া লাগে না)',
    hintEn: 'None of these 5 letters ever connect to the next letter on the left!',
    hintBn: 'এই ৫টি হরফ কখনোই বাম পাশের হরফের সাথে জোড়া লাগে না!',
    letters: [
      {
        letter: 'د',
        nameEn: 'Daal',
        nameBn: 'দাল',
        soundEn: 'd',
        soundBn: 'দ',
        forms: { isolated: 'د', initial: 'د', medial: 'ـد', final: 'ـد', joinsLeft: false },
        makhrajEn: 'Tip of tongue at the base of upper front incisors.',
        makhrajBn: 'জিহ্বার আগা উপরের দুই দাঁতের গোড়ায় লাগিয়ে।',
        exampleWord: 'دِيْنِ',
        exampleReadEn: 'Deeni',
        exampleReadBn: 'দীনি',
      },
      {
        letter: 'ذ',
        nameEn: 'Dhaal',
        nameBn: 'যাল',
        soundEn: 'dh (like "this")',
        soundBn: 'যাল (দাঁতের আগায়)',
        forms: { isolated: 'ذ', initial: 'ذ', medial: 'ـذ', final: 'ـذ', joinsLeft: false },
        makhrajEn: 'Tip of tongue gently between upper & lower front teeth.',
        makhrajBn: 'জিহ্বার আগা উপরের সামনের দাঁতের কিনারায় লাগিয়ে।',
        exampleWord: 'ذٰلِكَ',
        exampleReadEn: 'Dhaalika',
        exampleReadBn: 'যালিকা',
      },
      {
        letter: 'ر',
        nameEn: 'Raa',
        nameBn: 'রা',
        soundEn: 'r',
        soundBn: 'র',
        forms: { isolated: 'ر', initial: 'ر', medial: 'ـر', final: 'ـر', joinsLeft: false },
        makhrajEn: 'Tip & top ridge of tongue lightly tapping upper gums.',
        makhrajBn: 'জিহ্বার আগার পিঠ উপরের মাড়িতে হালকা লাগিয়ে।',
        exampleWord: 'رَبِّ',
        exampleReadEn: 'Rabbi',
        exampleReadBn: 'রাব্বি',
      },
      {
        letter: 'ز',
        nameEn: 'Zaay',
        nameBn: 'যা (শিষযুক্ত)',
        soundEn: 'z (buzz)',
        soundBn: 'যা (মৌমাছির মতো)',
        forms: { isolated: 'ز', initial: 'ز', medial: 'ـز', final: 'ـز', joinsLeft: false },
        makhrajEn: 'Tip of tongue near lower teeth with crisp buzzing sound.',
        makhrajBn: 'জিহ্বার আগা নিচের দাঁতের ভেতরের দিকে রেখে শিষসহ।',
        exampleWord: 'زَكٰوةَ',
        exampleReadEn: 'Zakaata',
        exampleReadBn: 'যাকাতা',
      },
      {
        letter: 'و',
        nameEn: 'Waaw',
        nameBn: 'ওয়াও',
        soundEn: 'w / oo',
        soundBn: 'ওয় / ঊ',
        forms: { isolated: 'و', initial: 'و', medial: 'ـو', final: 'ـو', joinsLeft: false },
        makhrajEn: 'Rounding both lips forward tightly like blowing.',
        makhrajBn: 'দুই ঠোঁট গোল করে সামনে বাড়িয়ে।',
        exampleWord: 'وَلَدَ',
        exampleReadEn: 'Walada',
        exampleReadBn: 'ওয়ালাদা',
      },
    ],
  },
  {
    id: 5,
    titleEn: '5. Teeth & Whistle',
    titleBn: '৫. দাঁতওয়ালা ও ভারী স-পরিবার',
    hintEn: 'First pair is light/smiling; second pair is heavy/full-mouth.',
    hintBn: 'প্রথম জোড়া হালকা ও পাতলা; পরের জোড়া ভারী ও মুখ ভরে।',
    letters: [
      {
        letter: 'س',
        nameEn: 'Seen',
        nameBn: 'সীন',
        soundEn: 's (light)',
        soundBn: 'স (হালকা)',
        forms: { isolated: 'س', initial: 'سـ', medial: 'ـسـ', final: 'ـس', joinsLeft: true },
        makhrajEn: 'Tip of tongue near lower incisors — light, smiling whistle.',
        makhrajBn: 'জিহ্বার আগা নিচের দাঁতের পেটে লাগিয়ে হালকা শিষসহ।',
        exampleWord: 'سَمِعَ',
        exampleReadEn: 'Sami‘a',
        exampleReadBn: 'সামিয়া',
      },
      {
        letter: 'ش',
        nameEn: 'Sheen',
        nameBn: 'শীন',
        soundEn: 'sh',
        soundBn: 'শ (৩ ফোঁটা)',
        forms: { isolated: 'ش', initial: 'شـ', medial: 'ـشـ', final: 'ـش', joinsLeft: true },
        makhrajEn: 'Middle of tongue near upper palate, air spreads softly.',
        makhrajBn: 'জিহ্বার মাঝখান তালুর কাছাকাছি রেখে বাতাস ছড়িয়ে।',
        exampleWord: 'شَكَرَ',
        exampleReadEn: 'Shakara',
        exampleReadBn: 'শাকারা',
      },
      {
        letter: 'ص',
        nameEn: 'Saad',
        nameBn: 'সাদ (ভারী)',
        soundEn: 'ṣ (heavy S)',
        soundBn: 'স (মুখ ভরে ভারী)',
        forms: { isolated: 'ص', initial: 'صـ', medial: 'ـصـ', final: 'ـص', joinsLeft: true },
        makhrajEn: 'Same spot as Seen, but lift back of tongue for a deep heavy S.',
        makhrajBn: 'সীনের জায়গা থেকেই জিহ্বার গোড়া উপরে তুলে ভারী করে।',
        exampleWord: 'صَمَدُ',
        exampleReadEn: 'Samadu',
        exampleReadBn: 'সামাদু',
      },
      {
        letter: 'ض',
        nameEn: 'Daad',
        nameBn: 'দ্বাদ (ভারী)',
        soundEn: 'ḍ (heavy D)',
        soundBn: 'দ-দ্ব (মাড়িতে লাগিয়ে)',
        forms: { isolated: 'ض', initial: 'ضـ', medial: 'ـضـ', final: 'ـض', joinsLeft: true },
        makhrajEn: 'Side edge of tongue pressing against upper molar teeth.',
        makhrajBn: 'জিহ্বার পাশ উপরের মাড়ির দাঁতের গোড়ায় লাগিয়ে ভারী করে।',
        exampleWord: 'ضَرَبَ',
        exampleReadEn: 'Daraba',
        exampleReadBn: 'দ্বারাবা',
      },
    ],
  },
  {
    id: 6,
    titleEn: '6. Tall Loop Pair',
    titleBn: '৬. ভারী লুপ জোড়া',
    hintEn: 'Both are heavy full-mouth letters — dot turns Taa into Zhaa.',
    hintBn: 'দুটিই ভারী (পুর-মোটা) হরফ — ফোঁটা দিলেই ত্বো থেকে য্বো।',
    letters: [
      {
        letter: 'ط',
        nameEn: 'Taa (Heavy)',
        nameBn: 'ত্বা (ভারী)',
        soundEn: 'ṭ (heavy T)',
        soundBn: 'ত্ব (ভারী ত)',
        forms: { isolated: 'ط', initial: 'طـ', medial: 'ـطـ', final: 'ـط', joinsLeft: true },
        makhrajEn: 'Tip of tongue at upper teeth base, back tongue raised high.',
        makhrajBn: 'উপরের দুই দাঁতের গোড়ায় জিহ্বার আগা, মুখ ভরে ভারী।',
        exampleWord: 'طَلَبَ',
        exampleReadEn: 'Talaba',
        exampleReadBn: 'ত্বালাবা',
      },
      {
        letter: 'ظ',
        nameEn: 'Zhaa (Heavy)',
        nameBn: 'য্বা (ভারী)',
        soundEn: 'ẓ (heavy TH)',
        soundBn: 'য্ব (দাঁতের আগায় ভারী)',
        forms: { isolated: 'ظ', initial: 'ظـ', medial: 'ـظـ', final: 'ـظ', joinsLeft: true },
        makhrajEn: 'Tip of tongue on upper teeth edge with full-mouth heaviness.',
        makhrajBn: 'জিহ্বার আগা দাঁতের কিনারায় রেখে মুখ ভরে ভারী করে।',
        exampleWord: 'ظَلَمَ',
        exampleReadEn: 'Zalama',
        exampleReadBn: 'য্বালামা',
      },
    ],
  },
  {
    id: 7,
    titleEn: '7. Deep Curve Pair',
    titleBn: '৭. গলার ও মুখ-খোলা জোড়া',
    hintEn: 'Deep throat squeeze for ‘Ayn; soft gargle for Ghayn.',
    hintBn: 'মাঝ-গলা চেপে আইন (ع), উপরের গলা থেকে গাইন (غ)।',
    letters: [
      {
        letter: 'ع',
        nameEn: '‘Ayn',
        nameBn: 'আইন',
        soundEn: '‘ (throat squeeze)',
        soundBn: 'আ‘ (গলা চেপে)',
        forms: { isolated: 'ع', initial: 'عـ', medial: 'ـعـ', final: 'ـع', joinsLeft: true },
        makhrajEn: 'Middle of throat gently compressed (never skip it!).',
        makhrajBn: 'কণ্ঠনালীর মাঝখান একটু চেপে গভীর স্বরে।',
        exampleWord: 'عَبَدَ',
        exampleReadEn: '‘Abada',
        exampleReadBn: 'আ‘বাদা',
      },
      {
        letter: 'غ',
        nameEn: 'Ghayn',
        nameBn: 'গাইন',
        soundEn: 'gh (like soft gargle)',
        soundBn: 'গ-ঘ (গড়গড় শব্দের মতো)',
        forms: { isolated: 'غ', initial: 'غـ', medial: 'ـغـ', final: 'ـغ', joinsLeft: true },
        makhrajEn: 'Uppermost throat closest to mouth, gentle gargle sound.',
        makhrajBn: 'কণ্ঠনালীর উপরের অংশ থেকে হালকা গড়গড় করে।',
        exampleWord: 'غَفَرَ',
        exampleReadEn: 'Ghafara',
        exampleReadBn: 'গ্বাফারা',
      },
    ],
  },
  {
    id: 8,
    titleEn: '8. Rounded & Soft',
    titleBn: '৮. গোল ও নরম হরফ',
    hintEn: 'Final 5 essential letters to complete all 29 Arabic letters!',
    hintBn: 'শেষ ৫টি হরফ — এই পরিবারেই ২৯টি আরবি হরফ সম্পূর্ণ!',
    letters: [
      {
        letter: 'ف',
        nameEn: 'Faa',
        nameBn: 'ফা',
        soundEn: 'f',
        soundBn: 'ফ (১ উপরে)',
        forms: { isolated: 'ف', initial: 'فـ', medial: 'ـفـ', final: 'ـف', joinsLeft: true },
        makhrajEn: 'Edges of upper front teeth lightly resting on inner lower lip.',
        makhrajBn: 'উপরের সামনের দাঁতের কিনারা নিচের ঠোঁটের ভেতরে লাগিয়ে।',
        exampleWord: 'فَتَحَ',
        exampleReadEn: 'Fataha',
        exampleReadBn: 'ফাতাহা',
      },
      {
        letter: 'ق',
        nameEn: 'Qaaf (Heavy)',
        nameBn: 'ক্বাফ (গভীর)',
        soundEn: 'q (deep throat K)',
        soundBn: 'ক্ব (২ উপরে — গভীর)',
        forms: { isolated: 'ق', initial: 'قـ', medial: 'ـقـ', final: 'ـق', joinsLeft: true },
        makhrajEn: 'Very back of tongue hitting the soft uvula deep inside.',
        makhrajBn: 'জিহ্বার একদম গোড়া উপরের নরম তালুতে লাগিয়ে গভীরভাবে।',
        exampleWord: 'قَالَ',
        exampleReadEn: 'Qaala',
        exampleReadBn: 'ক্বালা',
      },
      {
        letter: 'م',
        nameEn: 'Meem',
        nameBn: 'মীম',
        soundEn: 'm',
        soundBn: 'ম',
        forms: { isolated: 'م', initial: 'مـ', medial: 'ـمـ', final: 'ـم', joinsLeft: true },
        makhrajEn: 'Gently pressing the outer dry parts of both lips together.',
        makhrajBn: 'দুই ঠোঁটের শুকনো অংশ স্বাভাবিকভাবে মিলিয়ে।',
        exampleWord: 'مَلِكِ',
        exampleReadEn: 'Maliki',
        exampleReadBn: 'মালিকি',
      },
      {
        letter: 'ه',
        nameEn: 'Haa (Soft)',
        nameBn: 'হা (হালকা)',
        soundEn: 'h (chest breath)',
        soundBn: 'হ (বুক/গলার গোড়া থেকে)',
        forms: { isolated: 'ه', initial: 'هـ', medial: 'ـهـ', final: 'ـه', joinsLeft: true },
        makhrajEn: 'Deepest throat near chest — relaxed "h" breath.',
        makhrajBn: 'কণ্ঠনালীর একদম নিচ (বুকের কাছ) থেকে নরম স্বরে।',
        exampleWord: 'هُوَ',
        exampleReadEn: 'Huwa',
        exampleReadBn: 'হুয়া',
      },
      {
        letter: 'ء',
        nameEn: 'Hamzah',
        nameBn: 'হামযা',
        soundEn: '’ (sharp glottal)',
        soundBn: 'আ/ই/উ (ঝটকা স্বর)',
        forms: { isolated: 'ء', initial: 'أ', medial: 'ـئـ', final: 'ـؤ', joinsLeft: false },
        makhrajEn: 'Deepest throat — crisp vocal stop like start of "uh-oh".',
        makhrajBn: 'কণ্ঠনালীর নিচ থেকে স্পষ্ট ও সংক্ষিপ্ত ঝটকায়।',
        exampleWord: 'أَحَدٌ',
        exampleReadEn: 'Ahadun',
        exampleReadBn: 'আহাদুন',
      },
    ],
  },
];

export const VOWEL_LESSONS: VowelLessonItem[] = [
  {
    id: 'fatha',
    symbol: 'بَ',
    nameEn: 'Fatha (Zabar) — Short "a"',
    nameBn: 'যবর (ফাতহা) — হালকা "আ" ধ্বনি',
    ruleEn: 'Small slash above a letter. Open your mouth briefly (1 count).',
    ruleBn: 'হরফের উপরে ছোট দাগ। মুখ খুলে ১ মাত্রায় দ্রুত উচ্চারণ করুন।',
    examples: [
      { arabic: 'بَ', soundEn: 'Ba', soundBn: 'বা', spellEn: 'Baa Fatha: Ba', spellBn: 'বা যবর বা' },
      { arabic: 'تَ', soundEn: 'Ta', soundBn: 'তা', spellEn: 'Taa Fatha: Ta', spellBn: 'তা যবর তা' },
      { arabic: 'رَ', soundEn: 'Ra', soundBn: 'রা', spellEn: 'Raa Fatha: Ra', spellBn: 'রা যবর রা' },
    ],
  },
  {
    id: 'kasra',
    symbol: 'بِ',
    nameEn: 'Kasra (Zer) — Short "i"',
    nameBn: 'যের (কাসরা) — পরিষ্কার "ই" ধ্বনি',
    ruleEn: 'Small slash below a letter. Clean "ee/i" sound (NOT "e"!).',
    ruleBn: 'হরফের নিচে ছোট দাগ। স্পষ্ট "ই" উচ্চারণ করুন ("এ" নয়)।',
    examples: [
      { arabic: 'بِ', soundEn: 'Bi', soundBn: 'বি', spellEn: 'Baa Kasra: Bi', spellBn: 'বা যের বি' },
      { arabic: 'مِ', soundEn: 'Mi', soundBn: 'মি', spellEn: 'Meem Kasra: Mi', spellBn: 'মীম যের মি' },
      { arabic: 'لِ', soundEn: 'Li', soundBn: 'লি', spellEn: 'Laam Kasra: Li', spellBn: 'লাম যের লি' },
    ],
  },
  {
    id: 'damma',
    symbol: 'بُ',
    nameEn: 'Damma (Pesh) — Short "u"',
    nameBn: 'পেশ (দাম্মা) — গোল ঠোঁটে "উ" ধ্বনি',
    ruleEn: 'Mini Waaw curl above a letter. Round both lips forward (1 count).',
    ruleBn: 'হরফের উপরে ছোট ওয়াও চিহ্ন। ঠোঁট গোল করে "উ" উচ্চারণ করুন।',
    examples: [
      { arabic: 'بُ', soundEn: 'Bu', soundBn: 'বু', spellEn: 'Baa Damma: Bu', spellBn: 'বা পেশ বু' },
      { arabic: 'قُ', soundEn: 'Qu', soundBn: 'ক্বু', spellEn: 'Qaaf Damma: Qu', spellBn: 'ক্বাফ পেশ ক্বু' },
      { arabic: 'هُ', soundEn: 'Hu', soundBn: 'হু', spellEn: 'Haa Damma: Hu', spellBn: 'হা পেশ হু' },
    ],
  },
  {
    id: 'tanween',
    symbol: 'بً',
    nameEn: 'Tanween — Double Vowel ("-n" sound)',
    nameBn: 'তানভীন — দুই যবর / দুই যের / দুই পেশ',
    ruleEn: 'Adds an "n" sound at the end of a noun: -an, -in, -un.',
    ruleBn: 'শেষে "ন" ধ্বনি যুক্ত হয়: আন, ইন, উন।',
    examples: [
      { arabic: 'أَحَدًا', soundEn: 'Ahadan', soundBn: 'আহাদান', spellEn: 'Daal 2-Fatha: dan', spellBn: 'দাল দুই যবর দান' },
      { arabic: 'لَهَبٍ', soundEn: 'Lahabin', soundBn: 'লাহাবিন', spellEn: 'Baa 2-Kasra: bin', spellBn: 'বা দুই যের বিন' },
      { arabic: 'أَحَدٌ', soundEn: 'Ahadun', soundBn: 'আহাদুন', spellEn: 'Daal 2-Damma: dun', spellBn: 'দাল দুই পেশ দুন' },
    ],
  },
  {
    id: 'sukoon',
    symbol: 'أَبْ',
    nameEn: 'Sukoon (Jazm) — Stop & Join',
    nameBn: 'জযম / সুকূন — আগের হরফের সাথে ধরা',
    ruleEn: 'A quiet letter merges directly onto the previous vowelized letter.',
    ruleBn: 'জযমওয়ালা হরফটি আগের হরকতওয়ালা হরফের সাথে একটানে মিলে যায়।',
    examples: [
      { arabic: 'قُلْ', soundEn: 'Qul', soundBn: 'ক্বুল্', spellEn: 'Qaaf-Damma + Laam-Sukoon', spellBn: 'ক্বাফ লাম পেশ ক্বুল্' },
      { arabic: 'مِنْ', soundEn: 'Min', soundBn: 'মিন্', spellEn: 'Meem-Kasra + Noon-Sukoon', spellBn: 'মীম নূন যের মিন্' },
      { arabic: 'أَلْ', soundEn: 'Al', soundBn: 'আল্', spellEn: 'Alif-Fatha + Laam-Sukoon', spellBn: 'আলিফ লাম যবর আল্' },
    ],
  },
  {
    id: 'tashdeed',
    symbol: 'رَبِّ',
    nameEn: 'Tashdeed (Shaddah) — Double Press',
    nameBn: 'তাশদীদ — দুইবার জোর দিয়ে পড়া',
    ruleEn: 'Read the letter twice: first with a stop, then with its vowel.',
    ruleBn: 'হরফটি দুইবার পড়া হয়: একবার আগের হরফের সাথে আটকে, তারপর নিজের হরকত দিয়ে।',
    examples: [
      { arabic: 'رَبِّ', soundEn: 'Rab-bi', soundBn: 'রাব্-বি', spellEn: 'Raa-Baa Fatha, Baa Kasra', spellBn: 'রা বা যবর রাব্, বা যের বি' },
      { arabic: 'تَبَّ', soundEn: 'Tab-ba', soundBn: 'তাব্-বা', spellEn: 'Taa-Baa Fatha, Baa Fatha', spellBn: 'তা বা যবর তাব্, বা যবর বা' },
      { arabic: 'إِنَّ', soundEn: 'In-na', soundBn: 'ইন্-না', spellEn: 'Alif-Noon Kasra, Noon Fatha', spellBn: 'আলিফ নূন যের ইন্, নূন যবর না (গুন্নাহ)' },
    ],
  },
  {
    id: 'standing',
    symbol: 'رٰ',
    nameEn: 'Standing Harakat — Stretch 2 Counts',
    nameBn: 'খাড়া যবর / যের / উল্টো পেশ (১ আলিফ টান)',
    ruleEn: 'Hold the vowel smoothly for 2 counts (one Alif stretch).',
    ruleBn: '১ আলিফ পরিমাণ (প্রায় ২ মাত্রা) টেনে পড়ুন।',
    examples: [
      { arabic: 'مٰلِكِ', soundEn: 'Maa-li-ki', soundBn: 'মা-লি-কি', spellEn: 'Meem Standing Fatha: Maa', spellBn: 'মীম খাড়া যবর মা' },
      { arabic: 'رَحْمٰنِ', soundEn: 'Rah-maa-ni', soundBn: 'রাহ্-মা-নি', spellEn: 'Meem Standing Fatha: maa', spellBn: 'মীম খাড়া যবর মা' },
      { arabic: 'لَهُۥ', soundEn: 'La-hoo', soundBn: 'লা-হূ', spellEn: 'Haa Inverted Damma: hoo', spellBn: 'হা উল্টো পেশ হূ' },
    ],
  },
];

const PART_COLORS = ['#22C55E', '#38BDF8', '#F59E0B', '#A78BFA'];

export const WORD_BUILDER_CARDS: WordBuilderCard[] = [
  {
    id: 'wb-1',
    arabic: 'رَبِّ',
    readEn: 'Rabbi',
    readBn: 'রাব্বি',
    meaningEn: 'Lord / Sustainer',
    meaningBn: 'রব / প্রতিপালক',
    surahRef: 'Al-Fatiha 1:2',
    nooraniSpellEn: 'Raa-Baa Fatha Rab, Baa Kasra bi → Rabbi',
    nooraniSpellBn: 'রা বা যবর রাব্, বা যের বি → রাব্বি',
    parts: [
      { arabic: 'رَبْ', soundEn: 'Rab', soundBn: 'রাব্', color: PART_COLORS[0] },
      { arabic: 'بِ', soundEn: 'bi', soundBn: 'বি', color: PART_COLORS[1] },
    ],
  },
  {
    id: 'wb-2',
    arabic: 'قُلْ',
    readEn: 'Qul',
    readBn: 'ক্বুল্',
    meaningEn: 'Say!',
    meaningBn: 'বলো!',
    surahRef: 'Al-Ikhlas 112:1',
    nooraniSpellEn: 'Qaaf-Laam Damma → Qul',
    nooraniSpellBn: 'ক্বাফ লাম পেশ → ক্বুল্',
    parts: [
      { arabic: 'قُ', soundEn: 'Qu', soundBn: 'ক্বু', color: PART_COLORS[0] },
      { arabic: 'لْ', soundEn: 'l', soundBn: 'ল্', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-3',
    arabic: 'بِسْمِ',
    readEn: 'Bismi',
    readBn: 'বিস্মি',
    meaningEn: 'In the name of',
    meaningBn: 'নামে',
    surahRef: 'Al-Fatiha 1:1',
    nooraniSpellEn: 'Baa-Seen Kasra Bis, Meem Kasra mi → Bismi',
    nooraniSpellBn: 'বা সীন যের বিস্, মীম যের মি → বিস্মি',
    parts: [
      { arabic: 'بِسْ', soundEn: 'Bis', soundBn: 'বিস্', color: PART_COLORS[0] },
      { arabic: 'مِ', soundEn: 'mi', soundBn: 'মি', color: PART_COLORS[1] },
    ],
  },
  {
    id: 'wb-4',
    arabic: 'مَلِكِ',
    readEn: 'Maliki',
    readBn: 'মালিকি',
    meaningEn: 'King / Master',
    meaningBn: 'অধিপতি / মালিক',
    surahRef: 'An-Nas 114:2',
    nooraniSpellEn: 'Meem Fatha Ma, Laam Kasra li, Kaaf Kasra ki',
    nooraniSpellBn: 'মীম যবর মা, লাম যের লি, কাফ যের কি',
    parts: [
      { arabic: 'مَ', soundEn: 'Ma', soundBn: 'মা', color: PART_COLORS[0] },
      { arabic: 'لِ', soundEn: 'li', soundBn: 'লি', color: PART_COLORS[1] },
      { arabic: 'كِ', soundEn: 'ki', soundBn: 'কি', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-5',
    arabic: 'كَتَبَ',
    readEn: 'Kataba',
    readBn: 'কাতাবা',
    meaningEn: 'He wrote / prescribed',
    meaningBn: 'তিনি লিখেছেন / ফরজ করেছেন',
    surahRef: 'Al-Baqara 2:183',
    nooraniSpellEn: 'Kaaf Ka, Taa Ta, Baa Ba → Kataba',
    nooraniSpellBn: 'কাফ যবর কা, তা যবর তা, বা যবর বা → কাতাবা',
    parts: [
      { arabic: 'كَ', soundEn: 'Ka', soundBn: 'কা', color: PART_COLORS[0] },
      { arabic: 'تَ', soundEn: 'ta', soundBn: 'তা', color: PART_COLORS[1] },
      { arabic: 'بَ', soundEn: 'ba', soundBn: 'বা', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-6',
    arabic: 'قَالَ',
    readEn: 'Qaala',
    readBn: 'ক্বা-লা',
    meaningEn: 'He said',
    meaningBn: 'তিনি বললেন',
    surahRef: 'Frequent Quran Word',
    nooraniSpellEn: 'Qaaf-Alif Fatha Qaa, Laam Fatha la',
    nooraniSpellBn: 'ক্বাফ আলিফ যবর ক্বা, লাম যবর লা',
    parts: [
      { arabic: 'قَا', soundEn: 'Qaa', soundBn: 'ক্বা-', color: PART_COLORS[2] },
      { arabic: 'لَ', soundEn: 'la', soundBn: 'লা', color: PART_COLORS[0] },
    ],
  },
  {
    id: 'wb-7',
    arabic: 'خَلَقَ',
    readEn: 'Khalaqa',
    readBn: 'খালাক্বা',
    meaningEn: 'He created',
    meaningBn: 'তিনি সৃষ্টি করেছেন',
    surahRef: 'Al-Alaq 96:1',
    nooraniSpellEn: 'Khaa Kha, Laam la, Qaaf qa → Khalaqa',
    nooraniSpellBn: 'খা যবর খা, লাম যবর লা, ক্বাফ যবর ক্বা',
    parts: [
      { arabic: 'خَ', soundEn: 'Kha', soundBn: 'খা', color: PART_COLORS[0] },
      { arabic: 'لَ', soundEn: 'la', soundBn: 'লা', color: PART_COLORS[1] },
      { arabic: 'قَ', soundEn: 'qa', soundBn: 'ক্বা', color: PART_COLORS[3] },
    ],
  },
  {
    id: 'wb-8',
    arabic: 'أَحَدٌ',
    readEn: 'Ahadun',
    readBn: 'আহাদুন',
    meaningEn: 'The One',
    meaningBn: 'একক / অদ্বিতীয়',
    surahRef: 'Al-Ikhlas 112:1',
    nooraniSpellEn: 'Hamzah A, Haa ha, Daal 2-Damma dun',
    nooraniSpellBn: 'হামযা যবর আ, হা যবর হা, দাল দুই পেশ দুন',
    parts: [
      { arabic: 'أَ', soundEn: 'A', soundBn: 'আ', color: PART_COLORS[0] },
      { arabic: 'حَ', soundEn: 'ha', soundBn: 'হা', color: PART_COLORS[1] },
      { arabic: 'دٌ', soundEn: 'dun', soundBn: 'দুন', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-9',
    arabic: 'الْحَمْدُ',
    readEn: 'Al-Hamdu',
    readBn: 'আল-হামদু',
    meaningEn: 'All praise',
    meaningBn: 'সকল প্রশংসা',
    surahRef: 'Al-Fatiha 1:2',
    nooraniSpellEn: 'Alif-Laam Al, Haa-Meem Ham, Daal du',
    nooraniSpellBn: 'আলিফ লাম যবর আল্, হা মীম যবর হাম্, দাল পেশ দু',
    parts: [
      { arabic: 'اَلْ', soundEn: 'Al', soundBn: 'আল্', color: PART_COLORS[0] },
      { arabic: 'حَمْ', soundEn: 'ham', soundBn: 'হাম্', color: PART_COLORS[1] },
      { arabic: 'دُ', soundEn: 'du', soundBn: 'দু', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-10',
    arabic: 'الرَّحْمٰنِ',
    readEn: 'Ar-Rahmaani',
    readBn: 'আর-রাহ্‌মানি',
    meaningEn: 'The Most Gracious',
    meaningBn: 'পরম করুণাময়',
    surahRef: 'Al-Fatiha 1:1',
    nooraniSpellEn: 'Alif-Raa Ar, Raa-Haa Rah, Meem Standing maa, Noon ni',
    nooraniSpellBn: 'আলিফ রা যবর আর্, রা হা যবর রাহ্, মীম খাড়া যবর মা, নূন যের নি',
    parts: [
      { arabic: 'اَرْ', soundEn: 'Ar', soundBn: 'আর্', color: PART_COLORS[0] },
      { arabic: 'رَحْ', soundEn: 'rah', soundBn: 'রাহ্', color: PART_COLORS[1] },
      { arabic: 'مٰ', soundEn: 'maa', soundBn: 'মা-', color: PART_COLORS[2] },
      { arabic: 'نِ', soundEn: 'ni', soundBn: 'নি', color: PART_COLORS[3] },
    ],
  },
  {
    id: 'wb-11',
    arabic: 'إِيَّاكَ',
    readEn: 'Iyyaaka',
    readBn: 'ইয়্যা-কা',
    meaningEn: 'You alone',
    meaningBn: 'শুধু আপনারই',
    surahRef: 'Al-Fatiha 1:5',
    nooraniSpellEn: 'Hamzah-Yaa Iy, Yaa-Alif yaa, Kaaf ka',
    nooraniSpellBn: 'হামযা ইয়া যের ইয়্, ইয়া আলিফ যবর ইয়া-, কাফ যবর কা',
    parts: [
      { arabic: 'إِيْ', soundEn: 'Iy', soundBn: 'ইয়্', color: PART_COLORS[0] },
      { arabic: 'يَا', soundEn: 'yaa', soundBn: 'ইয়া-', color: PART_COLORS[2] },
      { arabic: 'كَ', soundEn: 'ka', soundBn: 'কা', color: PART_COLORS[1] },
    ],
  },
  {
    id: 'wb-12',
    arabic: 'نَعْبُدُ',
    readEn: 'Na‘budu',
    readBn: 'না‘বুদু',
    meaningEn: 'We worship',
    meaningBn: 'আমরা ইবাদত করি',
    surahRef: 'Al-Fatiha 1:5',
    nooraniSpellEn: 'Noon-‘Ayn Na‘, Baa bu, Daal du',
    nooraniSpellBn: 'নূন আইন যবর না‘, বা পেশ বু, দাল পেশ দু',
    parts: [
      { arabic: 'نَعْ', soundEn: 'Na‘', soundBn: 'না‘', color: PART_COLORS[0] },
      { arabic: 'بُ', soundEn: 'bu', soundBn: 'বু', color: PART_COLORS[1] },
      { arabic: 'دُ', soundEn: 'du', soundBn: 'দু', color: PART_COLORS[2] },
    ],
  },
  {
    id: 'wb-13',
    arabic: 'الصِّرَاطَ',
    readEn: 'As-Siraata',
    readBn: 'আস-সিরাত্বা',
    meaningEn: 'The path',
    meaningBn: 'পথ',
    surahRef: 'Al-Fatiha 1:6',
    nooraniSpellEn: 'Alif-Saad As, Saad Si, Raa-Alif raa, Taa ta',
    nooraniSpellBn: 'আলিফ সাদ যবর আস্, সাদ যের সি, রা আলিফ যবর রা, ত্বা যবর ত্বা',
    parts: [
      { arabic: 'اَصْ', soundEn: 'As', soundBn: 'আস্', color: PART_COLORS[0] },
      { arabic: 'صِ', soundEn: 'si', soundBn: 'সি', color: PART_COLORS[1] },
      { arabic: 'رَا', soundEn: 'raa', soundBn: 'রা-', color: PART_COLORS[2] },
      { arabic: 'طَ', soundEn: 'ta', soundBn: 'ত্বা', color: PART_COLORS[3] },
    ],
  },
  {
    id: 'wb-14',
    arabic: 'الصَّمَدُ',
    readEn: 'As-Samadu',
    readBn: 'আস-সামাদু',
    meaningEn: 'The Eternal Refuge',
    meaningBn: 'অমুখাপেক্ষী / চিরস্থায়ী আশ্রয়',
    surahRef: 'Al-Ikhlas 112:2',
    nooraniSpellEn: 'Alif-Saad As, Saad Sa, Meem ma, Daal du',
    nooraniSpellBn: 'আলিফ সাদ যবর আস্, সাদ যবর সা, মীম যবর মা, দাল পেশ দু',
    parts: [
      { arabic: 'اَصْ', soundEn: 'As', soundBn: 'আস্', color: PART_COLORS[0] },
      { arabic: 'صَ', soundEn: 'sa', soundBn: 'সা', color: PART_COLORS[1] },
      { arabic: 'مَ', soundEn: 'ma', soundBn: 'মা', color: PART_COLORS[2] },
      { arabic: 'دُ', soundEn: 'du', soundBn: 'দু', color: PART_COLORS[3] },
    ],
  },
  {
    id: 'wb-15',
    arabic: 'الْفَلَقِ',
    readEn: 'Al-Falaqi',
    readBn: 'আল-ফালাক্বি',
    meaningEn: 'The Daybreak',
    meaningBn: 'ভোর / ঊষা',
    surahRef: 'Al-Falaq 113:1',
    nooraniSpellEn: 'Alif-Laam Al, Faa Fa, Laam la, Qaaf qi',
    nooraniSpellBn: 'আলিফ লাম যবর আল্, ফা যবর ফা, লাম যবর লা, ক্বাফ যের ক্বি',
    parts: [
      { arabic: 'اَلْ', soundEn: 'Al', soundBn: 'আল্', color: PART_COLORS[0] },
      { arabic: 'فَ', soundEn: 'fa', soundBn: 'ফা', color: PART_COLORS[1] },
      { arabic: 'لَ', soundEn: 'la', soundBn: 'লা', color: PART_COLORS[2] },
      { arabic: 'قِ', soundEn: 'qi', soundBn: 'ক্বি', color: PART_COLORS[3] },
    ],
  },
  {
    id: 'wb-16',
    arabic: 'النَّاسِ',
    readEn: 'An-Naasi',
    readBn: 'আন্-না-সি',
    meaningEn: 'Mankind',
    meaningBn: 'মানবজাতি',
    surahRef: 'An-Nas 114:1',
    nooraniSpellEn: 'Alif-Noon An (Ghunnah), Noon-Alif Naa, Seen si',
    nooraniSpellBn: 'আলিফ নূন যবর আন্ (গুন্নাহ), নূন আলিফ যবর না-, সীন যের সি',
    parts: [
      { arabic: 'اَنْ', soundEn: 'An', soundBn: 'আন্ (গুন্নাহ)', color: PART_COLORS[0] },
      { arabic: 'نَا', soundEn: 'naa', soundBn: 'না-', color: PART_COLORS[2] },
      { arabic: 'سِ', soundEn: 'si', soundBn: 'সি', color: PART_COLORS[1] },
    ],
  },
];

export const MINIMAL_PAIRS: MinimalPairGroup[] = [
  {
    id: 'mp-s',
    titleEn: 'The 3 "S" Letters',
    titleBn: '৩টি "স" হরফের পার্থক্য',
    trapEn: 'Non-Arabs & Bengalis often pronounce all three as a flat "S" (স).',
    trapBn: 'অনেকেই এই তিনটিকেই সাধারণ বাংলা "স" উচ্চারণ করে ফেলেন।',
    fixEn: 'Keep tongue smiling for س, fill your mouth for ص, place tongue tip on teeth edge for ث.',
    fixBn: 'সীন হালকা, সাদ মুখ ভরে ভারী, এবং ছা বলার সময় জিহ্বার আগা দাঁতের মাঝে দেখা যাবে।',
    items: [
      { letter: 'س', nameEn: 'Seen', nameBn: 'সীন', cueEn: 'Light whistle', cueBn: 'হালকা শিষ', example: 'سَمِعَ' },
      { letter: 'ص', nameEn: 'Saad', nameBn: 'সাদ', cueEn: 'Heavy full mouth', cueBn: 'মুখ ভরে ভারী', example: 'صَمَدُ' },
      { letter: 'ث', nameEn: 'Thaa', nameBn: 'ছা', cueEn: 'Tongue between teeth', cueBn: 'দাঁতের আগায়', example: 'ثُمَّ' },
    ],
  },
  {
    id: 'mp-z',
    titleEn: 'The 4 "Z / D" Letters',
    titleBn: '৪টি "জ / য / দ্ব" হরফের পার্থক্য',
    trapEn: 'Blending ز, ذ, ظ, and ض into one plain "Z/J" sound.',
    trapBn: 'সবগুলোকে একসাথে সাধারণ "জ" বা "দ" বলে ফেলা সবচেয়ে সাধারণ ভুল।',
    fixEn: 'Buzz for ز, tongue-tip on teeth for ذ, heavy tongue-tip for ظ, side of tongue against upper molars for ض.',
    fixBn: 'যা শিষসহ, যাল দাঁতের আগায় হালকা, য্বা দাঁতের আগায় ভারী, দ্বাদ মাড়ির দাঁতে চাপ দিয়ে।',
    items: [
      { letter: 'ز', nameEn: 'Zaay', nameBn: 'যা', cueEn: 'Sharp buzz', cueBn: 'শিষযুক্ত', example: 'زَكٰوةَ' },
      { letter: 'ذ', nameEn: 'Dhaal', nameBn: 'যাল', cueEn: 'Soft interdental', cueBn: 'দাঁতের আগায়', example: 'ذٰلِكَ' },
      { letter: 'ظ', nameEn: 'Zhaa', nameBn: 'য্বা', cueEn: 'Heavy interdental', cueBn: 'ভারী দাঁতের আগায়', example: 'ظَلَمَ' },
      { letter: 'ض', nameEn: 'Daad', nameBn: 'দ্বাদ', cueEn: 'Side on molars', cueBn: 'মাড়ির দাঁতে', example: 'ضَرَبَ' },
    ],
  },
  {
    id: 'mp-h',
    titleEn: 'Sharp vs Soft "H"',
    titleBn: 'গলার "হা" বনাম হালকা "হ"',
    trapEn: 'Reading ح as soft chest "হ" (ه), losing the crisp middle-throat sound.',
    trapBn: 'ح কে বুক থেকে সাধারণ "হ" বলে ফেললে শব্দের অর্থ বদলে যেতে পারে।',
    fixEn: 'Imagine fogging a mirror with warm breath from mid-throat for ح. Relax for ه.',
    fixBn: 'আয়নায় ভাপ দেওয়ার মতো মাঝ-গলা চেপে ح বলুন; আর স্বাভাবিক নরম স্বরে ه বলুন।',
    items: [
      { letter: 'ح', nameEn: 'Haa (Throat)', nameBn: 'হা (গলার মাঝ)', cueEn: 'Fogging mirror', cueBn: 'ভাপ দেওয়ার মতো', example: 'حَمْدُ' },
      { letter: 'ه', nameEn: 'Haa (Chest)', nameBn: 'হা (নরম)', cueEn: 'Soft relaxed "h"', cueBn: 'নরম শ্বাস', example: 'هُوَ' },
    ],
  },
  {
    id: 'mp-ayn',
    titleEn: '‘Ayn vs Hamzah',
    titleBn: 'আইন (ع) বনাম হামযা (أ)',
    trapEn: 'Skipping the throat squeeze and pronouncing ع like a plain vowel (আ).',
    trapBn: 'আইনকে সাধারণ আলিফ/আ বলে ফেললে কুরআনের উচ্চারণ অশুদ্ধ হয়।',
    fixEn: 'Gently tighten the middle throat muscle for ع; keep أ crisp and short.',
    fixBn: 'গলার মাঝখানে হালকা চাপ দিয়ে ع বলুন; হামযা ঝটকা ও সংক্ষিপ্ত।',
    items: [
      { letter: 'ع', nameEn: '‘Ayn', nameBn: 'আইন', cueEn: 'Deep mid-throat', cueBn: 'গলা চেপে', example: 'عَلِيمٌ' },
      { letter: 'أ', nameEn: 'Hamzah', nameBn: 'হামযা', cueEn: 'Crisp stop', cueBn: 'স্পষ্ট ঝটকা', example: 'أَلِيمٌ' },
    ],
  },
  {
    id: 'mp-qk',
    titleEn: 'Deep Qaaf vs Light Kaaf',
    titleBn: 'গভীর ক্বাফ (ق) বনাম হালকা কাফ (ك)',
    trapEn: 'Pronouncing ق like normal Bengali "ক" (ك).',
    trapBn: 'ق আর ك দুটোকেই সাধারণ "ক" বলা।',
    fixEn: 'Drop the back of the tongue deep against the uvula for ق; push forward for ك.',
    fixBn: 'জিহ্বার একদম গোড়া থেকে ভারীভাবে ق বলুন; সামনের তালু থেকে হালকা ك।',
    items: [
      { letter: 'ق', nameEn: 'Qaaf', nameBn: 'ক্বাফ', cueEn: 'Deep & heavy', cueBn: 'গভীর ও ভারী', example: 'قُلْ' },
      { letter: 'ك', nameEn: 'Kaaf', nameBn: 'কাফ', cueEn: 'Forward & light', cueBn: 'হালকা ও পাতলা', example: 'كُلْ' },
    ],
  },
  {
    id: 'mp-tt',
    titleEn: 'Soft Taa vs Heavy Taa',
    titleBn: 'হালকা তা (ت) বনাম ভারী ত্বা (ط)',
    trapEn: 'Flattening heavy ط into a thin ত.',
    trapBn: 'ভারী ত্বা-কে হালকা "ত" বানিয়ে ফেলা।',
    fixEn: 'Keep mouth thin for ت; raise back of tongue and round sound for ط.',
    fixBn: 'ت বলুন পাতলা মুখে; ط বলার সময় মুখ ভরে ভারী আওয়াজ করুন।',
    items: [
      { letter: 'ت', nameEn: 'Taa', nameBn: 'তা', cueEn: 'Light & thin', cueBn: 'হালকা ও পাতলা', example: 'تَابَ' },
      { letter: 'ط', nameEn: 'Taa (Heavy)', nameBn: 'ত্বা', cueEn: 'Heavy full-mouth', cueBn: 'মুখ ভরে ভারী', example: 'طَابَ' },
    ],
  },
];

export const TAJWEED_RULES: TajweedRuleItem[] = [
  {
    id: 'ghunnah',
    color: '#22C55E',
    bgTint: 'rgba(34,197,94,0.14)',
    titleEn: 'Green — Ghunnah (Nasal Hum)',
    titleBn: 'সবুজ — গুন্নাহ (নাক দিয়ে গুনগুন)',
    countsLabel: '2 counts • ২ মাত্রা',
    ruleEn: 'Hold the sound gently inside your nose on نّ , مّ or hidden Noon Sakin.',
    ruleBn: 'নূন ও মীমে তাশদীদ (نّ , مّ) অথবা ইখফা/ইদগামে নাক দিয়ে ২ মাত্রা গুনগুন করে পড়ুন।',
    tipEn: 'Pinch-nose check: if sound stops when you pinch your nose, you are doing Ghunnah right!',
    tipBn: 'টিপস: নাক ধরে দেখুন — আওয়াজ বন্ধ হয়ে গেলে বুঝবেন গুন্নাহ সঠিক হচ্ছে!',
    examples: [
      { arabic: 'إِنَّ', readEn: 'In-na (hum 2 counts)', readBn: 'ইন্‌না (২ মাত্রা গুনগুন)' },
      { arabic: 'ثُمَّ', readEn: 'Thum-ma (hum 2 counts)', readBn: 'ছুম্মা (২ মাত্রা গুনগুন)' },
      { arabic: 'النَّاسِ', readEn: 'An-naasi', readBn: 'আন্‌নাসি' },
    ],
  },
  {
    id: 'qalqalah',
    color: '#38BDF8',
    bgTint: 'rgba(56,189,248,0.14)',
    titleEn: 'Blue — Qalqalah (Echo Bounce)',
    titleBn: 'নীল — কলকলাহ (হালকা প্রতিধ্বনি)',
    countsLabel: 'ق ط ب ج د',
    ruleEn: 'When any of the 5 letters (ق ط ب ج د) has a Sukoon (or stops at end of Ayah), give a crisp echo bounce.',
    ruleBn: 'এই ৫টি হরফে (ক্বা, ত্বা, বা, জীম, দাল) জযম থাকলে বা ওয়াকফ করলে হালকা প্রতিধ্বনি (ধাক্কা) দিয়ে ছাড়ুন।',
    tipEn: 'Remember the word “Qutb Jad” (قُطْبُ جَدٍّ) — do NOT swallow the ending flatly!',
    tipBn: 'মনে রাখার সূত্র: “ক্বুত্ববু জাদ্দিন” — শেষের অক্ষর চুপ করে মেরে ফেলবেন না।',
    examples: [
      { arabic: 'أَحَدٌ', readEn: 'Ahad(e) — bounce on د', readBn: 'আহাদ্ (হালকা প্রতিধ্বনি)' },
      { arabic: 'الْفَلَقِ', readEn: 'Al-Falaq(e) — bounce on ق', readBn: 'আল-ফালাক্ব্ (ধাক্কা)' },
      { arabic: 'لَمْ يَلِدْ', readEn: 'Lam yalid(e)', readBn: 'লাম ইয়ালিদ‌্' },
    ],
  },
  {
    id: 'madd',
    color: '#F59E0B',
    bgTint: 'rgba(245,158,11,0.14)',
    titleEn: 'Amber — Madd (Smooth Stretch)',
    titleBn: 'কমলা — মদ্দ (টেনে পড়া)',
    countsLabel: '2 / 4 counts',
    ruleEn: 'Stretch vowel sounds smoothly when followed by Alif/Waaw/Yaa Madd or a wavy sign ( ۤ ).',
    ruleBn: 'হরকতের পরে খালি আলিফ/ওয়াও/ইয়া বা বাঁকা চিহ্ন ( ۤ ) থাকলে ২ বা ৪ মাত্রা টেনে পড়ুন।',
    tipEn: 'Tap fingers slowly: 2 taps for natural Madd, 4 taps when you see the wave mark ( ۤ ).',
    tipBn: 'আঙুলে গুনে নিন: সাধারণ মদ্দে ২ মাত্রা, মোটা ঢেউ চিহ্নে ( ۤ ) ৪ মাত্রা টান।',
    examples: [
      { arabic: 'قَالَ', readEn: 'Qaa-la (2 counts)', readBn: 'ক্বা-লা (২ মাত্রা)' },
      { arabic: 'وَلَا الضَّالِّينَ', readEn: 'Wa lad-daaall-leen (4–6)', readBn: 'ওয়ালাদ্দোয়াল্লীন (লম্বা টান)' },
      { arabic: 'جَاءَ', readEn: 'Jaaa-a (4 counts)', readBn: 'জা-আ (৪ মাত্রা)' },
    ],
  },
];

export const WAQF_SIGNS: WaqfSignItem[] = [
  { symbol: 'مـ', nameEn: 'Mandatory Stop', nameBn: 'লাযিম (অবশ্যই থামুন)', actionEn: 'Must pause here', actionBn: 'এখানে থামা জরুরি' },
  { symbol: 'ط', nameEn: 'Clear Stop', nameBn: 'মুতলাক (থামা উত্তম)', actionEn: 'Best to stop', actionBn: 'থামা উত্তম' },
  { symbol: 'ج', nameEn: 'Optional Stop', nameBn: 'জায়েজ (ইচ্ছামতো)', actionEn: 'Stop or continue', actionBn: 'থামতে বা মিলিয়ে পড়তে পারেন' },
  { symbol: 'ز', nameEn: 'Keep Going', nameBn: 'মুজাওওয়ায', actionEn: 'Better not to stop', actionBn: 'না থামাই ভালো' },
  { symbol: 'قف', nameEn: 'Preferred Pause', nameBn: 'ওয়াকফ', actionEn: 'Stop if possible', actionBn: 'থামা ভালো' },
  { symbol: 'لا', nameEn: 'Do Not Stop', nameBn: 'মামনু (থামবেন না)', actionEn: 'Continue reading', actionBn: 'না থেমে পড়ে যান' },
];

export const PRACTICE_SURAHS: PracticeSurah[] = [
  {
    number: 1,
    nameEn: 'Al-Fatiha',
    nameBn: 'সূরা আল-ফাতিহা',
    nameAr: 'الفاتحة',
    ayahs: [
      {
        ayahNum: 1,
        fullArabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
        words: [
          { arabic: 'بِسْمِ', readEn: 'Bismi', readBn: 'বিস্মি', meaningEn: 'In the name of', meaningBn: 'নামে' },
          { arabic: 'اللّٰهِ', readEn: 'Allahi', readBn: 'আল্লাহি', meaningEn: 'Allah', meaningBn: 'আল্লাহর', tajweed: 'madd' },
          { arabic: 'الرَّحْمٰنِ', readEn: 'Ar-Rahmaani', readBn: 'আর-রাহ্‌মানি', meaningEn: 'Most Gracious', meaningBn: 'পরম করুণাময়', tajweed: 'madd' },
          { arabic: 'الرَّحِيْمِ', readEn: 'Ar-Raheem', readBn: 'আর-রাহীম', meaningEn: 'Most Merciful', meaningBn: 'অসীম দয়ালু', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 2,
        fullArabic: 'الْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ',
        words: [
          { arabic: 'الْحَمْدُ', readEn: 'Al-Hamdu', readBn: 'আল-হামদু', meaningEn: 'All praise', meaningBn: 'সকল প্রশংসা' },
          { arabic: 'لِلّٰهِ', readEn: 'Lillahi', readBn: 'লিল্লাহি', meaningEn: 'be to Allah', meaningBn: 'আল্লাহর জন্য' },
          { arabic: 'رَبِّ', readEn: 'Rabbi', readBn: 'রাব্বি', meaningEn: 'Lord of', meaningBn: 'প্রতিপালক' },
          { arabic: 'الْعٰلَمِيْنَ', readEn: 'Al-‘Aalameen', readBn: 'আল-আ‘লামীন', meaningEn: 'all worlds', meaningBn: 'সকল জগতের', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 3,
        fullArabic: 'الرَّحْمٰنِ الرَّحِيْمِ',
        words: [
          { arabic: 'الرَّحْمٰنِ', readEn: 'Ar-Rahmaani', readBn: 'আর-রাহ্‌মানি', meaningEn: 'The Most Gracious', meaningBn: 'পরম করুণাময়', tajweed: 'madd' },
          { arabic: 'الرَّحِيْمِ', readEn: 'Ar-Raheem', readBn: 'আর-রাহীম', meaningEn: 'The Most Merciful', meaningBn: 'অসীম দয়ালু', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 4,
        fullArabic: 'مٰلِكِ يَوْمِ الدِّيْنِ',
        words: [
          { arabic: 'مٰلِكِ', readEn: 'Maaliki', readBn: 'মালিকি', meaningEn: 'Master of', meaningBn: 'অধিপতি', tajweed: 'madd' },
          { arabic: 'يَوْمِ', readEn: 'Yawmi', readBn: 'ইয়াওমি', meaningEn: 'the Day of', meaningBn: 'দিনের' },
          { arabic: 'الدِّيْنِ', readEn: 'Ad-Deen', readBn: 'আদ-দীন', meaningEn: 'Judgment', meaningBn: 'প্রতিফল/বিচারের', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 5,
        fullArabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِيْنُ',
        words: [
          { arabic: 'إِيَّاكَ', readEn: 'Iyyaaka', readBn: 'ইয়্যাকা', meaningEn: 'You alone', meaningBn: 'আপনারই', tajweed: 'madd' },
          { arabic: 'نَعْبُدُ', readEn: 'Na‘budu', readBn: 'না‘বুদু', meaningEn: 'we worship', meaningBn: 'আমরা ইবাদত করি' },
          { arabic: 'وَإِيَّاكَ', readEn: 'Wa iyyaaka', readBn: 'ওয়া ইয়্যাকা', meaningEn: 'and You alone', meaningBn: 'এবং আপনারই', tajweed: 'madd' },
          { arabic: 'نَسْتَعِيْنُ', readEn: 'Nasta‘een', readBn: 'নাস্তা‘ঈন', meaningEn: 'we seek help', meaningBn: 'সাহায্য চাই', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 6,
        fullArabic: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيْمَ',
        words: [
          { arabic: 'اهْدِنَا', readEn: 'Ihdinaa', readBn: 'ইহদিনা', meaningEn: 'Guide us', meaningBn: 'আমাদের পথ দেখান', tajweed: 'madd' },
          { arabic: 'الصِّرَاطَ', readEn: 'As-Siraatal', readBn: 'আস-সিরাতাল', meaningEn: 'to the path', meaningBn: 'পথে', tajweed: 'madd' },
          { arabic: 'الْمُسْتَقِيْمَ', readEn: 'Mustaqeem', readBn: 'মুস্তাকীম', meaningEn: 'the straight', meaningBn: 'সরল/সঠিক', tajweed: 'madd' },
        ],
      },
      {
        ayahNum: 7,
        fullArabic: 'صِرَاطَ الَّذِيْنَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوْبِ عَلَيْهِمْ وَلَا الضَّآلِّيْنَ',
        words: [
          { arabic: 'صِرَاطَ', readEn: 'Siraata', readBn: 'সিরাতা', meaningEn: 'The path of', meaningBn: 'পথ', tajweed: 'madd' },
          { arabic: 'الَّذِيْنَ', readEn: 'Alladheena', readBn: 'আল্লাযীনা', meaningEn: 'those', meaningBn: 'তাদের', tajweed: 'madd' },
          { arabic: 'أَنْعَمْتَ', readEn: 'An‘amta', readBn: 'আন‘আমতা', meaningEn: 'You favored', meaningBn: 'আপনি অনুগ্রহ করেছেন' },
          { arabic: 'عَلَيْهِمْ', readEn: '‘Alayhim', readBn: '‘আলাইহিম', meaningEn: 'upon them', meaningBn: 'তাদের ওপর' },
          { arabic: 'غَيْرِ', readEn: 'Ghayril', readBn: 'গাইরিল', meaningEn: 'not of', meaningBn: 'নয়' },
          { arabic: 'الْمَغْضُوْبِ', readEn: 'Maghdoobi', readBn: 'মাগদূবি', meaningEn: 'those who earned anger', meaningBn: 'অভিশপ্তদের', tajweed: 'madd' },
          { arabic: 'عَلَيْهِمْ', readEn: '‘Alayhim', readBn: '‘আলাইহিম', meaningEn: 'upon them', meaningBn: 'তাদের ওপর' },
          { arabic: 'وَلَا', readEn: 'Wa laa', readBn: 'ওয়া লা', meaningEn: 'and not', meaningBn: 'এবং না' },
          { arabic: 'الضَّآلِّيْنَ', readEn: 'Ad-Daalleen', readBn: 'আদ-দ্বাল্লীন', meaningEn: 'those who went astray', meaningBn: 'পথভ্রষ্টদের', tajweed: 'madd' },
        ],
      },
    ],
  },
  {
    number: 112,
    nameEn: 'Al-Ikhlas',
    nameBn: 'সূরা আল-ইখলাস',
    nameAr: 'الإخلاص',
    ayahs: [
      {
        ayahNum: 1,
        fullArabic: 'قُلْ هُوَ اللّٰهُ أَحَدٌ',
        words: [
          { arabic: 'قُلْ', readEn: 'Qul', readBn: 'ক্বুল্', meaningEn: 'Say', meaningBn: 'বলুন' },
          { arabic: 'هُوَ', readEn: 'Huwa', readBn: 'হুয়া', meaningEn: 'He is', meaningBn: 'তিনি' },
          { arabic: 'اللّٰهُ', readEn: 'Allahu', readBn: 'আল্লাহু', meaningEn: 'Allah', meaningBn: 'আল্লাহ', tajweed: 'madd' },
          { arabic: 'أَحَدٌ', readEn: 'Ahad', readBn: 'আহাদ্', meaningEn: 'the One', meaningBn: 'একক', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 2,
        fullArabic: 'اللّٰهُ الصَّمَدُ',
        words: [
          { arabic: 'اللّٰهُ', readEn: 'Allahu', readBn: 'আল্লাহু', meaningEn: 'Allah', meaningBn: 'আল্লাহ', tajweed: 'madd' },
          { arabic: 'الصَّمَدُ', readEn: 'As-Samad', readBn: 'আস-সামাদ্', meaningEn: 'Eternal Refuge', meaningBn: 'অমুখাপেক্ষী', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 3,
        fullArabic: 'لَمْ يَلِدْ وَلَمْ يُوْلَدْ',
        words: [
          { arabic: 'لَمْ', readEn: 'Lam', readBn: 'লাম্', meaningEn: 'Neither', meaningBn: 'না' },
          { arabic: 'يَلِدْ', readEn: 'Yalid', readBn: 'ইয়ালিদ‌্', meaningEn: 'He begets', meaningBn: 'জন্ম দিয়েছেন', tajweed: 'qalqalah' },
          { arabic: 'وَلَمْ', readEn: 'Wa lam', readBn: 'ওয়া লাম্', meaningEn: 'nor', meaningBn: 'এবং না' },
          { arabic: 'يُوْلَدْ', readEn: 'Yoolad', readBn: 'ইয়ূলাদ‌্', meaningEn: 'is He born', meaningBn: 'জন্ম নিয়েছেন', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 4,
        fullArabic: 'وَلَمْ يَكُنْ لَّهُ كُفُوًا أَحَدٌ',
        words: [
          { arabic: 'وَلَمْ', readEn: 'Wa lam', readBn: 'ওয়া লাম্', meaningEn: 'And not', meaningBn: 'এবং না' },
          { arabic: 'يَكُنْ', readEn: 'Yakun', readBn: 'ইয়াকুন', meaningEn: 'is there', meaningBn: 'রয়েছে' },
          { arabic: 'لَّهُ', readEn: 'Lahoo', readBn: 'লাহু', meaningEn: 'to Him', meaningBn: 'তাঁর' },
          { arabic: 'كُفُوًا', readEn: 'Kufuwan', readBn: 'কুফুওয়ান', meaningEn: 'equivalent', meaningBn: 'সমতুল্য' },
          { arabic: 'أَحَدٌ', readEn: 'Ahad', readBn: 'আহাদ্', meaningEn: 'anyone', meaningBn: 'কেউই', tajweed: 'qalqalah' },
        ],
      },
    ],
  },
  {
    number: 113,
    nameEn: 'Al-Falaq',
    nameBn: 'সূরা আল-ফালাক',
    nameAr: 'الفلق',
    ayahs: [
      {
        ayahNum: 1,
        fullArabic: 'قُلْ أَعُوْذُ بِرَبِّ الْفَلَقِ',
        words: [
          { arabic: 'قُلْ', readEn: 'Qul', readBn: 'ক্বুল্', meaningEn: 'Say', meaningBn: 'বলুন' },
          { arabic: 'أَعُوْذُ', readEn: 'A‘oodhu', readBn: 'আ‘ঊযু', meaningEn: 'I seek refuge', meaningBn: 'আমি আশ্রয় চাই', tajweed: 'madd' },
          { arabic: 'بِرَبِّ', readEn: 'Birabbi', readBn: 'বিরাব্বি', meaningEn: 'in the Lord of', meaningBn: 'প্রতিপালকের' },
          { arabic: 'الْفَلَقِ', readEn: 'Al-Falaq', readBn: 'আল-ফালাক্ব্', meaningEn: 'the daybreak', meaningBn: 'ভোরের', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 2,
        fullArabic: 'مِنْ شَرِّ مَا خَلَقَ',
        words: [
          { arabic: 'مِنْ', readEn: 'Min', readBn: 'মিন্', meaningEn: 'From', meaningBn: 'থেকে', tajweed: 'ghunnah' },
          { arabic: 'شَرِّ', readEn: 'Sharri', readBn: 'শাররি', meaningEn: 'the evil of', meaningBn: 'অনিষ্ট' },
          { arabic: 'مَا', readEn: 'Maa', readBn: 'মা-', meaningEn: 'that which', meaningBn: 'যা কিছু', tajweed: 'madd' },
          { arabic: 'خَلَقَ', readEn: 'Khalaq', readBn: 'খালাক্ব্', meaningEn: 'He created', meaningBn: 'তিনি সৃষ্টি করেছেন', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 3,
        fullArabic: 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ',
        words: [
          { arabic: 'وَمِنْ', readEn: 'Wa min', readBn: 'ওয়া মিন', meaningEn: 'And from', meaningBn: 'এবং থেকে', tajweed: 'ghunnah' },
          { arabic: 'شَرِّ', readEn: 'Sharri', readBn: 'শাররি', meaningEn: 'the evil of', meaningBn: 'অনিষ্ট' },
          { arabic: 'غَاسِقٍ', readEn: 'Ghaasiqin', readBn: 'গাসিক্বিন', meaningEn: 'darkness', meaningBn: 'অন্ধকারের', tajweed: 'madd' },
          { arabic: 'إِذَا', readEn: 'Idhaa', readBn: 'ইযা', meaningEn: 'when', meaningBn: 'যখন', tajweed: 'madd' },
          { arabic: 'وَقَبَ', readEn: 'Waqab', readBn: 'ওয়াক্বাব', meaningEn: 'it settles', meaningBn: 'গভীর হয়', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 4,
        fullArabic: 'وَمِنْ شَرِّ النَّفّٰثٰتِ فِي الْعُقَدِ',
        words: [
          { arabic: 'وَمِنْ', readEn: 'Wa min', readBn: 'ওয়া মিন', meaningEn: 'And from', meaningBn: 'এবং থেকে', tajweed: 'ghunnah' },
          { arabic: 'شَرِّ', readEn: 'Sharri', readBn: 'শাররি', meaningEn: 'the evil of', meaningBn: 'অনিষ্ট' },
          { arabic: 'النَّفّٰثٰتِ', readEn: 'An-Naffaathaati', readBn: 'আন-নাফফাছাতি', meaningEn: 'blowers in', meaningBn: 'ফুঁকদানকারিণীদের', tajweed: 'ghunnah' },
          { arabic: 'فِي', readEn: 'Fil', readBn: 'ফিল', meaningEn: 'into the', meaningBn: 'মধ্যে' },
          { arabic: 'الْعُقَدِ', readEn: '‘Uqad', readBn: '‘উক্বাদ', meaningEn: 'knots', meaningBn: 'গিঁটের', tajweed: 'qalqalah' },
        ],
      },
      {
        ayahNum: 5,
        fullArabic: 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ',
        words: [
          { arabic: 'وَمِنْ', readEn: 'Wa min', readBn: 'ওয়া মিন', meaningEn: 'And from', meaningBn: 'এবং থেকে', tajweed: 'ghunnah' },
          { arabic: 'شَرِّ', readEn: 'Sharri', readBn: 'শাররি', meaningEn: 'the evil of', meaningBn: 'অনিষ্ট' },
          { arabic: 'حَاسِدٍ', readEn: 'Haasidin', readBn: 'হাসিদিন', meaningEn: 'an envier', meaningBn: 'হিংসুকের', tajweed: 'madd' },
          { arabic: 'إِذَا', readEn: 'Idhaa', readBn: 'ইযা', meaningEn: 'when', meaningBn: 'যখন', tajweed: 'madd' },
          { arabic: 'حَسَدَ', readEn: 'Hasad', readBn: 'হাসাদ', meaningEn: 'he envies', meaningBn: 'সে হিংসা করে', tajweed: 'qalqalah' },
        ],
      },
    ],
  },
  {
    number: 114,
    nameEn: 'An-Nas',
    nameBn: 'সূরা আন-নাস',
    nameAr: 'الناس',
    ayahs: [
      {
        ayahNum: 1,
        fullArabic: 'قُلْ أَعُوْذُ بِرَبِّ النَّاسِ',
        words: [
          { arabic: 'قُلْ', readEn: 'Qul', readBn: 'ক্বুল্', meaningEn: 'Say', meaningBn: 'বলুন' },
          { arabic: 'أَعُوْذُ', readEn: 'A‘oodhu', readBn: 'আ‘ঊযু', meaningEn: 'I seek refuge', meaningBn: 'আমি আশ্রয় চাই', tajweed: 'madd' },
          { arabic: 'بِرَبِّ', readEn: 'Birabbi', readBn: 'বিরাব্বি', meaningEn: 'in the Lord of', meaningBn: 'প্রতিপালকের' },
          { arabic: 'النَّاسِ', readEn: 'An-Naas', readBn: 'আন্‌নাস', meaningEn: 'mankind', meaningBn: 'মানুষের', tajweed: 'ghunnah' },
        ],
      },
      {
        ayahNum: 2,
        fullArabic: 'مَلِكِ النَّاسِ',
        words: [
          { arabic: 'مَلِكِ', readEn: 'Maliki', readBn: 'মালিকি', meaningEn: 'Sovereign of', meaningBn: 'অধিপতি' },
          { arabic: 'النَّاسِ', readEn: 'An-Naas', readBn: 'আন্‌নাস', meaningEn: 'mankind', meaningBn: 'মানুষের', tajweed: 'ghunnah' },
        ],
      },
      {
        ayahNum: 3,
        fullArabic: 'إِلٰهِ النَّاسِ',
        words: [
          { arabic: 'إِلٰهِ', readEn: 'Ilaahi', readBn: 'ইলাহি', meaningEn: 'God of', meaningBn: 'উপাস্য', tajweed: 'madd' },
          { arabic: 'النَّاسِ', readEn: 'An-Naas', readBn: 'আন্‌নাস', meaningEn: 'mankind', meaningBn: 'মানুষের', tajweed: 'ghunnah' },
        ],
      },
      {
        ayahNum: 4,
        fullArabic: 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
        words: [
          { arabic: 'مِنْ', readEn: 'Min', readBn: 'মিন্', meaningEn: 'From', meaningBn: 'থেকে', tajweed: 'ghunnah' },
          { arabic: 'شَرِّ', readEn: 'Sharri', readBn: 'শাররি', meaningEn: 'the evil of', meaningBn: 'অনিষ্ট' },
          { arabic: 'الْوَسْوَاسِ', readEn: 'Al-Waswaasil', readBn: 'আল-ওয়াসওয়াসিল', meaningEn: 'the whisperer', meaningBn: 'কুমন্ত্রণাদাতার', tajweed: 'madd' },
          { arabic: 'الْخَنَّاسِ', readEn: 'Khannaas', readBn: 'খান্নাস', meaningEn: 'who withdraws', meaningBn: 'আত্মগোপনকারী', tajweed: 'ghunnah' },
        ],
      },
      {
        ayahNum: 5,
        fullArabic: 'الَّذِيْ يُوَسْوِسُ فِيْ صُدُوْرِ النَّاسِ',
        words: [
          { arabic: 'الَّذِيْ', readEn: 'Alladhee', readBn: 'আল্লাযী', meaningEn: 'Who', meaningBn: 'যে', tajweed: 'madd' },
          { arabic: 'يُوَسْوِسُ', readEn: 'Yuwaswisu', readBn: 'ইউওয়াসওয়িসু', meaningEn: 'whispers', meaningBn: 'কুমন্ত্রণা দেয়' },
          { arabic: 'فِيْ', readEn: 'Fee', readBn: 'ফী', meaningEn: 'into', meaningBn: 'মধ্যে', tajweed: 'madd' },
          { arabic: 'صُدُوْرِ', readEn: 'Sudoorin', readBn: 'সুদূরিন', meaningEn: 'the chests of', meaningBn: 'অন্তরসমূহে', tajweed: 'madd' },
          { arabic: 'النَّاسِ', readEn: 'Naas', readBn: 'নাস', meaningEn: 'mankind', meaningBn: 'মানুষের', tajweed: 'ghunnah' },
        ],
      },
      {
        ayahNum: 6,
        fullArabic: 'مِنَ الْجِنَّةِ وَالنَّاسِ',
        words: [
          { arabic: 'مِنَ', readEn: 'Minal', readBn: 'মিনাল', meaningEn: 'From among', meaningBn: 'মধ্য থেকে' },
          { arabic: 'الْجِنَّةِ', readEn: 'Jinnati', readBn: 'জিন্নতি', meaningEn: 'the jinn', meaningBn: 'জিন', tajweed: 'ghunnah' },
          { arabic: 'وَالنَّاسِ', readEn: 'Wan-Naas', readBn: 'ওয়ান-নাস', meaningEn: 'and mankind', meaningBn: 'ও মানুষের', tajweed: 'ghunnah' },
        ],
      },
    ],
  },
];

export const LEARN_QUIZ: LearnQuizQuestion[] = [
  {
    id: 'q1',
    category: 'Shape',
    promptEn: 'Which letter has 1 dot BELOW the boat shape?',
    promptBn: 'নৌকা আকৃতির নিচে ১টি ফোঁটা থাকলে কোন হরফ হয়?',
    displayArabic: 'ب',
    audioText: 'ب',
    options: ['Baa (বা)', 'Noon (নূন)', 'Taa (তা)', 'Yaa (ইয়া)'],
    correctIndex: 0,
    explanationEn: 'One dot below is Baa (ب). One dot above is Noon (ن).',
    explanationBn: 'নিচে ১ ফোঁটা = বা (ب), উপরে ১ ফোঁটা = নূন (ن)।',
  },
  {
    id: 'q2',
    category: 'Shape',
    promptEn: 'Which letter is the "Belly Family" letter with NO dot?',
    promptBn: 'পেটওয়ালা পরিবারের ফোঁটাবিহীন হরফ কোনটি?',
    displayArabic: 'ح',
    audioText: 'ح',
    options: ['Jeem (জীম)', 'Haa (হা — গলার)', 'Khaa (খা)', 'Daal (দাল)'],
    correctIndex: 1,
    explanationEn: 'No dot = Haa (ح) from the middle of the throat.',
    explanationBn: 'ফোঁটা না থাকলে গলার মাঝখানের হা (ح)।',
  },
  {
    id: 'q3',
    category: 'Shape',
    promptEn: 'Which group of letters NEVER joins to the left?',
    promptBn: 'নিচের কোন হরফগুলো কখনোই বাম পাশে জোড়া লাগে না?',
    options: ['ب ت ث', 'د ذ ر ز و', 'س ش ص', 'ف ق م'],
    correctIndex: 1,
    explanationEn: 'Alif (ا) plus د ذ ر ز و never connect to the next letter on the left.',
    explanationBn: 'আলিফ (ا) ও د ذ ر ز و কখনোই বামের হরফের সাথে যুক্ত হয় না।',
  },
  {
    id: 'q4',
    category: 'Phonics',
    promptEn: 'How do you read this letter with Kasra (যের)?',
    promptBn: 'যের (Kasra) যুক্ত এই হরফটির সঠিক উচ্চারণ কী?',
    displayArabic: 'مِ',
    audioText: 'مِ',
    options: ['Ma (মা)', 'Mi (মি)', 'Mu (মু)', 'Me (মে)'],
    correctIndex: 1,
    explanationEn: 'Kasra always gives a clean "i" sound — Mi (মি), never "Me".',
    explanationBn: 'যের সবসময় পরিষ্কার "ই" ধ্বনি দেয় — মি (Mi)।',
  },
  {
    id: 'q5',
    category: 'Phonics',
    promptEn: 'What does Tashdeed ( ّ ) tell you to do?',
    promptBn: 'তাশদীদ ( ّ ) চিহ্নের অর্থ কী?',
    displayArabic: 'رَبِّ',
    audioText: 'رَبِّ',
    options: ['Skip the letter', 'Stretch 4 counts', 'Double-press the letter', 'Pause silently'],
    correctIndex: 2,
    explanationEn: 'Tashdeed doubles the consonant: Rab-bi.',
    explanationBn: 'তাশদীদ হরফটিকে দুইবার জোর দিয়ে পড়তে বলে: রাব্-বি।',
  },
  {
    id: 'q6',
    category: 'Phonics',
    promptEn: 'Read this Quranic word directly:',
    promptBn: 'এই কুরআনের শব্দটির সঠিক উচ্চারণ কী?',
    displayArabic: 'قُلْ',
    audioText: 'قُلْ',
    options: ['Qala', 'Qul', 'Qil', 'Kul'],
    correctIndex: 1,
    explanationEn: 'Qaaf with Damma + Laam with Sukoon = Qul (Say!).',
    explanationBn: 'ক্বাফ পেশ ক্বু + লাম জযম ল্ = ক্বুল্ (বলো!)।',
  },
  {
    id: 'q7',
    category: 'Phonics',
    promptEn: 'What sound does Tanween ( ٌ ) add at the end?',
    promptBn: 'দুই পেশ ( ٌ ) শেষে কোন ধ্বনি যোগ করে?',
    displayArabic: 'أَحَدٌ',
    audioText: 'أَحَدٌ',
    options: ['-an', '-in', '-un', '-aa'],
    correctIndex: 2,
    explanationEn: 'Double Damma (Tanween) adds "-un": Ahadun.',
    explanationBn: 'দুই পেশ শেষে "-উন" যোগ করে: আহাদুন।',
  },
  {
    id: 'q8',
    category: 'Minimal Pair',
    promptEn: 'Which letter is pronounced by placing the tongue tip gently between the front teeth?',
    promptBn: 'জিহ্বার আগা সামনের দাঁতের মাঝে রেখে কোন হরফটি পড়তে হয়?',
    displayArabic: 'ث',
    audioText: 'ث',
    options: ['س (Seen)', 'ص (Saad)', 'ث (Thaa)', 'ش (Sheen)'],
    correctIndex: 2,
    explanationEn: 'Thaa (ث) is interdental — check in a mirror!',
    explanationBn: 'ছা (ث) পড়ার সময় জিহ্বার আগা দাঁতের মাঝে দেখা যাবে।',
  },
  {
    id: 'q9',
    category: 'Minimal Pair',
    promptEn: 'Which heavy letter presses the side of the tongue against the upper molars?',
    promptBn: 'জিহ্বার পাশ উপরের মাড়ির দাঁতে লাগিয়ে কোন ভারী হরফ পড়া হয়?',
    displayArabic: 'ض',
    audioText: 'ض',
    options: ['ز (Zaay)', 'ض (Daad)', 'د (Daal)', 'ج (Jeem)'],
    correctIndex: 1,
    explanationEn: 'Daad (ض) is unique to Arabic — side edge of tongue against upper molars.',
    explanationBn: 'দ্বাদ (ض) উচ্চারণ হয় জিহ্বার পাশ উপরের মাড়ির দাঁতে লাগিয়ে।',
  },
  {
    id: 'q10',
    category: 'Minimal Pair',
    promptEn: 'How do you correctly produce Qaaf (ق)?',
    promptBn: 'ক্বাফ (ق) কীভাবে শুদ্ধভাবে উচ্চারণ করবেন?',
    displayArabic: 'ق',
    audioText: 'ق',
    options: ['Same as Bengali ক', 'Deep back of tongue / uvula', 'Between the lips', 'From the nose'],
    correctIndex: 1,
    explanationEn: 'Qaaf (ق) comes deep from the uvula/back palate — heavier than Kaaf (ك).',
    explanationBn: 'ক্বাফ (ق) আসে জিহ্বার একদম গোড়া থেকে গভীর ও ভারী স্বরে।',
  },
  {
    id: 'q11',
    category: 'Minimal Pair',
    promptEn: 'Which "H" sounds like gently fogging a mirror from mid-throat?',
    promptBn: 'আয়নায় ভাপ দেওয়ার মতো মাঝ-গলা থেকে কোন "হা" উচ্চারণ হয়?',
    displayArabic: 'ح',
    audioText: 'ح',
    options: ['ه (Soft Haa)', 'ح (Throat Haa)', 'خ (Khaa)', 'أ (Hamzah)'],
    correctIndex: 1,
    explanationEn: 'ح comes from the middle throat with crisp warm breath.',
    explanationBn: 'ح কণ্ঠনালীর মাঝখান থেকে স্পষ্ট ঘর্ষণসহ বের হয়।',
  },
  {
    id: 'q12',
    category: 'Tajweed',
    promptEn: 'What does GREEN highlight mean in our 3-color Tajweed guide?',
    promptBn: '৩-রঙের তাজবীদে সবুজ (Green) রঙ কী বোঝায়?',
    displayArabic: 'إِنَّ',
    audioText: 'إِنَّ',
    options: ['Stop completely', 'Echo bounce (Qalqalah)', 'Nasal hum (Ghunnah)', 'Skip letter'],
    correctIndex: 2,
    explanationEn: 'Green = Ghunnah (2-count nasal hum). Test by pinching your nose!',
    explanationBn: 'সবুজ = গুন্নাহ (নাক দিয়ে ২ মাত্রা গুনগুন)।',
  },
  {
    id: 'q13',
    category: 'Tajweed',
    promptEn: 'Which 5 letters make up Qalqalah (Blue Echo Bounce)?',
    promptBn: 'কোন ৫টি হরফে কলকলাহ (নীল প্রতিধ্বনি) হয়?',
    options: ['ق ط ب ج د', 'ا و ي ن م', 'س ش ص ض ط', 'ف ق ك ل م'],
    correctIndex: 0,
    explanationEn: 'Remember “Qutb Jad” (ق ط ب ج د).',
    explanationBn: 'মনে রাখার সূত্র: ক্বুত্ববু জাদ্দিন (ق ط ب ج د)।',
  },
  {
    id: 'q14',
    category: 'Tajweed',
    promptEn: 'What does AMBER highlight tell you to do?',
    promptBn: 'কমলা (Amber) হাইলাইট কী নির্দেশ করে?',
    displayArabic: 'قَالَ',
    audioText: 'قَالَ',
    options: ['Stop sharply', 'Stretch the vowel (Madd)', 'Read silently', 'Repeat 3 times'],
    correctIndex: 1,
    explanationEn: 'Amber = Madd (smoothly stretch 2, 4, or 6 counts).',
    explanationBn: 'কমলা = মদ্দ (২, ৪ বা ৬ মাত্রা টেনে পড়া)।',
  },
  {
    id: 'q15',
    category: 'Waqf',
    promptEn: 'What does the stopping sign ( لا ) mean inside the Quran?',
    promptBn: 'কুরআনের মাঝে ( لا ) চিহ্ন থাকলে কী করতে হয়?',
    displayArabic: 'لا',
    options: ['Mandatory stop', 'Do NOT stop — continue', 'Repeat Ayah', 'End of Surah'],
    correctIndex: 1,
    explanationEn: 'Laa (لا) means do not pause here; keep reading so meaning stays intact.',
    explanationBn: '( لا ) মানে এখানে থামবেন না — অর্থ ঠিক রাখতে মিলিয়ে পড়ে যান।',
  },
  {
    id: 'q16',
    category: 'Waqf',
    promptEn: 'What does the stopping sign ( مـ ) mean?',
    promptBn: '( مـ ) ওয়াকফ চিহ্নের মানে কী?',
    displayArabic: 'مـ',
    options: ['Mandatory stop (Lazim)', 'Do not stop', 'Optional stop', 'Whisper softly'],
    correctIndex: 0,
    explanationEn: 'Meem (مـ) marks a mandatory stop (Waqf Lazim).',
    explanationBn: '( مـ ) চিহ্ন হলো ওয়াকফে লাযিম — এখানে অবশ্যই থামতে হবে।',
  },
];
