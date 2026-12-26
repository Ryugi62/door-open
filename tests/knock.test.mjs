// 3차(정한모양.md 3차 1번): 폰 뒤 두 번 두드리기, 복도 안내판, 열린 문도 대답
import test from 'node:test';
import assert from 'node:assert/strict';
import { knockEar } from '../src/knock.mjs';
import { homeBody, doorBody, doorsFor, slip, card } from '../src/view.mjs';

// 60Hz 표본. spikes: [초, 세기]. 나머지는 잔떨림 base
function feed(ear, secs, spikes = [], base = 0.12, wob = 0) {
  const hits = [];
  for (let i = 0; i < secs * 60; i++) {
    const t = i / 60;
    let m = base * (1 + 0.3 * Math.sin(i * 1.7)) + (wob ? wob * Math.abs(Math.sin(t * Math.PI * 2 * 1.8)) * 2 : 0);
    for (const [s, a] of spikes) if (Math.abs(t - s) < 1 / 59) m = a;
    if (ear.feed(m, t * 1000)) hits.push(Math.round(t * 1000));
  }
  return hits;
}

test('0.12~0.6초 사이 두 번 똑이면 노크 한 번', () => {
  assert.equal(feed(knockEar(), 3, [[1, 6], [1.25, 5]]).length, 1);
  assert.equal(feed(knockEar(), 3, [[1, 3], [1.5, 3]]).length, 1);
});

test('한 번만 치거나 너무 느리게 두 번이면 아니다', () => {
  assert.equal(feed(knockEar(), 3, [[1, 6]]).length, 0);
  assert.equal(feed(knockEar(), 3, [[1, 6], [1.9, 6]]).length, 0);
  assert.equal(feed(knockEar(), 3, [[1, 6], [1.05, 6]]).length, 0); // 한 번 친 것이 두 표본에 걸친 것
});

test('길게 미는 힘(0.3초 넘게 센 값)은 두 번으로 세지 않는다', () => {
  const plateau = [];
  for (let k = 0; k < 18; k++) plateau.push([1 + k / 60, 7]);
  assert.equal(feed(knockEar(), 3, plateau).length, 0);
  const two = [];
  for (let k = 0; k < 18; k++) { two.push([1 + k / 60, 7]); two.push([1.45 + k / 60, 7]); }
  assert.equal(feed(knockEar(), 3, two).length, 0);
});

test('약한 흔들림과 걸을 때는 듣지 않는다', () => {
  assert.equal(feed(knockEar(), 3, [[1, 1.8], [1.25, 1.8]]).length, 0);
  assert.equal(feed(knockEar(), 4, [[2, 6], [2.25, 6]], 0.2, 1.2).length, 0);
});

test('노크 뒤 1.2초와 손가락이 닿은 동안은 듣지 않는다', () => {
  assert.equal(feed(knockEar(), 4, [[1, 6], [1.25, 6], [1.6, 6], [1.85, 6]]).length, 1);
  const ear = knockEar(); ear.hold(true);
  assert.equal(feed(ear, 3, [[1, 6], [1.25, 6]]).length, 0);
  ear.hold(false);
  assert.equal(feed(knockEar(), 3, [[1, 6], [1.25, 6]]).length, 1);
});

// 안드로이드 크롬에서 탭을 연 직후 실제로 받은 표본(12/25 시뮬레이터 기록, 0.2초 사이 두 번). 화면을 그리느라 표본이 127ms 비었다
const OPENED = [[14,0],[42,0],[57,0],[74,0],[95,0],[107,0],[130,0],[142,0],[162,0],[191,0],[263,0],[386,0],[393,0],[409,0],[430,0],[442,0],[525,0],[541,0],[572,0],[574,0],[643,0],[678,0],[692,0],[707,0],[727,0],[741,0],[761,0],[790,0],[808,0],[933,0],[947,0],[1000,6],[1001,6],[1011,6],[1138,6],[1141,6],[1168,0],[1178,0],[1191,0],[1209,0],[1227,0],[1245,0],[1270,0],[1277,0],[1309,0],[1326,0],[1342,0],[1363,0],[1388,0],[1412,0],[1426,0],[1504,0],[1512,0],[1532,0],[1541,0],[1558,0],[1574,0],[1605,0],[1609,0],[1626,0],[1646,0],[1662,0],[1683,0],[1691,0],[1714,0],[1724,0],[1743,0],[1757,0]];
const play = (ear, rows) => rows.filter(([t, m]) => ear.feed(m, t)).length;

