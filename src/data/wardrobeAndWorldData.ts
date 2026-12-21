import {
  NpcDefinition,
  WorldDefinition,
  WorldId,
  ZoneDefinition,
  ZoneId,
} from '../types/pai';

export const WORLDS: Record<WorldId, WorldDefinition> = {
  madinah: {
    id: 'madinah',
    nama: 'Kota Madinah Ilmu',
    ikon: '🕌',
    subjudul: 'Pusat Kota & Masjid Agung',
    deskripsi:
      'Kota utama dengan Masjid Agung, air mancur, mobil, danau, lapangan, & gedung mapel.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 150,
    skyTop: 0x3d8fe0,
    skyBottom: 0xcfeaff,
    fogColor: 0xcfeaff,
    fogNear: 155,
    fogFar: 460,
    groundColor: '#7cc35b',
    accentColor: '#22c55e',
    portalLabel: 'Kota Madinah Ilmu',
    stars: false,
  },
  hijrah: {
    id: 'hijrah',
    nama: 'Lembah Hijrah',
    ikon: '🐪',
    subjudul: '3 Wilayah Gurun & Sirah',
    deskripsi:
      'Jelajahi Oasis Quba, Bukit Jabal Nur, dan Kebun Kurma Madinah bersama kafilah gurun.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0xe68a2e,
    skyBottom: 0xfef3c7,
    fogColor: 0xfde6b8,
    fogNear: 135,
    fogFar: 400,
    groundColor: '#e2b36b',
    accentColor: '#f59e0b',
    portalLabel: 'Lembah Hijrah',
    stars: false,
    dockName: '🐪 Pos Kafilah (Pindah Wilayah)',
  },
  nusantara: {
    id: 'nusantara',
    nama: 'Kampung Nusantara',
    ikon: '⛵',
    subjudul: '3 Wilayah Pesisir & Adat',
    deskripsi:
      'Berlayar dengan kapal Pinisi ke Pesisir Masjid Tajug, Pegunungan Tongkonan, dan Serambi Aceh.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0x2f86e0,
    skyBottom: 0xd6f3ff,
    fogColor: 0xd0effc,
    fogNear: 135,
    fogFar: 410,
    groundColor: '#66b557',
    accentColor: '#06b6d4',
    portalLabel: 'Kampung Nusantara',
    stars: false,
    dockName: '⛵ Dermaga Pinisi (Berlayar)',
  },
  samudra: {
    id: 'samudra',
    nama: 'Samudra Hikmah',
    ikon: '🐠',
    subjudul: '3 Wilayah Bawah Laut',
    deskripsi:
      'Selami Taman Karang, Kapal Karam bersejarah, & Palung Laut Dalam bercahaya!',
    gravity: 7.5,
    jumpVelocity: 6.5,
    boundRadius: 128,
    skyTop: 0x63d6f2,
    skyBottom: 0x0e6a8f,
    fogColor: 0x1b8db0,
    fogNear: 72,
    fogFar: 230,
    groundColor: '#cbb98c',
    accentColor: '#0ea5e9',
    portalLabel: 'Samudra Hikmah',
    stars: false,
    swim: true,
    dockName: '🚢 Dermaga Kapal Selam (Pilih Tujuan)',
  },
  falak: {
    id: 'falak',
    nama: 'Angkasa & Falak',
    ikon: '🚀',
    subjudul: '3 Wilayah Tata Surya',
    deskripsi:
      'Terbang dengan roket dari Stasiun Orbit menuju Bulan bergravitasi 1/6 hingga Planet Mars!',
    gravity: 8.8,
    jumpVelocity: 9.5,
    boundRadius: 128,
    skyTop: 0x050924,
    skyBottom: 0x1e255e,
    fogColor: 0x0e1338,
    fogNear: 145,
    fogFar: 440,
    groundColor: '#313770',
    accentColor: '#a855f7',
    portalLabel: 'Angkasa & Falak',
    stars: true,
    dockName: '🚀 Landasan Roket (Pilih Planet)',
  },
};

export const WORLD_ZONES: Partial<Record<WorldId, ZoneId[]>> = {
  samudra: ['karang', 'kapal', 'palung'],
  falak: ['orbit', 'bulan', 'mars'],
  nusantara: ['pesisir', 'toraja', 'aceh'],
  hijrah: ['oasis', 'bukit', 'kebun'],
};

