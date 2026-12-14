# Naming Conventions

Files and folders are `snake_case`, as they were in the Dart app the web app was ported from. Identifiers follow TypeScript.

## File Naming

| Layer | Pattern | Examples |
|-------|---------|----------|
| Service (interface) | `*_service.ts` | `local_storage_service.ts` |
| Service (class) | `<tech>_*_service.ts`, or `*_client.ts` | `browser_local_storage_service.ts`, `github_remote_service.ts`, `relay_client.ts` |
| Composition root | `service_locator.ts` | `service/service_locator.ts` |
| Repository (interface) | `*_repo.ts` | `bible_repo.ts`, `quiet_time_repo.ts`, `update_repo.ts` |
| Repository (impl) | `*_impl.ts` | `bible_impl.ts`, `quiet_time_impl.ts`, `audio_impl.ts` |
| UseCase | `*_use_case.ts` | `bible_use_case.ts`, `quiet_time_use_case.ts`, `base_use_case.ts` |
| Provider | `*_notifier.ts` (the update one is `update_provider.ts`, as it was written first) | `bible_notifier.ts`, `audio_notifier.ts`, `state_notifier.ts` |
| Model | a noun | `bible.ts`, `quiet_time.ts`, `setting.ts`, `failures.ts`, `result.ts` |
| Screen (view) | `*_view.tsx` | `bible_view.tsx`, `quiet_time_dashboard_view.tsx` |
| App root | `app.tsx`, `main.tsx` | |
| Widget | its description, no suffix | `chapter_sheet.tsx`, `bottom_tabs.tsx`, `audio_player_bar.tsx` |
| UI primitive | `components/ui/<name>.tsx` | `button.tsx`, `calendar.tsx`, `slider.tsx` |
| Utility | what it does; a hook is `use_*.ts` | `router.ts`, `appearance.ts`, `local_date.ts`, `use_history_back.ts` |
| Test | `<file>.test.ts`, `<file>.test.tsx` | `bible_use_case.test.ts`, `chapter_sheet.test.tsx` |
| Test helper | `test/helpers/*.ts` | `fixtures.ts`, `test_notifier.ts` |
| Fixture | `<endpoint>_<yyyy-MM-dd>.json` | `body_matter_detail_2026-12-14.json` |

### Subdirectories within Layers

```
web/src/
  repository/<feature>/     # <feature>_repo.ts + <feature>_impl.ts
  model/                    # flat
web/test/                   # the same folders as web/src/, plus fixtures/ and helpers/
```

The tests of the pages and of `app.tsx` are in `web/test/widgets/`, beside the tests of the widgets they are made of. `web/src/components/` and `web/src/lib/` have no tests.

The feature is named `quiet_time` in files and `QuietTime…` in identifiers, after the API's own name; the tab is labelled `Quite Time`, as the Flutter app labelled it.

---

## Class Naming

| Layer | Interface | Implementation Class | Notes |
|-------|---------------|---------------------|-------|
| Service | `XxxService` | `<Tech>XxxService` | `LocalStorageService` / `BrowserLocalStorageService`. `RelayClient` is a class without an interface |
| Repository | `XxxRepo` | `XxxImpl` | `implements` |
| UseCase | — | `XxxUseCase` | Named after the noun; `extends BaseUseCase`; methods named after the operation |
| Provider | — | `XxxNotifier` | `extends StateNotifier<State>`; lives in a `*_notifier.ts` (`UpdateNotifier` in `update_provider.ts`) |
| Model | `interface Xxx`, `type Xxx` | — | `BibleBook`, `QuietTimeData`, `Result<T>`; no classes besides `Failure` |
| Failure | `Failure` (abstract class) | `ServerFailure`, `NetworkFailure`, `ParseFailure` | `extends Failure` |
| Widget | `XxxProps` | function `Xxx` | `ChapterSheetProps` / `ChapterSheet`; the props interface is not exported |
| Screen | — | function `XxxView` | takes `TabProps`, or its own props |

