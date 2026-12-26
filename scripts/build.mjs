// 받은 젠랭크 답(RAW)과 과정 표로 정적 사이트를 만든다. 키를 쓰지 않는다.
// 쓰는 법: RAW=data/raw node scripts/build.mjs  (TODAY=2026-12-25 로 날짜를 고정할 수 있다)
import fs from 'node:fs';
import path from 'node:path';
import { nameIndex, recentCounts, sortDoorsOut, aiRow, programsIn, counted, quoteSentence, oldYear, todayKST, labelOf, pointWeeks, sumWeeks, dateAnswers, sure } from '../src/domain.mjs';
import { homeBody, doorBody, doorsFor, headline, esc, ogBody, notFoundBody, KICK, hitsText, countText, railData, hallWeek } from '../src/view.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.resolve(process.env.RAW || path.join(ROOT, 'data/raw'));
const OUT = path.resolve(process.env.OUT || path.join(ROOT, 'site'));
const BASE = process.env.BASE || '/door-open/';
const ORIGIN = process.env.ORIGIN || 'https://ryugi62.github.io';
const REPO = 'https://github.com/Ryugi62/door-open';
const today = process.env.TODAY || todayKST();

const CHIPS = [
  ['free', 'education-coding-transactional-government-funded', '무료', '무료 코딩 부트캠프'],
  ['gov', 'education-coding-best-government-funded', '국비지원', '국비지원 코딩 부트캠프'],
  ['backend', 'education-coding-best-backend', '백엔드', '백엔드 부트캠프'],
  ['frontend', 'education-coding-best-frontend', '프론트엔드', '프론트엔드 부트캠프'],
  ['data-ai', 'education-coding-best-data-ai', '데이터·AI', '데이터와 AI 부트캠프'],
  ['jobs', 'education-coding-best-employment-support', '취업 연계', '취업 연계 부트캠프'],
  ['online', 'education-coding-best-online-bootcamp', '온라인', '온라인 부트캠프'],
  ['rank', 'education-coding-best-general', '순위', '코딩 부트캠프 순위'],
];

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const table = readJSON(path.join(ROOT, 'programs.yml'));
const programs = table.programs;
const idx = nameIndex(programs);
const weeks = fs.readdirSync(RAW).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort();
const qmeta = readJSON(path.join(RAW, 'questions.json')).questions;
if (!weeks.length) throw new Error('받은 주가 없어요: ' + RAW);

const MODEL_KO = { 'Naver AI Tab': '네이버 AI탭', 'Naver AI Briefing': '네이버 AI 브리핑', 'Google AI Overviews': '구글 AI 개요' };
const site = { base: BASE, repo: REPO, weeks, built: today, questions: [], programs: {}, sure: programs.filter(sure).length, all8: { k: 0, o: 0 } };
const unclassified = new Map(), later = [];