export const ZONES: Record<ZoneId, ZoneDefinition> = {
  karang: {
    id: 'karang',
    worldId: 'samudra',
    nama: 'Taman Karang',
    ikon: '🪸',
    deskripsi: 'Terumbu karang cerah penuh kawanan ikan, penyu, pari manta, dan sinar matahari.',
    gravity: 7.5,
    jumpVelocity: 6.5,
    boundRadius: 128,
    skyTop: 0x63d6f2,
    skyBottom: 0x0e6a8f,
    fogColor: 0x1b8db0,
    fogNear: 70,
    fogFar: 225,
    groundColor: '#cbb98c',
    accentColor: '#22d3ee',
    swim: true,
  },
  kapal: {
    id: 'kapal',
    worldId: 'samudra',
    nama: 'Kapal Karam',
    ikon: '⚓',
    deskripsi: 'Bangkai kapal kayu tua yang menjadi rumah ikan karang dan peti mutiara.',
    gravity: 7.5,
    jumpVelocity: 6.5,
    boundRadius: 128,
    skyTop: 0x2f8fb8,
    skyBottom: 0x06304a,
    fogColor: 0x0f5878,
    fogNear: 62,
    fogFar: 205,
    groundColor: '#b8a882',
    accentColor: '#38bdf8',
    swim: true,
  },
  palung: {
    id: 'palung',
    worldId: 'samudra',
    nama: 'Palung Laut Dalam',
    ikon: '🪼',
    deskripsi: 'Palung laut dalam dengan ubur-ubur bercahaya dan kristal laut yang memukau.',
    gravity: 7.5,
    jumpVelocity: 6.5,
    boundRadius: 128,
    skyTop: 0x0a2a44,
    skyBottom: 0x020814,
    fogColor: 0x041626,
    fogNear: 54,
    fogFar: 185,
    groundColor: '#23334a',
    accentColor: '#a855f7',
    swim: true,
  },
  orbit: {
    id: 'orbit',
    worldId: 'falak',
    nama: 'Stasiun Orbit',
    ikon: '🛰️',
    deskripsi: 'Dek stasiun luar angkasa berbingkai cahaya sian dengan Bumi biru terlihat besar di langit.',
    gravity: 18,
    jumpVelocity: 10.5,
    boundRadius: 128,
    skyTop: 0x03071e,
    skyBottom: 0x162052,
    fogColor: 0x0a1030,
    fogNear: 150,
    fogFar: 460,
    groundColor: '#4c5470',
    accentColor: '#22d3ee',
    stars: true,
  },
  bulan: {
    id: 'bulan',
    worldId: 'falak',
    nama: 'Permukaan Bulan',
    ikon: '🌕',
    deskripsi: 'Kawah bulan dan monumen hilal dengan gravitasi 1/6 Bumi — lompat super tinggi!',
    gravity: 5.5,
    jumpVelocity: 8.8,
    boundRadius: 128,
    skyTop: 0x02040e,
    skyBottom: 0x111827,
    fogColor: 0x090d1c,
    fogNear: 145,
    fogFar: 440,
    groundColor: '#9ca3af',
    accentColor: '#fde047',
    stars: true,
  },
  mars: {
    id: 'mars',
    worldId: 'falak',
    nama: 'Planet Mars',
    ikon: '🔴',
    deskripsi: 'Gurun pasir merah, tebing batu Mars, rover penjelajah, dan kubah hijau bercocok tanam.',
    gravity: 11.4,
    jumpVelocity: 10,
    boundRadius: 128,
    skyTop: 0x7c2d12,
    skyBottom: 0xfb923c,
    fogColor: 0xc26133,
    fogNear: 135,
    fogFar: 400,
    groundColor: '#c25934',
    accentColor: '#fb923c',
    stars: false,
  },
  pesisir: {
    id: 'pesisir',
    worldId: 'nusantara',
    nama: 'Pesisir & Pinisi',
    ikon: '⛵',
    deskripsi: 'Dermaga kayu pesisir, kapal Pinisi megah, dan Masjid beratap tajug bertingkat.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0x2f86e0,
    skyBottom: 0xd6f3ff,
    fogColor: 0xd0effc,
    fogNear: 135,
    fogFar: 410,
    groundColor: '#66b557',
    accentColor: '#06b6d4',
  },
  toraja: {
    id: 'toraja',
    worldId: 'nusantara',
    nama: 'Pegunungan Tongkonan',
    ikon: '🏘️',
    deskripsi: 'Pegunungan hijau sejuk dengan deretan rumah adat Tongkonan beratap perahu & lumbung alang.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0x3b82f6,
    skyBottom: 0xdcfce7,
    fogColor: 0xcff5df,
    fogNear: 135,
    fogFar: 410,
    groundColor: '#4f8f45',
    accentColor: '#22c55e',
  },
  aceh: {
    id: 'aceh',
    worldId: 'nusantara',
    nama: 'Serambi Mekkah',
    ikon: '🕌',
    deskripsi: 'Masjid berkubah hitam megah dengan kolam cermin, pohon kurma & kelapa pesisir.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0x2563eb,
    skyBottom: 0xe0f2fe,
    fogColor: 0xd8f0fe,
    fogNear: 135,
    fogFar: 410,
    groundColor: '#5ea856',
    accentColor: '#10b981',
  },
  oasis: {
    id: 'oasis',
    worldId: 'hijrah',
    nama: 'Oasis & Masjid Quba',
    ikon: '🌴',
    deskripsi: 'Mata air oasis jernih, kubah putih Masjid Quba, dan kafilah unta di padang pasir.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0xe68a2e,
    skyBottom: 0xfef3c7,
    fogColor: 0xfde6b8,
    fogNear: 135,
    fogFar: 400,
    groundColor: '#e2b36b',
    accentColor: '#f59e0b',
  },
  bukit: {
    id: 'bukit',
    worldId: 'hijrah',
    nama: 'Bukit Jabal Nur',
    ikon: '⛰️',
    deskripsi: 'Tebing batu pasir keemasan yang megah dengan lengkungan gua dan lentera musafir.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0xc2591a,
    skyBottom: 0xfde68a,
    fogColor: 0xf7d794,
    fogNear: 130,
    fogFar: 385,
    groundColor: '#d19a54',
    accentColor: '#ea580c',
  },
  kebun: {
    id: 'kebun',
    worldId: 'hijrah',
    nama: 'Kebun Kurma Madinah',
    ikon: '🧺',
    deskripsi: 'Barisan pohon kurma rindang, sumur batu, rumah tanah liat, dan pasar sirah.',
    gravity: 30,
    jumpVelocity: 11,
    boundRadius: 135,
    skyTop: 0x3b82f6,
    skyBottom: 0xfef08a,
    fogColor: 0xf5e5b8,
    fogNear: 135,
    fogFar: 400,
    groundColor: '#c9a66b',
    accentColor: '#16a34a',
  },
};

