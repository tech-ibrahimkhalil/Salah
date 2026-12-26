export interface AdhkarItem {
  id: string;
  titleEn: string;
  titleBn: string;
  arabic: string;
  transliterationEn: string;
  transliterationBn: string;
  translationEn: string;
  translationBn: string;
  virtueEn: string;
  virtueBn: string;
  reference: string;
  targetCount: number;
}

const AYAT_AL_KURSI: AdhkarItem = {
  id: 'ayat-kursi',
  titleEn: 'Ayat al-Kursi',
  titleBn: 'আয়াতুল কুরসী',
  arabic:
    'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  transliterationEn:
    'Allahu la ilaha illa Huwal-Hayyul-Qayyum. La ta’khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa‘u ‘indahu illa bi-idhnih. Ya‘lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bi-shay’in min ‘ilmihi illa bima sha’. Wasi‘a kursiyyuhus-samawati wal-ard, wa la ya’uduhu hifzhuhuma, wa Huwal-‘Aliyyul-‘Azim.',
  transliterationBn:
    'আল্লাহু লা ইলাহা ইল্লা হুওয়াল-হাইয়্যুল কাইয়্যূম। লা তা’খুযুহু সিনাতুন ওয়া লা নাওম। লাহু মা ফিস-সামাওয়াতি ওয়া মা ফিল-আরদ। মান যাল্লাযী ইয়াশফা‘উ ‘ইনদাহু ইল্লা বি-ইযনিহ। ইয়া‘লামু মা বাইনা আইদীহিম ওয়া মা খালফাহুম, ওয়া লা ইউহীতূনা বিশাইয়িম মিন ‘ইলমিহী ইল্লা বিমা শাআ। ওয়াসি‘আ কুরসিয়্যুহুস-সামাওয়াতি ওয়াল-আরদ, ওয়া লা ইয়াঊদুহু হিফযুহুমা, ওয়া হুওয়াল ‘আলিয়্যুল ‘আযীম।',
  translationEn:
    'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and on the earth. His Throne extends over the heavens and the earth, and their preservation tires Him not.',
  translationBn:
    'আল্লাহ, তিনি ছাড়া কোনো উপাস্য নেই। তিনি চিরঞ্জীব, সবকিছুর ধারক। তাঁকে তন্দ্রা বা নিদ্রা স্পর্শ করে না। আসমান ও জমিনে যা কিছু আছে সব তাঁরই। তাঁর কুরসী আসমান ও জমিন পরিব্যপ্ত করে আছে; আর এ দুটির সংরক্ষণ তাঁকে ক্লান্ত করে না। তিনিই সর্বোচ্চ, মহান।',
  virtueEn: 'Protected from all evil until the next morning/evening.',
  virtueBn: 'পরবর্তী সকাল বা সন্ধ্যা পর্যন্ত সকল অনিষ্ট থেকে সুরক্ষা মেলে।',
  reference: 'Al-Baqarah 2:255 • Al-Hakim',
  targetCount: 1,
};

const THREE_QULS_IKHLAS: AdhkarItem = {
  id: 'ikhlas',
  titleEn: 'Surah Al-Ikhlas',
  titleBn: 'সূরা আল-ইখলাস',
  arabic:
    'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
  transliterationEn:
    'Qul Huwallahu Ahad. Allahus-Samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
  transliterationBn:
    'কুল হুওয়াল্লাহু আহাদ। আল্লাহুস-সামাদ। লাম ইয়ালিদ ওয়া লাম ইউলাদ। ওয়া লাম ইয়াকুল-লাহু কুফুওয়ান আহাদ।',
  translationEn:
    'Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent.',
  translationBn:
    'বলুন, তিনি আল্লাহ, এক ও অদ্বিতীয়। আল্লাহ অমুখাপেক্ষী। তিনি কাউকে জন্ম দেননি এবং তাঁকেও জন্ম দেওয়া হয়নি। আর তাঁর সমতুল্য কেউ নেই।',
  virtueEn: 'Recite 3× morning and evening for complete sufficiency.',
  virtueBn: 'সকাল-সন্ধ্যায় ৩ বার পাঠ করলে সবকিছুর জন্য যথেষ্ট হয়।',
  reference: 'Surah 112 • Abu Dawud 5082',
  targetCount: 3,
};

