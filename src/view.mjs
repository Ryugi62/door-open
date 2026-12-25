// 화면 글과 HTML. 만들기(정적 쪽)와 브라우저(누른 뒤)가 같은 함수를 쓴다. 모양은 정한모양.md를 따른다.
import { doorStatus, orderDoors, recRow, daysOpen, reminderDay, openCourses, checkedAgo, oldYear, d2n } from './domain.mjs';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => `${+s.slice(5, 7)}월 ${+s.slice(8, 10)}일`;
// 긴 이름은 컴퓨터 앞에서 줄을 바꿀 수 있게
const nm = s => esc(s).replace(/([가-힣]{4,})컴퓨터/, '$1<wbr>컴퓨터');
const slash = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
export const weekLabel = w => `${md(w)} 주`;
const GR = 'https://www.genrank.com/ko-kr';
export const grQ = slug => `${GR}/q/${slug}`;
export const grE = slug => `${GR}/e/${encodeURIComponent(slug)}`;
const gl = (t, h) => `<a href="${esc(h)}" target="_blank" rel="noopener">${t}</a>`;

// 상태마다 문패, 쪽지, 글(정한모양.md 상태마다 표)
export function texts(st, p, today) {
  const y = today.slice(0, 4);
  switch (st.s) {
    case 'o': return st.deadline == null
      ? { big: '늘', sm: '열림', st: '원서 받는 중, 마감 없음', r: '마감 없음' }
      : st.left === 0 ? { big: '오늘', sm: '까지', st: '원서 받는 중, 오늘 마감', r: '오늘까지' }
      : { big: slash(st.deadline), sm: '까지', st: `원서 받는 중, ${st.left}일 남음`, r: `${md(st.deadline)}까지` };
    case 'c': return st.next && st.official ? { big: slash(st.next), sm: '열림', st: `닫힘. ${md(st.next)}에 열려요`, r: `${md(st.next)} 열림` }
      : st.next ? { big: st.text, sm: '열릴 듯', st: `닫힘. ${st.text}쯤 열릴 듯해요`, r: `${st.text} 예상` }
      : { big: '날짜', sm: '모름', st: '닫힘. 다음 날짜는 아직 몰라요', r: '날짜 모름' };
    case 'x': return { big: `${st.year}년`, sm: '안 열었어요', st: `${st.year}년에는 문을 열지 않았어요`, r: `${st.year}년 안 엶` };
    case 'g': return { big: '끝난', sm: '과정', st: '더는 안 뽑아요', r: '끝난 과정' };
    default: return { big: '', sm: '', st: '지금 받는지 확인하지 못했어요', r: '확인 안 됨' };
  }
}

// 화면 하나에 쓸 문 묶음을 만든다
export function doorsFor(site, q, today) {
  const items = q.doors.map(d => ({ key: d.key, n: d.n, p: site.programs[d.key] }));
  return orderDoors(items, today).map(it => ({ ...it, t: texts(it.st, it.p, today), q }));
}

// 문 하나. 복도에 못 선 문(열다섯째 밖)도 그 질문에서 두 번 이상 나왔으면 같은 꼴로 만든다
export function doorFor(site, key, q, today) {
  const p = site.programs[key], st = doorStatus(p, today);
  return { key, n: q.counts[key] || 0, p, st, t: texts(st, p, today), q };
}

export const doorHref = (site, d, q) => `${site.base}door/${d.key}/${q && q.key !== site.programs[d.key].home ? `?q=${q.key}` : ''}`;
export const qHref = (site, q) => q.key === 'free' ? site.base : `${site.base}q/${q.key}/`;

const cls = { o: 'open', c: '', x: 'off', g: 'off', u: 'unk' };
export function door(d, extra = '') {
  const s = d.st.s, t = d.t, name = esc(d.p.name);
  const note = s === 'u' ? '<span class="note">확인<br>안 됨</span>' : `<span class="note"><b class="d">${esc(t.big)}</b>${esc(t.sm)}</span>`;
  return `<button type="button" class="door ${cls[s]} ${extra}" data-k="${esc(d.key)}" aria-label="${name}, ${esc(t.r)}"><span class="pl">${nm(d.p.name)}</span><span class="fr"></span>${s === 'o' ? `<span class="in"><b class="d">${esc(t.big)}</b>${esc(t.sm)}</span>` : ''}<span class="leaf">${note}</span>${s === 'x' || s === 'g' ? '<span class="bd"></span><span class="bd b"></span>' : ''}</button>`;
}

