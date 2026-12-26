// 5차(정한모양.md 5차): 복도 9주 돌림의 셈(SPEC A17~A20)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nameIndex, pointWeeks, sumWeeks, dateAnswers, saysDate, dateSentence, bestRun, fitDoors, answerDay } from '../src/domain.mjs';
import { feet, countText, hitsText, finding, doorsFor, homeBody } from '../src/view.mjs';

const ssafy = { key: 'ssafy', names: ['SSAFY'], kind: 'door', state: 'closed', complete: true, periods: [{ start: '2026-10-26', end: '2026-11-09' }] };
const likelion = { key: 'likelion', names: ['멋사'], kind: 'door', state: 'open', complete: false, checked: '2026-12-25', periods: [{ start: '2026-11-17', end: '2026-12-27' }] };
const idx = nameIndex([ssafy, likelion, { kind: 'free', names: ['CS50'] }]);
const r = (names, at, model = 'a/x', text = '') => ({ model_id: model, status: 'ok', measured_at: at, response_text: text, entities: names.map(n => ({ name: n, slug: n })) });

test('A17 답 날짜는 한국 날짜: UTC 10월 25일 15시 답은 10월 26일 답이라 SSAFY가 열린 날', () => {
  assert.equal(answerDay(r([], '2026-10-25T15:22:00Z'), '2026-10-25'), '2026-10-26');
  const [w] = pointWeeks([{ week: '2026-10-25', responses: [r(['SSAFY'], '2026-10-25T15:22:00Z'), r(['SSAFY'], '2026-10-25T14:59:00Z')] }], idx);
  assert.deepEqual([w.k, w.o, w.d.ssafy], [2, 1, [2, 1]]);
});
test('A17 가리킨 번수와 그날 열림은 모집 기간을 다 확인한 문만, 발자국은 모든 문, 빠진 AI 두 곳은 안 센다', () => {
  const [w] = pointWeeks([{ week: '2026-11-15', responses: [r(['SSAFY', '멋사', 'CS50'], '2026-11-20T01:00:00Z'), r(['SSAFY'], '2026-11-20T01:00:00Z', 'microsoft/bing-copilot')] }], idx);
  assert.deepEqual([w.k, w.o], [1, 0]);
  assert.deepEqual(w.d, { ssafy: [1, 0], likelion: [1, 0] });
  const [m] = pointWeeks([{ week: '2026-11-22', responses: [] }], idx);
  assert.equal(m.miss, true);
  assert.deepEqual(sumWeeks([w, m]), { k: 1, o: 0, n: 1 });
});
test('A18 복도 첫 자리: 한 화면에 드는 문 수와 닫힌 날 발자국이 가장 많은 묶음(같으면 왼쪽)', () => {
  assert.equal(fitDoors(390), 2); assert.equal(fitDoors(320), 2); assert.equal(fitDoors(1280), 9);
  assert.equal(bestRun([0, 0, 0, 14, 29, 0, 3], 2), 3);
  assert.equal(bestRun([5, 0, 5, 0], 2), 0);
  assert.equal(bestRun([1, 2], 9), 0);
});
test('A19 발자국: 확인한 문은 그날 열림이 노랑, 아니면 본문 색, 확인 못 한 문은 점선, 6개 넘으면 +n, 끝 그림 닫힌 날', () => {
  assert.equal(feet([3, 1], true), '<span class="fg"><i class="f o"></i><i class="f"></i><i class="f"></i></span>');
  assert.equal((feet([2, 0], false).match(/f fq/g) || []).length, 2);
  assert.match(feet([9, 0], true), /<small>\+3<\/small>/); assert.equal((feet([9, 0], true).match(/class="f"/g) || []).length, 6);
  assert.match(feet([1, 1], true, '12월 22일 닫힘'), /12월 22일 닫힘/);
  assert.equal(feet([1, 0], true, '12월 22일 닫힘').includes('닫힘'), false);
  assert.equal(feet([0, 0], true), '');
});
test('A20 숫자 두 줄: 다 돈 뒤, 고른 주, 못 잰 주, 확인한 문 0', () => {
  const P = { w: [['2026-11-08', 0, 12, 8], ['2026-11-15', 0, 13, 1], ['2026-11-22', 1, 0, 0], ['2026-11-29', 0, 0, 0]], s: 7, k8: 482, o8: 82 };
  assert.deepEqual(countText(P), { l1: '3주 동안 AI가 가리킨 문 25번', l2: '16번은 원서를 안 받는 날이었어요', sm: '원서 기간을 다 확인한 문 7곳만 셌어요. 여덟 질문을 다 합치면 482번 중 400번.', link: true });
  assert.equal(countText(P, 1).l1, '11월 15일 주, AI가 가리킨 문 13번'); assert.equal(countText(P, 1).l2, '12번은 닫힌 문이었어요');
  assert.equal(countText(P, 2).l2, '이 주는 GenRank.com이 재지 못했어요');
  assert.equal(countText(P, 3).l2, '이 주 AI가 가리킨 문 가운데 원서 기간을 확인한 문이 없어요');
  assert.equal(countText(P, null, 0).l1, '1주 동안 AI가 가리킨 문 12번');
});
test('날짜를 말한 답: 날짜, 달과 모집 낱말은 말함, 기수와 개월은 아님(README 20편)', () => {
  for (const t of ['17기 모집은 11월 9일까지입니다', '보통 4월 말 모집이 시작됩니다', '매년 1월 중순에 지원을 받습니다', '**3월 모집**']) assert.ok(saysDate(t), t);
  for (const t of ['6개월 과정입니다', '17기를 뽑습니다', '하루 8시간 수업', '12개월 동안 교육']) assert.ok(!saysDate(t), t);
  // 20편을 읽고 고친 것: 답을 쓴 날(현재, 기준)과 인용 링크 제목은 세지 않는다
  for (const t of ['2026년 10월 24일 현재 확인되는 정보예요.', '(2026년 11월 28일 기준)', '[[스킬업 무료패스] 11월 마감 국비 교육](http://a.kr/1)']) assert.ok(!saysDate(t), t);
  assert.ok(saysDate('2026년 10월 24일 현재 기준이에요. 17기 접수는 11월 9일까지예요.'));
  assert.equal(dateSentence('1. 2026년 11월 9일까지 접수해요.'), '2026년 11월 9일까지 접수해요.');
});

