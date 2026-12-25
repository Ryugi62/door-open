# 거기 문 열었어요?

AI에게 무료 코딩 부트캠프를 물으면 이름을 여럿 댑니다. 그런데 그 과정들은 1년에 한두 번, 몇 주만 원서를 받습니다.
이 사이트는 AI가 자주 권한 부트캠프를 밤 복도의 문으로 세우고, 지금 원서를 받는 문만 열어 둡니다.
닫힌 문에는 다음에 열릴 때를, 올해 아예 안 연 문에는 판자를 붙입니다.

- 사이트: https://ryugi62.github.io/door-open/
- 출처: GenRank.com (AI 답 원문, 나온 이름, 인용한 글, 측정 주). 모집 상태는 과정마다 공식 모집 쪽에서 사람이 확인합니다.

## 이 서비스가 아니면 몰랐을 것 (2026년 12월 20일 주 측정, 무료 질문)
- AI가 자주 권한 문 14개 중 열린 걸 확인한 문은 2개(12월 25일 기준). 7개는 아직 공식 쪽에서 확인하지 못했습니다.
- 네이버 부스트캠프는 재 본 9주 내내 AI 답에 나왔고(최근 4주 답 24개 중 13개), 2026년에는 문을 열지 않았습니다. 12월 20일 답에서 이 이름을 댄 AI 4곳 중 3곳은 올해 안 연다는 말을 하지 않았습니다.
- SSAFY도 9주 내내 나왔지만 10월 25일 주부터 원서를 받은 날은 15일입니다.

## 어떻게 세나
1. 질문 8개(젠랭크 코딩 부트캠프 카테고리에서 지금 재는 질문)의 주별 답을 받습니다. 12월 6일 주부터 빠진 AI 두 곳(Copilot, Google AI Mode)은 어느 주든 세지 않습니다. 그래서 최근 4주 답은 질문마다 24개입니다.
2. 같은 과정의 다른 이름을 합칩니다(KT 에이블스쿨과 KT AIVLE School 등, `programs.yml`). 한 답에서는 한 번만 셉니다.
3. 최근 4주 답에 두 번 이상 나온 이름만 둡니다.
4. 한국에서 원서를 받아 사람을 뽑는 과정만 문으로 세웁니다. 원서 없이 바로 듣는 곳(freeCodeCamp 등), 제도와 신청 사이트(내일배움카드, 고용24 등), 해외 과정은 접힌 줄에 따로 둡니다. 늘 열린 것을 열린 문으로 세면 원서를 쓸 사람을 속이기 때문입니다.
5. 많이 나온 순으로 15개까지. 표에 없는 새 이름은 정할 때까지 확인 안 된 문으로 셉니다.
- 주마다 AI가 권했는지는 그 주 답에 이름이 나왔을 때만 칠합니다. 4주를 모은 순위로 칠하지 않습니다.
- 모집 상태는 공식 쪽에서 본 날을 문마다 적습니다. 마감이 지난 문은 다시 확인하기 전까지 저절로 닫힘이 됩니다. 나무위키나 기사만 있으면 확인 안 됨으로 둡니다.

## 쓴 GenRank API
- `GET /api/v2/categories/services-education-coding/questions` 질문 목록
- `GET /api/v2/questions/{slug}/results?week=YYYY-MM-DD` 주마다 AI 답 원문, 나온 이름(entities), 인용한 글(citations)
- 링크: 질문 `https://www.genrank.com/ko-kr/q/{slug}`, 브랜드 `https://www.genrank.com/ko-kr/e/{entity slug}`, 카테고리 `https://www.genrank.com/ko-kr/c/services-education-coding`
- 젠랭크 사이트 화면은 긁지 않습니다. 받은 답은 저장소에 올리지 않고(지수 재배포 금지), 화면에 쓰는 이름, 개수, 한 문장만 사이트에 넣습니다.

## 실행
```
GENRANK_API_KEY=grk_... node scripts/fetch.mjs data/raw   # 받은 주는 건너뜀, 아직 안 잰 주는 저장 안 함
node --test tests/*.test.mjs
node scripts/build.mjs                                      # site/ 에 정적 페이지
pip install playwright && python -m playwright install chromium && python3 scripts/og.py site   # 공유 그림
```
- 키는 GitHub Actions 비밀값(`GENRANK_API_KEY`)에만 있습니다. 브라우저로 가는 파일에는 키가 없습니다.
- `.github/workflows/weekly.yml`이 매일 한국 0시 30분에 돕니다. 새 주가 재졌으면 받고, 날짜가 바뀌어 마감이 지난 문을 닫고, 다시 만들어 GitHub Pages에 올립니다.
- 브라우저는 그날 날짜로 상태를 다시 셉니다. 그래서 만든 날과 보는 날이 달라도 남은 날수가 맞습니다.

## 화면에서 알리는 것
- 새 측정을 2주 넘게 못 받으면 아래에 그 주 측정이라고 적습니다.
- 공식 확인이 7일 넘으면 확인일 옆에 다시 확인할 때가 됐다고 적습니다.
- 그 주를 젠랭크가 못 쟀으면 두 줄 칸에 가로줄을 긋습니다.
- 질문에 AI가 부른 이름이 없으면 문 없는 복도와 그 말을 보입니다.

## 폰과 PC에서 본 것
폭 320~430 일곱 가지와 PC, 안드로이드 크롬(시뮬레이터)에서 눌러 본 결과와 사진: [docs/device.md](docs/device.md)

## 폴더
- `src/domain.mjs` 세는 규칙(파일, 네트워크, 화면을 모름). 만들기와 브라우저가 같이 씁니다
- `src/view.mjs` 화면 글과 HTML. 정적 페이지와 누른 뒤 화면이 같은 함수를 씁니다
- `src/app.mjs` 누르기, 질문 바꾸기, 달력 파일, 복도 불
- `programs.yml` 과정 표(이름 합치기, 갈래, 공식 모집 쪽, 모집 기간과 확인일)
- `scripts/` 받기, 만들기, 공유 그림

글꼴: Sunflower, IBM Plex Sans KR (SIL Open Font License), 저장소에 넣어 둠.
출처: GenRank.com