export function row(site, d, q, extraNote = '') {
  const grLink = d.p.entity ? grE(d.p.entity) : grQ(q.slug);
  return `<li class="r"><i class="k ${d.st.s === 'g' ? 'x' : d.st.s}"></i><a class="go" href="${esc(doorHref(site, d, q))}">${nm(d.p.name)}</a><span class="s">${esc(d.t.r)}</span><small>${extraNote || `최근 4주 답 ${q.answers}개 중 ${d.n}개.`} ${gl('GenRank.com에서 보기', grLink)}</small></li>`;
}

const head = (site, day) => `<header><a class="d" href="${site.base}">거기 문 열었어요?</a><button type="button" class="sw" role="switch" aria-label="복도 불" aria-checked="${day ? 'true' : 'false'}"><span>복도 불</span><i></i></button></header>`;

export function foot(site, today) {
  const last = site.weeks[site.weeks.length - 1];
  const stale = d2n(today) - d2n(last) > 13;
  return `<footer>출처: ${gl('GenRank.com', `${GR}/c/services-education-coding`)} ${weekLabel(last)} 측정${stale ? `이에요. 새 측정은 아직 못 받았어요` : ''}. 모집은 과정마다 공식 쪽에서 확인. <a href="${site.repo}" target="_blank" rel="noopener">코드</a></footer>`;
}

function why(d, today, all = false) {
  const p = d.p;
  if (d.st.s === 'u') return esc(p.why || '공식 모집 쪽을 아직 확인하지 않았어요.');
  const ago = checkedAgo(p, today);
  let s = `${p.url ? gl('공식 모집 쪽', p.url) : '공식 모집 쪽'}에서 ${md(p.checked)} 확인.`;
  if (ago > 7) s += ' 다시 확인할 때가 됐어요.';
  const now = d.st.s === 'o' ? openCourses(p, today) : [];
  if (now.length > 1) s += ` 받는 과정 ${now.length}개 중 가장 이른 마감이에요.`;
  if (d.st.lapsed && d.st.lastEnd) s += ` ${md(d.st.lastEnd)} 마감이 지났어요. 다음 모집은 다시 확인해야 해요.`;
  else if (p.why) s += ' ' + esc(p.why);
  else if (d.st.s === 'c' && d.st.next && !d.st.official) s += ' ' + esc(p.guess.why || '예상은 지난 모집에서 셈했어요.');
  if (all && now.length > 1) { // 문 쪽에는 받는 과정을 마감마다 모두 적는다
    const by = new Map();
    for (const x of now) by.set(x.end, [...(by.get(x.end) || []), x.src ? gl(esc(x.label), x.src) : esc(x.label)]);
    s += [...by].map(([end, names]) => `<br>${md(end)}까지 ${names.join(', ')}`).join('');
  }
  return s;
}

const said = (site, d, q, today) => {
  const days = d.st.s === 'g' ? null : daysOpen(d.p, site.weeks[0], today);
  return `최근 4주 AI 답 ${q.answers}개 중 ${d.n}개에 이 이름이 나왔어요.${days != null ? `<br>${weekLabel(site.weeks[0])}부터 원서 받은 날은 ${days}일.` : ''}`;
};

export function act(d) {
  const s = d.st.s, rem = reminderDay(d.st);
  if (s === 'o') return `${d.p.url ? `<a class="b1" href="${esc(d.p.url)}" target="_blank" rel="noopener">공식 원서 쓰러 가기</a>` : ''}${rem ? '<button type="button" class="b2" data-cal>마감 저장</button>' : ''}`;
  if (s === 'u') return d.p.url ? `<a class="b1" href="${esc(d.p.url)}" target="_blank" rel="noopener">공식 쪽 열어 보기</a>` : '<button type="button" class="b1" data-open>지금 열린 문 보기</button>';
  if (s === 'c' && rem) return '<button type="button" class="b1" data-cal>열릴 날 달력에 넣기</button>';
  return '<button type="button" class="b1" data-open>지금 열린 문 보기</button>';
}

