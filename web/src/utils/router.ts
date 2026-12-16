import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
/** Where each page was scrolled when the app left it by a tap, so that Back returns to the same place. */
const scrollPositions = new Map<string, number>();

function currentPath(): string {
  return window.location.pathname;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  // The app puts every page at its own scroll offset itself.
  window.history.scrollRestoration = 'manual';
  window.addEventListener('popstate', notify);
}

/** Where `path` was scrolled when the app left it by a tap, if it was. */
export function scrollPositionOf(path: string): number | undefined {
  return scrollPositions.get(path);
}

/** Puts where `path` is to open, for a page that opens where the reader was and not where the page was left. */
export function setScrollPosition(path: string, offset: number): void {
  scrollPositions.set(path, offset);
}

/** Opens `to`. The page it leaves stays in the history, so Back returns to it where it was. */
export function navigate(to: string): void {
  if (currentPath() === to) return;
  setScrollPosition(currentPath(), window.scrollY);
  window.history.pushState(null, '', to);
  notify();
}

/** The path of the page shown. */
export function usePathname(): string {
  return useSyncExternalStore(subscribe, currentPath, currentPath);
}

/** Puts `to` where the page is, in the history: Back does not return to what was shown. For the tabs of the app. */
export function replace(to: string): void {
  if (currentPath() === to) return;
  scrollPositions.delete(currentPath());
  window.history.replaceState(null, '', to);
  notify();
}

export const homePath = '/';
export const quietTimePath = '/quiet-time';
export const settingsPath = '/settings';

/**
 * Opens the app on the tab shown last, `kept`, where the app is opened at its root; nowhere else,
 * so that a page opened by its address is the page shown. Said before the app's first frame.
 */
export function openOn(kept: string | null): void {
  if (kept !== null && window.location.pathname === homePath) replace(kept);
}

const QUIET_TIME_READ = /^\/quiet-time\/(\d{4}-\d{2}-\d{2})$/;

/** The page of one day's Quiet Time, `date` being `2026-12-13`. */
export function quietTimeReadPath(date: string): string {
  return `${quietTimePath}/${date}`;
}

/** The day `path` names, when it is the page of a day's Quiet Time; null otherwise. */
export function quietTimeDateOf(path: string): string | null {
  return QUIET_TIME_READ.exec(path)?.[1] ?? null;
}