const THREE_QULS_FALAQ: AdhkarItem = {
  id: 'falaq',
  titleEn: 'Surah Al-Falaq',
  titleBn: 'সূরা আল-ফালাক',
  arabic:
    'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
  transliterationEn:
    'Qul a‘udhu bi-rabbil-falaq. Min sharri ma khalaq. Wa min sharri ghasiqin idha waqab. Wa min sharrin-naffathati fil-‘uqad. Wa min sharri hasidin idha hasad.',
  transliterationBn:
    'কুল আ‘ঊযু বিরাব্বিল ফালাক। মিন শাররি মা খালাক। ওয়া মিন শাররি গাসিকিন ইযা ওয়াকাব। ওয়া মিন শাররিন নাফফাছাতি ফিল ‘উকাদ। ওয়া মিন শাররি হাসিদিন ইযা হাসাদ।',
  translationEn:
    'Say: I seek refuge in the Lord of daybreak, from the evil of what He created, from the evil of darkness when it settles, from the evil of blowers in knots, and from the evil of an envier when he envies.',
  translationBn:
    'বলুন, আমি আশ্রয় চাই ভোরের রবের, তাঁর সৃষ্টির অনিষ্ট হতে, রাতের অন্ধকারের অনিষ্ট হতে, গিরায় ফুঁকদানকারীদের অনিষ্ট হতে এবং হিংসুকের হিংসার অনিষ্ট হতে।',
  virtueEn: 'Shield against envy, harm, and unseen evil.',
  virtueBn: 'হিংসা ও অদৃশ্য অনিষ্ট থেকে সুরক্ষার ঢাল।',
  reference: 'Surah 113 • Abu Dawud 5082',
  targetCount: 3,
};

const THREE_QULS_NAS: AdhkarItem = {
  id: 'nas',
  titleEn: 'Surah An-Nas',
  titleBn: 'সূরা আন-নাস',
  arabic:
    'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
  transliterationEn:
    'Qul a‘udhu bi-rabbin-nas. Malikin-nas. Ilahin-nas. Min sharril-waswasil-khannas. Alladhi yuwaswisu fi sudurin-nas. Minal-jinnati wan-nas.',
  transliterationBn:
    'কুল আ‘ঊযু বিরাব্বিন-নাস। মালিকিন-নাস। ইলাহিন-নাস। মিন শাররিল ওয়াসওয়াসিল খান্নাস। আল্লাযী ইউওয়াসউইসু ফী সুদূরিন-নাস। মিনাল জিন্নাতি ওয়ান-নাস।',
  translationEn:
    'Say: I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind, from the evil of the retreating whisperer who whispers in the hearts of mankind — from among jinn and mankind.',
  translationBn:
    'বলুন, আমি মানুষের রব, মানুষের অধিপতি ও মানুষের উপাস্যের আশ্রয় চাই—কুমন্ত্রণাদাতার অনিষ্ট হতে, যে মানুষের অন্তরে কুমন্ত্রণা দেয় জিন ও মানুষের মধ্য থেকে।',
  virtueEn: 'Protection against whispers and spiritual harm.',
  virtueBn: 'কুমন্ত্রণা ও মানসিক অস্থিরতা থেকে সুরক্ষা।',
  reference: 'Surah 114 • Abu Dawud 5082',
  targetCount: 3,
};

const SAYYIDUL_ISTIGHFAR: AdhkarItem = {
  id: 'sayyid-istighfar',
  titleEn: 'Sayyidul Istighfar',
  titleBn: 'সাইয়্যিদুল ইস্তিগফার',
  arabic:
    'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
  transliterationEn:
    'Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana ‘abduka, wa ana ‘ala ‘ahdika wa wa‘dika mastata‘tu. A‘udhu bika min sharri ma sana‘tu, abu’u laka bi-ni‘matika ‘alayya, wa abu’u bi-dhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.',
  transliterationBn:
    'আল্লাহুম্মা আনতা রাব্বী লা ইলাহা ইল্লা আনতা, খালাকতানী ওয়া আনা ‘আবদুকা, ওয়া আনা ‘আলা ‘আহদিকা ওয়া ওয়া‘দিকা মাসতাতা‘তু। আ‘ঊযু বিকা মিন শাররি মা সানা‘তু, আবূউ লাকা বিনি‘মাতিকা ‘আলাইয়্যা, ওয়া আবূউ বিযাম্বী ফাগফিরলী, ফা-ইন্নাহু লা ইয়াগফিরুয যুনূবা ইল্লা আনতা।',
  translationEn:
    'O Allah, You are my Lord; none has the right to be worshipped except You. You created me and I am Your servant, faithful to Your covenant as much as I can. I seek refuge from the evil I have done, acknowledge Your blessings and my sins — so forgive me, for none forgives sins except You.',
  translationBn:
    'হে আল্লাহ! আপনি আমার রব, আপনি ছাড়া কোনো উপাস্য নেই। আপনি আমাকে সৃষ্টি করেছেন এবং আমি আপনার বান্দা। আমি সাধ্যমতো আপনার প্রতিশ্রুতিতে অটল আছি। আমার কৃতকর্মের অনিষ্ট থেকে আশ্রয় চাই, আপনার নিয়ামত ও আমার গুনাহ স্বীকার করছি; অতএব আমাকে ক্ষমা করুন, আপনি ছাড়া কেউ গুনাহ ক্ষমা করে না।',
  virtueEn: 'Master of forgiveness — Jannah promised if passed away with firm faith.',
  virtueBn: 'ক্ষমা প্রার্থনার শ্রেষ্ঠ দোয়া; দৃঢ় বিশ্বাসে পড়লে জান্নাতের সুসংবাদ।',
  reference: 'Sahih al-Bukhari 6306',
  targetCount: 1,
};

