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
  assert.match(h, /class="tap"/);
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
