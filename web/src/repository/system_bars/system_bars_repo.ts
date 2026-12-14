import type { SystemBarsColors } from '@gyo-community/system-bars';

/** The system bars of the device, painted in colors the page chooses. */
export interface SystemBarsRepo {
  setColors(colors: SystemBarsColors): Promise<void>;
}
