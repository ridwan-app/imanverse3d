import {
  EmoteId,
  KavlingItemId,
  MoodPresetId,
  PetId,
  PlayerProgress,
  WorldId,
  ZoneId,
} from '../types/pai';

export interface PetCatalogItem {
  id: PetId;
  name: string;
  icon: string;
  price: number;
  worldHint: string;
  color: string;
  description: string;
}

export const PETS_CATALOG: PetCatalogItem[] = [
  {
    id: 'none',
    name: 'Tanpa Sahabat',
    icon: '➖',
    price: 0,
    worldHint: 'Semua Dunia',
    color: '#64748b',
    description: 'Menjelajah sendiri tanpa pendamping 3D.',
  },
  {
    id: 'merpati',
    name: 'Merpati Damai',
    icon: '🕊️',
    price: 0,
    worldHint: 'Kota Madinah Ilmu',
    color: '#f8fafc',
    description: 'Burung merpati putih yang setia terbang lembut di sampingmu.',
  },
  {
    id: 'unta',
    name: 'Anak Unta Quba',
    icon: '🐪',
    price: 75,
    worldHint: 'Lembah Hijrah',
    color: '#eab308',
    description: 'Unta kecil tangguh sahabat perjalanan kafilah gurun.',
  },
  {
    id: 'penyu',
    name: 'Penyu Samudra',
    icon: '🐢',
    price: 85,
    worldHint: 'Samudra Hikmah',
    color: '#22c55e',
    description: 'Penyu hijau lincah yang mendayung halus di darat maupun laut.',
  },
  {
    id: 'badut',
    name: 'Ikan Hikmah',
    icon: '🐠',
    price: 65,
    worldHint: 'Taman Karang',
    color: '#f97316',
    description: 'Ikan badut cerah yang mengibas sirip penuh semangat.',
  },
  {
    id: 'roket',
    name: 'Drone Falak',
    icon: '🛸',
    price: 110,
    worldHint: 'Angkasa & Falak',
    color: '#38bdf8',
    description: 'Robot pengamat bintang dengan cincin orbit bercahaya.',
  },
];

export interface KavlingCatalogItem {
  id: KavlingItemId;
  name: string;
  icon: string;
  price: number;
  category: 'taman' | 'ibadah' | 'ilmu';
  color: string;
  description: string;
}

export const KAVLING_CATALOG: KavlingCatalogItem[] = [
  {
    id: 'lantai_marmer',
    name: 'Pelataran Marmer',
    icon: '🟩',
    price: 15,
    category: 'taman',
    color: '#22c55e',
    description: 'Ubin halaman masjid bermotif bintang hijau-emas.',
  },
  {
    id: 'pohon_kurma',
    name: 'Pohon Kurma',
    icon: '🌴',
    price: 25,
    category: 'taman',
    color: '#84cc16',
    description: 'Pohon kurma rindang berbuah manis.',
  },
  {
    id: 'lampion_ramadhan',
    name: 'Tiang Lampion',
    icon: '🏮',
    price: 30,
    category: 'taman',
    color: '#fbbf24',
    description: 'Lentera gantung bercahaya hangat di waktu senja & malam.',
  },
  {
    id: 'taman_bunga',
    name: 'Taman & Bangku',
    icon: '🌷',
    price: 30,
    category: 'taman',
    color: '#ec4899',
    description: 'Taman bunga warna-warni lengkap dengan bangku kayu.',
  },
  {
    id: 'air_mancur_mini',
    name: 'Kolam Wudhu',
    icon: '⛲',
    price: 45,
    category: 'ibadah',
    color: '#38bdf8',
    description: 'Kolam air bersih berundak untuk menyejukkan halaman.',
  },
  {
    id: 'gapura_islami',
    name: 'Gapura Lengkung',
    icon: '⛩️',
    price: 50,
    category: 'ibadah',
    color: '#14b8a6',
    description: 'Gerbang lengkung Islami penyambut jamaah.',
  },
  {
    id: 'bedug_nusantara',
    name: 'Saung Bedug',
    icon: '🥁',
    price: 55,
    category: 'ibadah',
    color: '#b45309',
    description: 'Pendopo kecil khas Nusantara dengan bedug pengingat shalat.',
  },
  {
    id: 'gazebo_ngaji',
    name: 'Pendopo Majelis',
    icon: '⛺',
    price: 65,
    category: 'ilmu',
    color: '#f59e0b',
    description: 'Saung teduh tempat berdiskusi dan mengaji bersama.',
  },
  {
    id: 'perpustakaan_mini',
    name: 'Rumah Kitab',
    icon: '📚',
    price: 75,
    category: 'ilmu',
    color: '#3b82f6',
    description: 'Bangunan perpustakaan mungil dengan atap biru cerah.',
  },
  {
    id: 'menara_masjid',
    name: 'Menara Adzan',
    icon: '🕌',
    price: 90,
    category: 'ibadah',
    color: '#eab308',
    description: 'Menara tinggi berujung bulan sabit emas.',
  },
  {
    id: 'monumen_bintang',
    name: 'Tugu Bintang Ilmu',
    icon: '⭐',
    price: 100,
    category: 'ilmu',
    color: '#a855f7',
    description: 'Monumen bintang berputar tanda semangat menuntut ilmu.',
  },
  {
    id: 'kubah_emas',
    name: 'Mushalla Kubah Emas',
    icon: '🕋',
    price: 120,
    category: 'ibadah',
    color: '#f59e0b',
    description: 'Mushalla utama berkubah emas dan tiang marmer megah.',
  },
];

