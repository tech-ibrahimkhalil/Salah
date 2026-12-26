export interface PurityStep {
  step: number;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
  dua?: {
    arabic: string;
    transliterationEn: string;
    transliterationBn: string;
    translationEn: string;
    translationBn: string;
  };
}

export interface PuritySectionData {
  id: 'wudu' | 'ghusl' | 'tayammum';
  titleEn: string;
  titleBn: string;
  arabicTitle: string;
  summaryEn: string;
  summaryBn: string;
  fardTitleEn: string;
  fardTitleBn: string;
  fardItemsEn: string[];
  fardItemsBn: string[];
  steps: PurityStep[];
  extraTitleEn?: string;
  extraTitleBn?: string;
  extraItemsEn?: string[];
  extraItemsBn?: string[];
}

export const PURITY_GUIDE: PuritySectionData[] = [
  {
    id: 'wudu',
    titleEn: 'Wudu (Ablution)',
    titleBn: 'অযু (পবিত্রতা)',
    arabicTitle: 'الوضوء',
    summaryEn:
      'Spiritual and physical purification required before Salah, touching the Mushaf, and Tawaf.',
    summaryBn:
      'নামাজ, কুরআন স্পর্শ ও তাওয়াফের পূর্বে আত্মিক ও শারীরিক পবিত্রতা অর্জনের নিয়ম।',
    fardTitleEn: '4 Fard (Obligatory Acts of Wudu)',
    fardTitleBn: 'অযুর ৪টি ফরজ',
    fardItemsEn: [
      'Wash the entire face once (hairline to chin, ear to ear).',
      'Wash both arms including elbows once.',
      'Wipe (Masah) one-fourth of the head once.',
      'Wash both feet including ankles once.',
    ],
    fardItemsBn: [
      'সম্পূর্ণ মুখমণ্ডল একবার ধৌত করা (চুলের গোড়া থেকে থুতনি, এক কান থেকে অন্য কান পর্যন্ত)।',
      'কনুইসহ দুই হাত একবার ধৌত করা।',
      'মাথার চার ভাগের এক ভাগ একবার মাসাহ করা।',
      'টাখনুসহ দুই পা একবার ধৌত করা।',
    ],
    steps: [
      {
        step: 1,
        titleEn: 'Intention & Bismillah',
        titleBn: 'নিয়ত ও বিসমিল্লাহ',
        detailEn: 'Make a sincere intention in your heart for Wudu and say Bismillah.',
        detailBn: 'মনে মনে পবিত্রতার নিয়ত করে বিসমিল্লাহ বলে শুরু করুন।',
        dua: {
          arabic: 'بِسْمِ اللَّهِ',
          transliterationEn: 'Bismillah',
          transliterationBn: 'বিসমিল্লাহ',
          translationEn: 'In the name of Allah.',
          translationBn: 'আল্লাহর নামে।',
        },
      },
      {
        step: 2,
        titleEn: 'Wash Both Hands (3×)',
        titleBn: 'উভয় হাত কব্জি পর্যন্ত ধোয়া (৩ বার)',
        detailEn: 'Wash right hand then left hand up to the wrists, interlacing fingers.',
        detailBn: 'আঙুল খেলালসহ ডান হাত ও বাম হাত কব্জি পর্যন্ত ৩ বার ধৌত করুন।',
      },
      {
        step: 3,
        titleEn: 'Rinse the Mouth (3×)',
        titleBn: 'কুলি করা (৩ বার)',
        detailEn: 'Rinse thoroughly (gargle gently if not fasting) and clean teeth with Miswak if available.',
        detailBn: 'রোজা না থাকলে গড়গড়াসহ ভালোভাবে ৩ বার কুলি করুন।',
      },
      {
        step: 4,
        titleEn: 'Clean the Nose (3×)',
        titleBn: 'নাকে পানি দেওয়া ও পরিষ্কার করা (৩ বার)',
        detailEn: 'Sniff water gently with the right hand and blow out cleanly with the left hand.',
        detailBn: 'ডান হাতে নরমভাবে নাকে পানি দিয়ে বাম হাত দিয়ে পরিষ্কার করুন।',
      },
      {
        step: 5,
        titleEn: 'Wash the Face (3×)',
        titleBn: 'মুখমণ্ডল ধৌত করা (৩ বার)',
        detailEn: 'Wash the entire face from hairline to below chin and from ear to ear (comb thick beard).',
        detailBn: 'কপালের চুলের গোড়া থেকে থুতনির নিচ ও এক কান থেকে অন্য কান পর্যন্ত ৩ বার ধুয়ে নিন।',
      },
      {
        step: 6,
        titleEn: 'Wash Both Arms to Elbows (3×)',
        titleBn: 'কনুইসহ উভয় হাত ধৌত করা (৩ বার)',
        detailEn: 'Wash the right arm including the elbow 3×, then the left arm including the elbow 3×.',
        detailBn: 'প্রথমে ডান হাত কনুইসহ ৩ বার, তারপর বাম হাত কনুইসহ ৩ বার ধৌত করুন।',
      },
      {
        step: 7,
        titleEn: 'Wipe the Head & Ears (1×)',
        titleBn: 'মাথা ও কান মাসাহ করা (১ বার)',
        detailEn:
          'Wet palms and wipe from forehead to nape and back; wipe inside ears with index fingers and behind with thumbs.',
        detailBn: 'ভেজা হাতে মাথা সামনে থেকে পেছনে ও পেছন থেকে সামনে একবার মাসাহ করে উভয় কান মাসাহ করুন।',
      },
      {
        step: 8,
        titleEn: 'Wipe the Back of the Neck',
        titleBn: 'ঘাড় মাসাহ করা',
        detailEn: 'Lightly wipe the back of the neck using the backs of the remaining fingers.',
        detailBn: 'বাকি তিন আঙুলের পিঠ দিয়ে ঘাড়ের পেছনে হালকাভাবে মাসাহ করুন।',
      },
      {
        step: 9,
        titleEn: 'Wash Both Feet to Ankles (3×)',
        titleBn: 'টাখনুসহ উভয় পা ধৌত করা (৩ বার)',
        detailEn: 'Wash right foot then left foot including ankles, rubbing between toes with the left pinky.',
        detailBn: 'প্রথমে ডান পা, পরে বাম পা টাখনুসহ ৩ বার ধুয়ে বাম হাতের কনিষ্ঠ আঙুল দিয়ে আঙুলের ফাঁক খেলাল করুন।',
      },
      {
        step: 10,
        titleEn: 'After-Wudu Dua',
        titleBn: 'অযুর পরের দোয়া',
        detailEn: 'All eight gates of Paradise open for the one who sincerely recites this Dua after Wudu.',
        detailBn: 'অযু শেষে এই দোয়া পড়লে জান্নাতের আটটি দরজাই খুলে দেওয়া হয়।',
        dua: {
          arabic:
            'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
          transliterationEn:
            'Ashhadu an la ilaha illallahu wahdahu la sharika lahu, wa ashhadu anna Muhammadan ‘abduhu wa rasuluh.',
          transliterationBn:
            'আশহাদু আল-লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান ‘আবদুহু ওয়া রাসূলুহু।',
          translationEn:
            'I testify that there is no deity except Allah alone without partner, and I testify that Muhammad is His servant and Messenger.',
          translationBn:
            'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি একক, তাঁর কোনো শরীক নেই; এবং আমি আরও সাক্ষ্য দিচ্ছি যে মুহাম্মাদ ﷺ তাঁর বান্দা ও রাসূল।',
        },
      },
    ],
    extraTitleEn: '7 Nullifiers of Wudu',
    extraTitleBn: 'অযু ভঙ্গের ৭টি কারণ',
    extraItemsEn: [
      'Anything exiting from the front or back private passages (urine, stool, wind).',
      'Blood, pus, or yellow fluid flowing out from a wound beyond its spot.',
      'Vomiting a mouthful.',
      'Falling asleep while lying down or leaning completely.',
      'Losing consciousness, fainting, or intoxication.',
      'Laughing aloud during Salah (nullifies both Wudu and Salah).',
      'Direct discharge of impurity.',
    ],
    extraItemsBn: [
      'পায়খানা বা প্রস্রাবের রাস্তা দিয়ে কোনো কিছু বের হওয়া (বায়ু, প্রস্রাব, পায়খানা)।',
      'শরীরের কোনো ক্ষত থেকে রক্ত বা পুঁজ বের হয়ে গড়িয়ে পড়া।',
      'মুখ ভরে বমি হওয়া।',
      'চিত হয়ে, কাত হয়ে বা কোনো কিছুতে হেলান দিয়ে ঘুমিয়ে পড়া।',
      'অজ্ঞান হয়ে যাওয়া বা নেশাগ্রস্ত হওয়া।',
      'নামাজের ভেতর অট্টহাসি দেওয়া (নামাজ ও অযু দুটোই ভেঙে যায়)।',
      'মলমূত্র বা অপবিত্র স্রাব নির্গত হওয়া।',
    ],
  },
  {
    id: 'ghusl',
    titleEn: 'Fard Ghusl (Ritual Bath)',
    titleBn: 'ফরজ গোসল',
    arabicTitle: 'الغسل',
    summaryEn:
      'Complete obligatory bath required after major impurity, menstruation, or post-natal bleeding.',
    summaryBn:
      'বড় নাপাকি, হায়েয বা নেফাসের পর সম্পূর্ণ শরীর পবিত্র করার জন্য ফরজ গোসলের নিয়ম।',
    fardTitleEn: '3 Fard (Obligatory Acts of Ghusl)',
    fardTitleBn: 'ফরজ গোসলের ৩টি ফরজ',
    fardItemsEn: [
      'Rinse the mouth thoroughly so water reaches every part (gargle if not fasting).',
      'Clean inside the nose up to the soft bone.',
      'Pour water over the entire body so not even a single hair remains dry.',
    ],
    fardItemsBn: [
      'ভালোভাবে কুলি করা (রোজা না থাকলে গড়গড়াসহ)।',
      'নাকের নরম অংশ পর্যন্ত পানি পৌঁছানো।',
      'সমস্ত শরীরে এমনভাবে পানি ঢালা যাতে একটি লোমও শুকনো না থাকে।',
    ],
    steps: [
      {
        step: 1,
        titleEn: 'Make Intention & Wash Hands',
        titleBn: 'নিয়ত ও দুই হাত ধৌত করা',
        detailEn: 'Intend purification in your heart and wash both hands up to wrists 3×.',
        detailBn: 'পবিত্রতার নিয়ত করে কব্জি পর্যন্ত দুই হাত ৩ বার ধৌত করুন।',
      },
      {
        step: 2,
        titleEn: 'Clean Private Parts & Impurities',
        titleBn: 'ইস্তিঞ্জা ও নাপাকি পরিষ্কার করা',
        detailEn: 'Wash private parts thoroughly and remove any visible impurity from the body.',
        detailBn: 'লজ্জাস্থান ও শরীরের কোথাও নাপাকি থাকলে ভালোভাবে ধুয়ে পরিষ্কার করুন।',
      },
      {
        step: 3,
        titleEn: 'Perform Complete Wudu',
        titleBn: 'পূর্ণাঙ্গ অযু করা',
        detailEn: 'Do a regular Wudu (you may wash feet at the end if standing water gathers).',
        detailBn: 'নামাজের মতো পূর্ণাঙ্গ অযু করুন (পানি জমে থাকলে পা শেষে ধুতে পারেন)।',
      },
      {
        step: 4,
        titleEn: 'Pour Water Over Head (3×)',
        titleBn: 'মাথায় ৩ বার পানি ঢালা',
        detailEn: 'Rub water thoroughly into the roots of the hair and scalp.',
        detailBn: 'মাথার চুলের গোড়ায় যেন পানি পৌঁছে—এভাবে ভালোভাবে ৩ বার পানি ঢালুন।',
      },
      {
        step: 5,
        titleEn: 'Wash Right Side Then Left Side (3×)',
        titleBn: 'ডান কাঁধ ও বাম কাঁধে ৩ বার পানি ঢালা',
        detailEn: 'Pour water over the right shoulder/side, then the left, rubbing belly button, ears, and folds.',
        detailBn: 'প্রথমে ডান পাশে, পরে বাম পাশে পানি ঢেলে নাভি, কান ও শরীরের সব ভাঁজ ভালোভাবে ধৌত করুন।',
      },
      {
        step: 6,
        titleEn: 'Wash Feet & Dry Cleanly',
        titleBn: 'পা ধৌত করা ও শরীর মোছা',
        detailEn: 'Step aside and wash both feet if not washed earlier, then dry with a clean towel.',
        detailBn: 'আগে পা না ধুয়ে থাকলে সরে এসে দুই পা ধুয়ে নিন এবং পরিষ্কার তোয়ালে দিয়ে মুছে নিন।',
      },
    ],
  },
  {
    id: 'tayammum',
    titleEn: 'Tayammum (Dry Ablution)',
    titleBn: 'তায়াম্মুম (মাটি দিয়ে পবিত্রতা)',
    arabicTitle: 'التيمم',
    summaryEn:
      'Permitted substitute when water is unavailable or using water would cause genuine illness or harm.',
    summaryBn:
      'পানি না পাওয়া গেলে অথবা পানি ব্যবহারে মারাত্মক অসুস্থতা/ক্ষতির আশঙ্কা থাকলে তায়াম্মুমের নিয়ম।',
    fardTitleEn: '3 Fard (Obligatory Acts of Tayammum)',
    fardTitleBn: 'তায়াম্মুমের ৩টি ফরজ',
    fardItemsEn: [
      'Make a sincere intention (Niyyah) for purification / Salah.',
      'Strike pure earth/stone once and wipe the entire face completely.',
      'Strike pure earth/stone a second time and wipe both arms including elbows.',
    ],
    fardItemsBn: [
      'পবিত্রতা অর্জনের নিয়ত করা।',
      'পবিত্র মাটি/বালু/পাথরে একবার হাত মেরে সম্পূর্ণ মুখমণ্ডল মাসাহ করা।',
      'আরেকবার পবিত্র মাটিতে হাত মেরে কনুইসহ উভয় হাত মাসাহ করা।',
    ],
    steps: [
      {
        step: 1,
        titleEn: 'Intention & Bismillah',
        titleBn: 'নিয়ত ও বিসমিল্লাহ',
        detailEn: 'Intend Tayammum for Salah or purification and say Bismillah.',
        detailBn: 'নামাজের জন্য পবিত্রতার নিয়ত করে বিসমিল্লাহ বলুন।',
      },
      {
        step: 2,
        titleEn: 'First Strike & Wipe Face',
        titleBn: 'প্রথমবার মাটিতে হাত মেরে মুখ মাসাহ',
        detailEn: 'Place open palms gently on clean soil, sand, dust, or unglazed stone; shake off excess dust and wipe the whole face.',
        detailBn: 'পবিত্র মাটি বা পাথরে দুই হাত রেখে অতিরিক্ত ধুলা ঝেড়ে ফেলে সম্পূর্ণ মুখমণ্ডল মাসাহ করুন।',
      },
      {
        step: 3,
        titleEn: 'Second Strike & Wipe Both Arms',
        titleBn: 'দ্বিতীয়বার মাটিতে হাত মেরে দুই হাত মাসাহ',
        detailEn: 'Strike clean earth again and wipe right arm including elbow with left hand, then left arm with right hand.',
        detailBn: 'আবার পবিত্র মাটিতে হাত মেরে বাম হাতে কনুইসহ ডান হাত এবং ডান হাতে কনুইসহ বাম হাত মাসাহ করুন।',
      },
      {
        step: 4,
        titleEn: 'Validity & Nullifiers',
        titleBn: 'কখন তায়াম্মুম ভেঙে যায়',
        detailEn: 'Tayammum is nullified by anything that breaks Wudu, and immediately when usable water becomes available.',
        detailBn: 'অযু ভঙ্গের সব কারণে এবং ব্যবহারযোগ্য পানি পাওয়া মাত্রই তায়াম্মুম ভেঙে যায়।',
      },
    ],
  },
];
