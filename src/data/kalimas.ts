export interface KalimaItem {
  number: number;
  titleEn: string;
  titleBn: string;
  meaningLabelEn: string;
  meaningLabelBn: string;
  arabic: string;
  transliterationEn: string;
  transliterationBn: string;
  translationEn: string;
  translationBn: string;
  significanceEn: string;
  significanceBn: string;
}

export const SIX_KALIMAS: KalimaItem[] = [
  {
    number: 1,
    titleEn: 'Kalima Tayyibah',
    titleBn: 'কালিমা তাইয়্যেবা',
    meaningLabelEn: 'Word of Purity',
    meaningLabelBn: 'পবিত্র বাক্য',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ',
    transliterationEn: 'La ilaha illallahu Muhammadur Rasulullah.',
    transliterationBn: 'লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসূলুল্লাহ।',
    translationEn: 'There is no deity worthy of worship except Allah; Muhammad is the Messenger of Allah.',
    translationBn: 'আল্লাহ ছাড়া কোনো উপাস্য নেই; হযরত মুহাম্মাদ ﷺ আল্লাহর রাসূল।',
    significanceEn: 'The core declaration of faith and foundation of Islam.',
    significanceBn: 'ইসলামের মূল ভিত্তি ও ঈমানের প্রথম ঘোষণা।',
  },
  {
    number: 2,
    titleEn: 'Kalima Shahadat',
    titleBn: 'কালিমা শাহাদাত',
    meaningLabelEn: 'Word of Testimony',
    meaningLabelBn: 'সাক্ষ্যের বাক্য',
    arabic:
      'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    transliterationEn:
      'Ashhadu an la ilaha illallahu wahdahu la sharika lahu, wa ashhadu anna Muhammadan ‘abduhu wa rasuluh.',
    transliterationBn:
      'আশহাদু আল-লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান ‘আবদুহু ওয়া রাসূলুহু।',
    translationEn:
      'I bear witness that there is no deity except Allah alone, without any partner; and I bear witness that Muhammad is His servant and Messenger.',
    translationBn:
      'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি একক ও অদ্বিতীয়, তাঁর কোনো শরীক নেই। আমি আরও সাক্ষ্য দিচ্ছি যে মুহাম্মাদ ﷺ তাঁর বান্দা ও রাসূল।',
    significanceEn: 'Recited upon accepting Islam, after Wudu, and in Tashahhud.',
    significanceBn: 'ইসলাম গ্রহণ, অযুর পর এবং নামাজের তাশাহহুদে পাঠ করা হয়।',
  },
  {
    number: 3,
    titleEn: 'Kalima Tamjeed',
    titleBn: 'কালিমা তামজীদ',
    meaningLabelEn: 'Word of Glorification',
    meaningLabelBn: 'মহিমার বাক্য',
    arabic:
      'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    transliterationEn:
      'Subhanallahi wal-hamdu lillahi wa la ilaha illallahu wallahu Akbar. Wa la hawla wa la quwwata illa billahil-‘Aliyyil-‘Azim.',
    transliterationBn:
      'সুবহানাল্লাহি ওয়াল হামদুলিল্লাহি ওয়া লা ইলাহা ইল্লাল্লাহু ওয়াল্লাহু আকবার। ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহিল ‘আলিয়্যিল ‘আযীম।',
    translationEn:
      'Glory be to Allah, all praise is due to Allah, there is no deity except Allah, and Allah is the Greatest. There is no power nor strength except through Allah, the Most High, the Most Great.',
    translationBn:
      'আল্লাহ পবিত্র, সকল প্রশংসা আল্লাহর, আল্লাহ ছাড়া কোনো উপাস্য নেই, আল্লাহ সর্বশ্রেষ্ঠ। সুউচ্চ ও মহান আল্লাহর সাহায্য ছাড়া কোনো শক্তি বা ক্ষমতা নেই।',
    significanceEn: 'One of the most beloved remembrances in Islam.',
    significanceBn: 'আল্লাহর নিকট অত্যন্ত প্রিয় তাসবীহ ও জিকির।',
  },
  {
    number: 4,
    titleEn: 'Kalima Tawheed',
    titleBn: 'কালিমা তাওহীদ',
    meaningLabelEn: 'Word of Oneness',
    meaningLabelBn: 'একত্ববাদের বাক্য',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ يُحْيِي وَيُمِيتُ وَهُوَ حَيٌّ لَا يَمُوتُ أَبَدًا أَبَدًا، ذُو الْجَلَالِ وَالْإِكْرَامِ، بِيَدِهِ الْخَيْرُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliterationEn:
      'La ilaha illallahu wahdahu la sharika lahu, lahul-mulku wa lahul-hamdu, yuhyi wa yumitu, wa Huwa Hayyun la yamutu abadan abada. Dhul-Jalali wal-Ikram, bi-yadihil-khayru, wa Huwa ‘ala kulli shay’in qadir.',
    transliterationBn:
      'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, লাহুল মুলকু ওয়া লাহুল হামদু, ইউহয়ী ওয়া ইউমীতু, ওয়া হুওয়া হাইয়্যুন লা ইয়ামূতু আবাদান আবাদা। যুল জালালি ওয়াল ইকরাম, বিইয়াদিহিল খাইরু, ওয়া হুওয়া ‘আলা কুল্লি শাইয়িন ক্বাদীর।',
    translationEn:
      'None has the right to be worshipped but Allah alone with no partner. To Him belong all sovereignty and praise. He gives life and causes death, and He is Ever-Living and never dies. Owner of Majesty and Honor; in His Hand is all good, and He is capable of all things.',
    translationBn:
      'আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি একক ও শরীকবিহীন। সকল রাজত্ব ও প্রশংসা তাঁরই। তিনি জীবন দান করেন ও মৃত্যু ঘটান; তিনি চিরঞ্জীব, কখনো মৃত্যুবরণ করবেন না। তিনি মহিমাময় ও সম্মানিত; সকল কল্যাণ তাঁরই হাতে এবং তিনি সর্ববিষয়ে ক্ষমতাবান।',
    significanceEn: 'Affirms the absolute sovereignty and eternal life of Allah.',
    significanceBn: 'আল্লাহর একত্ব, সার্বভৌমত্ব ও চিরন্তন ক্ষমতার ঘোষণা।',
  },
  {
    number: 5,
    titleEn: 'Kalima Istighfar',
    titleBn: 'কালিমা ইস্তিগফার',
    meaningLabelEn: 'Word of Seeking Forgiveness',
    meaningLabelBn: 'ক্ষমা প্রার্থনার বাক্য',
    arabic:
      'أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ أَذْنَبْتُهُ عَمْدًا أَوْ خَطَأً سِرًّا أَوْ عَلَانِيَةً وَأَتُوبُ إِلَيْهِ مِنَ الذَّنْبِ الَّذِي أَعْلَمُ وَمِنَ الذَّنْبِ الَّذِي لَا أَعْلَمُ، إِنَّكَ أَنْتَ عَلَّامُ الْغُيُوبِ وَسَتَّارُ الْعُيُوبِ وَغَفَّارُ الذُّنُوبِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    transliterationEn:
      'Astaghfirullaha Rabbi min kulli dhanbin adhnabtuhu ‘amdan aw khata’an, sirran aw ‘alaniyatan, wa atubu ilayhi minadh-dhanbilladhi a‘lamu wa minadh-dhanbilladhi la a‘lamu. Innaka Anta ‘Allamul-Ghuyubi wa Sattarul-‘Uyubi wa Ghaffarudh-Dhunub. Wa la hawla wa la quwwata illa billahil-‘Aliyyil-‘Azim.',
    transliterationBn:
      'আস্তাগফিরুল্লাহা রাব্বী মিন কুল্লি যাম্বিন আযনাবতুহু ‘আমদান আও খাতাআন, সিররান আও ‘আলানিয়াতান, ওয়া আতূবু ইলাইহি মিনায-যাম্বিল্লাযী আ‘লামু ওয়া মিনায-যাম্বিল্লাযী লা আ‘লামু। ইন্নাকা আনতা ‘আল্লামুল গুয়ূবি ওয়া সাত্তারুল ‘উয়ূবি ওয়া গাফফারুয যুনূব। ওয়া লা হাওলা ওয়া লা কুওয়াতা ইল্লা বিল্লাহিল ‘আলিয়্যিল ‘আযীম।',
    translationEn:
      'I seek forgiveness from Allah, my Lord, from every sin I have committed knowingly or unknowingly, secretly or openly. I turn in repentance to Him for sins I know and those I do not know. Surely You are the Knower of the unseen, Concealer of faults, and Forgiver of sins. There is no power or strength except through Allah.',
    translationBn:
      'আমি আমার রব আল্লাহর কাছে ক্ষমা প্রার্থনা করছি প্রতিটি গুনাহ থেকে—যা জেনে বা না জেনে, গোপনে বা প্রকাশ্যে করেছি। আমি জানা ও অজানা সকল গুনাহ থেকে তাঁর কাছে তাওবা করছি। নিশ্চয়ই আপনি অদৃশ্যের জ্ঞাতা, দোষত্রুটি গোপনকারী ও গুনাহ ক্ষমাকারী।',
    significanceEn: 'Comprehensive prayer of repentance and humility.',
    significanceBn: 'জানা-অজানা সকল গুনাহ থেকে তাওবা ও ক্ষমা চাওয়ার পূর্ণাঙ্গ দোয়া।',
  },
  {
    number: 6,
    titleEn: 'Kalima Radde Kufr',
    titleBn: 'কালিমা রদ্দে কুফর',
    meaningLabelEn: 'Rejection of Disbelief',
    meaningLabelBn: 'কুফর প্রত্যাখ্যানের বাক্য',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ أَنْ أُشْرِكَ بِكَ شَيْئًا وَأَنَا أَعْلَمُ بِهِ، وَأَسْتَغْفِرُكَ لِمَا لَا أَعْلَمُ بِهِ، تُبْتُ عَنْهُ وَتَبَرَّأْتُ مِنَ الْكُفْرِ وَالشِّرْكِ وَالْكِذْبِ وَالْغِيبَةِ وَالْبِدْعَةِ وَالنَّمِيمَةِ وَالْفَوَاحِشِ وَالْبُهْتَانِ وَالْمَعَاصِي كُلِّهَا، وَأَسْلَمْتُ وَأَقُولُ لَا إِلَٰهَ إِلَّا اللَّهُ مُحَمَّدٌ رَسُولُ اللَّهِ',
    transliterationEn:
      'Allahumma inni a‘udhu bika min an ushrika bika shay’an wa ana a‘lamu bihi, wa astaghfiruka lima la a‘lamu bihi. Tubtu ‘anhu wa tabarra’tu minal-kufri wash-shirki wal-kidhbi wal-ghibati wal-bid‘ati wan-namimati wal-fawahishi wal-buhtani wal-ma‘asi kulliha. Wa aslamtu wa aqulu la ilaha illallahu Muhammadur Rasulullah.',
    transliterationBn:
      'আল্লাহুম্মা ইন্নী আ‘ঊযু বিকা মিন আন উশরিকা বিকা শাইআওঁ ওয়া আনা আ‘লামু বিহী, ওয়া আস্তাগফিরুকা লিমা লা আ‘লামু বিহী। তুবতু ‘আনহু ওয়া তাবাররা’তু মিনাল কুফরি ওয়াশ-শিরকি ওয়াল কিযবি ওয়াল গীবাতি ওয়াল বিদ‘আতি ওয়ান-নামীমাতি ওয়াল ফাওয়াহিশি ওয়াল বুহতানি ওয়াল মা‘আসী কুল্লিহা। ওয়া আসলামতু ওয়া আকূলু লা ইলাহা ইল্লাল্লাহু মুহাম্মাদুর রাসূলুল্লাহ।',
    translationEn:
      'O Allah, I seek refuge in You from knowingly associating anything with You, and I seek Your forgiveness for what I do not know. I repent and free myself from disbelief, shirk, falsehood, backbiting, innovation, slander, indecency, false accusation, and all sins. I submit and proclaim: there is no deity except Allah, Muhammad is the Messenger of Allah.',
    translationBn:
      'হে আল্লাহ, আমি জেনে-শুনে আপনার সাথে কোনো কিছু শরীক করা থেকে আপনার আশ্রয় চাই এবং না জেনে যা করেছি তার জন্য ক্ষমা চাই। আমি কুফর, শিরক, মিথ্যা, গীবত, বিদআত, চোগলখুরি, অশ্লীলতা, অপবাদ ও সকল পাপ থেকে তাওবা করছি এবং ঘোষণা করছি—আল্লাহ ছাড়া কোনো উপাস্য নেই, মুহাম্মাদ ﷺ তাঁর রাসূল।',
    significanceEn: 'Safeguards faith against shirk, disbelief, and major sins.',
    significanceBn: 'শিরক, কুফর ও সকল গুনাহ থেকে ঈমানকে হেফাজত করার দোয়া।',
  },
];
