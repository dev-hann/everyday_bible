# Everyday Bible 웹 앱

Android 셸(`../shell`)이 보여 주는 웹 앱이다. React + Vite + TypeScript.

## 구조

- `src/model/` — 도메인 타입과 그 판독기: `bible.ts`(`bible.json`), `quiet_time.ts`(큐티 API의 응답), `setting.ts`.
- `src/service/` — 네이티브 relay를 거치는 길(`relay_client.ts`), GitHub의 릴리스(`github_remote_service.ts`), 페이지의 저장소,
  그리고 의존성을 조립하는 `service_locator.ts`.
- `src/repository/`, `src/use_case/`, `src/provider/`, `src/pages/`, `src/widgets/` — [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)의 층.
- `public/data/bible.json` — 성경 전체. Flutter 앱이 품고 있던 파일과 같다(4.5 MB).
- `test/` — `src/`와 같은 구조의 Vitest 테스트. `test/fixtures/qt/`에 큐티 API의 실제 응답이 있다.
- `vite.config.ts` — 빌드와 service worker: 앱과 성경을 미리 캐시에 담아, 네트워크 없이도 열리게 한다.

## 명령

```bash
npm install
npm run dev   # 개발 서버, 포트 3000, 같은 네트워크의 기기에서 접근할 수 있다
npm run check # changeset 검사 + lint + 형식 + 타입 + 테스트 + 빌드. 커밋 전에 `make check-web`으로 돈다
```

## 네트워크 없이 열기

앱은 서버에서 받는다. 처음 한 번은 네트워크가 필요하고, 그때 service worker가 앱과 `bible.json`을 캐시에 담는다.
그다음부터는 네트워크 없이도 앱이 열리고 성경을 읽는다. 큐티와 묵상 오디오는 그때그때 요청한다.

개발 중 주의: 같은 포트에서 빌드를 미리보기(`vite preview`)로 띄운 적이 있으면, 그 주소의 service worker가 옛 빌드를
계속 보여줄 수 있다. 개발 서버에서 이상하면 페이지에서 `navigator.serviceWorker.getRegistrations()`를 모두
`unregister()`하고 `caches.keys()`를 모두 지운 뒤 다시 불러온다([`../docs/DEVELOPMENT.md`](../docs/DEVELOPMENT.md)).

## 배포

서버 코드가 없는 정적 사이트다. Cloudflare의 Worker 하나가 빌드 파일을 그대로 들고 있고 코드는
실행하지 않는다(`wrangler.jsonc`: `dist/`만, 없는 경로에는 `index.html`). 큐티 API와 GitHub는 셸의 relay가 묻는다.

```bash
npx wrangler login    # 처음 한 번. 브라우저를 자동으로 열 수 없는 환경이면 `--device`
npm run build && npx wrangler deploy
```

주소는 https://everyday-bible.notion-blog-proxy.workers.dev 이고, 셸의 `standalone` 프로필이 이 주소를 연다
(`../shell/gyo.config.json`). `notion-blog-proxy`는 이 Cloudflare 계정의 workers.dev 하위 도메인이다. `main`에
`web/` 변경이 올라오면 GitHub Actions(`deploy-web.yml`)이 검사하고 빌드해 배포한다. 파일은 항상 재검증되므로
(`max-age=0`) 다시 배포하면 바로 보인다.

배포 직후 몇 초는 가장 큰 파일(`data/bible.json`)이 404로 답할 수 있다(2026-12-14 첫 배포에서 첫 요청이 그랬고,
몇 초 뒤부터 200). 그 사이에 앱을 연 독자는 성경을 불러오지 못했다는 화면을 보고, 다시 시도하면 읽는다.

### 버전

웹 앱의 버전은 `package.json`의 `version`이고, APK의 버전(`../shell/gyo.config.json`)과는 따로 간다. 설정의
**웹 버전** 행에 보인다. Changesets(`@changesets/cli`)가 올린다:

- `src/`, `index.html`, `public/`, `vite.config.ts`, `tsconfig*.json`, `package.json`, `package-lock.json`이
  바뀌는 커밋에는 `.changeset/`에 changeset 파일을 함께 넣는다(`npx changeset add`, 한국어). 없으면
  `npm run check`가 실패하고 CI도 배포하지 않는다.
- `deploy-web.yml`이 대기 중인 changeset을 모아 버전을 올리고 `CHANGELOG.md`에 절을 쓴 다음 `main`에
  커밋한다. 손으로 올리지 않는다. 태그와 GitHub Release는 APK의 것이다.

자세한 것은 [`.changeset/README.md`](.changeset/README.md).

## gyo 플러그인

페이지는 기기에 gyo 플러그인을 통해서만 닿는다:

| 플러그인                      | 쓰임                                                                    |
| ----------------------------- | ----------------------------------------------------------------------- |
| `@gyo-community/http`         | 큐티 API와 GitHub API(relay), APK 내려받기                              |
| `@gyo-community/audio`        | 묵상 오디오 재생. 앱이 뒤로 가도, 화면이 꺼져도 계속된다                |
| `@gyo-community/device-info`  | 설치된 앱의 버전                                                        |
| `@gyo-community/app-launcher` | APK 설치                                                                |
| `@gyo-community/system-bars`  | 상태바와 내비게이션 바를 앱 테마의 색으로. 셸이 기본으로 보이는 색 대신 |

셸이 빌드 전에 Android 모듈을 포함한다(`../shell/README.md`). 브라우저에서는 이 다섯이 없고, 각 기능은 그렇다고 말한다.
