# Layer Architecture

The app is the web app in `web/` (React, TypeScript), shown by the Android shell in `shell/`. There is no backend: the shell's native relay asks the Quiet Time API and the GitHub API from the device, and the Bible is served with the web app.

## 4-Layer Structure

```
Service → Repository → UseCase → Provider
```

| Layer | Role | State |
|------------|-----------------------------------|-------|
| **Service** | The way through the native relay (`relay_client.ts`), the releases of the app on GitHub, the storage of the page — and `service_locator.ts`, where the dependencies are assembled | Caches only |
| **Repository** | Reading the Bible, a day's Quiet Time, the reader's settings; the player of the app; the update of the app | Caches only |
| **UseCase** | Business rules, the error boundary | None |
| **Provider** | The state of the screens: notifier classes on `StateNotifier`, the hooks that bind them | **Sole holder** |

```
web/src/
├── service/        relay_client.ts, github_remote_service.ts, local_storage_service.ts,
│                   and service_locator.ts
├── repository/     abstract (*_repo.ts) + impl (*_impl.ts), feature-grouped
├── use_case/       bible, quiet_time, setting, audio, update — each *_use_case.ts, BaseUseCase
├── provider/       notifiers (*_notifier.ts), hooks, state_notifier.ts
├── model/          bible.ts, bible_place.ts, bible_books.ts, bible_search.ts, last_tab.ts, quiet_time.ts, reading_record.ts, setting.ts, app_update.ts, result.ts, failures.ts
├── pages/          screens (*_view.tsx) — read providers
├── widgets/        reusable UI
├── components/ui/  shadcn/ui primitives
├── utils/          router.ts, back_button.ts, use_history_back.ts, appearance.ts, helpers
└── app.tsx         the page shown for a path
```

---

## Layer Access Rules

Each layer uses only the layer below it. Pages and widgets use providers, never what providers use.

```ts
// ✅ Do
provider  → useCase.method()      // the use case comes from service_locator.ts
useCase   → repo.method()
repo      → service

// ❌ Do not
provider  → repo                        // skip UseCase
widget    → provider                    // a widget gets data and callbacks
```

`service_locator.ts` imports every `*_impl.ts` and every use case. It is the one place that knows the implementations.

### UseCase Rules

1. **One use case per domain concept**, named after the noun: `BibleUseCase`, `QuietTimeUseCase`, `AudioUseCase`, `UpdateUseCase`.
2. **Several named methods, one per operation** — `data(date)`, `quietTime(date)`, `load()`.
3. **A method that can fail answers a `Result`** (`model/result.ts`); the error boundary lives here.
4. **Repositories answer raw values and throw**; the use case catches with `guard()`. The one that cannot fail is `SettingUseCase`: reading and keeping a choice in the page's storage answers plain values.
5. **No state**: a use case holds its dependencies and nothing else.

### Error Handling

`Result<T>` is `{ ok: true; value: T }` or `{ ok: false; failure: Failure }`. `BaseUseCase` has one method, `guard(action)`: it awaits `action()` and answers `{ ok: true, value }`, or `{ ok: false, failure }` for what `action` threw — a `Failure` as it is, anything else as a `new ServerFailure(String(error))`.

| Situation | Answer |
|--------------------------|----------------------------|
| The Bible cannot be read | `ServerFailure` (`HTTP 404`) or `ParseFailure`; the reader shows `성경을 불러오지 못했어요` and a way to try again |
| A day's Quiet Time cannot be read | `ServerFailure` (`HTTP 404`: the day has none, or the API refused), `NetworkFailure` (no answer), `ParseFailure`; the day's card or the reader says so |
| A meditation cannot be loaded | The audio plugin rejects; the audio bar says so and offers to try again |
| The system bars cannot be painted | The plugin rejects; `SystemBarsUseCase.paint()` answers it and the settings notifier lets it be: there is nothing on the page to do about it |
| Failure types | `ServerFailure` (the server answered, but not with what was asked), `NetworkFailure` (no answer arrived), `ParseFailure` (it came, but nothing in it could be read) — `model/failures.ts` |

---

## Provider Rules

State lives in a notifier class; React only displays it.

1. **A notifier extends `StateNotifier<State>`** (`provider/state_notifier.ts`). The state is replaced, never mutated.
2. **A provider file holds the class, a function `xxxNotifier()` that makes the one instance the first time a screen asks for it, and a hook `useXxx()`** that returns `useNotifierState(xxxNotifier())`. `quietTimeNotifier(date)` keeps one reader per day.
3. **A provider calls use cases only**, through the factories of `service_locator.ts`.
4. **Branch on `result.ok`.** A failure becomes what the screen shows.
5. **A reading asked for while another runs is not left to race**: `BibleNotifier.load()` and `QuietTimeNotifier.load()` number their runs, and only the last has the say.