const BISMILLAH_PROTECTION: AdhkarItem = {
  id: 'bismillah-protect',
  titleEn: 'Complete Protection',
  titleBn: 'সকল অনিষ্ট থেকে সুরক্ষা',
  arabic:
    'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
  transliterationEn:
    'Bismillahil-ladhi la yadurru ma‘as-mihi shay’un fil-ardi wa la fis-sama’i, wa Huwas-Sami‘ul-‘Alim.',
  transliterationBn:
    'বিসমিল্লাহিল্লাযী লা ইয়াদুররু মা‘আসমিহী শাইউন ফিল-আরদি ওয়া লা ফিস-সামাঈ ওয়া হুওয়াস-সামী‘উল ‘আলীম।',
  translationEn:
    'In the name of Allah, with whose Name nothing on earth or in the heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
  translationBn:
    'আল্লাহর নামে, যাঁর নামের সাথে আসমান ও জমিনের কোনো কিছুই ক্ষতি করতে পারে না; তিনি সর্বশ্রোতা, সর্বজ্ঞ।',
  virtueEn: 'Nothing sudden will harm the one who recites it 3×.',
  virtueBn: '৩ বার পাঠ করলে কোনো হঠাৎ বিপদ ক্ষতি করতে পারবে না।',
  reference: 'Abu Dawud 5088 • Tirmidhi 3388',
  targetCount: 3,
};

const RADITU_BILLAHI: AdhkarItem = {
  id: 'raditu',
  titleEn: 'Contentment in Faith',
  titleBn: 'আল্লাহ, ইসলাম ও রাসূলের ﷺ প্রতি সন্তুষ্টি',
  arabic:
    'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
  transliterationEn:
    'Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin (sallallahu ‘alayhi wa sallam) nabiyyan.',
  transliterationBn:
    'রাদীতু বিল্লাহি রাব্বান, ওয়া বিল-ইসলামি দীনান, ওয়া বি-মুহাম্মাদিন সাল্লাল্লাহু ‘আলাইহি ওয়া সাল্লামা নাবিয়্যান।',
  translationEn:
    'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
  translationBn:
    'আমি আল্লাহকে রব হিসেবে, ইসলামকে দ্বীন হিসেবে এবং মুহাম্মাদ ﷺ-কে নবী হিসেবে পেয়ে সন্তুষ্ট।',
  virtueEn: 'Allah promises to please the reciter on the Day of Judgment.',
  virtueBn: 'ক্বিয়ামতের দিন আল্লাহ তাকে সন্তুষ্ট করার দায়িত্ব নিয়েছেন।',
  reference: 'Abu Dawud 5072 • Ahmad',
  targetCount: 3,
};

