import type {
  RakatBreakdownItem,
  SalahRakatRow,
  SalahStepItem,
  SpecialPrayerItem,
} from '@/src/types';

export const SALAH_RAKAT_CHART: SalahRakatRow[] = [
  {
    key: 'fajr',
    nameEn: 'Fajr',
    nameBn: 'ফজর',
    arabic: 'الفجر',
    sunnatBefore: '2 (Muakkadah)',
    fard: '2',
    sunnatAfter: '—',
    wajib: '—',
    nafl: '—',
    totalLabel: '4 Rakats',
    noteEn: '2 Sunnat-e-Muakkadah before 2 Fard. No Nafl after Fajr until sunrise (Ishraq).',
    noteBn: '২ ফরজের আগে ২ সুন্নাতে মুয়াক্কাদাহ (অত্যন্ত গুরুত্বপূর্ণ)। ফজরের পর সূর্যোদয়ের আগে নফল পড়া মাকরুহ।',
  },
  {
    key: 'dhuhr',
    nameEn: 'Dhuhr',
    nameBn: 'যুহর',
    arabic: 'الظهر',
    sunnatBefore: '4 (Muakkadah)',
    fard: '4',
    sunnatAfter: '2 (Muakkadah)',
    wajib: '—',
    nafl: '2 (Recommended)',
    totalLabel: '12 Rakats',
    noteEn: '4 Sunnah, 4 Fard, 2 Sunnah, and 2 Nafl. Shafi‘i often prays 2+2 Sunnah before and after.',
    noteBn: '৪ সুন্নাত, ৪ ফরজ, ২ সুন্নাত ও ২ নফল। (শাফেঈ মাজহাবে আগে ৪ ও পরে ৪ সুন্নাত পড়া মুস্তাহাব।)',
  },
  {
    key: 'asr',
    nameEn: 'Asr',
    nameBn: 'আসর',
    arabic: 'العصر',
    sunnatBefore: '4 (Ghayr-M)',
    fard: '4',
    sunnatAfter: '—',
    wajib: '—',
    nafl: '—',
    totalLabel: '8 Rakats',
    noteEn: '4 Sunnat-e-Ghayr Muakkadah (optional) before 4 Fard. No Nafl after Asr until sunset.',
    noteBn: '৪ ফরজের আগে ৪ সুন্নাতে গায়রে মুয়াক্কাদাহ (ঐচ্ছিক)। আসরের পর সূর্যাস্তের আগে নফল নামাজ নিষিদ্ধ।',
  },
  {
    key: 'maghrib',
    nameEn: 'Maghrib',
    nameBn: 'মাগরিব',
    arabic: 'المغرب',
    sunnatBefore: '—',
    fard: '3',
    sunnatAfter: '2 (Muakkadah)',
    wajib: '—',
    nafl: '2–6 (Awwabin)',
    totalLabel: '7+ Rakats',
    noteEn: '3 Fard, 2 Sunnah, then optional 2 Nafl (up to 6 Awwabin).',
    noteBn: '৩ ফরজ, ২ সুন্নাতে মুয়াক্কাদাহ, এরপর ২ নফল (চাইলে ৬ রাকাত আওয়াবিন পড়া যায়)।',
  },
  {
    key: 'isha',
    nameEn: 'Isha',
    nameBn: 'ইশা',
    arabic: 'العشاء',
    sunnatBefore: '4 (Ghayr-M)',
    fard: '4',
    sunnatAfter: '2 (Muakkadah)',
    wajib: '3 (Witr)',
    nafl: '2 + 2',
    totalLabel: '17 Rakats',
    noteEn: '4 Sunnah (optional), 4 Fard, 2 Sunnah, 2 Nafl, 3 Witr (Wajib in Hanafi; Sunnah Muakkadah in Shafi‘i), and 2 optional Nafl.',
    noteBn: '৪ সুন্নাত (গায়রে মুয়াক্কাদাহ), ৪ ফরজ, ২ সুন্নাত, ২ নফল, ৩ বিতর (হানাফী মতে ওয়াজিব), এরপর ২ নফল।',
  },
  {
    key: 'jumuah',
    nameEn: 'Jumu‘ah (Friday)',
    nameBn: 'জুমু‘আ (শুক্রবার)',
    arabic: 'الجمعة',
    sunnatBefore: '4 (Qabliyah)',
    fard: '2 (In Jama‘ah)',
    sunnatAfter: '4 + 2 (Ba‘diyah)',
    wajib: '—',
    nafl: '2 (Optional)',
    totalLabel: '14 Rakats',
    noteEn: 'Replaces Dhuhr on Friday with Khutbah before the 2 Fard in congregation.',
    noteBn: 'শুক্রবার যুহরের পরিবর্তে খুতবাসহ ২ রাকাত ফরজ জামাতে। আগে ৪ সুন্নাত, পরে ৪ সুন্নাত + ২ সুন্নাত + ২ নফল।',
  },
];

export const FORBIDDEN_TIMES = [
  {
    titleEn: 'Sunrise (Tulu‘)',
    titleBn: 'সূর্যোদয়ের সময়',
    descEn: 'From sunrise until ~15–20 minutes after it rises above the horizon.',
    descBn: 'সূর্য উদয় শুরু হওয়া থেকে সম্পূর্ণ ওপরে ওঠা পর্যন্ত (প্রায় ১৫–২০ মিনিট)।',
  },
  {
    titleEn: 'Solar Noon (Zawal)',
    titleBn: 'দুপুর ঠিক মাথার ওপর (যাওয়াল)',
    descEn: 'Roughly 5–10 minutes right before Dhuhr when the sun is at its zenith.',
    descBn: 'সূর্য ঠিক মাথার ওপর থাকা অবস্থায় (যুহরের প্রায় ৫–১০ মিনিট আগে)।',
  },
  {
    titleEn: 'Sunset (Ghurub)',
    titleBn: 'সূর্যাস্তের সময়',
    descEn: 'When the sun turns pale/orange and sets (only that day’s Asr Fard may be prayed if missed).',
    descBn: 'সূর্য লালচে হয়ে অস্ত যাওয়ার সময় (শুধু ওই দিনের আসরের ফরজ বাকি থাকলে পড়া যাবে)।',
  },
];

export const WHEN_TO_RECITE_MAP = [
  {
    occasionEn: 'After Wudu',
    occasionBn: 'ওযুর পরে',
    duaEn: 'Shahadah (Ashhadu an la ilaha illallah...)',
    duaBn: 'কালিমায়ে শাহাদাত (আশহাদু আল লা ইলাহা ইল্লাল্লাহ...)',
  },
  {
    occasionEn: 'After Adhan',
    occasionBn: 'আযানের পরে',
    duaEn: 'Allahumma Rabba hadhihid-da‘watit-tammah...',
    duaBn: 'আল্লাহুম্মা রাব্বা হাজিহিদ দা‘ওয়াতিত তাম্মাহ...',
  },
  {
    occasionEn: 'Entering / Leaving Masjid',
    occasionBn: 'মসজিদে প্রবেশ ও বের হওয়া',
    duaEn: 'Enter: Abwaba rahmatik • Exit: Min fadlik',
    duaBn: 'প্রবেশ: আবওয়াবা রাহমাতিক • বের: মিন ফাদলিক',
  },
  {
    occasionEn: 'Opening Salah (Qiyam)',
    occasionBn: 'নামাজ শুরুর পর',
    duaEn: 'Sana (Subhanakallahumma), Ta‘awwudh, Bismillah, then Al-Fatihah',
    duaBn: 'ছানা (সুবহানাকাল্লাহুম্মা), আউজুবিল্লাহ, বিসমিল্লাহ, এরপর সূরা ফাতিহা',
  },
  {
    occasionEn: 'After Salam (End of Salah)',
    occasionBn: 'সালাম ফেরানোর পরে',
    duaEn: 'Astaghfirullah (3×), Allahumma Antas-Salam, Ayatul Kursi, Tasbih 33/33/34',
    duaBn: 'আস্তাগফিরুল্লাহ (৩ বার), আল্লাহুম্মা আনতাস সালাম, আয়াতুল কুরসি, তাসবীহে ফাতিমী',
  },
  {
    occasionEn: 'Before Sleeping',
    occasionBn: 'ঘুমানোর আগে',
    duaEn: 'Ayatul Kursi, 3 Quls, Surah Al-Mulk, Bismika Allahumma amutu wa ahya',
    duaBn: 'আয়াতুল কুরসি, ৩ কুল, সূরা মুলক ও বিসমিকা আল্লাহুম্মা আমূতু ওয়া আহ্‌ইয়া',
  },
];