export interface WardrobeItem {
  id: string;
  category: 'outfit' | 'headwear' | 'accessory';
  name: string;
  price: number;
  primaryColor: string;
  secondaryColor: string;
  desc: string;
}

export const WARDROBE_ITEMS: WardrobeItem[] = [
  {
    id: 'koko_putih',
    category: 'outfit',
    name: 'Koko Putih',
    price: 0,
    primaryColor: '#f8fafc',
    secondaryColor: '#0f766e',
    desc: 'Busana koko putih bersih',
  },
  {
    id: 'gamis_sd',
    category: 'outfit',
    name: 'Gamis Toska',
    price: 0,
    primaryColor: '#0d9488',
    secondaryColor: '#fef3c7',
    desc: 'Gamis nyaman & rapi',
  },
  {
    id: 'seragam_sd',
    category: 'outfit',
    name: 'Seragam Sekolah',
    price: 0,
    primaryColor: '#ffffff',
    secondaryColor: '#b91c1c',
    desc: 'Seragam pelajar Indonesia',
  },
  {
    id: 'batik_santri',
    category: 'outfit',
    name: 'Batik Nusantara',
    price: 45,
    primaryColor: '#92400e',
    secondaryColor: '#f59e0b',
    desc: 'Batik klasik emas',
  },
  {
    id: 'pramuka_sd',
    category: 'outfit',
    name: 'Seragam Pramuka',
    price: 40,
    primaryColor: '#c29b61',
    secondaryColor: '#5c3d1e',
    desc: 'Siap bertualang',
  },
  {
    id: 'jubah_cendekia',
    category: 'outfit',
    name: 'Jubah Cendekia',
    price: 80,
    primaryColor: '#1e3a8a',
    secondaryColor: '#fbbf24',
    desc: 'Jubah penuntut ilmu',
  },
  {
    id: 'peci_hitam',
    category: 'headwear',
    name: 'Peci Hitam',
    price: 0,
    primaryColor: '#111827',
    secondaryColor: '#fbbf24',
    desc: 'Peci beludru klasik',
  },
  {
    id: 'hijab_putih',
    category: 'headwear',
    name: 'Hijab Putih',
    price: 0,
    primaryColor: '#f8fafc',
    secondaryColor: '#e2e8f0',
    desc: 'Hijab rapi putih',
  },
  {
    id: 'peci_putih',
    category: 'headwear',
    name: 'Kopiah Putih',
    price: 25,
    primaryColor: '#f1f5f9',
    secondaryColor: '#cbd5e1',
    desc: 'Kopiah rajut putih',
  },
  {
    id: 'hijab_emerald',
    category: 'headwear',
    name: 'Hijab Zamrud',
    price: 35,
    primaryColor: '#10b981',
    secondaryColor: '#d1fae5',
    desc: 'Hijab hijau zamrud',
  },
  {
    id: 'sorban_kecil',
    category: 'headwear',
    name: 'Imamah Emas',
    price: 75,
    primaryColor: '#fef3c7',
    secondaryColor: '#d97706',
    desc: 'Sorban klasik islami',
  },
  {
    id: 'no_hat',
    category: 'headwear',
    name: 'Tanpa Topi',
    price: 0,
    primaryColor: '#334155',
    secondaryColor: '#94a3b8',
    desc: 'Rambut alami',
  },
  {
    id: 'none',
    category: 'accessory',
    name: 'Polos',
    price: 0,
    primaryColor: '#64748b',
    secondaryColor: '#94a3b8',
    desc: 'Tanpa aksesoris',
  },
  {
    id: 'tas_ilmu',
    category: 'accessory',
    name: 'Ransel Ilmu',
    price: 30,
    primaryColor: '#2563eb',
    secondaryColor: '#fbbf24',
    desc: 'Tas buku pelajar',
  },
  {
    id: 'kacamata_pintar',
    category: 'accessory',
    name: 'Kacamata',
    price: 35,
    primaryColor: '#1e293b',
    secondaryColor: '#38bdf8',
    desc: 'Kacamata cendekia',
  },
  {
    id: 'jubah_bintang',
    category: 'accessory',
    name: 'Jubah Emas',
    price: 90,
    primaryColor: '#059669',
    secondaryColor: '#fbbf24',
    desc: 'Jubah punggung pahlawan',
  },
];

export const SKIN_TONES = [
  { id: 's1', name: 'Cerah', color: '#f5cfa8' },
  { id: 's2', name: 'Kuning Langsat', color: '#e5b283' },
  { id: 's3', name: 'Sawo Matang', color: '#c68a59' },
  { id: 's4', name: 'Cokelat Hangat', color: '#9c643b' },
];