export function card(site, d, q, today) {
  const grLink = d.p.entity ? grE(d.p.entity) : grQ(q.slug);
  return `<h3 class="nm d">${nm(d.p.name)}</h3><p class="st">${esc(d.t.st)}</p><p class="ck">${why(d, today)}</p><p class="said">${said(site, d, q, today)}</p><p class="ck"><a href="${esc(doorHref(site, d, q))}#said">AI가 한 말 보기</a>&ensp;${gl('GenRank.com', grLink)} ${weekLabel(site.weeks[site.weeks.length - 1])}</p><div class="act">${act(d)}</div>`;
}

// 첫 화면 위쪽 글
export function headline(site, q, L) {
  const n = L.filter(d => d.st.s === 'o').length, off = L.filter(d => d.st.s === 'x'), no = L.filter(d => d.st.s === 'u').length;
  const soon = L.find(d => d.st.s === 'c' && d.st.next);
  if (!L.length) return { h1: '이 질문에는 AI가 부른<br>이름이 없어요', src: '', n, off, no };
  const second = no ? (n ? `열린 걸 확인한 문 ${n}개` : (no === L.length ? '열렸는지 확인 중이에요' : '열린 걸 확인한 문은 없어요')) : n ? `지금 열린 문 ${n}개` : '지금은 다 닫혔어요';
  const joint = no === L.length ? ',' : (n || no ? ' 중' : ',');
  const src = (n || !soon || no ? `AI에게 ${esc(q.phrase)}를 물었을 때 나온 이름이에요.` : `가장 먼저 열릴 문은 ${esc(soon.p.name)}, ${soon.st.official ? md(soon.st.next) + '이에요.' : soon.st.text + '쯤이에요.'}`)
    + (no && no < L.length ? `<br>${no}개는 아직 공식 쪽에서 확인하지 못했어요.` : '')
    + (off.length ? `<br><button type="button" class="lk" id="off">${off.length}개는 ${off[0].st.year}년에 문을 안 열었어요</button>` : '');
  return { h1: `AI가 자주 권한 문 ${L.length}개${joint}<br>${second}`, src, n, off, no };
}

export function homeBody(site, qi, today, day = false) {
  const q = site.questions[qi], L = doorsFor(site, q, today), H = headline(site, q, L);
  const runPad = '';
  return `<div class="w">${head(site, day)}<nav class="q" aria-label="AI에게 물은 말">${site.questions.map((x, i) => `<a role="button" href="${esc(qHref(site, x))}" data-qi="${i}" aria-pressed="${i === qi}">${esc(x.chip)}</a>`).join('')}</nav><h1 class="d">${H.h1}</h1><p class="src">${H.src}</p></div>
<div class="hall"><div class="run"${runPad}>${L.map(d => door(d, d.st.s === 'o' ? 'shut' : '')).join('')}</div></div>
<div class="w two"><section class="card" id="card" aria-live="polite">${L[0] ? card(site, L[0], q, today) : ''}</section><div><h2 class="d">문 ${L.length}개 모두 보기</h2><ul>${L.map(d => row(site, d, q)).join('')}</ul>
<details ${H.n ? '' : 'open'} id="free"><summary>원서 없이 바로 듣는 곳 ${q.free.length}개</summary><p>${q.free.map(esc).join(', ') || '없어요'}</p><p class="ck">뽑지 않고 늘 들을 수 있어서 문으로 세지 않았어요.</p></details>
<details><summary>문으로 세지 않은 이름 ${q.not.length}개</summary><p>${q.not.map(esc).join(', ') || '없어요'}</p><p class="ck">제도나 신청 사이트, 회사와 기관 이름, 해외에 살아야 들을 수 있는 과정이에요. 최근 4주 답에 한 번만 나온 이름도 세지 않았어요.</p></details></div></div><div class="w">${foot(site, today)}</div>`;
}

