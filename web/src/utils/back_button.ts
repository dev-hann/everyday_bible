/**
 * What the shell hands the page when Back is pressed: whether the WebView
 * has a page to go back to, which the page cannot see by itself.
 */
interface BackButtonEvent extends Event {
  readonly detail?: { canGoBack?: boolean };
}

/** The overlays that are open, the frontmost last, each with the way its own UI closes it. */
const closers: Array<() => void> = [];

/**
 * Says that an overlay is open, over the ones already open, and that `close`
 * is how it is closed from its own UI. Returns what says it is closed.
 */
export function onBackClose(close: () => void): () => void {
  closers.push(close);
  return () => {
    const at = closers.lastIndexOf(close);
    if (at >= 0) closers.splice(at, 1);
  };
}

/**
 * Back, as the shell hands it over: the page decides, and takes the press
 * (`preventDefault()`) whenever there is something for it to do. A press it
 * leaves puts the app behind the one in front.
 *
 * An overlay open: the frontmost one closes, the way its own 닫기 closes it,
 * through the entry it put on the history. Otherwise, with a page before
 * this one, the page goes back there itself. Only the shell sees the whole
 * history of the WebView, so it says whether there is one, in the event.
 *
 * A shell that does not hand Back over goes back through the history
 * itself: those entries are what close an overlay there.
 */
function onBackButton(event: BackButtonEvent): void {
  const close = closers[closers.length - 1];
  if (close !== undefined) {
    event.preventDefault();
    close();
    return;
  }
  if (event.detail?.canGoBack === true) {
    event.preventDefault();
    window.history.back();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('gyo:backbutton', onBackButton);
}
