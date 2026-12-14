import { vi } from 'vitest';

const HEX = /^#[\da-f]{6}$/i;

/**
 * A canvas for what reads a color in a test: it paints what `pixels` names, by
 * the color it was asked for, and nothing else. A color it does not know leaves
 * what was set before, as a canvas leaves a value it cannot read. What it
 * returns stops it.
 */
export function canvasPainting(pixels: Record<string, readonly number[]>): () => void {
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    let painted = '';
    return {
      set fillStyle(color: string) {
        if (color in pixels || HEX.test(color)) painted = color;
      },
      get fillStyle() {
        return painted;
      },
      fillRect: () => undefined,
      getImageData: () => ({ data: Uint8ClampedArray.from(pixels[painted] ?? [0, 0, 0, 0]) }),
    } as unknown as RenderingContext;
  });
  return () => getContext.mockRestore();
}