// 문 쪽
export function doorBody(site, key, qi, today, day = false) {
  const q = site.questions[qi], p = site.programs[key];
  const d = doorFor(site, key, q, today);
  const o = d.st.s === 'o';
  const ai = (q.ai[key] || '').slice(-12), weeks = site.weeks.slice(-12);
  const rec = recRow(p, weeks, today);
  const measured = [...ai].filter(x => x !== '-').length, k = [...ai].filter(x => x === '1').length;
  const named = k === measured ? `재 본 ${measured}주 내내` : `재 본 ${measured}주 중 ${k}주`;
  const days = d.st.s === 'g' || rec.includes('?') ? null : daysOpen(p, weeks[0], today);
  const ttl = o ? `${named} 권했고,<br>지금 열려 있어요` : days != null ? `${named} 권했는데,<br>원서 받은 날은 ${days}일` : `${named} 권했어요`;
  const un = rec.includes('?'), miss = ai.includes('-');
  const bar = (cells, f) => `<div class="bar" style="--n:${cells.length}">${[...cells].map(f).join('')}</div>`;
  const wk = `<div class="wk" role="img" aria-label="AI가 권한 주 ${k}주, 원서를 받은 주 ${[...rec].filter(x => x === 'o').length}주${un ? `, 모집을 확인 못 한 주 ${[...rec].filter(x => x === '?').length}주` : ''}"><span>AI가 권함</span>${bar(ai, x => x === '-' ? '<i class="ms"></i>' : `<i class="${x === '1' ? 'a' : ''}"></i>`)}<span>원서 받음</span>${bar(rec, (x, i) => ai[i] === '-' ? '<i class="ms"></i>' : `<i class="${x === 'o' ? 'o' : x === '?' ? 'nq' : ''}"></i>`)}<div class="ax"><span>${weekLabel(weeks[0])}</span><span>${weekLabel(weeks[weeks.length - 1])}</span></div></div><p class="ck">한 칸이 한 주예요. GenRank.com 주별 기록은 ${weekLabel(site.weeks[0])}부터 있어요.${un ? ' 점선은 모집을 확인하지 못한 주예요.' : ''}${miss ? ' 못 잰 주가 하나 있어요.' : ''} ${gl('주별 기록 보기', grQ(q.slug))}</p>`;
  const qt = q.quotes[key];
  const told = p.told && p.told.week === site.weeks[site.weeks.length - 1] && p.told.q === q.key ? `<p class="told">${esc(p.told.text)}</p>` : '';
  const quote = qt ? `<blockquote id="said">“${esc(qt.text).replace(esc(qt.name), `<mark>${esc(qt.name)}</mark>`)}”</blockquote><p class="ck">${esc(qt.model)}, ${weekLabel(qt.week)}. ${gl('GenRank.com 답 원문', grQ(q.slug))}</p>${qt.cites.length ? `<p class="ck">이 답이 읽은 글: ${qt.cites.map(c => `${gl(esc(c.t || c.d), c.u)}${c.old ? ` (${c.old}년 글)` : ''}`).join(', ')}</p>` : ''}` : '';
  const past = (p.periods || []).filter(x => x.end < today);
  const opens = doorsFor(site, q, today).filter(x => x.st.s === 'o' && x.key !== key);
  let alt = opens.map(x => row(site, x, q)).join('');
  if (opens.length < 3) {
    const seen = new Set([key, ...opens.map(x => x.key)]);
    const more = [];
    for (const q2 of site.questions) for (const x of doorsFor(site, q2, today)) if (x.st.s === 'o' && !seen.has(x.key)) { seen.add(x.key); more.push(x); }
    alt += more.slice(0, 3 - opens.length).map(x => row(site, x, x.q, `이 질문에서는 AI가 안 불렀어요. ${esc(x.q.chip)} 질문에서 불렀어요.`)).join('');
  }
  const big = { ...d, st: d.st };
  return `<div class="w pad">${head(site, day)}<div class="two"><div><div class="big">${door(big, o ? 'shut' : '')}</div><section class="card" style="padding-bottom:0"><h1 class="d" style="margin:0;font-size:30px">${nm(p.name)}</h1><p class="st">${esc(d.t.st)}</p><p class="ck">${why(d, today, true)}</p><p class="ck">${esc(q.chip)} 질문 기준이에요.</p><p class="ck qs">${site.questions.filter(x => x.ai[key] && x !== q).map(x => `<a href="${esc(site.base)}door/${key}/?q=${x.key}" data-q="${x.key}">${esc(x.chip)}</a>`).join(' ')}</p></section><div class="fixed" id="bar"><div class="act">${act(d)}</div></div></div><div><section class="sec"><h2 class="d">${ttl}</h2>${wk}${told}${quote}</section>${past.length && d.st.s !== 'o' ? `<section class="sec"><h2 class="d">원서 받은 때</h2><ul>${past.map(x => `<li class="r p"><b>${esc(x.label)}</b><span class="s">${x.start ? `${md(x.start)} ~ ${md(x.end)}` : `${md(x.end)} 마감`}</span><small>${x.src ? gl('공식 쪽', x.src) : ''}</small></li>`).join('')}</ul></section>` : ''}<section class="sec" id="alt"><h2 class="d">${o ? '다른 열린 문' : '지금 열린 문'}</h2><ul>${alt || '<li class="r p"><b>지금 열린 걸 확인한 문이 없어요</b></li>'}</ul></section></div></div>${foot(site, today)}</div>`;
}

