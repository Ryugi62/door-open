import test from 'node:test';
import assert from 'node:assert/strict';
import { doorStatus, recRow, daysOpen, orderDoors, quoteSentence, oldYear, reminderDay, openCourses, aiRow, recentCounts, sortDoorsOut, nameIndex } from '../src/domain.mjs';
import fs from 'node:fs';
import { icsText, doorFor, doorBody } from '../src/view.mjs';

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
  // 이름 뒤 출처 표시를 지울 때 조사 앞 빈칸이 남지 않는다(12/20 SW마에스트로 쪽지)
  const u = '과기정통부 주관의 SW마에스트로 _WKEma5fUOM2GptQP9vOIyAk_38 는 팀 프로젝트를 합니다. 현대 소프티어 부트캠프 _WKEma5fUOM2GptQP9vOIyAk_37 는 짧아요.';
  assert.equal(quoteSentence(u, ['SW마에스트로']).text, '과기정통부 주관의 SW마에스트로는 팀 프로젝트를 합니다.');
  assert.equal(quoteSentence(u, ['소프티어']).text, '현대 소프티어 부트캠프는 짧아요.');
});

test('글 제목의 지난 해', () => {
  assert.equal(oldYear('2025년 부트캠프 모음', '2026-12-25'), 2025);
  assert.equal(oldYear('2026 Best Bootcamps', '2026-12-25'), null);
  assert.equal(oldYear('spartacodingclub.kr', '2026-12-25', 'https://x.kr/blog/2025-%EB%B6%80'), 2025);
});

const real = JSON.parse(fs.readFileSync(new URL('../programs.yml', import.meta.url), 'utf8')).programs;
const P = k => real.find(p => p.key === k);
test('과정이 여럿인 문은 하나라도 받으면 열려 있고, 남은 마감 중 가장 이른 날을 보인다', () => {
  const at = (k, d) => { const s = doorStatus(P(k), d); return [s.s, s.deadline]; };
  assert.deepEqual(at('sprint', '2026-12-25'), ['o', '2027-01-03']);
  assert.deepEqual(at('sprint', '2027-01-04'), ['o', '2027-01-20']);
  assert.deepEqual(at('sprint', '2027-02-05'), ['c', undefined]);
  assert.deepEqual(at('nbcamp', '2026-12-29'), ['o', '2026-12-30']);
  assert.deepEqual(at('nbcamp', '2027-01-08'), ['o', '2027-01-08']);
  assert.equal(openCourses(P('sprint'), '2026-12-25').length, 8);
});

test('과정끼리 기간이 겹쳐도 받은 날은 하루 한 번만 센다', () => {
  assert.equal(daysOpen(P('sesac'), '2026-10-25', '2026-12-25'), 59);
  assert.equal(daysOpen(P('kakao'), '2026-10-25', '2026-12-25'), 22);
  assert.equal(daysOpen(P('swm'), '2026-10-25', '2026-12-25'), 0);
});

test('알릴 날이 이미 왔으면 내일로 잡는다', () => {
  const day = (p, t) => reminderDay(doorStatus(p, t), t).day;
  assert.equal(day(ssafy, '2026-12-25'), '2027-04-20');
  for (const [t, want] of [['2027-04-20', '2027-04-21'], ['2027-04-22', '2027-04-23'], ['2027-04-26', '2027-04-27']]) assert.equal(day(ssafy, t), want);
  assert.equal(day({ ...sprint, periods: [{ end: '2026-12-26' }] }, '2026-12-25'), '2026-12-26');
  const st = doorStatus(ssafy, '2027-04-22');
  assert.match(icsText({ key: 'ssafy', p: ssafy, st }, '2027-04-22').text, /DTSTART;VALUE=DATE:20270423/);
});

test('찾아보지 않은 곳은 못 찾았다고 하지 않는다', () => {
  const q = { key: 'free', slug: 's', chip: '무료', answers: 24, counts: { hanghae: 2 }, ai: { hanghae: '010' }, quotes: {}, doors: [{ key: 'hanghae', n: 2 }] };
  const site = { base: '/', repo: '', weeks: ['2026-12-06', '2026-12-13', '2026-12-20'], questions: [q], programs: { hanghae: { ...P('hanghae'), home: 'free' } } };
  const h = doorBody(site, 'hanghae', 0, '2026-12-25');
  assert.match(h, /아직 확인하지 않았어요/); assert.doesNotMatch(h, /못 찾았어요/); assert.match(h, /재 본 3주 중 1주/);
  assert.equal(doorFor(site, 'hanghae', q, '2026-12-25').n, 2);
});

