// 화면 글과 HTML. 만들기(정적 쪽)와 브라우저(누른 뒤)가 같은 함수를 쓴다. 모양은 정한모양.md를 따른다.
import { doorStatus, orderDoors, recRow, daysOpen, reminderDay, openCourses, checkedAgo, oldYear, d2n, addDays, pickFinding, mentionSums } from './domain.mjs';

// 여는 순간(정한모양.md 2차 1번). 첫 화면, README 첫 문단, 첫 화면 설명 첫 문장이 같은 글을 쓴다
export const KICK = '퇴사하고 부트캠프를 찾다 AI 답을 받은 밤, 원서 쓰기 전에 열어 보는 곳이에요.';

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
export function door(d, extra = '', no = '') {
  const s = d.st.s, t = d.t, name = esc(d.p.name);
  const note = s === 'u' ? '<span class="note">확인<br>안 됨</span>' : `<span class="note"><b class="d">${esc(t.big)}</b>${esc(t.sm)}</span>`;
  return `<button type="button" class="door ${cls[s]} ${extra}" data-k="${esc(d.key)}" aria-label="${no ? `${no}호 ` : ''}${name}, ${esc(t.r)}"><span class="pl">${nm(d.p.name)}</span>${no ? `<span class="no" aria-hidden="true">${no}</span>` : ''}<span class="fr"></span>${s === 'o' ? `<span class="in"><b class="d">${esc(t.big)}</b>${esc(t.sm)}</span>` : ''}<span class="leaf">${note}</span>${s === 'x' || s === 'g' ? '<span class="bd"></span><span class="bd b"></span>' : ''}</button>`;
}

export function row(site, d, q, extraNote = '') {
  const grLink = d.p.entity ? grE(d.p.entity) : grQ(q.slug);
  return `<li class="r"><i class="k ${d.st.s === 'g' ? 'x' : d.st.s}"></i><a class="go" href="${esc(doorHref(site, d, q))}">${nm(d.p.name)}</a><span class="s">${esc(d.t.r)}</span><small>${extraNote || `최근 4주 답 ${q.answers}개 중 ${d.n}개.`} ${gl('GenRank.com에서 보기', grLink)}</small></li>`;
}

const head = (site, day) => `<header><a class="d" href="${site.base}">거기 문 열었어요?</a><button type="button" class="sw" role="switch" aria-label="복도 불" aria-checked="${day ? 'true' : 'false'}"><span>복도 불</span><i></i></button></header>`;

// 새 측정을 못 받았나: 마지막 주 시작에서 13일이 넘게 지남
export const isStale = (site, today) => d2n(today) - d2n(site.weeks[site.weeks.length - 1]) > 13;

// 알림 띠(정한모양.md 2차 4번): 복도 바로 아래, 점선 문 아이콘, 글, 오른쪽 다시 받기
export const alertBand = (text, { role = 'status', retry = false, id = 'note' } = {}) => `<div class="alert" id="${id}" role="${role}"><i class="k u"></i><p>${text}</p>${retry ? '<button type="button" class="lk" data-retry>다시 받기</button>' : ''}</div>`;
export const staleBand = (site, today) => { const last = site.weeks[site.weeks.length - 1]; return isStale(site, today) ? alertBand(`젠랭크 새 측정(${weekLabel(addDays(last, 7))})을 아직 못 받았어요. ${weekLabel(last)} 기록으로 보여요.`, { id: 'stale' }) : ''; };

export function foot(site, today) {
  const last = site.weeks[site.weeks.length - 1];
  const stale = isStale(site, today);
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
  const wt = s === 'g' ? '' : `<button type="button" class="b2 wt" data-w="${esc(d.key)}" aria-pressed="false">기다리기</button>`; // 닫힌 문, 안 연 문, 확인 안 된 문만. 누른 것은 기기에 둔다
  if (s === 'u') return (d.p.url ? `<a class="b1" href="${esc(d.p.url)}" target="_blank" rel="noopener">공식 쪽 열어 보기</a>` : '<button type="button" class="b1" data-open>지금 열린 문 보기</button>') + wt;
  if (s === 'c' && rem) return '<button type="button" class="b1" data-cal>열릴 날 달력에 넣기</button>' + wt;
  return '<button type="button" class="b1" data-open>지금 열린 문 보기</button>' + wt;
}

