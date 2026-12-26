# 거기 문 열었어요?

퇴사하고 부트캠프를 찾다 AI 답을 받은 밤, 원서 쓰기 전에 열어 보는 곳이에요.

- 사이트: https://ryugi62.github.io/door-open/
- 시연 영상(41초, 안드로이드 크롬 화면 녹화): https://ryugi62.github.io/door-open/demo.mp4

<img src="docs/phone/porch.gif" width="300" alt="두드리기 단추를 누르자 멋쟁이사자처럼 문 앞에 지난 9주가 발소리와 함께 발자국으로 하나씩 찍히고, 원서를 받은 주는 노랗게 빛나는 장면">

*실제 주소, 폰 390. 두드리면 그 문 앞에 AI가 사람을 보낸 9주가 발자국으로 찍힙니다.*

**바로 쓰는 법:** 첫 화면 제목 바로 아래가 복도와 두드리기 단추 하나입니다. 읽을 문단은 없습니다.

| 심사 항목 | 볼 화면 | 코드 |
|---|---|---|
| 사용자와 문제 | 첫 화면 제목 아래 한 줄, 복도, 두드리기 단추 | [src/view.mjs](src/view.mjs) homeBody, knockBtn |
| 새로움 | 두드리면 문 앞 9주 발자국(AI가 권한 주, 원서 받은 주) | [src/view.mjs](src/view.mjs) porch, [src/domain.mjs](src/domain.mjs) porchSteps, porchTitle |
| 데이터 쓰기 | 찾은 것 두 줄 칸, 문 쪽, 쪽지의 AI 답 한 문장 | [scripts/fetch.mjs](scripts/fetch.mjs), [scripts/build.mjs](scripts/build.mjs) |
| 디자인 | 아래 화면 규칙 표, 폰 첫 화면 자리 표, 폭마다 잰 기록 | [public/style.css](public/style.css), [docs/phone.md](docs/phone.md) |
| 안정성 | 실행 방법, 시험 43개, 안내 화면 | [tests/](tests/), [.github/workflows/weekly.yml](.github/workflows/weekly.yml) |

## 실행 방법
```
GENRANK_API_KEY=grk_... node scripts/fetch.mjs data/raw   # 받은 주는 건너뜀, 아직 안 잰 주는 저장 안 함
node --test tests/*.test.mjs
node scripts/build.mjs                                      # site/ 에 정적 페이지
pip install playwright && python -m playwright install chromium && python3 scripts/og.py site   # 공유 그림
```
- 키는 GitHub Actions 비밀값(`GENRANK_API_KEY`)에만 있습니다. 브라우저로 가는 파일에는 키가 없습니다.
- `.github/workflows/weekly.yml`이 매일 한국 0시 30분에 돕니다. 새 주가 재졌으면 받고, 날짜가 바뀌어 마감이 지난 문을 닫고, 다시 만들어 GitHub Pages에 올립니다.
- 브라우저는 그날 날짜로 상태를 다시 셉니다. 그래서 만든 날과 보는 날이 달라도 남은 날수가 맞습니다.

## 쓴 GenRank.com API 경로
부르는 곳은 `scripts/fetch.mjs` 한 파일이고, 바탕 주소는 `https://www.genrank.com/api/v2`입니다.
- `GET https://www.genrank.com/api/v2/categories/services-education-coding/questions?language=ko` 지금 재는 질문 목록(8개)
- `GET https://www.genrank.com/api/v2/questions/{slug}/results?week=YYYY-MM-DD&language=ko` 주마다 AI 답 원문, 나온 이름(entities), 인용한 글(citations)
- 링크: 질문 `https://www.genrank.com/ko-kr/q/{slug}`, 브랜드 `https://www.genrank.com/ko-kr/e/{entity slug}`, 카테고리 `https://www.genrank.com/ko-kr/c/services-education-coding`
- 젠랭크 사이트 화면은 긁지 않습니다. 받은 답은 저장소에 올리지 않고(지수 재배포 금지), 화면에 쓰는 이름, 개수, 한 문장만 사이트에 넣습니다.


