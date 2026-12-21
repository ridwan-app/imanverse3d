import { PaiQuestion, QuestionType } from '../types/pai';

export type AiOutputFormat = 'abcd' | 'json';
export type AiQuestionMode = 'arena' | 'pg_only' | 'lengkap';
export type AiDifficulty = 'mudah' | 'sedang' | 'hots';

export interface AiPromptConfig {
  jenjangLabel: string;
  topik: string;
  jumlahSoal: number;
  outputFormat: AiOutputFormat;
  questionMode: AiQuestionMode;
  difficulty: AiDifficulty;
  includeArab: boolean;
}

export interface ParsedAiQuestionItem {
  question: PaiQuestion;
  arenaCompatible: boolean;
  warnings: string[];
}

export interface ParsedAiResult {
  items: ParsedAiQuestionItem[];
  detectedFormat: 'json' | 'abcd' | 'empty';
  errors: string[];
}

export const SAMPLE_AI_ABCD_TEXT = `1. Tujuan utama Allah menciptakan manusia bersuku-suku dan berbangsa-bangsa dalam QS. Al-Hujurat ayat 13 adalah ...
Topik: Keragaman & Toleransi
Arab: يٰٓاَيُّهَا النَّاسُ اِنَّا خَلَقْنٰكُمْ مِّنْ ذَكَرٍ وَّاُنْثٰى وَجَعَلْنٰكُمْ شُعُوْبًا وَّقَبَاۤىِٕلَ لِتَعَارَفُوْا
A. Saling membanggakan asal suku
B. Saling mengenal dan menghormati
C. Hidup menyendiri di wilayah masing-masing
D. Berlomba mengumpulkan kekayaan
Kunci: B
Konsep: Lita'arafu berarti agar saling mengenal.
Pembahasan: Perbedaan suku dan bangsa adalah sunnatullah agar manusia saling mengenal, bekerja sama, dan berlomba dalam ketakwaan.

2. [B/S] Orang yang paling mulia di sisi Allah SWT menurut QS. Al-Hujurat ayat 13 adalah orang yang paling bertakwa, bukan karena rupa atau hartanya.
Topik: Kemuliaan Takwa
A. Benar
B. Salah
Kunci: A
Konsep: Inna akramakum 'indallahi atqakum.
Pembahasan: Benar! Ketakwaan menjadi ukuran kemuliaan hakiki di hadapan Allah SWT.

3. Jika ada teman sekelas yang berbeda daerah asal mengalami kesulitan belajar, sikap muslim yang mencerminkan ukhuwah adalah ...
Topik: Ukhuwah Islamiyah
A. Membiarkannya karena bukan saudara sedarah
B. Membantunya dengan tulus tanpa membeda-bedakan
C. Menertawakannya di depan teman lain
D. Menunggu guru yang membantu saja
Kunci: B
Konsep: Tolong-menolong dalam kebaikan (ta'awun).
Pembahasan: Islam mengajarkan kasih sayang dan saling membantu sesama tanpa membedakan suku atau latar belakang.`;