export function card(site, d, q, today) {
  const grLink = d.p.entity ? grE(d.p.entity) : grQ(q.slug);
  return `<h3 class="nm d">${nm(d.p.name)}</h3><p class="st">${esc(d.t.st)}</p><p class="ck">${why(d, today)}</p><p class="said">${said(site, d, q, today)}</p><p class="ck"><button type="button" class="lk" data-knock>문 두드려 보기</button>&ensp;${gl('GenRank.com', grLink)} ${weekLabel(site.weeks[site.weeks.length - 1])}</p><div class="slipbox"></div><div class="act">${act(d)}</div>`;
}

// 두 줄 칸(문 쪽과 첫 화면 찾은 것이 같이 쓴다). 새 측정을 못 받았으면 그 주는 두 줄 모두 짧은 가로줄
export function weekBars(site, q, p, today) {
  const stale = isStale(site, today);
  const weeks = (stale ? [...site.weeks, addDays(site.weeks[site.weeks.length - 1], 7)] : site.weeks).slice(-12);
  const ai = ((q.ai[p.key] || '') + (stale ? '-' : '')).slice(-12);
  const rec = recRow(p, weeks, today);
  const measured = [...ai].filter(x => x !== '-').length, k = [...ai].filter(x => x === '1').length;
  const un = rec.includes('?'), miss = ai.includes('-');
  const bar = (cells, f) => `<div class="bar" style="--n:${cells.length}">${[...cells].map(f).join('')}</div>`;
  const html = `<div class="wk" role="img" aria-label="AI가 권한 주 ${k}주, 원서를 받은 주 ${[...rec].filter(x => x === 'o').length}주${un ? `, 모집을 확인 못 한 주 ${[...rec].filter(x => x === '?').length}주` : ''}"><span>AI가 권함</span>${bar(ai, x => x === '-' ? '<i class="ms"></i>' : `<i class="${x === '1' ? 'a' : ''}"></i>`)}<span>원서 받음</span>${bar(rec, (x, i) => ai[i] === '-' ? '<i class="ms"></i>' : `<i class="${x === 'o' ? 'o' : x === '?' ? 'nq' : ''}"></i>`)}<div class="ax"><span>${weekLabel(weeks[0])}</span><span>${weekLabel(weeks[weeks.length - 1])}</span></div></div>`;
  return { html, weeks, k, measured, un, miss };
}
const toldFor = (site, p, q) => p.told && p.told.week === site.weeks[site.weeks.length - 1] && p.told.q === q.key;

// Sunflower 700 23px, 글자 사이 -0.46px에서 잰 한 글자 폭으로 줄 폭을 어림한다
const lineW = t => [...t].reduce((a, c) => a + (/[가-힣]/.test(c) ? 20.24 : /[0-9]/.test(c) ? 12.42 : /[A-Z]/.test(c) ? 12.71 : /[a-z]/.test(c) ? 9.94 : c === ' ' ? 4.6 : 5.59), 0);

// 첫 화면에서 찾은 것(정한모양.md 2차 3번). 복도 바로 아래, 이야기 칸 위
export function finding(site, q, L, today) {
  const last = weekLabel(site.weeks[site.weeks.length - 1]);
  const f = pickFinding(L, q.ai, site.weeks, today), m = mentionSums(L);
  const sum = `<p class="sum">이 질문의 답에 문 이름이 ${m.all}번 나왔는데, <b>지금 원서 받는 문은 ${m.open}번</b>이었어요.</p>`;
  if (!L.length) return '';
  if (!f) return `<div class="w"><section class="find" aria-label="이 질문에서 찾은 것"><div><p class="fl">이 질문에서 찾은 것, ${last}</p>${sum}</div></section></div>`;
  const d = f.d, W = weekBars(site, q, d.p, today);
  const named = f.k === f.measured ? `${f.measured}주 내내` : `재 본 ${f.measured}주 중 ${f.k}주`;
  // 첫 줄이 폰 글 칸(390 폭, 350px)을 넘으면 폰만 이름 줄로 나눈다(질문8개-0130/정한자리.md). PC는 지금 꼴
  const pcT = `${nm(d.p.name)}, ${named} 권했는데<br>원서 받은 날은 ${f.days}일`;
  const title = lineW(`${d.p.name}, ${named} 권했는데`) > 350
    ? `<span class="tpc">${pcT}</span><span class="tph">${nm(d.p.name)},<br>${f.k === f.measured ? '매주' : `${f.k}주`} 권했는데 원서 받은 날은 ${f.days}일</span>` : pcT;
  const tt = toldFor(site, d.p, q) ? esc(d.p.told.text.replace(/ 말한 곳은.*$/, '').replace(/답에서/, '주에').replace('하지 않았어요', '안 했어요')) : '';
  // PC는 회색 줄 안 그대로(.tl), 폰은 두 줄 칸 바로 아래 새 줄(.ck2). 보이는 건 늘 하나(style.css 12/26)
  const told = tt ? `<p class="ck ck2">${tt}</p>` : '', inl = tt ? `<span class="tl"> ${tt}</span>` : '';
  return `<div class="w"><section class="find" aria-label="이 질문에서 찾은 것"><div><p class="fl">이 질문에서 찾은 것, ${last}</p><h2 class="d">${title}</h2><p class="ck">최근 4주 답 ${q.answers}개 중 ${d.n}개에 나왔어요.${inl}</p></div><div>${W.html}${told}${sum}<p class="lks"><a href="${esc(doorHref(site, d, q))}">이 문 보기</a>${gl('GenRank.com 주별 기록', grQ(q.slug))}</p></div></section></div>`;
}