for (const [key, slug, chip, phrase] of CHIPS) {
  const meta = qmeta.find(q => q.slug === slug);
  if (!meta || meta.status !== 'active') throw new Error('재는 질문이 아니에요: ' + slug);
  const ws = weeks.map(w => {
    const f = path.join(RAW, w, slug + '.json');
    const d = fs.existsSync(f) ? readJSON(f) : { responses: [] };
    if (d._error || (d.week_start && d.week_start !== w)) return { week: w, responses: [], models: [] };
    return { week: w, responses: d.responses || [], models: d.models || [] };
  });
  const c = recentCounts(ws, idx);
  const out = sortDoorsOut(c);
  const q = { key, slug, chip, phrase, text: meta.text, answers: c.answers, counts: {}, ai: {}, quotes: {}, doors: [], free: out.free.map(x => labelOf(x.p)), not: out.not.map(x => labelOf(x.p)) };
  for (const [k, n] of c.counts) q.counts[k] = n;
  // 5차: 주마다 AI가 가리킨 문과 그날 열림(정한모양.md 5차 셈), 원서 날짜를 말한 답. 최근 12주
  const ws12 = ws.slice(-12);
  q.pw = pointWeeks(ws12, idx);
  const s9 = sumWeeks(q.pw); site.all8.k += s9.k; site.all8.o += s9.o;
  const da = dateAnswers(ws12, idx);
  q.da = { ans: da.ans, said: da.said.map(x => { const m = ws12.find(w => w.week === x.week).models.find(m => m.model_id === x.model); return { ...x, model: MODEL_KO[m?.name] || m?.name || x.model }; }) };
  const fill = (k, it, p) => { // 주마다 권했나와 답 한 문장
    q.counts[k] = it.n;
    q.ai[k] = aiRow(ws, it.key, idx);
    // 가장 최근에 이 이름을 댄 주에서, 내용이 가장 많은 한 문장
    for (const w of [...ws].reverse()) {
      const cands = w.responses.filter(counted).filter(r => programsIn(r, idx).has(it.key)).map(r => {
        const hit = quoteSentence(r.response_text, [programsIn(r, idx).get(it.key).name, ...p.names]);
        return hit && { r, hit };
      }).filter(Boolean).sort((a, b) => b.hit.text.length - a.hit.text.length);
      if (!cands.length) continue;
      const { r, hit } = cands[0], m = w.models.find(m => m.model_id === r.model_id);
      q.quotes[k] = { ...hit, week: w.week, model: MODEL_KO[m?.name] || m?.name || r.model_id,
        cites: (r.citations || []).slice(0, 3).map(x => ({ t: x.title, u: x.url, d: x.domain, old: oldYear(x.title, today, x.url) })) };
      break;
    }
  };
  for (const it of out.doors) {
    let k = it.key, p = it.p;
    if (p.kind === 'new') { // 표에 없는 이름: 정할 때까지 확인 안 된 문
      k = 'n-' + (c.seen.get(it.key).entity || p.names[0]).replace(/[^\p{L}\p{N}-]+/gu, '-');
      p = { key: k, name: p.names[0], names: p.names, kind: 'door', state: 'unknown', url: null, why: '새로 나온 이름이라 아직 공식 쪽을 확인하지 못했어요.' };
      unclassified.set(p.name, it.n);
    }
    const sp = site.programs[k] || (site.programs[k] = { ...p, key: k, entity: c.seen.get(it.key).entity, home: key, homeN: it.n });
    if (sp.home !== 'free' && it.n > sp.homeN) { sp.home = key; sp.homeN = it.n; } // 무료 질문에 선 문은 무료 질문이 기본
    q.doors.push({ key: k, n: it.n });
    fill(k, it, p);
  }
  later.push(() => { for (const it of out.rest) if (site.programs[it.key]) fill(it.key, it, it.p); }); // 복도에는 못 섰지만 다른 질문에서 문 쪽이 있는 과정
  site.questions.push(q);
}
for (const f of later) f();
for (const k in site.programs) { delete site.programs[k].homeN; site.programs[k].checked ||= table.checked_default; }

// ---- 쓰기 ----
fs.rmSync(OUT, { recursive: true, force: true });
const w = (rel, s) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const copyDir = (a, b) => fs.cpSync(a, path.join(OUT, b), { recursive: true });
copyDir(path.join(ROOT, 'public'), '.');
copyDir(path.join(ROOT, 'src'), 'app');
w('data/site.json', JSON.stringify(site));

