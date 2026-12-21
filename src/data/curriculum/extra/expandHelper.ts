import { PaiQuestion, PaiSubjectBuilding } from '../../../types/pai';

export function applyExtraQuestions(
  mapel: PaiSubjectBuilding[],
  extra: Record<string, PaiQuestion[]>
): PaiSubjectBuilding[] {
  return mapel.map((b) => {
    const add = extra[b.id] ?? [];
    return {
      ...b,
      waktu: Math.max(b.waktu, 240),
      jumlah: 10,
      soal: [...b.soal, ...add],
    };
  });
}