// 문 두드리기 쪽지(정한모양.md 2차 5번). AI가 한 말과 문 안의 대답. 답 원문이 없으면 null
export function slip(site, d, q) {
  const qt = q.quotes[d.key];
  if (!qt) return null;
  const st = d.st, p = d.p;
  const ans = st.s === 'o' ? [`들어오세요. ${st.deadline == null ? '마감 없이 받아요' : st.left === 0 ? '오늘까지 받아요' : `${md(st.deadline)}까지 받아요`}`, p.checked ? `공식 원서 쪽, ${md(p.checked)} 확인` : '공식 원서 쪽']
    : st.s === 'x' ? [`${st.year}년에는 안 뽑아요`, p.checked ? `공식 쪽, ${md(p.checked)} 확인` : '공식 쪽']
    : st.s === 'g' ? ['더는 안 뽑아요', p.checked ? `공식 쪽, ${md(p.checked)} 확인` : '공식 쪽']
    : st.s === 'u' ? ['대답이 없어요', '공식 쪽에서 모집을 확인하지 못했어요']
    : st.next ? [d.t.st.replace(/^닫힘\. /, ''), st.official ? '공식 쪽에 나온 날짜예요' : '지난 모집에서 셈한 예상이에요']
    : ['다음 날짜는 아직 몰라요', ''];
  return { ans, html: `<div class="slip" role="status"><p class="sl">AI가 한 말, ${esc(qt.model)} ${weekLabel(qt.week)}</p><q>${esc(qt.text).replace(esc(qt.name), `<mark>${esc(qt.name)}</mark>`)}</q><hr><p class="sl">문 안에서 온 대답</p><p class="ans d">${esc(ans[0])}</p>${ans[1] ? `<p class="sl">${esc(ans[1])}</p>` : ''}${st.s === 'o' && p.url ? `<a class="go2" href="${esc(p.url)}" target="_blank" rel="noopener">공식 원서 쓰러 가기</a>` : ''}</div>` };
}

// 기다리기 한 문 띠(정한모양.md 2차 2번). items: 기기에 둔 [{key, day, s}], seen: 지난번 본 마지막 측정 주
export function backBand(site, items, today, seen, all = false) {
  const rows = items.map(it => {
    const p = site.programs[it.key]; if (!p) return null;
    const q = site.questions.find(x => x.key === p.home), d = doorFor(site, it.key, q, today);
    return { it, d, q, now: d.st.s === 'o' && it.s !== 'o' };
  }).filter(Boolean).sort((a, b) => b.now - a.now);
  if (!rows.length) return '';
  const days = [...new Set(rows.map(r => r.it.day))];
  const last = site.weeks[site.weeks.length - 1];
  const head = `${days.length === 1 ? `${md(days[0])}에 ` : ''}기다리기 한 문 ${rows.length}개${seen && last > seen ? `. 새 측정 ${weekLabel(last)}가 들어왔어요` : ''}`;
  const show = all || rows.length <= 4 ? rows : rows.slice(0, 3);
  const li = ({ d, q, now }) => `<li class="r"><i class="k ${now ? 'o' : d.st.s === 'g' ? 'x' : d.st.s}"></i><a class="go" href="${esc(doorHref(site, d, q))}">${nm(d.p.name)}</a><span class="s${now ? ' y' : ''}">${now ? '열렸어요' : d.st.s === 'o' ? '열려 있어요' : d.st.s === 'c' ? '아직 닫힘' : esc(d.t.r)}</span><small>${now || d.st.s === 'o' ? `${d.st.deadline ? `${md(d.st.deadline)}까지 받아요.` : '마감 없이 받아요.'} ${d.p.url ? gl('원서 쓰러 가기', d.p.url) : ''}` : d.st.s === 'c' ? esc(d.st.next ? d.t.st.replace(/^닫힘\. /, '') : '다음 날짜는 아직 몰라요') : esc(d.t.st)}</small></li>`;
  return `<section class="back" aria-label="기다리는 문"><p class="bh">${head}</p><ul>${show.map(li).join('')}</ul>${show.length < rows.length ? `<button type="button" class="lk" data-more>${rows.length - 3}개 더 보기</button>` : ''}</section>`;
}

