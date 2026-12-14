import { vi } from 'vitest';
import type { TabProps } from '../../src/pages/bible_view';

/** The ways to the other tabs, going nowhere, for a page tested alone. */
export const tabProps = (): TabProps => ({
  onOpenBible: vi.fn(),
  onOpenQuietTime: vi.fn(),
  onOpenSettings: vi.fn(),
});