test('탭을 연 직후 표본이 듬성듬성 와도 두 번 똑은 노크다', () => {
  assert.equal(play(knockEar(), OPENED), 1);
});

test('표본이 듬성듬성 와도 한 번만 친 것과 0.9초 사이는 아니다', () => {
  assert.equal(play(knockEar(), OPENED.filter(([t]) => t < 1100 || t > 1160)), 0);
  assert.equal(play(knockEar(), OPENED.map(([t, m]) => [t, t >= 1138 && t < 1160 ? 0 : m]).concat([[1900, 6], [1920, 0], [2000, 0]])), 0);
});

test('똑 앞에 표본이 0.4초 비어도 두 번 똑을 걷는 흔들림으로 보지 않는다', () => {
  // 12/25 안드로이드 크롬, 탭을 연 직후 1.4초에 받은 표본
  assert.equal(play(knockEar(), [[51,0],[68,0],[119,0],[139,0],[153,0],[235,0],[254,0],[272,0],[286,0],[301,0],[319,0],[456,0],[845,0],[1098,0],[1147,0],[1152,0],[1169,6],[1201,6],[1222,6],[1254,6],[1270,0],[1284,0],[1304,0],[1320,0],[1342,0],[1353,0],[1370,0],[1386,6],[1404,6],[1420,6],[1435,0],[1451,0],[1490,0],[1502,0],[1522,0],[1538,0],[1560,0],[1571,0],[1586,0],[1616,0],[1622,0],[1636,0],[1666,0],[1668,0],[1689,0]]), 1);
});

test('센서가 켜지고 0.2초 만에 친 두 번 똑도 노크다', () => {
  // 12/25 안드로이드 크롬, 첫 표본 0.36초, 첫 똑 0.59초
  assert.equal(play(knockEar(), [[362,0],[398,0],[414,0],[430,0],[452,0],[485,0],[524,0],[529,0],[547,0],[585,6],[604,6],[615,6],[661,6],[665,6],[680,0],[702,0],[721,0],[740,0],[745,0],[762,6],[780,6],[805,6],[816,6],[828,6],[850,0],[865,0],[886,0],[896,0],[922,0],[930,0],[945,0],[962,0],[992,0],[1004,0],[1014,0],[1033,0],[1054,0],[1075,0],[1080,0],[1096,0]]), 1);
});

// 작은 자료: 열린 문 하나(답 원문 있음), 닫힌 문 하나, 안 연 문 하나. 만들기 전에도 돈다
const T = '2026-12-25';
const prog = (key, name, x) => ({ key, name, names: [name], kind: 'door', checked: '2026-12-24', complete: true, url: `https://example.com/${key}`, home: 'free', ...x });
const site = { base: '/door-open/', repo: '', weeks: ['2026-12-06', '2026-12-13', '2026-12-20'], programs: {
  likelion: prog('likelion', '멋쟁이사자처럼', { state: 'open', periods: [{ start: '2026-12-01', end: '2026-12-27' }] }),
  ssafy: prog('ssafy', 'SSAFY', { state: 'closed', periods: [{ start: '2026-10-26', end: '2026-11-09' }], guess: { open: '2027-04-27', text: '4월 말' } }),
  boost: prog('boost', '네이버 부스트캠프', { state: 'off', off_year: 2026, periods: [] }),
}, questions: [{ key: 'free', slug: 's', chip: '무료', phrase: '무료 코딩 부트캠프', answers: 24, counts: { likelion: 4, ssafy: 13, boost: 13 }, ai: { likelion: '011', ssafy: '111', boost: '111' }, free: [], not: [],
  quotes: { likelion: { text: '멋쟁이사자처럼 부트캠프는 비전공자에게 좋아요.', name: '멋쟁이사자처럼', model: '구글 AI 개요', week: '2026-12-20', cites: [] } },
  doors: [{ key: 'likelion', n: 4 }, { key: 'ssafy', n: 13 }, { key: 'boost', n: 13 }] }] };