// 첫 화면 위쪽 글
export function headline(site, q, L) {
  const n = L.filter(d => d.st.s === 'o').length, off = L.filter(d => d.st.s === 'x'), no = L.filter(d => d.st.s === 'u').length;
  const soon = L.find(d => d.st.s === 'c' && d.st.next);
  if (!L.length) return { h1: '이 질문에는 AI가 부른<br>이름이 없어요', src: `${weekLabel(site.weeks[site.weeks.length - 1])} 답 ${q.answers}개를 다 읽었는데 문으로 셀 이름이 없었어요.`, n, off, no, empty: true };
  const second = no ? (n ? `열린 걸 확인한 문 ${n}개` : (no === L.length ? '열렸는지 확인 중이에요' : '열린 걸 확인한 문은 없어요')) : n ? `지금 열린 문 ${n}개` : '지금은 다 닫혔어요';
  const joint = no === L.length ? ',' : (n || no ? ' 중' : ',');
  const src = (n || !soon || no ? `AI에게 ${esc(q.phrase)}를 물었을 때 나온 이름이에요.` : `가장 먼저 열릴 문은 ${esc(soon.p.name)}, ${soon.st.official ? md(soon.st.next) + '이에요.' : soon.st.text + '쯤이에요.'}`)
;
  const more = (no && no < L.length ? `<br>${no}개는 아직 공식 쪽에서 확인하지 못했어요.` : '')
    + (off.length ? `<br><button type="button" id="off">${off.length}개는 ${off[0].st.year}년에 문을 안 열었어요</button>` : '');
  return { h1: `AI가 자주 권한 문 ${L.length}개${joint}<br>${second}`, src, more, n, off, no };
}

// 두드리기 띠(정한모양.md 3차 1번). 복도 바로 아래. 글은 기기에 따라 app.mjs가 고른다(센서 있음, 아이폰 허락 전, 센서 없음)
const PHONE_SVG = '<svg viewBox="0 0 34 44" aria-hidden="true"><rect x="9" y="2" width="22" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 15q4 3 0 7M2 25q4 3 0 7" fill="none" stroke="var(--light)" stroke-width="2" stroke-linecap="round"/></svg>';
export const TAP = {
  phone: ['폰 뒤를 똑똑 두 번 두드려 보세요', '밑줄 그은 문이 대답해요. 문을 두 번 눌러도 돼요.'],
  pc: ['문을 두 번 누르면 똑똑 두드려요', '키보드로는 K를 두 번. 밑줄 그은 문이 대답해요.'],
};
export const tapBand = () => `<div class="w tapw"><div class="tap"><span class="ic">${PHONE_SVG}</span><p><b class="t1">${TAP.pc[0]}</b><small class="t2">${TAP.pc[1]}</small></p><span class="dots" aria-hidden="true"><i></i><i></i></span></div></div>`;

// 복도 안내판(정한모양.md 3차 2번). 순위표가 아니라 이 복도에 어느 문이 있는지 적은 판
export function board(site, q, L, H) {
  const last = weekLabel(site.weeks[site.weeks.length - 1]);
  const li = (d, i) => `<li class="${d.st.s === 'g' ? 'x' : d.st.s}"><a class="go" href="${esc(doorHref(site, d, q))}"><span class="n">${101 + i}</span><span class="nmb">${nm(d.p.name)}</span><span class="lead"></span><span class="s">${esc(d.t.r)}</span></a></li>`;
  return `<section class="board" aria-label="이 복도의 문 ${L.length}개"><p class="bt">이 복도의 문 ${L.length}개</p><ol>${L.map(li).join('')}</ol><p class="bf">문 순서는 지금 열린 문, 열릴 날이 이른 문, 닫힌 문 차례예요. AI가 몇 번 권했는지로 세우지 않았어요.${H.more || ''}<br>이름은 ${gl('GenRank.com', grQ(q.slug))} ${last} 답에서 왔어요.</p></section>`;
}