export const PRE_SALAH_RULES = {
  wuduFardEn: [
    'Wash the entire face once (hairline to chin, ear to ear).',
    'Wash both arms including the elbows.',
    'Wipe (Masah) at least one-quarter of the head (or entire head).',
    'Wash both feet including the ankles.',
  ],
  wuduFardBn: [
    'সম্পূর্ণ মুখমণ্ডল একবার ধৌত করা (কপালের চুলের গোড়া থেকে থুতনি পর্যন্ত)।',
    'কনুইসহ উভয় হাত ধৌত করা।',
    'মাথার অন্তত এক-চতুর্থাংশ মাসেহ করা।',
    'টাখনুসহ উভয় পা ধৌত করা।',
  ],
  conditionsEn: [
    'Cleanliness of body, clothes, and prayer place (Taharah)',
    'Covering the Awrah (Satr-e-Awrah)',
    'Entering of the prayer time',
    'Facing the Qibla (Kaaba)',
    'Making the intention (Niyyah) in the heart',
    'Saying Takbir-e-Tahrima ("Allahu Akbar")',
  ],
  conditionsBn: [
    'শরীর, কাপড় ও নামাজের জায়গা পবিত্র থাকা',
    'সতর ঢাকা (পুরুষ: নাভি থেকে হাঁটু; নারী: মুখমণ্ডল, হাতের কব্জি ও পায়ের পাতা ব্যতীত সম্পূর্ণ শরীর)',
    'নামাজের সঠিক ওয়াক্ত হওয়া',
    'কিবলামুখী হয়ে দাঁড়ানো',
    'অন্তরে নামাজের নিয়ত করা',
    'তাকবীরে তাহরীমা ("আল্লাহু আকবার") বলে নামাজ শুরু করা',
  ],
};

