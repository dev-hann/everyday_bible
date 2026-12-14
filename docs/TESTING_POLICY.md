# Testing Policy

Write tests for all new logic. Tests are Vitest and live under `web/test/`. See [AGENTS.md](../AGENTS.md) for workflow rules.

## Core Rule

Every implementation step is followed by the tests of what it touched: `npx vitest run <file>` from `web/` for one file, `npm run test --prefix web` for all of them. Write a test, see it fail, implement, see it pass, refactor. For a type or a constant, the test written beside the code is enough.

`make check` runs the changeset check, lint, format check, typecheck, tests and the build. Both hooks run it, the pre-commit and the pre-push hook, so no commit and no push goes through with a failing test.

### No-Skip Rule (enforced)

**Every test passes, and none is skipped.** `it.skip`, `describe.skip`, `it.todo` and `test.only` are used nowhere under `web/test/`.

If a test is broken or flaky, **fix it** — do not skip it. A skipped test is a red flag equivalent to a failing test during code review.

No test reaches the network: what an API answers is a sample or a fake, and what the Bible is is the file the app ships. The native relay and the player are the parts no test stands in for; they are checked by hand on a device ([DEVELOPMENT.md](DEVELOPMENT.md), Checking on a Device).

## TDD Cycle (recommended for logic)

1. **RED** — Write a failing test. Run it. Confirm it fails.
2. **GREEN** — Write the minimum implementation to pass. Run it. Confirm it passes.
3. **REFACTOR** — Clean up. Run tests again. All still pass.

Readers, notifiers, and business rules benefit most from strict per-case RED→GREEN. Types, constants and interfaces do not require RED verification.

## Testing Priority

| Priority | Layer | Reason |
|----------|-------|--------|
| 1 | **UseCase** | Business logic: fake repositories in, a `Result` out |
| 2 | **Repository** | The API's answers read from its samples; stored data read and written |
| 3 | **Model** | The readers of JSON |
| 4 | **Provider** | The state machine of a screen, driven without React |
| 5 | **Widget / Screen** | What is rendered, what a tap does |

## Test Directory Structure

Tests mirror `web/src/` under `web/test/`:

```
web/test/
├── fixtures/              the Quiet Time API's answers (qt/), read with readFixture and readJson
├── helpers/               fixtures.ts, test_notifier.ts, tab_props.ts
├── setup.ts               what Vitest runs before every test file
├── model/                 model tests
├── provider/              *_notifier.test.ts, update_provider.test.ts
├── repository/            <feature>/<feature>_impl.test.ts
├── service/               relay_client.test.ts, github_remote_service.test.ts, …
├── use_case/              *_use_case.test.ts
├── utils/                 helper tests, hooks included (router.test.tsx, back_button.test.tsx)
└── widgets/               widget tests, and the tests of the pages and of app.tsx (bible_view.test.tsx, app.test.tsx)
```

- `src/pages/` has no folder of its own: a page's test is in `test/widgets/`, beside the tests of the widgets it is made of. `src/components/` and `src/lib/` have no tests.
- Vitest finds `test/**/*.test.ts` and `test/**/*.test.tsx` (`vite.config.ts`), and loads `test/setup.ts` in every test file; it unmounts what a test rendered after each test (`cleanup()`), and gives jsdom what it lacks (`ResizeObserver`, `scrollIntoView`).
- A test file runs in Node. A file renders, touches the page's storage, or uses the bridge starts with `// @vitest-environment jsdom`.

## Test Levels

### 1. Unit Tests (`test/model/`, `test/service/`, `test/repository/`, `test/use_case/`, `test/utils/`)

Isolated tests with every dependency a plain object of `vi.fn()`s.

