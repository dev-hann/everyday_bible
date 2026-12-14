# 웹 앱의 changeset

웹 앱은 자체 semver 버전을 가지며, 그 번호는 `web/package.json`의 `version`이다. APK의 버전(`shell/gyo.config.json`)과는 따로 간다.

## 언제 쓰는지

배포되는 파일이 바뀌면 커밋에 changeset 파일 하나를 함께 넣는다. 배포되는 파일은 `.changeset/config.json`의 `changedFilePatterns`에 있는 것들이다: `src/`, `index.html`, `public/`, `vite.config.ts`, `tsconfig*.json`, `package.json`, `package-lock.json`. 테스트(`test/`), 문서, `wrangler.jsonc`는 해당되지 않는다.

changeset 없이 배포되는 파일을 커밋하면 `make check`가 실패하고, CI의 배포도 이루어지지 않는다.

## 쓰는 법

```bash
cd web
npx changeset add
```

`everyday-bible-web`을 고르고, `patch`(수정) · `minor`(기능 추가·제거) · `major`(큰 변화) 중 하나를 고른 뒤, 바뀐 내용을 한국어로 한두 줄 적는다. 질문 없이 한 번에 쓰려면 `npx changeset add --minor everyday-bible-web -m "바뀐 내용"`이다. 파일은 `.changeset/`에 직접 써도 된다:

```md
---
"everyday-bible-web": minor
---

설정에 웹 버전 행을 추가했어요.
```

배포되는 파일이 바뀌었지만 쓸 내용이 없을 때(예: `package.json`의 스크립트만 바뀜)는 `npx changeset add --empty`다. 빈 changeset은 번호를 올리지 않는다.

## 그 다음은 CI가 한다

`main`에 올라온 changeset은 `deploy-web.yml`이 배포 전에 모아서 처리한다: 가장 큰 종류로 `version`을 올리고, 그 글들로 `CHANGELOG.md`에 절을 만들고, changeset 파일을 지운 뒤 `main`에 커밋한다. 그 커밋은 어떤 워크플로도 시작하지 않는다: 제목에 `[skip ci]`가 있어서다.

GitHub은 `[skip ci]`를 커밋 메시지 **어디에서든**, 본문에서도 찾는다. 그 표시가 있는 커밋의 푸시는 워크플로를 하나도 시작하지 않으니, 오류 없이 배포만 이루어지지 않는다. 설명하려고 커밋 메시지에 그 표시를 적지 않는다.

## 하지 말 것

`npx changeset publish`와 `npx changeset git-tag`는 쓰지 않는다. 둘 다 `vX.Y.Z` 태그를 만들 수 있는데, 이 저장소에서 `v*` 태그는 APK의 릴리즈다(`RELEASE_NOTES.md`). 웹 앱의 버전은 태그도 GitHub Release도 아니다.