### The notifiers of the app

| Notifier | State | Hook |
|----------|-------|------|
| `SettingsNotifier` | The theme and the text size, put on the page as it changes and kept in the page's storage | `useSettings()` |
| `BibleNotifier` | The books, the chapter shown, and the verse the reader is on — kept from one opening of the app to the next, out of the state, since it changes with every scroll and nothing shows it; reads the Bible when it is made, and opens where the reader was; every verse can be searched (`verseIndex()`, made when first asked), and the reader can be taken to one (`showVerse`) | `useBible()` |
| `QuietTimeDashboardNotifier` | The day chosen on the tab, and every day read so far | `useQuietTimeDashboard()` |
| `ReadingRecordNotifier` | The days whose Quiet Time was read; the reader of a day notes its day, once | `useReadingRecord()` |
| `QuietTimeNotifier` | One day's Quiet Time with its passage, and the book the API numbers it (`bookCode`); `passageStart` says where the passage begins in the Bible, by the book's name as the API gives it and then by its number | `useQuietTime(date)` |
| `AudioNotifier` | The one player of the app: the meditation loaded and where its playback is | `useAudio()` |
| `UpdateNotifier` | What the version row of Settings says. Looks on GitHub when Settings opens | `useUpdate()` |

---

## Widget Rules

1. **No provider import inside a widget** — nothing from `provider/`, `service/`, `repository/` or `use_case/`.
2. **Data and actions are props** — every value a widget needs is a prop; every action is an `on*` callback.
3. **Provider access is confined to pages (`pages/*_view.tsx`)**.
4. **A widget does not navigate** — `navigate()` and `replace()` are called by `app.tsx` only. An overlay closes itself from its own UI and from Back (`useHistoryBack`).

---

## Page Structure Rules

1. **One component per page file**: `BibleView`, `QuietTimeDashboardView`, `QuietTimeView`, `SettingsView`.
2. **A tab page's props are the ways to the other tabs** (`TabProps`: `onOpenBible`, `onOpenQuietTime`, `onOpenSettings`), which `app.tsx` gives it.
3. **Routing is `utils/router.ts` and `app.tsx`.** The paths are `/` (the Bible), `/quiet-time` (the dashboard), `/quiet-time/<date>` (the reader of a day) and `/settings`. A path the app does not have shows the Bible. From the reader of a day, `성경에서 보기` goes to the Bible by `navigate`, so that Back returns to the passage. The app opens on the tab shown last — the Bible or the Quiet Time, never the settings — kept under `lastTab` and said to the page by `openOn` in `main.tsx`, before the first frame; a page opened by its address is left where it is.

### The Tabs

The three tabs — Bible, Quiet Time, Settings — are the bar at the bottom of each tab page (`widgets/bottom_tabs.tsx`), where the Flutter app had them. A tab takes the other's place (`replace()`): the history keeps one entry, so Back from any tab leaves the app. The reader of a day is a page of its own, pushed: Back there returns to the dashboard.

---

## Repository Rules

1. **Abstract interface (`XxxRepo`) and implementation (`XxxImpl`)** in `repository/<feature>/`.
2. **The implementation uses `implements`.**
3. **Services are given in the constructor**, by the narrowest type that suffices: `Pick<RelayClient, 'get'>`, `Pick<LocalStorageService, 'getString' | 'setString'>`.
4. **Only `service_locator.ts` names an `*_impl.ts`.**

| Repository | Reads or writes |
|------------|-----------------|
| `BibleRepo` — `BibleImpl` | `public/data/bible.json`, from the web app's own origin |
| `QuietTimeRepo` — `QuietTimeImpl` | The Quiet Time API, through the relay |
| `SettingRepo` — `SettingImpl` | The reader's choices, under `setting` in the page's storage |
| `AudioRepo` — `AudioImpl` | The native audio plugin |
| `SystemBarsRepo` — `SystemBarsImpl` | The native system-bars plugin; where there is none, as in a browser, nothing is asked |
| `ReadingRecordRepo` — `ReadingRecordImpl` | The days whose Quiet Time was read, under `readDays` in the page's storage |
| `LastTabRepo` — `LastTabImpl` | The tab shown last, under `lastTab` in the page's storage: where the app opens |
| `BiblePlaceRepo` — `BiblePlaceImpl` | Where the reader was in the Bible — a book by its key, a chapter, a verse — under `biblePlace` in the page's storage |
| `UpdateRepo` — `UpdateImpl` | The installed version (`PackageInfo`), a download into the cache (`Downloader`), the installer of an APK (`ApkInstaller`), and the newest release on GitHub |

---

## Service Rules

A service is one of two kinds: a module of functions, or a small class given to a repository through its constructor and made in `service_locator.ts`. A service knows `model/` and the gyo plugins only.