## 무엇을 하나
AI에게 무료 코딩 부트캠프를 물으면 이름을 여럿 댑니다. 그런데 그 과정들은 1년에 한두 번, 몇 주만 원서를 받습니다.
이 사이트는 AI가 자주 권한 부트캠프를 밤 복도의 문으로 세우고, 지금 원서를 받는 문만 열어 둡니다.
닫힌 문에는 다음에 열릴 때를, 올해 아예 안 연 문에는 판자를 붙입니다.

두드리기 단추를 누르면(문을 두 번 눌러도, 폰 뒤를 똑똑 두 번 두드려도, PC에서 K를 두 번 눌러도) 밑줄 그은 문 앞에 지난 9주가 발자국으로 찍힙니다. 예를 들어 네이버 부스트캠프는 AI는 9주 내내 이 문으로 보냈는데 문은 한 번도 안 열렸어요로 끝납니다.

## 이 서비스가 아니면 몰랐을 것 (2026년 12월 20일 주 측정, 무료 질문)
- AI가 자주 권한 문 14개 중 열린 걸 확인한 문은 3개(12월 25일 기준). 42서울 하나는 공식 쪽에서 모집 공지를 찾지 못해 확인 안 됨으로 두었습니다.
- 네이버 부스트캠프는 재 본 9주 내내 AI 답에 나왔고(최근 4주 답 24개 중 13개), 2026년에는 문을 열지 않았습니다. 12월 20일 답에서 이 이름을 댄 AI 4곳 중 3곳은 올해 안 연다는 말을 하지 않았습니다.
- 무료 질문 답에 문 이름이 89번 나왔는데, 지금 원서 받는 문은 13번이었습니다. 이 숫자와 위 한 줄은 첫 화면 복도 바로 아래에 두 줄 칸(AI가 권한 주, 원서 받은 주)과 함께 보입니다. 빌드할 때마다 다시 셉니다.
- SSAFY도 9주 내내 나왔지만 10월 25일 주부터 원서를 받은 날은 15일입니다. SW마에스트로는 9주 중 7주 나왔고 원서를 받은 날은 0일입니다.

## 폰에서 본 화면 (390×844)
| 첫 화면, 밤 | 첫 화면, 불 켬 | 열린 문 앞 9주 | 안 연 문 앞 9주 | 복도 안내판 |
|---|---|---|---|---|
| ![](docs/phone/390-night-home.png) | ![](docs/phone/390-day-home.png) | ![](docs/phone/390-night-porch.png) | ![](docs/phone/390-night-porch-closed.png) | ![](docs/phone/390-night-board.png) |

PC 1280: ![](docs/phone/1280-night-home.png)

폭 320, 360, 390, 412, 430, 768, 1280을 밤과 불 켬으로 잰 기록(옆 넘침, 가장 낮은 단추, 가장 작은 글, 가장 낮은 대비)은 [docs/phone.md](docs/phone.md), 안드로이드 크롬에서 본 기록은 [docs/device.md](docs/device.md)에 있습니다.

## 화면 규칙
꾸밈은 [public/style.css](public/style.css) 한 파일이고, 모든 쪽 첫 HTML에서 링크합니다.

