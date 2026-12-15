# AGENTS.md

Guidelines for AI coding agents working on this project.

## Architecture & Conventions

- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — 4-layer rules (Service → Repository → UseCase → Provider) under `web/src/`, the shell, and what is kept for iOS
- Naming: [docs/NAMING_CONVENTIONS.md](docs/NAMING_CONVENTIONS.md) — `*_repo`/`*_impl`, `*_use_case`, `*_notifier`, `*_view`
- Code style: [docs/CODE_STYLE.md](docs/CODE_STYLE.md) — TypeScript, `Result` instead of thrown errors
- Testing: [docs/TESTING_POLICY.md](docs/TESTING_POLICY.md) — Vitest; tests mirror `web/src/`
- Development: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — running the web app and the shell
- Design: [docs/DESIGN.md](docs/DESIGN.md) — tokens, the grid, the names a screen reader hears

The app is the web app (`web/`) shown by its Android shell (`shell/`). Until 2026-12-14 it was a Flutter app: its last version is the tag `v3.3.1`, and nothing of it is in the repository any more. Do not bring Flutter back, and do not add the AI chat (ADR-0012, on hold), unless the user asks for it.

## Key Files

- `web/src/service/service_locator.ts` — where the dependencies are assembled (`bibleUseCase()`, `quietTimeUseCase()`, …), and how the Quiet Time API and the GitHub API are asked
- `web/src/model/bible.ts`, `web/src/model/quiet_time.ts` — the readers of the Bible and of the Quiet Time API
- `web/src/provider/state_notifier.ts` — `StateNotifier` and `useNotifierState`, the base of every provider
- `web/src/utils/router.ts`, `web/src/app.tsx` — the paths, the tabs, and the page shown for a path
- `web/src/index.css` — the tokens of the two themes, and the text sizes
- `web/src/provider/update_provider.ts`, `web/src/widgets/update_row.tsx` — the update of the app ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), The Update of the App)
- `web/vite.config.ts` — the service worker that keeps the app and the Bible for a launch with no network
- `web/wrangler.jsonc` — how the web app is deployed (`web/README.md`, 배포)
- `web/.changeset/` — the changesets of the web app: a change to what ships under `web/` is committed with one, in Korean. `deploy-web.yml` raises `version` of `web/package.json` from them and writes `web/CHANGELOG.md`; neither is done by hand
- `shell/` — the gyo WebView shell; its `lib/` is a symlink to `../web`; `shell/gyo.config.json` holds its profiles, package name, version and icon. See `shell/README.md`
- `.github/workflows/` — `deploy-web.yml` (the web app to Cloudflare), `build-shell.yml` (the signed APK; a Release on a `v*` tag, with the notes of that tag's section of `RELEASE_NOTES.md`)
- `web/test/fixtures/qt/` — the Quiet Time API's answers, as it sent them

## Layers

- `service/` → `repository/` → `use_case/` → `provider/`, with `model/`, `utils/`, `pages/` and `widgets/`, all under `web/src/`. A widget's file is its description.
- A provider is a notifier class on `StateNotifier`, tested without React, and a hook next to it that binds the notifier to a screen. Only a `pages/*_view.tsx` reads providers; a widget receives data and `on*` callbacks.
- The Bible is read from the web app's own origin (`fetch('/data/bible.json')`). The Quiet Time API and the GitHub API are asked through the native relay (`@gyo-community/http`): they answer another origin. The meditation audio is played by the native plugin (`@gyo-community/audio`). The system bars are painted by the native plugin (`@gyo-community/system-bars`), in the colors of the page's theme.

## Native access: the shell and iOS

iOS is not built today (`platforms.ios.enabled` is false in `shell/gyo.config.json`). It stays an add-on, so:

- The page reaches the device only through a gyo plugin package. Never through `window.androidBridge`, and never through an API only Android has.
- Where a plugin is missing, the feature gives way instead of failing: the update row asks nothing, the audio bar says it cannot play, the system bars stay the shell's own. `isAvailable()` says whether there is one. So it is where the shell's plugin is older than what the page was built with: a shell with the audio plugin of before 0.2.0 is offered neither the speed nor the sleep timer, by what the player says of its state (`adjustable` of `AudioView`).
- The layout keeps clear of the notch and the home indicator with `env(safe-area-inset-*)` (`viewport-fit=cover` in `web/index.html`); the Android shell does that itself.

## Design System

shadcn/ui for React with Tailwind (`web/src/components/ui/`, added with the shadcn CLI) and `lucide-react` icons. [docs/DESIGN.md](docs/DESIGN.md) is the guide:

- Two themes, light and dark, and the system's; semantic tokens only (`primary`, `foreground`, `mutedForeground`, `muted`, `border`, `destructive`) — no raw colour values outside `web/src/index.css`.
- 8pt grid (multiples of 4), screen padding 16, touch targets 44px.
- The text size setting scales text and nothing else: lengths are in pixels (`--spacing: 4px`), text in rem.
- Color is never the only signal of a state; every interactive element has an accessible name.

## Mandatory Checks Before Committing

The pre-commit and the pre-push hooks (husky) run:

```bash
npm run check --prefix web   # changeset check, lint, format check, typecheck, test, build
```

All must pass, and every test passes: none is skipped (`it.skip`, `describe.skip`, `it.todo` and `test.only` are not used). Or run `make check`. Commit messages follow Conventional Commits; the `commit-msg` hook enforces them.

A change to what ships under `web/` is committed with a changeset in `web/.changeset/`, or the commit does not happen (`cd web && npx changeset add`; `web/.changeset/README.md`).

A skip marker in a commit message — `[skip ci]` and its like — keeps the push from starting any workflow: the web app is not deployed. Write it only when that is meant.

Pushing a `v*` tag publishes the Release that every user of the app is offered. The user decides a release.

## Commands

| Command                    | Description                                                                        |
|----------------------------|------------------------------------------------------------------------------------|
| `make check`               | changeset check + lint + format check + typecheck + test + build of the web app (run before a commit) |
| `make fix`                 | format + auto-fix lint                                                             |
| `make clean`               | remove what a check leaves behind                                                  |
| `npm run dev --prefix web` | the dev server, on port 3000                                                       |
| `cd shell && … gyo run`    | the shell on a device: `shell/README.md`                                           |

## When Adding a New Feature

1. **model/** — the types in `web/src/model/`, and a failure if one is needed
2. **repository/** — `web/src/repository/<feature>/<feature>_repo.ts` + `<feature>_impl.ts`
3. **use_case/** — `*_use_case.ts` (`XxxUseCase` class, private deps, a `Result` back)
4. **service/service_locator.ts** — assemble it (interface ← impl)
5. **provider/** — a notifier class on `StateNotifier`, and the hook next to it
6. **pages/** — `*_view.tsx`, the only place that reads providers
7. **widgets/** — reusable UI, if needed: data and `on*` callbacks
8. **Tests** — mirror `web/src/` under `web/test/`; run `make check`
9. **Final check** — `make check` passes, with the changeset of what ships in `web/.changeset/` beside the code; then commit

## Prohibited Actions

- "what" comments that restate what the code already expresses (allowed: concise "why" comments for non-obvious behavior, design intent, or regression rationale; exported APIs keep a `/** */` doc comment)
- Committing code with failing tests, or with lint or type errors
- Skipping `make check` before committing
- Skipping tests: every test must pass
- Provider calling Repository/Service directly (skip UseCase)
- Depending on an impl class where the abstract interface exists (`*_repo.ts`)
- Provider imports or provider hooks inside `web/src/widgets/` (provider access is confined to `pages/*_view.tsx`)
- A second page-level component in a `*_view.tsx` file (extract to `web/src/widgets/`)
- Non-`on*` callback names on widget props
- Raw colour values outside `web/src/index.css` for anything new
- Reformatting `web/public/data/bible.json` or anything under `web/test/fixtures/` (both are in `web/.prettierignore`)
- Committing a change to what ships under `web/` without a changeset in `web/.changeset/`, or raising `version` of `web/package.json` by hand
- Putting a secret or a private address in the repository: the release keys and the Cloudflare token are GitHub secrets

## Commit Convention

Use Conventional Commits:

```
feat: add the passage of the day to the reader
fix(audio): keep the position told when a pause lands behind it
refactor: extract the theme tokens
test: add the samples of the Quiet Time API
docs: update the architecture guide
ci: deploy the web app on a change
chore: update dependencies
```
