// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Fragment, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHistoryBack } from '../../src/utils/use_history_back';

/** The state of the page's own entry, to tell it from an overlay's. */
const HOME = { page: 'home' };

/** The overlay whose entry the history is on; null for the entry of a page. */
function overlayIdOf(state: unknown): number | null {
  return typeof state === 'object' && state !== null && 'id' in state ? (state.id as number) : null;
}

/** Shown while `open` says so: the test closes it. */
function Overlay({
  open,
  onClose,
  name = 'overlay',
}: {
  open: boolean;
  onClose: () => void;
  name?: string;
}) {
  const requestClose = useHistoryBack(open, onClose);
  return <button onClick={requestClose}>close the {name}</button>;
}

/** Two overlays the page opens and closes; each asks the page to close it. */
function Page({ closes }: { closes: Record<string, () => void> }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <>
      {(['first', 'second'] as const).map((name) => (
        <Fragment key={name}>
          <button onClick={() => setOpen((shown) => ({ ...shown, [name]: true }))}>
            open the {name}
          </button>
          <Overlay
            name={name}
            open={open[name] === true}
            onClose={() => {
              setOpen((shown) => ({ ...shown, [name]: false }));
              closes[name]();
            }}
          />
        </Fragment>
      ))}
    </>
  );
}

/** jsdom leaves a history entry a task or two later: one such task. */
async function tick(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function until(done: () => boolean): Promise<void> {
  for (let i = 0; i < 10 && !done(); i++) await tick();
}

/** Outlasts whatever traversal a closing asked for. */
async function settle(): Promise<void> {
  for (let i = 0; i < 3; i++) await tick();
}

/** The page shown is the last entry: a push drops what a test before left in front of it. */
function startAtHome(): void {
  window.history.pushState(HOME, '', '/');
}

const onThePageEntry = () => overlayIdOf(window.history.state) === null;

/** Back as the shell hands it over, saying whether the WebView has a page to go back to. Tells whether the page took it. */
function backHanded(canGoBack: boolean): boolean {
  const event = new CustomEvent('gyo:backbutton', { cancelable: true, detail: { canGoBack } });
  act(() => {
    window.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

/** Back from a shell that says nothing about the history: the event as 0.4.0 of gyo made it. */
function backWithoutWord(): boolean {
  const event = new Event('gyo:backbutton', { cancelable: true });
  act(() => {
    window.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

describe('the Back the shell hands over', () => {
  beforeEach(startAtHome);

  afterEach(async () => {
    // Nothing of this test may traverse the history in the next one.
    cleanup();
    await settle();
    startAtHome();
    vi.restoreAllMocks();
  });

  it('with nothing open and no page behind, is left to the shell, which puts the app behind the one in front', () => {
    const back = vi.spyOn(window.history, 'back');

    expect(backHanded(false)).toBe(false);

    expect(back).not.toHaveBeenCalled();
  });

  it('with nothing open and a page behind, goes back there itself, and is taken', () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);

    expect(backHanded(true)).toBe(true);

    expect(back).toHaveBeenCalledTimes(1);
  });

  it('with an overlay open, closes the frontmost one through its entry, and is taken', async () => {
    const onClose = vi.fn();
    const back = vi.spyOn(window.history, 'back');
    render(<Overlay open onClose={onClose} />);

    expect(backHanded(true)).toBe(true);
    // The way the overlay's own 닫기 closes it: off its entry, which lands a moment later.
    expect(onClose).not.toHaveBeenCalled();
    await until(() => onClose.mock.calls.length > 0);

    expect(back).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual(HOME);
  });

  it('with two open, closes the frontmost first and the other on the next press, each told once', async () => {
    const closes = { first: vi.fn(), second: vi.fn() };
    render(<Page closes={closes} />);
    fireEvent.click(screen.getByRole('button', { name: 'open the first' }));
    const firstEntry = overlayIdOf(window.history.state);
    fireEvent.click(screen.getByRole('button', { name: 'open the second' }));

    // An overlay wins whatever the shell says about the history.
    expect(backHanded(false)).toBe(true);
    await until(() => closes.second.mock.calls.length > 0);
    expect(closes.second).toHaveBeenCalledTimes(1);
    expect(closes.first).not.toHaveBeenCalled();
    expect(overlayIdOf(window.history.state)).toBe(firstEntry);

    expect(backHanded(false)).toBe(true);
    await until(() => closes.first.mock.calls.length > 0);
    expect(closes.first).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual(HOME);
  });

  it('pressed again while the first press is still closing the overlay, closes it once', async () => {
    const onClose = vi.fn();
    const back = vi.spyOn(window.history, 'back');
    render(<Overlay open onClose={onClose} />);

    expect(backHanded(true)).toBe(true);
    expect(backHanded(true)).toBe(true);
    await until(() => onClose.mock.calls.length > 0);
    await settle();

    // One entry, one request: the second press was taken and asked for nothing more.
    expect(back).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual(HOME);
  });

  it('an overlay gone from the page is not there for Back to close', async () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    rerender(<Overlay open={false} onClose={onClose} />);
    await until(onThePageEntry);
    // What leaving its entry asked for is not Back's doing.
    back.mockClear();

    expect(backHanded(false)).toBe(false);
    expect(back).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('with no word about the history, is left to a shell that goes back itself, and still closes an overlay', async () => {
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);

    expect(backWithoutWord()).toBe(false);
    expect(back).not.toHaveBeenCalled();
    back.mockRestore();

    const onClose = vi.fn();
    render(<Overlay open onClose={onClose} />);
    expect(backWithoutWord()).toBe(true);
    await until(() => onClose.mock.calls.length > 0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('an overlay whose entry still waits for a traversal closes at once on Back', async () => {
    const closes = { first: vi.fn(), second: vi.fn() };
    render(<Page closes={closes} />);
    fireEvent.click(screen.getByRole('button', { name: 'open the first' }));
    // The first closes; its entry leaves a task or two later.
    fireEvent.click(screen.getByRole('button', { name: 'close the first' }));
    // The second opens before that has landed: a push now would be dropped, so its entry waits.
    fireEvent.click(screen.getByRole('button', { name: 'open the second' }));

    // Taken, and the frontmost one is told at once, before anything of the history moved:
    // there is no entry of its own to leave yet.
    expect(backHanded(true)).toBe(true);
    expect(closes.second).toHaveBeenCalledTimes(1);

    await until(() => closes.first.mock.calls.length > 0);
    await settle();

    // The first left through its entry, as it had asked; nothing of the second stayed on the history.
    expect(closes.first).toHaveBeenCalledTimes(1);
    expect(closes.second).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual(HOME);
    expect(window.location.pathname).toBe('/');
  });
});
