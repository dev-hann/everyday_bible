import { describe, expect, it } from 'vitest';
import { lastTabOf, parseLastTab } from '../../src/model/last_tab';

describe('lastTabOf', () => {
  it('is the Bible and the Quiet Time by their paths', () => {
    expect(lastTabOf('/')).toBe('/');
    expect(lastTabOf('/quiet-time')).toBe('/quiet-time');
  });

  it('is nothing for the settings, a page under a tab, and any other path', () => {
    expect(lastTabOf('/settings')).toBeNull();
    expect(lastTabOf('/quiet-time/2026-12-13')).toBeNull();
    expect(lastTabOf('/nowhere')).toBeNull();
  });
});

describe('parseLastTab', () => {
  it('reads a tab that was kept', () => {
    expect(parseLastTab('/')).toBe('/');
    expect(parseLastTab('/quiet-time')).toBe('/quiet-time');
  });

  it('reads nothing into what is not one', () => {
    expect(parseLastTab('/settings')).toBeNull();
    expect(parseLastTab(null)).toBeNull();
    expect(parseLastTab({ tab: '/' })).toBeNull();
  });
});