---

## General Naming

- Types, interfaces, classes, components: `PascalCase`
- Variables, functions, methods: `camelCase`; a hook starts with `use` (`useBible`, `useNotifierState`)
- Files, folders: `snake_case`
- Module-level constants: both `camelCase` (`maxRetryAfterMs`) and `UPPER_SNAKE_CASE` occur; follow the file you are in
- Private members: the TypeScript `private` and `protected` keywords, `readonly` where nothing reassigns — no `_` prefix
- A type-only import: `import type { … }`, or `type X` inside the braces (`verbatimModuleSyntax` is on)
- A set of names: a union of string literals (`type AudioStatus = 'idle' | 'loading' | 'ready' | 'failed'`), never an `enum`
- A screen ends in `View`. Two widgets do too (`ErrorStateView`), so the folder tells a screen from a widget.
- A day is a string, `2026-12-13`, everywhere but in the calendar, which takes a `Date`: `localDateOf(date)` makes the string.

### Function Naming

| What | Pattern | Examples |
|------|---------|----------|
| The one instance of a provider | `xxxNotifier()` | `bibleNotifier()`, `audioNotifier()`, `quietTimeNotifier(date)` |
| A factory of the locator | `xxxUseCase()` | `bibleUseCase()`, `updateUseCase(buildVersion)` |
| A hook that reads a provider | `useXxx()` | `useBible()`, `useQuietTime(date)` |
| An action a page hands to a widget | a verb | `open(date, title)`, `showChapter(bookIndex, chapterNumber)` |

### Method Naming

| Action | Pattern | Examples |
|--------|---------|----------|
| Fetch data | `fetch*` / `get*` / `load*` | `getData(date)`, `load()` |
| Ask again | `retry()` / `load()` | `retry()` |
| Change a setting | `set*` | `setThemeMode(mode)`, `setTextSize(size)` |
| Pick | `select*` / `show*` / `open*` | `select(date)`, `showChapter(…)`, `open(date, title)` |
| Ask a condition | `is*` / `can*` / `has*` | `canCheck()`, `available()` |
| Convert | `to*` / `parse*` / `*Of` | `parseBible(json)`, `localDateOf(date)`, `meditationUrl(date)` |

### Widget Callback Naming

Every action callback a widget takes has the `on*` prefix. The page implements the callback and wires it to providers. A prop that is data is a noun: `day`, `books`, `playback`, `status`.

| Callback | Used for |
|----------|----------|
| `onBack` | go back |
| `onOpenBible`, `onOpenQuietTime`, `onOpenSettings` | open another tab (`TabProps`) |
| `onRead(date)` | open the reader of a day |
| `onRetry` | ask again for what failed |
| `onToggle` | play, or pause |
| `onSeek(positionMs)` | play on from a place |
| `onSelect(bookIndex, chapterNumber)` | pick a chapter |
| `onClose` | close a sheet |

```tsx
// ✅ Do
<BottomTabs current="bible" onOpenBible={onOpenBible} onOpenQuietTime={onOpenQuietTime} onOpenSettings={onOpenSettings} />

// ❌ Do not — non-on prefix
<BottomTabs current="bible" goBible={() => …} />
```

---

## Test Naming

- A test file is the source file's name with `.test.ts` or `.test.tsx`, in the folder of `web/test/` that mirrors `web/src/`: `src/use_case/bible_use_case.ts` → `test/use_case/bible_use_case.test.ts`.
- A suite is named after what it tests: `describe('BibleUseCase')`, `describe('BibleNotifier')`, `describe('ChapterSheet')`.
- A case is a sentence that states the behaviour: `it('reads a day once, however often it is picked')`.
- A builder in a test is the noun (`books()`, `day()`); a fake is what it stands for (`stub`, `fake`).
- A sample is `<endpoint>_<yyyy-MM-dd>.json`: `body_matter_detail_2026-12-14.json` is the answer of `BodyMatterDetail` for 2026-12-14.
