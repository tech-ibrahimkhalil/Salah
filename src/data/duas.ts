import { EXTRA_DUAS } from '@/src/data/extraDuas';
import { MORE_DUAS } from '@/src/data/moreDuas';
import type { DuaCategory, DuaItem, TasbihPreset } from '@/src/types';

export interface DuaCategoryMeta {
  category: DuaCategory;
  titleEn: string;
  titleBn: string;
  icon: string;
  accent: 'primary' | 'gold';
}

export const DUA_CATEGORY_META: DuaCategoryMeta[] = [
  { category: 'Rabbana Duas', titleEn: 'Rabbana Duas', titleBn: 'রব্বানা দোয়া', icon: 'book-outline', accent: 'gold' },
  { category: 'Morning & Evening', titleEn: 'Morning & Eve', titleBn: 'সকাল ও সন্ধ্যা', icon: 'sunny-outline', accent: 'primary' },
  { category: 'Health & Shifa', titleEn: 'Health & Shifa', titleBn: 'সুস্থতা ও শিফা', icon: 'medkit-outline', accent: 'gold' },
  { category: 'Rizq & Debt', titleEn: 'Rizq & Debt', titleBn: 'রিজিক ও ঋণমুক্তি', icon: 'wallet-outline', accent: 'primary' },
  { category: 'Daily Life', titleEn: 'Daily Life', titleBn: 'দৈনন্দিন দোয়া', icon: 'home-outline', accent: 'primary' },
  { category: 'Istikhara & Exam', titleEn: 'Istikhara & Exam', titleBn: 'ইস্তিখারা ও পরীক্ষা', icon: 'compass-outline', accent: 'gold' },
  { category: 'Salah & After Prayer', titleEn: 'Salah & Adhan', titleBn: 'নামাজ ও আজান', icon: 'time-outline', accent: 'primary' },
  { category: 'Masjid & Wudu', titleEn: 'Masjid & Wudu', titleBn: 'মসজিদ ও অযু', icon: 'water-outline', accent: 'gold' },
  { category: 'Sleep & Waking', titleEn: 'Sleep & Waking', titleBn: 'ঘুম ও জাগরণ', icon: 'moon-outline', accent: 'primary' },
  { category: 'Food & Drink', titleEn: 'Food & Drink', titleBn: 'খাবার ও পানীয়', icon: 'restaurant-outline', accent: 'gold' },
  { category: 'Travel & Protection', titleEn: 'Travel & Safety', titleBn: 'সফর ও সুরক্ষা', icon: 'airplane-outline', accent: 'primary' },
  { category: 'Distress & Forgiveness', titleEn: 'Forgiveness', titleBn: 'ক্ষমা ও প্রশান্তি', icon: 'heart-outline', accent: 'gold' },
  { category: 'Family & Guidance', titleEn: 'Family & Kids', titleBn: 'পরিবার ও হেদায়াত', icon: 'people-outline', accent: 'primary' },
  { category: 'Graveyard & Grief', titleEn: 'Grave & Grief', titleBn: 'কবর ও বিপদ', icon: 'leaf-outline', accent: 'gold' },
  { category: 'Jumu‘ah & Salawat', titleEn: 'Jumu‘ah & Durood', titleBn: 'জুম্মা ও দরূদ', icon: 'sparkles-outline', accent: 'primary' },
  { category: 'Prophets’ Duas', titleEn: 'Prophets’ Duas', titleBn: 'নবীদের দোয়া', icon: 'star-outline', accent: 'gold' },
];

export const DUA_CATEGORIES: DuaCategory[] = DUA_CATEGORY_META.map((m) => m.category);