export function buildAiPromptText(cfg: AiPromptConfig): string {
  const topikClean = cfg.topik.trim() || 'Akhlak Terpuji dan Ibadah Harian';
  const count = Math.max(1, Math.min(30, cfg.jumlahSoal || 8));

  const diffGuide =
    cfg.difficulty === 'mudah'
      ? 'Tingkat kesulitan MUDAH (pemahaman dasar, bahasa singkat, jelas, dan ramah siswa).'
      : cfg.difficulty === 'hots'
      ? 'Tingkat kesulitan HOTS / PENALARAN (berbasis studi kasus nyata sehari-hari, analisis sebab-akibat, dan penerapan nilai Islam).'
      : 'Tingkat kesulitan SEDANG (pemahaman konsep disertai contoh penerapan nyata).';

  const modeGuide =
    cfg.questionMode === 'arena'
      ? 'Gunakan kombinasi soal Pilihan Ganda (tepat 4 opsi A, B, C, D) dan soal Benar/Salah (opsi A. Benar, B. Salah) agar 100% kompatibel langsung dengan Arena 3D (Lari, Menara, Titian).'
      : cfg.questionMode === 'pg_only'
      ? 'Buat seluruh soal berbentuk Pilihan Ganda dengan tepat 4 pilihan jawaban singkat dan jelas (A, B, C, D) agar cocok di Gedung Kuis maupun Arena 3D.'
      : cfg.outputFormat === 'json'
      ? 'Buat variasi tipe soal: Pilihan Ganda (pg, 4 opsi), Benar/Salah (bs), Isian Singkat (isian), Menjodohkan (jodoh), dan Mengurutkan (urut).'
      : 'Buat kombinasi soal Pilihan Ganda (4 opsi A-D) dan soal Benar/Salah (A. Benar, B. Salah) dengan teks yang ringkas dan padat.';

  const arabGuide = cfg.includeArab
    ? 'Sertakan teks Arab berharakat yang shahih pada kolom Arab bila pertanyaan mengutip ayat Al-Qur’an, hadits, atau doa pendek.'
    : 'Tidak wajib menyertakan tulisan Arab kecuali sangat singkat dan diperlukan.';

  if (cfg.outputFormat === 'json') {
    return `Anda adalah guru PAI profesional penyusun soal untuk aplikasi game edukasi 3D "ImanVerse 3D".
Buatkan ${count} soal PAI berkualitas untuk:
- Jenjang: ${cfg.jenjangLabel}
- Topik / Materi: ${topikClean}
- ${diffGuide}
- ${modeGuide}
- ${arabGuide}

ATURAN FORMAT WAJIB (PENTING):
Keluarkan HANYA array JSON murni (tanpa teks pengantar/penutup), mengikuti struktur tepat ini:
[
  {
    "type": "pg",
    "tp": "Judul Topik Singkat",
    "q": "Teks pertanyaan jelas...",
    "arab": "(opsional) teks Arab berharakat atau kosongkan",
    "opsi": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
    "jawab": 0,
    "konsep": "1 kalimat inti konsep/dalil",
    "bahas": "Penjelasan singkat mengapa jawaban tersebut benar"
  },
  {
    "type": "bs",
    "tp": "Topik Singkat",
    "q": "Pernyataan Benar atau Salah...",
    "opsi": ["Benar", "Salah"],
    "jawab": 0,
    "konsep": "Inti konsep",
    "bahas": "Penjelasan singkat"
  }${
    cfg.questionMode === 'lengkap'
      ? `,
  {
    "type": "isian",
    "tp": "Topik Singkat",
    "q": "Kalimat dengan titik-titik ...",
    "jawabanTeks": ["kata kunci 1", "variasi ejaan"],
    "konsep": "Inti konsep",
    "bahas": "Penjelasan"
  },
  {
    "type": "jodoh",
    "tp": "Topik Singkat",
    "q": "Pasangkan istilah dengan artinya!",
    "pasangan": [
      { "kiri": "Istilah 1", "kanan": "Arti 1" },
      { "kiri": "Istilah 2", "kanan": "Arti 2" }
    ],
    "konsep": "Inti konsep",
    "bahas": "Penjelasan"
  },
  {
    "type": "urut",
    "tp": "Topik Singkat",
    "q": "Urutkan langkah berikut!",
    "urutan": ["Langkah 1", "Langkah 2", "Langkah 3"],
    "konsep": "Inti konsep",
    "bahas": "Penjelasan"
  }`
      : ''
  }
]
Catatan: "jawab" adalah indeks angka 0-based (0 = opsi pertama/A, 1 = B, 2 = C, 3 = D). Maksimal 4 opsi per soal PG dan buat teks opsi ringkas (2-8 kata) agar tampil rapi di kartu Arena 3D.`;
  }

  return `Anda adalah guru PAI profesional penyusun soal untuk aplikasi game edukasi 3D "ImanVerse 3D".
Buatkan ${count} soal PAI berbahasa Indonesia untuk:
- Jenjang: ${cfg.jenjangLabel}
- Topik / Materi: ${topikClean}
- ${diffGuide}
- ${modeGuide}
- ${arabGuide}

ATURAN FORMAT TEKS BIASA (WAJIB IKUTI POLA INI AGAR BISA LANGSUNG DITEMPEL):
Untuk setiap soal, tulis berurutan dengan pola persis seperti contoh di bawah (beri 1 baris kosong antar soal, dan pastikan setiap opsi singkat/padat 2–8 kata agar muat di jalur Arena 3D):

1. Tulis pertanyaan di sini ...
Topik: Nama topik singkat
${cfg.includeArab ? 'Arab: (opsional) tulisan Arab berharakat\n' : ''}A. Pilihan pertama
B. Pilihan kedua
C. Pilihan ketiga
D. Pilihan keempat
Kunci: B
Konsep: 1 kalimat inti konsep/dalil
Pembahasan: Penjelasan singkat mengapa jawaban B benar.

2. [B/S] Tulis pernyataan Benar/Salah di sini.
Topik: Nama topik singkat
A. Benar
B. Salah
Kunci: A
Konsep: 1 kalimat inti konsep
Pembahasan: Penjelasan singkat mengapa pernyataan benar/salah.

Jangan menambahkan catatan lain di luar daftar soal bernomor 1 sampai ${count}.`;
}