const page = ({ rel, title, desc, og, body, view }) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${ORIGIN}${BASE}${rel}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${ORIGIN}${BASE}${rel}"><meta property="og:image" content="${ORIGIN}${BASE}og/${og}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0b0a"><link rel="icon" href="${BASE}favicon.svg"><link rel="preload" href="${BASE}data/site.json" as="fetch" crossorigin fetchpriority="high">${['app', 'view', 'domain', 'knock'].map(m => `<link rel="modulepreload" href="${BASE}app/${m}.mjs" fetchpriority="high">`).join('')}<link rel="stylesheet" href="${BASE}fonts/fonts.css"><link rel="stylesheet" href="${BASE}style.css">
<script>try{if(localStorage.getItem('light')==='day')document.documentElement.dataset.t='day'}catch(e){}try{if(localStorage.getItem('seenWeek')!=='"${weeks[weeks.length - 1]}"'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!/[?&]state=/.test(location.search)){document.documentElement.dataset.run=1;setTimeout(function(){delete document.documentElement.dataset.run},2500)}}catch(e){}</script>
</head><body data-view="${esc(view)}" data-week="${weeks[weeks.length - 1]}">${body}<script type="module" src="${BASE}app/app.mjs"></script></body></html>`;

const plain = s => s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
const pages = [];
site.questions.forEach((q, qi) => {
  const L = doorsFor(site, q, today), H = headline(site, q, L);
  const rel = q.key === 'free' ? '' : `q/${q.key}/`;
  const title = q.key === 'free' ? `거기 문 열었어요? AI가 권한 부트캠프, 지금 열린 문` : `${q.chip} 부트캠프, AI가 권한 문 중 지금 열린 문 | 거기 문 열었어요?`;
  const HW = L.length && hallWeek(site, q, L, today), ct = HW && countText(railData(site, HW));
  const desc = `${ct ? `${ct.l1.replace(/^(\d+주 동안) /, '$1 ')} 중 ${ct.l2.replace(/^(\d+)번은 /, '$1번은 ')}. ` : ''}${q.key === 'free' ? KICK + ' ' : ''}${plain(H.h1)}. AI에게 ${q.text} 하고 물었을 때 나온 과정마다 지금 원서를 받는지 공식 쪽에서 확인했어요. 출처: GenRank.com`;
  w(rel + 'index.html', page({ rel, title, desc, og: 'q-' + q.key, body: homeBody(site, qi, today), view: `home:${qi}` }));
  pages.push({ rel, og: 'q-' + q.key, kind: 'q', qi });
});
for (const k in site.programs) {
  const p = site.programs[k], qi = site.questions.findIndex(q => q.key === p.home);
  const q = site.questions[qi], d = doorsFor(site, q, today).find(x => x.key === k);
  const rel = `door/${k}/`;
  const title = `${p.name}, 지금 원서 받나요? ${d.t.st} | 거기 문 열었어요?`;
  const desc = `${p.name}: ${d.t.st}. ${hitsText(q, d).replace(/\.$/, '')}(${q.chip} 질문). 출처: GenRank.com`;
  w(rel + 'index.html', page({ rel, title, desc, og: 'door-' + k, body: doorBody(site, k, qi, today), view: `door:${k}:${qi}` }));
  pages.push({ rel, og: 'door-' + k, kind: 'door', key: k, qi });
}
w('404.html', page({ rel: '404.html', title: '여기에는 문이 없어요 | 거기 문 열었어요?', desc: '주소가 틀렸거나 없어진 과정이에요.', og: 'q-free', body: notFoundBody(site, today), view: '404' }));
w('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${BASE}sitemap.xml\n`);
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `<url><loc>${ORIGIN}${BASE}${p.rel}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
// 공유 그림 원본. scripts/og.py가 찍어 og/<이름>.png로 바꾸고 원본은 치운다
for (const pg of pages) w(`og/src/${pg.og}.html`, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="../../fonts/fonts.css"><link rel="stylesheet" href="../../style.css"></head><body style="margin:0">${ogBody(site, pg.qi, pg.kind === 'door' ? pg.key : null, today)}</body></html>`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

console.log(`만듦 ${today}: 질문 ${site.questions.length}, 문 쪽 ${Object.keys(site.programs).length}, 주 ${weeks[0]}~${weeks[weeks.length - 1]}`);
console.log(`5차 셈: 여덟 질문 합 가리킴 ${site.all8.k}, 그날 열림 ${site.all8.o}, 닫힌 날 ${site.all8.k - site.all8.o}, 모집 기간을 다 확인한 문 ${site.sure}곳`);
for (const q of site.questions) console.log(` ${q.chip}: 최근 주 가리킴 ${sumWeeks(q.pw).k}/열림 ${sumWeeks(q.pw).o}, 문 이름 나온 답 ${q.da.ans}, 날짜 말한 답 ${q.da.said.length}`);
for (const q of site.questions) console.log(` ${q.chip}: 답 ${q.answers}, 문 ${q.doors.length}, 바로 듣는 곳 ${q.free.length}, 안 센 이름 ${q.not.length}, 열린 문 ${doorsFor(site, q, today).filter(d => d.st.s === 'o').length}`);
if (unclassified.size) console.log('표에 없는 이름(확인 안 된 문으로 셈):', [...unclassified].map(([n, k]) => `${n}(${k})`).join(', '));
