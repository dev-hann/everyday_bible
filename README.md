# Everyday Bible

<p align="center">
  <img src="shell/icon/icon.png" width="150" height="150" alt="Everyday Bible">
</p>

Read the Bible every day. **웹 앱(`web/`, React + Vite + TypeScript)을 Android 셸(`shell/`, gyo WebView)이 보여 준다.**

2026-12-14까지 이 저장소는 Flutter 앱이었다. 마지막 Flutter 버전은 태그 `v3.3.1`에 있다. 그 앱은 이 저장소의
릴리스를 확인하다가 4.0.0을 업데이트로 제시하고, 같은 패키지 이름과 같은 키로 그 위에 설치된다.

## 기능

- **성경**: 66권 전체. 책과 장을 골라 읽고, 말씀을 검색해 그 절로 가며, 읽던 절에서 다시 연다(`bible.json`, Flutter 앱이 품고 있던 것과 같은 파일).
- **큐티**: 오늘의 카드와 최근 7일, 달력에서 날을 고르면 그날의 제목과 본문. 본문 아래에서 성경의 그 자리로 바로 간다. 한국성서유회 QT API를 셸의 relay가 받는다.
- **묵상 오디오**: 그날의 묵상 음성. 앱의 플레이어가 재생해 화면을 꺼도 들린다(`@gyo-community/audio`).
- **설정**: 읽기(글꼴 고딕·명조, 줄 간격, 절 표시)와 화면(테마, 글자 크기 3단), 앱 버전과 업데이트.

AI 성경 해설은 이 버전에 없다(ADR-0012).

## 구조

| 경로     | 내용                                                                                  |
|--------|-------------------------------------------------------------------------------------|
| `web/` | 웹 앱. 화면·데이터층·테스트. [`web/README.md`](web/README.md)                             |
| `shell/` | Android 셸(gyo). [`shell/README.md`](shell/README.md)                               |
| `docs/` | 아키텍처·코딩 규칙·설계, 결정 기록(`adr/`). [`AGENTS.md`](AGENTS.md)가 색인이다.                  |

## 개발

```bash
npm install --prefix web   # 처음 한 번
npm run dev --prefix web   # 개발 서버, 포트 3000
cd shell && gyo run        # 셸을 기기에 설치해 실행: shell/README.md
make check                 # changeset 검사 + lint + 형식 + 타입 + 테스트 + 빌드. 커밋·푸시 전에 훅이 돈다
```

Node 24, JDK 17, Android SDK platform 36이 필요하다. `gyo doctor`로 확인한다.

## 배포

- **웹 앱**: `main`에 `web/` 변경이 올라오면 GitHub Actions(`deploy-web.yml`)이 Cloudflare에 배포한다.
  셸이 그 주소를 열므로 웹 변경은 앱을 다시 설치하지 않아도 반영된다.
- **웹 앱의 버전**: `web/package.json`의 `version`. APK 버전과는 따로 간다. 배포되는 파일이 바뀌는 커밋에는
  changeset(`web/.changeset/`)이 함께 들어가야 한다.
- **앱**: `v<버전>` 태그를 밀면 GitHub Actions(`build-shell.yml`)이 릴리스 키로 서명한 APK를 그 태그의 Release로 올린다.
  버전은 `shell/gyo.config.json`의 `version`·`versionCode`이고, 릴리즈 노트는 `RELEASE_NOTES.md`의 `## v<버전>` 절이다.
  릴리스는 사용자의 결정이다.

## License

Copyright © 2018 [Scripture Union Korea](https://www.su.or.kr/). All rights reserved.