function makeId(prefix = 'aiq'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function cleanMarkdownText(s: string): string {
  return s
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/^[-*•]\s*/, '')
    .trim();
}

function stripOptionPrefix(s: string): string {
  return s.replace(/^\s*\(?[A-Ea-e]\)?[.)\-:]\s+/, '').trim();
}

function normalizeQuestionType(rawType: unknown, opsi?: string[]): QuestionType {
  const t = String(rawType || '').toLowerCase().trim();
  if (t === 'bs' || t === 'benar_salah' || t === 'benar/salah' || t === 'true_false' || t === 'tf') {
    return 'bs';
  }
  if (t === 'isian' || t === 'short_answer' || t === 'essay') return 'isian';
  if (t === 'jodoh' || t === 'matching' || t === 'pasangan') return 'jodoh';
  if (t === 'urut' || t === 'ordering' || t === 'urutan') return 'urut';
  if (
    opsi &&
    opsi.length === 2 &&
    opsi[0].toLowerCase().includes('benar') &&
    opsi[1].toLowerCase().includes('salah')
  ) {
    return 'bs';
  }
  return 'pg';
}

function parseAnswerIndex(raw: unknown, opsiLen: number, isBs: boolean): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const idx = raw >= 1 && raw <= opsiLen && opsiLen > 0 ? Math.floor(raw) - 1 : Math.floor(raw);
    if (raw >= 0 && raw < opsiLen) return Math.floor(raw);
    if (idx >= 0 && idx < opsiLen) return idx;
  }
  const str = cleanMarkdownText(String(raw ?? '')).trim();
  if (!str) return undefined;
  const lower = str.toLowerCase();

  if (isBs) {
    if (lower.startsWith('benar') || lower === 'b' && !lower.startsWith('b.') || lower === 'true' || lower === 't') {
      if (lower === 'b') return 1;
      return 0;
    }
    if (lower.startsWith('salah') || lower === 'false' || lower === 'f') {
      return 1;
    }
  }

  const letterMatch = str.match(/^\(?([A-Da-d])\)?(?:[\s.):\-]|$)/);
  if (letterMatch) {
    const idx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < Math.max(opsiLen, 2)) return Math.min(idx, Math.max(0, opsiLen - 1));
  }

  if (/^[0-3]$/.test(str) && Number(str) < opsiLen) {
    return Number(str);
  }
  if (/^[1-4]$/.test(str) && Number(str) - 1 < opsiLen) {
    return Number(str) - 1;
  }

  if (lower.includes('benar')) return 0;
  if (lower.includes('salah')) return 1;
  return undefined;
}

function finalizeParsedItem(q: PaiQuestion, extraWarnings: string[] = []): ParsedAiQuestionItem {
  const warnings = [...extraWarnings];
  const finalized: PaiQuestion = {
    ...q,
    id: q.id || makeId(),
    tp: q.tp?.trim() || 'Materi PAI',
    q: q.q.trim(),
    konsep: q.konsep?.trim() || 'Pahami konsep inti dari pembahasan jawaban.',
    bahas: q.bahas?.trim() || 'Pelajari kembali materi dan kunci jawaban pada kartu ini.',
  };

  if (finalized.type === 'pg' || finalized.type === 'bs') {
    let opts = (finalized.opsi || []).map(stripOptionPrefix).filter(Boolean);
    if (finalized.type === 'bs' && opts.length < 2) {
      opts = ['Benar', 'Salah'];
    }
    if (opts.length > 4) {
      opts = opts.slice(0, 4);
      warnings.push('Opsi lebih dari 4 dipangkas menjadi A–D agar cocok di Arena 3D.');
    }
    finalized.opsi = opts;
    if (finalized.jawab === undefined || finalized.jawab < 0 || finalized.jawab >= opts.length) {
      finalized.jawab = 0;
      warnings.push('Kunci jawaban belum terdeteksi jelas, otomatis disetel ke opsi A (silakan cek).');
    }
  }

  const arenaCompatible =
    (finalized.type === 'pg' || finalized.type === 'bs') &&
    Array.isArray(finalized.opsi) &&
    finalized.opsi.length >= 2 &&
    finalized.opsi.length <= 4 &&
    typeof finalized.jawab === 'number' &&
    finalized.jawab >= 0 &&
    finalized.jawab < finalized.opsi.length;

  return { question: finalized, arenaCompatible, warnings };
}