| File | Role |
|---------|------|
| `relay_client.ts` | `RelayClient.get(path)`: one request through the native relay — retries, and a `Failure` that says what went wrong |
| `github_remote_service.ts` | The newest release of the app on GitHub |
| `local_storage_service.ts` with `browser_local_storage_service.ts` | Key–value storage of the page's origin |

The app was Flutter until 2026-12-14 (its last version is the tag `v3.3.1`). The web code keeps what it read the same way on purpose, which is why a comment here and there names what the Flutter app did.

### The Quiet Time API

`https://sum.su.or.kr:8888/Ajax/Bible` answers JSON to two paths, `BodyMatterDetail` (the day's title and summary) and `BodyBible` (the verses of the passage), both asked `qt_ty=QT1&Base_de=<yyyy-MM-dd>`. The page cannot ask for it itself: it is another origin, on a port of its own, so `RelayClient` asks through the relay. **The API answers `404` to a request whose `User-Agent` is curl's**, and `200` to any other: the relay sends OkHttp's own, so the app is not touched by it. A day that has no Quiet Time is a `404` too, which the card of the day and the reader show as a failure with a way to try again. The app sends the `Content-Type` the Flutter app sent; the API does not need it.

The answers it sent on 2026-12-14 are in `web/test/fixtures/qt/`, and the repository's tests read them.

### Data Source: The Bible

`bible.json` is the file the Flutter app bundled (`assets/data/bible.json`), byte for byte, now served with the web app at `public/data/bible.json` and read with `fetch` from the same origin. It is 4.5 MB, and the first thing the service worker keeps (below).

---

## The App Without a Network

The web app is served, not bundled, so the page could not open with no network — which the Flutter app could, with the Bible in it (ADR-0002). The service worker gives that back, after one visit:

- `vite-plugin-pwa` (`web/vite.config.ts`) keeps the app and everything under `public/` — the Bible among them — as a precache, when the web app is built. `maximumFileSizeToCacheInBytes` is raised for the Bible, 4.5 MB.
- `main.tsx` registers it as soon as the app starts (`registerType: 'autoUpdate'`). The worker is told to `skipWaiting` and to `clientsClaim` in `vite.config.ts`, by hand: the plugin sets them itself only when it injects the registration, and this app registers it itself. So the first start after a deploy shows the old web app for the seconds the new one takes to be kept, then the page reloads into it. An app that stays open keeps its page until it is opened again.
- **The first visit needs a network.** The second does not: the page, the Bible, the themes and the settings open from what was kept. The Quiet Time and the meditation audio are asked for live, and say so when nothing arrives.
- A service worker belongs to the address it was served from. In development, a build once previewed at an address keeps serving its own files there until its worker is unregistered: unregister it when a dev server and a preview share a port (Development, A stale service worker).

---

## Dependency Wiring

There is no DI container. `web/src/service/service_locator.ts` exports one factory per object of the app: `bibleUseCase()`, `settingUseCase()`, `quietTimeUseCase()`, `audioUseCase()`, `updateUseCase(buildVersion)`, `systemBarsUseCase()`, `readingRecordUseCase()`, and the request settings of the two APIs (`quietTimeClientOptions`, `gitHubClientOptions`).

- Each factory keeps its object in a module-level variable and makes it the first time it is asked (`??=`). The relay is made once, and only when something outside is asked for.
- No object is made when the module is imported: a repository holds the relay, which exists only in the WebView. `main.tsx` makes the settings notifier before the first frame, so that the reader's theme is on the page when it is shown.
- A provider imports the factory of its use case. A page never sees a use case.
- Tests do not swap registrations. A notifier or a use case under test is constructed with fakes; a page under test gets fakes by replacing the module with `vi.doMock('../../src/service/service_locator', …)` — see [TESTING_POLICY.md](TESTING_POLICY.md).

---

## The Shell

`shell/` is a gyo project: an Android WebView that opens the web app where it is served, holding the Android modules of the plugins the page uses. `shell/gyo.config.json` has the profiles (`development`, `dev-server`, `standalone`), the package name, the version and the icon; `shell/lib` is a symlink to `../web`. How it is run and built: `shell/README.md`.

| Native ability | Plugin | What the page does with it |
|----------------|--------|-----------------------------|
| A request outside the WebView | `@gyo-community/http` | The Quiet Time API, the GitHub API, and the download of a new APK |
| The installed version | `@gyo-community/device-info` | The version row of Settings |
| The installer of an APK | `@gyo-community/app-launcher` | The update of the app |
| A player outside the WebView | `@gyo-community/audio` | The meditation of a day, which goes on in the background, at the speed chosen, stopped by its sleep timer |
| The colors of the system bars | `@gyo-community/system-bars` | The status bar and the navigation bar, in `card`: the color of the app bar and of the tab bar under the theme the page has. `SettingsNotifier` asks each time the page has its theme, the system's change included (`utils/bar_colors.ts` reads the token) |

The page reaches the device through these packages only, and where one is missing the feature gives way: in a plain browser the update row asks nothing, the audio bar says it cannot play, and the system bars stay as the browser has them. A plugin older than what the page was built with gives way the same way, by what it says of itself: the player of the audio plugin before 0.2.0 reports no `speed`, and the bar offers neither the speed nor the sleep timer (`adjustable` of `AudioView`). That is what keeps iOS an add-on: a shell with Swift implementations of the plugins needs nothing of the page (ADR-0012).

The window of the shell has colors of its own, which show before the page has said its: `shell/android/app/src/main/res/values/themes.xml` paints the status bar, the navigation bar and the window behind the page in `app_bar`, the app bar of the dark theme, which is the app's default.

### The Update of the App

The app is not in a store: the 앱 버전 row of Settings looks for a newer release on GitHub, downloads it and hands it to the system's installer (`RELEASE_NOTES.md`). What matters in it:

- **`__APP_VERSION__` is the version of the build, never the one that is installed.** The shell loads the web app from the deployed address, so a 4.0.0 shell runs a web app built later. The installed version is what the shell reads from Android (`PackageInfo`). The constant names a version only where there is no shell to ask.
- **The app that was here before is told the same way.** The Flutter app up to 3.3.1 checks `releases/latest` and offers the newest Release: a Release of 4.0.0 or later reaches its users as an update, installs over their app (same package, same signing key, a larger `versionCode`), and from then on their app is the web app.
- **A version on its way is left alone.** `UpdateNotifier` asks GitHub when Settings opens, and only from a status where nothing is on its way.

The chain is `model/app_update.ts` → `repository/update/` → `service/github_remote_service.ts` → `use_case/update_use_case.ts` → `provider/update_provider.ts` → `widgets/update_row.tsx`.

---

## The Version of the Web App

The app has two versions, and they are never compared. The APK's is `version` in `shell/gyo.config.json`, raised with a release, on the line the Flutter app left (3.3.1). The web app's is `version` in `web/package.json` — from 1.0.0 — because the web app is deployed on every change and reaches every installed app on its next launch, with no APK. It is read through `__WEB_VERSION__`, which `vite.config.ts` defines from `package.json` as it defines `__APP_VERSION__` from the shell's file: the 웹 버전 row of Settings.

The number is raised by Changesets (`@changesets/cli`), never by hand:

- **A change to what ships comes with a changeset**: a file in `web/.changeset/` that names the package, says patch, minor or major, and says what changed, in Korean. What ships is `changedFilePatterns` in `web/.changeset/config.json`. A test, a fixture, a doc or `wrangler.jsonc` is not, and needs none.
- **`npm run check` refuses the one without the other** (`changeset status --since HEAD`). `make check` runs it in both hooks.
- **`deploy-web.yml` raises the version** after its own check over the push: `changeset version` where a changeset waits, which raises `version`, writes their texts into `web/CHANGELOG.md` and deletes them. That is one commit on `main`, `chore(web): version X.Y.Z [skip ci]`, which starts no workflow.

Two changelogs: `RELEASE_NOTES.md` is the APK's, and `web/CHANGELOG.md` is the web app's, written from the changesets. How to write a changeset: `web/.changeset/README.md`.

---

## The Back of the App

The page decides what Back does; the shell hands the press over (`gyo:backbutton`, a cancelable event whose `detail.canGoBack` is the WebView's own answer about its history). With the chapter sheet open, Back closes it, the way a chapter chosen closes it; with a page before this one, the page goes back there itself; otherwise the press is left and the app goes behind the one in front. `utils/back_button.ts` listens; `utils/use_history_back.ts` gives the sheet its entry in the history.

The web app is deployed on every change and the APK by a release, so a change to how Back is handled is deployed in the web app before any APK that depends on it.

---

## Adding a New Feature

In the order the layers demand:

1. **model/** — the types and the functions on them; a failure kind if one is needed.
2. **repository/** — `web/src/repository/<feature>/<feature>_repo.ts` and `<feature>_impl.ts`, raw values out.
3. **service/** — when a new outside thing is read or written.
4. **use_case/** — `XxxUseCase extends BaseUseCase`: private dependencies from the constructor, a `Result` back.
5. **service/service_locator.ts** — a factory that makes the use case, and what it needs, once.
6. **provider/** — `XxxNotifier extends StateNotifier`, with `xxxNotifier()` and `useXxx()`.
7. **widgets/** — the new pieces of UI, with their data and `on*` callbacks.
8. **pages/** — the `*_view.tsx` that reads the provider and passes data and callbacks down. A new page also gets its path in `utils/router.ts` and its line in `app.tsx`.
9. **Tests** — each step with its test under `web/test/`; `make check` passes before the commit.
