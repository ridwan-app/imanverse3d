export type WorldId = 'madinah' | 'hijrah' | 'nusantara' | 'samudra' | 'falak';

export type QuestionType = 'pg' | 'bs' | 'isian' | 'jodoh' | 'urut';

export type GradePhaseId =
  | 'paud'
  | 'sd-a'
  | 'sd-b'
  | 'sd-c'
  | 'smp'
  | 'sma'
  | 'umum';

export type ArenaModeId =
  | 'jembatan'
  | 'menara'
  | 'lari'
  | 'pasar'
  | 'detektif';

export interface JodohPair {
  kiri: string;
  kanan: string;
}

export interface PaiQuestion {
  id: string;
  type: QuestionType;
  tp: string;
  q: string;
  arab?: string;
  latin?: string;
  opsi?: string[];
  jawab?: number;
  jawabanTeks?: string[];
  pasangan?: JodohPair[];
  urutan?: string[];
  konsep: string;
  bahas: string;
}

export interface PaiMateriItem {
  id: string;
  judul: string;
  jenis: 'teks' | 'arab' | 'video' | 'link';
  isi: string;
  arab?: string;
  latin?: string;
  arti?: string;
  url?: string;
}

export interface PaiSubjectBuilding {
  id: string;
  nama: string;
  ikon: string;
  warna: string;
  dunia: WorldId;
  waktu: number;
  jumlah: number;
  wajibMateri: boolean;
  materi: PaiMateriItem[];
  soal: PaiQuestion[];
}

export interface PaiPackage {
  id: string;
  judul: string;
  guru: string;
  jenjang: string;
  ikon: string;
  fase: GradePhaseId;
  deskripsi: string;
  mapel: PaiSubjectBuilding[];
}

export interface AvatarConfig {
  name: string;
  skin: string;
  outfit: string;
  headwear: string;
  accessory: string;
  hairColor: string;
}

export interface QuizAttemptRecord {
  id: string;
  subjectId: string;
  subjectName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  bestStreak: number;
  timestamp: number;
  weakTopics: string[];
}

export type PetId = 'none' | 'merpati' | 'unta' | 'penyu' | 'badut' | 'roket';

export type KavlingItemId =
  | 'lantai_marmer'
  | 'pohon_kurma'
  | 'lampion_ramadhan'
  | 'taman_bunga'
  | 'air_mancur_mini'
  | 'gapura_islami'
  | 'bedug_nusantara'
  | 'gazebo_ngaji'
  | 'perpustakaan_mini'
  | 'menara_masjid'
  | 'kubah_emas'
  | 'monumen_bintang';

export interface KavlingPlacedItem {
  slotIndex: number;
  itemId: KavlingItemId;
  rotation: number;
}

export type MoodPresetId = 'siang' | 'senja' | 'malam';

export type EmoteId = 'salam' | 'semangat' | 'masyaallah' | 'alhamdulillah' | 'keren';

export interface PlayerProgress {
  studentId: string;
  avatar: AvatarConfig;
  activePet: PetId;
  ownedPets: PetId[];
  level: number;
  xp: number;
  coins: number;
  ownedItems: string[];
  kavlingOwned: KavlingItemId[];
  kavlingPlot: KavlingPlacedItem[];
  completedBuildings: Record<string, number>;
  openedMateri: Record<string, boolean>;
  collectedBooks: string[];
  helpedNpcs: string[];
  claimedMissions: string[];
  claimedStoryIds: string[];
  arenaBest: Record<ArenaModeId, number>;
  history: QuizAttemptRecord[];
  topicErrors: Record<string, number>;
  moodPreset: MoodPresetId;
  classroomCode: string | null;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  ttsEnabled: boolean;
  virtualControlsEnabled: boolean;
}

export interface NpcDefinition {
  id: string;
  nama: string;
  peran: string;
  dunia: WorldId;
  x: number;
  z: number;
  outfit: string;
  headwear: string;
  skin: string;
  salam: string;
  cerita: string;
  pertanyaan: string;
  opsi: string[];
  jawab: number;
  hikmah: string;
  hadiahKoin: number;
  hadiahXp: number;
}

export type ZoneId =
  | 'karang'
  | 'kapal'
  | 'palung'
  | 'orbit'
  | 'bulan'
  | 'mars'
  | 'pesisir'
  | 'toraja'
  | 'aceh'
  | 'oasis'
  | 'bukit'
  | 'kebun';

export interface ZoneDefinition {
  id: ZoneId;
  worldId: WorldId;
  nama: string;
  ikon: string;
  deskripsi: string;
  gravity: number;
  jumpVelocity: number;
  boundRadius: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  groundColor: string;
  accentColor: string;
  swim?: boolean;
  stars?: boolean;
}

export interface WorldDefinition {
  id: WorldId;
  nama: string;
  ikon: string;
  subjudul: string;
  deskripsi: string;
  gravity: number;
  jumpVelocity: number;
  boundRadius: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  groundColor: string;
  accentColor: string;
  portalLabel: string;
  stars: boolean;
  swim?: boolean;
  dockName?: string;
}

export interface InteractableHint {
  kind:
    | 'building'
    | 'npc'
    | 'book'
    | 'wardrobe'
    | 'mission'
    | 'portal'
    | 'clue'
    | 'zone_dock'
    | 'kavling';
  id: string;
  label: string;
  sublabel?: string;
  targetWorld?: WorldId;
}

export interface ArenaLiveHud {
  mode: ArenaModeId;
  phase: 'countdown' | 'active' | 'locked' | 'crossing' | 'finished';
  countdown: number;
  roundIdx: number;
  totalRounds: number;
  score: number;
  bonusStars: number;
  timeLeft: number;
  maxTime: number;
  holdProgress: number;
  activeChoice: number | null;
  banner: { ok: boolean | null; text: string } | null;
  chaserDist: number;
  powerups: { shield: number; magnet: number; boost: number };
  tier: number;
  question: PaiQuestion | null;
  coinsEarned: number;
  xpEarned: number;
}

export interface PeerPlayerState {
  studentId: string;
  name: string;
  avatar: AvatarConfig;
  activePet: PetId;
  level: number;
  worldId: WorldId;
  zoneId?: ZoneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  moving: boolean;
  swimming: boolean;
  emote?: { id: EmoteId; text: string; expiresAt: number } | null;
}

export interface ClassroomStudentRecord {
  studentId: string;
  name: string;
  avatar: AvatarConfig;
  level: number;
  xp: number;
  coins: number;
  buildingsDone: number;
  avgScore: number;
  bestArena: number;
  booksCount: number;
  kavlingCount: number;
  weakTopics: string[];
  lastActive: number;
  online?: boolean;
}

export interface ClassroomSession {
  code: string;
  title: string;
  teacherName: string;
  fase: GradePhaseId;
  customPackage: PaiPackage | null;
  createdAt: number;
  students: Record<string, ClassroomStudentRecord>;
}