function tryParseJsonQuestions(rawInput: string): ParsedAiQuestionItem[] | null {
  let cleaned = rawInput.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const firstBracket = cleaned.indexOf('[');
  const firstBrace = cleaned.indexOf('{');
  let candidate = cleaned;
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    const lastBracket = cleaned.lastIndexOf(']');
    if (lastBracket > firstBracket) candidate = cleaned.slice(firstBracket, lastBracket + 1);
  } else if (firstBrace !== -1) {
    const lastBrace = cleaned.lastIndexOf('}');
    if (lastBrace > firstBrace) candidate = cleaned.slice(firstBrace, lastBrace + 1);
  } else {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return null;
  }

  let rawList: Record<string, unknown>[] = [];
  if (Array.isArray(parsed)) {
    rawList = parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'));
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.soal)) {
      rawList = obj.soal as Record<string, unknown>[];
    } else if (Array.isArray(obj.questions)) {
      rawList = obj.questions as Record<string, unknown>[];
    } else if (Array.isArray(obj.mapel)) {
      (obj.mapel as Record<string, unknown>[]).forEach((m) => {
        if (m && Array.isArray(m.soal)) {
          rawList.push(...(m.soal as Record<string, unknown>[]));
        }
      });
    } else if (obj.q || obj.pertanyaan || obj.question) {
      rawList = [obj];
    }
  }

  if (rawList.length === 0) return null;

  const items: ParsedAiQuestionItem[] = [];
  for (const raw of rawList) {
    const qText = String(raw.q || raw.pertanyaan || raw.question || raw.soal || '').trim();
    if (!qText) continue;

    const rawOpsi = Array.isArray(raw.opsi)
      ? raw.opsi
      : Array.isArray(raw.options)
      ? raw.options
      : Array.isArray(raw.pilihan)
      ? raw.pilihan
      : undefined;
    const opsi = rawOpsi ? rawOpsi.map((o) => stripOptionPrefix(String(o))) : undefined;
    const type = normalizeQuestionType(raw.type || raw.jenis, opsi);

    const rawAns = raw.jawab ?? raw.kunci ?? raw.answer ?? raw.jawaban;
    let jawab: number | undefined;
    if (type === 'pg' || type === 'bs') {
      const len = opsi?.length || (type === 'bs' ? 2 : 4);
      jawab = parseAnswerIndex(rawAns, len, type === 'bs');
      if (jawab === undefined && typeof rawAns === 'string' && opsi) {
        const idxByText = opsi.findIndex(
          (o) => o.toLowerCase() === rawAns.trim().toLowerCase()
        );
        if (idxByText >= 0) jawab = idxByText;
      }
    }

    const jawabanTeks = Array.isArray(raw.jawabanTeks)
      ? raw.jawabanTeks.map((s) => String(s).toLowerCase().trim()).filter(Boolean)
      : type === 'isian' && typeof rawAns === 'string'
      ? rawAns
          .split(/[,;/|]/)
          .map((s) => s.toLowerCase().trim())
          .filter(Boolean)
      : undefined;

    const pasangan = Array.isArray(raw.pasangan)
      ? raw.pasangan
          .map((p) => {
            const pair = p as Record<string, unknown>;
            return {
              kiri: String(pair.kiri || pair.left || '').trim(),
              kanan: String(pair.kanan || pair.right || '').trim(),
            };
          })
          .filter((p) => p.kiri && p.kanan)
      : undefined;

    const urutan = Array.isArray(raw.urutan)
      ? raw.urutan.map((u) => String(u).trim()).filter(Boolean)
      : undefined;

    items.push(
      finalizeParsedItem({
        id: makeId('aij'),
        type,
        tp: String(raw.tp || raw.topik || raw.topic || 'Materi PAI').trim(),
        q: qText,
        arab: raw.arab ? String(raw.arab).trim() : undefined,
        latin: raw.latin ? String(raw.latin).trim() : undefined,
        opsi,
        jawab,
        jawabanTeks,
        pasangan,
        urutan,
        konsep: String(raw.konsep || raw.intisari || '').trim(),
        bahas: String(raw.bahas || raw.pembahasan || raw.penjelasan || '').trim(),
      })
    );
  }

  return items.length > 0 ? items : null;
}

