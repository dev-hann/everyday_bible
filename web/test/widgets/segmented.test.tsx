// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Segmented } from '../../src/widgets/segmented';

const options = [
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
  { value: 'system', label: '시스템' },
] as const;

describe('Segmented', () => {
  it('is a group of one choice among the options, named for what it chooses', () => {
    render(<Segmented label="테마" options={options} value="dark" onChange={() => undefined} />);

    const group = screen.getByRole('radiogroup', { name: '테마' });
    expect(group.querySelectorAll('[role="radio"]')).toHaveLength(3);
  });

  it('marks the one chosen', () => {
    render(<Segmented label="테마" options={options} value="dark" onChange={() => undefined} />);

    expect(screen.getByRole('radio', { name: '다크' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: '라이트' }).getAttribute('aria-checked')).toBe(
      'false'
    );
  });

  it('tells what was chosen', () => {
    const onChange = vi.fn();
    render(<Segmented label="테마" options={options} value="dark" onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: '시스템' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('system');
  });
});
