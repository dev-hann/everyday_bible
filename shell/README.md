# Everyday Bible Android 셸

웹 앱(`../web`)을 Android WebView에 담는 gyo 프로젝트다. `lib/`는 `../web`으로 향한 심링크다.

## 실행

폰을 USB 또는 무선 디버깅으로 연결한 뒤:

```bash
cd shell
gyo run
```

`web`의 개발 서버(`vite dev`, 포트 3000)를 띄우고 디버그 APK를 빌드해 설치하고 실행한다. 멈추려면 `Ctrl+C`.
gyo CLI가 전역에 없으면 gyo 저장소에서 실행한다: `node <gyo>/cli/dist/index.js run`.

빌드에는 Node 24, JDK 17, SDK platform 36이 필요하다. `gyo doctor`로 확인할 수 있다.

### 에뮬레이터

`development` 프로필은 `localhost`를 이 PC의 LAN 주소로 바꾸지만, `dev-server` 프로필은 주소를 그대로 쓴다.
에뮬레이터에서 개발 서버를 이미 띄워 둔 채 셸만 설치하려면 기기의 3000번 포트를 PC로 돌린다:

```bash
cd ../web && npm run dev &            # 또는 이미 떠 있는 서버
adb -s emulator-5554 reverse tcp:3000 tcp:3000
cd ../shell && gyo run -p dev-server -d emulator-5554
```

### 프로필

`gyo.config.json`의 `profiles`가 셸이 열 주소이고, `-p <프로필>`로 고른다. gyo가 빌드 때 그 주소를
`gyo-config.json`에 구워 넣는다.

| 프로필 | 주소 | 쓸 때 |
|---|---|---|
| `development` (기본) | `http://localhost:3000` | `gyo run`이 개발 서버를 직접 띄운다. localhost는 빌드 때 이 PC의 LAN 주소로 바뀐다. |
| `dev-server` | `http://localhost:3000` | 개발 서버가 이미 떠 있고 셸만 설치한다. |
| `standalone` | 배포된 웹 앱 | PC도 개발 서버도 없이 앱을 받아 본다. 릴리즈 빌드는 이 프로필이다. |

`standalone`의 주소는 배포되는 웹 앱의 주소 그 자체다. **그 주소는 APK에 구워지고, 페이지의 저장소(설정)와
service worker(오프라인 성경)는 그 주소에 묶여 있다.** 첫 릴리즈 전에 주소가 맞는지 확인한다: 바꾸려면 새 APK가
필요하고, 독자의 저장소와 캐시는 옛 주소에 남는다.

릴리즈 빌드에서는 `http`가 거부되므로 `standalone`은 `https`여야 한다.

## 패키지 이름, 버전, 아이콘

패키지 이름은 `com.example.everyday_bible`이다. 2026-12-14까지 이 이름은 Flutter 앱의 것이었고 그 앱은
같은 릴리스 키로 서명됐다. 그래서 이 셸의 릴리즈 APK는 Flutter 앱을 지우지 않고 그 위에 설치되고, Flutter 앱의
자체 업데이터(3.3.1까지)가 그것을 업데이트로 제시한다.

이 이름은 세 곳에 있다: `android/app/build.gradle`의 `namespace`와 `applicationId`, 그리고
`MainActivity.kt`의 패키지(`android/app/src/main/java/com/example/everyday_bible/`). 셋이 같아야
한다. gyo가 앱을 `<applicationId>/.MainActivity`로 실행하기 때문이다.

`gyo.config.json`의 `packageName`은 `gyo create`가 프로젝트를 만들 때만 쓰이고 `gyo run`·`gyo build`는
다시 적용하지 않는다. 그래서 셸을 새 템플릿으로 다시 만들 때는 위 세 곳을 직접 맞춰야 한다.

버전과 아이콘은 gyo가 빌드마다 `gyo.config.json`에서 APK로 옮긴다. `version`이 `versionName`,
`platforms.android.versionCode`가 `versionCode`다. `versionCode`는 10000×major + 100×minor + patch
으로 정한다: Flutter 앱의 마지막 버전은 3.3.1+5였고, 그 위에 설치되려면 더 커야 한다.