const BASE_DUAS: DuaItem[] = [
  // Morning & Evening
  {
    id: 'me-1',
    category: 'Morning & Evening',
    title: 'Ayatul Kursi (Protection)',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      "Allahu la ilaha illa Huwal-Hayyul-Qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi-idhnih...",
    transliterationBn:
      'আল্লাহু লা ইলাহা ইল্লা হুওয়াল হাইয়্যুল কাইয়্যুম। লা তা’খুজুহু সিনাতুওঁ ওয়ালা নাওম। লাহু মা ফিস সামাওয়াতি ওয়ামা ফিল আরদ্‌...',
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth.',
    translationBn:
      'আল্লাহ, তিনি ছাড়া কোনো সত্য উপাস্য নেই। তিনি চিরঞ্জীব, সর্বসত্তার ধারক। তাঁকে তন্দ্রা ও নিদ্রা স্পর্শ করে না। আসমান ও জমিনে যা কিছু আছে সবই তাঁর। তাঁর অনুমতি ব্যতীত কে তাঁর কাছে সুপারিশ করবে?',
    reference: 'Quran 2:255 (Al-Baqarah)',
    recommendedCount: 1,
  },
  {
    id: 'me-2',
    category: 'Morning & Evening',
    title: 'Contentment with Allah',
    arabic:
      'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    transliteration:
      "Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin (sallallahu 'alayhi wa sallam) Nabiyyan.",
    transliterationBn:
      'রাদীতু বিল্লাহি রাব্বাও ওয়া বিল ইসলামি দীনাও ওয়া বিমুহাম্মাদিন সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম নাবিয়্যা।',
    translation:
      'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
    translationBn:
      'আমি আল্লাহকে রব হিসেবে, ইসলামকে দ্বীন হিসেবে এবং মুহাম্মাদ (ﷺ)-কে নবী হিসেবে সন্তুষ্টচিত্তে মেনে নিলাম।',
    reference: 'Hisn al-Muslim / Abu Dawud 5072',
    recommendedCount: 3,
  },
  {
    id: 'me-3',
    category: 'Morning & Evening',
    title: 'In the Name of Allah (Nothing Harms)',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    transliteration:
      "Bismillahil-ladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
    transliterationBn:
      'বিসমিল্লাহিল্লাজি লা ইয়াদুররু মা‘আসমিহি শাইউন ফিল আরদি ওয়ালা ফিস সামায়ি ওয়া হুয়াস সামীউল আলীম।',
    translation:
      'In the Name of Allah, with whose Name nothing on earth or in the heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
    translationBn:
      'আল্লাহর নামে (শুরু করছি), যাঁর নামের বরকতে আসমান ও জমিনের কোনো কিছুই কোনো ক্ষতি করতে পারে না। তিনি সর্বশ্রোতা, সর্বজ্ঞ।',
    reference: 'Abu Dawud 5088 / Tirmidhi 3388',
    recommendedCount: 3,
  },
  {
    id: 'me-4',
    category: 'Morning & Evening',
    title: 'Morning Gratitude',
    arabic:
      'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    transliteration:
      'Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu wa ilaykan-nushur.',
    transliterationBn:
      'আল্লাহুম্মা বিকা আসবাহনা, ওয়া বিকা আমসাইনা, ওয়া বিকা নাহ্‌ইয়া, ওয়া বিকা নামুতু ওয়া ইলাইকান নুশুর।',
    translation:
      'O Allah, by Your leave we have reached the morning and by Your leave we have reached the evening, by Your leave we live and die and unto You is our resurrection.',
    translationBn:
      'হে আল্লাহ! আপনারই অনুগ্রহে আমরা সকালে উপনীত হয়েছি এবং সন্ধ্যায় উপনীত হই। আপনারই হুকুমে আমরা জীবিত থাকি ও মৃত্যুবরণ করি এবং আপনার কাছেই আমাদের পুনরুত্থান।',
    reference: 'Tirmidhi 3391',
    recommendedCount: 1,
  },
  // Salah & After Prayer
  {
    id: 'sp-1',
    category: 'Salah & After Prayer',
    title: 'Dua After Hearing the Adhan',
    arabic:
      'اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَّحْمُودًا الَّذِي وَعَدْتَهُ',
    transliteration:
      "Allahumma Rabba hadhihid-da'watit-tammah, was-salatil-qa'imah, ati Muhammadanil-wasilata wal-fadilah, wab'ath-hu maqaman mahmudanil-ladhi wa'adtah.",
    transliterationBn:
      'আল্লাহুম্মা রাব্বা হাজিহিদ দা‘ওয়াতিত তাম্মাহ, ওয়াস সালাতিল কা-ইমাহ, আতি মুহাম্মাদানিল ওয়াসীলাতা ওয়াল ফাদীলাহ, ওয়াব‘আসহু মাকামাম মাহমুদানিল্লাজি ওয়া‘আদতাহ।',
    translation:
      'O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the honored station You have promised him.',
    translationBn:
      'হে আল্লাহ! এই পরিপূর্ণ আহ্বান ও প্রতিষ্ঠিত নামাজের রব, মুহাম্মাদ (ﷺ)-কে ওসীলা ও মর্যাদা দান করুন এবং তাঁকে প্রশংসিত স্থানে অধিষ্ঠিত করুন, যার ওয়াদা আপনি তাঁকে দিয়েছেন।',
    reference: 'Sahih al-Bukhari 614',
    recommendedCount: 1,
  },
  {
    id: 'sp-2',
    category: 'Salah & After Prayer',
    title: 'Peace After Taslim',
    arabic:
      'أَسْتَغْفِرُ اللَّهَ (ثَلَاثًا) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    transliteration:
      'Astaghfirullah (3x). Allahumma Antas-Salam wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram.',
    transliterationBn:
      'আস্তাগফিরুল্লাহ (৩ বার)। আল্লাহুম্মা আনতাস সালাম ওয়া মিনকাস সালাম, তাবারাকতা ইয়া জাল জালালি ওয়াল ইকরাম।',
    translation:
      'I seek forgiveness from Allah (three times). O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honor.',
    translationBn:
      'আমি আল্লাহর কাছে ক্ষমা প্রার্থনা করছি (৩ বার)। হে আল্লাহ! আপনিই শান্তি এবং আপনার পক্ষ থেকেই শান্তি আসে। আপনি বরকতময়, হে মহত্ত্ব ও সম্মানের অধিকারী।',
    reference: 'Sahih Muslim 591',
    recommendedCount: 1,
  },
  {
    id: 'sp-3',
    category: 'Salah & After Prayer',
    title: 'Help in Remembrance & Gratitude',
    arabic:
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ',
    transliteration: "Allahumma a'inni 'ala dhikrika, wa shukrika, wa husni 'ibadatik.",
    transliterationBn: 'আল্লাহুম্মা আ‘ইন্নী আলা জিকরিকা ওয়া শুকরিকা ওয়া হুসনি ইবাদাতিক।',
    translation:
      'O Allah, help me to remember You, to give thanks to You, and to worship You in the best of manners.',
    translationBn:
      'হে আল্লাহ! আমাকে আপনার জিকির, আপনার শুকরিয়া এবং উত্তমরূপে আপনার ইবাদত করার তাওফিক দান করুন।',
    reference: 'Abu Dawud 1522',
    recommendedCount: 1,
  },
  {
    id: 'sp-4',
    category: 'Salah & After Prayer',
    title: 'Beneficial Knowledge & Provision',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    transliteration:
      "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan.",
    transliterationBn:
      'আল্লাহুম্মা ইন্নী আসআলুকা ইলমান নাফি‘আন, ওয়া রিযকান তাইয়্যিবান, ওয়া আমালান মুতাকাব্বালান।',
    translation:
      'O Allah, I ask You for beneficial knowledge, pure provision, and deeds that will be accepted.',
    translationBn:
      'হে আল্লাহ! আমি আপনার কাছে উপকারী জ্ঞান, পবিত্র রিজিক এবং কবুলযোগ্য নেক আমল প্রার্থনা করছি।',
    reference: 'Ibn Majah 925 (after Fajr)',
    recommendedCount: 1,
  },
  // Masjid & Wudu
  {
    id: 'mw-1',
    category: 'Masjid & Wudu',
    title: 'Entering the Masjid',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    transliteration: 'Allahummaftah li abwaba rahmatik.',
    transliterationBn: 'আল্লাহুম্মাফ্‌তাহ্‌ লী আবওয়াবা রাহ্‌মাতিক।',
    translation: 'O Allah, open the gates of Your mercy for me.',
    translationBn: 'হে আল্লাহ! আমার জন্য আপনার রহমতের দরজাসমূহ খুলে দিন।',
    reference: 'Sahih Muslim 713',
    recommendedCount: 1,
  },
  {
    id: 'mw-2',
    category: 'Masjid & Wudu',
    title: 'Leaving the Masjid',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    transliteration: "Allahumma inni as'aluka min fadlik.",
    transliterationBn: 'আল্লাহুম্মা ইন্নী আসআলুকা মিন ফাদ্‌লিক।',
    translation: 'O Allah, I ask You from Your bounty.',
    translationBn: 'হে আল্লাহ! আমি আপনার কাছে আপনার অনুগ্রহ প্রার্থনা করছি।',
    reference: 'Sahih Muslim 713',
    recommendedCount: 1,
  },
  {
    id: 'mw-3',
    category: 'Masjid & Wudu',
    title: 'After Completing Wudu',
    arabic:
      'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    transliteration:
      "Ashhadu an la ilaha illallahu wahdahu la sharika lahu, wa ashhadu anna Muhammadan 'abduhu wa rasuluh.",
    transliterationBn:
      'আশহাদু আল লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহ।',
    translation:
      'I bear witness that there is no deity worthy of worship except Allah alone, without partner, and I bear witness that Muhammad is His servant and Messenger.',
    translationBn:
      'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ব্যতীত কোনো সত্য উপাস্য নেই, তিনি একক, তাঁর কোনো শরীক নেই। আমি আরও সাক্ষ্য দিচ্ছি যে মুহাম্মাদ (ﷺ) তাঁর বান্দা ও রাসূল।',
    reference: 'Sahih Muslim 234',
    recommendedCount: 1,
  },
  {
    id: 'mw-4',
    category: 'Masjid & Wudu',
    title: 'Light on the Way to Prayer',
    arabic:
      'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي لِسَانِي نُورًا، وَفِي سَمْعِي نُورًا، وَفِي بَصَرِي نُورًا',
    transliteration:
      "Allahummaj'al fi qalbi nuran, wa fi lisani nuran, wa fi sam'i nuran, wa fi basari nuran.",
    transliterationBn:
      'আল্লাহুম্মাজ্‌‘আল ফী কালবী নূরান, ওয়া ফী লিসানী নূরান, ওয়া ফী সাম‘ঈ নূরান, ওয়া ফী বাসারী নূরান।',
    translation:
      'O Allah, place light in my heart, light upon my tongue, light in my hearing, and light in my sight.',
    translationBn:
      'হে আল্লাহ! আমার অন্তরে নূর দিন, আমার জিহ্বায় নূর দিন, আমার শ্রবণে নূর দিন এবং আমার দৃষ্টিতে নূর দিন।',
    reference: 'Sahih Muslim 763',
    recommendedCount: 1,
  },
  // Sleep & Waking
  {
    id: 'sw-1',
    category: 'Sleep & Waking',
    title: 'Before Sleeping',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika Allahumma amutu wa ahya.',
    transliterationBn: 'বিসমিকা আল্লাহুম্মা আমূতু ওয়া আহ্‌ইয়া।',
    translation: 'In Your Name, O Allah, I die and I live.',
    translationBn: 'হে আল্লাহ! আপনার নামেই আমি মৃত্যুবরণ করি (ঘুমাই) এবং আপনার নামেই জীবিত হই (জাগ্রত হই)।',
    reference: 'Sahih al-Bukhari 6324',
    recommendedCount: 1,
  },
  {
    id: 'sw-2',
    category: 'Sleep & Waking',
    title: 'Upon Waking Up',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    transliteration: "Alhamdulillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
    transliterationBn:
      'আলহামদুলিল্লাহিল্লাজি আহ্‌ইয়ানা বা‘দা মা আমাতানা ওয়া ইলাইহিন নুশূর।',
    translation:
      'All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection.',
    translationBn:
      'সকল প্রশংসা সেই আল্লাহর, যিনি আমাদের মৃত্যুর (ঘুমের) পর পুনরায় জীবন দান করেছেন এবং তাঁরই কাছে আমাদের পুনরুত্থান।',
    reference: 'Sahih al-Bukhari 6312',
    recommendedCount: 1,
  },
  {
    id: 'sw-3',
    category: 'Sleep & Waking',
    title: 'Seeking Good Dreams & Peace',
    arabic: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ',
    transliteration: "Allahumma qini 'adhabaka yawma tab'athu 'ibadak.",
    transliterationBn: 'আল্লাহুম্মা কিনী আজাবাকা ইয়াওমা তাব্‌‘আছু ইবাদাক।',
    translation: 'O Allah, protect me from Your punishment on the Day You resurrect Your servants.',
    translationBn: 'হে আল্লাহ! যেদিন আপনি আপনার বান্দাদের পুনরুত্থিত করবেন, সেদিন আমাকে আপনার শাস্তি থেকে রক্ষা করুন।',
    reference: 'Abu Dawud 5045',
    recommendedCount: 3,
  },
  {
    id: 'sw-4',
    category: 'Sleep & Waking',
    title: 'Entrusting the Soul to Allah',
    arabic:
      'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا',
    transliteration:
      "Bismika Rabbi wada'tu janbi, wa bika arfa'uhu, fa-in amsakta nafsi farhamha.",
    transliterationBn:
      'বিসমিকা রাব্বী ওয়াদা‘তু জাম্বী, ওয়া বিকা আরফা‘উহু, ফা-ইন আমসাকতা নাফসী ফারহামহা।',
    translation:
      'In Your Name my Lord, I lie down and in Your Name I rise. Should You take my soul, then have mercy upon it.',
    translationBn:
      'হে আমার রব! আপনার নামেই আমি আমার পার্শ্বদেশ বিছানায় রাখছি এবং আপনার সাহায্যেই তা উঠাবো। আপনি যদি আমার প্রাণ আটক রাখেন তবে তার ওপর রহম করুন।',
    reference: 'Sahih al-Bukhari 6320',
    recommendedCount: 1,
  },
  // Food & Drink
  {
    id: 'fd-1',
    category: 'Food & Drink',
    title: 'Before Eating',
    arabic: 'بِسْمِ اللَّهِ',
    transliteration: 'Bismillah.',
    transliterationBn: 'বিসমিল্লাহ।',
    translation: 'In the Name of Allah.',
    translationBn: 'আল্লাহর নামে শুরু করছি।',
    reference: 'Sahih al-Bukhari 5376',
    recommendedCount: 1,
  },
  {
    id: 'fd-2',
    category: 'Food & Drink',
    title: 'If Forgetting Bismillah',
    arabic: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ',
    transliteration: 'Bismillahi awwalahu wa akhirahu.',
    transliterationBn: 'বিসমিল্লাহি আউওয়ালাহু ওয়া আখিরাহু।',
    translation: 'In the Name of Allah at its beginning and its end.',
    translationBn: 'এর শুরু ও শেষে আল্লাহর নামে।',
    reference: 'Abu Dawud 3767',
    recommendedCount: 1,
  },
  {
    id: 'fd-3',
    category: 'Food & Drink',
    title: 'After Eating',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    transliteration:
      "Alhamdulillahil-ladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
    transliterationBn:
      'আলহামদুলিল্লাহিল্লাজি আত্‌‘আমানী হাজা ওয়া রাজাকানীহি মিন গাইরি হাওলিম মিন্নী ওয়ালা কুওওয়াহ।',
    translation:
      'All praise is for Allah who fed me this and provided it for me without any might nor power from myself.',
    translationBn:
      'সকল প্রশংসা আল্লাহর, যিনি আমাকে এই খাবার খাইয়েছেন এবং আমার কোনো শক্তি ও সামর্থ্য ছাড়াই তা আমাকে দান করেছেন।',
    reference: 'Tirmidhi 3458',
    recommendedCount: 1,
  },
  {
    id: 'fd-4',
    category: 'Food & Drink',
    title: 'When Breaking Fast (Iftar)',
    arabic:
      'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
    transliteration: "Dhahabaz-zama'u wabtallatil-'uruqu, wa thabatal-ajru in sha' Allah.",
    transliterationBn:
      'জাহাবাজ জামা’উ ওয়াবতাল্লাতিল উরূকু, ওয়া ছাবাতাল আজরু ইন শা-আল্লাহ।',
    translation:
      'The thirst is gone, the veins are moistened, and the reward is confirmed, if Allah wills.',
    translationBn:
      'পিপাসা দূর হয়েছে, শিরা-উপশিরা সিক্ত হয়েছে এবং ইনশা-আল্লাহ সওয়াব নির্ধারিত হয়েছে।',
    reference: 'Abu Dawud 2357',
    recommendedCount: 1,
  },
  // Travel & Protection
  {
    id: 'tp-1',
    category: 'Travel & Protection',
    title: 'Leaving the Home',
    arabic:
      'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Bismillahi, tawakkaltu ‘alallahi, wa la hawla wa la quwwata illa billah.',
    transliterationBn:
      'বিসমিল্লাহি তাওয়াক্কালতু আলাল্লাহি ওয়ালা হাওলা ওয়ালা কুওওয়াতা ইল্লা বিল্লাহ।',
    translation:
      'In the Name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.',
    translationBn:
      'আল্লাহর নামে (বের হলাম), আমি আল্লাহর ওপর ভরসা করলাম। আল্লাহর সাহায্য ছাড়া কোনো শক্তি ও ক্ষমতা নেই।',
    reference: 'Abu Dawud 5095',
    recommendedCount: 1,
  },
  {
    id: 'tp-2',
    category: 'Travel & Protection',
    title: 'Dua for Traveling',
    arabic:
      'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ',
    transliteration:
      'Subhanal-ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.',
    transliterationBn:
      'সুবহানাল্লাজি সাখখারা লানা হাজা ওয়ামা কুন্না লাহু মুকরিনীন, ওয়া ইন্না ইলা রাব্বিনা লামুনকালিবূন।',
    translation:
      'Glory be to Him who has subjected this to us, and we could never have accomplished it by ourselves. Indeed, to our Lord we will return.',
    translationBn:
      'পবিত্র সেই সত্তা, যিনি এ বাহনকে আমাদের অধীন করে দিয়েছেন, অথচ আমরা এটিকে বশীভূত করতে সক্ষম ছিলাম না। আর নিশ্চয়ই আমরা আমাদের রবের কাছে ফিরে যাবো।',
    reference: 'Quran 43:13-14 / Sahih Muslim 1342',
    recommendedCount: 1,
  },
  {
    id: 'tp-3',
    category: 'Travel & Protection',
    title: 'Entering a New Place',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliteration: "A'udhu bi-kalimatillahit-tammati min sharri ma khalaq.",
    transliterationBn: 'আ‘উজু বিকালিমাতিল্লাহিত তাম্মাতি মিন শাররি মা খালাক।',
    translation: 'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    translationBn: 'আমি আল্লাহর পরিপূর্ণ বাণীসমূহের মাধ্যমে তাঁর সৃষ্ট সকল অনিষ্ট থেকে আশ্রয় প্রার্থনা করছি।',
    reference: 'Sahih Muslim 2708',
    recommendedCount: 3,
  },
  {
    id: 'tp-4',
    category: 'Travel & Protection',
    title: 'Protection from Every Harm',
    arabic:
      'اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ، وَمِنْ خَلْفِي، وَعَنْ يَمِينِي، وَعَنْ شِمَالِي، وَمِنْ فَوْقِي',
    transliteration:
      "Allahummahfazni min bayni yadayya, wa min khalfi, wa 'an yamini, wa 'an shimali, wa min fawqi.",
    transliterationBn:
      'আল্লাহুম্মাহ্‌ফাজনী মিন বাইনি ইয়াদাইয়া, ওয়া মিন খালফী, ওয়া আন ইয়ামীনী, ওয়া আন শিমালী, ওয়া মিন ফাওকী।',
    translation:
      'O Allah, protect me from before me and behind me, from my right and my left, and from above me.',
    translationBn:
      'হে আল্লাহ! আমাকে আমার সামনে থেকে, পেছন থেকে, ডান দিক থেকে, বাম দিক থেকে এবং ওপর থেকে রক্ষা করুন।',
    reference: 'Abu Dawud 5074',
    recommendedCount: 1,
  },
  // Distress & Forgiveness
  {
    id: 'df-1',
    category: 'Distress & Forgiveness',
    title: 'Sayyidul Istighfar (Master Forgiveness)',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.",
    transliterationBn:
      'আল্লাহুম্মা আনতা রাব্বী লা ইলাহা ইল্লা আনতা, খালাকতানী ওয়া আনা আবদুকা, ওয়া আনা আলা আহ্‌দিকা ওয়া ওয়া‘দিকা মাস্তাতা‘তু, আ‘উজু বিকা মিন শাররি মা সানা‘তু, আবূউ লাকা বিনি‘মাতিকা আলাইয়্যা, ওয়া আবূউ বিজাম্বী ফাগফিরলী ফা-ইন্নাহু লা ইয়াগফিরুজ জুনূবা ইল্লা আনতা।',
    translation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant... forgive me, for surely none forgives sins except You.',
    translationBn:
      'হে আল্লাহ! আপনি আমার রব, আপনি ব্যতীত কোনো সত্য উপাস্য নেই। আপনি আমাকে সৃষ্টি করেছেন এবং আমি আপনার বান্দা... অতএব আমাকে ক্ষমা করুন, কেননা আপনি ছাড়া গুনাহ ক্ষমাকারী আর কেউ নেই।',
    reference: 'Sahih al-Bukhari 6306',
    recommendedCount: 1,
  },
  {
    id: 'df-2',
    category: 'Distress & Forgiveness',
    title: 'Dua of Prophet Yunus (Relief)',
    arabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    transliteration: 'La ilaha illa Anta, subhanaka inni kuntu minaz-zalimin.',
    transliterationBn: 'লা ইলাহা ইল্লা আনতা সুবহানাকা ইন্নী কুন্তু মিনাজ জালিমীন।',
    translation:
      'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    translationBn:
      'আপনি ছাড়া কোনো উপাস্য নেই, আপনি পবিত্র। নিশ্চয়ই আমি জালিমদের অন্তর্ভুক্ত ছিলাম।',
    reference: 'Quran 21:87 (Al-Anbiya)',
    recommendedCount: 3,
  },
  {
    id: 'df-3',
    category: 'Distress & Forgiveness',
    title: 'Relief from Anxiety & Grief',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ',
    transliteration:
      "Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-bukhli wal-jubn.",
    transliterationBn:
      'আল্লাহুম্মা ইন্নী আ‘উজু বিকা মিনাল হাম্মি ওয়াল হাজান, ওয়াল আজ্‌যি ওয়াল কাসাল, ওয়াল বুখলি ওয়াল জুবন।',
    translation:
      'O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from cowardice and miserliness.',
    translationBn:
      'হে আল্লাহ! আমি আপনার কাছে দুশ্চিন্তা ও দুঃখ, অক্ষমতা ও অলসতা, কৃপণতা ও কাপুরুষতা থেকে আশ্রয় প্রার্থনা করছি।',
    reference: 'Sahih al-Bukhari 6369',
    recommendedCount: 1,
  },
  {
    id: 'df-4',
    category: 'Distress & Forgiveness',
    title: 'Seeking Forgiveness & Mercy',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    transliteration: "Allahumma innaka 'Afuwwun tuhibbul-'afwa fa'fu 'anni.",
    transliterationBn: 'আল্লাহুম্মা ইন্নাকা আফুউউন তুহিব্বুল আফওয়া ফা‘ফু আন্নী।',
    translation: 'O Allah, You are Pardoning and You love to pardon, so pardon me.',
    translationBn: 'হে আল্লাহ! আপনি ক্ষমাশীল, আপনি ক্ষমা করতে ভালোবাসেন; তাই আমাকে ক্ষমা করে দিন।',
    reference: 'Tirmidhi 3513 (Laylatul Qadr)',
    recommendedCount: 3,
  },
  // Family & Guidance
  {
    id: 'fg-1',
    category: 'Family & Guidance',
    title: 'Good in This World & Hereafter',
    arabic:
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    transliterationBn:
      'রাব্বানা আতিনা ফিদ্দুনইয়া হাসানাতাঁও ওয়া ফিল আখিরাতি হাসানাতাঁও ওয়াকিনা আজাবান নার।',
    translation:
      'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    translationBn:
      'হে আমাদের রব! আমাদের দুনিয়াতে কল্যাণ দান করুন এবং আখিরাতেও কল্যাণ দান করুন এবং আমাদের জাহান্নামের আজাব থেকে রক্ষা করুন।',
    reference: 'Quran 2:201 (Al-Baqarah)',
    recommendedCount: 1,
  },
  {
    id: 'fg-2',
    category: 'Family & Guidance',
    title: 'Mercy for Parents',
    arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbir-hamhuma kama rabbayani saghira.',
    transliterationBn: 'রাব্বির হামহুমা কামা রাব্বায়ানী সাগীরা।',
    translation:
      'My Lord, have mercy upon them (my parents) as they brought me up when I was small.',
    translationBn:
      'হে আমার রব! তাদের (আমার পিতা-মাতার) প্রতি দয়া করুন, যেমন তাঁরা আমাকে শৈশবে লালন-পালন করেছেন।',
    reference: 'Quran 17:24 (Al-Isra)',
    recommendedCount: 1,
  },
  {
    id: 'fg-3',
    category: 'Family & Guidance',
    title: 'Righteous Spouse & Children',
    arabic:
      'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    transliteration:
      "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama.",
    transliterationBn:
      'রাব্বানা হাব লানা মিন আজওয়াজিনা ওয়া জুররিয়্যাতিনা কুররাতা আ‘ইউন, ওয়াজ্‌‘আলনা লিল মুত্তাকীনা ইমামা।',
    translation:
      'Our Lord, grant us from among our spouses and offspring comfort to our eyes, and make us an example for the righteous.',
    translationBn:
      'হে আমাদের রব! আমাদের স্ত্রী ও সন্তান-সন্ততিদের আমাদের জন্য চক্ষুশীতলকারী বানিয়ে দিন এবং আমাদের মুত্তাকীদের জন্য অনুসরণযোগ্য করুন।',
    reference: 'Quran 25:74 (Al-Furqan)',
    recommendedCount: 1,
  },
  {
    id: 'fg-4',
    category: 'Family & Guidance',
    title: 'Steadfastness of the Heart',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَىٰ دِينِكَ',
    transliteration: "Ya muqallibal-qulub, thabbit qalbi 'ala dinik.",
    transliterationBn: 'ইয়া মুকাল্লিবাল কুলূব, ছাব্বিত কালবী আলা দীনিক।',
    translation: 'O Turner of hearts, keep my heart firm upon Your religion.',
    translationBn: 'হে অন্তরসমূহ পরিবর্তনকারী! আমার অন্তরকে আপনার দ্বীনের ওপর অবিচল রাখুন।',
    reference: 'Tirmidhi 2140',
    recommendedCount: 3,
  },
  {
    id: 'fg-5',
    category: 'Family & Guidance',
    title: 'Increase in Knowledge',
    arabic: 'رَّبِّ زِدْنِي عِلْمًا',
    transliteration: "Rabbi zidni 'ilma.",
    transliterationBn: 'রাব্বি জিদনী ইলমা।',
    translation: 'My Lord, increase me in knowledge.',
    translationBn: 'হে আমার রব! আমার জ্ঞান বৃদ্ধি করে দিন।',
    reference: 'Quran 20:114 (Ta-Ha)',
    recommendedCount: 3,
  },
];

