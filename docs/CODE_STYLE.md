# Code Style

See [ARCHITECTURE.md](ARCHITECTURE.md) for layer boundaries and [NAMING_CONVENTIONS.md](NAMING_CONVENTIONS.md) for naming. The look of the app — shadcn/ui, semantic tokens, the 8pt grid — is [DESIGN.md](DESIGN.md).

## TypeScript Style

The tools enforce the style, as configured in `web/` and run by `npm run check --prefix web`:

- **The compiler** (`tsc -b`, `tsconfig.app.json`): `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `erasableSyntaxOnly`.
  - `verbatimModuleSyntax`: what is only a type is imported as one — `import type { … }`, or `type X` inside the braces.
  - `erasableSyntaxOnly`: no `enum`, no `namespace`, no constructor parameter property. A set of names is a union of string literals (`type ThemeMode = 'light' | 'dark' | 'system'`); a class declares its fields and assigns them in its constructor.
- **ESLint** (`eslint.config.js`): the recommended rules of `@eslint/js`, of `typescript-eslint` (the ones that need no type information) and of `eslint-plugin-react-hooks`. Errors include `@typescript-eslint/no-explicit-any`, unused variables, `@typescript-eslint/ban-ts-comment` (`@ts-ignore` and `@ts-nocheck`), and the rules of hooks. `react-hooks/exhaustive-deps` and `react-refresh/only-export-components` are warnings; the latter is off in `src/components/ui/`, where a variant is exported next to its component.
- **Prettier** (`.prettierrc.json`): semicolons, single quotes, trailing commas, a width of 100, 2 spaces, LF — over everything in `web/` but `dist`, `coverage`, `vendor`, `package-lock.json`, `test/fixtures`, `public/data` and what Changesets writes (`.changeset/*.md`, `CHANGELOG.md`).

Nothing else is configured: there is no import order, no naming rule and no rule about the layout of a file.

There is no `eslint-disable`, `@ts-ignore` or `@ts-expect-error` in the code; do not add one. `make fix` runs Prettier `--write` and ESLint `--fix`; `make check` runs everything above, the changeset check, the tests and the build.

## Model Rules

1. A model is an `interface` or a `type` in `web/src/model/`. No classes, no methods. A model file also holds the functions that belong to its type: its reader (`parseBible`, `parseQuietTimeData`, `parseSetting`) and what its names mean (`themeModeLabel`, `textScaleOf`).
2. Two values are the same thing by key, not by comparison: a book by its `index` (`GEN`), a day by its date (`2026-12-13`), a chapter by its book and its number.
3. Values are replaced, never mutated: `{ ...this.state, status: 'ready' }`, `{ ...this.state.days, [date]: day }`.
4. A variant is told by one field — `ok` on a `Result`, `status` on a state (`'loading'`, `'ready'`, `'failed'`). Narrow before reading: `if (result.ok)`, `if (bible.status === 'ready')`.
5. A reader takes `unknown`, checks every field the app needs, and throws a `ParseFailure` naming what it missed. The one reader that never throws is `parseSetting`: a stored setting is read at every start, and a value that is not a choice is the default.

## Error Handling

A use case answers a failure; it does not throw to a provider.

```ts
// Model: what a use case answers
export type Result<T> = { ok: true; value: T } | { ok: false; failure: Failure };

// Repository: the raw value; a failure propagates
async load(): Promise<BibleBook[]> {
  const response = await fetchPage(this.url); // throws ServerFailure when it is not there
  return parseBible(await response.json());   // throws ParseFailure when it is not the Bible
}

// UseCase: guard() makes the Result
load(): Promise<Result<BibleBook[]>> {
  return this.guard(() => this.repo.load());
}

// Provider: branch on `ok`
const result = await this.useCase.load();
this.state = result.ok ? { status: 'ready', books: result.value } : { ...this.state, status: 'failed' };
```

- `throw` belongs to the layers below a use case: `RelayClient.get()` throws a `Failure`, and a model's reader throws a `ParseFailure`. `guard()` turns what is thrown into a failure; what it catches that is not a `Failure` becomes a `ServerFailure` carrying the error's text.
- A failure says what is known: `new ServerFailure('HTTP 404', { statusCode: 404, headers: {}, bodySnippet: '', requestPath })`.
- A plugin's call rejects (`AudioPlayer.load()`): the repository lets it propagate, and the provider that asked shows it — the audio notifier sets its status to `failed`.
- What the user has to know is said where it happened: `role="alert"` on the message, and a `다시 시도` where there is something to try again.

## Service and Reader Rules

- A service is a small class behind what it is used through (`Pick<RelayClient, 'get'>`), or a module of functions. It knows `model/` and the gyo plugins only.
- A reader does not invent: what a sample of the API has, the reader reads; what it may lack (`Qt_Brf: null`), the reader answers as nothing.
- The page's own functions are called unbound: the `fetch` of a page throws when it is called on another object (`BibleImpl.load()`).
- A rule that is not obvious says why in a comment, with the sample or the date it was verified against.

## Provider Rules

- The state machine of a screen is a class on `StateNotifier`, separate from React. A hook binds it to the screen; a component only displays it.
- Replace the state (`this.state = { ...this.state, status: 'loading' }`); never mutate it.
- A request that would be repeated is stopped in the notifier: a day is read once however often it is picked, and the meditation of a day already loaded is not loaded again.
- A promise that is started and not awaited is marked `void`: `void this.load()`.

## Widget Rules

- A widget is a function component with its props destructured, and an `interface XxxProps` above it that is not exported. `TabProps` is exported: every tab page takes it.
- Its props are data and `on*` callbacks, nothing else. The one widget that reaches outside is none: the chapter sheet closes itself, as every overlay does.
- What belongs to the widget's own behaviour is its local state (`useState`); what the app knows is passed in.
- Every interactive element has an accessible name — `aria-label` when it shows only an icon — and a state is never told by colour alone (`aria-checked`, `aria-expanded`, `aria-current`, `role`).
- The text a user reads is Korean (`'재생'`, `'성경을 불러오지 못했어요'`).

## Comments Policy

- Every exported class, function and constant that other files use has a `/** … */` comment: one or two sentences that say what it does and, when it matters, what it answers.
- A `//` comment says why: what is not obvious from the code, a design decision, the regression a line prevents.
- Never a "what" comment that restates the code.
- A behaviour kept from the Flutter app says so where it is kept. The app was Flutter until 2026-12-14 (its last version is the tag `v3.3.1`).

## Never Done

- `any`; an unused variable or parameter.
- `enum`, `namespace`, a constructor parameter property.
- `eslint-disable`, `@ts-ignore`, `@ts-expect-error`; an empty `catch` block.
- A provider that calls a repository or a service other than the use-case factories of `service_locator.ts`.
- A dependency on an `*_impl` class in `web/src/` outside `service_locator.ts`.
- A provider import in a widget; a second component in a `*_view.tsx`.
- A widget callback whose name does not start with `on`.
- A use case that throws to its caller, or a `catch` that hides an error.
- A reader changed without its sample and its tests.
- A skipped test — `it.skip`, `describe.skip`, `it.todo` — or a `test.only` left in.