// 달력 파일. 화면은 그대로 두고 파일만 내려간다
export function icsText(d, today) {
  const rem = reminderDay(d.st, today);
  const day = rem.day.replace(/-/g, ''), next = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8) + 1)).toISOString().slice(0, 10).replace(/-/g, '');
  const title = d.st.s === 'o' ? `${d.p.name} 원서 마감 ${md(d.st.deadline)}` : `${d.p.name} 원서 열렸는지 보기`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//door-open//KO', 'BEGIN:VEVENT', `UID:${d.key}-${day}@door-open`, `DTSTAMP:${today.replace(/-/g, '')}T000000Z`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${title}`, d.p.url ? `URL:${d.p.url}` : null, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].filter(x => x !== null);
  const why = rem.soon ? (d.st.s === 'o' ? '마감 날이에요.' : '지난번 열린 때가 일주일 안쪽으로 다가왔어요.') : rem.kind === 'deadline' ? '마감 하루 전이에요.' : rem.kind === 'official' ? '공식 쪽에 나온 날짜예요.' : '지난번 열린 날보다 일주일 앞이에요.';
  return { text: lines.join('\r\n'), file: `${d.key}.ics`, told: `${md(rem.day)}에 알려 줘요. ${why}` };
}

// 공유 그림(1200×630): 위에 두 줄 66px, 아래 복도에 그 문이 맨 왼쪽
export function ogBody(site, qi, key, today) {
  const q = site.questions[qi], L = doorsFor(site, q, today);
  let lines, list = L;
  if (key) {
    const d = L.find(x => x.key === key);
    list = [d, ...L.filter(x => x !== d)];
    const s = d.st.s, n = esc(d.p.name);
    lines = s === 'x' ? `${n}는<br>${d.st.year}년에 문을 안 열었어요` : s === 'o' ? `${n}, 지금 열려 있어요<br>${esc(d.t.r)}` : s === 'c' ? `${n}, 지금은 닫혔어요<br>${esc(d.t.st.replace(/^닫힘\. /, ''))}` : s === 'g' ? `${n}는<br>더는 안 뽑아요` : `${n}, 열렸을까요?<br>아직 확인하지 못했어요`;
  } else lines = headline(site, q, L).h1;
  return `<div style="width:1200px;height:630px;overflow:hidden;background:var(--wall)"><h1 class="d" style="font-size:66px;line-height:1.2;margin:0;padding:40px 60px 0;white-space:nowrap">${lines}</h1><div class="hall" style="zoom:1.25;position:absolute;left:0;right:0;bottom:0"><div class="run" style="padding-left:48px">${list.slice(0, 9).map(d => door(d)).join('')}</div></div></div>`;
}