| 항목 | 규칙 |
|---|---|
| 첫 화면 순서(폰) | 이름 줄 → 질문 줄 → 큰 제목 → 한 줄 → 복도 → 두드리기 단추 → (두드리면 문 앞 9주) → 이 질문에서 찾은 것 → 고른 문 이야기 → 복도 안내판 |
| 색과 뜻 | 벽 #0a0b0a는 밤 복도. 노랑 #ffd34d는 지금 원서 받는 문과 그 단추에만. 초록 #2c6256은 닫힌 문. 판자 #b8955a는 올해 안 연 문. 점선은 확인 못 한 문. 안내판은 검은 펠트 #121412와 은색 틀(불 켬에서도 펠트 그대로) |
| 글꼴 | 제목과 문패 Sunflower 700, 나머지 IBM Plex Sans KR. 둘 다 저장소에 넣음(fonts/) |
| 글 크기 | 큰 제목 폰 28(320 폭에서는 폭의 7.2%), PC 40. 본문 15~17, 가장 작은 글 13 |
| 여백 | 4, 8, 12, 16, 24, 40만 씀. 좌우 20, 묶음 사이 24, 묶음 안 8과 12 |
| 폭 | 320부터 한 칸, 900부터 두 칸(이야기 400 + 안내판), 최대 1080 |
| 누르는 칸 | 44 이상. 문 쪽 아래 붙은 단추 줄 52 |
| 쓰지 않는 것 | 그라데이션 배경, 이모지, 색 띠 카드, 카드 격자, 유리 상자, 순위 숫자 |

### 폰 첫 화면 자리 (390×844, 만든 사이트에서 잼)
| 자리 | y |
|---|---|
| 이름 줄 | 0~52 |
| 질문 줄 | 52~96 |
| 큰 제목 | 100~167 |
| 한 줄 | 173~193 |
| 복도 | 205~497 |
| 두드리기 단추 | 509~561 |
| 찾은 것 제목 | 598~662 |

복도와 두드리기 단추, 찾은 것 제목까지 밀지 않고 한 화면에 보입니다. PC 1280에서는 단추가 538~590입니다.

## 주소마다 제목, 설명, 공유 그림
질문 8개와 과정마다 따로 열리는 주소가 있고, 주소마다 그 내용에 맞는 title, meta description, og:image를 만들 때 정적 HTML에 넣습니다(scripts/build.mjs). 안 연 문과 닫힌 문, 확인 안 된 문의 공유 그림은 그 문 앞 9주 발자국 장면입니다.

