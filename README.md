# 진이의 모험 : Birthday Quest

남자친구 전용 2D 횡스크롤 RPG 미니게임 (플레이 시간 약 3~5분). **Made with love by 세은**

- 순수 HTML / CSS / JavaScript + Canvas 2D. 게임 엔진, 외부 라이브러리, CDN, 백엔드가 전혀 없습니다.
- 캐릭터·배경·아이템은 코드로 찍은 오리지널 픽셀 아트, 음악과 효과음은 Web Audio API 합성, 한글 픽셀 폰트(JinPixel)도 이 프로젝트용으로 직접 만들었습니다.
- 개인정보를 수집하거나 외부로 보내지 않습니다. 진행 상태는 플레이어 브라우저의 localStorage 에만 저장됩니다.

## 실행 방법

1. **가장 간단하게**: `index.html` 을 더블클릭하면 바로 실행됩니다.
2. **로컬 서버로**(Node.js 필요): `node tools/serve.js` → <http://localhost:8123/jini-adventure/>
   같은 와이파이의 휴대폰에서 확인하고 싶다면 아래처럼 GitHub Pages 에 올리는 것이 가장 쉽습니다.

## 조작

| | PC | 모바일 |
|---|---|---|
| 이동 | ← → 또는 A, D | 왼쪽 아래 ◀ ▶ (누르고 있으면 계속 이동) |
| 점프 | Space (↑, W) · 길게 누르면 더 높이 | 분홍 ▲ 버튼 (톡 눌러도 최대 높이) |
| 뿅망치 공격 | J (F, Z 도 가능) | 노란 망치 버튼 |
| 대화·상호작용 | E | 같은 버튼 (NPC 가까이 가면 말풍선으로 바뀜) |
| 발판에서 내려가기 | ↓ + Space | 가장자리로 걸어 내려가기 |
| 인벤토리 / 메뉴 | I / Esc | 오른쪽 위 버튼 |
| 퀴즈 선택 | ↑↓ + Enter, 또는 숫자 1~4 | 터치 |

## GitHub Pages 배포

1. GitHub 에서 새 저장소를 만듭니다. (예: `jini-adventure`)
   무료 계정의 Pages 는 **Public 저장소**에서만 되고, 주소를 아는 사람은 누구나 볼 수 있습니다. 퀴즈 정답(기념일, 생일)도 소스에서 보인다는 점을 참고하세요. 검색엔진 수집을 막는 `noindex` 는 이미 넣어 두었습니다.
2. **이 폴더 안의 파일 전부**를 저장소 최상위에 올립니다. (`index.html` 이 맨 위에 있어야 합니다)
   - 웹: 저장소의 *Add file → Upload files* 에 끌어다 놓기
   - 또는 git:
     ```bash
     git init
     git add .
     git commit -m "진이의 모험"
     git branch -M main
     git remote add origin https://github.com/아이디/jini-adventure.git
     git push -u origin main
     ```
3. 저장소 *Settings → Pages → Build and deployment* 에서 Source 를 **Deploy from a branch**, Branch 를 **main / (root)** 로 저장합니다.
4. 1~2분 뒤 `https://아이디.github.io/jini-adventure/` 에서 열립니다.

모든 경로가 상대 경로라 하위 경로에서 그대로 동작하고, 빌드 과정이 없습니다.

## 내용 수정하기

설정 파일 3개만 고치면 됩니다. 저장 후 새로고침하면 바로 반영됩니다.

### 캐릭터 외형 — `config/characters.js`

```js
boyfriend: {
  name: '진이',                                   // 머리 위 닉네임
  skin: '#ffe0c4',                                // 피부색
  hair: { style: 'dandy', color: '#4a3436' },     // 머리 모양과 색
  top:  { style: 'hoodie', color: '#6c9bea', accent: '#ffffff' },
  bottom: { style: 'pants', color: '#454d78' },
  shoes: '#f5efe6',
  accessories: ['scarf'],                         // ['glasses', 'cap'] 처럼 여러 개 가능
  accessoryColor: '#f0655f',
}
```

| 항목 | 고를 수 있는 값 |
|---|---|
| hair.style | `dandy` `short` `curly` `long` `wave` `bob` `ponytail` `twintail` |
| top.style | `hoodie` `tee` `shirt` `knit` `dress` |
| bottom.style | `pants` `shorts` `skirt` |
| accessories | `scarf` `glasses` `ribbon` `hairpin` `cap` `flower` |

