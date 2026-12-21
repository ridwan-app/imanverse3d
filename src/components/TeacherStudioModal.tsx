import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  FileJson,
  Gamepad2,
  GraduationCap,
  KeyRound,
  LogIn,
  Plus,
  RefreshCw,
  Save,
  School,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type { User } from '../lib/firebase';
import {
  ArenaModeId,
  ClassroomSession,
  GradePhaseId,
  PaiPackage,
  PaiQuestion,
  PaiSubjectBuilding,
  PlayerProgress,
  QuestionType,
  WorldId,
} from '../types/pai';
import { PAI_PACKAGES } from '../data/paiCurriculum';
import { WORLDS } from '../data/wardrobeAndWorldData';
import {
  buildClassroomCsvReport,
  buildCsvReport,
  encodePackageToHash,
} from '../utils/storageAndShare';
import {
  ClassroomStudentAccountItem,
  createClassroomApi,
  deleteClassroomApi,
  deleteClassroomStudentApi,
  fetchClassroomApi,
  fetchClassroomStudentsApi,
  fetchMyClassroomsApi,
  saveClassroomStudentsApi,
  TeacherSessionInfo,
  updateClassroomApi,
} from '../utils/multiplayerClient';
import {
  AiDifficulty,
  AiOutputFormat,
  AiQuestionMode,
  buildAiPromptText,
  parseAiQuestionsInput,
  ParsedAiQuestionItem,
  SAMPLE_AI_ABCD_TEXT,
} from '../utils/aiQuestionParser';

interface TeacherStudioModalProps {
  activePackage: PaiPackage;
  activeFase: GradePhaseId;
  hasCustomPackage: boolean;
  progress: PlayerProgress;
  activeClassroom: ClassroomSession | null;
  authUser: User | null;
  teacherSession: TeacherSessionInfo | null;
  onOpenTeacherLogin: () => void;
  onClassroomSynced: (session: ClassroomSession) => void;
  onClassroomDeleted?: (code: string) => void;
  onSelectBuiltinFase: (fase: GradePhaseId) => void;
  onSaveCustomPackage: (pkg: PaiPackage) => void;
  onResetCustomPackage: () => void;
  onTestInArena: (
    pkg: PaiPackage,
    mode: ArenaModeId,
    focusQuestions?: PaiQuestion[]
  ) => void;
  onClose: () => void;
}

const PHASE_ORDER: GradePhaseId[] = [
  'paud',
  'sd-a',
  'sd-b',
  'sd-c',
  'smp',
  'sma',
  'umum',
];