// 2차: 첫 화면에서 찾은 것
import { pickFinding, mentionSums } from '../src/domain.mjs';
const L2 = [
  { key: 'sprint', n: 2, p: { ...sprint, state: 'open', periods: [{ start: '2026-12-01', end: '2027-01-03' }] } },
  { key: 'ssafy', n: 13, p: ssafy },
  { key: 'boost', n: 13, p: boost },
  { key: 'jungle', n: 2, p: jungle },
].map(d => ({ ...d, st: doorStatus(d.p, '2026-12-25') }));
const ai2 = { sprint: '000110101', ssafy: '111111111', boost: '111111111', jungle: '000000001' };

test('찾은 것 ①: 잰 주 내내 권했고 받은 날 0인 문 중 많이 권한 것', () => {
  const f = pickFinding(L2, ai2, weeks, '2026-12-25');
  assert.equal(f.d.key, 'boost'); assert.equal(f.rule, 1); assert.equal(f.days, 0); assert.equal(f.k, 9); assert.equal(f.measured, 9);
});
test('찾은 것 ②: 없으면 받은 날이 확인된 닫힌 문 중 많이 권한 것', () => {
  const f = pickFinding(L2.filter(d => d.key !== 'boost'), ai2, weeks, '2026-12-25');
  assert.equal(f.d.key, 'ssafy'); assert.equal(f.rule, 2); assert.ok(f.days > 0);
});
test('찾은 것 ③: 둘 다 없으면 문 없이 숫자만', () => {
  assert.equal(pickFinding(L2.filter(d => d.key === 'sprint'), ai2, weeks, '2026-12-25'), null);
});
test('숫자 한 줄: 문 이름이 나온 수와 지금 원서 받는 문의 수. 확인 안 됨은 열린 쪽에 안 넣는다', () => {
  const u = { key: 'u', n: 6, p: { kind: 'door', state: 'unknown' }, st: { s: 'u' } };
  assert.deepEqual(mentionSums([...L2, u]), { all: 36, open: 2 });
});

// 폰 첫 화면 두 줄 칸 자리(12/26 정한자리.md): 회색 줄은 첫 문장만, told는 두 줄 칸 바로 아래 새 줄
import { finding, doorsFor } from '../src/view.mjs';
test('찾은 것: told 문장은 두 줄 칸 아래 ck2로', { skip: !fs.existsSync(new URL('../site/data/site.json', import.meta.url)) }, () => {
  const site = JSON.parse(fs.readFileSync(new URL('../site/data/site.json', import.meta.url), 'utf8'));
  let withTold = 0;
  for (const q of site.questions) {
    const h = finding(site, q, doorsFor(site, q, site.built), site.built);
    if (!h.includes('class="wk"')) continue;
    assert.match(h, /<p class="ck">최근 4주 답 \d+개 중 \d+개에 나왔어요\.(<span class="tl"> [^<]+<\/span>)?<\/p>/);
    const i = h.indexOf('ck2');
    if (i < 0) continue;
    withTold++;
    assert.equal(h.match(/class="tl"> ([^<]+)</)[1], h.match(/class="ck ck2">([^<]+)</)[1], 'PC 줄과 폰 줄은 같은 문장');
    assert.ok(h.indexOf('class="wk"') < i && i < h.indexOf('class="sum"'), '두 줄 칸과 합계 줄 사이');
    assert.doesNotMatch(h, /<p class="ck ck2">\s*<\/p>/);
  }
  assert.ok(withTold >= 1, 'told 있는 질문이 하나는 있어야 시험이 의미 있음');
});

