# Development

Environment setup and commands. The app is the web app in `web/`; `shell/` is the Android project that shows it.

## Prerequisites

- Node 24 — what CI runs the checks on, and what the shell is built with. Node 24 or later works locally: this machine has a single global Node (nvm, latest LTS), so run commands as they are written.
- For the shell: JDK 17 and Android SDK platform 36. `gyo doctor` says whether both are there.
- The gyo CLI (`@gyo-framework/cli` 0.4.0): `npm install -g @gyo-framework/cli`, or run it from a checkout of the gyo repository (`node <gyo>/cli/dist/index.js …`).
- An emulator or a phone with USB debugging, to run the shell on it.

## Setup

```bash
npm install               # at the root: installs husky, which activates the git hooks
npm install --prefix web  # the app's dependencies, the gyo plugins among them
```

The root `package.json` is there for the hooks only.

## Run

The web app's dev server:

```bash
npm run dev --prefix web   # port 3000; a phone on the same network can reach it
```

The shell: with the default `development` profile, `gyo run` starts this server itself, builds a debug APK, installs it on the device and opens it. The command, the profiles (`development`, `dev-server`, `standalone`) and how to run the server and the shell separately are in [`shell/README.md`](../shell/README.md).

In a plain browser the dev server shows every screen, and the Bible with it: it is read from the web app's own origin. The Quiet Time, the update check and the meditation audio need the shell, which relays the requests and plays the audio; in a browser the day's card says it could not be read, the version row asks nothing, and the audio bar says it cannot play.

## Test

```bash
npm run test --prefix web   # all tests, once
make check                  # changeset check + lint + format check + typecheck + tests + build
```

One test file, and the conventions the tests follow: [TESTING_POLICY.md](TESTING_POLICY.md).

## Analyze

```bash
npm run lint --prefix web          # eslint .
npm run typecheck --prefix web     # tsc -b
npm run format:check --prefix web  # prettier --check .
```

Must pass before committing. Both hooks — `.husky/pre-commit` and `.husky/pre-push` — run `make check`, which is the changeset check (a change to what ships under `web/` has its changeset in `web/.changeset/`), these three, the tests and the build, so neither a commit nor a push goes through with a change that has no changeset, a lint error, a type error, a failing test or a failing build. `make fix` formats and applies ESLint's fixes; `make clean` removes what a check leaves behind.

Commit messages follow Conventional Commits. `.husky/commit-msg` accepts `feat|fix|refactor|test|docs|chore|style|ci|build|perf(scope): description`.

## Build

```bash
npm run build --prefix web     # tsc -b && vite build → web/dist, with the service worker
npm run preview --prefix web   # serves web/dist locally
```

The Android shell is built by `gyo run` (a debug APK, for a device) and by GitHub Actions (the signed APK): `shell/README.md`, and Deploy and release below.

## Project Structure

| Path | What it is |
|------|------------|
| `web/` | The app: React 19, Vite, TypeScript, Tailwind 4, shadcn/ui, lucide-react; Vitest for the tests. Source in `web/src/`, tests in `web/test/`, the samples of the Quiet Time API in `web/test/fixtures/qt/`. |
| `web/public/data/bible.json` | The Bible, as the Flutter app bundled it. |
| `web/wrangler.jsonc` | How the web app is deployed: a Cloudflare Worker that holds `web/dist`. |
| `web/.changeset/` | The changesets of the web app: one is committed with every change to what ships, in Korean. `deploy-web.yml` raises `version` of `web/package.json` from them and writes `web/CHANGELOG.md`. |
| `shell/` | The Android shell, a gyo project. `shell/gyo.config.json` has its profiles, package name, version and icon; `shell/lib` is a symlink to `../web`. |
| `docs/` | This documentation; [`AGENTS.md`](../AGENTS.md) is the index. |
| `.github/workflows/` | `deploy-web.yml` and `build-shell.yml`: the deploy of the web app and the build of the shell. |
| `Makefile` | `check`, `fix`, `clean`. |
| `.husky/` | The git hooks: `pre-commit`, `pre-push`, `commit-msg`. |

The layers of `web/src/` are described in [ARCHITECTURE.md](ARCHITECTURE.md).

## Deploy and Release

- **The web app is a static site.** `npm run build --prefix web` writes `web/dist`; a Cloudflare Worker holds those files and runs no code (`web/wrangler.jsonc`), answering with `index.html` where there is no file. The shell's `standalone` profile opens the deployed address, so a change to `web/` reaches every installed app without a new APK. Deploying by hand: [`web/README.md`](../web/README.md) (배포).
- **GitHub Actions does both on a push to `main`.** A change under `web/` is checked, versioned from its changesets, built and deployed (`deploy-web.yml`); a change under `shell/` or to the gyo plugins builds the signed APK (`build-shell.yml`).
- **The web app has a version of its own**, `version` in `web/package.json`, never compared with the APK's and never tagged. A change to what ships under `web/` is committed with a changeset (`cd web && npx changeset add`; `web/.changeset/README.md`) or `make check` fails and nothing is deployed.
- **A release is a pushed `v<version>` tag.** The tag must equal `version` in `shell/gyo.config.json`, and the notes of the release are the tag's section of `RELEASE_NOTES.md`; a tag without one is not released. A change that is not released yet leaves its note under `## 다음 버전` of that file, which a release renames to its tag. The Release goes to every user of the app — of the Flutter app up to 3.3.1 too, whose own updater offers it: pushing the tag is the user's decision, not a step of development. A tag on the commit that raised the web app's version (`[skip ci]` in its message) starts no workflow by itself: `gh workflow run build-shell.yml --ref v<version>` starts it. Details: [`README.md`](../README.md) (배포) and [`shell/README.md`](../shell/README.md) (릴리스).

## Checking on a Device

No test reaches the native relay or the player. After a change to `relay_client.ts`, to the request settings of `service_locator.ts`, or to a gyo plugin, open the Quiet Time tab in the shell that runs against the dev server: the card of the day says either the day's title or that it could not be read. A change to the player is heard the same way: the bar under the reader of a day plays the meditation, and goes on when the app goes behind another. A change to the system bars is seen at the top and at the bottom of the screen: they take the color of the app bar and of the tab bar, and change with the theme chosen in Settings. A change to the sheet of the Bible, or to its search, is seen with the keyboard up, by a real tap on its field: the shell resizes the WebView (`adjustResize`), the sheet takes 88 % of what is left, and what is found has to be whole above the keyboard; choosing it puts the keyboard away.

The first launch needs a network; the second does not ([ARCHITECTURE.md](ARCHITECTURE.md), The App Without a Network). To see that, stop the server the shell loads and open the app again: the Bible is there.

### A stale service worker

A dev server and a preview of a build on the same port share an address, and a service worker belongs to the address. After a preview, the dev server's page may be served from what the preview's worker kept — an older build, with bugs since fixed. In the page (DevTools, or the `chrome://inspect` of the WebView): `navigator.serviceWorker.getRegistrations()` then `unregister()` on each, and `caches.keys()` then `caches.delete()` on each; reload.

### Driving the page from the desktop

A debug build has WebView debugging on (`gyo debug android`). Over the DevTools protocol the page can be read and its functions called; two things are not what a finger does:

- A `click()` from a script is no user activation. Without one, Chromium's history manipulation intervention marks the document's `pushState` entries skippable for Back: `WebView.canGoBack()` says false while `history.back()` from the page still works. Tap through `adb shell input tap`, in an app that is in front, to see what a reader sees.
- `console.log` of the page reaches `adb logcat -d -s WebView-Console:I`.
