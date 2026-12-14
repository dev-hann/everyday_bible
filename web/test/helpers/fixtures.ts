import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The samples the tests read, as their servers sent them: test/fixtures/ of the web app.
// The path is resolved with node:path on purpose: Vite rewrites `new URL(path, import.meta.url)`
// into an address it serves, which is not a path on disk.
const here = dirname(fileURLToPath(import.meta.url));
const fixturesDirectory = resolve(here, '../fixtures');

export function readFixture(name: string): string {
  return readFileSync(resolve(fixturesDirectory, name), 'utf8');
}

/** A JSON sample, read and parsed. */
export function readJson<T = unknown>(name: string): T {
  return JSON.parse(readFixture(name)) as T;
}