| Target | What to test | Double |
|--------|-------------|--------|
| Model (`bible.ts`, `quiet_time.ts`, `setting.ts`) | The reader over what the API sent, and over what is missing or wrong | None (`readJson` for a sample) |
| Service (`relay_client.ts`) | A retry schedule with `vi.useFakeTimers()`; the failure answered | A fake relay: `{ request: vi.fn() }` |
| Repository impl | The paths asked and the values read; stored data read and written | A client with only `get`; a fake `LocalStorageService`; the native side of the bridge (`createBridgeMock` of `@gyo-framework/bridge/testing`) |
| UseCase | Business logic, the `Result` | An object of `vi.fn()`s that `satisfies XxxRepo` |

Reader test pattern:

```ts
const client = clientOf({ [DETAIL]: readJson('qt/body_matter_detail_2026-12-14.json') });
const data = await new QuietTimeImpl(client).getData('2026-12-14');
expect(data.title).toBe('위로하는 자, 나 곧 나이니라');
```

Use case test pattern:

```ts
function repo() {
  return { load: vi.fn<() => Promise<BibleBook[]>>() };
}
const stub = repo();
stub.load.mockRejectedValue(new ParseFailure('성경 데이터에 책이 없습니다'));
const result = await new BibleUseCase(stub satisfies BibleRepo).load();
expect(result).toEqual({ ok: false, failure: expect.any(ParseFailure) });
```

### 2. Provider Tests (`test/provider/`)

Drive the notifier class as a page does, with no React: call its methods, read `getState()`, and subscribe a listener to see that it is told. The use case is an object of `vi.fn()`s.

```ts
const stub = useCase();
stub.load.mockResolvedValue({ ok: true, value: books() });
const notifier = new BibleNotifier(stub as unknown as BibleUseCase);
await vi.waitFor(() => expect(notifier.getState().status).toBe('ready'));
```

### 3. Widget Tests (`test/widgets/`)

Render with Testing Library (`@testing-library/react`) in jsdom. Find by role and name, fire an event, and assert on the DOM and on the callbacks. A widget is given its data and its callbacks as props.

```tsx
const onRetry = vi.fn();
render(<QuietTimeCard day={{ status: 'failed', data: null }} onRetry={onRetry} onRead={() => undefined} />);
fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
expect(onRetry).toHaveBeenCalledTimes(1);
```

- A widget is rendered bare: styling is Tailwind classes on the elements, which jsdom does not compute, so a test asserts structure, text, roles, names and attributes — never colour or layout.
- A hook is tested through a small component that uses it, rendered the same way; `renderHook` is not used.
- A page (`pages/*_view.tsx`) and `app.tsx` read providers, so their tests replace the modules they read: `vi.resetModules()` first, then `vi.doMock(…)` for each module, then `await import(…)` of the page.

```ts
vi.resetModules();
bible = new FakeBible(state);
vi.doMock('../../src/provider/bible_notifier', () => ({
  useBible: () => useNotifierState(bible),
  bibleNotifier: () => ({ load, showChapter }),
}));
({ BibleView } = await import('../../src/pages/bible_view'));
```

A state the test changes while the page is shown is a small class on `StateNotifier` that the test owns (`test/helpers/test_notifier.ts` makes its constructor public); the replaced hook reads it with `useNotifierState`. The ways to the other tabs are `tabProps()` of `test/helpers/tab_props.ts`.

### 4. End-to-End Tests — none

No test drives the app on a device or in a browser. The shell's Gradle project has no test of its own; `make check` does not build it.

### 5. Real-Network Checks — by hand

No test fetches the API. A change to what reaches the relay — `relay_client.ts`, the request settings of `service_locator.ts`, a gyo plugin — is checked on a device ([DEVELOPMENT.md](DEVELOPMENT.md), Checking on a Device). A change to a reader is verified against a fresh answer by saving that answer as a sample and running the reader's tests.

**The Quiet Time API answers `404` to curl.** To capture a sample, send another `User-Agent` (`curl -A okhttp/4.12.0 …`), as the relay does.

## Fixture Management