export interface StoryChapterDef {
  id: string;
  chapterNum: number;
  worldId: WorldId;
  title: string;
  icon: string;
  npcName: string;
  storyText: string;
  objectiveLabel: string;
  rewardCoins: number;
  rewardXp: number;
  target: number;
  check: (p: PlayerProgress) => number;
}

export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    id: 'story-1',
    chapterNum: 1,
    worldId: 'madinah',
    title: 'Bab 1: Lentera Kota Ilmu',
    icon: '🕌',
    npcName: 'Ustadz Hakim',
    storyText:
      'Di Kota Madinah Ilmu, Lentera Masjid Agung perlu dinyalakan oleh ilmu dan amal. Tuntaskan 1 Gedung Mapel serta percantik Kavling Karyamu minimal 1 bangunan!',
    objectiveLabel: 'Tuntaskan 1 gedung & pasang 1 karya di Kavling',
    rewardCoins: 60,
    rewardXp: 80,
    target: 2,
    check: (p) => {
      const b = Object.values(p.completedBuildings).filter((s) => s >= 60).length >= 1 ? 1 : 0;
      const k = p.kavlingPlot.length >= 1 ? 1 : 0;
      return b + k;
    },
  },
  {
    id: 'story-2',
    chapterNum: 2,
    worldId: 'hijrah',
    title: 'Bab 2: Bekal Kafilah Quba',
    icon: '🐪',
    npcName: 'Pemimpin Kafilah',
    storyText:
      'Perjalanan berlanjut ke Lembah Hijrah. Belajarlah keteguhan hijrah dengan membantu minimal 1 warga bertanda "!" dan mengoleksi 2 Kitab Hikmah.',
    objectiveLabel: 'Bantu 1 NPC & kumpulkan 2 Kitab Hikmah',
    rewardCoins: 75,
    rewardXp: 100,
    target: 3,
    check: (p) => {
      const n = Math.min(1, p.helpedNpcs.length);
      const bk = Math.min(2, p.collectedBooks.length);
      return n + bk;
    },
  },
  {
    id: 'story-3',
    chapterNum: 3,
    worldId: 'nusantara',
    title: 'Bab 3: Layar Pinisi Amanah',
    icon: '⛵',
    npcName: 'Nakhoda Pinisi',
    storyText:
      'Dari pesisir Nusantara, kapal Pinisi membawa semangat dakwah ramah budaya. Tunjukkan ketangguhanmu dengan meraih skor ≥ 3 di salah satu Arena Mini-Game!',
    objectiveLabel: 'Raih skor minimal 3 di Arena Mini-Game',
    rewardCoins: 90,
    rewardXp: 120,
    target: 3,
    check: (p) => Math.min(3, Math.max(0, ...Object.values(p.arenaBest))),
  },
  {
    id: 'story-4',
    chapterNum: 4,
    worldId: 'samudra',
    title: 'Bab 4: Mutiara Ayat Kauniyah',
    icon: '🐠',
    npcName: 'Penyelam Hikmah',
    storyText:
      'Selami luasnya Samudra Hikmah dari Taman Karang hingga Palung Laut Dalam. Kumpulkan total 5 Kitab Hikmah dan buka 3 materi belajar!',
    objectiveLabel: 'Koleksi 5 Kitab Hikmah & buka 3 materi gedung',
    rewardCoins: 110,
    rewardXp: 140,
    target: 8,
    check: (p) =>
      Math.min(5, p.collectedBooks.length) +
      Math.min(3, Object.keys(p.openedMateri).length),
  },
  {
    id: 'story-5',
    chapterNum: 5,
    worldId: 'falak',
    title: 'Bab 5: Pengamat Hilal Semesta',
    icon: '🚀',
    npcName: 'Astronom Muslim',
    storyText:
      'Puncak petualangan menuju Angkasa & Falak! Jadilah Penjelajah Cahaya Semesta dengan menuntaskan 3 Gedung Mapel dan menaruh 3 karya di Kavling Masjid.',
    objectiveLabel: 'Tuntaskan 3 gedung & pasang 3 karya Kavling',
    rewardCoins: 160,
    rewardXp: 220,
    target: 6,
    check: (p) =>
      Math.min(3, Object.values(p.completedBuildings).filter((s) => s >= 60).length) +
      Math.min(3, p.kavlingPlot.length),
  },
];

