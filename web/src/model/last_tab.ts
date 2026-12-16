/**
 * The tabs the app opens on: the Bible and the Quiet Time. The settings are no place to open on:
 * they are gone to from a tab, and are left for one.
 */
export type LastTab = '/' | '/quiet-time';

/** The tab `path` is, when it is one the app opens on; null for every other page. */
export function lastTabOf(path: string): LastTab | null {
  return path === '/' || path === '/quiet-time' ? path : null;
}

/**
 * The tab kept, out of what was stored. Nothing for what is not one: it is read at every opening
 * of the app, which then opens on the Bible.
 */
export function parseLastTab(json: unknown): LastTab | null {
  return json === '/' || json === '/quiet-time' ? json : null;
}