export function homeBody(site, qi, today, day = false) {
  const q = site.questions[qi], L = doorsFor(site, q, today), H = headline(site, q, L);
  const runPad = '';
  return `<div class="w">${head(site, day)}<nav class="q" aria-label="AI에게 물은 말">${site.questions.map((x, i) => `<a role="button" href="${esc(qHref(site, x))}" data-qi="${i}" aria-pressed="${i === qi}">${esc(x.chip)}</a>`).join('')}</nav><div id="back"></div><p class="kick">${KICK}</p><h1 class="d">${H.h1}</h1><p class="src">${H.src}</p>${H.empty ? `<div class="act" style="max-width:400px"><a class="b1" href="${esc(site.base)}">무료 질문의 문 보기</a></div>` : ''}</div>
<div class="hall"><div class="run"${runPad}>${L.map((d, i) => door(d, d.st.s === 'o' ? 'shut' : '', 101 + i)).join('')}</div></div>
<div class="w" id="bandat">${staleBand(site, today)}</div>${L.length ? tapBand() : ''}${finding(site, q, L, today)}
<div class="w two"><section class="card" id="card" aria-live="polite">${L[0] ? card(site, L[0], q, today) : ''}</section><div>${L.length ? board(site, q, L, H) : ''}
<details ${H.n ? '' : 'open'} id="free"><summary>원서 없이 바로 듣는 곳 ${q.free.length}개</summary><p>${q.free.map(esc).join(', ') || '없어요'}</p><p class="ck">뽑지 않고 늘 들을 수 있어서 문으로 세지 않았어요.</p></details>
<details><summary>문으로 세지 않은 이름 ${q.not.length}개</summary><p>${q.not.map(esc).join(', ') || '없어요'}</p><p class="ck">제도나 신청 사이트, 회사와 기관 이름, 해외에 살아야 들을 수 있는 과정이에요. 최근 4주 답에 한 번만 나온 이름도 세지 않았어요.</p></details></div></div><div class="w">${foot(site, today)}</div>`;
}