const HASBIYALLAH: AdhkarItem = {
  id: 'hasbiyallah',
  titleEn: 'Sufficient is Allah',
  titleBn: 'আল্লাহই আমার জন্য যথেষ্ট',
  arabic:
    'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
  transliterationEn:
    'Hasbiyallahu la ilaha illa Huwa, ‘alayhi tawakkaltu, wa Huwa Rabbul-‘Arshil-‘Azim.',
  transliterationBn:
    'হাসবিয়াল্লাহু লা ইলাহা ইল্লা হুওয়া, ‘আলাইহি তাওয়াক্কালতু, ওয়া হুওয়া রাব্বুল ‘আরশিল ‘আযীম।',
  translationEn:
    'Allah is sufficient for me; there is no deity except Him. On Him I rely, and He is the Lord of the Mighty Throne.',
  translationBn:
    'আমার জন্য আল্লাহই যথেষ্ট; তিনি ছাড়া কোনো উপাস্য নেই। তাঁরই ওপর আমি ভরসা করি, এবং তিনি মহান আরশের অধিপতি।',
  virtueEn: 'Allah suffices him against every worry of this world and the next.',
  virtueBn: 'দুনিয়া ও আখিরাতের সকল দুশ্চিন্তার জন্য আল্লাহ যথেষ্ট হন।',
  reference: 'At-Tawbah 9:129 • Abu Dawud 5081',
  targetCount: 7,
};

const SALAWAT_10: AdhkarItem = {
  id: 'salawat-10',
  titleEn: 'Salawat upon Prophet ﷺ',
  titleBn: 'নবীজীর ﷺ ওপর দরূদ',
  arabic: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ',
  transliterationEn: 'Allahumma salli wa sallim ‘ala Nabiyyina Muhammad.',
  transliterationBn: 'আল্লাহুম্মা সাল্লি ওয়া সাল্লিম ‘আলা নাবিয়্যিনা মুহাম্মাদ।',
  translationEn: 'O Allah, send peace and blessings upon our Prophet Muhammad.',
  translationBn: 'হে আল্লাহ, আমাদের নবী মুহাম্মাদ ﷺ-এর ওপর দরূদ ও সালাম বর্ষিত করুন।',
  virtueEn: 'Attains the Prophet’s ﷺ intercession on the Day of Judgment.',
  virtueBn: 'সকাল-সন্ধ্যায় ১০ বার পাঠে ক্বিয়ামতে নবীজীর ﷺ শাফায়াত মিলবে।',
  reference: 'At-Tabarani',
  targetCount: 10,
};

const SUBHANALLAH_100: AdhkarItem = {
  id: 'subhanallah-bihamdihi',
  titleEn: 'Glorification (100×)',
  titleBn: 'তাসবীহ ও প্রশংসা (১০০ বার)',
  arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
  transliterationEn: 'Subhanallahi wa bihamdihi.',
  transliterationBn: 'সুবহানাল্লাহি ওয়া বিহামদিহী।',
  translationEn: 'Glory be to Allah and all praise is due to Him.',
  translationBn: 'আল্লাহ পবিত্র-মহান এবং সকল প্রশংসা তাঁরই জন্য।',
  virtueEn: 'Minor sins are forgiven even if like the foam of the sea.',
  virtueBn: 'সমুদ্রের ফেনার সমান গুনাহও ক্ষমা করে দেওয়া হয়।',
  reference: 'Sahih al-Bukhari 6405 • Muslim 2692',
  targetCount: 100,
};

export const MORNING_ADHKAR: AdhkarItem[] = [
  {
    id: 'morning-sovereignty',
    titleEn: 'Morning Sovereignty',
    titleBn: 'সকালের সার্বভৌমত্বের দোয়া',
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliterationEn:
      'Asbahna wa asbahal-mulku lillah, wal-hamdu lillah. La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa ‘ala kulli shay’in qadir.',
    transliterationBn:
      'আসবাহনা ওয়া আসবাহাল মুলকু লিল্লাহ, ওয়াল হামদু লিল্লাহ। লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহ, লাহুল মুলকু ওয়া লাহুল হামদু ওয়া হুওয়া ‘আলা কুল্লি শাইয়িন ক্বাদীর।',
    translationEn:
      'We have entered the morning and the entire dominion belongs to Allah. All praise is for Allah. None has the right to be worshipped but Allah alone; to Him belong sovereignty and praise, and He is over all things capable.',
    translationBn:
      'আমরা ও সমস্ত রাজত্ব আল্লাহর জন্যই সকালে উপনীত হয়েছি। সকল প্রশংসা আল্লাহর। আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি একক, তাঁর কোনো শরীক নেই। রাজত্ব ও প্রশংসা তাঁরই এবং তিনি সর্ববিষয়ে ক্ষমতাবান।',
    virtueEn: 'Begins the day with tawheed, gratitude, and surrender.',
    virtueBn: 'তাওহীদ ও কৃতজ্ঞতার সাথে দিনের শুরু।',
    reference: 'Sahih Muslim 2723',
    targetCount: 1,
  },
  AYAT_AL_KURSI,
  THREE_QULS_IKHLAS,
  THREE_QULS_FALAQ,
  THREE_QULS_NAS,
  SAYYIDUL_ISTIGHFAR,
  {
    id: 'morning-ilman',
    titleEn: 'Beneficial Knowledge & Provision',
    titleBn: 'উপকারী জ্ঞান ও হালাল রিজিক',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    transliterationEn:
      'Allahumma inni as’aluka ‘ilman nafi‘an, wa rizqan tayyiban, wa ‘amalan mutaqabbalan.',
    transliterationBn:
      'আল্লাহুম্মা ইন্নী আসআলুকা ‘ইলমান নাফি‘আন, ওয়া রিযকান তাইয়্যিবান, ওয়া ‘আমালান মুতাকাব্বালান।',
    translationEn:
      'O Allah, I ask You for beneficial knowledge, pure and lawful provision, and deeds that are accepted.',
    translationBn:
      'হে আল্লাহ, আমি আপনার কাছে উপকারী জ্ঞান, পবিত্র রিজিক এবং কবুল হওয়ার মতো আমল প্রার্থনা করছি।',
    virtueEn: 'Prophet ﷺ recited this every morning after Fajr.',
    virtueBn: 'নবীজী ﷺ প্রতিদিন ফজরের পর এই দোয়া পড়তেন।',
    reference: 'Ibn Majah 925',
    targetCount: 1,
  },
  BISMILLAH_PROTECTION,
  RADITU_BILLAHI,
  HASBIYALLAH,
  SALAWAT_10,
  SUBHANALLAH_100,
];