명암, 외곽선, 걷기·점프 애니메이션, 대화창 얼굴은 색과 모양에 맞춰 자동으로 만들어집니다.

### 퀴즈 — `config/quizzes.js`

```js
{
  id: 'anniversary',              // 겹치지 않는 영문 이름
  npc: 'calendar',                // calendar | baker | cat | robot | star
  npcName: '달력 요정 나리',
  hello: ['퀴즈 전에 하는 인사말', '여러 줄 가능'],
  question: '우리가 사귀기 시작한 날짜는?',
  choices: ['6월 19일', '1월 20일', '7월 24일', '11월 22일'],
  answer: 3,                      // 정답 번호(1부터). 전부 정답이면 'all'
  correct: '정답일 때 대사',
  wrong: ['오답일 때 대사', '두 번째 오답 대사'],
  done: '퀴즈를 푼 뒤 다시 말을 걸었을 때 대사',
}
```

배열 순서 = 마을에 서 있는 순서입니다. 마지막 퀴즈는 앞의 퀴즈를 모두 풀어야 열립니다. 마을 자리가 5곳이므로 개수는 5개로 유지해 주세요.

### 제목·대사·보상·엔딩 — `config/story.js`

프롤로그, 여자친구 대사, 보상 수치, 칭호, 교환권 설명, 엔딩 크레딧이 들어 있습니다.
교환권은 한 번 쓰면 "사용 완료"가 되고, 게임을 다시 깨면 한 장 더 받습니다. 무제한으로 쓰게 하려면 `coupon.reusable` 을 `true` 로 바꾸세요.

### 맵 배치 — `js/stages.js`

지형, 발판, 하트, 몬스터, 소품의 좌표입니다. 몬스터는 `mobs: [['bee', x, 이동범위, { y: 높이 }]]` 처럼 추가하며 종류는 `slime`(푸딩 슬라임) `burr`(밤송이, 밟으면 따가움) `shroom`(버섯돌이, 두 대) `bee`(꿀벌, 날아다님) 입니다. 성질은 `js/monsters.js` 에 있습니다. 점프 한 번에 오를 수 있는 높이는 약 60 입니다.

## 저장과 초기화

- 하트, 퀴즈, 레벨, 위치가 자동 저장되어 새로고침 후 **이어하기**로 계속할 수 있습니다.
- *메뉴 → 처음부터 다시*: 진행만 초기화 (보상, 칭호 유지)
- *메뉴 → 모든 기록 초기화*: 보상과 쿠폰까지 모두 삭제
- 선물하기 전에 직접 테스트했다면 **모든 기록 초기화**를 한 번 해 주세요. (기록은 기기·브라우저마다 따로 저장됩니다)

## 폴더 구조

```
index.html            시작 파일
config/               characters.js · quizzes.js · story.js  ← 여기를 수정
css/style.css         UI 스타일
js/util.js            색·난수·픽셀 버퍼
js/sprites.js         캐릭터·NPC·몬스터·아이템 픽셀 아트
js/scenery.js         배경·지형·건물·소품 아트
js/stages.js          스테이지 배치 데이터
js/world.js           물리·충돌·카메라·파티클·렌더링
js/monsters.js        몬스터 4종과 뿅망치 공격
js/ui.js              HUD·대화창·인벤토리·보상·크레딧
js/game.js            장면 전환, 메인 루프, 퀘스트 진행
js/audio.js           8비트 음악과 효과음 합성
js/input.js           키보드·멀티터치
js/save.js            localStorage 저장
assets/fonts/         직접 만든 픽셀 폰트 (tools/build-font.js 로 생성)
tools/                폰트 생성기, 로컬 서버 (게임 실행에는 필요 없음)
```

## 휴대폰 팁

- 가로 화면이 가장 넓게 보입니다. 세로로 들면 아래쪽에 게임패드가 나타납니다.
- 아이폰은 Safari 공유 버튼 → **홈 화면에 추가** 하면 주소창 없이 전체 화면으로 즐길 수 있습니다.
- 소리가 안 나면 아이폰 옆면의 무음 스위치를 확인해 주세요.
