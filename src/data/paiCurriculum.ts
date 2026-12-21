import { GradePhaseId, PaiPackage } from '../types/pai';
import { PAUD_PACKAGE } from './curriculum/paud';
import { SD_A_PACKAGE } from './curriculum/sdA';
import { SD_B_PACKAGE } from './curriculum/sdB';
import { SD_C_PACKAGE } from './curriculum/sdC';
import { SMP_PACKAGE } from './curriculum/smp';
import { SMA_PACKAGE } from './curriculum/sma';
import { UMUM_PACKAGE } from './curriculum/umum';

export const PAI_PACKAGES: Record<GradePhaseId, PaiPackage> = {
  paud: PAUD_PACKAGE,
  'sd-a': SD_A_PACKAGE,
  'sd-b': SD_B_PACKAGE,
  'sd-c': SD_C_PACKAGE,
  smp: SMP_PACKAGE,
  sma: SMA_PACKAGE,
  umum: UMUM_PACKAGE,
};