test('첫 화면 목록은 호수가 붙은 안내판이고 AI 권한 수를 줄마다 적지 않는다', () => {
  const h = homeBody(site, 0, T), L = doorsFor(site, site.questions[0], T);
  assert.match(h, new RegExp(`class="board"[^>]*aria-label="이 복도의 문 ${L.length}개"`));
  const board = h.slice(h.indexOf('class="board"'), h.indexOf('</section>', h.indexOf('class="board"')));
  assert.match(board, /<span class="n">101<\/span>/);
  assert.match(board, new RegExp(`<span class="n">${100 + L.length}</span>`));
  assert.doesNotMatch(board, /답 \d+개 중/);
  assert.match(board, /AI가 몇 번 권했는지로 세우지 않았어요/);
  assert.match(h, /class="no"[^>]*>101</); // 복도 문 옆 호수판
  assert.match(h, /aria-label="101호 /);
  assert.match(h, /class="kb"/);
  assert.doesNotMatch(h, /문 \d+개 모두 보기/);
});

test('열린 문도 두드리면 들어오세요라고 대답한다', () => {
  const q = site.questions[0], L = doorsFor(site, q, T), o = L.find(d => d.st.s === 'o' && q.quotes[d.key]);
  assert.ok(o, '답 원문이 있는 열린 문');
  const s = slip(site, o, q);
  assert.match(s.ans[0], /^들어오세요\. /);
  assert.match(s.html, /공식 원서 쓰러 가기/);
  assert.match(card(site, o, q, T), /data-knock/);
  assert.match(doorBody(site, o.key, 0, T), /data-knock/);
});

// 12/26 검수: 길게 민 것 가운데 표본이 비면(탭을 연 직후 화면 그리는 중) 똑 두 번으로 세던 것
function raw(ear, samples) { const hits = []; for (const [t, m] of samples) if (ear.feed(m, t)) hits.push(t); return hits; }
const calm = (a, b, dt = 16) => { const r = []; for (let t = a; t < b; t += dt) r.push([t, 0.05]); return r; };
test('길게 민 것 가운데 표본이 비어도 똑 두 번이 아니다', () => {
  let s = calm(0, 500); for (let t = 500; t < 900; t += 16) { if (t > 600 && t < 720) continue; s.push([t, 6]); } s.push(...calm(900, 2500));
  assert.equal(raw(knockEar(), s).length, 0, '0.4초 민 것 + 가운데 120ms 빔');
  s = calm(0, 500); for (let t = 500; t < 900; t += 16) { if (t > 560 && t < 640) continue; if (t > 700 && t < 800) continue; s.push([t, 6]); } s.push(...calm(900, 2500));
  assert.equal(raw(knockEar(), s).length, 0, '0.4초 민 것 + 두 번 빔');
  s = calm(0, 500); for (let t = 500; t < 800; t += 16) { if (t > 580 && t < 700) continue; s.push([t, 6]); } s.push(...calm(800, 2500));
  assert.equal(raw(knockEar(), s).length, 0, '0.3초 민 것 + 가운데 120ms 빔');
});
test('탭을 연 직후 첫 똑 뒤 표본이 비어도 두 번 친 것은 대답한다', () => {
  assert.equal(raw(knockEar(), [[0, 0.05], [150, 0.05], [400, 6], [600, 6], [616, 0.05], ...calm(632, 2500)]).length, 1);
});
test('아주 빨리 두 번 친 것이 표본 틈으로 늘어나도 노크가 아니다', () => {
  // 12/26 00:59 실제 주소 안드로이드 크롬: 0.05초 사이 두 번이 775~813, 87ms 빔, 900으로 들어와 대답했다
  const s = [[705.4, 0], [726, 0], [740.1, 0], [755.4, 0], [774.7, 6], [788.7, 6], [813.3, 6], [900.2, 6], [900.4, 6], [905.3, 0], ...calm(933, 2500)];
  assert.equal(raw(knockEar(), [...calm(300, 700), ...s]).length, 0);
});
test('0.5초마다 걷는 흔들림(세기 3.5, 사이 0.8)에는 대답하지 않는다', () => {
  // 12/26 검수자 표본 t.mjs 걷기 줄: 2908a12는 608ms에 대답했다
  const s = []; for (let t = 0; t < 4000; t += 16) s.push([t, t % 500 < 100 ? 3.5 : 0.8]);
  assert.equal(raw(knockEar(), s).length, 0);
  const w = []; for (let t = 0; t < 4000; t += 16) w.push([t, t % 500 < 50 ? 5 : 0.6]);
  assert.equal(raw(knockEar(), w).length, 0, '좁은 걸음 0.05초, 사이 0.6');
  // 12/26 실제 주소 시뮬레이터 크롬: 쪽을 열고 가만히 있다가 걷기 시작하면 앞의 조용한 때가 1초 평균을 묽혀 5판에 2판 대답했다
  for (const lead of [300, 500, 700, 900]) {
    const v = calm(0, lead); for (let t = lead; t < lead + 4000; t += 16) v.push([t, (t - lead) % 500 < 100 ? 3.5 : 0.8]);
    assert.equal(raw(knockEar(), v).length, 0, `조용히 ${lead}ms 뒤 걷기`);
  }
});
test('손에 들고 잔떨림(0.3)이 있어도 두 번 친 것은 대답한다', () => {
  const s = []; for (let t = 0; t < 2500; t += 16) s.push([t, (t >= 1000 && t < 1020) || (t >= 1250 && t < 1270) ? 6 : 0.3 * (1 + 0.3 * Math.sin(t))]);
  assert.equal(raw(knockEar(), s).length, 1);
  // 손에 든 폰은 똑 뒤에 0.1초쯤 잔울림(1.5)이 남는다. 0.2초 사이 두 번이어도 대답한다
  const r = []; for (let t = 0; t < 2500; t += 16) { const k = [1000, 1200].find(a => t >= a && t < a + 100); r.push([t, k === undefined ? 0.2 : t - k < 20 ? 6 : 1.5]); }
  assert.equal(raw(knockEar(), r).length, 1, '잔울림 있는 두 번');
});

test('탭을 연 직후 걸음 하나가 표본 틈으로 두 조각이 나도 대답하지 않는다', () => {
  // 12/26 실제 주소 안드로이드 크롬(aa0d226): 걷기 3.5가 2272~2442에 137ms 빔으로 갈라져 들어오고 바로 0.8이 이어졌는데 대답했다.
  // 따로 친 두 똑은 끝나면 잠잠해진다. 두 번째 똑 뒤 0.15초 안에 잠잠한 표본(0.5 이하)이 안 오면 대답하지 않는다
  assert.equal(play(knockEar(), [[1692,0],[1721,0],[1746,0],[1882,0],[1908,0],[1944,0],[1961,0],[1972,0],[1988,0],[2017,0],[2022,0],[2051,0],[2056,0],[2084,0],[2090,0],[2106,0],[2126,0],[2140,0],[2156,0],[2175,0],[2199,0],[2219,0],[2222,0],[2255,0],[2272,3.5],[2288,3.5],[2426,3.5],[2442,3.5],[2464,0.8],[2776,0.8],[2788,0.8],[2805,0.8],[2833,0.8],[2859,3.5],[2874,3.5],[2890,3.5],[2910,0.8],[2933,0.8],[2938,0.8],[2961,0.8],[2975,0.8],[2988,0.8],[3009,0.8],[3031,0.8],[3039,0.8],[3079,0.8],[3088,0.8],[3105,0.8],[3177,0.8],[3261,0.8],[3294,0.8]]), 0);
});

// 4차 첫 화면(SPEC A15)
import { homeBody as hb4 } from '../src/view.mjs';
test('A15 첫 화면은 한 줄과 두드리기 단추 하나, 방법 띠 없음', () => {
  const h = hb4(site, 0, T);
  assert.ok(!h.includes('class="tap"'), '방법 띠가 남음');
  assert.ok(!h.includes('class="kick"'), '여는 순간 두 줄이 남음');
  assert.match(h, /<button[^>]*class="kb"[^>]*>.*101호 [^<]+ 두드리기/);
  assert.match(h, /class="line">퇴사하고 AI에게 부트캠프를 물은 밤, 원서\u00a0쓰기\u00a0전에\./);
});

// 문 두 번 누르기(SPEC A16). 12/26 검수: 101호를 누르고 0.3초 뒤 102호를 누르면 101호가 두드려졌다
import { pressTwice } from '../src/knock.mjs';
test('A16 같은 문을 0.6초 안에 두 번 누를 때만 두드린다', () => {
  const run = rows => { const p = pressTwice(); return rows.map(([i, t]) => p(i, t)); };
  assert.deepEqual(run([[0, 50], [0, 350]]), [false, true]);
  assert.deepEqual(run([[0, 50], [0, 649]]), [false, true]);
  assert.deepEqual(run([[0, 50], [0, 650]]), [false, false], '0.6초가 지나면 다시 고르기');
  assert.deepEqual(run([[0, 50], [1, 350]]), [false, false], '다른 문은 고르기');
  assert.deepEqual(run([[0, 50], [1, 250], [1, 450]]), [false, false, true], '뒤에 고른 문을 이어 두드린다');
  assert.deepEqual(run([[0, 50], [1, 250], [0, 450]]), [false, false, false], '돌아와도 두 번이 아니다');
  assert.deepEqual(run([[0, 50], [0, 200], [0, 350]]), [false, true, false], '세 번째는 새로 센다');
});