export interface HikmahCardDef {
  id: string;
  title: string;
  category: 'akhlak' | 'sirah' | 'kauniyah' | 'nusantara';
  icon: string;
  arab: string;
  summary: string;
  fact: string;
  unlockHint: string;
  isUnlocked: (p: PlayerProgress) => boolean;
}

export const HIKMAH_CARDS: HikmahCardDef[] = [
  {
    id: 'hc-salam',
    title: 'Menebar Salam',
    category: 'akhlak',
    icon: '👋',
    arab: 'اَلسَّلَامُ عَلَيْكُمْ',
    summary: 'Mengucapkan salam adalah doa keselamatan dan pembuka kasih sayang antar sesama muslim.',
    fact: 'Rasulullah SAW menganjurkan menebar salam kepada orang yang dikenal maupun belum dikenal.',
    unlockHint: 'Otomatis terbuka saat memulai petualangan.',
    isUnlocked: () => true,
  },
  {
    id: 'hc-basmalah',
    title: 'Mengawali dengan Basmalah',
    category: 'akhlak',
    icon: '📿',
    arab: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    summary: 'Setiap kebaikan yang diawali nama Allah menjadi bernilai ibadah dan membawa keberkahan.',
    fact: 'Biasakan membaca Basmalah saat membuka kitab, masuk rumah, dan mulai belajar.',
    unlockHint: 'Buka minimal 1 Ruang Materi di gedung mana saja.',
    isUnlocked: (p) => Object.keys(p.openedMateri).length >= 1,
  },
  {
    id: 'hc-amanah',
    title: 'Kejujuran & Amanah',
    category: 'akhlak',
    icon: '⚖️',
    arab: 'اَلْأَمِيْنُ',
    summary: 'Jujur dalam perkataan, timbangan, dan menjaga titipan adalah akhlak mulia sepanjang masa.',
    fact: 'Nabi Muhammad SAW mendapat gelar Al-Amin jauh sebelum diangkat menjadi rasul.',
    unlockHint: 'Raih skor ≥ 2 di Arena mana saja.',
    isUnlocked: (p) => Math.max(0, ...Object.values(p.arenaBest)) >= 2,
  },
  {
    id: 'hc-masjid-quba',
    title: 'Masjid Quba Pertama',
    category: 'sirah',
    icon: '🕌',
    arab: 'مَسْجِدُ قُبَاءٍ',
    summary: 'Masjid pertama yang dibangun Rasulullah SAW saat peristiwa hijrah menuju Madinah.',
    fact: 'Berdiri di atas landasan takwa, menjadi pusat ibadah sekaligus musyawarah umat.',
    unlockHint: 'Tuntaskan minimal 1 Gedung Mapel (skor ≥ 60).',
    isUnlocked: (p) =>
      Object.values(p.completedBuildings).filter((s) => s >= 60).length >= 1,
  },
  {
    id: 'hc-ukhuwah',
    title: 'Persaudaraan Muhajirin & Anshar',
    category: 'sirah',
    icon: '🤝',
    arab: 'إِنَّمَا الْمُؤْمِنُوْنَ إِخْوَةٌ',
    summary: 'Penduduk Madinah menyambut kaum Muhajirin dengan tangan terbuka dan berbagi harta dengan ikhlas.',
    fact: 'Persaudaraan karena iman melahirkan masyarakat Madinah yang kuat dan damai.',
    unlockHint: 'Bantu minimal 1 warga (NPC bertanda "!").',
    isUnlocked: (p) => p.helpedNpcs.length >= 1,
  },
  {
    id: 'hc-kafilah',
    title: 'Ketangguhan Hijrah',
    category: 'sirah',
    icon: '🐪',
    arab: 'لَا تَحْزَنْ إِنَّ اللّٰهَ مَعَنَا',
    summary: 'Hijrah mengajarkan ikhtiar terbaik disertai keyakinan penuh akan pertolongan Allah.',
    fact: 'Perjalanan Makkah–Madinah menempuh ratusan kilometer melintasi gurun berbatu.',
    unlockHint: 'Kumpulkan 2 Kitab Hikmah di dunia mana saja.',
    isUnlocked: (p) => p.collectedBooks.length >= 2,
  },
  {
    id: 'hc-pinisi',
    title: 'Perahu Pinisi Nusantara',
    category: 'nusantara',
    icon: '⛵',
    arab: 'وَسَخَّرَ لَكُمُ الْفُلْكَ',
    summary: 'Nenek moyang pelaut Nusantara berlayar dengan doa dan ketekunan mengarungi lautan.',
    fact: 'Pinisi dari Sulawesi Selatan telah diakui UNESCO sebagai warisan budaya takbenda dunia.',
    unlockHint: 'Bantu minimal 2 warga (NPC) di dunia eksplorasi.',
    isUnlocked: (p) => p.helpedNpcs.length >= 2,
  },
  {
    id: 'hc-tajug',
    title: 'Masjid Atap Tumpang',
    category: 'nusantara',
    icon: '🏯',
    arab: 'بُيُوْتُ اللّٰهِ',
    summary: 'Arsitektur masjid tradisional Jawa & Nusantara berundak tiga melambangkan Iman, Islam, dan Ihsan.',
    fact: 'Masjid Demak dan Masjid Kudus memadukan nilai Islam dengan kearifan lokal Nusantara.',
    unlockHint: 'Pasang minimal 1 bangunan di Kavling Karya.',
    isUnlocked: (p) => p.kavlingPlot.length >= 1,
  },
  {
    id: 'hc-bedug',
    title: 'Bedug Penanda Shalat',
    category: 'nusantara',
    icon: '🥁',
    arab: 'حَيَّ عَلَى الصَّلَاةِ',
    summary: 'Sebelum pengeras suara ada, bedug ditabuh sebagai penanda masuknya waktu shalat bagi warga kampung.',
    fact: 'Menjadi simbol kebersamaan warga Nusantara saat menyambut waktu berbuka & Tarawih.',
    unlockHint: 'Pasang minimal 3 bangunan di Kavling Karya.',
    isUnlocked: (p) => p.kavlingPlot.length >= 3,
  },
  {
    id: 'hc-samudra',
    title: 'Keajaiban Dua Lautan',
    category: 'kauniyah',
    icon: '🌊',
    arab: 'مَرَجَ الْبَحْرَيْنِ يَلْتَقِيَانِ',
    summary: 'Allah menciptakan beragam makhluk karang, penyu, hingga biota laut dalam yang bertasbih kepada-Nya.',
    fact: 'Al-Qur’an menyebut keindahan lautan sebagai tanda kebesaran Sang Pencipta bagi orang yang berpikir.',
    unlockHint: 'Kumpulkan 4 Kitab Hikmah.',
    isUnlocked: (p) => p.collectedBooks.length >= 4,
  },
  {
    id: 'hc-hilal',
    title: 'Hisab & Ru’yatul Hilal',
    category: 'kauniyah',
    icon: '🌙',
    arab: 'يَسْـَٔلُوْنَكَ عَنِ الْأَهِلَّةِ',
    summary: 'Peredaran bulan mengelilingi bumi menjadi penanda waktu ibadah, Ramadhan, dan hari raya umat Islam.',
    fact: 'Ilmuwan Muslim seperti Al-Biruni dan Al-Battani menyusun tabel astronomi yang sangat presisi.',
    unlockHint: 'Tuntaskan minimal 2 Gedung Mapel.',
    isUnlocked: (p) =>
      Object.values(p.completedBuildings).filter((s) => s >= 60).length >= 2,
  },
  {
    id: 'hc-tata-surya',
    title: 'Keteraturan Orbit Bintang',
    category: 'kauniyah',
    icon: '🪐',
    arab: 'وَكُلٌّ فِيْ فَلَكٍ يَّسْبَحُوْنَ',
    summary: 'Matahari, bulan, dan planet beredar teratur pada garis edarnya sesuai ketetapan Allah.',
    fact: 'Gravitasi di Bulan kira-kira seperenam gravitasi Bumi sehingga langkah terasa melayang!',
    unlockHint: 'Kumpulkan 6 Kitab Hikmah.',
    isUnlocked: (p) => p.collectedBooks.length >= 6,
  },
  {
    id: 'hc-iqra',
    title: 'Wahyu Pertama: Iqra’',
    category: 'sirah',
    icon: '📖',
    arab: 'اِقْرَأْ بِاسْمِ رَبِّكَ',
    summary: 'Perintah membaca dan menuntut ilmu adalah fondasi kemajuan peradaban Islam.',
    fact: 'Diturunkan di Gua Hira pada malam penuh keberkahan di bulan Ramadhan.',
    unlockHint: 'Buka minimal 3 Ruang Materi gedung.',
    isUnlocked: (p) => Object.keys(p.openedMateri).length >= 3,
  },
  {
    id: 'hc-infaq',
    title: 'Keutamaan Sedekah Ikhlas',
    category: 'akhlak',
    icon: '💝',
    arab: 'وَمَا تُنْفِقُوْا مِنْ خَيْرٍ',
    summary: 'Harta yang disedekahkan dengan tulus tidak akan berkurang, melainkan berlipat keberkahannya.',
    fact: 'Sedekah sembunyi-sembunyi melatih keikhlasan hati agar hanya berharap ridha Allah.',
    unlockHint: 'Raih skor ≥ 4 di Arena mana saja.',
    isUnlocked: (p) => Math.max(0, ...Object.values(p.arenaBest)) >= 4,
  },
  {
    id: 'hc-aceh',
    title: 'Serambi Mekkah Nusantara',
    category: 'nusantara',
    icon: '🏛️',
    arab: 'اَلْعِلْمُ نُوْرٌ',
    summary: 'Aceh menjadi salah satu gerbang awal penyebaran Islam dan lahirnya ulama-ulama besar Nusantara.',
    fact: 'Masjid Raya Baiturrahman berdiri megah dengan lima kubah hitam sebagai simbol keteguhan.',
    unlockHint: 'Bantu minimal 3 warga (NPC) di dunia eksplorasi.',
    isUnlocked: (p) => p.helpedNpcs.length >= 3,
  },
  {
    id: 'hc-ilmuwan',
    title: 'Observatorium & Astrolab',
    category: 'kauniyah',
    icon: '🔭',
    arab: 'سَنُرِيْهِمْ اٰيٰتِنَا',
    summary: 'Astrolab disempurnakan ilmuwan Muslim untuk menentukan arah kiblat dan waktu shalat dengan akurat.',
    fact: 'Banyak nama bintang terkenal hingga kini masih memakai akar kata bahasa Arab.',
    unlockHint: 'Tuntaskan minimal 3 Gedung Mapel.',
    isUnlocked: (p) =>
      Object.values(p.completedBuildings).filter((s) => s >= 60).length >= 3,
  },
  {
    id: 'hc-shafar',
    title: 'Adab Safar & Doa Perjalanan',
    category: 'akhlak',
    icon: '🧭',
    arab: 'سُبْحَانَ الَّذِيْ سَخَّرَ لَنَا هٰذَا',
    summary: 'Saat bepergian jauh, umat Islam dianjurkan berdoa dan tetap menjaga shalat di perjalanan.',
    fact: 'Mengucap syukur atas kendaraan dan alam yang ditundukkan Allah bagi manusia.',
    unlockHint: 'Capai Level 3.',
    isUnlocked: (p) => p.level >= 3,
  },
  {
    id: 'hc-penjelajah',
    title: 'Lencana Cahaya Semesta',
    category: 'sirah',
    icon: '👑',
    arab: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
    summary: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi sesama, berilmu luas dan berakhlak mulia.',
    fact: 'Selamat atas ketekunanmu menaklukkan misi lintas 5 dunia ImanVerse 3D!',
    unlockHint: 'Tuntaskan 4 Gedung Mapel atau klaim Bab 5 Cerita.',
    isUnlocked: (p) =>
      p.claimedStoryIds.includes('story-5') ||
      Object.values(p.completedBuildings).filter((s) => s >= 60).length >= 4,
  },
];

