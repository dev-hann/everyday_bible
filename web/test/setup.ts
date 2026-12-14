import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// What jsdom does not have and the pages ask for: the slider wants to hear how wide it is, a sheet
// wants to scroll its content into view.
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
if (typeof Element !== 'undefined') Element.prototype.scrollIntoView ??= () => undefined;
// A canvas, on which the settings read the colors of the system bars: jsdom has the element and
// nothing behind it. A test that paints one gives its own.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}

// What a test rendered does not stay on the screen of the next one.
afterEach(() => {
  cleanup();
});