export const EVENING_ADHKAR: AdhkarItem[] = [
  {
    id: 'evening-sovereignty',
    titleEn: 'Evening Sovereignty',
    titleBn: 'সন্ধ্যার সার্বভৌমত্বের দোয়া',
    arabic:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliterationEn:
      'Amsayna wa amsal-mulku lillah, wal-hamdu lillah. La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa ‘ala kulli shay’in qadir.',
    transliterationBn:
      'আমসাইনা ওয়া আমসাল মুলকু লিল্লাহ, ওয়াল হামদু লিল্লাহ। লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহ, লাহুল মুলকু ওয়া লাহুল হামদু ওয়া হুওয়া ‘আলা কুল্লি শাইয়িন ক্বাদীর।',
    translationEn:
      'We have entered the evening and the entire dominion belongs to Allah. All praise is for Allah. None has the right to be worshipped but Allah alone; to Him belong sovereignty and praise, and He is over all things capable.',
    translationBn:
      'আমরা ও সমস্ত রাজত্ব আল্লাহর জন্যই সন্ধ্যায় উপনীত হয়েছি। সকল প্রশংসা আল্লাহর। আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি একক; রাজত্ব ও প্রশংসা তাঁরই এবং তিনি সর্ববিষয়ে ক্ষমতাবান।',
    virtueEn: 'Begins the night in peace and reliance on Allah.',
    virtueBn: 'শান্তি ও আল্লাহর ওপর ভরসায় রাতের শুরু।',
    reference: 'Sahih Muslim 2723',
    targetCount: 1,
  },
  AYAT_AL_KURSI,
  THREE_QULS_IKHLAS,
  THREE_QULS_FALAQ,
  THREE_QULS_NAS,
  SAYYIDUL_ISTIGHFAR,
  {
    id: 'evening-kalimatillah',
    titleEn: 'Evening Refuge from Harm',
    titleBn: 'সন্ধ্যার অনিষ্ট থেকে আশ্রয়',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliterationEn: 'A‘udhu bi-kalimatillahit-tammati min sharri ma khalaq.',
    transliterationBn: 'আ‘ঊযু বিকালিমাতিল্লাহিত তাম্মাতি মিন শাররি মা খালাক।',
    translationEn:
      'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    translationBn:
      'আল্লাহর পরিপূর্ণ বাণীসমূহের মাধ্যমে তাঁর সৃষ্টির সকল অনিষ্ট থেকে আশ্রয় চাইছি।',
    virtueEn: 'Protection throughout the night from venomous harm & evil.',
    virtueBn: '৩ বার পাঠ করলে সারারাত সকল ক্ষতিকর প্রাণী ও অনিষ্ট থেকে রক্ষা মেলে।',
    reference: 'Sahih Muslim 2709',
    targetCount: 3,
  },
  BISMILLAH_PROTECTION,
  RADITU_BILLAHI,
  HASBIYALLAH,
  SALAWAT_10,
  SUBHANALLAH_100,
];
