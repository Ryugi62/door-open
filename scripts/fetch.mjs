// 젠랭크 API에서 코딩 부트캠프 질문의 주별 답을 받는다. 키는 환경변수 GENRANK_API_KEY에만 둔다.
// 이미 받은 주는 건너뛰고, 아직 안 잰 주(404)는 저장하지 않는다. 쓰는 법: node scripts/fetch.mjs data/raw
import fs from 'node:fs';
import path from 'node:path';
import { addDays, todayKST } from '../src/domain.mjs';

const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY가 없어요'); process.exit(2); }
const out = path.resolve(process.argv[2] || 'data/raw');
const BASE = 'https://www.genrank.com/api/v2';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(p, q = {}) {
  const u = `${BASE}${p}?${new URLSearchParams({ ...q, language: 'ko' })}`;
  for (let t = 0; t < 3; t++) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 30000);
    try {
      const r = await fetch(u, { headers: { Authorization: `Bearer ${key}` }, signal: ctl.signal });
      if (r.status === 429) { await sleep(10000); continue; }
      const body = await r.json().catch(() => ({}));
      return r.ok ? body : { _error: r.status, _body: body };
    } catch (e) { await sleep(3000); } finally { clearTimeout(timer); }
  }
  return { _error: 'retry' };
}
fs.mkdirSync(out, { recursive: true });
const qs = await get('/categories/services-education-coding/questions');
if (qs._error) { console.error('질문 목록을 못 받았어요', qs._error); process.exit(1); }
fs.writeFileSync(path.join(out, 'questions.json'), JSON.stringify(qs, null, 1));
const active = qs.questions.filter(q => q.status === 'active');
const first = active.map(q => q.first_measured_week).sort()[0] < '2026-10-25' ? '2026-10-25' : active.map(q => q.first_measured_week).sort()[0];
const weeks = [];
for (let w = first; w <= addDays(todayKST(), 7); w = addDays(w, 7)) weeks.push(w);
let got = 0, missing = 0, bad = 0;
for (const w of weeks) for (const q of active) {
  const f = path.join(out, w, `${q.slug}.json`);
  if (fs.existsSync(f)) continue;
  const d = await get(`/questions/${q.slug}/results`, { week: w });
  await sleep(2100); // 분당 30 한도 아래
  if (d._error === 404) { missing++; continue; }
  if (d._error || d.week_start !== w) { bad++; console.log('확인', w, q.slug, d._error, d.week_start); continue; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(d));
  got++;
}
console.log(`받음 ${got}, 아직 안 잰 주 ${missing}, 문제 ${bad}, 주 ${weeks[0]}~${weeks[weeks.length - 1]}`);
if (bad) process.exit(1);
