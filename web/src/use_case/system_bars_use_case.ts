import type { SystemBarsColors } from '@gyo-community/system-bars';
import type { Result } from '../model/result';
import type { SystemBarsRepo } from '../repository/system_bars/system_bars_repo';
import { BaseUseCase } from './base_use_case';

/** The system bars of the device, in the colors of the page. */
export class SystemBarsUseCase extends BaseUseCase {
  private readonly repo: SystemBarsRepo;

  constructor(repo: SystemBarsRepo) {
    super();
    this.repo = repo;
  }

  /** Paints the bars in `colors`. What goes wrong is answered and not thrown, as everywhere. */
  paint(colors: SystemBarsColors): Promise<Result<void>> {
    return this.guard(() => this.repo.setColors(colors));
  }
}