export const NPCS: NpcDefinition[] = [
  {
    id: 'npc-ahmad',
    nama: 'Ustaz Ahmad',
    peran: 'Imam Masjid Agung',
    dunia: 'madinah',
    x: 11,
    z: -10,
    outfit: 'koko_putih',
    headwear: 'peci_putih',
    skin: '#e5b283',
    salam: 'Assalamu’alaikum! Selamat datang di Kota Madinah Ilmu.',
    cerita: 'Sebelum memasuki masjid untuk shalat berjamaah, kaki manakah yang sunnah didahulukan?',
    pertanyaan: 'Saat masuk masjid, kita mendahulukan kaki ...',
    opsi: ['Kiri', 'Kanan', 'Bebas'],
    jawab: 1,
    hikmah: 'Sunnah masuk masjid dengan kaki kanan & keluar dengan kaki kiri.',
    hadiahKoin: 25,
    hadiahXp: 30,
  },
  {
    id: 'npc-fatimah',
    nama: 'Bu Fatimah',
    peran: 'Pustakawati Kota',
    dunia: 'madinah',
    x: -14,
    z: 12,
    outfit: 'gamis_sd',
    headwear: 'hijab_emerald',
    skin: '#f5cfa8',
    salam: 'Wa’alaikumussalam, penuntut ilmu!',
    cerita: 'Ibu melihat ada dompet terjatuh di dekat bangku taman.',
    pertanyaan: 'Jika menemukan barang teman yang terjatuh, sikap amanah adalah ...',
    opsi: ['Menyimpannya diam-diam', 'Mengembalikan atau melapor ke petugas', 'Membelanjakannya'],
    jawab: 1,
    hikmah: 'Amanah menjaga kepercayaan dan mendatangkan keberkahan.',
    hadiahKoin: 25,
    hadiahXp: 30,
  },
  {
    id: 'npc-musafir',
    nama: 'Paman Bilal',
    peran: 'Pemandu Lembah Hijrah',
    dunia: 'hijrah',
    x: 8,
    z: -8,
    outfit: 'jubah_cendekia',
    headwear: 'sorban_kecil',
    skin: '#c68a59',
    salam: 'Ahlan wa sahlan di Lembah Hijrah!',
    cerita: 'Kaum Muhajirin disambut hangat oleh kaum Anshar di Madinah.',
    pertanyaan: 'Contoh meneladani persaudaraan Muhajirin & Anshar di kelas adalah ...',
    opsi: ['Menolong teman baru dengan ikhlas', 'Memilih-milih teman', 'Mengejek teman'],
    jawab: 0,
    hikmah: 'Ukhuwah Islamiyah mempersatukan hati sesama.',
    hadiahKoin: 30,
    hadiahXp: 35,
  },
  {
    id: 'npc-santri',
    nama: 'Kak Hasan',
    peran: 'Nahkoda Pinisi',
    dunia: 'nusantara',
    x: -9,
    z: -11,
    outfit: 'batik_santri',
    headwear: 'peci_hitam',
    skin: '#e5b283',
    salam: 'Salam hangat dari Kampung Nusantara!',
    cerita: 'Islam masuk ke Nusantara dengan damai melalui akhlak dan budaya.',
    pertanyaan: 'Saat bekerja sama dengan teman yang berbeda suku atau agama, sikap kita ...',
    opsi: ['Mengejek logatnya', 'Saling menghormati dan rukun', 'Menjauhinya'],
    jawab: 1,
    hikmah: 'Islam adalah rahmatan lil ‘alamin bagi seluruh alam.',
    hadiahKoin: 30,
    hadiahXp: 35,
  },
  {
    id: 'npc-samudra',
    nama: 'Bang Bahri',
    peran: 'Penyelam Samudra Hikmah',
    dunia: 'samudra',
    x: 9,
    z: -7,
    outfit: 'pramuka_sd',
    headwear: 'no_hat',
    skin: '#c68a59',
    salam: 'MasyaAllah, indahnya terumbu karang di dasar samudra!',
    cerita: 'Air laut yang luas menyimpan jutaan makhluk ciptaan Allah SWT.',
    pertanyaan: 'Bolehkan air laut yang asin dipakai untuk berwudhu saat berlayar?',
    opsi: ['Boleh dan suci menyucikan', 'Tidak boleh sama sekali', 'Harus dimasak dulu'],
    jawab: 0,
    hikmah: 'Rasulullah SAW bersabda air laut itu suci dan menyucikan untuk bersuci.',
    hadiahKoin: 35,
    hadiahXp: 40,
  },
  {
    id: 'npc-falak',
    nama: 'Kak Zahra',
    peran: 'Peneliti Hilal & Falak',
    dunia: 'falak',
    x: 9,
    z: -9,
    outfit: 'gamis_sd',
    headwear: 'hijab_putih',
    skin: '#f5cfa8',
    salam: 'Subhanallah! Lihat betapa teraturnya bintang dan bulan.',
    cerita: 'Di Taman Falak gravitasinya ringan sehingga kita bisa melompat tinggi.',
    pertanyaan: 'Kalimat thayyibah saat mengagumi keindahan ciptaan Allah adalah ...',
    opsi: ['Subhanallah / MasyaAllah', 'Innalillahi', 'Astaghfirullah'],
    jawab: 0,
    hikmah: 'Tafakkur alam menambah rasa syukur dan keimanan kepada Sang Pencipta.',
    hadiahKoin: 35,
    hadiahXp: 40,
  },
];

