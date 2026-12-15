// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BottomTabs } from '../../src/widgets/bottom_tabs';

describe('BottomTabs', () => {
  it('has the three tabs of the app, each named', () => {
    const tabs = { onOpenBible: vi.fn(), onOpenQuietTime: vi.fn(), onOpenSettings: vi.fn() };

    render(<BottomTabs current="bible" {...tabs} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Bible',
      'Quiet Time',
      'Settings',
    ]);
  });

  it('marks the tab shown as the page', () => {
    const tabs = { onOpenBible: vi.fn(), onOpenQuietTime: vi.fn(), onOpenSettings: vi.fn() };

    render(<BottomTabs current="quiet-time" {...tabs} />);

    expect(screen.getByRole('button', { name: 'Quiet Time' }).getAttribute('aria-current')).toBe(
      'page'
    );
    expect(screen.getByRole('button', { name: 'Bible' }).getAttribute('aria-current')).toBeNull();
  });

  it('opens each tab by its button', () => {
    const tabs = { onOpenBible: vi.fn(), onOpenQuietTime: vi.fn(), onOpenSettings: vi.fn() };
    render(<BottomTabs current="bible" {...tabs} />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quiet Time' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bible' }));

    expect(tabs.onOpenSettings).toHaveBeenCalledTimes(1);
    expect(tabs.onOpenQuietTime).toHaveBeenCalledTimes(1);
    expect(tabs.onOpenBible).toHaveBeenCalledTimes(1);
  });
});