| 주소 | 제목 | 공유 그림 |
|---|---|---|
| [/](https://ryugi62.github.io/door-open/) | 거기 문 열었어요? AI가 권한 부트캠프, 지금 열린 문 | [q-free.png](https://ryugi62.github.io/door-open/og/q-free.png) |
| [/q/backend/](https://ryugi62.github.io/door-open/q/backend/) | 백엔드 부트캠프, AI가 권한 문 중 지금 열린 문 | [q-backend.png](https://ryugi62.github.io/door-open/og/q-backend.png) |
| [/door/boostcamp/](https://ryugi62.github.io/door-open/door/boostcamp/) | 네이버 부스트캠프, 지금 원서 받나요? 2026년에는 문을 열지 않았어요 | [door-boostcamp.png](https://ryugi62.github.io/door-open/og/door-boostcamp.png) |
| [/door/ssafy/](https://ryugi62.github.io/door-open/door/ssafy/) | SSAFY, 지금 원서 받나요? 닫힘. 4월 말쯤 열릴 듯해요 | [door-ssafy.png](https://ryugi62.github.io/door-open/og/door-ssafy.png) |

## 복도 안내판
목록은 순위표가 아니라 건물 복도의 검은 펠트 글자판입니다. 문마다 101호부터 호수를 붙이고, 복도의 문 옆에도 같은 호수판을 달아 판을 보고 복도에서 찾을 수 있습니다. 순서는 지금 열린 문, 열릴 날이 이른 문, 닫힌 문 차례이고, AI가 몇 번 권했는지로 세우지 않습니다. 권한 수는 고른 문 이야기와 문 쪽에만 둡니다.

## 다시 올 이유: 기다리기
닫힌 문, 안 연 문, 확인 안 된 문에는 기다리기 단추가 있습니다. 누른 문과 그때 상태는 이 기기에만 둡니다(로그인, 서버 없음). 다음에 열면 맨 위에 기다린 문이 열렸는지 먼저 보입니다. 열린 문은 열렸어요와 마감, 원서 쓰러 가기 링크가 붙어 위로 올라옵니다. 새 측정 주가 들어왔으면 그것도 같이 적습니다.

## 문 두드리기: 문 앞 9주
두드리면 문이 두 번 덜컹이고, 0.3초 뒤 맨 아래(가장 옛 주)부터 0.32초마다 발자국이 하나씩 찍히며 낮은 발소리가 납니다. 발자국 하나가 한 주입니다.

| 그 주 | 발자국 |
|---|---|
| AI가 권했고 원서 안 받음 | 본문 색으로 채움 |
| AI가 권했고 원서 받음 | 노랑으로 채움, 둘레 빛. 그 박자에 문이 살짝 벌어지고 빛이 깜빡임 |
| AI가 안 권했고 원서 받음 | 노란 테두리 |
| AI가 안 권했고 원서 안 받음 | 흐린 테두리 |
| 모집을 확인 못 한 주 | 둘레 점선 |
| 젠랭크가 못 잰 주 | 짧은 가로줄 |

값은 찾은 것과 문 쪽의 두 줄 칸과 같은 값이고(`porchSteps`), 제목 숫자는 모집을 확인한 주만 셉니다(`porchTitle`, 시험 A13, A14). 다 찍히면 제목 두 줄과 이 장면 보내기가 나오고, 닫힌 문은 AI가 한 말 보기로 그 주 답 원문 한 문장과 문 안의 대답 쪽지를 펼칩니다. 찍히는 중 다시 두드리면 끝 그림으로 건너뛰고, 움직임 줄이기를 켠 기기는 다 찍힌 그림이 바로 나옵니다. 두드린 문이 찾은 것의 문과 같으면 찾은 것의 두 줄 칸은 접어 같은 칸이 연달아 보이지 않게 합니다.

**폰 뒤를 두 번 두드리기.** 움직임 센서(devicemotion)의 중력 뺀 세기를 보고, 2.2m/s²를 넘고 바로 앞 평균의 3배를 넘으면 한 번 똑, 0.12~0.6초 사이에 두 번이면 노크입니다. 화면에 손가락이 닿아 있거나 복도를 미는 동안, 노크 뒤 1.2초, 걸으며 흔들릴 때는 듣지 않습니다(`src/knock.mjs`, 시험 `tests/knock.test.mjs`). 방법은 처음에 말하지 않고, 한 번 두드린 뒤 장면 아래 한 줄로만 알려 줍니다(센서가 있는 폰은 폰 뒤, PC는 K 두 번). 아이폰 센서 허락 단추도 그 줄 옆에 있습니다. **센서 값은 기기 안에서 세고 버립니다. 밖으로 보내거나 저장하지 않습니다.** 소리는 누를 때만 Web Audio로 만듭니다.

## 안내 화면
주소 꼬리로 바로 열어 볼 수 있습니다.

| 상태 | 주소 | 화면 |
|---|---|---|
| 자료가 느림(1.2초 넘으면 문틀만, 4초 넘으면 띠) | [?state=slow](https://ryugi62.github.io/door-open/?state=slow) | ![](docs/states/390-slow.png) |
| 자료를 못 받음(다시 받기) | [?state=fail](https://ryugi62.github.io/door-open/?state=fail) | ![](docs/states/390-night-fail.png) |
| 젠랭크 새 측정을 못 받음 | [?state=stale](https://ryugi62.github.io/door-open/?state=stale) | ![](docs/states/390-stale.png) |
| 이 질문 답에 문으로 셀 이름이 없음 | [q/gov/?state=empty](https://ryugi62.github.io/door-open/q/gov/?state=empty) | ![](docs/states/390-night-empty.png) |
| 없는 주소 | [없는 쪽](https://ryugi62.github.io/door-open/door/none/) | ![](docs/states/390-404.png) |

시험용 꼬리가 붙은 주소는 그 상태를 일부러 만들어 보여 줍니다. ?state=fail에서 다시 받기를 눌러도 꼬리 때문에 계속 못 받음으로 나오고, 꼬리를 떼면 바로 받습니다. 시험용 꼬리로 연 쪽은 지난번 본 주를 기억하지 않아서, 다른 쪽을 열어도 새 측정이 들어왔다는 띠가 붙지 않습니다.

## 어떻게 세나
1. 질문 8개(젠랭크 코딩 부트캠프 카테고리에서 지금 재는 질문)의 주별 답을 받습니다. 12월 6일 주부터 빠진 AI 두 곳(Copilot, Google AI Mode)은 어느 주든 세지 않습니다. 그래서 최근 4주 답은 질문마다 24개입니다(취업 연계만 답 하나를 못 받아 23개).
2. 같은 과정의 다른 이름을 합칩니다(KT 에이블스쿨과 KT AIVLE School 등, `programs.yml`). 한 답에서는 한 번만 셉니다.
3. 최근 4주 답에 두 번 이상 나온 이름만 둡니다.
4. 한국에서 원서를 받아 사람을 뽑는 과정만 문으로 세웁니다. 원서 없이 바로 듣는 곳(freeCodeCamp 등), 제도와 신청 사이트(내일배움카드, 고용24 등), 해외 과정은 접힌 줄에 따로 둡니다. 늘 열린 것을 열린 문으로 세면 원서를 쓸 사람을 속이기 때문입니다.
5. 많이 나온 순으로 15개까지. 표에 없는 새 이름은 정할 때까지 확인 안 된 문으로 셉니다.
- 주마다 AI가 권했는지는 그 주 답에 이름이 나왔을 때만 칠합니다. 4주를 모은 순위로 칠하지 않습니다.
- 한 이름 아래 과정이 여럿이면(코드잇 스프린트, 내일배움캠프) 과정마다 마감을 적습니다. 하나라도 받으면 열린 문이고, 남은 마감 중 가장 이른 날을 보입니다.
- 아직 공식 쪽을 찾아보지 않은 곳은 확인하지 않았다고 적습니다. 찾아봤는데 없던 곳과 섞지 않습니다.
- 모집 상태는 공식 쪽에서 본 날을 문마다 적습니다. 마감이 지난 문은 다시 확인하기 전까지 저절로 닫힘이 됩니다. 나무위키나 기사만 있으면 확인 안 됨으로 둡니다.

## 화면에서 알리는 것
- 새 측정을 2주 넘게 못 받으면 아래에 그 주 측정이라고 적습니다.
- 공식 확인이 7일 넘으면 확인일 옆에 다시 확인할 때가 됐다고 적습니다.
- 그 주를 젠랭크가 못 쟀으면 두 줄 칸에 가로줄을 긋습니다.
- 자료를 다 못 받으면 문이 아직 안 눌린다고 알리고 다시 받기 단추를 보입니다. 받기 전에 누른 문은 받은 뒤 바로 열립니다.
- 질문에 AI가 부른 이름이 없으면 문 없는 복도와 그 말을 보입니다.

## 폰과 PC에서 본 것
폭 320~430 일곱 가지와 PC, 안드로이드 크롬(시뮬레이터)에서 눌러 본 결과와 사진: [docs/device.md](docs/device.md)

## 폴더
- `src/domain.mjs` 세는 규칙(파일, 네트워크, 화면을 모름). 만들기와 브라우저가 같이 씁니다
- `src/view.mjs` 화면 글과 HTML. 정적 페이지와 누른 뒤 화면이 같은 함수를 씁니다
- `src/app.mjs` 누르기, 질문 바꾸기, 달력 파일, 복도 불, 문 앞 9주 찍기, 폰 뒤 노크와 K 두 번
- `src/knock.mjs` 폰 뒤 두 번 두드리기를 알아듣는 귀(세기와 시각만 받음)
- `programs.yml` 과정 표(이름 합치기, 갈래, 공식 모집 쪽, 모집 기간과 확인일)
- `scripts/` 받기, 만들기, 공유 그림

글꼴: Sunflower, IBM Plex Sans KR (SIL Open Font License), 저장소에 넣어 둠.
출처: GenRank.com