export interface EmoteDef {
  id: EmoteId;
  emoji: string;
  label: string;
  bubble: string;
}

export const EMOTES_LIST: EmoteDef[] = [
  { id: 'salam', emoji: '👋', label: 'Salam', bubble: "👋 Assalamu'alaikum!" },
  { id: 'semangat', emoji: '💪', label: 'Semangat', bubble: '💪 Semangat Belajar!' },
  { id: 'masyaallah', emoji: '✨', label: 'MasyaAllah', bubble: '✨ MasyaAllah!' },
  { id: 'alhamdulillah', emoji: '🤲', label: 'Syukur', bubble: '🤲 Alhamdulillah!' },
  { id: 'keren', emoji: '🌟', label: 'Keren', bubble: '🌟 Hebat!' },
];

export interface MoodLightingSpec {
  id: MoodPresetId;
  label: string;
  icon: string;
  skyTopOverride?: number;
  skyBottomOverride?: number;
  fogTint?: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientIntensity: number;
  lampGlow: boolean;
  starsAlwaysOn: boolean;
}

export const MOOD_PRESETS: Record<MoodPresetId, MoodLightingSpec> = {
  siang: {
    id: 'siang',
    label: 'Siang Cerah',
    icon: '☀️',
    sunColor: 0xfff8e6,
    sunIntensity: 1.55,
    hemiSky: 0xdcf0ff,
    hemiGround: 0x7cb862,
    hemiIntensity: 1.12,
    ambientIntensity: 0.42,
    lampGlow: false,
    starsAlwaysOn: false,
  },
  senja: {
    id: 'senja',
    label: 'Senja Hangat',
    icon: '🌅',
    skyTopOverride: 0x4c1d95,
    skyBottomOverride: 0xfb923c,
    fogTint: 0xfdba74,
    sunColor: 0xffb36b,
    sunIntensity: 1.25,
    hemiSky: 0xfde68a,
    hemiGround: 0x78350f,
    hemiIntensity: 0.9,
    ambientIntensity: 0.36,
    lampGlow: true,
    starsAlwaysOn: false,
  },
  malam: {
    id: 'malam',
    label: 'Malam Ramadhan',
    icon: '🌙',
    skyTopOverride: 0x090d2e,
    skyBottomOverride: 0x1e2b6b,
    fogTint: 0x16204d,
    sunColor: 0xc7d2fe,
    sunIntensity: 0.65,
    hemiSky: 0x60a5fa,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.68,
    ambientIntensity: 0.32,
    lampGlow: true,
    starsAlwaysOn: true,
  },
};