export const DUAS: DuaItem[] = [...BASE_DUAS, ...EXTRA_DUAS, ...MORE_DUAS];

export const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'SubhanAllah',
    translation: 'Glory be to Allah',
    target: 33,
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Alhamdulillah',
    translation: 'All praise is due to Allah',
    target: 33,
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    translation: 'Allah is the Greatest',
    target: 34,
  },
  {
    id: 'tahlil',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    transliteration: 'La ilaha illallah',
    translation: 'There is no deity except Allah',
    target: 100,
  },
  {
    id: 'istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullah',
    translation: 'I seek forgiveness from Allah',
    target: 100,
  },
  {
    id: 'salawat',
    arabic: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ',
    transliteration: 'Allahumma salli ‘ala Muhammad',
    translation: 'O Allah, send blessings upon Muhammad',
    target: 100,
  },
];

export const DAILY_REFLECTIONS = [
  {
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translation: 'For indeed, with hardship comes ease.',
    translationBn: 'নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি।',
    reference: 'Surah Ash-Sharh 94:5',
  },
  {
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    translation: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    translationBn: 'জেনে রাখো, আল্লাহর স্মরণেই অন্তরসমূহ প্রশান্তি লাভ করে।',
    reference: 'Surah Ar-Ra‘d 13:28',
  },
  {
    arabic: 'وَاذْكُرُوا اللَّهَ كَثِيرًا لَّعَلَّكُمْ تُفْلِحُونَ',
    translation: 'And remember Allah often that you may succeed.',
    translationBn: 'এবং আল্লাহকে অধিক পরিমাণে স্মরণ করো, যাতে তোমরা সফল হতে পারো।',
    reference: 'Surah Al-Jumu‘ah 62:10',
  },
  {
    arabic: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
    translation: 'And say, "My Lord, increase me in knowledge."',
    translationBn: 'এবং বলো, "হে আমার রব, আমার জ্ঞান বৃদ্ধি করুন।"',
    reference: 'Surah Ta-Ha 20:114',
  },
  {
    arabic: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translation: 'Indeed, Allah is with the patient.',
    translationBn: 'নিশ্চয়ই আল্লাহ ধৈর্যশীলদের সাথে আছেন।',
    reference: 'Surah Al-Baqarah 2:153',
  },
  {
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    translation: 'And whoever relies upon Allah — then He is sufficient for him.',
    translationBn: 'যে আল্লাহর ওপর ভরসা করে, আল্লাহই তার জন্য যথেষ্ট।',
    reference: 'Surah At-Talaq 65:3',
  },
  {
    arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ',
    translation: 'So remember Me; I will remember you.',
    translationBn: 'অতএব তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করবো।',
    reference: 'Surah Al-Baqarah 2:152',
  },
];
