import { SystemBars, type SystemBarsColors } from '@gyo-community/system-bars';
import type { SystemBarsRepo } from './system_bars_repo';

/**
 * The system bars through the system-bars plugin. Where there is none, as in a
 * browser or in a shell without it, the bars stay the shell's own: nothing is
 * painted, and nothing fails.
 */
export class SystemBarsImpl implements SystemBarsRepo {
  private readonly bars: Pick<SystemBars, 'isAvailable' | 'setColors'>;

  constructor(bars: Pick<SystemBars, 'isAvailable' | 'setColors'>) {
    this.bars = bars;
  }

  async setColors(colors: SystemBarsColors): Promise<void> {
    if (!this.bars.isAvailable()) return;
    await this.bars.setColors(colors);
  }
}