export interface LocationGuideInfo {
  ikon: string;
  judul: string;
  subjudul: string;
  deskripsi: string;
  tips: string[];
  ctaKind?: 'kavling' | 'zoneSelect';
  ctaLabel?: string;
}

const WORLD_GUIDE_MAP: Record<WorldId, LocationGuideInfo> = {
  madinah: {
    ikon: '🕌',
    judul: 'Kota Madinah Ilmu',
    subjudul: 'Pusat Belajar',
    deskripsi: '',
    tips: [
      'Dekati gedung lalu tekan [E] atau tombol kuning untuk membaca materi & kuis.',
      'Buka 🏗️ Kavling untuk membangun masjid & taman di lahan 4×4.',
    ],
    ctaKind: 'kavling',
    ctaLabel: '🏗️ Buka Kavling',
  },
  hijrah: {
    ikon: '🐪',
    judul: 'Lembah Hijrah',
    subjudul: '3 Wilayah Gurun',
    deskripsi: '',
    tips: [
      'Dekati Gedung Mapel atau Pos Kafilah untuk berpindah antar wilayah sirah.',
      'Kumpulkan peti Kitab Hikmah dan sapa warga bertanda (!).',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🐪 Pilih Wilayah',
  },
  nusantara: {
    ikon: '⛵',
    judul: 'Kampung Nusantara',
    subjudul: '3 Wilayah Pesisir & Adat',
    deskripsi: '',
    tips: [
      'Masuki gedung mapel di sekitar alun-alun atau berpindah lewat Dermaga Pinisi.',
      'Kumpulkan peti Kitab Hikmah dan sapa warga bertanda (!).',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '⛵ Pilih Wilayah',
  },
  samudra: {
    ikon: '🐠',
    judul: 'Samudra Hikmah',
    subjudul: 'Mode Berenang',
    deskripsi: '',
    tips: [
      'Ketuk Spasi / tombol Renang berulang untuk berenang naik.',
      'Pindah antara Taman Karang, Kapal Karam, dan Palung Laut lewat menu wilayah.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚢 Pilih Wilayah',
  },
  falak: {
    ikon: '🚀',
    judul: 'Angkasa & Falak',
    subjudul: 'Gravitasi Khusus',
    deskripsi: '',
    tips: [
      'Nikmati gravitasi ringan saat melompat menuju gedung & peti kitab.',
      'Berpindah antara Stasiun Orbit, Bulan, dan Mars lewat Landasan Roket.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚀 Pilih Planet',
  },
};

const ZONE_GUIDE_MAP: Partial<Record<ZoneId, LocationGuideInfo>> = {
  karang: {
    ikon: '🪸',
    judul: 'Taman Karang',
    subjudul: 'Samudra Hikmah',
    deskripsi: '',
    tips: [
      'Ketuk Spasi / Renang untuk berenang naik mendekati gedung mapel.',
      'Pilih wilayah lain kapan saja lewat Dermaga atau menu atas.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚢 Pindah Wilayah',
  },
  kapal: {
    ikon: '⚓',
    judul: 'Kapal Karam',
    subjudul: 'Samudra Hikmah',
    deskripsi: '',
    tips: [
      'Ketuk Spasi / Renang untuk melayang di sekitar kapal & gedung mapel.',
      'Kumpulkan peti Kitab Hikmah di dasar laut.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚢 Pindah Wilayah',
  },
  palung: {
    ikon: '🪼',
    judul: 'Palung Laut Dalam',
    subjudul: 'Samudra Hikmah',
    deskripsi: '',
    tips: [
      'Ikuti cahaya untuk menemukan gedung mapel dan peti kitab.',
      'Pindah wilayah kapan saja lewat tombol wilayah di kanan atas.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚢 Pindah Wilayah',
  },
  orbit: {
    ikon: '🛰️',
    judul: 'Stasiun Orbit',
    subjudul: 'Angkasa & Falak',
    deskripsi: '',
    tips: [
      'Jelajahi dek stasiun untuk masuk gedung mapel & kumpulkan kitab.',
      'Terbang ke Bulan atau Mars lewat Landasan Roket.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚀 Pilih Planet',
  },
  bulan: {
    ikon: '🌕',
    judul: 'Permukaan Bulan',
    subjudul: 'Gravitasi 1/6 Bumi',
    deskripsi: '',
    tips: [
      'Gravitasi Bulan sangat ringan—lompat tinggi menjelajahi kawah!',
      'Masuk ke gedung mapel untuk membaca materi & kuis.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚀 Pilih Planet',
  },
  mars: {
    ikon: '🔴',
    judul: 'Planet Mars',
    subjudul: 'Angkasa & Falak',
    deskripsi: '',
    tips: [
      'Jelajahi gurun merah Mars, gedung mapel, dan peti Kitab Hikmah.',
      'Gunakan tombol wilayah di kanan atas untuk kembali ke Orbit atau Bulan.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🚀 Pilih Planet',
  },
  pesisir: {
    ikon: '⛵',
    judul: 'Pesisir & Pinisi',
    subjudul: 'Kampung Nusantara',
    deskripsi: '',
    tips: [
      'Masuki gedung mapel atau sapa warga pesisir bertanda (!).',
      'Berlayar ke Tongkonan atau Serambi Aceh lewat Dermaga Pinisi.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '⛵ Pilih Wilayah',
  },
  toraja: {
    ikon: '🏘️',
    judul: 'Pegunungan Tongkonan',
    subjudul: 'Kampung Nusantara',
    deskripsi: '',
    tips: [
      'Jelajahi bukit hijau untuk menemukan gedung mapel dan peti kitab.',
      'Pindah wilayah kapan saja lewat tombol wilayah di kanan atas.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '⛵ Pilih Wilayah',
  },
  aceh: {
    ikon: '🕌',
    judul: 'Serambi Mekkah',
    subjudul: 'Kampung Nusantara',
    deskripsi: '',
    tips: [
      'Dekati gedung mapel lalu tekan [E] untuk membaca materi & kuis.',
      'Berdialog dengan tokoh warga (!) untuk bonus koin & XP.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '⛵ Pilih Wilayah',
  },
  oasis: {
    ikon: '🌴',
    judul: 'Oasis & Masjid Quba',
    subjudul: 'Lembah Hijrah',
    deskripsi: '',
    tips: [
      'Dekati gedung mapel atau Pos Kafilah untuk pindah wilayah sirah.',
      'Kumpulkan peti Kitab Hikmah di sekitar oasis.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🐪 Pilih Wilayah',
  },
  bukit: {
    ikon: '⛰️',
    judul: 'Bukit Jabal Nur',
    subjudul: 'Lembah Hijrah',
    deskripsi: '',
    tips: [
      'Gunakan tombol Lompat untuk menjelajahi undakan batu & gedung.',
      'Pindah wilayah sirah kapan saja lewat tombol kanan atas.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🐪 Pilih Wilayah',
  },
  kebun: {
    ikon: '🧺',
    judul: 'Kebun Kurma Madinah',
    subjudul: 'Lembah Hijrah',
    deskripsi: '',
    tips: [
      'Cek balik deretan pohon kurma untuk menemukan Kitab Hikmah.',
      'Gunakan Pos Kafilah untuk kembali ke Oasis atau Bukit Jabal Nur.',
    ],
    ctaKind: 'zoneSelect',
    ctaLabel: '🐪 Pilih Wilayah',
  },
};

export function getLocationGuide(worldId: WorldId, zoneId?: ZoneId): LocationGuideInfo {
  if (zoneId && ZONE_GUIDE_MAP[zoneId]) {
    return ZONE_GUIDE_MAP[zoneId]!;
  }
  return WORLD_GUIDE_MAP[worldId];
}
