import test from 'node:test';
import assert from 'node:assert/strict';
import { doorStatus, recRow, daysOpen, orderDoors, quoteSentence, oldYear, reminderDay, aiRow, recentCounts, sortDoorsOut, nameIndex } from '../src/domain.mjs';

const ssafy = { key: 'ssafy', kind: 'door', state: 'closed', checked: '2026-12-24', complete: true,
  periods: [{ start: '2026-10-26', end: '2026-11-09' }, { start: '2026-04-27', end: '2026-05-11' }],
  guess: { open: '2027-04-27', text: '4월 말' } };
const jungle = { key: 'jungle', kind: 'door', state: 'closed', checked: '2026-12-24', complete: true,
  periods: [{ start: '2026-12-28', end: '2027-01-17', official: true }, { start: '2026-06-08', end: '2026-07-05' }] };
const sprint = { key: 'sprint', kind: 'door', state: 'open', checked: '2026-12-24', complete: false, periods: [{ start: null, end: '2026-12-24' }] };
const boost = { key: 'boost', kind: 'door', state: 'off', off_year: 2026, complete: true, periods: [], checked: '2026-12-24' };
const weeks = ['2026-10-25', '2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06', '2026-12-13', '2026-12-20'];

test('닫힌 문은 지난 기수에서 셈한 예상 날짜를 갖는다', () => {
  assert.deepEqual(doorStatus(ssafy, '2026-12-25'), { s: 'c', next: '2027-04-27', official: false, text: '4월 말', lapsed: false });
  assert.deepEqual(reminderDay(doorStatus(ssafy, '2026-12-25')), { day: '2027-04-20', kind: 'guess' });
});

test('공식 발표된 다음 기수는 그날 열리고, 그날부터 열린 문이 된다', () => {
  assert.equal(doorStatus(jungle, '2026-12-27').next, '2026-12-28');
  assert.equal(doorStatus(jungle, '2026-12-27').official, true);
  const st = doorStatus(jungle, '2026-12-28');
  assert.equal(st.s, 'o'); assert.equal(st.deadline, '2027-01-17'); assert.equal(st.left, 20);
});

test('마감이 지난 열린 문은 다시 확인하기 전까지 저절로 닫힌다', () => {
  assert.equal(doorStatus(sprint, '2026-12-24').s, 'o');
  assert.equal(doorStatus(sprint, '2026-12-24').left, 0);
  const st = doorStatus(sprint, '2026-12-25');
  assert.equal(st.s, 'c'); assert.equal(st.lapsed, true); assert.equal(st.lastEnd, '2026-12-24');
});

test('원서 받은 날은 첫 칸 일요일부터 센다. 모집을 다 확인 못 했으면 세지 않는다', () => {
  assert.equal(daysOpen(ssafy, '2026-10-25', '2026-12-25'), 15);
  assert.equal(daysOpen(boost, '2026-10-25', '2026-12-25'), 0);
  assert.equal(daysOpen(jungle, '2026-10-25', '2026-12-25'), 0);
  assert.equal(daysOpen(sprint, '2026-10-25', '2026-12-25'), null);
});

test('두 줄 칸 아랫줄: 받음, 안 받음, 확인 못 함', () => {
  assert.equal(recRow(ssafy, weeks, '2026-12-25'), 'ooo......');
  assert.equal(recRow(sprint, weeks, '2026-12-25'), '????????o');
  assert.equal(recRow({ kind: 'door', state: 'unknown' }, weeks, '2026-12-25'), '?????????');
});

test('문 순서: 열린 문(마감 이른 순) → 닫힌 문(날짜 있음) → 날짜 모름 → 안 엶 → 확인 안 됨', () => {
  const o1 = { key: 'a', kind: 'door', state: 'open', checked: '2026-12-24', periods: [{ end: '2026-12-28' }] };
  const o2 = { key: 'b', kind: 'door', state: 'open', checked: '2026-12-24', periods: [{ end: '2026-12-26' }] };
  const u = { key: 'u', kind: 'door', state: 'unknown' };
  const c0 = { key: 'c0', kind: 'door', state: 'closed', periods: [] };
  const got = orderDoors([u, boost, c0, ssafy, jungle, o1, o2].map((p, i) => ({ key: p.key, n: i, p })), '2026-12-25').map(x => x.key);
  assert.deepEqual(got, ['b', 'a', 'jungle', 'ssafy', 'c0', 'boost', 'u']);
});

test('한 답에서 같은 과정의 다른 이름은 한 번만 센다, 빠진 두 AI는 세지 않는다', () => {
  const idx = nameIndex([{ key: 'k', kind: 'door', names: ['KT 에이블스쿨', 'KT AIVLE School'] }]);
  const r = (m, ...ns) => ({ model_id: m, status: 'ok', entities: ns.map(n => ({ name: n, slug: n })) });
  const w = [{ week: '1', responses: [r('a/x', 'KT 에이블스쿨', 'KT AIVLE School'), r('serpapi/bing-copilot', 'KT 에이블스쿨')] },
             { week: '2', responses: [r('a/x', 'KT AIVLE School'), r('a/y', '없는곳')] }];
  const c = recentCounts(w, idx);
  assert.equal(c.answers, 3); assert.equal(c.counts.get('k'), 2); assert.equal(c.counts.get('n:없는곳'), 1);
  assert.equal(aiRow(w, 'k', idx), '11');
  const s = sortDoorsOut(c);
  assert.deepEqual(s.doors.map(d => d.key), ['k']);
});

test('답 원문에서 이름이 든 한 문장을 꺼낸다', () => {
  const t = '무료 과정은 많습니다.\n- **SSAFY**: 삼성전자 주관으로 1년간 진행됩니다. 다른 문장.';
  assert.equal(quoteSentence(t, ['SSAFY']).text, 'SSAFY: 삼성전자 주관으로 1년간 진행됩니다.');
  assert.equal(quoteSentence('없음', ['SSAFY']), null);
});

test('글 제목의 지난 해', () => {
  assert.equal(oldYear('2025년 부트캠프 모음', '2026-12-25'), 2025);
  assert.equal(oldYear('2026 Best Bootcamps', '2026-12-25'), null);
  assert.equal(oldYear('spartacodingclub.kr', '2026-12-25', 'https://x.kr/blog/2025-%EB%B6%80'), 2025);
});
