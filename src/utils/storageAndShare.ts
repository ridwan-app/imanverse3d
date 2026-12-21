import {
  AvatarConfig,
  GradePhaseId,
  PaiPackage,
  PlayerProgress,
} from '../types/pai';

const PROGRESS_KEY = 'nusaiman_progress_v2';
const CUSTOM_PACKAGE_KEY = 'nusaiman_custom_package_v2';
const ACTIVE_FASE_KEY = 'nusaiman_active_fase_v2';

function makeStudentId(): string {
  return `stu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Ahmad',
  skin: '#f1c29b',
  outfit: 'koko_putih',
  headwear: 'peci_hitam',
  accessory: 'none',
  hairColor: '#1f2937',
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  studentId: makeStudentId(),
  avatar: DEFAULT_AVATAR,
  activePet: 'merpati',
  ownedPets: ['none', 'merpati'],
  level: 1,
  xp: 0,
  coins: 60,
  ownedItems: [
    'koko_putih',
    'gamis_sd',
    'seragam_sd',
    'peci_hitam',
    'hijab_putih',
    'none',
  ],
  kavlingOwned: ['lantai_marmer', 'pohon_kurma'],
  kavlingPlot: [{ slotIndex: 5, itemId: 'pohon_kurma', rotation: 0 }],
  completedBuildings: {},
  openedMateri: {},
  collectedBooks: [],
  helpedNpcs: [],
  claimedMissions: [],
  claimedStoryIds: [],
  arenaBest: {
    jembatan: 0,
    menara: 0,
    lari: 0,
    pasar: 0,
    detektif: 0,
  },
  history: [],
  topicErrors: {},
  moodPreset: 'siang',
  classroomCode: null,
  musicEnabled: true,
  sfxEnabled: true,
  ttsEnabled: true,
  virtualControlsEnabled: true,
};

const VALID_FASES: GradePhaseId[] = [
  'paud',
  'sd-a',
  'sd-b',
  'sd-c',
  'smp',
  'sma',
  'umum',
];

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      const fresh = { ...DEFAULT_PROGRESS, studentId: makeStudentId() };
      saveProgress(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const merged: PlayerProgress = {
      ...DEFAULT_PROGRESS,
      ...parsed,
      studentId: parsed.studentId || makeStudentId(),
      classroomCode: parsed.classroomCode === 'UMUM' ? 'UMUM' : null,
      avatar: { ...DEFAULT_AVATAR, ...(parsed.avatar || {}) },
      ownedPets: parsed.ownedPets || DEFAULT_PROGRESS.ownedPets,
      kavlingOwned: parsed.kavlingOwned || DEFAULT_PROGRESS.kavlingOwned,
      kavlingPlot: parsed.kavlingPlot || DEFAULT_PROGRESS.kavlingPlot,
      claimedStoryIds: parsed.claimedStoryIds || [],
      arenaBest: { ...DEFAULT_PROGRESS.arenaBest, ...(parsed.arenaBest || {}) },
    };
    return merged;
  } catch {
    return { ...DEFAULT_PROGRESS, studentId: makeStudentId() };
  }
}

export function saveProgress(progress: PlayerProgress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedFase(): GradePhaseId {
  try {
    const raw = localStorage.getItem(ACTIVE_FASE_KEY) as GradePhaseId;
    if (VALID_FASES.includes(raw)) return raw;
  } catch {
    // Ignore
  }
  return 'sd-b';
}

export function saveActiveFase(fase: GradePhaseId) {
  try {
    localStorage.setItem(ACTIVE_FASE_KEY, fase);
  } catch {
    // Ignore
  }
}

export function loadCustomPackage(): PaiPackage | null {
  try {
    const raw = localStorage.getItem(CUSTOM_PACKAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PaiPackage;
  } catch {
    return null;
  }
}

export function saveCustomPackage(pkg: PaiPackage | null) {
  try {
    if (!pkg) {
      localStorage.removeItem(CUSTOM_PACKAGE_KEY);
    } else {
      localStorage.setItem(CUSTOM_PACKAGE_KEY, JSON.stringify(pkg));
    }
  } catch {
    // Ignore
  }
}

export function encodePackageToHash(pkg: PaiPackage): string {
  const json = JSON.stringify(pkg);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return '#p=' + btoa(binary);
}

export function decodePackageFromHash(hash: string): PaiPackage | null {
  try {
    if (!hash || !hash.startsWith('#p=')) return null;
    const b64 = hash.slice(3);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as PaiPackage;
    if (parsed && Array.isArray(parsed.mapel) && parsed.mapel.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function addXpAndCoins(
  prev: PlayerProgress,
  xpGain: number,
  coinGain: number
): { next: PlayerProgress; leveledUp: boolean } {
  let xp = prev.xp + xpGain;
  let level = prev.level;
  let leveledUp = false;

  while (xp >= level * 100) {
    xp -= level * 100;
    level += 1;
    leveledUp = true;
  }

  return {
    next: {
      ...prev,
      level,
      xp,
      coins: prev.coins + coinGain,
    },
    leveledUp,
  };
}

export function buildCsvReport(progress: PlayerProgress, pkg: PaiPackage): string {
  const header = [
    'Nama Murid',
    'Level',
    'Paket',
    'Gedung Mapel',
    'Nilai (%)',
    'Benar',
    'Total Soal',
    'Combo Terbaik',
    'Topik Perlu Bimbingan',
    'Waktu',
  ];
  const rows = progress.history.map((h) => [
    progress.avatar.name,
    String(progress.level),
    pkg.judul,
    h.subjectName,
    String(h.score),
    String(h.correctCount),
    String(h.totalQuestions),
    String(h.bestStreak),
    h.weakTopics.join('; ') || '-',
    new Date(h.timestamp).toLocaleString('id-ID'),
  ]);
  return [header, ...rows]
    .map((cols) =>
      cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}

export function buildClassroomCsvReport(
  students: {
    name: string;
    level: number;
    buildingsDone: number;
    avgScore: number;
    bestArena: number;
    booksCount: number;
    kavlingCount: number;
    weakTopics: string[];
    lastActive: number;
  }[],
  classroomCode: string
): string {
  const header = [
    'Kode Kelas',
    'Nama Siswa',
    'Level',
    'Gedung Tuntas',
    'Rata-rata Kuis (%)',
    'Rekor Arena',
    'Kitab Hikmah',
    'Karya Kavling',
    'Materi Perlu Penguatan',
    'Aktif Terakhir',
  ];
  const rows = students.map((s) => [
    classroomCode,
    s.name,
    String(s.level),
    String(s.buildingsDone),
    String(s.avgScore),
    String(s.bestArena),
    String(s.booksCount),
    String(s.kavlingCount),
    s.weakTopics.join('; ') || '-',
    new Date(s.lastActive).toLocaleString('id-ID'),
  ]);
  return [header, ...rows]
    .map((cols) =>
      cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}