- The samples of the Quiet Time API are in `web/test/fixtures/qt/`, read with `readJson(name)` from `web/test/helpers/fixtures.ts`, and committed.
- A sample is the answer as the API sent it — its fields, among the ones the app never reads, and its nulls. It is never reformatted, trimmed or re-encoded; `web/.prettierignore` keeps Prettier off the folder.
- Naming: `<endpoint>_<yyyy-MM-dd>.json` (`body_matter_detail_2026-12-14.json`): the endpoint of the API, and the day it was asked for.
- A reader is written against a sample, and its tests read it by name. A test for a new shape of answer gets a new sample; an existing one is not edited.
- `public/data/bible.json` is a sample too, in its way: `test/model/bible.test.ts` reads the file the app ships and checks what the Flutter app's tests checked of it (66 books, Genesis 50 chapters, Revelation 22).

## Mock Conventions

There is no mocking library: Vitest's `vi`, and plain objects.

```ts
// A dependency is an object of vi.fn()s, typed by what they stand for
const get = vi.fn<(path: string) => Promise<string>>();
load = vi.fn<BibleUseCase['load']>();

// …answered per call, or per test
stub.load.mockResolvedValue({ ok: true, value: books() });
useCase = { load: vi.fn() } as unknown as BibleUseCase;
```

- A small interface is met with `satisfies`; a partial fake of a big one is cast (`as unknown as BibleUseCase`).
- A module is replaced with `vi.doMock`, never with the hoisted `vi.mock`, which the tests do not use: `vi.resetModules()` in the test (or its `beforeEach`), `vi.doMock(path, factory)` for each module, then the dynamic `await import(…)` of the code under test. The reset makes the module run again, so the singletons the providers and the locator keep start empty for every test.
- The modules replaced in the tests are the providers a test steers (a hook that reads a notifier the test owns) and `sonner`. The readers and the rest of `model/`, `utils/` and `service/` run for real.
- `vi.clearAllMocks()` forgets the calls between tests; `vi.unstubAllGlobals()` in `afterEach` undoes stubs.
- Time is `vi.useFakeTimers()` with `vi.advanceTimersByTimeAsync(ms)`, and `vi.useRealTimers()` after.

## Reader Resilience Testing

A reader is tested against what its source can be:

| Case | Expected behavior |
|------|-------------------|
| A sample of the API | The values it has |
| A field the reader needs is missing | `ParseFailure`, naming the field |
| A summary that is null | An empty summary: a day may come without one |
| A date with a time on it | The day |
| What is not an object, or a list | `ParseFailure` |
| A choice stored that is not one of the choices | The default (`parseSetting`): the reader loses nothing by starting over |

Readers throw for what is missing — the Flutter app's readers did too, with a `TypeError` — and the use case turns that into a failure. `parseSetting` is the exception: a stored setting is read at every start, and must never stop the app from opening.

## Test Anti-Patterns

- **Skipping tests** (`it.skip`, `describe.skip`, `it.todo`), or a `test.only` left in — banned by the No-Skip Rule. Fix or delete; never gate out.
- **Reaching the network**: a test depends on the API or on GitHub.
- **Mock echo**: Asserting the exact value set up in `mockResolvedValue`. Tests the mock.
- **No assertions**: A test without `expect`.
- **Tautology**: Asserting always-true conditions.
- **Code duplication**: Copying implementation logic into test code.
- **Testing private members**: Only test public API behavior.
- **A stub left behind**: A `vi.stubGlobal` or `vi.spyOn` with no `afterEach` to undo it.

## Commands

| Command | Purpose |
|---------|---------|
| `make check` | Changeset check, lint, format check, typecheck, all tests and the build — what the hooks run |
| `npm run test --prefix web` | All tests once (`vitest run`) |
| `npx vitest run test/widgets/bible_view.test.tsx` (from `web/`) | One test file |
| `npx vitest run test/provider` (from `web/`) | One folder |
| `npm run lint --prefix web`, `npm run format:check --prefix web`, `npm run typecheck --prefix web`, `npm run build --prefix web` | The checks one by one |
| `make fix` | Format, and apply ESLint's fixes |

There is no coverage report: no coverage provider is installed and no target produces one.