export interface BookLocation {
  id: string;
  dunia: WorldId;
  x: number;
  z: number;
  judul: string;
  kutipan: string;
}

export const KITAB_LOCATIONS: BookLocation[] = [
  { id: 'kitab-1', dunia: 'madinah', x: -22, z: -18, judul: 'Kitab Adab Ilmu', kutipan: 'Menuntut ilmu memudahkan jalan ke surga.' },
  { id: 'kitab-2', dunia: 'madinah', x: 25, z: 18, judul: 'Kitab Shalat', kutipan: 'Shalat adalah tiang agama.' },
  { id: 'kitab-3', dunia: 'madinah', x: 0, z: 28, judul: 'Kitab Kejujuran', kutipan: 'Jujur membawa kepada kebaikan.' },
  { id: 'kitab-4', dunia: 'hijrah', x: -12, z: 18, judul: 'Kitab Sabar', kutipan: 'Bersama kesulitan selalu ada kemudahan.' },
  { id: 'kitab-5', dunia: 'nusantara', x: 15, z: -20, judul: 'Kitab Ukhuwah', kutipan: 'Persaudaraan menguatkan umat.' },
  { id: 'kitab-6', dunia: 'samudra', x: -16, z: -14, judul: 'Kitab Thaharah', kutipan: 'Kebersihan adalah sebagian dari iman.' },
  { id: 'kitab-7', dunia: 'falak', x: -12, z: 22, judul: 'Kitab Tafakkur', kutipan: 'Matahari dan bulan beredar dengan teliti.' },
];

export interface MissionDef {
  id: string;
  ikon: string;
  judul: string;
  deskripsi: string;
  target: number;
  koin: number;
  xp: number;
  check: (state: {
    buildingsDone: number;
    booksCount: number;
    npcsCount: number;
    arenaBestMax: number;
    materiCount: number;
  }) => number;
}

export const MISSIONS: MissionDef[] = [
  { id: 'm-materi', ikon: '📺', judul: 'Pembaca Tekun', deskripsi: 'Buka 1 Ruang Materi gedung', target: 1, koin: 25, xp: 35, check: (s) => Math.min(1, s.materiCount) },
  { id: 'm-gedung1', ikon: '🏛️', judul: 'Penakluk Pertama', deskripsi: 'Tuntaskan 1 gedung PAI (≥60)', target: 1, koin: 40, xp: 60, check: (s) => Math.min(1, s.buildingsDone) },
  { id: 'm-warga', ikon: '💬', judul: 'Sahabat Warga', deskripsi: 'Bantu 2 NPC bertanda "!"', target: 2, koin: 50, xp: 70, check: (s) => Math.min(2, s.npcsCount) },
  { id: 'm-kitab', ikon: '📖', judul: 'Kolektor Kitab', deskripsi: 'Kumpulkan 4 Kitab Ilmu', target: 4, koin: 65, xp: 90, check: (s) => Math.min(4, s.booksCount) },
  { id: 'm-arena', ikon: '⚡', judul: 'Juara Arena', deskripsi: 'Skor ≥3 di Mini-Game Arena', target: 3, koin: 60, xp: 80, check: (s) => Math.min(3, s.arenaBestMax) },
  { id: 'm-master', ikon: '👑', judul: 'Bintang Ilmu', deskripsi: 'Tuntaskan 4 gedung PAI', target: 4, koin: 120, xp: 160, check: (s) => Math.min(4, s.buildingsDone) },
];

export interface PasarItem {
  ikon: string;
  nama: string;
  harga: number;
  qty: number;
}

export interface PasarScenario {
  id: string;
  levelGroup: 'mudah' | 'sedang' | 'lanjut';
  pembeli: string;
  pembeliIkon: string;
  ucapan: string;
  items: PasarItem[];
  bayar: number;
  diskonOrInfaq: string;
  inputType: 'keypad' | 'timbangan';
  unitPrefix: string;
  unitSuffix: string;
  pertanyaan: string;
  kunciAngka?: number;
  opsi?: string[];
  jawab?: number;
  bahas: string;
}