function splitInlineOptions(line: string): string[] | null {
  // Handle single-line options like: "A. Satu   B. Dua   C. Tiga   D. Empat"
  const matches = Array.from(line.matchAll(/(?:^|\s+)\(?([A-Da-d])\)?[.)]\s+/g));
  if (matches.length < 2) return null;
  const results: string[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = (matches[i].index ?? 0) + matches[i][0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? line.length) : line.length;
    const val = line.slice(start, end).trim();
    if (val) results.push(val);
  }
  return results.length >= 2 ? results : null;
}

function parsePlainTextAbcdQuestions(rawInput: string): ParsedAiQuestionItem[] {
  const lines = rawInput
    .replace(/\r\n/g, '\n')
    .replace(/```[^\n]*\n?/g, '')
    .split('\n');

  // Group lines into question blocks
  const blocks: string[][] = [];
  let curBlock: string[] = [];

  const isQuestionStart = (rawLine: string) => {
    const clean = cleanMarkdownText(rawLine);
    return (
      /^(?:soal\s*(?:no\.?)?\s*|no\.?\s*)?\d{1,2}\s*[.)]\s+\S+/i.test(clean) ||
      /^#{1,4}\s*(?:soal\s*)?\d+/i.test(rawLine.trim())
    );
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (curBlock.length > 0) {
        blocks.push(curBlock);
        curBlock = [];
      }
      continue;
    }

    if (isQuestionStart(trimmed) && curBlock.length > 0) {
      // Check if previous block already seems to have options or answer -> definitely new question
      const hasBody = curBlock.some(
        (l) =>
          /^\(?[A-Da-d]\)?[.)]\s+/.test(cleanMarkdownText(l)) ||
          /^(?:kunci|jawaban|jawab|answer)\s*:/i.test(cleanMarkdownText(l))
      );
      if (hasBody) {
        blocks.push(curBlock);
        curBlock = [];
      }
    }
    curBlock.push(trimmed);
  }
  if (curBlock.length > 0) blocks.push(curBlock);

  const items: ParsedAiQuestionItem[] = [];

  for (const block of blocks) {
    const questionLines: string[] = [];
    const opsi: string[] = [];
    let tp = '';
    let arab = '';
    let latin = '';
    let konsep = '';
    let bahas = '';
    let rawAnswer = '';
    let explicitBs = false;
    let explicitIsian = false;

    for (const rawLine of block) {
      const clean = cleanMarkdownText(rawLine);
      if (!clean) continue;

      const metaMatch = clean.match(
        /^(topik|tp|materi|arab|dalil|latin|kunci jawaban|kunci|jawaban|jawab|answer|konsep|inti|pembahasan|bahas|penjelasan|tipe)\s*[:\-]\s*(.+)$/i
      );

      if (metaMatch) {
        const key = metaMatch[1].toLowerCase();
        const val = metaMatch[2].trim();
        if (key === 'topik' || key === 'tp' || key === 'materi') tp = val;
        else if (key === 'arab' || key === 'dalil') arab = val;
        else if (key === 'latin') latin = val;
        else if (key === 'konsep' || key === 'inti') konsep = val;
        else if (key === 'pembahasan' || key === 'bahas' || key === 'penjelasan') bahas = val;
        else if (key === 'tipe') {
          if (val.toLowerCase().includes('b/s') || val.toLowerCase().includes('benar')) explicitBs = true;
          if (val.toLowerCase().includes('isian')) explicitIsian = true;
        } else if (
          key === 'kunci' ||
          key === 'kunci jawaban' ||
          key === 'jawaban' ||
          key === 'jawab' ||
          key === 'answer'
        ) {
          rawAnswer = val;
        }
        continue;
      }

      const inlineOpts = splitInlineOptions(clean);
      if (inlineOpts) {
        opsi.push(...inlineOpts);
        continue;
      }

      const singleOptMatch = clean.match(/^\(?([A-Ea-e])\)?[.)]\s+(.+)$/);
      if (singleOptMatch) {
        opsi.push(singleOptMatch[2].trim());
        continue;
      }

      // Skip markdown horizontal rules or section headings like "---" or "Bagian A"
      if (/^[-=*_]{3,}$/.test(clean)) continue;

      let qPart = clean
        .replace(/^#{1,4}\s*/, '')
        .replace(/^(?:soal\s*(?:no\.?)?\s*|no\.?\s*)?\d{1,2}\s*[.)]\s*/i, '')
        .trim();

      if (/^\[?\s*(?:b\/s|benar\s*\/?\s*salah|bs)\s*\]?/i.test(qPart)) {
        explicitBs = true;
        qPart = qPart.replace(/^\[?\s*(?:b\/s|benar\s*\/?\s*salah|bs)\s*\]?[:\s\-]*/i, '').trim();
      } else if (/^\[?\s*isian\s*\]?/i.test(qPart)) {
        explicitIsian = true;
        qPart = qPart.replace(/^\[?\s*isian\s*\]?[:\s\-]*/i, '').trim();
      }

      if (qPart) questionLines.push(qPart);
    }

    const qText = questionLines.join(' ').trim();
    if (!qText || (opsi.length === 0 && !rawAnswer)) {
      continue;
    }

    // Determine type
    const ansLower = rawAnswer.toLowerCase();
    const looksLikeBsAnswer =
      ansLower.startsWith('benar') || ansLower.startsWith('salah');
    const looksLikeBsOptions =
      opsi.length === 2 &&
      opsi[0].toLowerCase().includes('benar') &&
      opsi[1].toLowerCase().includes('salah');

    let type: QuestionType = 'pg';
    if (explicitBs || looksLikeBsOptions || (opsi.length === 0 && looksLikeBsAnswer)) {
      type = 'bs';
    } else if (explicitIsian || (opsi.length === 0 && rawAnswer)) {
      type = 'isian';
    }

    if (type === 'isian') {
      const keywords = rawAnswer
        .split(/[,;/|]/)
        .map((s) => s.toLowerCase().trim())
        .filter(Boolean);
      items.push(
        finalizeParsedItem({
          id: makeId('ait'),
          type: 'isian',
          tp: tp || 'Materi PAI',
          q: qText,
          arab: arab || undefined,
          latin: latin || undefined,
          jawabanTeks: keywords.length > 0 ? keywords : ['allah'],
          konsep,
          bahas,
        })
      );
    } else {
      const finalOpts =
        type === 'bs' && opsi.length < 2 ? ['Benar', 'Salah'] : opsi;
      let jawab = parseAnswerIndex(rawAnswer, finalOpts.length, type === 'bs');
      if (jawab === undefined && rawAnswer) {
        const byText = finalOpts.findIndex(
          (o) => o.toLowerCase() === rawAnswer.toLowerCase()
        );
        if (byText >= 0) jawab = byText;
      }
      items.push(
        finalizeParsedItem({
          id: makeId('ait'),
          type,
          tp: tp || 'Materi PAI',
          q: qText,
          arab: arab || undefined,
          latin: latin || undefined,
          opsi: finalOpts,
          jawab,
          konsep,
          bahas,
        })
      );
    }
  }

  return items;
}

export function parseAiQuestionsInput(rawInput: string): ParsedAiResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { items: [], detectedFormat: 'empty', errors: [] };
  }

  const jsonItems = tryParseJsonQuestions(trimmed);
  if (jsonItems && jsonItems.length > 0) {
    return { items: jsonItems, detectedFormat: 'json', errors: [] };
  }

  const textItems = parsePlainTextAbcdQuestions(trimmed);
  if (textItems.length > 0) {
    return { items: textItems, detectedFormat: 'abcd', errors: [] };
  }

  return {
    items: [],
    detectedFormat: 'empty',
    errors: [
      'Belum menemukan soal yang valid. Pastikan memakai format JSON atau teks bernomor dengan opsi A/B/C/D serta baris "Kunci: ...".',
    ],
  };
}