export const SALAH_STEPS: SalahStepItem[] = [
  {
    step: 1,
    posture: 'standing',
    titleEn: 'Stand & Make Niyyah (Intention)',
    titleBn: 'কিবলামুখী হয়ে দাঁড়ানো ও নিয়ত',
    subtitleEn: 'Prepare calmly facing the Qibla',
    subtitleBn: 'স্থিরভাবে কিবলামুখী হয়ে অন্তরে নিয়ত করা',
    instructionEn:
      'Stand upright facing the Qibla with eyes fixed on the place of prostration (Sujood). Silently intend in your heart which prayer you are offering (e.g., 2 Rakat Fard of Fajr).',
    instructionBn:
      'কিবলামুখী হয়ে সোজা দাঁড়িয়ে সিজদার স্থানের দিকে দৃষ্টি রাখুন। মনে মনে নির্দিষ্ট করুন কোন ওয়াক্তের কত রাকাত নামাজ পড়ছেন।',
    arabic: 'نَوَيْتُ أَنْ أُصَلِّيَ لِلَّهِ تَعَالَى',
    transliterationEn: 'Nawaytu an usalliya lillahi ta‘ala (intention in the heart is sufficient)',
    transliterationBn: 'নাওয়াইতু আন উসাল্লিয়া লিল্লাহি তা‘আলা (অন্তরে নিয়ত করাই যথেষ্ট)',
    translationEn: 'I intend to offer prayer solely for Allah the Exalted.',
    translationBn: 'আমি একমাত্র আল্লাহ তা‘আলার সন্তুষ্টির জন্য নামাজ পড়ার নিয়ত করছি।',
  },
  {
    step: 2,
    posture: 'takbir',
    titleEn: 'Takbir-e-Tahrima (Start Salah)',
    titleBn: 'তাকবীরে তাহরীমা (নামাজ শুরু)',
    subtitleEn: 'Raise hands & enter prayer',
    subtitleBn: 'হাত উঠিয়ে "আল্লাহু আকবার" বলে নামাজে প্রবেশ',
    instructionEn:
      'Raise both hands with palms facing the Qibla (men to earlobes, women to shoulders) and say "Allahu Akbar". Now world talk and movement stop.',
    instructionBn:
      'উভয় হাত কিবলামুখী করে উঠান (পুরুষ কান পর্যন্ত, নারী কাঁধ পর্যন্ত) এবং "আল্লাহু আকবার" বলুন। এখন থেকে দুনিয়াবি সব কথা ও কাজ নিষিদ্ধ।',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliterationEn: 'Allahu Akbar',
    transliterationBn: 'আল্লাহু আকবার',
    translationEn: 'Allah is the Greatest.',
    translationBn: 'আল্লাহ সর্বশ্রেষ্ঠ।',
  },
  {
    step: 3,
    posture: 'qiyam',
    titleEn: 'Qiyam: Recite Sana, Ta‘awwudh & Bismillah',
    titleBn: 'কিয়াম: ছানা, আউজুবিল্লাহ ও বিসমিল্লাহ',
    subtitleEn: 'Fold hands & praise Allah (1st Rakat)',
    subtitleBn: 'হাত বেঁধে আল্লাহর প্রশংসা (১ম রাকাত)',
    instructionEn:
      'Fold your right hand over your left (men below navel in Hanafi / on chest in Shafi‘i; women on chest) and softly recite Sana, followed by Ta‘awwudh and Bismillah.',
    instructionBn:
      'ডান হাত বাম হাতের ওপর রাখুন (হানাফী মতে পুরুষ নাভির নিচে, শাফেঈ মতে বুকে; নারী বুকের ওপর) এবং চুপে চুপে ছানা, এরপর আউজুবিল্লাহ ও বিসমিল্লাহ পড়ুন।',
    arabic:
      'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَىٰ جَدُّكَ وَلَا إِلَٰهَ غَيْرُكَ',
    transliterationEn:
      'Subhanakallahumma wa bihamdika, wa tabarakasmuka, wa ta‘ala jadduka, wa la ilaha ghayruk.',
    transliterationBn:
      'সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা, ওয়া তাবারাকাসমুকা, ওয়া তা‘আলা জাদ্দুকা, ওয়ালা ইলাহা গাইরুক।',
    translationEn:
      'Glory be to You, O Allah, and praise. Blessed is Your Name, exalted is Your Majesty, and there is no deity besides You.',
    translationBn:
      'হে আল্লাহ! আপনি পবিত্র ও প্রশংসাময়, আপনার নাম বরকতময়, আপনার মর্যাদা সুউচ্চ এবং আপনি ব্যতীত কোনো উপাস্য নেই।',
  },
  {
    step: 4,
    posture: 'qiyam',
    titleEn: 'Recite Surah Al-Fatihah + Another Surah',
    titleBn: 'সূরা ফাতিহা ও অন্য একটি সূরা পাঠ',
    subtitleEn: 'Core recitation in Rakat 1 & 2',
    subtitleBn: 'প্রতি রাকাতে সূরা ফাতিহা ও সূরা মিলানো',
    instructionEn:
      'Recite Surah Al-Fatihah completely and say "Ameen" softly, then recite any other Surah (e.g., Al-Ikhlas, Al-Kawthar, or 3+ short verses) in Rakat 1 and 2.',
    instructionBn:
      'সম্পূর্ণ সূরা ফাতিহা পাঠ করে ধীরে "আমীন" বলুন। এরপর ১ম ও ২য় রাকাতে অন্য একটি সূরা (যেমন সূরা ইখলাস, কাওসার বা কমপক্ষে ৩টি ছোট আয়াত) পড়ুন।',
    arabic:
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    transliterationEn:
      'Alhamdulillahi Rabbil-‘alamin. Ar-Rahmanir-Rahim. Maliki yawmid-din. Iyyaka na‘budu wa iyyaka nasta‘in. Ihdinas-siratal-mustaqim. Siratal-ladhina an‘amta ‘alayhim ghayril-maghdubi ‘alayhim wa lad-dallin.',
    transliterationBn:
      'আলহামদু লিল্লাহি রাব্বিল আলামীন। আর রাহমানির রাহীম। মালিকি ইয়াওমিদ্দীন। ইয়্যাকা না‘বুদু ওয়া ইয়্যাকা নাস্তা‘ঈন। ইহদিনাস সিরাতাল মুস্তাকীম। সিরাতাল্লাজীনা আন‘আমতা আলাইহিম, গাইরিল মাগদূবি আলাইহিম ওয়ালাদ দাল্লীন।',
    translationEn:
      'All praise is due to Allah, Lord of the worlds — The Most Gracious, Most Merciful, Master of the Day of Judgment. You alone we worship and You alone we ask for help. Guide us to the straight path...',
    translationBn:
      'সমস্ত প্রশংসা আল্লাহর জন্য, যিনি সকল সৃষ্টির প্রতিপালক। তিনি পরম করুণাময়, অতি দয়ালু। বিচার দিবসের মালিক। আমরা শুধু আপনারই ইবাদত করি এবং শুধু আপনারই সাহায্য চাই। আমাদের সরল পথ দেখান...',
    surahAudioNumber: 1,
  },
  {
    step: 5,
    posture: 'ruku',
    titleEn: 'Ruku (Bowing)',
    titleBn: 'রুকু (মাথা নত করা)',
    subtitleEn: 'Say "Allahu Akbar" & bow straight',
    subtitleBn: '"আল্লাহু আকবার" বলে পিঠ সোজা রেখে রুকু',
    instructionEn:
      'Saying "Allahu Akbar", bow down placing hands firmly on the knees with back and head level. Stay calm and recite the Ruku tasbih 3, 5, or 7 times.',
    instructionBn:
      '"আল্লাহু আকবার" বলে ঝুঁকে উভয় হাত হাঁটুর ওপর দৃঢ়ভাবে রাখুন এবং পিঠ ও মাথা সমান রাখুন। ধীরস্থিরভাবে রুকুর তাসবীহ ৩ বার পড়ুন।',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    transliterationEn: 'Subhana Rabbiyal-‘Azim',
    transliterationBn: 'সুবহানা রাব্বিয়াল আজীম',
    translationEn: 'Glory be to my Lord, the Most Great.',
    translationBn: 'আমার মহান প্রতিপালকের পবিত্রতা ও মহিমা ঘোষণা করছি।',
    repeatNote: '3× (odd number)',
  },
  {
    step: 6,
    posture: 'qawmah',
    titleEn: 'Qawmah (Rise Straight from Ruku)',
    titleBn: 'কাওমা (রুকু থেকে সোজা হয়ে দাঁড়ানো)',
    subtitleEn: 'Pause calmly before going to Sujood',
    subtitleBn: 'রুকু থেকে উঠে সম্পূর্ণ স্থির হওয়া',
    instructionEn:
      'Rise fully upright saying "Sami‘Allahu liman hamidah" (if praying alone or leading). Once standing still, say "Rabbana lakal-hamd".',
    instructionBn:
      '"সামি‘আল্লাহু লিমান হামিদাহ" বলে সোজা হয়ে দাঁড়ান। স্থির হয়ে দাঁড়ানোর পর "রাব্বানা লাকাল হামদ" বলুন।',
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ — رَبَّنَا وَلَكَ الْحَمْدُ',
    transliterationEn: 'Sami‘Allahu liman hamidah — Rabbana wa lakal-hamd',
    transliterationBn: 'সামি‘আল্লাহু লিমান হামিদাহ — রাব্বানা ওয়া লাকাল হামদ',
    translationEn: 'Allah hears the one who praises Him — Our Lord, to You belongs all praise.',
    translationBn: 'যিনি তাঁর প্রশংসা করেন আল্লাহ তা শোনেন — হে আমাদের রব, সমস্ত প্রশংসা আপনারই।',
  },
  {
    step: 7,
    posture: 'sujood',
    titleEn: 'First Sujood (Prostration)',
    titleBn: 'প্রথম সিজদা',
    subtitleEn: '7 points touching the floor',
    subtitleBn: '৭টি অঙ্গ মাটিতে রেখে সিজদা',
    instructionEn:
      'Say "Allahu Akbar" and prostrate with forehead & nose, both palms, both knees, and toes touching the floor facing Qibla. Keep elbows lifted off the floor and recite tasbih 3×.',
    instructionBn:
      '"আল্লাহু আকবার" বলে সিজদায় যান। কপাল ও নাক, দুই হাতের তালু, দুই হাঁটু ও দুই পায়ের আঙুল মাটিতে লাগবে (কনুই মাটিতে ঠেকাবেন না)। ৩ বার সিজদার তাসবীহ পড়ুন।',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ',
    transliterationEn: 'Subhana Rabbiyal-A‘la',
    transliterationBn: 'সুবহানা রাব্বিয়াল আ‘লা',
    translationEn: 'Glory be to my Lord, the Most High.',
    translationBn: 'আমার সর্বশ্রেষ্ঠ ও সুউচ্চ প্রতিপালকের পবিত্রতা ঘোষণা করছি।',
    repeatNote: '3× (odd number)',
  },
  {
    step: 8,
    posture: 'jalsa',
    titleEn: 'Jalsa (Sitting Between Two Sujood)',
    titleBn: 'জালসা (দুই সিজদার মাঝে বসা)',
    subtitleEn: 'Pause calmly and seek forgiveness',
    subtitleBn: 'শান্ত হয়ে বসে ক্ষমা প্রার্থনা করা',
    instructionEn:
      'Say "Allahu Akbar", rise to a calm seated position (sitting on the left foot, right foot upright toes toward Qibla, hands on thighs), and ask forgiveness.',
    instructionBn:
      '"আল্লাহু আকবার" বলে সোজা হয়ে বসুন (বাম পা বিছিয়ে তার ওপর বসুন, ডান পা খাড়া রাখুন)। শান্ত হয়ে বসে নিচের দুআ পড়ুন।',
    arabic: 'رَبِّ اغْفِرْ لِي وَارْحَمْنِي وَاهْدِنِي وَارْزُقْنِي',
    transliterationEn: 'Rabbighfir li, warhamni, wahdini, warzuqni.',
    transliterationBn: 'রাব্বিগফির লী, ওয়ারহামনী, ওয়াহদিনী, ওয়ারজুকনী।',
    translationEn: 'My Lord, forgive me, have mercy on me, guide me, and grant me provision.',
    translationBn: 'হে আমার রব! আমাকে ক্ষমা করুন, রহম করুন, হিদায়াত দিন এবং রিজিক দান করুন।',
  },
  {
    step: 9,
    posture: 'sujood',
    titleEn: 'Second Sujood (Prostration)',
    titleBn: 'দ্বিতীয় সিজদা',
    subtitleEn: 'Completes one full Rakat',
    subtitleBn: 'এর মাধ্যমে ১ রাকাত পূর্ণ হয়',
    instructionEn:
      'Say "Allahu Akbar" and perform the second prostration just like the first, reciting "Subhana Rabbiyal-A‘la" 3 times. Rising back up completes 1 Rakat!',
    instructionBn:
      '"আল্লাহু আকবার" বলে পুনরায় একইভাবে দ্বিতীয় সিজদা করুন এবং ৩ বার "সুবহানা রাব্বিয়াল আ‘লা" পড়ুন। এরপর উঠে দাঁড়ালে ১ রাকাত পূর্ণ হবে।',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ',
    transliterationEn: 'Subhana Rabbiyal-A‘la',
    transliterationBn: 'সুবহানা রাব্বিয়াল আ‘লা',
    translationEn: 'Glory be to my Lord, the Most High.',
    translationBn: 'আমার সর্বশ্রেষ্ঠ ও সুউচ্চ প্রতিপালকের পবিত্রতা ঘোষণা করছি।',
    repeatNote: '3× (odd number)',
  },
  {
    step: 10,
    posture: 'tashahhud',
    titleEn: 'Qa‘dah: Recite Tashahhud (At-Tahiyyat)',
    titleBn: 'বৈঠক: তাশাহহুদ (আত্তাহিয়্যাতু)',
    subtitleEn: 'Sat after every 2nd & final Rakat',
    subtitleBn: 'প্রতি ২য় এবং শেষ রাকাতে বসা',
    instructionEn:
      'Sit calmly after the 2nd Rakat (and final Rakat). Recite At-Tahiyyat. Raise your right index finger at "la ilaha" and lower it at "illallah" (or keep raised throughout).',
    instructionBn:
      '২য় এবং শেষ রাকাতের ২য় সিজদার পর বসে আত্তাহিয়্যাতু পড়ুন। "আশহাদু আল লা ইলাহা" বলার সময় ডান হাতের শাহাদাত আঙুল তুলুন এবং "ইল্লাল্লাহ" বলার সময় নামান।',
    arabic:
      'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَىٰ عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    transliterationEn:
      'At-tahiyyatu lillahi was-salawatu wat-tayyibat. As-salamu ‘alayka ayyuhan-Nabiyyu wa rahmatullahi wa barakatuh. As-salamu ‘alayna wa ‘ala ‘ibadillahis-salihin. Ashhadu an la ilaha illallah wa ashhadu anna Muhammadan ‘abduhu wa rasuluh.',
    transliterationBn:
      'আত্তাহিয়্যাতু লিল্লাহি ওয়াস সালাওয়াতু ওয়াত তাইয়্যিবাত। আসসালামু আলাইকা আইয়্যুহান নাবিয়্যু ওয়া রাহমাতুল্লাহি ওয়া বারাকাতুহ। আসসালামু আলাইনা ওয়া আলা ইবাদিল্লাহিস সালিহীন। আশহাদু আল লা ইলাহা ইল্লাল্লাহু ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহ।',
    translationEn:
      'All greetings, prayers, and pure words belong to Allah. Peace be upon you, O Prophet, and Allah’s mercy and blessings. Peace be upon us and all righteous servants of Allah. I bear witness that none deserves worship except Allah, and Muhammad is His servant and Messenger.',
    translationBn:
      'সকল মৌখিক, শারীরিক ও আর্থিক ইবাদত আল্লাহর জন্য। হে নবী! আপনার ওপর শান্তি, আল্লাহর রহমত ও বরকত বর্ষিত হোক। শান্তি বর্ষিত হোক আমাদের এবং আল্লাহর নেক বান্দাদের ওপর। আমি সাক্ষ্য দিচ্ছি আল্লাহ ছাড়া কোনো উপাস্য নেই এবং মুহাম্মাদ (ﷺ) তাঁর বান্দা ও রাসূল।',
  },
  {
    step: 11,
    posture: 'tashahhud',
    titleEn: 'Recite Durood Ibrahim (Final Sitting)',
    titleBn: 'দরূদ ইব্রাহীম পাঠ (শেষ বৈঠক)',
    subtitleEn: 'Send blessings upon the Prophet ﷺ',
    subtitleBn: 'শেষ বৈঠকে নবীজীর ﷺ ওপর দরূদ',
    instructionEn:
      'In the final sitting (Qa‘dah Akhirah), right after Tashahhud, recite Durood Ibrahim.',
    instructionBn:
      'নামাজের শেষ বৈঠকে তাশাহহুদের পরপরই দরূদ ইব্রাহীম পাঠ করুন।',
    arabic:
      'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    transliterationEn:
      'Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammad, kama sallayta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidum-Majid. Allahumma barik ‘ala Muhammadin wa ‘ala ali Muhammad, kama barakta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidum-Majid.',
    transliterationBn:
      'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদিঁও ওয়া আলা আলি মুহাম্মাদ, কামা সাল্লাইতা আলা ইব্রাহীমা ওয়া আলা আলি ইব্রাহীম, ইন্নাকা হামীদুম মাজীদ। আল্লাহুম্মা বারিক আলা মুহাম্মাদিঁও ওয়া আলা আলি মুহাম্মাদ, কামা বারাকতা আলা ইব্রাহীমা ওয়া আলা আলি ইব্রাহীম, ইন্নাকা হামীদুম মাজীদ।',
    translationEn:
      'O Allah, send prayers upon Muhammad and the family of Muhammad as You sent prayers upon Ibrahim and his family; indeed You are Praiseworthy, Glorious. O Allah, bless Muhammad and his family as You blessed Ibrahim and his family; indeed You are Praiseworthy, Glorious.',
    translationBn:
      'হে আল্লাহ! মুহাম্মাদ (ﷺ) ও তাঁর বংশধরদের ওপর রহমত বর্ষণ করুন, যেমন আপনি ইব্রাহীম (আ.) ও তাঁর বংশধরদের ওপর করেছেন। নিশ্চয়ই আপনি প্রশংসিত ও সম্মানিত। হে আল্লাহ! মুহাম্মাদ (ﷺ) ও তাঁর বংশধরদের ওপর বরকত দিন, যেমন আপনি ইব্রাহীম (আ.) ও তাঁর বংশধরদের ওপর দিয়েছেন।',
  },
  {
    step: 12,
    posture: 'tashahhud',
    titleEn: 'Recite Dua Masura (Before Salam)',
    titleBn: 'দুআয়ে মাসূরা (সালামের আগে)',
    subtitleEn: 'Ask Allah for mercy & forgiveness',
    subtitleBn: 'নামাজ শেষ করার আগে ক্ষমা প্রার্থনা',
    instructionEn:
      'Before ending the prayer with Salam, recite Dua Masura (or any authentic Quranic/Prophetic dua).',
    instructionBn:
      'দরূদ ইব্রাহীমের পর এবং সালাম ফেরানোর আগে দুআয়ে মাসূরা পাঠ করুন।',
    arabic:
      'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    transliterationEn:
      'Allahumma inni zalamtu nafsi zulman kathira, wa la yaghfirudh-dhunuba illa Anta, faghfir li maghfiratan min ‘indika warhamni, innaka Antal-Ghafurur-Rahim.',
    transliterationBn:
      'আল্লাহুম্মা ইন্নী জালামতু নাফসী জুলমান কাছীরা, ওয়ালা ইয়াগফিরুজ জুনূবা ইল্লা আনতা, ফাগফির লী মাগফিরাতাম মিন ইনদিকা ওয়ারহামনী, ইন্নাকা আনতাল গাফূরুর রাহীম।',
    translationEn:
      'O Allah, I have greatly wronged my soul, and none forgives sins except You. So grant me forgiveness from Yourself and have mercy on me. Surely You are the Most Forgiving, Most Merciful.',
    translationBn:
      'হে আল্লাহ! আমি নিজের ওপর অনেক জুলুম করেছি, আর আপনি ছাড়া গুনাহ ক্ষমাকারী কেউ নেই। তাই আপনার পক্ষ থেকে আমাকে ক্ষমা করুন ও আমার ওপর দয়া করুন। নিশ্চয়ই আপনি অতি ক্ষমাশীল, পরম দয়ালু।',
  },
  {
    step: 13,
    posture: 'salam_right',
    titleEn: 'Taslim (End Prayer with Salam)',
    titleBn: 'সালাম ফিরিয়ে নামাজ শেষ করা',
    subtitleEn: 'Turn head right, then left',
    subtitleBn: 'প্রথমে ডানে ও পরে বামে সালাম',
    instructionEn:
      'Turn your head smoothly to the right and say "Assalamu ‘alaikum wa rahmatullah", then turn to the left and repeat. Your prayer is now complete — follow with Istighfar and post-Salah Adhkar!',
    instructionBn:
      'প্রথমে ডান দিকে মুখ ফিরিয়ে "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ" বলুন, এরপর বাম দিকে মুখ ফিরিয়ে একই সালাম দিন। আপনার নামাজ সম্পন্ন হয়েছে। এরপর ৩ বার আস্তাগফিরুল্লাহ ও জিকির করুন।',
    arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    transliterationEn: 'As-salamu ‘alaikum wa rahmatullah (Right, then Left)',
    transliterationBn: 'আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ (প্রথমে ডানে, পরে বামে)',
    translationEn: 'Peace and the mercy of Allah be upon you.',
    translationBn: 'আপনাদের ওপর শান্তি ও আল্লাহর রহমত বর্ষিত হোক।',
  },
];