런처 아이콘은 `platforms.android.icon`이 가리키는 `icon/launcher.png`다(192px). 앱 아이콘 `icon/icon.png`을
줄인 것이다.

디버그 빌드는 이 PC의 디버그 키로 서명되므로, 릴리즈 APK가 설치된 기기에는 `gyo run`으로 덮어쓸 수
없다. 개발은 릴리즈 앱이 없는 기기(에뮬레이터)에서 한다.

## 권한

앱의 매니페스트에 직접 적는다(`android/app/src/main/AndroidManifest.xml`). 오늘은 하나다: 앱 업데이트가 쓰는
`REQUEST_INSTALL_PACKAGES`(Android 8 이상). 오디오 서비스가 쓰는 `FOREGROUND_SERVICE`,
`FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `WAKE_LOCK`은 `@gyo-community/audio`의 모듈 매니페스트가 선언하고,
앱 매니페스트로 병합된다. 묵상 오디오의 알림은 미디어 세션의 것이어서 알림 권한이 필요 없다.

## 릴리스

릴리즈는 GitHub Actions가 빌드한다(`build-shell.yml`). 저장소 루트 `README.md`의 배포.

## 플러그인

gyo 플러그인은 npm에서 받고 `web/package.json`의 의존성이다: `@gyo-community/http`, `device-info`,
`app-launcher`, `audio`, `system-bars`.
플러그인의 `android/`는 Gradle 라이브러리 모듈이라서, `gyo run`·`gyo build`·`gyo install`은 그
모듈을 앱 빌드에 포함하고 등록 코드를 만든다. 플러그인을 추가한 뒤에는 셸을 다시 빌드해야 한다.

- 커밋되는 것: `android/gyo.settings.gradle`, `android/app/gyo.build.gradle`,
  `android/app/src/main/java/gyo/plugins/bridge/PluginRegistry.kt`. 셋 다 gyo가 다시 쓴다.
- 커밋되지 않는 것: `.gyo-plugins`(마지막 동기화 기록), `android/app/src/main/assets/gyo-config.json`,
  `local.properties`.

`android/gyo-bridge/`는 gyo CLI의 템플릿에서 온 모듈이다. gyo가 덮어쓰지 않으므로, 템플릿이 바뀌면
셸의 `MainActivity.kt`와 함께 손으로 맞춘다.

## 창의 색

셸 창 자체의 색은 `android/app/src/main/res/values/themes.xml`에 있다. 앱은 다크 테마를 기본으로 하므로,
상태바와 내비게이션 바, 페이지 뒤의 창 배경을 앱 바의 색(`colors.xml`의 `app_bar`)으로 둔다. 이 색은
페이지가 열리기 전까지 보이는 것이다. 페이지가 열리면 `@gyo-community/system-bars`가 페이지의 테마에
맞춰 상태바와 내비게이션 바를 다시 칠한다.

같은 이유로 `MainActivity.kt`의 `setupWebView`가 WebView의 배경색을 그 색으로 둔다. WebView는 페이지의
스타일시트가 읽히기 전까지 흰색으로 칠해지기 때문이다. 템플릿과 다른 줄은 이것 하나다.

## iOS

만들지 않는다: `gyo.config.json`의 `platforms.ios.enabled`가 `false`이다. gyo의 플러그인에 Swift 구현이
생기면, `ios/`를 그때의 템플릿으로 만들고 플러그인을 포함한다. 웹 앱 쪽은 손댈 것이 없다: 페이지는 기기에
플러그인으로만 닿고, 플러그인이 없으면 각 기능이 물러난다([`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)).

## 뒤로가기

시스템 뒤로는 셸이 페이지에 넘긴다(`gyo:backbutton`). 페이지는 장 고르기 시트를 닫고, 앞 페이지가 있면 가고,
둘 다 없으면 누름을 그냥 둬서 앱이 뒤로 물러난다. 탭 사이는 히스토리에 남지 않는다: 어느 탭에서 뒤로를 눌러도
앱이 뒤로 물러난다. 자세한 것은 [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)의 The Back of the App.
