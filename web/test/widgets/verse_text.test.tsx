// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VerseText } from '../../src/widgets/verse_text';

describe('VerseText', () => {
  it('shows the number of the verse and its text', () => {
    render(<VerseText number={3} text="하나님이 가라사대 빛이 있으라 하시니라" />);

    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('하나님이 가라사대 빛이 있으라 하시니라')).toBeTruthy();
  });
});
