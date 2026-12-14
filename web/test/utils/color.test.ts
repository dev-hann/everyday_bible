// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasPainting } from '../helpers/canvas';
import { hexOf } from '../../src/utils/color';

describe('hexOf', () => {
  let stop = (): void => undefined;

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
  });

  it('reads a color as the page paints it, as #rrggbb where it is opaque', () => {
    stop = canvasPainting({ 'oklch(0.22 0.015 262)': [23, 27, 34, 255] });

    expect(hexOf('oklch(0.22 0.015 262)')).toBe('#171b22');
  });

  it('keeps the alpha of a color that is not opaque', () => {
    stop = canvasPainting({ 'rgb(1 2 3 / 50%)': [1, 2, 3, 128] });

    expect(hexOf('rgb(1 2 3 / 50%)')).toBe('#01020380');
  });

  it('reads nothing into a color the page cannot paint', () => {
    stop = canvasPainting({});

    expect(hexOf('not a color')).toBeNull();
  });

  it('reads nothing into a color that paints nothing', () => {
    stop = canvasPainting({ transparent: [0, 0, 0, 0] });

    expect(hexOf('transparent')).toBeNull();
  });

  it('reads nothing where the page has no canvas', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    expect(hexOf('#ffffff')).toBeNull();
  });
});
