import { useCallback, useEffect, useRef, useState } from 'react';
import { onBackClose } from './back_button';

/** Ids handed out to overlays: an entry of the history says which overlay put it there. */
let lastId = 0;

/** True while a `back()` sent from here has not landed. */
let travelling = false;

/** Overlays gone from the page whose entry is still in the history. */
const toLeave = new Set<number>();

/** The overlay whose entry the `back()` on its way is leaving. */
let leaving: number | null = null;

/** The overlay whose entry `state` is; null for the entry of a page. */
function overlayId(state: unknown): number | null {
  if (typeof state !== 'object' || state === null) return null;
  const { overlay, id } = state as { overlay?: unknown; id?: unknown };
  return overlay === true && typeof id === 'number' ? id : null;
}

/** Steps back once. Nothing else of ours moves the history until that has landed. */
function goBack(): void {
  travelling = true;
  window.history.back();
}

/** Wherever the history lands, ours or the browser's doing: the entry left is gone for good. */
function onLanded(): void {
  travelling = false;
  if (leaving !== null) {
    toLeave.delete(leaving);
    leaving = null;
  }
  takeOffCurrent();
}

/**
 * Leaves the entry of an overlay that is gone, when that entry is the
 * current one. Under an overlay still shown, it waits for that to leave.
 */
function takeOffCurrent(): void {
  // Never while a traversal is on its way: the browser may drop the second.
  if (travelling) return;
  const id = overlayId(window.history.state);
  if (id === null || !toLeave.has(id)) return;
  leaving = id;
  goBack();
}

/**
 * Takes the entry of overlay `id` off the history: at once when it is the
 * current one, and otherwise once the overlays above it have left.
 */
function leave(id: number): void {
  toLeave.add(id);
  takeOffCurrent();
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', onLanded);
}

/**
 * Gives an overlay one entry of the browser history, so that system Back
 * closes the overlay before it can leave the page: a shell that hands Back
 * to the page does it through `back_button.ts`, one that goes back through
 * the history itself through the entry. Returns the way to close the
 * overlay from its own UI: it leaves that entry with `history.back()`, and
 * `onClose` runs once the entry is gone, whoever took it off.
 *
 * Overlays can sit one over another. Ids grow with the order of opening, so
 * an overlay can tell where Back landed: on the page's entry, or on that of
 * an overlay opened before it, its own entry is gone and it closes; on its
 * own entry, or on that of an overlay opened after it, it stays. The
 * entry keeps the address of the page, so a router that picks the page by
 * path is not moved.
 */
export function useHistoryBack(open: boolean, onClose: () => void): () => void {
  const [id] = useState(() => lastId++);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  // True while our entry is in the history: we are on it, or waiting for the history to step off it.
  const hasEntry = useRef(false);
  // True while our entry waits for a traversal to land before it can be put on.
  const waiting = useRef(false);
  const showing = useRef(false);

  /** Asks to close, from the overlay's own UI or from Back: one entry, one request. */
  const requestClose = useCallback(() => {
    // Asked again while leaving, or after Back took the entry: one entry, one request.
    if (!hasEntry.current) {
      // Shown, but still waiting to put its entry on: there is nothing to leave, so the page is told at once.
      if (waiting.current) {
        waiting.current = false;
        close.current();
      }
      return;
    }
    leave(id);
  }, [id]);

  useEffect(() => {
    if (!open) return;
    showing.current = true;
    // The shell's Back closes the frontmost overlay through this, as the overlay's own UI does.
    const closed = onBackClose(requestClose);

    const onPopState = (event: PopStateEvent) => {
      // On our own entry, or on that of an overlay opened after us (it is above us, and is the one leaving):
      // ours is still in the history.
      const landed = overlayId(event.state);
      if (landed !== null && landed >= id) return;
      // On the entry of the page, or of an overlay opened before us: ours is gone.
      hasEntry.current = false;
      close.current();
    };
    const show = () => {
      // A traversal is on its way: a push now would be dropped by the browser.
      if (travelling) {
        waiting.current = true;
        window.addEventListener('popstate', show, { once: true });
        return;
      }
      waiting.current = false;
      if (!hasEntry.current) {
        window.history.pushState({ overlay: true, id }, '', window.location.pathname);
        hasEntry.current = true;
      }
      window.addEventListener('popstate', onPopState);
    };
    show();

    return () => {
      showing.current = false;
      closed();
      window.removeEventListener('popstate', show);
      window.removeEventListener('popstate', onPopState);
      // A moment later, not now: an effect that runs again at once keeps the
      // entry (React StrictMode and Fast Refresh start one that way).
      queueMicrotask(() => {
        if (showing.current || !hasEntry.current) return;
        hasEntry.current = false;
        leave(id);
      });
    };
  }, [open, id, requestClose]);

  return requestClose;
}
