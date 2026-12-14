/** What paints a color for the page, so that a test can stand in for its canvas. */
export interface ColorRaster {
  /** The red, green, blue and alpha of `cssColor`, 0 to 255, as the page paints it; null where it cannot paint it. */
  rgbaOf(cssColor: string): readonly [number, number, number, number] | null;
}

const canvasRaster: ColorRaster = {
  rgbaOf(cssColor) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    // A page without a canvas, a test's, cannot read a color.
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (context === null) return null;
    // What is set before: a color the page cannot paint leaves it there.
    const probe = '#010203';
    context.fillStyle = probe;
    context.fillStyle = cssColor;
    if (context.fillStyle === probe) return null;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha];
  },
};

/**
 * `cssColor`, in whatever form the page writes it, as `#rrggbb`, or as `#rrggbbaa` where it is not
 * opaque: the form a native side reads. Null where the page cannot read the color, and for one
 * that paints nothing.
 */
export function hexOf(cssColor: string, raster: ColorRaster = canvasRaster): string | null {
  const rgba = raster.rgbaOf(cssColor);
  if (rgba === null) return null;
  const [red, green, blue, alpha] = rgba;
  const hex = (value: number) => value.toString(16).padStart(2, '0');
  if (alpha === 0) return null;
  return `#${hex(red)}${hex(green)}${hex(blue)}${alpha === 255 ? '' : hex(alpha)}`;
}
