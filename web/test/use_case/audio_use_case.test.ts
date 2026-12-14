// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { AudioImpl } from '../../src/repository/audio/audio_impl';
import { AudioUseCase } from '../../src/use_case/audio_use_case';

describe('AudioUseCase', () => {
  it('says whether there is a player, as the repository does', () => {
    expect(new AudioUseCase(new AudioImpl({ isAvailable: () => false } as never)).available()).toBe(
      false
    );
  });
});