// 문 쪽
export function doorBody(site, key, qi, today, day = false) {
  const q = site.questions[qi], p = site.programs[key];
  const d = doorFor(site, key, q, today);
  const o = d.st.s === 'o';
  const W = weekBars(site, q, p, today);
  const named = W.k === W.measured ? `재 본 ${W.measured}주 내내` : `재 본 ${W.measured}주 중 ${W.k}주`;
  const days = d.st.s === 'g' || W.un ? null : daysOpen(p, W.weeks[0], today);
  const ttl = o ? `${named} 권했고,<br>지금 열려 있어요` : days != null ? `${named} 권했는데,<br>원서 받은 날은 ${days}일` : `${named} 권했어요`;
  const wk = `${W.html}<p class="ck">한 칸이 한 주예요. GenRank.com 주별 기록은 ${weekLabel(site.weeks[0])}부터 있어요.${W.un ? ' 점선은 모집을 확인하지 못한 주예요.' : ''}${W.miss ? ' 못 잰 주가 하나 있어요.' : ''} ${gl('주별 기록 보기', grQ(q.slug))}</p>`;
  const qt = q.quotes[key];
  const told = toldFor(site, p, q) ? `<p class="told">${esc(p.told.text)}</p>` : '';
  const quote = qt ? `<blockquote id="said">“${esc(qt.text).replace(esc(qt.name), `<mark>${esc(qt.name)}</mark>`)}”</blockquote><p class="ck">${esc(qt.model)}, ${weekLabel(qt.week)}. ${gl('GenRank.com 답 원문', grQ(q.slug))}</p>${qt.cites.length ? `<p class="ck">이 답이 읽은 글: ${qt.cites.map(c => `${gl(esc(c.t || c.d), c.u)}${c.old ? ` (${c.old}년 글)` : ''}`).join(', ')}</p>` : ''}` : `<p class="ck" id="said">이 주 답 원문은 받지 못했어요. ${gl('GenRank.com 답 원문', grQ(q.slug))}</p>`;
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
  return `<div class="w pad">${head(site, day)}<div class="two"><div><div class="big">${door(big, o ? 'shut' : '')}</div><div id="bandat">${staleBand(site, today)}</div><section class="card" style="padding-bottom:0"><h1 class="d" style="margin:0;font-size:30px">${nm(p.name)}</h1><p class="st">${esc(d.t.st)}</p><p class="ck"><button type="button" class="lk" data-knock>문 두드려 보기</button></p><div class="slipbox"></div><p class="ck">${why(d, today, true)}</p><p class="ck">${esc(q.chip)} 질문 기준이에요.</p><p class="ck qs">${site.questions.filter(x => x.ai[key] && x !== q).map(x => `<a href="${esc(site.base)}door/${key}/?q=${x.key}" data-q="${x.key}">${esc(x.chip)}</a>`).join(' ')}</p></section><div class="fixed" id="bar"><div class="act">${act(d)}</div></div></div><div><section class="sec"><h2 class="d">${ttl}</h2>${wk}${told}${quote}</section>${past.length && d.st.s !== 'o' ? `<section class="sec"><h2 class="d">원서 받은 때</h2><ul>${past.map(x => `<li class="r p"><b>${esc(x.label)}</b><span class="s">${x.start ? `${md(x.start)} ~ ${md(x.end)}` : `${md(x.end)} 마감`}</span><small>${x.src ? gl('공식 쪽', x.src) : ''}</small></li>`).join('')}</ul></section>` : ''}<section class="sec" id="alt"><h2 class="d">${o ? '다른 열린 문' : '지금 열린 문'}</h2><ul>${alt || '<li class="r p"><b>지금 열린 걸 확인한 문이 없어요</b></li>'}</ul></section></div></div>${foot(site, today)}</div>`;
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
    const d = L.find(x => x.key === key), sl = ['x', 'c'].includes(d.st.s) && slip(site, d, q);
    if (sl) return `<div style="width:1200px;height:630px;overflow:hidden;background:var(--wall);display:grid;grid-template-columns:420px 1fr;align-items:center"><div style="position:relative;height:630px;background:linear-gradient(var(--wall) 0 250px,var(--rail) 250px 256px,var(--dado) 256px 520px,var(--floor) 520px)"><div style="position:absolute;left:120px;top:170px;display:flex;transform:scale(1.75);transform-origin:0 0">${door(d)}</div></div><div style="padding-right:70px">${sl.html.replace('class="slip"', 'class="slip og"')}<p class="d" style="font-size:26px;margin-top:26px">거기 문 열었어요?</p></div></div>`;
    list = [d, ...L.filter(x => x !== d)];
    const s = d.st.s, n = esc(d.p.name);
    lines = s === 'x' ? `${n}는<br>${d.st.year}년에 문을 안 열었어요` : s === 'o' ? `${n}, 지금 열려 있어요<br>${esc(d.t.r)}` : s === 'c' ? `${n}, 지금은 닫혔어요<br>${esc(d.t.st.replace(/^닫힘\. /, ''))}` : s === 'g' ? `${n}는<br>더는 안 뽑아요` : `${n}, 열렸을까요?<br>아직 확인하지 못했어요`;
  } else lines = headline(site, q, L).h1;
  return `<div style="width:1200px;height:630px;overflow:hidden;background:var(--wall)"><h1 class="d" style="font-size:66px;line-height:1.2;margin:0;padding:40px 60px 0;white-space:nowrap">${lines}</h1><div class="hall" style="zoom:1.25;position:absolute;left:0;right:0;bottom:0"><div class="run" style="padding-left:48px">${list.slice(0, 9).map(d => door(d)).join('')}</div></div></div>`;
}

// 없는 주소(정한모양.md 2차 4번): 닫힌 문 하나, 쪽지 없는 문
export function notFoundBody(site, today) {
  const none = `<button type="button" class="door" tabindex="-1" aria-hidden="true"><span class="fr"></span><span class="leaf"></span></button>`;
  return `<div class="w">${head(site, false)}<p class="kick">주소가 틀렸거나 없어진 과정이에요.</p><h1 class="d">여기에는<br>문이 없어요</h1></div><div class="hall"><div class="run">${none}</div></div><div class="w"><div class="act" style="max-width:400px"><a class="b1" href="${esc(site.base)}">첫 화면으로</a></div>${foot(site, today)}</div>`;
}
