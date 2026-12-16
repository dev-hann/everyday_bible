# Design

Visual design rules for this project. See code files for specific values.

> **Boundary**: This document covers HOW things LOOK (theme, components, motion).

## Design Principles

1. **Content First** — a reading app: the verse and the passage own the screen, the chrome stays out of the way.
2. **Quiet surfaces** — one accent, hairlines instead of shadows, no decoration the text does not need.
3. **Familiarity** — the Flutter app's three tabs, Bible, Quiet Time and Settings, and what each had. The look is the app's own, as a reading app is written today (it was renewed on 2026-12-15).
4. **Accessibility** — WCAG 2.1 AA contrast, 44px touch targets, screen reader support, and the reader's own text size.

## Theme Strategy

The design system is shadcn/ui for React with Tailwind CSS 4, and `lucide-react` for the icons.

- **shadcn/ui (Radix) with Tailwind CSS 4.** Components live in `web/src/components/ui/`, are added with the shadcn CLI (`npx shadcn@latest add <name>`) and stay as the CLI writes them (`web/components.json`), with two changes of the app's own: `slider.tsx` takes `thumbProps`, the name a screen reader gives the slider, and `sonner.tsx` follows the system's theme.
- **Two themes, and the system's.** Tokens are the shadcn CSS variables, defined once in `web/src/index.css`: the light set on `:root`, the dark set on `.dark`. `utils/appearance.ts` puts the reader's choice on the root element (`class="dark"`, `data-theme`, `data-text-size`, and `data-font`, `data-leading`, `data-verses` for how the Bible reads). The default is dark, as the Flutter app's was.
- **A blue for what takes the reader forward.** `primary` is a blue in both themes; everything else is a cool grey. The Flutter app's theme (forui, neutral) had no accent of its own.
- **Text size scales text and nothing else.** `:root[data-text-size='small']` sets the root font size to 80 %, `'large'` to 120 % (`medium` is the page's own). Every text is in rem and follows; every length is in pixels — `--spacing: 4px` in `@theme` — and does not. The tabs stay 72px under 크게.
- **The system font of the device** (Noto Sans KR on Android), or its serif face for the Bible (`Noto Serif KR`). The Flutter app bundled two decorative fonts and used neither; they are not carried over.
- **Touch targets of 44px:** shadcn's default button is 32px and the day of its calendar 28px, so every interactive element is at least 44px in each direction. A button is made `h-11` / `size-11` through `className`, the three buttons of the audio bar included; a segment of `Segmented` is `min-h-11 min-w-11`; the calendar fills the width of the page and takes `--cell-size: --spacing(11)`, which its arrows, its caption and its days follow; the chapter chips stand in a grid whose column is at least 2.75rem and are `min-h-11`; the slider is `py-4`, so that 44px of it takes the finger, its thumb being 12px.
- **The system bars take the colors of the page.** Through `@gyo-community/system-bars` the status bar and the navigation bar are painted `card`, the color of the app bar and of the tab bar, with icons that read on it. `SettingsNotifier` asks for them each time the page has its theme, the system's change included. Where there is no plugin, as in a browser, they stay as they are; the shell shows `app_bar`, the dark theme's, until the page has said its colors.

## Color Rules

shadcn color tokens are used throughout:

| Token | Use |
|-------|-----|
| `primary` | the accent: the icon and label of the tab shown, the play button, the `읽기` button of a day, the chapter and the book the reader is on, the day chosen on the week strip |
| `primaryForeground` | text on primary |
| `foreground` / `mutedForeground` | text on surfaces; a verse number, a summary, a second line, the time of the audio |
| `muted` | the track of the slider, the field of a search, the background of a segmented control; a control takes a press in it (`active:bg-muted`) |
| `card` | the surface of a card, of the app bar, of the tab bar, of the audio bar, of a day on the week strip |
| `background` | the page; the option chosen in a segmented control |
| `secondary` | a chapter chip and a book tile of the sheet |
| `accent` | the pill behind the icon of the tab shown; the leading tile of a settings row, as `bg-primary/10` |
| `border` | dividers and borders: the line of the app bar and of the tab bar |
| `ring` | the focus ring |
| `destructive` | error states: the icon of an error. No action at rest is in this colour |
| `popover` | the surface of a toast and of a sheet, through the shadcn `Toaster` and `Sheet` |

- The Tailwind classes of the tokens — `bg-card`, `text-muted-foreground`, `text-primary`. No raw colour values outside `web/src/index.css`.
- **The scrim exception:** the scrim under a sheet is `bg-black/10`, as the shadcn sheet writes it.

## Typography Rules

- Text sizes through Tailwind (`text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`), weights `font-medium` / `font-semibold`.
- Where each size is:
  - `text-2xl font-semibold leading-snug` — the title of a day, in its card and at the top of its reader.
  - `text-lg font-semibold` — the title of the chapter sheet (`성경 찾기`, or the book opened); the day of the month on the week strip; the title of the app bar of the reader is `큐티`.
  - `text-lg` — a verse (`1.125rem`, the utility `font-reading`), which follows the text size.
  - `text-base font-semibold` — the title of an app bar.
  - `text-base` — the summary of a day, a row of the settings.
  - `text-sm` — a verse number (0.65em of the verse, never under 10px), a second line, the day and the passage of a day, `읽음` beside them when the day was read, the days in a row.
  - `text-xs` — a tab's label, the time of the audio: both follow the text size and stay at 11px at least (`text-[length:max(0.75rem,11px)]`), as smaller than that does not read.

Korean text rules:

- Letter spacing: `0`. Hangul is a block script.
- Line height: 1.5 for the page. A verse has the leading the reader chose, 1.7 or 1.9.
- Font: the stack of `--font-sans` in `web/src/index.css` — `system-ui`, then the Korean system faces (`Apple SD Gothic Neo`, `Noto Sans KR`, `Malgun Gothic`). On Android that is Noto Sans KR. A verse takes `--reading-letter`: that stack, or under `data-font='serif'` the serif faces of the device (`Noto Serif KR`, `Noto Serif CJK KR`, `Nanum Myeongjo`), so that no font is shipped.

### How the Bible reads

What the reader chose for reading is on the root element, and `index.css` follows it:

| Choice | On the root | What follows |
|--------|-------------|--------------|
| 글꼴: 고딕 / 명조 | `data-font='sans'` / `'serif'` | `--reading-letter`, the letter of a verse |
| 줄 간격: 보통 / 넓게 | `data-leading='normal'` / `'wide'` | `--reading-leading`, 1.7 or 1.9 |
| 절 표시: 절마다 줄바꿈 / 이어 읽기 | `data-verses='each'` / `'flow'` | `.verse` is a block with 12px under it, or inline, a space between two |

The preview at the top of 읽기 in Settings (`ReadingPreview`) shows two verses of 요한복음 3 under the choices.

## Spacing and Layout Rules

No central spacing tokens. Use raw values: Tailwind classes (`p-4`, `gap-3`).

- **8pt grid** convention: multiples of 4.
- **Minimum touch target:** 44px.
- **Screen horizontal padding:** 16 (`px-4`); a reading page, the Bible and the reader of a day, 20 (`px-5`).
- **Width:** every page is at most `max-w-2xl`, centred.
- **What a page leaves under a fixed bar:** 88px under the tab bar (`pb-[calc(88px+env(safe-area-inset-bottom))]`) and 160px under the audio bar of a reader (`pb-[160px]`), in pixels: a larger text size moves nothing.
- **App bar** (`AppBar`): sticky, 56px high (`h-14`), `bg-card` with a 1px `border-b`; a back arrow (`size-11`) where there is a way back; 44px icon buttons for actions; the title is plain text, never a button. On the Bible reader the actions are the chapter before (`이전 장`), the chapter after (`다음 장`) and the way to every chapter (`성경 찾기`); another chapter is read from its first verse. Where the chapter ends, the chapter after is one tap away: `다음 장: 창세기 2장`, an `outline` button under the last verse, and none past the last chapter of the Bible. The verse the reader is on is the first that begins under the app bar, so that it is read from its start (`BibleNotifier.verseAt()`); a chapter opens with that verse 8px under the bar, and at its top for its first verse. The place is a verse and not a distance: a text size chosen in between moves nothing that matters.
- **Tab bar** (`BottomTabs`): fixed to the bottom, 72px high, `bg-card` with a 1px `border-t`, clear of the home indicator (`env(safe-area-inset-bottom)`); three tabs with an icon and a label. The one shown has a pill behind its icon (`bg-accent`, 64×32, `rounded-full`), icon and label in `primary`, and `aria-current="page"`; the others are in `mutedForeground` and take a press. The app opens on the tab shown last, the Bible or the Quiet Time; the settings are never opened on.
- **Corners:** every rounded corner is measured from one token, `--radius` (`0.625rem`): `rounded-lg` for a button, `rounded-xl` for a card, `rounded-2xl` for a day on the week strip, `rounded-full` for what is round (the play button, the `읽기` button, a chapter chip, the search field of the sheet).
- **A verse** (`VerseText`): a `<p class="verse font-reading">`, its number a small raised span before the text (`align-super`, 0.65em, `select-none`), the text after it, there to be selected and copied.
- **The chapter sheet** (`ChapterSheet`): shadcn's `Sheet` from below, as tall as what it shows and no taller than 88dvh: the height is a `max-h-[88dvh]`, since the sheet's own `data-[side=bottom]:h-auto` wins over a plain height, and what does not fit — the 150 chapters of 시편, a long list of verses found — scrolls inside it. It brings the chapter, or the book, the reader is on into the middle of that list, and the page behind it stays where it was. A title bar: `책 목록` (a back arrow) when a book is open, the title (`성경 찾기`, or the book's name), and `닫기`. A search field (`책 이름이나 말씀`, named the same): it finds books by their name and by what else they are called (`model/bible_books.ts`: the names readers say for short, and English), and, from two letters on, every verse with what was typed in it. The verses found are `VerseSearchResults`: how many, then by book in the order of the Bible — all of them read down when twenty or fewer, else shut until their book is opened — each with its reference and what was looked for in `<mark>` (`bg-primary/20`). A letter case, a space or a mark of punctuation in the query is nothing. A query that names a book — its name whole, or another name of it — is the book looked for: what it finds in the verses waits behind `말씀 속에 N절`. The two parts of the Bible as a `Segmented` (`구약` / `신약`; the first 39 books are the Old Testament), the books as tiles in a grid of three columns, and the chapters of the book opened as chips in a grid (`grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]`, `gap-1.5`, each `min-h-11`), so that a column keeps its chapters whatever a chip's width. It opens on the chapters of the book the reader is on, and a book of one chapter opens by that chapter. A verse chosen takes the reader to it, pointed out: `VerseText` with `marked` has `bg-primary/15` behind it for 2.5 seconds.
- **The reader of a day** (`QuietTimeView`): under its verses, where the Bible has the passage, a full-width `outline` button, `성경에서 보기`, with `BookOpen`. It takes the reader to the first verse of the passage in the Bible, pointed out; Back there returns to the passage.
- **The Quiet Time tab:** the card of the day chosen on top (`QuietTimeCard`; `읽음` with a check when the day was read), the last seven days on a row under it (`WeekStrip`), and the calendar behind a `달력` expander (`aria-expanded`). The days read are kept by `ReadingRecordNotifier`: the reader of a day notes its day, once.

## Elevation Rules

- A card is a surface (`bg-card`) with a hairline (`ring-1 ring-foreground/10`) and no shadow.
- A sheet is a `bg-popover` panel with a hairline on its edge, no shadow, over a scrim. The audio bar is a card fixed over the bottom of the reader.

## Motion Rules

No central motion tokens. Use raw literals:

- **Curves:** `ease-in-out`.
- Every transition is switched off under `prefers-reduced-motion` (`motion-reduce:` utilities; a global rule in `index.css`).
- A page fades in as it comes: `animate-in fade-in-0 duration-150` on the wrapper of the page in `app.tsx`. Nothing moves.
- A control answers a press: `active:bg-muted` on a row, a tab's pill or a segment; `active:opacity-75` on a chip; each with `transition-colors duration-150` or `transition-opacity`.
- What is waited for is a skeleton, in a `role="status"` element named `불러오는 중`: `Loading`, the shape of the verses that come, on a page; the card of a day its own shape. A spinner (`LoaderCircle`, `animate-spin`) remains only where a button is waited on: the play button of the audio bar.

## Component Library Rules

Components live in `web/src/widgets/`. Flat directory.

### Widget Inventory

| Widget | Made of |
|--------|---------|
| `AppBar` | a sticky `header` (`h-14`, `bg-card`, `border-b`); `Button` ghost (`size-11`) for the back arrow, named `뒤로`; plain `h1` title; `Button`s ghost for actions |
| `BottomTabs` | a `nav` named `탭` with three plain `<button>`s, each with a pill behind its icon; the one shown has `aria-current="page"` |
| `Loading` | a `role="status"` element named `불러오는 중` with `Skeleton`s in the shape of verses |
| `ErrorStateView` | a `role="alert"` block with a Lucide icon; its retry is `Button` outline (`다시 시도`); `compact` where it sits in a card |
| `VerseText` | a `<p class="verse font-reading">`: the number a small raised `span`, the text after it; `bg-primary/15` behind it for a moment when `marked` |
| `ChapterSheet` | shadcn `Sheet` (bottom), a title bar, a search field, `Segmented` for the two parts of the Bible, a grid of book tiles, a grid of chapter chips |
| `VerseSearchResults` | the verses a search found: how many (`text-xs`, `mutedForeground`), then for each book a header (`aria-expanded`; the name, its count, a `ChevronRight` that turns) and, opened, the verses as rows — the reference (`text-xs`, `mutedForeground`) over the text (`text-sm`) with `<mark>` |
| `QuietTimeCard` | a `Card` (`p-5`): a skeleton while it reads, an alert with `다시 시도` when the day could not be read, or the day and its passage (`text-sm`), the title (`h2`, `text-2xl`), the summary, and a round `Button` (`읽기`) |
| `WeekStrip` | a `group` named `최근 7일` of seven `h-[72px]` buttons: the weekday (or `오늘`), the day of the month, and a dot under a day that was read; the day chosen is filled `primary` with `aria-pressed="true"` |
| `ReadingPreview` | two verses of 요한복음 3 as `VerseText`, under the choices of 읽기 |
| `AudioPlayerBar` | a `Card` with a round `Button` (`재생` / `일시정지`), shadcn `Slider` named `재생 위치`, the time as `mm:ss / mm:ss`, and beside it the sleep timer (`수면 타이머`, in the accent with what is left) and the speed (`1.5×`), where the player takes them (`adjustable`: a shell with the audio plugin of before 0.2.0 gets neither); shadcn `Sheet` (bottom) named `수면 타이머` with the times as a `radiogroup` (`끄기`, `15분`, `30분`, `45분`, `60분`); an alert with `다시 시도` when the audio could not be loaded |
| `Segmented` | a `role="radiogroup"` of plain `<button>`s with `role="radio"` and `aria-checked` |
| `SettingsGroup` | `Separator` dividers |
| `SettingsTile` | shadcn tokens (no list primitive); as a `button`, an `a` or a `div`; its `leading` icon sits in a tile (`size-10`, `rounded-[10px]`, `bg-primary/10 text-primary`) |
| `UpdateRow` | the app version row of Settings (`앱 버전`): a `div` with its icon in a tile (`bg-destructive/10 text-destructive` for a failure), a line whose status words sit in a `role="status"` — or a new `role="alert"` for a failure — and one `Button` outline (`h-11`) whose label follows the status |
| Calendar | shadcn `Calendar` (react-day-picker), in Korean (`date-fns/locale`), a year back from today; its grid fills the width (`classNames.root: 'w-full'`) with cells of 44px and more (`--cell-size: --spacing(11)`), and its weekday heads stand over the days |
| Snackbar / toast | `Toaster` (sonner), top-centre, gone after 2500ms |

### The names a screen reader hears

All in Korean, each on a 44px target. A control is named by what a tap does; its icon is `aria-hidden`.

- The tab bar: `Bible`, `Quiet Time`, `Settings`.
- The Bible reader: `이전 장` and `다음 장` for the chapters around, `성경 찾기` for the sheet's button; the sheet is `성경 찾기`; `책 목록` goes back to the books, `닫기` closes it; the search field is `책 이름이나 말씀`, and the way to what a book's name finds in the verses is `말씀 속에 136절`; at the end of a chapter, `다음 장: 창세기 2장`; a book of verses found is `시편 25절`, and a verse found is named as it reads — `창세기 1:1 태초에 하나님이 천지를 창조하시니라`; `성경` is the group of `구약` / `신약`; a book is a tile with its name, the one shown with `aria-current`; a chapter is `창세기 2장`, the one shown with `aria-current`; the search field is `책 찾기` and says `책 이름`.
- The Quiet Time tab: the day on the week strip is the day in words (`12월 14일 월요일`, and `, 읽음` for a day read) with `aria-pressed`, the group `최근 7일`; under the row, `3일 연속으로 읽었어요` from two days in a row on; `달력` opens the calendar, with `aria-expanded`, where a day read has a dot under its number; the calendar's buttons are the day in words (`2026년 12월 14일 월요일`), its arrows `지난 달` and `다음 달`; the card of a day has `읽기`.
- The reader of a day: `큐티` is its heading, the day's title a heading under it; `뒤로`, and `성경에서 보기` where the Bible has the passage.
- The audio bar: `재생` / `일시정지`, `재생 위치` for the slider, `재생 속도 1.5배` for the speed (1, 1.25, 1.5 and 2, then 1 again), `수면 타이머` — `수면 타이머, 14:58 남음` while one is set — opening a sheet named `수면 타이머` whose radios are `끄기`, `15분`, `30분`, `45분`, `60분`; `오디오를 불러오지 못했어요` as an alert.
- The settings: `글꼴` with `고딕` / `명조`, `줄 간격` with `보통` / `넓게`, `절 표시` with `절마다 줄바꿈` / `이어 읽기`; `테마` with `라이트` / `다크` / `시스템`; `글자 크기` with `작게` / `보통` / `크게`; the app version row (`앱 버전`): `업데이트`, `취소`, `다시 시도`, `설치`, `설정 열기`, and what it says of a status — `확인 중…`, `최신 버전`, `v4.1.0 사용 가능`, `다운로드 중`, `다운로드 실패`, `다운로드 완료`, `설치 권한 필요`, `설치 실패`, `확인 실패`; `웹 버전`, `소스 코드`.
- What failed: `성경을 불러오지 못했어요`, `이 날의 큐티를 불러오지 못했어요`, `큐티를 불러오지 못했어요`, and `다시 시도` with each.

### Feedback

- **Loading** is a skeleton in a `role="status"` element (`불러오는 중`): a page while the Bible or the day is read, the card of a day; the audio bar's button spins while it prepares.
- **An error** is said where it happened, as `role="alert"`, with a `Button` outline (`다시 시도`).
- **Nothing to show** never comes alone: the audio bar with no length yet says `--:--`.
- **A state that toggles** changes the control itself and says so: `재생` becomes `일시정지`; the day chosen on the week strip is filled and `aria-pressed`.

## Icon System

Icons are Lucide (`lucide-react`). An icon that only decorates is `aria-hidden`. `BookOpen`, `Bookmark` and `Settings` for the tabs, as the Flutter app had them; `ChevronLeft` / `ChevronRight` for the chapters around and `List` for the chapter sheet; `CaseSensitive`, `AlignLeft`, `ListOrdered`, `Moon` and `Type` for the rows of Settings; `Play` / `Pause` and `Moon` for the audio; `Check` for what is chosen or done; `LoaderCircle` for a spinner; `CircleAlert` for an error.

## Accessibility Requirements

- All interactive elements have accessible names.
- Color is never the sole indicator of state.
- The text size setting is the app's own, beside the system's.
- Errors are announced (`role="alert"`), loading through `role="status"`; a segmented control is a `radiogroup`; the tab shown has `aria-current`; a day on the week strip has `aria-pressed`; the calendar's expander has `aria-expanded`.
- **The chapter sheet** and **the sheet of the sleep timer:** `role="dialog"` with `aria-modal="true"`, named `성경 찾기` and `수면 타이머`. The focus is held in it and returns on close to what had it. Back closes it before it can leave the page: it holds one history entry (`web/src/utils/use_history_back.ts`).

## Reference: Code File Locations

| Concern | Where |
|---------|-------|
| Tokens of the two themes, the text sizes, how the Bible reads | `web/src/index.css` |
| What the reader chose, on the page | `web/src/utils/appearance.ts` |
| A day as it is read aloud | `web/src/utils/date_label.ts` |
| shadcn configuration | `web/components.json` |
| shadcn components | `web/src/components/ui/` |
| App root, and the wrapper a page fades in from | `web/src/app.tsx`, `web/src/main.tsx` |
| Paths, the tabs, and navigation | `web/src/utils/router.ts` |
| An overlay's history entry | `web/src/utils/use_history_back.ts` |
| Providers | `web/src/provider/` |
| Widgets | `web/src/widgets/` |
| Pages | `web/src/pages/` |
| The version row and the update of the app | `web/src/widgets/update_row.tsx`, `web/src/provider/update_provider.ts`; the web version row is in `web/src/pages/settings_view.tsx` |