// 실제 받은 답으로: 시안(정한모양.md 5차 셈)과 같은 규칙인지, 화면 숫자가 셈과 같은지
const RAW = new URL('../data/raw/', import.meta.url), SITE = new URL('../site/data/site.json', import.meta.url);
const raw = fs.existsSync(new URL('2026-12-20', RAW));
const FREE = 'education-coding-transactional-government-funded';
test('시안 셈 재현: 빠진 AI도 세고 UTC 날짜로 세면 시안 값 무료 122/30, 여덟 질문 580/101', { skip: !raw }, () => {
  const P = JSON.parse(fs.readFileSync(new URL('../programs.yml', import.meta.url), 'utf8')).programs, ix = nameIndex(P);
  const slugs = [...fs.readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8').matchAll(/\['\w[\w-]*', '(education-[\w-]+)', '[^']+'/g)].map(m => m[1]);
  const weeks = fs.readdirSync(RAW).filter(d => /^\d{4}-/.test(d) && d <= '2026-12-20').sort();
  const wsOf = (slug, keep) => weeks.map(w => ({ week: w, responses: JSON.parse(fs.readFileSync(new URL(`${w}/${slug}.json`, RAW))).responses.filter(keep).map(x => ({ ...x, status: 'ok', model_id: 'x/y', measured_at: keep === all ? x.measured_at.slice(0, 10) + 'T12:00:00+09:00' : x.measured_at })) }));
  const all = () => true;
  const free = sumWeeks(pointWeeks(wsOf(FREE, all), ix));
  assert.deepEqual([free.k, free.o], [122, 30]);
  const t = slugs.map(s => sumWeeks(pointWeeks(wsOf(s, all), ix))).reduce((a, b) => ({ k: a.k + b.k, o: a.o + b.o }));
  assert.deepEqual(t, { k: 580, o: 101 });
});
test('화면 숫자는 만든 셈 그대로: 무료 첫 화면 숫자 두 줄, 찾은 것, 여덟 질문 합', { skip: !fs.existsSync(SITE) }, () => {
  const site = JSON.parse(fs.readFileSync(SITE, 'utf8'));
  const q = site.questions[0], L = doorsFor(site, q, site.built), s = sumWeeks(q.pw.slice(-12));
  const h = homeBody(site, 0, site.built);
  assert.ok(h.includes(`AI가 가리킨 문 ${s.k}번`)); assert.ok(h.includes(`${s.k - s.o}번은 원서를 안 받는 날이었어요`));
  assert.ok(h.includes(`여덟 질문을 다 합치면 ${site.all8.k}번 중 ${site.all8.k - site.all8.o}번`));
  assert.equal(site.all8.k, site.questions.reduce((a, x) => a + sumWeeks(x.pw.slice(-12)).k, 0));
  const f = finding(site, q, L, site.built);
  assert.ok(f.includes(`AI 답 ${q.da.ans}편 중 ${q.da.ans - q.da.said.length}편은`));
  assert.equal((f.match(/<li><q>/g) || []).length, q.da.said.length);
  assert.doesNotMatch(h, /최근 4주 AI 답/);
});