export const RAKAT_WALKTHROUGHS: RakatBreakdownItem[] = [
  {
    id: '2-rakat',
    labelEn: '2 Rakat',
    labelBn: '২ রাকাত (ফজর/সুন্নাত)',
    summaryEn: 'Used for Fajr (2 Sunnah, 2 Fard), Jumu‘ah Fard, and all 2-Rakat Sunnah/Nafl prayers.',
    summaryBn: 'ফজর (২ সুন্নাত, ২ ফরজ), জুমু‘আর ফরজ এবং সকল ২ রাকাত সুন্নাত ও নফল নামাজের নিয়ম।',
    rakats: [
      {
        rakatNum: 1,
        titleEn: '1st Rakat',
        titleBn: '১ম রাকাত',
        reciteEn: 'Takbir → Sana → Ta‘awwudh → Bismillah → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'তাকবীর → ছানা → আউজুবিল্লাহ → বিসমিল্লাহ → সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Stand straight for 2nd Rakat.',
        endingBn: 'সোজা দাঁড়িয়ে ২য় রাকাত শুরু করুন।',
      },
      {
        rakatNum: 2,
        titleEn: '2nd Rakat (Final)',
        titleBn: '২য় রাকাত (শেষ)',
        reciteEn: 'Bismillah → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'বিসমিল্লাহ → সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Sit → Tashahhud → Durood Ibrahim → Dua Masura → Salam (Right & Left).',
        endingBn: 'বসুন → আত্তাহিয়্যাতু → দরূদ ইব্রাহীম → দুআ মাসূরা → সালাম (ডানে ও বামে)।',
      },
    ],
  },
  {
    id: '3-maghrib',
    labelEn: '3 Maghrib',
    labelBn: '৩ রাকাত (মাগরিব)',
    summaryEn: 'Maghrib Fard has 3 Rakats with a short middle sitting after Rakat 2, and NO extra Surah in Rakat 3.',
    summaryBn: 'মাগরিবের ৩ রাকাত ফরজে ২য় রাকাতের পর শুধু আত্তাহিয়্যাতু পড়ে দাঁড়াতে হয়। ৩য় রাকাতে শুধু সূরা ফাতিহা পড়তে হয়।',
    rakats: [
      {
        rakatNum: 1,
        titleEn: '1st Rakat',
        titleBn: '১ম রাকাত',
        reciteEn: 'Takbir → Sana → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'তাকবীর → ছানা → সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Stand for 2nd Rakat.',
        endingBn: '২য় রাকাতের জন্য দাঁড়ান।',
      },
      {
        rakatNum: 2,
        titleEn: '2nd Rakat (Middle Sitting)',
        titleBn: '২য় রাকাত (প্রথম বৈঠক)',
        reciteEn: 'Bismillah → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'বিসমিল্লাহ → সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Sit → recite ONLY Tashahhud → say "Allahu Akbar" and stand for 3rd Rakat.',
        endingBn: 'বসে শুধু আত্তাহিয়্যাতু পড়ুন → "আল্লাহু আকবার" বলে ৩য় রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 3,
        titleEn: '3rd Rakat (Final)',
        titleBn: '৩য় রাকাত (শেষ)',
        reciteEn: 'Bismillah → ONLY Surah Al-Fatihah (no extra Surah in Fard) → Ruku → 2 Sujood',
        reciteBn: 'বিসমিল্লাহ → শুধু সূরা ফাতিহা (ফরজে অন্য সূরা নেই) → রুকু → ২ সিজদা',
        endingEn: 'Sit → Tashahhud → Durood Ibrahim → Dua Masura → Salam.',
        endingBn: 'বসুন → আত্তাহিয়্যাতু → দরূদ ইব্রাহীম → দুআ মাসূরা → সালাম।',
      },
    ],
  },
  {
    id: '3-witr',
    labelEn: '3 Witr',
    labelBn: '৩ রাকাত বিতর (+কুনুত)',
    summaryEn: 'Hanafi method: 3 Rakats together with extra Surah in ALL 3 Rakats + extra Takbir & Dua Qunoot in 3rd Rakat before Ruku.',
    summaryBn: 'হানাফী নিয়ম: ৩ রাকাত এক সালামে; সব রাকাতেই সূরা ফাতিহার পর অন্য সূরা এবং ৩য় রাকাতে রুকুর আগে তাকবীর বলে দুআ কুনুত পড়তে হয়।',
    rakats: [
      {
        rakatNum: 1,
        titleEn: '1st Rakat',
        titleBn: '১ম রাকাত',
        reciteEn: 'Takbir → Sana → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'তাকবীর → ছানা → সূরা ফাতিহা + সূরা (সুন্নাহ: আ‘লা) → রুকু → ২ সিজদা',
        endingEn: 'Stand for 2nd Rakat.',
        endingBn: '২য় রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 2,
        titleEn: '2nd Rakat',
        titleBn: '২য় রাকাত',
        reciteEn: 'Al-Fatihah + Surah (Sunnah: Al-Kafirun) → Ruku → 2 Sujood',
        reciteBn: 'সূরা ফাতিহা + সূরা (সুন্নাহ: কাফিরুন) → রুকু → ২ সিজদা',
        endingEn: 'Sit → ONLY Tashahhud → stand for 3rd Rakat.',
        endingBn: 'বসে শুধু আত্তাহিয়্যাতু → ৩য় রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 3,
        titleEn: '3rd Rakat (Dua Qunoot)',
        titleBn: '৩য় রাকাত (দুআ কুনুত)',
        reciteEn: 'Al-Fatihah + Surah (Al-Ikhlas) → raise hands saying "Allahu Akbar" → fold hands & recite Dua Qunoot → Ruku → 2 Sujood',
        reciteBn: 'সূরা ফাতিহা + সূরা (ইখলাস) → হাত উঠিয়ে "আল্লাহু আকবার" বলে হাত বাঁধুন → দুআ কুনুত পড়ুন → রুকু → ২ সিজদা',
        endingEn: 'Sit → Tashahhud → Durood → Dua Masura → Salam.',
        endingBn: 'বসুন → আত্তাহিয়্যাতু → দরূদ → দুআ মাসূরা → সালাম।',
      },
    ],
    extraDua: {
      titleEn: 'Dua Qunoot (Hanafi Witr)',
      titleBn: 'দুআয়ে কুনুত (বিতর নামাজ)',
      arabic:
        'اللَّهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ، وَنَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ، اللَّهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَإِلَيْكَ نَسْعَىٰ وَنَحْفِدُ، وَنَرْجُو رَحْمَتَكَ وَنَخْشَىٰ عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ',
      transliterationEn:
        'Allahumma inna nasta‘inuka wa nastaghfiruka wa nu’minu bika wa natawakkalu ‘alayka wa nuthni ‘alaykal-khayr, wa nashkuruka wa la nakfuruka wa nakhla‘u wa natruku may-yafjuruk. Allahumma iyyaka na‘budu wa laka nusalli wa nasjudu wa ilayka nas‘a wa nahfid, wa narju rahmataka wa nakhsha ‘adhabaka inna ‘adhabaka bil-kuffari mulhiq.',
      transliterationBn:
        'আল্লাহুম্মা ইন্না নাস্তা‘ঈনুকা ওয়া নাস্তাগফিরুকা ওয়া নু’মিনু বিকা ওয়া নাতাওয়াক্কালু আলাইকা ওয়া নুছনী আলাইকাল খাইর, ওয়া নাশকুরুকা ওয়ালা নাকফুরুকা ওয়া নাখলা‘উ ওয়া নাতরুকু মাইঁ-ইয়াফজুরুক। আল্লাহুম্মা ইয়্যাকা না‘বুদু ওয়া লাকা নুসাল্লী ওয়া নাসজুদু ওয়া ইলাইকা নাস‘আ ওয়া নাহফিদ, ওয়া নারজু রাহমাতাকা ওয়া নাখশা আজাবাকা ইন্না আজাবাকা বিল কুফফারি মুলহিক।',
      translationEn:
        'O Allah, we seek Your help, Your forgiveness, believe in You, rely upon You, and praise You with all good. We thank You and are not ungrateful... O Allah, You alone we worship, to You we pray and prostrate... we hope for Your mercy and fear Your punishment.',
      translationBn:
        'হে আল্লাহ! আমরা আপনার সাহায্য চাই, ক্ষমা চাই, আপনার ওপর ঈমান আনি ও ভরসা করি। আমরা আপনার প্রশংসা ও শুকরিয়া আদায় করি... হে আল্লাহ! আমরা শুধু আপনারই ইবাদত করি, আপনারই জন্য নামাজ পড়ি ও সিজদা করি, আপনার রহমতের আশা করি এবং শাস্তিকে ভয় করি।',
    },
  },
  {
    id: '4-rakat',
    labelEn: '4 Rakat',
    labelBn: '৪ রাকাত (যুহর/আসর/ইশা)',
    summaryEn: 'For 4 Rakat FARD: read extra Surah in Rakat 1 & 2 ONLY. For 4 Rakat SUNNAH/NAFL: read extra Surah in ALL 4 Rakats.',
    summaryBn: '৪ রাকাত ফরজে শুধু ১ম ও ২য় রাকাতে অন্য সূরা মিলাবেন (৩য় ও ৪র্থে শুধু ফাতিহা)। ৪ রাকাত সুন্নাত ও নফলে ৪ রাকাতেই সূরা মিলাতে হয়।',
    rakats: [
      {
        rakatNum: 1,
        titleEn: '1st Rakat',
        titleBn: '১ম রাকাত',
        reciteEn: 'Takbir → Sana → Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'তাকবীর → ছানা → সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Stand for 2nd Rakat.',
        endingBn: '২য় রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 2,
        titleEn: '2nd Rakat (Middle Sitting)',
        titleBn: '২য় রাকাত (প্রথম বৈঠক)',
        reciteEn: 'Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'সূরা ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Sit → ONLY Tashahhud → stand for 3rd Rakat.',
        endingBn: 'বসে শুধু আত্তাহিয়্যাতু পড়ুন → ৩য় রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 3,
        titleEn: '3rd Rakat',
        titleBn: '৩য় রাকাত',
        reciteEn: 'FARD: Only Al-Fatihah. SUNNAH/NAFL: Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'ফরজ হলে শুধু সূরা ফাতিহা। সুন্নাত/নফল হলে ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Stand for 4th Rakat.',
        endingBn: '৪র্থ রাকাতে দাঁড়ান।',
      },
      {
        rakatNum: 4,
        titleEn: '4th Rakat (Final)',
        titleBn: '৪র্থ রাকাত (শেষ)',
        reciteEn: 'FARD: Only Al-Fatihah. SUNNAH/NAFL: Al-Fatihah + Surah → Ruku → 2 Sujood',
        reciteBn: 'ফরজ হলে শুধু সূরা ফাতিহা। সুন্নাত/নফল হলে ফাতিহা + অন্য সূরা → রুকু → ২ সিজদা',
        endingEn: 'Sit → Tashahhud → Durood Ibrahim → Dua Masura → Salam.',
        endingBn: 'বসুন → আত্তাহিয়্যাতু → দরূদ ইব্রাহীম → দুআ মাসূরা → সালাম।',
      },
    ],
  },
];