// 질문 여덟 개 폰 제목(12/26 질문8개-0130/정한자리.md): 첫 줄이 350px 넘는 문만 폰 긴 꼴을 같이 만든다
test('찾은 것: 긴 이름 문은 폰 긴 꼴(tph)과 PC 꼴(tpc)을 같이, 짧은 문은 지금 꼴 하나', { skip: !fs.existsSync(new URL('../site/data/site.json', import.meta.url)) }, () => {
  const site = JSON.parse(fs.readFileSync(new URL('../site/data/site.json', import.meta.url), 'utf8'));
  let long = 0;
  for (const q of site.questions) {
    const h = finding(site, q, doorsFor(site, q, site.built), site.built);
    const t = h.match(/<h2 class="d">(.*?)<\/h2>/);
    if (!t) continue;
    if (!t[1].includes('tph')) { assert.doesNotMatch(t[1], /tpc/); continue; }
    long++;
    const pc = t[1].match(/<span class="tpc">(.*?)<\/span>/)[1], ph = t[1].match(/<span class="tph">(.*?)<\/span>/)[1];
    assert.match(pc, /^.+, (\d+주 내내|재 본 \d+주 중 \d+주) 권했는데<br>원서 받은 날은 \d+일$/);
    assert.match(ph, /^.+,<br>(매주|\d+주) 권했는데 원서 받은 날은 \d+일$/);
    assert.equal(pc.split(',')[0], ph.split(',')[0], '이름은 같다');
  }
  assert.ok(long >= 1, '긴 꼴 질문이 하나는 있어야 시험이 의미 있음');
});

// 4차: 문 앞 9주(SPEC A13, A14)
import { porchSteps, porchTitle } from '../src/domain.mjs';
test('A13 발자국은 두 줄 칸과 같은 값이고 못 잰 주는 가로줄', () => {
  const s = porchSteps('11-1', 'o?.o');
  assert.deepEqual(s.map(x => [x.a, x.o, x.nq, x.miss]), [[true, true, false, false], [true, false, true, false], [false, false, false, true], [true, true, false, false]]);
});
test('A14 권한 주 모두, 받은 주 0이면 9주 내내 보냈는데 한 번도 안 열렸다', () => {
  assert.deepEqual(porchTitle(porchSteps('111111111', '.........'), 'x'), { l1: 'AI는 9주 내내 이\u00a0문으로 보냈는데', l2: '문은 한 번도 안 열렸어요', open: 0, m: 9, nq: false });
  assert.equal(porchTitle(porchSteps('111111011', '.........'), 'c').l1, 'AI가 9주 중 8주 이\u00a0문으로 보냈는데');
});
test('A14 받은 주가 있으면 모집을 확인한 주만 센다', () => {
  const t = porchTitle(porchSteps('111111101', '???oooooo'), 'o'); // 멋쟁이사자처럼 실제 값
  assert.equal(t.l1, 'AI가 보낸 5주는 모두'); assert.equal(t.l2, '문이 열려 있었어요'); assert.equal(t.nq, true);
  assert.equal(porchTitle(porchSteps('1111', '.oo.'), 'c').l1, 'AI가 보낸 4주 중 2주는');
  assert.deepEqual([porchTitle(porchSteps('0000', '.oo.'), 'c').l1, porchTitle(porchSteps('0000', '.oo.'), 'c').l2], ['AI가 이\u00a0문으로 보낸 주는 없었는데', '문은 2주 열려 있었어요']);
});
test('A14 확인 안 된 문은 열렸는지 모른다', () => {
  const t = porchTitle(porchSteps('1101', '????'), 'u');
  assert.deepEqual([t.l1, t.l2], ['AI는 4주 중 3주 이\u00a0문으로 보냈는데', '열렸는지는 확인하지 못했어요']);
});
test('A14 닫힌 문도 모집을 확인한 주가 0이면 열렸는지 모른다', () => {
  for (const st of ['c', 'x', 'o', 'g']) {
    const t = porchTitle(porchSteps('111111111', '?????????'), st); // 우아한테크코스 실제 값은 c
    assert.deepEqual(t, { l1: 'AI는 9주 내내 이\u00a0문으로 보냈는데', l2: '열렸는지는 확인하지 못했어요', open: 0, m: 9, nq: true });
  }
  assert.equal(porchTitle(porchSteps('11-1', '??.?'), 'c').l1, 'AI는 3주 내내 이\u00a0문으로 보냈는데'); // 확인한 한 주를 젠랭크가 못 잼
  assert.equal(porchTitle(porchSteps('1111', '???.'), 'c').l2, '문은 한 번도 안 열렸어요'); // 한 주라도 확인했으면 그대로
});