export const PASAR_SCENARIOS: PasarScenario[] = [
  {
    id: 'ps-m1',
    levelGroup: 'mudah',
    pembeli: 'Adik Amina',
    pembeliIkon: '👧',
    ucapan: 'Assalamu’alaikum! Aku mau beli buku Iqro dan kurma manis.',
    items: [
      { ikon: '📘', nama: 'Buku Iqro', harga: 5000, qty: 2 },
      { ikon: '🌴', nama: 'Kurma Mini', harga: 4000, qty: 1 },
    ],
    bayar: 20000,
    diskonOrInfaq: 'Hitung total belanja',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Berapa total harga belanja Adik Amina? (Masukkan angka pada kasir)',
    kunciAngka: 14000,
    bahas: '2 × Rp5.000 = Rp10.000, ditambah Rp4.000 = Rp14.000.',
  },
  {
    id: 'ps-m2',
    levelGroup: 'mudah',
    pembeli: 'Ibu Siti',
    pembeliIkon: '🧕',
    ucapan: 'Ini uang pas dua puluh ribu rupiah ya, Dik.',
    items: [{ ikon: '📘', nama: 'Buku Iqro', harga: 5000, qty: 3 }],
    bayar: 20000,
    diskonOrInfaq: 'Kembalian jujur',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Total 3 buku = Rp15.000. Dibayar Rp20.000. Berapa kembalian yang jujur?',
    kunciAngka: 5000,
    bahas: 'Rp20.000 − (3 × Rp5.000) = Rp20.000 − Rp15.000 = Rp5.000.',
  },
  {
    id: 'ps-m3',
    levelGroup: 'mudah',
    pembeli: 'Pak Hasan',
    pembeliIkon: '🧔',
    ucapan: 'Beli kurma 1 kg saja, timbangannya jangan dikurangi ya.',
    items: [{ ikon: '⚖️', nama: 'Kurma Madinah (1 kg)', harga: 35000, qty: 1 }],
    bayar: 35000,
    diskonOrInfaq: 'Timbangan Amanah (1 kg = 1.000 gram)',
    inputType: 'timbangan',
    unitPrefix: '',
    unitSuffix: '',
    pertanyaan: 'Pembeli memesan 1 kg kurma. Jarum timbangan digital harus menunjukkan tepat ...',
    opsi: ['900 gram', '1.000 gram', '1.200 gram'],
    jawab: 1,
    bahas: 'Dalam Islam, menyempurnakan takaran dan timbangan (1 kg = 1.000 gram) adalah sifat pedagang amanah.',
  },
  {
    id: 'ps-s1',
    levelGroup: 'sedang',
    pembeli: 'Pak Umar',
    pembeliIkon: '👳',
    ucapan: 'Saya beli 2 kg kurma, pakai kupon diskon Rp10.000 ya.',
    items: [{ ikon: '🌴', nama: 'Kurma Ajwa', harga: 35000, qty: 2 }],
    bayar: 100000,
    diskonOrInfaq: 'Diskon Rp10.000',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Setelah dipotong diskon Rp10.000, berapa uang kembalian dari Rp100.000?',
    kunciAngka: 40000,
    bahas: '2 × Rp35.000 = Rp70.000 − Rp10.000 = Rp60.000. Kembalian = Rp100.000 − Rp60.000 = Rp40.000.',
  },
  {
    id: 'ps-s2',
    levelGroup: 'sedang',
    pembeli: 'Keluarga Ahmad',
    pembeliIkon: '🕌',
    ucapan: 'Kami ingin menunaikan Zakat Fitrah untuk 4 anggota keluarga.',
    items: [{ ikon: '🌾', nama: 'Beras Fitrah / Jiwa', harga: 3, qty: 4 }],
    bayar: 4,
    diskonOrInfaq: 'Takaran 2,5 kg atau dibulatkan 3 kg? Gunakan 25 ons (2,5 kg) → hitung untuk 4 jiwa!',
    inputType: 'keypad',
    unitPrefix: '',
    unitSuffix: ' kg',
    pertanyaan: 'Jika 1 jiwa membayar 2,5 kg beras, berapa TOTAL kg beras zakat fitrah untuk 4 orang?',
    kunciAngka: 10,
    bahas: '4 jiwa × 2,5 kg = 10 kg beras.',
  },
  {
    id: 'ps-s3',
    levelGroup: 'sedang',
    pembeli: 'Kak Aisyah',
    pembeliIkon: '🧕',
    ucapan: 'Kembalian pecinya masukkan saja ke kotak infaq masjid ya!',
    items: [{ ikon: '🧢', nama: 'Peci Rajut', harga: 12000, qty: 4 }],
    bayar: 50000,
    diskonOrInfaq: 'Infaq Masjid dari kembalian',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Kak Aisyah beli 4 peci @Rp12.000 dan bayar Rp50.000. Berapa rupiah yang masuk kotak infaq?',
    kunciAngka: 2000,
    bahas: '4 × Rp12.000 = Rp48.000. Infaq kembalian = Rp50.000 − Rp48.000 = Rp2.000.',
  },
  {
    id: 'ps-l1',
    levelGroup: 'lanjut',
    pembeli: 'Haji Mansur',
    pembeliIkon: '💼',
    ucapan: 'Alhamdulillah harta simpanan saya telah mencapai haul & nishab Rp100.000.000.',
    items: [{ ikon: '🪙', nama: 'Harta Nishab (2,5% Zakat Mal)', harga: 100000000, qty: 1 }],
    bayar: 100000000,
    diskonOrInfaq: 'Kadar Zakat Mal = 2,5%',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Berapa rupiah Zakat Mal (2,5%) yang wajib dikeluarkan dari Rp100.000.000?',
    kunciAngka: 2500000,
    bahas: '2,5% × Rp100.000.000 = Rp2.500.000.',
  },
  {
    id: 'ps-l2',
    levelGroup: 'lanjut',
    pembeli: 'Koperasi Syariah',
    pembeliIkon: '🤝',
    ucapan: 'Kita pakai akad Mudharabah bagi hasil 60% pengelola : 40% pemodal.',
    items: [{ ikon: '📈', nama: 'Keuntungan Usaha Bersih', harga: 500000, qty: 1 }],
    bayar: 500000,
    diskonOrInfaq: 'Nisbah Pemodal 40%',
    inputType: 'keypad',
    unitPrefix: 'Rp',
    unitSuffix: '',
    pertanyaan: 'Dari keuntungan bersih Rp500.000, berapa bagian (40%) untuk pemodal?',
    kunciAngka: 200000,
    bahas: '40% × Rp500.000 = Rp200.000 (dan Rp300.000 untuk pengelola).',
  },
];