export const SPECIAL_PRAYERS: SpecialPrayerItem[] = [
  {
    id: 'jumuah',
    titleEn: 'Jumu‘ah (Friday Prayer)',
    titleBn: 'জুমু‘আর নামাজ (শুক্রবার)',
    arabicTitle: 'صلاة الجمعة',
    rulingEn: 'Fard-e-Ayn (for adult men in congregation)',
    rulingBn: 'ফরজে আইন (জামাতে আদায় করা)',
    rakatsEn: '4 Sunnah + 2 Fard (Jama‘ah) + 4 Sunnah + 2 Sunnah + 2 Nafl',
    rakatsBn: '৪ সুন্নাত + ২ ফরজ (জামাতে) + ৪ সুন্নাত + ২ সুন্নাত + ২ নফল',
    timeEn: 'Replaces Dhuhr time on Friday',
    timeBn: 'শুক্রবার যুহরের ওয়াক্তে',
    stepsEn: [
      'Perform Ghusl (bath), wear clean clothes, use Miswak and non-alcoholic perfume.',
      'Recite Surah Al-Kahf and send abundant Durood upon Prophet Muhammad (ﷺ).',
      'Go early to the Masjid and listen silently to both Khutbahs (no talking or phone use).',
      'Pray 2 Rakat Fard behind the Imam (recited aloud).',
      'After Fard, pray 4 Sunnat-e-Muakkadah, then 2 Sunnah, and optional 2 Nafl.',
    ],
    stepsBn: [
      'গোসল করুন, পরিষ্কার পোশাক পরুন, মিসওয়াক করুন ও সুগন্ধি ব্যবহার করুন।',
      'সূরা কাহাফ তিলাওয়াত করুন এবং বেশি বেশি দরূদ শরীফ পাঠ করুন।',
      'তাড়াতাড়ি মসজিদে যান এবং দুইটি খুতবা নীরবে মনোযোগসহ শুনুন (কথা বলা নিষেধ)।',
      'ইমামের পেছনে জেহরী (সরবে) কিরাতে ২ রাকাত ফরজ আদায় করুন।',
      'ফরজের পর ৪ সুন্নাতে মুয়াক্কাদাহ, ২ সুন্নাত এবং চাইলে ২ নফল পড়ুন।',
    ],
  },
  {
    id: 'eid',
    titleEn: 'Eid-ul-Fitr & Eid-ul-Adha',
    titleBn: 'ঈদুল ফিতর ও ঈদুল আযহার নামাজ',
    arabicTitle: 'صلاة العيدين',
    rulingEn: 'Wajib (Hanafi) / Sunnah Muakkadah (Shafi‘i)',
    rulingBn: 'ওয়াজিব (হানাফী) / সুন্নাতে মুয়াক্কাদাহ (শাফেঈ)',
    rakatsEn: '2 Rakats with 6 extra Takbirs (Hanafi) / 7+5 Takbirs (Shafi‘i)',
    rakatsBn: '২ রাকাত (হানাফী মতে ৬ অতিরিক্ত তাকবীর)',
    timeEn: 'From ~20 min after sunrise until Zawal',
    timeBn: 'সূর্যোদয়ের ~২০ মিনিট পর থেকে যাওয়ালের আগ পর্যন্ত',
    stepsEn: [
      'No Adhan or Iqamah is given. Eat dates before Eid-ul-Fitr; eat after prayer on Eid-ul-Adha.',
      '1st Rakat (Hanafi): Start with Takbir-e-Tahrima, fold hands and recite Sana, then say 3 EXTRA Takbirs (raise hands each time; drop hands after 1st & 2nd, fold after 3rd). Recite Al-Fatihah and a Surah, then complete Ruku & 2 Sujood.',
      '2nd Rakat (Hanafi): Recite Al-Fatihah and a Surah. Before Ruku, say 3 EXTRA Takbirs (raising and dropping hands each time), then bow into Ruku on the 4th Takbir and finish normally with Salam.',
      'Listen attentively to the two Eid Khutbahs delivered AFTER the prayer.',
    ],
    stepsBn: [
      'ঈদের নামাজে কোনো আযান বা ইকামত নেই। ঈদুল ফিতরে নামাজের আগে মিষ্টি খেয়ে যাওয়া সুন্নাত।',
      '১ম রাকাত (হানাফী): তাকবীরে তাহরীমা বলে হাত বেঁধে ছানা পড়ুন। এরপর ৩টি অতিরিক্ত তাকবীর (প্রথম ২টিতে হাত ছেড়ে দিন, ৩য়টিতে হাত বাঁধুন), তারপর সূরা ফাতিহা, অন্য সূরা, রুকু ও ২ সিজদা করুন।',
      '২য় রাকাত (হানাফী): সূরা ফাতিহা ও অন্য সূরা পড়ুন। রুকুর আগে ৩টি অতিরিক্ত তাকবীর (হাত তুলে ছেড়ে দিন), এরপর ৪র্থ তাকবীরে রুকু করে স্বাভাবিকভাবে সালাম ফিরিয়ে শেষ করুন।',
      'নামাজের পর ইমামের দুটি ঈদের খুতবা মনোযোগ দিয়ে শুনুন।',
    ],
    dua: {
      titleEn: 'Takbirat al-Tashriq (Eid Takbir)',
      titleBn: 'তাকবীরে তাশরীক (ঈদের তাকবীর)',
      arabic: 'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ لَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ وَلِلَّهِ الْحَمْدُ',
      transliterationEn: 'Allahu Akbar, Allahu Akbar, La ilaha illallahu wallahu Akbar, Allahu Akbar wa lillahil-hamd.',
      transliterationBn: 'আল্লাহু আকবার, আল্লাহু আকবার, লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার, আল্লাহু আকবার ওয়া লিল্লাহিল হামদ।',
      translationEn: 'Allah is the Greatest, Allah is the Greatest. There is no deity except Allah. Allah is the Greatest and to Allah belongs all praise.',
      translationBn: 'আল্লাহ সর্বশ্রেষ্ঠ, আল্লাহ সর্বশ্রেষ্ঠ। আল্লাহ ছাড়া কোনো উপাস্য নেই। আল্লাহ সর্বশ্রেষ্ঠ এবং সমস্ত প্রশংসা আল্লাহরই।',
      reference: 'Sunnah on Eid & Days of Tashriq',
    },
  },
  {
    id: 'janazah',
    titleEn: 'Salat al-Janazah (Funeral Prayer)',
    titleBn: 'জানাযার নামাজ (মৃত ব্যক্তির নামাজ)',
    arabicTitle: 'صلاة الجنازة',
    rulingEn: 'Fard Kifayah (communal obligation)',
    rulingBn: 'ফরজে কিফায়া',
    rakatsEn: 'Performed STANDING ONLY — 4 Takbirs (No Ruku, No Sujood)',
    rakatsBn: 'শুধু দাঁড়িয়ে ৪ তাকবীর (কোনো রুকু বা সিজদা নেই)',
    timeEn: 'Any valid time when the deceased is present',
    timeBn: 'মৃতদেহ সামনে রেখে যে কোনো বৈধ সময়ে',
    stepsEn: [
      '1st Takbir: Raise hands, say "Allahu Akbar", fold hands, recite Sana (with "wa jalla thana’uk" in Hanafi; or Al-Fatihah in Shafi‘i).',
      '2nd Takbir: Say "Allahu Akbar" (without raising hands), then recite Durood Ibrahim silently.',
      '3rd Takbir: Say "Allahu Akbar", then recite the Janazah Dua for the deceased (adult male/female or child).',
      '4th Takbir: Say "Allahu Akbar", then say Salam turning head right and left.',
    ],
    stepsBn: [
      '১ম তাকবীর: হাত উঠিয়ে "আল্লাহু আকবার" বলে হাত বাঁধুন, এরপর ছানা পড়ুন (হানাফী মতে "ওয়া জাল্লা ছানাউকা" সহ; শাফেঈ মতে সূরা ফাতিহা)।',
      '২য় তাকবীর: হাত না তুলেই "আল্লাহু আকবার" বলে দরূদ ইব্রাহীম পড়ুন।',
      '৩য় তাকবীর: "আল্লাহু আকবার" বলে মৃত ব্যক্তির (প্রাপ্তবয়স্ক/শিশু) জন্য জানাযার দুআ পড়ুন।',
      '৪র্থ তাকবীর: "আল্লাহু আকবার" বলে ডানে ও বামে সালাম ফিরিয়ে নামাজ শেষ করুন।',
    ],
    dua: {
      titleEn: 'Janazah Dua (Adults — Male / Female)',
      titleBn: 'জানাযার দুআ (প্রাপ্তবয়স্ক পুরুষ/নারী)',
      arabic:
        'اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ',
      transliterationEn:
        'Allahummaghfir li-hayyina wa mayyitina, wa shahidina wa gha’ibina, wa saghirina wa kabirina, wa dhakarina wa unthana. Allahumma man ahyaytahu minna fa-ahyihi ‘alal-Islam, wa man tawaffaytahu minna fatawaffahu ‘alal-iman.',
      transliterationBn:
        'আল্লাহুম্মাগফির লিহাইয়্যিনা ওয়া মাইয়্যিতিনা, ওয়া শাহিদিনা ওয়া গাইবিনা, ওয়া সাগীরিনা ওয়া কাবীরিনা, ওয়া জাকারিনা ওয়া উনছানা। আল্লাহুম্মা মান আহ্‌ইয়াইতাহু মিন্না ফা-আহ্‌য়িহী আলাল ইসলাম, ওয়া মান তাওয়াফফাইতাহু মিন্না ফাতাওয়াফফাহু আলাল ঈমান।',
      translationEn:
        'O Allah, forgive our living and our dead, those present and absent, our young and old, our males and females. O Allah, whomever among us You keep alive, keep him alive upon Islam, and whomever You take in death, take him upon Iman.',
      translationBn:
        'হে আল্লাহ! আমাদের জীবিত ও মৃত, উপস্থিত ও অনুপস্থিত, ছোট ও বড়, পুরুষ ও নারী সকলকে ক্ষমা করুন। আমাদের মধ্যে যাঁকে জীবিত রাখেন তাঁকে ইসলামের ওপর জীবিত রাখুন এবং যাঁকে মৃত্যু দান করেন তাঁকে ঈমানের সাথে মৃত্যু দিন।',
      reference: 'Abu Dawud 3201 / Tirmidhi 1024',
    },
    extraDuas: [
      {
        titleEn: 'Janazah Dua for a Boy (Child)',
        titleBn: 'নাবালেগ ছেলের জানাযার দুআ',
        arabic: 'اللَّهُمَّ اجْعَلْهُ لَنَا فَرَطًا وَاجْعَلْهُ لَنَا أَجْرًا وَذُخْرًا وَاجْعَلْهُ لَنَا شَافِعًا وَمُشَفَّعًا',
        transliterationEn: 'Allahummaj‘alhu lana faratan, waj‘alhu lana ajran wa dhukhran, waj‘alhu lana shafi‘an wa mushaffa‘a.',
        transliterationBn: 'আল্লাহুম্মাজ্‌‘আলহু লানা ফারাতান, ওয়াজ্‌‘আলহু লানা আজরাঁও ওয়া জুখরান, ওয়াজ্‌‘আলহু লানা শাফি‘আঁও ওয়া মুশাফ্‌ফা‘আ।',
        translationEn: 'O Allah, make him a precursor for us, a reward and treasure, and an accepted intercessor for us.',
        translationBn: 'হে আল্লাহ! তাকে আমাদের জন্য অগ্রগামী, প্রতিদান ও সঞ্চয় বানিয়ে দিন এবং আমাদের জন্য গ্রহণযোগ্য সুপারিশকারী করুন।',
      },
    ],
  },
  {
    id: 'istisqa',
    titleEn: 'Salat al-Istisqa (Prayer for Rain)',
    titleBn: 'ইস্তিসকার নামাজ (বৃষ্টির জন্য নামাজ)',
    arabicTitle: 'صلاة الاستسقاء',
    rulingEn: 'Sunnah Muakkadah during drought',
    rulingBn: 'খরা ও অনাবৃষ্টির সময় সুন্নাত',
    rakatsEn: '2 Rakats in open ground (aloud recitation) + Khutbah & Dua',
    rakatsBn: 'খোলা মাঠে ২ রাকাত (সরব কিরাত) + খুতবা ও দুআ',
    timeEn: 'Morning (after sunrise, like Eid prayer time)',
    timeBn: 'সকাল বেলা (ঈদের নামাজের সময়ের মতো)',
    stepsEn: [
      'Before going out, encourage repentance (Tawbah), charity, and fasting in humility.',
      'Walk calmly to an open field wearing simple, humble clothes (no perfume or pomp).',
      'Pray 2 Rakats behind the Imam (recited aloud), then listen to the Khutbah.',
      'Raise hands high facing Qibla asking Allah for gentle, beneficial rain and mercy.',
    ],
    stepsBn: [
      'মাঠে যাওয়ার আগে তাওবা, ইস্তিগফার ও দান-সদকা করুন।',
      'সাধারণ ও বিনম্র পোশাক পরে খোলা মাঠে যান।',
      'ইমামের পেছনে সরব কিরাতে ২ রাকাত নামাজ পড়ে খুতবা শুনুন।',
      'কিবলামুখী হয়ে দুহাত তুলে আল্লাহর কাছে কল্যাণকর ও রহমতের বৃষ্টির জন্য দুআ করুন।',
    ],
    dua: {
      titleEn: 'Prophetic Dua for Rain',
      titleBn: 'বৃষ্টির জন্য নবীজীর ﷺ দুআ',
      arabic: 'اللَّهُمَّ اسْقِنَا غَيْثًا مُغِيثًا مَرِيئًا مَرِيعًا نَافِعًا غَيْرَ ضَارٍّ عَاجِلًا غَيْرَ آجِلٍ',
      transliterationEn: 'Allahummasqina ghaythan mughithan, mari’an mari‘an, nafi‘an ghayra darrin, ‘ajilan ghayra ajil.',
      transliterationBn: 'আল্লাহুম্মাসকিনা গাইছান মুগীছান, মারী‘আন মারী‘আন, নাফি‘আন গাইরা দাররিন, আজিলান গাইরা আজিল।',
      translationEn: 'O Allah, give us relieving, wholesome, abundant, beneficial rain that brings no harm — soon, without delay.',
      translationBn: 'হে আল্লাহ! আমাদের এমন বৃষ্টি দান করুন যা সাহায্যকারী, সুস্বাদু, উর্বরকারী, উপকারী ও ক্ষতিকর নয় — শীঘ্রই, বিলম্ব না করে।',
      reference: 'Abu Dawud 1169',
    },
  },
  {
    id: 'eclipse',
    titleEn: 'Salat al-Kusuf & Khusuf (Eclipse Prayer)',
    titleBn: 'সূর্য ও চন্দ্রগ্রহণের নামাজ (কুসুফ/খুসুফ)',
    arabicTitle: 'صلاة الكسوف والخسوف',
    rulingEn: 'Sunnah Muakkadah during solar or lunar eclipse',
    rulingBn: 'সূর্য বা চন্দ্রগ্রহণের সময় সুন্নাত',
    rakatsEn: '2 Rakats (lengthened recitation, Ruku & Sujood) + Istighfar',
    rakatsBn: '২ রাকাত (দীর্ঘ কিরাত, রুকু ও সিজদাসহ)',
    timeEn: 'During the solar (Kusuf) or lunar (Khusuf) eclipse',
    timeBn: 'সূর্যগ্রহণ বা চন্দ্রগ্রহণ চলাকালীন সময়',
    stepsEn: [
      'Gather without Adhan (or call "As-salatu jami‘ah").',
      'Offer 2 Rakats with long Quran recitation, long Ruku, and long Sujood.',
      'Continue making Dua, Istighfar, Takbir, and giving charity until the eclipse clears.',
    ],
    stepsBn: [
      'কোনো আযান নেই; চাইলে "আস-সালাতু জামি‘আহ" বলে ডাকা যায়।',
      '২ রাকাত নামাজ দীর্ঘ কিরাত, দীর্ঘ রুকু ও দীর্ঘ সিজদাসহ আদায় করুন।',
      'গ্রহণ শেষ না হওয়া পর্যন্ত দুআ, ইস্তিগফার, তাকবীর ও দান-সদকা চালিয়ে যান।',
    ],
  },
  {
    id: 'istikhara',
    titleEn: 'Salat al-Istikhara (Guidance Prayer)',
    titleBn: 'ইস্তিখারার নামাজ (কল্যাণ কামনা)',
    arabicTitle: 'صلاة الاستخارة',
    rulingEn: 'Sunnah when making an important halal decision',
    rulingBn: 'যেকোনো গুরুত্বপূর্ণ হালাল সিদ্ধান্তের আগে সুন্নাত',
    rakatsEn: '2 Rakat Nafl + Istikhara Dua after Salam',
    rakatsBn: '২ রাকাত নফল + সালামের পর ইস্তিখারার দুআ',
    timeEn: 'Any non-forbidden time (best before sleep or after Isha)',
    timeBn: 'নিষিদ্ধ সময় ছাড়া যেকোনো সময় (রাতে ঘুমানোর আগে উত্তম)',
    stepsEn: [
      'Pray 2 Rakat Nafl (Surah Al-Kafirun in 1st & Al-Ikhlas in 2nd are recommended).',
      'After Salam, praise Allah, send Durood upon the Prophet (ﷺ), and recite Dua al-Istikhara.',
      'Place trust in Allah and proceed toward what feels clear and peaceful.',
    ],
    stepsBn: [
      '২ রাকাত নফল নামাজ পড়ুন (১ম রাকাতে সূরা কাফিরুন ও ২য় রাকাতে সূরা ইখলাস পড়া উত্তম)।',
      'সালামের পর আল্লাহর প্রশংসা ও দরূদ পড়ে নিচের ইস্তিখারার দুআ পড়ুন।',
      'আল্লাহর ওপর ভরসা রাখুন এবং যেদিকে মন প্রশান্ত ও সহজ হয় সেদিকে অগ্রসর হোন।',
    ],
    dua: {
      titleEn: 'Dua al-Istikhara',
      titleBn: 'ইস্তিখারার দুআ',
      arabic:
        'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ وَتَعْلَمُ وَلَا أَعْلَمُ وَأَنْتَ عَلَّامُ الْغُيُوبِ',
      transliterationEn:
        'Allahumma inni astakhiruka bi-‘ilmika, wa astaqdiruka bi-qudratika, wa as’aluka min fadlikal-‘azim, fa-innaka taqdiru wa la aqdiru, wa ta‘lamu wa la a‘lamu, wa Anta ‘Allamul-ghuyub...',
      transliterationBn:
        'আল্লাহুম্মা ইন্নী আস্তাখীরুকা বি-ইলমিকা, ওয়া আস্তাকদিরুকা বি-কুদরাতিকা, ওয়া আসআলুকা মিন ফাদলিকাল আজীম, ফা-ইন্নাকা তাকদিরু ওয়ালা আকদিরু, ওয়া তা‘লামু ওয়ালা আ‘লামু, ওয়া আনতা আল্লামুল গুয়ূব...',
      translationEn:
        'O Allah, I seek Your guidance through Your knowledge, Your strength through Your power, and I ask of Your immense bounty. For You have power and I do not; You know and I do not; and You are the Knower of the unseen.',
      translationBn:
        'হে আল্লাহ! আমি আপনার জ্ঞানের মাধ্যমে আপনার কাছে কল্যাণ কামনা করছি, আপনার শক্তির মাধ্যমে সামর্থ্য চাইছি এবং আপনার মহান অনুগ্রহ প্রার্থনা করছি। নিশ্চয়ই আপনি সক্ষম আর আমি অক্ষম; আপনি জানেন আর আমি জানি না; আপনি অদৃশ্য সম্পর্কে সম্যক অবগত।',
      reference: 'Sahih al-Bukhari 1162',
    },
  },
  {
    id: 'hajah',
    titleEn: 'Salat al-Hajah (Prayer of Need)',
    titleBn: 'সালাতুল হাজত (প্রয়োজনের নামাজ)',
    arabicTitle: 'صلاة الحاجة',
    rulingEn: 'Nafl prayer when facing a genuine need',
    rulingBn: 'যেকোনো বৈধ প্রয়োজনে নফল নামাজ',
    rakatsEn: '2 Rakat Nafl + Praise, Durood & Dua',
    rakatsBn: '২ রাকাত নফল + হামদ, দরূদ ও মুনাজাত',
    timeEn: 'Any non-forbidden time',
    timeBn: 'নিষিদ্ধ সময় ছাড়া যেকোনো সময়',
    stepsEn: [
      'Perform fresh Wudu carefully and offer 2 Rakat Nafl sincerely.',
      'After Salam, praise Allah, send Durood on the Prophet (ﷺ), and recite the Dua of Need.',
    ],
    stepsBn: [
      'ভালোভাবে ওযু করে একাগ্রতার সাথে ২ রাকাত নফল নামাজ পড়ুন।',
      'সালামের পর আল্লাহর প্রশংসা, দরূদ শরীফ ও নিচের দুআ পড়ে নিজের বৈধ প্রয়োজন আল্লাহর কাছে চান।',
    ],
    dua: {
      titleEn: 'Dua for Need (Hajah)',
      titleBn: 'সালাতুল হাজতের দুআ',
      arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ الْحَلِيمُ الْكَرِيمُ، سُبْحَانَ اللَّهِ رَبِّ الْعَرْشِ الْعَظِيمِ',
      transliterationEn: 'La ilaha illallahul-Halimul-Karim, Subhanallahi Rabbil-‘Arshil-‘Azim.',
      transliterationBn: 'লা ইলাহা ইল্লাল্লাহুল হালীমুল কারীম, সুবহানাল্লাহি রাব্বিল আরশিল আজীম।',
      translationEn: 'There is no deity except Allah, the Forbearing, the Generous. Glory be to Allah, Lord of the Mighty Throne.',
      translationBn: 'সহনশীল ও দয়ালু আল্লাহ ব্যতীত কোনো উপাস্য নেই। মহান আরশের অধিপতি আল্লাহর পবিত্রতা ঘোষণা করছি।',
      reference: 'Tirmidhi 479',
    },
  },
  {
    id: 'tawbah',
    titleEn: 'Salat al-Tawbah (Prayer of Repentance)',
    titleBn: 'সালাতুত তাওবাহ (ক্ষমা ও তওবার নামাজ)',
    arabicTitle: 'صلاة التوبة',
    rulingEn: 'Recommended Sunnah after committing a sin',
    rulingBn: 'কোনো গুনাহ হয়ে গেলে সুন্নাত',
    rakatsEn: '2 Rakat Nafl + sincere Istighfar',
    rakatsBn: '২ রাকাত নফল + খাঁটি তওবা ও ইস্তিগফার',
    timeEn: 'Any non-forbidden time',
    timeBn: 'নিষিদ্ধ সময় ছাড়া যেকোনো সময়',
    stepsEn: [
      'Make Wudu calmly with remorse in the heart.',
      'Pray 2 Rakat Nafl sincerely solely for Allah.',
      'Ask forgiveness (Sayyidul Istighfar) and firmly resolve not to return to the sin.',
    ],
    stepsBn: [
      'অনুতপ্ত মনে সুন্দর করে ওযু করুন।',
      'একাগ্রতার সাথে ২ রাকাত নফল নামাজ পড়ুন।',
      'সায়্যিদুল ইস্তিগফার পড়ে ক্ষমা চান এবং ওই গুনাহ আর না করার দৃঢ় সংকল্প করুন।',
    ],
  },
  {
    id: 'nafls',
    titleEn: 'Key Nafl Prayers (Tahajjud, Ishraq, Duha, Awwabin)',
    titleBn: 'গুরুত্বপূর্ণ নফল নামাজসমূহ (তাহাজ্জুদ, ইশরাক, চাশত, আওয়াবিন)',
    arabicTitle: 'النوافل',
    rulingEn: 'Voluntary prayers of immense reward',
    rulingBn: 'অধিক সওয়াবের নফল ইবাদতসমূহ',
    rakatsEn: 'Tahajjud: 2–8 • Ishraq: 2 • Duha: 2–8 • Awwabin: 2–6 • Tarawih: 8/20',
    rakatsBn: 'তাহাজ্জুদ: ২–৮ • ইশরাক: ২ • চাশত/দুহা: ২–৮ • আওয়াবিন: ২–৬ • তারাবীহ: ৮/২০',
    timeEn: 'Spread across night and day outside forbidden times',
    timeBn: 'নিষিদ্ধ সময় ব্যতীত রাত ও দিনের নির্ধারিত সময়ে',
    stepsEn: [
      'Tahajjud: Last third of night after sleeping — best voluntary prayer after the 5 Fard.',
      'Ishraq: ~15–20 minutes after sunrise after staying in Dhikr from Fajr.',
      'Duha (Chasht): Mid-morning until ~15 min before Dhuhr (2 to 8 Rakats).',
      'Awwabin: 2 to 6 Rakats after Maghrib Sunnah.',
      'Tarawih: Special night prayer in Ramadan after Isha.',
    ],
    stepsBn: [
      'তাহাজ্জুদ: ঘুম থেকে উঠে রাতের শেষ তৃতীয়াংশে (ফরজের পর সর্বোত্তম নামাজ)।',
      'ইশরাক: সূর্যোদয়ের ~১৫–২০ মিনিট পর (২ বা ৪ রাকাত)।',
      'চাশত/দুহা: সূর্য কিছুটা উঁচু হওয়ার পর থেকে যুহরের ~১৫ মিনিট আগ পর্যন্ত (২–৮ রাকাত)।',
      'আওয়াবিন: মাগরিবের ২ রাকাত সুন্নাতের পর ২–৬ রাকাত।',
      'তারাবীহ: রমজান মাসে ইশার পর বিশেষ রাতের নামাজ।',
    ],
  },
];
