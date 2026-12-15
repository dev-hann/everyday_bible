# Release notes

A release takes its notes from here. `build-shell.yml` looks for the section whose heading starts
with the tag, and a tag without one is not released. What follows the tag in the heading is the
one-line summary; the lines under the heading are the notes, written for someone who uses the app.

What is not released yet goes under `## 다음 버전`, at the top. A change to the web app reaches
every user when it is deployed, and its note waits there for the next APK. To release, rename that
heading to the tag and its one-line summary.

Then push the tag. A tag on the commit that raised the web app's version starts no workflow by
itself, because that commit's message carries `[skip ci]`: start the release with
`gh workflow run build-shell.yml --ref v<version>` (as v4.0.0 was started).

## 다음 버전

- **읽던 곳으로 돌아와요.** 앱을 다시 켜거나 다른 탭에 다녀와도 마지막으로 읽던 절에서 이어져요
- **말씀을 검색할 수 있어요.** 성경 찾기에 단어를 넣으면 그 말씀이 있는 절을 책별로 보여 줘요. 누르면 그 절로 가서 잠깐 표시해요
- 책을 다른 이름으로도 찾아요(아가서, 요한1서, 고전, 영어 이름). 한 장뿐인 책은 한 번에 열려요
- **큐티 본문을 성경에서 이어 읽을 수 있어요.** 본문 아래 `성경에서 보기`를 누르면 그 본문의 첫 절이 표시된 채 성경이 열려요. 뒤로 누르면 큐티로 돌아와요
- **장이 많은 책에서 장 고르기가 온전히 보여요.** 시편처럼 목록이 화면보다 길면 안에서 스크롤돼요. 4.1.0에서는 윗부분(책 목록·닫기·1장부터)이 화면 밖으로 나갔었어요

## v4.1.0 — 책처럼 읽히는 성경, 새로워진 큐티

앱이 새로워졌어요. 성경은 책처럼 읽히고, 큐티는 오늘 것부터 바로 열려요.

- **앱을 켜면 새 버전으로 바로 바뀌어요.** 웹 앱이 갱신된 뒤 두 번 켜야 했던 것을 한 번으로 줄였어요
- 탭 이름이 `Quiet Time`, `Settings`로 바로 잡혔고, 장 고르기의 검색칸이 `책 이름`으로 안내해요
- **성경이 책처럼 읽혀요.** 절 번호는 작게 앞에만 있고, 글자는 더 크고 줄 간격은 더 넓어요. 설정에서 글꼴을
  명조로, 절을 이어 읽기로 바꿀 수 있어요
- **앱 바의 화살표로 앞 장과 뒤 장으로 바로 가요.**
- **큐티 탭이 새로워졌어요.** 오늘의 카드가 위에 오고, 최근 7일이 한 줄로 놓여 있어요. 달력은 접혀 있다가
  펼쳐요
- **장 고르기가 아래에서 올라와요.** 구약과 신약을 나눠 보고, 책을 누르면 장이 나와요
- 탭 바에 선택된 탭이 알약으로 표시되고, 누르면 반응이 있어요
- **읽은 날이 남아요.** 큐티를 읽으면 그날에 "읽음"이 붙고, 최근 7일과 달력에 점이 찍혀요.
  이틀부터는 며칠 연속으로 읽었는지도 보여요
- **오디오에 배속과 수면 타이머가 생겼어요.** 1×·1.25×·1.5×·2×로 듣고, 15·30·45·60분 뒤에 멈추게 할 수 있어요
- **상태바와 하단 바가 앱 테마의 색을 따라가요.** 설정에서 테마를 바꾸면 위아래 바도 같이 바뀌고, 시스템을
  고르면 시스템을 따라가요
- **큐티 달력이 화면 폭을 가득 써요.** 날짜와 월 화살표가 커져서 누르기 쉬워요
- **누르는 자리가 44px 이상으로 커진 곳**: 설정의 테마·글자 크기 선택 버튼, 오디오 재생 버튼과 재생 위치
  슬라이더, 장 고르기의 장 버튼
- **장 버튼이 줄마다 같은 수로 놓여요.** 원하는 장이 몇 번째 줄 어디에 있는지 늘 같아요
- 글자 크기를 "작게"로 해도 탭 이름과 오디오 시간은 11px보다 작아지지 않아요

## v4.0.0 — 웹 앱으로 다시 만든 Everyday Bible

앱 안이 새로워졌어요. 겉으로 달라진 것은 적어요.

- **성경, 큐티, 묵상 오디오, 설정**이 그대로 있어요. 성경은 창세기부터 요한계시록까지, 책과 장을 골라 읽어요. 큐티는 달력에서 날을 고르면 그날의 제목과 본문을 보여주고, 묵상 오디오를 들을 수 있어요
- **묵상 오디오가 화면을 끄거나 다른 앱을 써도 계속 들려요.** 알림과 잠금 화면, 헤드셋 버튼으로 멈추고 다시 재생해요
- **성경은 처음 한 번만 받아요.** 그다음부터는 네트워크 없이도 앱이 열리고 성경을 읽어요. 큐티와 오디오는 연결이 필요해요
- **앱이 훨씬 작아졌어요.** 설치 파일이 약 44 MB에서 약 3 MB로 줄었어요
- 설정에서 **테마를 라이트·다크·시스템** 중에 고를 수 있어요
- **AI 성경 해설은 이 버전에 없어요.** 잠시 빼두었어요. 저장된 대화는 3.3.1까지의 앱에만 남아 있고, 이 버전으로 올리면 앱에서 더 볼 수 없어요
- **메모와 설정은 3.3.1까지의 앱에서 가져오지 않아요.** 이 버전은 빈 상태로 시작해요

이 앱은 웹 앱을 Android 셸이 보여 주는 방식으로 만들어졌어요. 앱을 다시 설치하지 않아도 웹 앱이 고쳐지면 다음에 열 때부터 바로 반영돼요.