export interface DetektifSuspect {
  nama: string;
  ikon: string;
  attrs: Record<string, string>;
}

export interface DetektifClue {
  id: string;
  lokasi: string;
  x: number;
  z: number;
  teks: string;
  tanya: string;
  opsi: string[];
  jawab: number;
  petunjuk: string;
}

export interface DetektifCase {
  id: string;
  ikon: string;
  judul: string;
  deskripsi: string;
  attrLabels: Record<string, string>;
  tersangka: DetektifSuspect[];
  pelaku: number;
  alasanAkhir: string;
  clues: DetektifClue[];
}

export const DETEKTIF_CASES: DetektifCase[] = [
  {
    id: 'mushaf-emas',
    ikon: '📖',
    judul: 'Misteri Mushaf Emas Masjid',
    deskripsi: 'Kelilingi 4 lokasi di Kota Madinah Ilmu, periksa kesaksian warga, lalu simpulkan siapa yang mengamankan Mushaf Emas!',
    attrLabels: {
      tutupKepala: 'Penutup Kepala',
      pakaian: 'Warna Baju',
      tugas: 'Tugas Hari Ini',
      waktu: 'Terlihat Pukul',
    },
    tersangka: [
      {
        nama: 'Rafi',
        ikon: '🧑',
        attrs: { tutupKepala: 'Peci Putih', pakaian: 'Koko Hijau', tugas: 'Jaga Perpus', waktu: '11.45 WIB' },
      },
      {
        nama: 'Zaki',
        ikon: '👦',
        attrs: { tutupKepala: 'Peci Hitam', pakaian: 'Koko Hijau', tugas: 'Sapu Halaman', waktu: '11.45 WIB' },
      },
      {
        nama: 'Nadia',
        ikon: '👧',
        attrs: { tutupKepala: 'Hijab Putih', pakaian: 'Gamis Biru', tugas: 'Jaga Perpus', waktu: '10.30 WIB' },
      },
      {
        nama: 'Budi',
        ikon: '👦',
        attrs: { tutupKepala: 'Peci Putih', pakaian: 'Batik Cokelat', tugas: 'Siram Taman', waktu: '12.15 WIB' },
      },
    ],
    pelaku: 0,
    alasanAkhir:
      'Benar! Rafi (Peci Putih, Koko Hijau, bertugas di Perpustakaan pukul 11.45) memindahkan Mushaf Emas ke kotak beludru karena kaca lemari retak agar tetap suci dan aman.',
    clues: [
      {
        id: 'clue-1',
        lokasi: '⛲ Air Mancur & Tempat Wudhu',
        x: -11,
        z: 10,
        teks: 'Saksi melihat seorang santri berbaju koko hijau berwudhu dengan tertib pada pukul 11.45 WIB sebelum menuju lemari mushaf.',
        tanya: 'Mengapa santri tersebut berwudhu lebih dulu sebelum membawa mushaf?',
        opsi: ['Karena hendak bermain bola', 'Menjaga kesucian diri sebagai adab terhadap Al-Qur’an', 'Mencari sandal'],
        jawab: 1,
        petunjuk: 'Baju Koko Hijau · Terlihat 11.45 WIB · Menjaga wudhu sebelum menyentuh mushaf.',
      },
      {
        id: 'clue-2',
        lokasi: '🕌 Serambi Masjid Agung',
        x: 0,
        z: -24,
        teks: 'Marbot masjid bercerita: "Tadi pagi kaca lemari mushaf sedikit retak tersenggol sapu, lalu petugas piket perpustakaan berpeci putih langsung mengamankannya."',
        tanya: 'Mengapa mushaf dipindahkan dari lemari kaca?',
        opsi: ['Kaca lemari retak sehingga tidak aman', 'Lampu masjid padam', 'Kunci lemari hilang'],
        jawab: 0,
        petunjuk: 'Memakai Peci Putih · Bertugas Jaga Perpustakaan.',
      },
      {
        id: 'clue-3',
        lokasi: '🏛️ Area Gedung Belajar',
        x: -32,
        z: -28,
        teks: 'Di meja piket perpustakaan tertinggal memo bertuliskan: "Pak, mushaf saya simpan di kotak beludru ruang tahfidz agar bebas debu."',
        tanya: 'Apa isi pesan pada memo yang ditinggalkan?',
        opsi: ['Mushaf dibawa pulang ke rumah', 'Mushaf disimpan di kotak beludru ruang tahfidz', 'Mushaf diletakkan di taman'],
        jawab: 1,
        petunjuk: 'Meninggalkan memo amanah — hanya petugas Perpustakaan yang punya akses kotak beludru.',
      },
      {
        id: 'clue-4',
        lokasi: '⚽ Dekat Lapangan Kota',
        x: 32,
        z: 24,
        teks: 'Penjaga lapangan berkata: "Zaki tadi menyapu halaman dari jam 11.30 sampai Dzuhur bersama saya, dia tidak masuk ruang tahfidz."',
        tanya: 'Apa kesimpulan dari kesaksian penjaga lapangan?',
        opsi: ['Zaki tidak berada di ruang tahfidz saat itu', 'Zaki yang memindahkan mushaf', 'Lapangan sedang dikunci'],
        jawab: 0,
        petunjuk: 'Zaki sedang menyapu halaman — bukan dia yang memindahkan mushaf.',
      },
    ],
  },
  {
    id: 'infaq-subuh',
    ikon: '💝',
    judul: 'Misteri Amplop Sedekah Subuh',
    deskripsi: 'Seseorang diam-diam menaruh amplop sedekah bertuliskan "Untuk Anak Yatim" di kotak infaq masjid. Ayo cari tahu siapa sosok dermawan ini!',
    attrLabels: {
      tutupKepala: 'Ciri Kepala',
      kendaraan: 'Datang Dengan',
      hadiah: 'Bawaan',
      pesan: 'Kebiasaan',
    },
    tersangka: [
      {
        nama: 'Pak Lukman',
        ikon: '🧔',
        attrs: { tutupKepala: 'Kopiah Hitam', kendaraan: 'Sepeda Onthel', hadiah: 'Pisang & Amplop', pesan: 'Suka Senyum' },
      },
      {
        nama: 'Bu Aminah',
        ikon: '🧕',
        attrs: { tutupKepala: 'Hijab Toska', kendaraan: 'Jalan Kaki', hadiah: 'Kurma & Amplop', pesan: 'Rajin Baca Yasin' },
      },
      {
        nama: 'Kak Tariq',
        ikon: '🧑',
        attrs: { tutupKepala: 'Peci Rajut', kendaraan: 'Sepeda Onthel', hadiah: 'Air Mineral', pesan: 'Muadzin Subuh' },
      },
      {
        nama: 'Nenek Salma',
        ikon: '👵',
        attrs: { tutupKepala: 'Hijab Putih', kendaraan: 'Jalan Kaki', hadiah: 'Kue Serabi', pesan: 'Datang Jam 05.30' },
      },
    ],
    pelaku: 1,
    alasanAkhir:
      'MasyaAllah! Bu Aminah (Hijab Toska, berjalan kaki sebelum subuh sambil membawa sekotak kurma) diam-diam bersedekah dengan ikhlas tanpa ingin dipuji.',
    clues: [
      {
        id: 'is-1',
        lokasi: '🕌 Pintu Masjid Agung',
        x: 2,
        z: -24,
        teks: 'Takmir masjid menemukan sekotak kurma manis di samping amplop sedekah tepat setelah adzan Subuh berkumandang.',
        tanya: 'Apa petunjuk benda yang diletakkan bersama amplop sedekah?',
        opsi: ['Sekotak kurma manis', 'Sebuah payung merah', 'Sepuluh buku tulis'],
        jawab: 0,
        petunjuk: 'Dermawan membawa Kurma bersama amplop sedekah.',
      },
      {
        id: 'is-2',
        lokasi: '🌳 Taman Bangku Kota',
        x: 12,
        z: 10,
        teks: 'Tukang sapu pagi melihat sosok berhijab warna toska berjalan kaki pelan dari arah masjid sambil berdzikir.',
        tanya: 'Bagaimana cara sang dermawan datang ke masjid?',
        opsi: ['Naik mobil merah', 'Berjalan kaki & memakai hijab toska', 'Mengendarai sepeda motor'],
        jawab: 1,
        petunjuk: 'Datang dengan Jalan Kaki · Memakai Hijab Toska.',
      },
      {
        id: 'is-3',
        lokasi: '🏠 Blok Rumah Warga',
        x: -28,
        z: 28,
        teks: 'Tetangga bercerita: "Pak Lukman pagi ini sedang mengayuh sepeda onthel mengantar pisang ke pasar."',
        tanya: 'Mengapa Pak Lukman bukan pengirim kotak kurma di masjid?',
        opsi: ['Ia mengantar pisang ke pasar', 'Ia sedang sakit', 'Ia berada di luar kota'],
        jawab: 0,
        petunjuk: 'Pak Lukman membawa pisang naik sepeda onthel — bukan kotak kurma.',
      },
      {
        id: 'is-4',
        lokasi: '🚪 Gapura Utama',
        x: 0,
        z: 18,
        teks: 'Penjaga gapura mencatat: "Nenek Salma baru tiba di jalan utama pukul 05.30 WIB, jauh setelah adzan Subuh selesai."',
        tanya: 'Apa adab bersedekah yang diajarkan dalam kasus ini?',
        opsi: ['Memamerkannya ke semua orang', 'Bersedekah diam-diam dengan hati ikhlas karena Allah', 'Hanya memberi jika dilihat guru'],
        jawab: 1,
        petunjuk: 'Sedekah dilakukan sebelum 05.30 WIB dengan ikhlas & tersembunyi.',
      },
    ],
  },
];

export const DETEKTIF_CASE = DETEKTIF_CASES[0];