export const TeacherStudioModal: React.FC<TeacherStudioModalProps> = ({
  activePackage,
  activeFase,
  hasCustomPackage,
  progress,
  activeClassroom,
  authUser,
  teacherSession,
  onOpenTeacherLogin,
  onClassroomSynced,
  onClassroomDeleted,
  onSelectBuiltinFase,
  onSaveCustomPackage,
  onResetCustomPackage,
  onTestInArena,
  onClose,
}) => {
  const isTeacherAuth = Boolean(teacherSession || authUser);
  const [tab, setTab] = useState<'kelas' | 'siswa' | 'materi' | 'rekap'>('kelas');
  const [materiSubTab, setMateriSubTab] = useState<'jenjang' | 'editor' | 'ai' | 'lanjutan'>('jenjang');
  const [draft, setDraft] = useState<PaiPackage>(() =>
    JSON.parse(JSON.stringify(activePackage))
  );
  const [selectedMapelIdx, setSelectedMapelIdx] = useState(0);
  const [jsonImportText, setJsonImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Classroom states (1 guru can manage many classes across grades/phases)
  const [classTitleInput, setClassTitleInput] = useState(activeClassroom?.title || '');
  const [classFaseInput, setClassFaseInput] = useState<GradePhaseId>(
    activeClassroom?.fase || activeFase
  );
  const [teacherNameInput, setTeacherNameInput] = useState(
    activeClassroom?.teacherName ||
      teacherSession?.displayName ||
      draft.guru ||
      'Ustadz/Ustadzah'
  );
  const [publishedClass, setPublishedClass] = useState<ClassroomSession | null>(
    activeClassroom
  );
  const [myClassrooms, setMyClassrooms] = useState<ClassroomSession[]>([]);
  const [publishingClass, setPublishingClass] = useState(false);
  const [showClassForm, setShowClassForm] = useState(false);
  const [editingClassCode, setEditingClassCode] = useState<string | null>(null);
  const [confirmDeleteClassCode, setConfirmDeleteClassCode] = useState<string | null>(null);
  const [deletingClassCode, setDeletingClassCode] = useState<string | null>(null);

  // Teacher-managed student login accounts
  const [studentAccounts, setStudentAccounts] = useState<ClassroomStudentAccountItem[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingStudents, setSavingStudents] = useState(false);
  const [singleStudentName, setSingleStudentName] = useState('');
  const [singleStudentUsername, setSingleStudentUsername] = useState('');
  const [singleStudentUsernameTouched, setSingleStudentUsernameTouched] = useState(false);
  const [singleStudentPassword, setSingleStudentPassword] = useState('');
  const [bulkStudentsText, setBulkStudentsText] = useState('');
  const [editingPwId, setEditingPwId] = useState<number | null>(null);
  const [editingPwValue, setEditingPwValue] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<number | null>(null);
  const [lastSavedCredentials, setLastSavedCredentials] = useState<
    Array<{ displayName: string; username: string; password: string }>
  >([]);
  const [copiedStudentList, setCopiedStudentList] = useState(false);

  const suggestStudentUsername = (rawName: string): string =>
    rawName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 28);

  useEffect(() => {
    if (teacherSession?.displayName && !activeClassroom) {
      setTeacherNameInput(teacherSession.displayName);
    }
  }, [teacherSession?.displayName, activeClassroom]);

  useEffect(() => {
    if (!isTeacherAuth) {
      setMyClassrooms([]);
      setStudentAccounts([]);
      return;
    }
    let cancelled = false;
    fetchMyClassroomsApi()
      .then((res) => {
        if (!cancelled && res.ok && Array.isArray(res.classrooms)) {
          setMyClassrooms(res.classrooms);
          if (!publishedClass && res.classrooms.length > 0) {
            const first = res.classrooms[0];
            setPublishedClass(first);
            setClassTitleInput(first.title);
            setClassFaseInput(first.fase);
            setTeacherNameInput(first.teacherName);
          } else if (res.classrooms.length === 0) {
            setShowClassForm(true);
            setEditingClassCode(null);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTeacherAuth, teacherSession?.id]);

  const activeTeacherClassCode = publishedClass?.code || '';

  useEffect(() => {
    if (!isTeacherAuth || !activeTeacherClassCode || tab !== 'siswa') {
      return;
    }
    let cancelled = false;
    setLoadingStudents(true);
    fetchClassroomStudentsApi(activeTeacherClassCode)
      .then((res) => {
        if (!cancelled && res.ok && Array.isArray(res.accounts)) {
          setStudentAccounts(res.accounts);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingStudents(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isTeacherAuth, activeTeacherClassCode, tab]);

  const syncEditorToClassroom = (cls: ClassroomSession) => {
    const sourcePkg = cls.customPackage ?? PAI_PACKAGES[cls.fase];
    const cloned: PaiPackage = JSON.parse(JSON.stringify(sourcePkg));
    setDraft(cloned);
    setSelectedMapelIdx(0);
    setAiJenjang(cloned.jenjang);
    setAiTopik(cloned.mapel[0]?.nama || '');
    setAiTargetBuildingIdx(0);
  };

  const selectSavedClassroom = (cls: ClassroomSession) => {
    setPublishedClass(cls);
    setClassTitleInput(cls.title);
    setClassFaseInput(cls.fase);
    setTeacherNameInput(cls.teacherName);
    setLastSavedCredentials([]);
    setShowClassForm(false);
    setEditingClassCode(null);
    setConfirmDeleteClassCode(null);
    syncEditorToClassroom(cls);
    onClassroomSynced(cls);
  };

  const openNewClassForm = () => {
    setEditingClassCode(null);
    setConfirmDeleteClassCode(null);
    setClassTitleInput('');
    setClassFaseInput(activeFase);
    setTeacherNameInput(teacherSession?.displayName || teacherNameInput || 'Guru PAI');
    setShowClassForm(true);
  };

  const openEditClassForm = (cls: ClassroomSession) => {
    selectSavedClassroom(cls);
    setEditingClassCode(cls.code);
    setConfirmDeleteClassCode(null);
    setClassTitleInput(cls.title);
    setClassFaseInput(cls.fase);
    setTeacherNameInput(cls.teacherName);
    setShowClassForm(true);
  };

  // AI Generator & Smart Paste states
  const [aiJenjang, setAiJenjang] = useState<string>(draft.jenjang);
  const [aiTopik, setAiTopik] = useState<string>(
    draft.mapel[0]?.nama || 'Akhlak Mulia & Ibadah Harian'
  );
  const [aiCount, setAiCount] = useState<number>(8);
  const [aiFormat, setAiFormat] = useState<AiOutputFormat>('abcd');
  const [aiMode, setAiMode] = useState<AiQuestionMode>('arena');
  const [aiDiff, setAiDiff] = useState<AiDifficulty>('sedang');
  const [aiArab, setAiArab] = useState<boolean>(true);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [aiRawPaste, setAiRawPaste] = useState<string>('');
  const [parsedItems, setParsedItems] = useState<ParsedAiQuestionItem[]>([]);
  const [parsedFormatLabel, setParsedFormatLabel] = useState<'json' | 'abcd' | 'empty'>('empty');
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [aiTargetMode, setAiTargetMode] = useState<'existing' | 'new'>('existing');
  const [aiTargetBuildingIdx, setAiTargetBuildingIdx] = useState<number>(0);
  const [aiInsertAction, setAiInsertAction] = useState<'append' | 'replace'>('append');
  const [aiNewBuildingName, setAiNewBuildingName] = useState<string>('Gedung Kuis AI');
  const [aiNewBuildingWorld, setAiNewBuildingWorld] = useState<WorldId>('madinah');

  // Remix Built-in Bank Picker in Editor
  const [showRemixPicker, setShowRemixPicker] = useState(false);
  const [remixFase, setRemixFase] = useState<GradePhaseId>(activeFase);
  const [remixBuildingIdx, setRemixBuildingIdx] = useState(0);

  const curMapel: PaiSubjectBuilding | undefined = draft.mapel[selectedMapelIdx];

  const generatedPrompt = useMemo(
    () =>
      buildAiPromptText({
        jenjangLabel: aiJenjang,
        topik: aiTopik,
        jumlahSoal: aiCount,
        outputFormat: aiFormat,
        questionMode: aiMode,
        difficulty: aiDiff,
        includeArab: aiArab,
      }),
    [aiJenjang, aiTopik, aiCount, aiFormat, aiMode, aiDiff, aiArab]
  );

  // Auto-parse when pasted text changes
  useEffect(() => {
    const res = parseAiQuestionsInput(aiRawPaste);
    setParsedItems(res.items);
    setParsedFormatLabel(res.detectedFormat);
    setParseErrors(res.errors);
  }, [aiRawPaste]);

  const flashMsg = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const updateMapel = (updater: (m: PaiSubjectBuilding) => PaiSubjectBuilding) => {
    setDraft((prev) => ({
      ...prev,
      mapel: prev.mapel.map((m, idx) =>
        idx === selectedMapelIdx ? updater(m) : m
      ),
    }));
  };

  const handleAddBuilding = () => {
    const newB: PaiSubjectBuilding = {
      id: `custom-${Date.now()}`,
      nama: 'Gedung PAI Baru',
      ikon: '🕌',
      warna: '#22c55e',
      dunia: 'madinah',
      waktu: 240,
      jumlah: 5,
      wajibMateri: false,
      materi: [
        {
          id: `mat-${Date.now()}`,
          judul: 'Ringkasan Materi',
          jenis: 'teks',
          isi: 'Tulis ringkasan materi PAI di sini.',
        },
      ],
      soal: [
        {
          id: `q-${Date.now()}`,
          type: 'pg',
          tp: 'Topik Baru',
          q: 'Rukun Islam berjumlah berapa perkara?',
          opsi: ['4 perkara', '5 perkara', '6 perkara', '7 perkara'],
          jawab: 1,
          konsep: 'Syahadat, Shalat, Zakat, Puasa, Haji.',
          bahas: 'Rukun Islam terdiri dari 5 perkara.',
        },
      ],
    };
    setDraft((prev) => {
      const next = { ...prev, mapel: [...prev.mapel, newB] };
      setSelectedMapelIdx(next.mapel.length - 1);
      return next;
    });
  };

  const handleAddQuestion = (type: QuestionType) => {
    if (!curMapel) return;
    const base: PaiQuestion = {
      id: `q-${Date.now()}`,
      type,
      tp: curMapel.nama,
      q:
        type === 'bs'
          ? 'Shalat Subuh berjumlah 2 rakaat.'
          : type === 'isian'
          ? 'Kitab suci umat Islam adalah ...'
          : type === 'jodoh'
          ? 'Pasangkan istilah dengan artinya!'
          : type === 'urut'
          ? 'Urutkan langkah berikut!'
          : 'Pertanyaan pilihan ganda baru...',
      opsi:
        type === 'bs'
          ? ['Benar', 'Salah']
          : type === 'pg'
          ? ['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D']
          : undefined,
      jawab: type === 'pg' || type === 'bs' ? 0 : undefined,
      jawabanTeks: type === 'isian' ? ['al-quran', 'alquran'] : undefined,
      pasangan:
        type === 'jodoh'
          ? [
              { kiri: 'Istilah 1', kanan: 'Arti 1' },
              { kiri: 'Istilah 2', kanan: 'Arti 2' },
            ]
          : undefined,
      urutan: type === 'urut' ? ['Langkah 1', 'Langkah 2', 'Langkah 3'] : undefined,
      konsep: 'Petunjuk singkat konsep.',
      bahas: 'Pembahasan jawaban benar.',
    };
    updateMapel((m) => {
      const nextSoal = [...m.soal, base];
      return {
        ...m,
        jumlah: Math.max(m.jumlah, nextSoal.length),
        soal: nextSoal,
      };
    });
  };

  const handleRemixQuestion = (q: PaiQuestion) => {
    if (!curMapel) return;
    const cloned: PaiQuestion = {
      ...JSON.parse(JSON.stringify(q)),
      id: `rmx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    updateMapel((m) => {
      const nextSoal = [...m.soal, cloned];
      return {
        ...m,
        jumlah: Math.max(m.jumlah, nextSoal.length),
        soal: nextSoal,
      };
    });
    flashMsg('Soal disalin ke gedung aktif! Jangan lupa klik "Terapkan ke 3D".');
  };

  const handleSaveDraft = () => {
    onSaveCustomPackage(draft);
    flashMsg('Paket kustom aktif di Dunia 3D & Arena!');
  };

  const handleCopyPrompt = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(generatedPrompt).catch(() => {});
    }
    setCopiedPrompt(true);
    flashMsg('Prompt AI disalin! Tempel di Gemini / ChatGPT / AI pilihan Anda.');
    setTimeout(() => setCopiedPrompt(false), 3000);
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        flashMsg('Silakan tekan Ctrl+V / Tempel langsung di kotak teks.');
        return;
      }
      const txt = await navigator.clipboard.readText();
      if (txt) {
        setAiRawPaste(txt);
        flashMsg('Teks dari clipboard ditempel & diproses.');
      } else {
        flashMsg('Clipboard kosong.');
      }
    } catch {
      flashMsg('Izin clipboard dibatasi browser, silakan tempel manual (Ctrl+V).');
    }
  };

  const buildUpdatedPackageFromAi = (): {
    nextPkg: PaiPackage;
    insertedQuestions: PaiQuestion[];
  } | null => {
    if (parsedItems.length === 0) return null;
    const freshQuestions: PaiQuestion[] = parsedItems.map((item, idx) => ({
      ...JSON.parse(JSON.stringify(item.question)),
      id: `ai-${Date.now().toString(36)}-${idx}`,
    }));

    const nextPkg: PaiPackage = JSON.parse(JSON.stringify(draft));
    if (aiTargetMode === 'new' || nextPkg.mapel.length === 0) {
      const newBuilding: PaiSubjectBuilding = {
        id: `ai-bldg-${Date.now().toString(36)}`,
        nama: aiNewBuildingName.trim() || aiTopik.trim() || 'Gedung Kuis AI',
        ikon: '✨',
        warna: '#0ea5e9',
        dunia: aiNewBuildingWorld,
        waktu: Math.max(180, freshQuestions.length * 30),
        jumlah: freshQuestions.length,
        wajibMateri: false,
        materi: [
          {
            id: `ai-mat-${Date.now().toString(36)}`,
            judul: `Ringkasan: ${aiTopik.trim() || 'Materi PAI'}`,
            jenis: 'teks',
            isi: `Paket soal buatan guru untuk topik ${aiTopik.trim() || 'PAI'}. Pelajari pembahasan setiap soal untuk memperdalam pemahaman.`,
          },
        ],
        soal: freshQuestions,
      };
      nextPkg.mapel.push(newBuilding);
      setSelectedMapelIdx(nextPkg.mapel.length - 1);
      setAiTargetMode('existing');
      setAiTargetBuildingIdx(nextPkg.mapel.length - 1);
    } else {
      const safeIdx = Math.min(aiTargetBuildingIdx, nextPkg.mapel.length - 1);
      const target = nextPkg.mapel[safeIdx];
      const mergedSoal =
        aiInsertAction === 'replace'
          ? freshQuestions
          : [...target.soal, ...freshQuestions];
      nextPkg.mapel[safeIdx] = {
        ...target,
        jumlah: mergedSoal.length,
        waktu: Math.max(target.waktu, mergedSoal.length * 25),
        soal: mergedSoal,
      };
      setSelectedMapelIdx(safeIdx);
    }

    return { nextPkg, insertedQuestions: freshQuestions };
  };

  const handleApplyAiToWorld = () => {
    const built = buildUpdatedPackageFromAi();
    if (!built) {
      flashMsg('Belum ada soal valid untuk disimpan.');
      return;
    }
    setDraft(built.nextPkg);
    onSaveCustomPackage(built.nextPkg);
    flashMsg(
      `${built.insertedQuestions.length} soal berhasil masuk ke Gedung & Arena 3D!`
    );
  };

  const handleSaveAndTestArena = (mode: ArenaModeId) => {
    const built = buildUpdatedPackageFromAi();
    if (!built) {
      flashMsg('Tempel soal dari AI terlebih dahulu.');
      return;
    }
    const arenaFocus = built.insertedQuestions.filter(
      (q) => (q.type === 'pg' || q.type === 'bs') && q.opsi && q.opsi.length >= 2
    );
    if (arenaFocus.length === 0) {
      flashMsg(
        'Soal yang ditempel bukan tipe PG/B-S. Gunakan tipe PG atau B/S untuk Arena 3D.'
      );
      return;
    }
    setDraft(built.nextPkg);
    onTestInArena(built.nextPkg, mode, arenaFocus);
  };

  const updateParsedItem = (
    idx: number,
    updater: (q: PaiQuestion) => PaiQuestion
  ) => {
    setParsedItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextQ = updater(item.question);
        const arenaCompatible =
          (nextQ.type === 'pg' || nextQ.type === 'bs') &&
          Array.isArray(nextQ.opsi) &&
          nextQ.opsi.length >= 2 &&
          nextQ.opsi.length <= 4 &&
          typeof nextQ.jawab === 'number' &&
          nextQ.jawab >= 0 &&
          nextQ.jawab < nextQ.opsi.length;
        return { ...item, question: nextQ, arenaCompatible };
      })
    );
  };

  const handleCopyShareLink = () => {
    const hash = encodePackageToHash(draft);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    if (navigator.clipboard) navigator.clipboard.writeText(fullUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.id || 'paket-pai'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonImportText) as PaiPackage;
      if (!parsed.judul || !Array.isArray(parsed.mapel) || parsed.mapel.length === 0) {
        flashMsg('Format JSON paket tidak valid.');
        return;
      }
      setDraft(parsed);
      setSelectedMapelIdx(0);
      onSaveCustomPackage(parsed);
      setJsonImportText('');
      flashMsg('Paket JSON aktif di Dunia 3D!');
    } catch {
      flashMsg('Gagal membaca JSON.');
    }
  };

  const handleDownloadCsv = () => {
    const csv = buildCsvReport(progress, activePackage);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-pai-${progress.avatar.name.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePublishClassroom = async () => {
    if (!isTeacherAuth) {
      flashMsg('Silakan masuk dengan akun Guru terlebih dahulu.');
      return;
    }
    const cleanTitle = classTitleInput.trim();
    if (!cleanTitle) {
      flashMsg('Isi nama kelas terlebih dahulu (contoh: PAI Kelas 1-2).');
      return;
    }

    const existingEditing = editingClassCode
      ? myClassrooms.find((item) => item.code === editingClassCode)
      : null;

    const targetFase = classFaseInput || activeFase;
    const customPkg =
      existingEditing && existingEditing.fase === targetFase
        ? existingEditing.customPackage ?? null
        : null;
    const teacherName =
      teacherNameInput.trim() || teacherSession?.displayName || 'Guru PAI';

    setPublishingClass(true);
    try {
      if (editingClassCode) {
        const res = await updateClassroomApi(editingClassCode, {
          title: cleanTitle,
          teacherName,
          fase: targetFase,
          customPackage: customPkg,
        });
        if (res.ok && res.classroom) {
          const cls = res.classroom;
          const prevCode = res.previousCode || editingClassCode;
          setPublishedClass(cls);
          setClassTitleInput(cls.title);
          setClassFaseInput(cls.fase);
          setMyClassrooms((prev) =>
            prev.map((item) => (item.code === prevCode ? cls : item))
          );
          setShowClassForm(false);
          setEditingClassCode(null);
          syncEditorToClassroom(cls);
          onClassroomSynced(cls);
          flashMsg(`Perubahan kelas "${cls.title}" tersimpan.`);
        } else {
          flashMsg(res.error || 'Gagal menyimpan perubahan kelas.');
        }
      } else {
        const res = await createClassroomApi({
          title: cleanTitle,
          teacherName,
          fase: targetFase,
          customPackage: customPkg,
        });
        if (res.ok && res.classroom) {
          const cls = res.classroom;
          setPublishedClass(cls);
          setClassTitleInput(cls.title);
          setClassFaseInput(cls.fase);
          setMyClassrooms((prev) => [
            cls,
            ...prev.filter((item) => item.code !== cls.code),
          ]);
          setShowClassForm(false);
          setEditingClassCode(null);
          syncEditorToClassroom(cls);
          onClassroomSynced(cls);
          flashMsg(`Kelas baru "${cls.title}" berhasil dibuat!`);
        } else {
          flashMsg(res.error || 'Gagal menyimpan kelas.');
        }
      }
    } catch {
      flashMsg('Gagal terhubung ke server kelas.');
    } finally {
      setPublishingClass(false);
    }
  };

  const handleDeleteClassroom = async (cls: ClassroomSession) => {
    if (!isTeacherAuth) return;
    setDeletingClassCode(cls.code);
    try {
      const res = await deleteClassroomApi(cls.code);
      if (res.ok) {
        const remaining = myClassrooms.filter((item) => item.code !== cls.code);
        setMyClassrooms(remaining);
        setConfirmDeleteClassCode(null);
        if (editingClassCode === cls.code) {
          setEditingClassCode(null);
          setShowClassForm(false);
        }
        onClassroomDeleted?.(cls.code);
        if (publishedClass?.code === cls.code) {
          if (remaining.length > 0) {
            selectSavedClassroom(remaining[0]);
          } else {
            setPublishedClass(null);
            setStudentAccounts([]);
            setClassTitleInput('');
            setClassFaseInput(activeFase);
            setShowClassForm(true);
          }
        }
        flashMsg(`Kelas "${cls.title}" berhasil dihapus.`);
      } else {
        flashMsg(res.error || 'Gagal menghapus kelas.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server kelas.');
    } finally {
      setDeletingClassCode(null);
    }
  };

  const handleSaveMaterialToClass = async () => {
    if (!isTeacherAuth || !publishedClass) {
      flashMsg('Pilih atau buat kelas terlebih dahulu di tab 1. Kelas.');
      return;
    }
    setPublishingClass(true);
    try {
      const isBuiltinDefault = draft.id === PAI_PACKAGES[draft.fase || publishedClass.fase].id;
      const res = await createClassroomApi({
        code: publishedClass.code,
        title: publishedClass.title,
        teacherName: publishedClass.teacherName,
        fase: draft.fase || publishedClass.fase,
        customPackage: isBuiltinDefault && !hasCustomPackage ? null : draft,
      });
      if (res.ok && res.classroom) {
        const cls = res.classroom;
        setPublishedClass(cls);
        setMyClassrooms((prev) =>
          prev.map((item) => (item.code === cls.code ? cls : item))
        );
        onClassroomSynced(cls);
        flashMsg(`Materi & soal tersimpan ke "${cls.title}"!`);
      } else {
        flashMsg(res.error || 'Gagal menyimpan materi ke kelas.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server kelas.');
    } finally {
      setPublishingClass(false);
    }
  };

  const handleRefreshClassroom = async () => {
    const targetCode = (publishedClass?.code || '').trim().toUpperCase();
    if (!targetCode || targetCode === 'UMUM') return;
    setPublishingClass(true);
    try {
      const res = await fetchClassroomApi(targetCode);
      if (res.ok && res.classroom) {
        setPublishedClass(res.classroom);
        setMyClassrooms((prev) =>
          prev.map((item) => (item.code === res.classroom!.code ? res.classroom! : item))
        );
        onClassroomSynced(res.classroom);
        flashMsg(`Rekap nilai "${res.classroom.title}" diperbarui.`);
      } else {
        flashMsg(res.error || 'Kelas belum ditemukan di server.');
      }
    } catch {
      flashMsg('Gagal menyegarkan data kelas.');
    } finally {
      setPublishingClass(false);
    }
  };

  const parsedBulkStudents = useMemo(() => {
    const rows: Array<{ displayName: string; username: string; password: string }> = [];
    const seen = new Set<string>();
    const lines = bulkStudentsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    for (const line of lines) {
      const parts = line
        .split(/\t|\||;|,/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length < 2) continue;

      let displayName = '';
      let username = '';
      let password = '';
      if (parts.length === 2) {
        displayName = parts[0];
        username = suggestStudentUsername(parts[0]);
        password = parts[1];
      } else {
        displayName = parts[0];
        username = suggestStudentUsername(parts[1] || parts[0]);
        password = parts[2];
      }

      if (!displayName || username.length < 2 || password.length < 4) continue;
      if (seen.has(username)) continue;
      seen.add(username);
      rows.push({ displayName: displayName.slice(0, 48), username, password: password.slice(0, 64) });
    }
    return rows;
  }, [bulkStudentsText]);

  const handleRefreshStudentAccounts = async () => {
    if (!isTeacherAuth || !publishedClass) return;
    setLoadingStudents(true);
    try {
      const res = await fetchClassroomStudentsApi(publishedClass.code);
      if (res.ok && Array.isArray(res.accounts)) {
        setStudentAccounts(res.accounts);
        flashMsg(`Daftar akun siswa "${publishedClass.title}" diperbarui.`);
      } else {
        flashMsg(res.error || 'Gagal memuat akun siswa.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server.');
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleSaveSingleStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTeacherAuth) {
      flashMsg('Masuk dengan akun Guru terlebih dahulu.');
      return;
    }
    if (!publishedClass) {
      flashMsg('Buat atau pilih kelas terlebih dahulu.');
      return;
    }
    const displayName = singleStudentName.trim();
    const username = suggestStudentUsername(singleStudentUsername || displayName);
    const password = singleStudentPassword.trim();
    if (!displayName || username.length < 2 || password.length < 4) {
      flashMsg('Isi nama siswa, username (min 2 huruf/angka), dan password (min 4 karakter).');
      return;
    }
    setSavingStudents(true);
    try {
      const res = await saveClassroomStudentsApi(publishedClass.code, [
        { displayName, username, password },
      ]);
      if (res.ok && Array.isArray(res.accounts)) {
        setStudentAccounts(res.accounts);
        setLastSavedCredentials((prev) => [
          { displayName, username, password },
          ...prev.filter((item) => item.username !== username),
        ]);
        setSingleStudentName('');
        setSingleStudentUsername('');
        setSingleStudentUsernameTouched(false);
        setSingleStudentPassword('');
        flashMsg(`Akun siswa "${displayName}" (${username}) tersimpan!`);
      } else {
        flashMsg(res.error || 'Gagal menyimpan akun siswa.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server.');
    } finally {
      setSavingStudents(false);
    }
  };

  const handleSaveBulkStudents = async () => {
    if (!isTeacherAuth) {
      flashMsg('Masuk dengan akun Guru terlebih dahulu.');
      return;
    }
    if (!publishedClass) {
      flashMsg('Buat atau pilih kelas terlebih dahulu.');
      return;
    }
    if (parsedBulkStudents.length === 0) {
      flashMsg('Format belum sesuai. Gunakan contoh: Ahmad Fauzi | 1234');
      return;
    }
    setSavingStudents(true);
    try {
      const res = await saveClassroomStudentsApi(publishedClass.code, parsedBulkStudents);
      if (res.ok && Array.isArray(res.accounts)) {
        setStudentAccounts(res.accounts);
        setLastSavedCredentials((prev) => {
          const map = new Map(prev.map((item) => [item.username, item]));
          for (const row of parsedBulkStudents) {
            map.set(row.username, row);
          }
          return Array.from(map.values());
        });
        setBulkStudentsText('');
        flashMsg(`${res.savedCount ?? parsedBulkStudents.length} akun siswa berhasil disimpan!`);
      } else {
        flashMsg(res.error || 'Gagal mengimpor daftar siswa.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server.');
    } finally {
      setSavingStudents(false);
    }
  };

  const handleResetStudentPassword = async (account: ClassroomStudentAccountItem) => {
    if (!publishedClass) return;
    const nextPw = editingPwValue.trim();
    if (nextPw.length < 4) {
      flashMsg('Password baru minimal 4 karakter.');
      return;
    }
    setSavingStudents(true);
    try {
      const res = await saveClassroomStudentsApi(publishedClass.code, [
        {
          displayName: account.displayName,
          username: account.username,
          password: nextPw,
        },
      ]);
      if (res.ok && Array.isArray(res.accounts)) {
        setStudentAccounts(res.accounts);
        setLastSavedCredentials((prev) => [
          { displayName: account.displayName, username: account.username, password: nextPw },
          ...prev.filter((item) => item.username !== account.username),
        ]);
        setEditingPwId(null);
        setEditingPwValue('');
        flashMsg(`Password untuk ${account.displayName} diperbarui.`);
      } else {
        flashMsg(res.error || 'Gagal memperbarui password.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server.');
    } finally {
      setSavingStudents(false);
    }
  };

  const handleDeleteStudentAccount = async (account: ClassroomStudentAccountItem) => {
    if (!publishedClass) return;
    setSavingStudents(true);
    try {
      const res = await deleteClassroomStudentApi(publishedClass.code, account.id);
      if (res.ok) {
        setStudentAccounts((prev) => prev.filter((item) => item.id !== account.id));
        setLastSavedCredentials((prev) =>
          prev.filter((item) => item.username !== account.username)
        );
        setConfirmDeleteStudentId(null);
        flashMsg(`Akun ${account.displayName} dihapus.`);
      } else {
        flashMsg(res.error || 'Gagal menghapus akun siswa.');
      }
    } catch {
      flashMsg('Gagal terhubung ke server.');
    } finally {
      setSavingStudents(false);
    }
  };

  const handleCopyStudentCredentials = () => {
    if (!publishedClass) return;
    const appUrl = `${window.location.origin}${window.location.pathname}`;
    const credMap = new Map(lastSavedCredentials.map((c) => [c.username, c.password]));
    const lines = [
      `Login Siswa ImanVerse 3D`,
      `Kelas: ${publishedClass.title}`,
      `Cara Masuk: Buka tautan lalu klik Masuk menggunakan Username & Password`,
      `Tautan: ${appUrl}`,
      '',
      ...studentAccounts.map((acc, idx) => {
        const pw = credMap.get(acc.username);
        return pw
          ? `${idx + 1}. ${acc.displayName} | Username: ${acc.username} | Password: ${pw}`
          : `${idx + 1}. ${acc.displayName} | Username: ${acc.username}`;
      }),
    ];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopiedStudentList(true);
    setTimeout(() => setCopiedStudentList(false), 3000);
  };

  const handleDownloadClassCsv = () => {
    if (!publishedClass) return;
    const list = Object.values(publishedClass.students);
    const csv = buildClassroomCsvReport(list, publishedClass.code);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-kelas-${publishedClass.code.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const avgScore =
    progress.history.length > 0
      ? Math.round(
          progress.history.reduce((acc, h) => acc + h.score, 0) / progress.history.length
        )
      : 0;

  const arenaReadyCount = parsedItems.filter((p) => p.arenaCompatible).length;
  const remixSourcePkg = PAI_PACKAGES[remixFase];
  const remixSourceMapel =
    remixSourcePkg.mapel[Math.min(remixBuildingIdx, remixSourcePkg.mapel.length - 1)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e24]/85 p-2.5 sm:p-5">
      <div className="w-full max-w-5xl rounded-3xl border-2 border-[#3d4687] bg-[#1f2550] text-white shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3d4687] bg-[#14183a] px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#fbbf24] shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-white font-display">
              Studio Guru
            </h2>
          </div>

          <div className="flex items-center gap-2 max-w-full">
            <div className="flex items-center gap-1 rounded-xl bg-[#2a3166] p-1 overflow-x-auto">
              {(
                [
                  ['kelas', '1. Kelas'],
                  ['siswa', '2. Siswa'],
                  ['materi', '3. Materi & Soal'],
                  ['rekap', '4. Nilai'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    tab === id
                      ? 'bg-[#fbbf24] text-[#14183a]'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              className="rounded-xl bg-[#2a3166] border border-[#3d4687] p-2 text-slate-200 hover:bg-[#3d4687] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="bg-[#14532d] border-b border-[#22c55e] px-6 py-2 text-xs font-extrabold text-emerald-200">
            ✓ {statusMsg}
          </div>
        )}

        {/* TAB 3: MATERI & SOAL (UNIFIED SUB-SWITCHER) */}
        {tab === 'materi' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#3d4687] bg-[#14183a]/70 px-4 sm:px-6 py-2.5 shrink-0">
              <div className="flex items-center gap-1 rounded-xl bg-[#1f2550] border border-[#3d4687] p-1 overflow-x-auto">
                {(
                  [
                    ['jenjang', 'Jenjang Bawaan'],
                    ['editor', 'Edit Soal'],
                    ['ai', 'Generator AI'],
                    ['lanjutan', 'Impor / Ekspor'],
                  ] as const
                ).map(([sid, slabel]) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setMateriSubTab(sid)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                      materiSubTab === sid
                        ? 'bg-[#38bdf8] text-[#0f172a]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {slabel}
                  </button>
                ))}
              </div>

              {publishedClass && isTeacherAuth && (
                <button
                  type="button"
                  disabled={publishingClass}
                  onClick={handleSaveMaterialToClass}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#22c55e] border-b-2 border-[#15803d] px-3.5 py-1.5 text-xs font-extrabold text-[#14183a] active:translate-y-[1px] cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {publishingClass
                      ? 'Menyimpan...'
                      : `Simpan ke ${publishedClass.title}`}
                  </span>
                </button>
              )}
            </div>

        {/* SUBTAB: JENJANG BAWAAN */}
        {materiSubTab === 'jenjang' && (
          <div className="p-5 overflow-y-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {PHASE_ORDER.map((fId) => {
                const pkg = PAI_PACKAGES[fId];
                const isSelected = !hasCustomPackage && activeFase === fId;
                const totalQ = pkg.mapel.reduce((s, m) => s + m.soal.length, 0);
                return (
                  <button
                    key={fId}
                    onClick={() => {
                      onSelectBuiltinFase(fId);
                      const cloned: PaiPackage = JSON.parse(JSON.stringify(pkg));
                      setDraft(cloned);
                      setSelectedMapelIdx(0);
                      setAiJenjang(pkg.jenjang);
                      setAiTopik(cloned.mapel[0]?.nama || '');
                      setAiTargetBuildingIdx(0);
                      flashMsg(`Jenjang aktif: ${pkg.jenjang}`);
                    }}
                    className={`text-left rounded-2xl border-2 border-b-4 p-4 transition-transform flex flex-col justify-between gap-3 active:translate-y-[2px] cursor-pointer ${
                      isSelected
                        ? 'border-[#22c55e] bg-[#14532d]/45'
                        : 'border-[#3d4687] bg-[#2a3166] hover:border-[#fbbf24]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-3xl leading-none">{pkg.ikon}</span>
                      {isSelected && (
                        <span className="text-xs font-extrabold text-[#22c55e]">● Aktif</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-[#fbbf24]">{pkg.jenjang}</div>
                      <h4 className="text-sm font-extrabold text-white mt-0.5 font-display">
                        {pkg.judul}
                      </h4>
                    </div>
                    <div className="text-xs font-bold text-slate-300 font-mono-num">
                      🏛️ {pkg.mapel.length} gedung · ❓ {totalQ} soal
                    </div>
                  </button>
                );
              })}
            </div>

            {hasCustomPackage && (
              <div className="rounded-2xl border-2 border-[#fbbf24] bg-[#78350f]/40 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-extrabold text-[#fbbf24]">Paket Kustom Aktif</div>
                  <div className="text-sm font-extrabold text-white">{activePackage.judul}</div>
                </div>
                <button
                  onClick={() => {
                    onResetCustomPackage();
                    setDraft(JSON.parse(JSON.stringify(PAI_PACKAGES[activeFase])));
                    flashMsg('Kembali ke paket bawaan.');
                  }}
                  className="rounded-xl bg-[#2a3166] border border-[#3d4687] px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  Pakai Bawaan
                </button>
              </div>
            )}
          </div>
        )}

        {/* SUBTAB: GENERATOR PROMPT AI & SMART PASTE (ABCD + JSON) */}
        {materiSubTab === 'ai' && (
          <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
            {/* Step 1: Prompt Builder */}
            <div className="rounded-2xl border-2 border-[#38bdf8]/60 bg-[#14183a] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#38bdf8] font-extrabold text-sm">
                  <Wand2 className="w-5 h-5 shrink-0" />
                  <span>Langkah 1 · Rancang &amp; Salin Prompt AI (Gemini / ChatGPT / AI Lain)</span>
                </div>
                <span className="rounded-lg bg-[#1f2550] border border-[#3d4687] px-2.5 py-1 text-[11px] font-bold text-slate-300">
                  Otomatis sesuai format ImanVerse 3D
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                    Jenjang Sasaran
                  </label>
                  <select
                    value={aiJenjang}
                    onChange={(e) => setAiJenjang(e.target.value)}
                    className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white"
                  >
                    {PHASE_ORDER.map((fId) => (
                      <option key={fId} value={PAI_PACKAGES[fId].jenjang}>
                        {PAI_PACKAGES[fId].ikon} {PAI_PACKAGES[fId].jenjang}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                    Topik / Materi / KD
                  </label>
                  <input
                    type="text"
                    value={aiTopik}
                    onChange={(e) => setAiTopik(e.target.value)}
                    placeholder="Contoh: Hijrah ke Madinah, Tajwid Nun Sukun"
                    className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Jumlah Soal
                    </label>
                    <select
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value))}
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-2.5 py-2 text-xs font-bold text-white"
                    >
                      {[5, 8, 10, 12, 15, 20].map((n) => (
                        <option key={n} value={n}>
                          {n} soal
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                      Kesulitan
                    </label>
                    <select
                      value={aiDiff}
                      onChange={(e) => setAiDiff(e.target.value as AiDifficulty)}
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-2.5 py-2 text-xs font-bold text-white"
                    >
                      <option value="mudah">Mudah</option>
                      <option value="sedang">Sedang</option>
                      <option value="hots">HOTS</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                    Format Jawaban AI
                  </label>
                  <select
                    value={aiFormat}
                    onChange={(e) => setAiFormat(e.target.value as AiOutputFormat)}
                    className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="abcd">📝 Teks Biasa A/B/C/D (Mudah Dibaca)</option>
                    <option value="json">🧩 JSON Terstruktur (5 Tipe Soal)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                    Jenis Soal
                  </label>
                  <select
                    value={aiMode}
                    onChange={(e) => setAiMode(e.target.value as AiQuestionMode)}
                    className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="arena">🎮 PG + B/S (100% Siap Arena 3D)</option>
                    <option value="pg_only">🅰️ PG A–D Saja (Siap Arena 3D)</option>
                    <option value="lengkap">📚 Campur Lengkap</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2 rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiArab}
                      onChange={(e) => setAiArab(e.target.checked)}
                      className="accent-[#fbbf24]"
                    />
                    <span>Sertakan Dalil Arab</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <textarea
                  readOnly
                  rows={5}
                  value={generatedPrompt}
                  className="w-full rounded-xl border border-[#3d4687] bg-[#0f122d] p-3 text-[11px] leading-relaxed text-sky-200 font-mono-num"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-bold text-slate-300">
                    Salin prompt di atas → tempel ke Gemini / ChatGPT / AI lain → salin balasannya ke Langkah 2.
                  </span>
                  <button
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#38bdf8] border-b-4 border-[#0284c7] px-4 py-2 text-xs font-extrabold text-[#0b0e24] active:translate-y-[2px] cursor-pointer"
                  >
                    {copiedPrompt ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedPrompt ? 'Prompt Tersalin!' : 'Salin Prompt AI'}
                  </button>
                </div>
              </div>
            </div>

            {/* Step 2: Smart Paste Box */}
            <div className="rounded-2xl border-2 border-[#22c55e]/70 bg-[#14183a] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#22c55e] font-extrabold text-sm">
                  <ClipboardPaste className="w-5 h-5 shrink-0" />
                  <span>Langkah 2 · Tempel Hasil AI (Teks Biasa A/B/C/D atau JSON)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handlePasteFromClipboard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-3 py-1.5 text-[11px] font-extrabold text-[#14183a] cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" /> Tempel Clipboard
                  </button>
                  <button
                    onClick={() => setAiRawPaste(SAMPLE_AI_ABCD_TEXT)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2a3166] border border-[#3d4687] hover:border-[#fbbf24] px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" /> Muat Contoh A/B/C/D
                  </button>
                  {aiRawPaste && (
                    <button
                      onClick={() => setAiRawPaste('')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] border border-[#3d4687] px-2.5 py-1.5 text-[11px] font-extrabold text-rose-300 cursor-pointer"
                    >
                      Bersihkan
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={7}
                value={aiRawPaste}
                onChange={(e) => setAiRawPaste(e.target.value)}
                placeholder={`Tempel jawaban dari Gemini / ChatGPT di sini...\nBisa format TEKS BIASA:\n1. Pertanyaan ...\nA. Opsi satu\nB. Opsi dua\nC. Opsi tiga\nD. Opsi empat\nKunci: B\nPembahasan: ...\n\nAtau format JSON langsung!`}
                className="w-full rounded-xl border-2 border-[#3d4687] bg-[#0f122d] p-3 text-xs text-emerald-200 leading-relaxed focus:border-[#22c55e] focus:outline-none"
              />

              {parseErrors.length > 0 && (
                <div className="rounded-xl border border-rose-500/60 bg-rose-950/50 px-3.5 py-2.5 text-xs font-bold text-rose-200">
                  {parseErrors[0]}
                </div>
              )}

              {parsedItems.length > 0 && (
                <div className="rounded-xl border border-[#22c55e] bg-[#14532d]/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-extrabold text-emerald-200">
                    ✅ {parsedItems.length} soal terbaca (Format:{' '}
                    {parsedFormatLabel === 'json' ? 'JSON' : 'Teks A/B/C/D'})
                  </div>
                  <div className="font-extrabold text-[#fbbf24]">
                    🎮 {arenaReadyCount}/{parsedItems.length} soal siap masuk Arena 3D
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Preview, Quick Edit & Target Integration */}
            {parsedItems.length > 0 && (
              <div className="rounded-2xl border-2 border-[#fbbf24]/70 bg-[#14183a] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-[#fbbf24]">
                    Langkah 3 · Pratinjau, Sunting Kunci &amp; Terapkan ke Dunia + Arena 3D
                  </div>
                  <span className="text-[11px] font-bold text-slate-300">
                    Klik huruf opsi untuk mengubah kunci jawaban jika perlu
                  </span>
                </div>

                {/* Preview cards */}
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {parsedItems.map((item, idx) => {
                    const q = item.question;
                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-[#3d4687] bg-[#1f2550] p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-[#2a3166] px-2 py-0.5 text-[11px] font-extrabold text-[#fbbf24]">
                              #{idx + 1} · {q.type.toUpperCase()}
                            </span>
                            {item.arenaCompatible ? (
                              <span className="rounded-lg bg-[#14532d] px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                                🎮 Siap Arena 3D &amp; Gedung
                              </span>
                            ) : (
                              <span className="rounded-lg bg-[#1e3a8a] px-2 py-0.5 text-[10px] font-extrabold text-sky-200">
                                🏛️ Khusus Gedung Mapel
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() =>
                              setParsedItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                            title="Hapus soal ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {item.warnings.length > 0 && (
                          <div className="text-[11px] font-bold text-amber-300">
                            ⚠️ {item.warnings.join(' ')}
                          </div>
                        )}

                        <input
                          type="text"
                          value={q.q}
                          onChange={(e) =>
                            updateParsedItem(idx, (prev) => ({ ...prev, q: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-1.5 text-xs font-bold text-white"
                        />

                        {(q.type === 'pg' || q.type === 'bs') && q.opsi && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {q.opsi.map((opt, oIdx) => {
                              const isCorrect = q.jawab === oIdx;
                              return (
                                <div
                                  key={oIdx}
                                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${
                                    isCorrect
                                      ? 'border-[#22c55e] bg-[#14532d]/45'
                                      : 'border-[#3d4687] bg-[#14183a]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateParsedItem(idx, (prev) => ({
                                        ...prev,
                                        jawab: oIdx,
                                      }))
                                    }
                                    className={`w-6 h-6 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                                      isCorrect
                                        ? 'bg-[#22c55e] text-[#14183a]'
                                        : 'bg-[#2a3166] text-slate-300'
                                    }`}
                                    title="Jadikan Kunci Jawaban"
                                  >
                                    {String.fromCharCode(65 + oIdx)}
                                  </button>
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) =>
                                      updateParsedItem(idx, (prev) => ({
                                        ...prev,
                                        opsi: prev.opsi?.map((o, j) =>
                                          j === oIdx ? e.target.value : o
                                        ),
                                      }))
                                    }
                                    className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {q.type === 'isian' && (
                          <div className="text-xs font-bold text-emerald-300">
                            Kunci Isian: {(q.jawabanTeks || []).join(', ')}
                          </div>
                        )}

                        <input
                          type="text"
                          value={q.bahas}
                          onChange={(e) =>
                            updateParsedItem(idx, (prev) => ({
                              ...prev,
                              bahas: e.target.value,
                            }))
                          }
                          placeholder="Pembahasan..."
                          className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-1.5 text-[11px] text-emerald-300"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Target Placement Controls */}
                <div className="rounded-2xl border border-[#3d4687] bg-[#1f2550] p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                        Tujuan Gedung Mapel
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setAiTargetMode('existing')}
                          className={`flex-1 rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer ${
                            aiTargetMode === 'existing'
                              ? 'border-[#fbbf24] bg-[#2a3166] text-white'
                              : 'border-[#3d4687] bg-[#14183a] text-slate-300'
                          }`}
                        >
                          Gedung Ada
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiTargetMode('new')}
                          className={`flex-1 rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer ${
                            aiTargetMode === 'new'
                              ? 'border-[#22c55e] bg-[#14532d]/50 text-white'
                              : 'border-[#3d4687] bg-[#14183a] text-slate-300'
                          }`}
                        >
                          + Gedung Baru
                        </button>
                      </div>
                    </div>

                    {aiTargetMode === 'existing' ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                            Pilih Gedung
                          </label>
                          <select
                            value={Math.min(aiTargetBuildingIdx, Math.max(0, draft.mapel.length - 1))}
                            onChange={(e) => setAiTargetBuildingIdx(Number(e.target.value))}
                            className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-2.5 py-2 text-xs font-bold text-white"
                          >
                            {draft.mapel.map((m, i) => (
                              <option key={m.id} value={i}>
                                {m.ikon} {m.nama} ({m.soal.length})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                            Cara Masuk
                          </label>
                          <select
                            value={aiInsertAction}
                            onChange={(e) =>
                              setAiInsertAction(e.target.value as 'append' | 'replace')
                            }
                            className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-2.5 py-2 text-xs font-bold text-white"
                          >
                            <option value="append">➕ Tambahkan</option>
                            <option value="replace">🔄 Ganti Soal Lama</option>
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                            Nama Gedung Baru
                          </label>
                          <input
                            type="text"
                            value={aiNewBuildingName}
                            onChange={(e) => setAiNewBuildingName(e.target.value)}
                            className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-2.5 py-2 text-xs font-bold text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                            Lokasi Dunia 3D
                          </label>
                          <select
                            value={aiNewBuildingWorld}
                            onChange={(e) =>
                              setAiNewBuildingWorld(e.target.value as WorldId)
                            }
                            className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-2.5 py-2 text-xs font-bold text-white"
                          >
                            {(Object.keys(WORLDS) as WorldId[]).map((wId) => (
                              <option key={wId} value={wId}>
                                {WORLDS[wId].ikon} {WORLDS[wId].nama}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#3d4687]">
                    <button
                      onClick={handleApplyAiToWorld}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      Simpan ke Gedung &amp; Dunia 3D
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-extrabold text-emerald-300 mr-1 inline-flex items-center gap-1">
                        <Gamepad2 className="w-3.5 h-3.5" /> Uji Coba di Arena:
                      </span>
                      {(
                        [
                          ['lari', '🏃 Lari'],
                          ['menara', '🗼 Menara'],
                          ['jembatan', '🌉 Titian'],
                        ] as const
                      ).map(([mId, mLbl]) => (
                        <button
                          key={mId}
                          onClick={() => handleSaveAndTestArena(mId)}
                          className="rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-3 py-2 text-[11px] font-extrabold text-[#14183a] hover:brightness-105 active:translate-y-[2px] cursor-pointer"
                        >
                          {mLbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBTAB: EDITOR */}
        {materiSubTab === 'editor' && (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#3d4687] p-4 max-h-60 md:max-h-none overflow-y-auto space-y-3 bg-[#14183a]">
              <div>
                <label className="block text-xs font-extrabold text-slate-300 mb-1">
                  Judul Paket
                </label>
                <input
                  type="text"
                  value={draft.judul}
                  onChange={(e) => setDraft({ ...draft, judul: e.target.value })}
                  className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-extrabold text-slate-300">
                  Gedung ({draft.mapel.length})
                </span>
                <button
                  onClick={handleAddBuilding}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-2.5 py-1.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah
                </button>
              </div>

              <div className="space-y-2 max-h-[340px] md:max-h-none overflow-y-auto pr-0.5">
                {draft.mapel.map((m, idx) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMapelIdx(idx)}
                    className={`w-full text-left rounded-xl border-2 px-3 py-2.5 text-xs transition-colors flex items-center gap-2.5 cursor-pointer ${
                      idx === selectedMapelIdx
                        ? 'border-[#fbbf24] bg-[#2a3166] text-white'
                        : 'border-[#3d4687] bg-[#1f2550] text-slate-300'
                    }`}
                  >
                    <span className="text-lg">{m.ikon}</span>
                    <div className="truncate">
                      <div className="font-extrabold truncate">{m.nama}</div>
                      <div className="text-[11px] text-slate-400">
                        {WORLDS[m.dunia].ikon} {m.soal.length} soal
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={handleSaveDraft}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] py-2.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
              >
                <Save className="w-4 h-4" /> Terapkan ke 3D
              </button>
            </div>

            {curMapel && (
              <div className="md:col-span-8 p-5 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-extrabold text-slate-300 mb-1">
                      Nama Gedung
                    </label>
                    <input
                      type="text"
                      value={curMapel.nama}
                      onChange={(e) =>
                        updateMapel((m) => ({ ...m, nama: e.target.value }))
                      }
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-300 mb-1">
                      Dunia 3D
                    </label>
                    <select
                      value={curMapel.dunia}
                      onChange={(e) =>
                        updateMapel((m) => ({
                          ...m,
                          dunia: e.target.value as WorldId,
                        }))
                      }
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white"
                    >
                      {(Object.keys(WORLDS) as WorldId[]).map((wId) => (
                        <option key={wId} value={wId}>
                          {WORLDS[wId].ikon} {WORLDS[wId].nama}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-300 mb-1">
                      Jumlah Kuis
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, curMapel.soal.length)}
                      value={curMapel.jumlah}
                      onChange={(e) =>
                        updateMapel((m) => ({
                          ...m,
                          jumlah: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-[#22c55e]">📖 Ruang Materi</div>
                  {curMapel.materi.map((mat, mIdx) => (
                    <div key={mat.id} className="space-y-2 border-t border-[#3d4687] pt-2">
                      <input
                        type="text"
                        value={mat.judul}
                        onChange={(e) =>
                          updateMapel((m) => ({
                            ...m,
                            materi: m.materi.map((item, i) =>
                              i === mIdx ? { ...item, judul: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-1.5 text-xs text-white font-bold"
                      />
                      <textarea
                        rows={2}
                        value={mat.isi}
                        onChange={(e) =>
                          updateMapel((m) => ({
                            ...m,
                            materi: m.materi.map((item, i) =>
                              i === mIdx ? { ...item, isi: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-1.5 text-xs text-slate-200"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-[#fbbf24]">
                      Daftar Soal ({curMapel.soal.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => {
                          setAiTargetMode('existing');
                          setAiTargetBuildingIdx(selectedMapelIdx);
                          setAiTopik(curMapel.nama);
                          setMateriSubTab('ai');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#38bdf8] border-b-2 border-[#0284c7] px-2.5 py-1 text-[11px] font-extrabold text-[#0b0e24] cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Tambah via AI
                      </button>
                      <button
                        onClick={() => setShowRemixPicker((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                          showRemixPicker
                            ? 'border-[#fbbf24] bg-[#78350f]/50 text-[#fbbf24]'
                            : 'border-[#3d4687] bg-[#2a3166] text-emerald-300 hover:border-[#fbbf24]'
                        }`}
                      >
                        <BookOpen className="w-3 h-3" /> Remix Soal Bawaan
                      </button>
                      {(
                        [
                          ['pg', '+ PG'],
                          ['bs', '+ B/S'],
                          ['isian', '+ Isian'],
                          ['jodoh', '+ Jodoh'],
                          ['urut', '+ Urut'],
                        ] as const
                      ).map(([t, lbl]) => (
                        <button
                          key={t}
                          onClick={() => handleAddQuestion(t)}
                          className="rounded-xl border border-[#3d4687] bg-[#2a3166] px-2.5 py-1 text-[11px] font-extrabold text-white hover:border-[#fbbf24] cursor-pointer"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Remix Built-in Bank Drawer */}
                  {showRemixPicker && (
                    <div className="rounded-2xl border-2 border-[#fbbf24]/70 bg-[#14183a] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-[#fbbf24]">
                          📚 Ambil &amp; Remix dari Bank 252 Soal Bawaan
                        </div>
                        <button
                          onClick={() => setShowRemixPicker(false)}
                          className="text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                        >
                          Tutup ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={remixFase}
                          onChange={(e) => {
                            setRemixFase(e.target.value as GradePhaseId);
                            setRemixBuildingIdx(0);
                          }}
                          className="rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {PHASE_ORDER.map((fId) => (
                            <option key={fId} value={fId}>
                              {PAI_PACKAGES[fId].ikon} {PAI_PACKAGES[fId].jenjang}
                            </option>
                          ))}
                        </select>
                        <select
                          value={remixBuildingIdx}
                          onChange={(e) => setRemixBuildingIdx(Number(e.target.value))}
                          className="rounded-xl border border-[#3d4687] bg-[#1f2550] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          {remixSourcePkg.mapel.map((m, idx) => (
                            <option key={m.id} value={idx}>
                              {m.ikon} {m.nama} ({m.soal.length} soal)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                        {remixSourceMapel?.soal.map((rq) => (
                          <div
                            key={rq.id}
                            className="rounded-xl border border-[#3d4687] bg-[#1f2550] p-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="text-[10px] font-extrabold text-[#38bdf8] uppercase mr-1.5">
                                [{rq.type}]
                              </span>
                              <span className="text-xs font-bold text-white">{rq.q}</span>
                            </div>
                            <button
                              onClick={() => handleRemixQuestion(rq)}
                              className="shrink-0 rounded-lg bg-[#22c55e] px-2.5 py-1 text-[11px] font-extrabold text-[#14183a] cursor-pointer"
                            >
                              + Salin
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {curMapel.soal.map((q, qIndex) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#fbbf24]">
                          #{qIndex + 1} · {q.type.toUpperCase()}
                        </span>
                        <button
                          onClick={() =>
                            updateMapel((m) => ({
                              ...m,
                              soal: m.soal.filter((_, i) => i !== qIndex),
                            }))
                          }
                          className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                          title="Hapus soal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={q.q}
                        onChange={(e) =>
                          updateMapel((m) => ({
                            ...m,
                            soal: m.soal.map((item, i) =>
                              i === qIndex ? { ...item, q: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs text-white"
                      />

                      <input
                        type="text"
                        value={q.arab || ''}
                        onChange={(e) =>
                          updateMapel((m) => ({
                            ...m,
                            soal: m.soal.map((item, i) =>
                              i === qIndex
                                ? { ...item, arab: e.target.value || undefined }
                                : item
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-1.5 text-xs text-[#fbbf24] font-arabic"
                        placeholder="(Opsional) Teks Arab..."
                      />

                      {(q.type === 'pg' || q.type === 'bs') && q.opsi && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.opsi.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`ans-${q.id}`}
                                checked={q.jawab === oIdx}
                                onChange={() =>
                                  updateMapel((m) => ({
                                    ...m,
                                    soal: m.soal.map((item, i) =>
                                      i === qIndex ? { ...item, jawab: oIdx } : item
                                    ),
                                  }))
                                }
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) =>
                                  updateMapel((m) => ({
                                    ...m,
                                    soal: m.soal.map((item, i) =>
                                      i === qIndex
                                        ? {
                                            ...item,
                                            opsi: item.opsi?.map((o, j) =>
                                              j === oIdx ? e.target.value : o
                                            ),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                                className="flex-1 rounded-xl border border-[#3d4687] bg-[#14183a] px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <input
                        type="text"
                        value={q.bahas}
                        onChange={(e) =>
                          updateMapel((m) => ({
                            ...m,
                            soal: m.soal.map((item, i) =>
                              i === qIndex ? { ...item, bahas: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-1.5 text-xs text-[#22c55e]"
                        placeholder="Pembahasan..."
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

            {/* SUBTAB: IMPOR / EKSPOR LANJUTAN */}
            {materiSubTab === 'lanjutan' && (
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-5 space-y-4">
                    <div className="flex items-center gap-2 text-[#fbbf24] font-extrabold text-sm">
                      <FileJson className="w-5 h-5" /> Cadangan &amp; Tautan Statis
                    </div>
                    <p className="text-xs text-slate-300">
                      Gunakan ini hanya jika ingin menyimpan cadangan paket soal dalam file JSON atau membagikan tautan tanpa kelas online.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        onClick={handleDownloadJson}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#14183a] border border-[#3d4687] hover:border-[#fbbf24] px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Unduh .JSON
                      </button>
                      <button
                        onClick={handleCopyShareLink}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copiedLink ? 'Tersalin!' : 'Salin Link Statis'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-5 space-y-3">
                    <div className="flex items-center gap-2 text-[#22c55e] font-extrabold text-sm">
                      <Upload className="w-5 h-5" /> Impor Paket .JSON
                    </div>
                    <textarea
                      rows={4}
                      value={jsonImportText}
                      onChange={(e) => setJsonImportText(e.target.value)}
                      placeholder="Tempel JSON paket soal lengkap..."
                      className="w-full rounded-xl border-2 border-[#3d4687] bg-[#14183a] p-3 text-xs font-mono-num text-emerald-300"
                    />
                    <button
                      onClick={handleImportJson}
                      disabled={!jsonImportText.trim()}
                      className="rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2 text-xs font-extrabold text-[#14183a] disabled:opacity-40 cursor-pointer"
                    >
                      Terapkan JSON
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: KELAS (MULTI-CLASS CARDS + CREATE/EDIT FORM) */}
        {tab === 'kelas' && (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {!isTeacherAuth ? (
              <div className="rounded-2xl border-2 border-[#fbbf24]/60 bg-[#14183a] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-[#fbbf24]">
                    Masuk Terlebih Dahulu
                  </div>
                  <div className="text-xs font-bold text-slate-300">
                    Masuk dengan akun Guru untuk membuat dan mengelola beberapa kelas sekaligus.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenTeacherLogin}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk</span>
                </button>
              </div>
            ) : (
              <>
                {/* Header & + Kelas Baru */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white font-display">
                      Daftar Kelas Saya ({myClassrooms.length})
                    </h3>
                    <div className="text-xs text-slate-300">
                      Satu akun guru dapat mengelola banyak kelas lintas jenjang.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openNewClassForm}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Kelas Baru</span>
                  </button>
                </div>

                {/* Create / Edit Class Form */}
                {(showClassForm || myClassrooms.length === 0) && (
                  <div className="rounded-2xl border-2 border-[#fbbf24]/70 bg-[#14183a] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[#fbbf24] font-extrabold text-sm">
                        <School className="w-5 h-5" />
                        <span>
                          {editingClassCode
                            ? `Ubah Kelas ${
                                myClassrooms.find((c) => c.code === editingClassCode)?.title || ''
                              }`.trim()
                            : 'Buat Kelas Baru'}
                        </span>
                      </div>
                      {myClassrooms.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowClassForm(false);
                            setEditingClassCode(null);
                          }}
                          className="text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                        >
                          Batal
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                          Nama Kelas
                        </label>
                        <input
                          type="text"
                          value={classTitleInput}
                          onChange={(e) => setClassTitleInput(e.target.value)}
                          placeholder="Contoh: PAI Kelas 1-2"
                          className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                          Jenjang / Fase
                        </label>
                        <select
                          value={classFaseInput}
                          onChange={(e) => setClassFaseInput(e.target.value as GradePhaseId)}
                          className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                        >
                          {PHASE_ORDER.map((fId) => (
                            <option key={fId} value={fId}>
                              {PAI_PACKAGES[fId].ikon} {PAI_PACKAGES[fId].jenjang}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                          Nama Guru
                        </label>
                        <input
                          type="text"
                          value={teacherNameInput}
                          onChange={(e) => setTeacherNameInput(e.target.value)}
                          placeholder="Ustadz/Ustadzah"
                          className="w-full rounded-xl border-2 border-[#3d4687] bg-[#1f2550] px-3 py-2 text-xs font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={publishingClass}
                        onClick={handlePublishClassroom}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {publishingClass
                            ? 'Menyimpan...'
                            : editingClassCode
                            ? 'Simpan Perubahan'
                            : 'Simpan Kelas Baru'}
                        </span>
                      </button>
                      {myClassrooms.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowClassForm(false);
                            setEditingClassCode(null);
                          }}
                          className="rounded-xl bg-[#2a3166] border border-[#3d4687] px-4 py-2.5 text-xs font-extrabold text-slate-200 cursor-pointer"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Classroom Card Grid */}
                {myClassrooms.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {myClassrooms.map((cls) => {
                      const isActive = publishedClass?.code === cls.code;
                      const fasePkg = PAI_PACKAGES[cls.fase] || PAI_PACKAGES['sd-b'];
                      const studentCount = Object.keys(cls.students).length;
                      return (
                        <div
                          key={cls.code}
                          className={`rounded-2xl border-2 p-4 space-y-3 transition-colors ${
                            isActive
                              ? 'border-[#22c55e] bg-[#14532d]/30'
                              : 'border-[#3d4687] bg-[#14183a] hover:border-[#fbbf24]/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-extrabold text-white truncate">
                                  {cls.title}
                                </span>
                                {isActive && (
                                  <span className="rounded-md bg-[#22c55e] px-2 py-0.5 text-[10px] font-extrabold text-[#14183a]">
                                    Aktif
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold text-slate-300">
                                <span>
                                  {fasePkg.ikon} {fasePkg.jenjang}
                                </span>
                                <span>·</span>
                                <span>{studentCount} siswa aktif</span>
                              </div>
                            </div>
                            {confirmDeleteClassCode === cls.code ? (
                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={deletingClassCode === cls.code}
                                  onClick={() => handleDeleteClassroom(cls)}
                                  className="rounded-lg bg-[#ef4444] hover:bg-[#dc2626] px-2.5 py-1 text-[11px] font-extrabold text-white disabled:opacity-50 cursor-pointer"
                                >
                                  {deletingClassCode === cls.code ? 'Menghapus...' : 'Ya, Hapus'}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingClassCode === cls.code}
                                  onClick={() => setConfirmDeleteClassCode(null)}
                                  className="rounded-lg bg-[#2a3166] px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={Boolean(deletingClassCode)}
                                  onClick={() => openEditClassForm(cls)}
                                  className="rounded-lg bg-[#2a3166] hover:bg-[#3d4687] px-2.5 py-1 text-[11px] font-bold text-slate-200 cursor-pointer disabled:opacity-50"
                                >
                                  Ubah
                                </button>
                                <button
                                  type="button"
                                  disabled={Boolean(deletingClassCode)}
                                  onClick={() => setConfirmDeleteClassCode(cls.code)}
                                  aria-label={`Hapus kelas ${cls.title}`}
                                  title={`Hapus kelas ${cls.title}`}
                                  className="rounded-lg bg-[#7f1d1d]/70 hover:bg-[#ef4444] p-1.5 text-rose-200 hover:text-white cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {confirmDeleteClassCode === cls.code && (
                            <div className="rounded-xl border border-[#ef4444]/60 bg-[#7f1d1d]/30 px-3 py-2 text-[11px] font-bold text-rose-100">
                              Hapus kelas &ldquo;{cls.title}&rdquo; beserta semua akun siswa dan nilai di dalamnya?
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                selectSavedClassroom(cls);
                                setTab('siswa');
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] hover:bg-[#3d4687] px-3 py-1.5 text-[11px] font-extrabold text-sky-200 cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" /> Siswa
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                selectSavedClassroom(cls);
                                setTab('materi');
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] hover:bg-[#3d4687] px-3 py-1.5 text-[11px] font-extrabold text-emerald-300 cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> Materi
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                selectSavedClassroom(cls);
                                setTab('rekap');
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] hover:bg-[#3d4687] px-3 py-1.5 text-[11px] font-extrabold text-[#fbbf24] cursor-pointer"
                            >
                              <BarChart3 className="w-3.5 h-3.5" /> Nilai
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: SISWA */}
        {tab === 'siswa' && (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {!isTeacherAuth ? (
              <div className="rounded-2xl border-2 border-[#fbbf24]/60 bg-[#14183a] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-extrabold text-[#fbbf24]">
                    Masuk Terlebih Dahulu
                  </div>
                  <div className="text-xs font-bold text-slate-300">
                    Masuk dengan akun Guru untuk mengelola daftar login siswa.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenTeacherLogin}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk</span>
                </button>
              </div>
            ) : !publishedClass ? (
              <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-6 text-center space-y-3">
                <div className="text-sm font-extrabold text-white">
                  Belum ada kelas yang dipilih
                </div>
                <div className="text-xs text-slate-300">
                  Buat atau pilih kelas dulu di tab <strong>1. Kelas</strong> untuk menambahkan akun siswa.
                </div>
                <button
                  type="button"
                  onClick={() => setTab('kelas')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2 text-xs font-extrabold text-[#14183a] cursor-pointer"
                >
                  <School className="w-4 h-4" />
                  <span>Buka 1. Kelas</span>
                </button>
              </div>
            ) : (
              <>
                {/* Active classroom header */}
                <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                      <School className="w-4 h-4 text-[#38bdf8]" />
                      <span>
                        Kelas Aktif: {publishedClass.title}
                      </span>
                    </div>
                    {myClassrooms.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {myClassrooms.map((cls) => (
                          <button
                            key={cls.code}
                            type="button"
                            onClick={() => selectSavedClassroom(cls)}
                            className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold cursor-pointer ${
                              publishedClass.code === cls.code
                                ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                                : 'border-[#3d4687] bg-[#1f2550] text-slate-300 hover:border-[#fbbf24]'
                            }`}
                          >
                            {cls.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRefreshStudentAccounts}
                      disabled={loadingStudents}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] border border-[#3d4687] hover:border-[#fbbf24] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Muat
                    </button>
                    {studentAccounts.length > 0 && (
                      <button
                        type="button"
                        onClick={handleCopyStudentCredentials}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2e7df6] border-b-4 border-[#1d4ed8] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                      >
                        {copiedStudentList ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedStudentList ? 'Tersalin!' : 'Salin Info Login'}
                      </button>
                    )}
                  </div>
                </div>

                {publishedClass && (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Single student form */}
                      <form
                        onSubmit={handleSaveSingleStudent}
                        className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 space-y-3"
                      >
                        <div className="flex items-center gap-2 text-sm font-extrabold text-[#22c55e]">
                          <UserPlus className="w-4 h-4" />
                          <span>Tambah 1 Akun Siswa</span>
                        </div>
                        <div className="space-y-2.5">
                          <div>
                            <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                              Nama Lengkap Siswa
                            </label>
                            <input
                              type="text"
                              value={singleStudentName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSingleStudentName(val);
                                if (!singleStudentUsernameTouched) {
                                  setSingleStudentUsername(suggestStudentUsername(val));
                                }
                              }}
                              placeholder="Contoh: Ahmad Fauzi"
                              className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-bold text-white focus:border-[#fbbf24] focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                                Username Login
                              </label>
                              <input
                                type="text"
                                value={singleStudentUsername}
                                onChange={(e) => {
                                  setSingleStudentUsernameTouched(true);
                                  setSingleStudentUsername(e.target.value.toLowerCase());
                                }}
                                placeholder="ahmad.fauzi"
                                className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-mono-num text-sky-200 focus:border-[#fbbf24] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-extrabold text-slate-300 mb-1">
                                Password (min 4)
                              </label>
                              <input
                                type="text"
                                value={singleStudentPassword}
                                onChange={(e) => setSingleStudentPassword(e.target.value)}
                                placeholder="Contoh: 1234"
                                className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] px-3 py-2 text-xs font-mono-num text-white focus:border-[#fbbf24] focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={savingStudents}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#22c55e] border-b-4 border-[#15803d] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{savingStudents ? 'Menyimpan...' : 'Simpan Akun Siswa'}</span>
                        </button>
                      </form>

                      {/* Bulk import form */}
                      <div className="rounded-2xl border-2 border-[#3d4687] bg-[#2a3166] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-extrabold text-[#fbbf24]">
                            <ClipboardPaste className="w-4 h-4" />
                            <span>Impor Daftar Siswa Sekaligus</span>
                          </div>
                          {parsedBulkStudents.length > 0 && (
                            <span className="rounded-lg bg-[#14532d] px-2 py-0.5 text-[11px] font-extrabold text-emerald-200 font-mono-num">
                              {parsedBulkStudents.length} siap
                            </span>
                          )}
                        </div>
                        <textarea
                          rows={4}
                          value={bulkStudentsText}
                          onChange={(e) => setBulkStudentsText(e.target.value)}
                          placeholder={'Format 1 baris 1 siswa (bisa tempel dari Excel):\nAhmad Fauzi | 1234\nSiti Aisyah | 5678\nBudi Santoso, budi01, 4321'}
                          className="w-full rounded-xl border border-[#3d4687] bg-[#14183a] p-3 text-xs font-mono-num text-emerald-200 focus:border-[#fbbf24] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingStudents || parsedBulkStudents.length === 0}
                          onClick={handleSaveBulkStudents}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-4 py-2.5 text-xs font-extrabold text-[#14183a] active:translate-y-[2px] cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                          <span>
                            {savingStudents
                              ? 'Menyimpan...'
                              : `Simpan ${parsedBulkStudents.length || ''} Daftar Siswa`}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Student list table */}
                    <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#3d4687] flex items-center justify-between gap-2">
                        <div className="text-xs font-extrabold text-white">
                          Daftar Akun Siswa · {publishedClass.title} ({studentAccounts.length})
                        </div>
                        <div className="text-[11px] font-bold text-slate-400">
                          Siswa masuk di tombol Masuk pakai: Username + Password
                        </div>
                      </div>
                      {loadingStudents ? (
                        <div className="p-6 text-center text-xs font-bold text-slate-300">
                          Memuat daftar akun siswa...
                        </div>
                      ) : studentAccounts.length === 0 ? (
                        <div className="p-6 text-center text-xs font-bold text-slate-400">
                          Belum ada akun siswa di kelas ini. Tambahkan di form atas.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#1f2550] text-slate-300 border-b border-[#3d4687]">
                              <tr>
                                <th className="px-4 py-2.5 font-extrabold">Nama Siswa</th>
                                <th className="px-4 py-2.5 font-extrabold">Username</th>
                                <th className="px-4 py-2.5 font-extrabold">Progres</th>
                                <th className="px-4 py-2.5 font-extrabold text-right">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#3d4687]">
                              {studentAccounts.map((acc) => (
                                <tr key={acc.id} className="hover:bg-[#2a3166]/40">
                                  <td className="px-4 py-2.5 font-extrabold text-white">
                                    {acc.displayName}
                                  </td>
                                  <td className="px-4 py-2.5 font-mono-num text-sky-300">
                                    {acc.username}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <span
                                      className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                                        acc.hasProgress
                                          ? 'bg-[#14532d]/70 text-emerald-300'
                                          : 'bg-[#2a3166] text-slate-300'
                                      }`}
                                    >
                                      {acc.hasProgress ? 'Sudah Aktif' : 'Belum Login'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    {editingPwId === acc.id ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={editingPwValue}
                                          onChange={(e) => setEditingPwValue(e.target.value)}
                                          placeholder="Password baru"
                                          className="w-28 rounded-lg border border-[#fbbf24] bg-[#1f2550] px-2 py-1 text-xs text-white"
                                        />
                                        <button
                                          type="button"
                                          disabled={savingStudents}
                                          onClick={() => handleResetStudentPassword(acc)}
                                          className="rounded-lg bg-[#22c55e] px-2.5 py-1 text-[11px] font-extrabold text-[#14183a] cursor-pointer"
                                        >
                                          Simpan
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingPwId(null);
                                            setEditingPwValue('');
                                          }}
                                          className="rounded-lg bg-[#2a3166] px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                                        >
                                          Batal
                                        </button>
                                      </div>
                                    ) : confirmDeleteStudentId === acc.id ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={savingStudents}
                                          onClick={() => handleDeleteStudentAccount(acc)}
                                          className="rounded-lg bg-[#ef4444] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                                        >
                                          Ya, Hapus
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteStudentId(null)}
                                          className="rounded-lg bg-[#2a3166] px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
                                        >
                                          Batal
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setConfirmDeleteStudentId(null);
                                            setEditingPwId(acc.id);
                                            setEditingPwValue('');
                                          }}
                                          className="inline-flex items-center gap-1 rounded-lg bg-[#2a3166] hover:bg-[#3d4687] px-2.5 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
                                        >
                                          <KeyRound className="w-3 h-3" /> Reset PW
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingPwId(null);
                                            setConfirmDeleteStudentId(acc.id);
                                          }}
                                          className="rounded-lg bg-[#7f1d1d]/70 hover:bg-[#ef4444] p-1.5 text-rose-200 hover:text-white cursor-pointer"
                                          aria-label={`Hapus ${acc.displayName}`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 5: REKAP (LIVE CLASSROOM ROSTER + LOCAL HISTORY) */}
        {tab === 'rekap' &&
          (() => {
            const classStudents = publishedClass
              ? Object.values(publishedClass.students).sort(
                  (a, b) =>
                    b.buildingsDone * 100 +
                    b.avgScore +
                    b.level * 20 -
                    (a.buildingsDone * 100 + a.avgScore + a.level * 20)
                )
              : [];
            const classTopicCounts: Record<string, number> = {};
            classStudents.forEach((s) => {
              s.weakTopics.forEach((tp) => {
                classTopicCounts[tp] = (classTopicCounts[tp] || 0) + 1;
              });
            });
            const topClassWeakTopics = Object.entries(classTopicCounts)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5);

            return (
              <div className="p-6 overflow-y-auto space-y-6">
                {/* Live Server Classroom Section */}
                <div className="rounded-2xl border-2 border-[#3d4687] bg-[#14183a] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Users className="w-5 h-5 text-[#38bdf8]" />
                      <div>
                        <h3 className="text-sm font-extrabold text-white font-display">
                          Rekap Nilai{' '}
                          {publishedClass ? `· ${publishedClass.title}` : ''}
                        </h3>
                        <div className="text-[11px] font-bold text-slate-400">
                          {publishedClass
                            ? `${classStudents.length} siswa aktif`
                            : 'Pilih atau buat kelas di tab 1. Kelas untuk memantau nilai'}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {publishedClass && (
                        <button
                          onClick={handleRefreshClassroom}
                          disabled={publishingClass || !isTeacherAuth}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#2a3166] border border-[#3d4687] hover:border-[#fbbf24] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Segarkan
                        </button>
                      )}
                      {publishedClass && classStudents.length > 0 && (
                        <button
                          onClick={handleDownloadClassCsv}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-3 py-1.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Unduh CSV
                        </button>
                      )}
                    </div>
                  </div>

                  {!isTeacherAuth && (
                    <div className="rounded-xl border border-[#fbbf24]/50 bg-[#1f2550] p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        Masuk dengan akun Guru untuk melihat nilai kelas.
                      </span>
                      <button
                        type="button"
                        onClick={onOpenTeacherLogin}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#fbbf24] border-b-4 border-[#d97706] px-3.5 py-1.5 text-xs font-extrabold text-[#14183a] cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Masuk</span>
                      </button>
                    </div>
                  )}

                  {isTeacherAuth && myClassrooms.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold text-slate-300">
                        Kelas Saya:
                      </span>
                      {myClassrooms.map((cls) => (
                        <button
                          key={cls.code}
                          type="button"
                          onClick={() => selectSavedClassroom(cls)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                            publishedClass?.code === cls.code
                              ? 'border-[#22c55e] bg-[#14532d]/60 text-emerald-200'
                              : 'border-[#3d4687] bg-[#1f2550] text-slate-200 hover:border-[#fbbf24]'
                          }`}
                        >
                          {cls.title} ({Object.keys(cls.students).length})
                        </button>
                      ))}
                    </div>
                  )}

                  {topClassWeakTopics.length > 0 && (
                    <div className="rounded-xl border border-[#3d4687] bg-[#1f2550] p-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-extrabold text-[#fbbf24]">
                        Materi Perlu Penguatan Sekelas:
                      </span>
                      {topClassWeakTopics.map(([tp, count]) => (
                        <span
                          key={tp}
                          className="rounded-lg bg-[#7f1d1d]/50 border border-[#ef4444]/40 px-2 py-0.5 text-[11px] font-bold text-rose-200"
                        >
                          {tp} ({count} siswa)
                        </span>
                      ))}
                    </div>
                  )}

                  {publishedClass && classStudents.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-[#3d4687]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#1f2550] text-slate-300 border-b border-[#3d4687]">
                          <tr>
                            <th className="px-3 py-2.5 font-extrabold">Siswa</th>
                            <th className="px-3 py-2.5 font-extrabold">Lv</th>
                            <th className="px-3 py-2.5 font-extrabold">Gedung</th>
                            <th className="px-3 py-2.5 font-extrabold">Rata-rata</th>
                            <th className="px-3 py-2.5 font-extrabold">Arena</th>
                            <th className="px-3 py-2.5 font-extrabold">Penguatan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#3d4687]">
                          {classStudents.map((st) => (
                            <tr key={st.studentId} className="hover:bg-[#2a3166]/40">
                              <td className="px-3 py-2.5 font-extrabold text-white">
                                {st.name} {st.online ? '🟢' : ''}
                              </td>
                              <td className="px-3 py-2.5 font-mono-num text-sky-300">
                                {st.level}
                              </td>
                              <td className="px-3 py-2.5 font-mono-num text-emerald-300">
                                {st.buildingsDone}
                              </td>
                              <td className="px-3 py-2.5 font-mono-num font-extrabold text-[#fbbf24]">
                                {st.avgScore}
                              </td>
                              <td className="px-3 py-2.5 font-mono-num text-slate-200">
                                {st.bestArena}
                              </td>
                              <td className="px-3 py-2.5 text-slate-300">
                                {st.weakTopics.length > 0 ? st.weakTopics.join(', ') : 'Mantap'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Belum ada data siswa pada kelas ini.
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </div>
    </div>
  );
};
