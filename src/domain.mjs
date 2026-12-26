// 셈과 규칙만 둔다. 파일, 네트워크, 화면을 모른다. 브라우저와 만들기 둘 다 이 파일을 쓴다.

export const DROPPED_MODELS = ['bing-copilot', 'google-ai-mode']; // 12월 6일 주부터 빠진 두 곳. 어느 주든 세지 않는다
export const MAX_DOORS = 15;
export const MIN_MENTIONS = 2;
export const RECENT_WEEKS = 4;

const DAY = 86400000;
export const d2n = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
export const n2d = n => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (s, k) => n2d(d2n(s) + k);
export const todayKST = (now = Date.now()) => new Date(now + 9 * 3600000).toISOString().slice(0, 10);

export const counted = r => r && r.status === 'ok' && !DROPPED_MODELS.some(m => r.model_id.endsWith(m));

// 이름 → 과정. 표에 없는 이름은 null
export function nameIndex(programs) {
  const m = new Map();
  for (const p of programs) for (const n of p.names) m.set(n, p);
  return m;
}
export const keyOf = p => p.key || 'n:' + p.names[0];
export const labelOf = p => p.name || p.names[0];

// 답 하나에 나온 과정들(합친 이름은 한 번만). 표에 없는 이름은 그 이름 그대로 새 과정으로 센다
export function programsIn(response, idx) {
  const out = new Map();
  for (const e of response.entities || []) {
    const p = idx.get(e.name) || { names: [e.name], kind: 'new', entity: e.slug };
    const k = keyOf(p);
    if (!out.has(k)) out.set(k, { p, entity: e.slug, name: e.name });
  }
  return out;
}

// weeks: [{week, responses}] 오래된 것부터. 최근 4주 답 가운데 그 과정이 나온 답의 수
export function recentCounts(weeks, idx) {
  const recent = weeks.slice(-RECENT_WEEKS);
  const counts = new Map(), seen = new Map();
  let answers = 0;
  for (const w of recent) for (const r of w.responses.filter(counted)) {
    answers++;
    for (const [k, v] of programsIn(r, idx)) {
      counts.set(k, (counts.get(k) || 0) + 1);
      if (!seen.has(k)) seen.set(k, v);
    }
  }
  return { answers, counts, seen };
}

// 주마다 그 주 답에 이름이 나왔나: '1' 나옴, '0' 안 나옴, '-' 그 주를 못 잼
export function aiRow(weeks, key, idx) {
  return weeks.map(w => {
    const rs = w.responses.filter(counted);
    if (!rs.length) return '-';
    return rs.some(r => programsIn(r, idx).has(key)) ? '1' : '0';
  }).join('');
}

// 문으로 세우는 규칙(만들-계획.md): 합치기 → 4주 답에 두 번 이상 → 원서 받는 한국 과정 → 많이 나온 순 15개
export function sortDoorsOut({ counts, seen }) {
  const doors = [], free = [], not = [];
  for (const [k, n] of counts) {
    if (n < MIN_MENTIONS) continue;
    const { p } = seen.get(k);
    const item = { key: k, n, p };
    if (p.kind === 'door' || p.kind === 'new') doors.push(item);
    else if (p.kind === 'free') free.push(item);
    else not.push(item);
  }
  const byN = (a, b) => b.n - a.n || labelOf(a.p).localeCompare(labelOf(b.p), 'ko');
  doors.sort(byN); free.sort(byN); not.sort(byN);
  return { doors: doors.slice(0, MAX_DOORS), rest: doors.slice(MAX_DOORS), free, not };
}

// 모집 상태. today는 'YYYY-MM-DD'(한국 날짜)
// s: o 받는 중, c 닫힘, x 그해 안 엶, g 없어진 과정, u 확인 안 됨
export function doorStatus(p, today) {
  if (!p || p.kind === 'new' || p.state === 'unknown' || !p.state) return { s: 'u' };
  if (p.state === 'off') return { s: 'x', year: p.off_year };
  if (p.state === 'gone') return { s: 'g' };
  if (p.state === 'open' && p.rolling) return { s: 'o', deadline: null };
  const ps = p.periods || [];
  const now = ps.filter(x => startOf(x, p) && startOf(x, p) <= today && today <= x.end);
  if (now.length) {
    const end = now.map(x => x.end).sort()[0];
    return { s: 'o', deadline: end, left: d2n(end) - d2n(today) };
  }
  const next = ps.filter(x => x.start && x.start > today && x.official).sort((a, b) => a.start < b.start ? -1 : 1)[0];
  if (next) return { s: 'c', next: next.start, official: true };
  const lapsed = p.state === 'open'; // 마감이 지나 저절로 닫힘. 다시 확인하기 전까지
  if (p.guess && p.guess.open > today) return { s: 'c', next: p.guess.open, official: false, text: p.guess.text, lapsed };
  return { s: 'c', next: null, lapsed, lastEnd: lapsed ? ps.map(x => x.end).sort().pop() : null };
}

// 오늘 받는 과정들(마감 이른 순)
export const openCourses = (p, today) => (p.periods || []).filter(x => startOf(x, p) && startOf(x, p) <= today && today <= x.end).sort((a, b) => a.end < b.end ? -1 : a.end > b.end ? 1 : 0);

// 알리는 날: 공식 발표면 그날, 예상이면 7일 앞, 마감이면 하루 앞. 아침 9시. 그날이 이미 왔으면 내일(soon)
export function reminderDay(st, today) {
  let day, kind;
  if (st.s === 'o' && st.deadline && st.left >= 1) { day = addDays(st.deadline, -1); kind = 'deadline'; }
  else if (st.s === 'c' && st.next) { day = st.official ? st.next : addDays(st.next, -7); kind = st.official ? 'official' : 'guess'; }
  else return null;
  return today && day <= today ? { day: addDays(today, 1), kind, soon: true } : { day, kind };
}

// 주마다 원서를 받았나: 'o' 받음, '.' 안 받음, '?' 확인 못 함
export function recRow(p, weekStarts, today) {
  return weekStarts.map(w => {
    const a = w, b = addDays(w, 6) < today ? addDays(w, 6) : today;
    const st = p && p.kind === 'door' ? p.state : 'unknown';
    if (st === 'unknown' || st === undefined) return '?';
    const hit = (p.periods || []).some(x => startOf(x, p) && startOf(x, p) <= b && x.end >= a);
    if (hit) return 'o';
    return p.complete ? '.' : '?';
  }).join('');
}

// 첫 칸의 일요일부터 오늘까지 실제 원서를 받은 날 수. 모집을 다 확인 못 했으면 null
export function daysOpen(p, firstWeek, today) {
  if (!p || p.kind !== 'door' || !p.complete || p.state === 'gone' || p.state === 'unknown') return null;
  const days = new Set(); // 과정끼리 기간이 겹쳐도 하루는 한 번
  for (const x of p.periods || []) {
    if (!x.start) return null;
    const a = Math.max(d2n(x.start), d2n(firstWeek)), b = Math.min(d2n(x.end), d2n(today));
    for (let i = a; i <= b; i++) days.add(i);
  }
  return days.size;
}

// 문 순서: 마감 있는 열린 문(이른 순) → 마감 없는 열린 문 → 닫힌 문(열리는 날 이른 순) → 닫힌 문(날짜 모름) → 안 엶 → 없어짐 → 확인 안 됨. 같으면 많이 권한 순
export function doorRank(st) {
  if (st.s === 'o') return st.deadline ? [0, st.deadline] : [1, ''];
  if (st.s === 'c') return st.next ? [2, st.next] : [3, ''];
  return [{ x: 4, g: 5, u: 6 }[st.s], ''];
}
export function orderDoors(items, today) {
  return items.map(it => ({ ...it, st: doorStatus(it.p, today) })).sort((a, b) => {
    const ra = doorRank(a.st), rb = doorRank(b.st);
    return ra[0] - rb[0] || (ra[1] < rb[1] ? -1 : ra[1] > rb[1] ? 1 : 0) || b.n - a.n;
  });
}

// 시작일을 모르면 확실한 날만 센다: 열린 모집은 공식 쪽에서 본 날부터, 끝난 모집은 마감 날 하루
const startOf = (x, p) => x.start || (p.state === 'open' ? p.checked : x.end);

export const checkedAgo = (p, today) => p && p.checked ? d2n(today) - d2n(p.checked) : null;

// 답 원문에서 이름이 든 한 문장
export function quoteSentence(text, names) {
  const clean = String(text || '').replace(/\*\*|__|`|#+ /g, '').replace(/\[(\d+)\]/g, '').replace(/\s*_[A-Za-z0-9-]{12,}_\d+\s+(?=(?:은|는|이|가|을|를|의|와|과|도|에서|에|으로|로|처럼|보다|만)(?=[\s,.]|$))/g, '').replace(/\s*_[A-Za-z0-9-]{12,}_\d+\s*(?=[,.\s]|$)/g, '').replace(/ +([,.])/g, '$1').replace(/(특징|지원 혜택|장점|주요 특징)\s*:\s*/g, '');
  const parts = clean.split(/(?<=[.!?。])\s+|\n+/).map(s => s.replace(/^\s*[-*•\d.)]+\s*/, '').trim()).filter(Boolean);
  for (const n of [...names].sort((a, b) => b.length - a.length)) {
    const i = parts.findIndex(s => s.includes(n) && !/GenRank|젠랭크/i.test(s)); // 젠랭크 순위를 되읊은 문장은 뺀다
    if (i < 0) continue;
    let hit = parts[i];
    // 이름만 있는 제목 줄이면 다음 줄을 붙인다
    if (hit.length < n.length + 15 && parts[i + 1]) hit = hit.replace(/[:：]\s*$/, '') + (/[:：]$/.test(hit) ? ' ' : ': ') + parts[i + 1];
    return { text: hit.length > 180 ? hit.slice(0, 178) + '…' : hit, name: n };
  }
  return null;
}

// 글 제목에 지난 해가 적혀 있으면 표시
export function oldYear(title, today, url = '') {
  const y = +today.slice(0, 4);
  let u = ''; try { u = decodeURIComponent(url); } catch { u = url; }
  const m = (String(title || '') + ' ' + u.replace(/^https?:\/\/[^/]+/, '')).match(/(?<!\d)20[12]\d(?!\d)/g);
  if (!m) return null;
  const ys = m.map(s => +s.slice(0, 4));
  const max = Math.max(...ys);
  return max < y ? max : null;
}

// 첫 화면에서 찾은 것(정한모양.md 2차 3번). L: 순서 매긴 문(st 있음), ai: 문마다 주별 줄, weeks: 잰 주
// ① 잰 주 내내 권했고 모집을 다 확인했고 받은 날 0인 문 중 많이 권한 것 ② 받은 날이 확인된 닫힌 문 중 많이 권한 것 ③ 없으면 null
export function pickFinding(L, ai, weeks, today) {
  const ws = weeks.slice(-12);
  const info = d => {
    const row = (ai[d.key] || '').slice(-12), measured = [...row].filter(x => x !== '-').length, k = [...row].filter(x => x === '1').length;
    const rec = recRow(d.p, ws, today);
    const days = d.st.s === 'g' || rec.includes('?') ? null : daysOpen(d.p, ws[0], today);
    return { d, k, measured, days };
  };
  const shut = L.filter(d => ['c', 'x'].includes(d.st.s)).map(info).filter(x => x.measured && x.days != null);
  const byN = (a, b) => b.d.n - a.d.n;
  const one = shut.filter(x => x.k === x.measured && x.days === 0).sort(byN)[0];
  if (one) return { ...one, rule: 1 };
  const two = shut.sort(byN)[0];
  return two ? { ...two, rule: 2 } : null;
}

// ---- 5차(정한모양.md 5차): 복도 9주 돌림 ----
// 답을 받은 한국 날짜. measured_at은 UTC라 9시간을 더한다(12월 19일 15시 UTC 답은 12월 20일 답)
export const answerDay = (r, week) => r.measured_at ? todayKST(Date.parse(r.measured_at)) : week;
// 그날 원서를 받았나(모집 기간을 다 확인한 문만 뜻이 있다)
export const openOn = (p, day) => (p.periods || []).some(x => startOf(x, p) && startOf(x, p) <= day && day <= x.end);
export const sure = p => !!(p && p.kind === 'door' && p.complete);

// 주마다 AI가 가리킨 문. weeks: [{week, responses}] 오래된 것부터.
// 돌려주는 것: 주마다 {week, miss, k, o, d: {문 키: [답 수, 그날 열림 수]}}. k와 o는 모집 기간을 다 확인한 문만 센다
export function pointWeeks(weeks, idx) {
  return weeks.map(w => {
    const rs = w.responses.filter(counted);
    const row = { week: w.week, miss: !rs.length, k: 0, o: 0, d: {} };
    for (const r of rs) {
      const day = answerDay(r, w.week);
      for (const [k, v] of programsIn(r, idx)) {
        if (v.p.kind !== 'door') continue;
        const c = row.d[k] || (row.d[k] = [0, 0]);
        const o = sure(v.p) && openOn(v.p, day) ? 1 : 0;
        c[0]++; c[1] += o;
        if (sure(v.p)) { row.k++; row.o += o; }
      }
    }
    return row;
  });
}
// 주들을 더한다(돌리는 중 쌓인 값, 9주 합). n: 잰 주 수
export const sumWeeks = ws => ws.reduce((a, w) => ({ k: a.k + w.k, o: a.o + w.o, n: a.n + (w.miss ? 0 : 1) }), { k: 0, o: 0, n: 0 });

// 원서 날짜나 달을 말했나(README 어떻게 셌나, 20편 읽어 맞춤)
export const DATE_SAID = /(\d{1,2})월\s*(\d{1,2})일|(\d{1,2})월\s*(초|중순|중|말|경)?\s*(에)?\s*(모집|접수|마감|선발|지원|시작|개강|오픈)/;
// 인용 링크 글은 답이 한 말이 아니라 뺀다: [제목](주소)
const plainText = t => String(t || '').replace(/\[(?:[^[\]]|\[[^\]]*\])*\]\([^)]*\)/g, '').replace(/\*\*|__|`|#+ |\*/g, '').replace(/\[(\d+)\]/g, '');
// 「10월 24일 현재」「11월 28일 기준」은 언제 내는지가 아니라 답을 쓴 날이라 세지 않는다(README 어떻게 셌나, 20편 읽음)
const said = s => [...s.matchAll(new RegExp(DATE_SAID.source, 'g'))].some(m => !/^\s*(기준|현재)/.test(s.slice(m.index + m[0].length, m.index + m[0].length + 8)));
export const saysDate = t => said(plainText(t));
// 날짜를 말한 문장 하나
export function dateSentence(t) {
  const parts = plainText(t).split(/(?<=[.!?。])\s+|\n+/).map(s => s.replace(/^\s*(?:[-•]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
  const hit = parts.find(said);
  return hit ? (hit.length > 180 ? hit.slice(0, 178) + '…' : hit) : null;
}
// 문 이름이 나온 답과 그중 날짜를 말한 답
export function dateAnswers(weeks, idx) {
  const out = { ans: 0, said: [] };
  for (const w of weeks) for (const r of w.responses.filter(counted)) {
    if (![...programsIn(r, idx).values()].some(v => v.p.kind === 'door')) continue;
    out.ans++;
    if (saysDate(r.response_text)) out.said.push({ week: w.week, model: r.model_id, text: dateSentence(r.response_text) });
  }
  return out;
}

// 복도 첫 자리(정한모양.md 5차 ① 복도 첫 자리). closed: 복도 순서대로 문마다 닫힌 날 발자국 수, k: 한 화면에 드는 문 수.
// 이어진 k개 묶음 중 합이 가장 큰 묶음의 첫 문 번호(같으면 왼쪽)
export function bestRun(closed, k) {
  k = Math.max(1, Math.min(k, closed.length));
  let best = -1, bi = 0;
  for (let i = 0; i + k <= closed.length; i++) {
    const s = closed.slice(i, i + k).reduce((a, b) => a + b, 0);
    if (s > best) { best = s; bi = i; }
  }
  return bi;
}
// 한 화면에 다 들어가는 문 수: 내림((복도 폭 - 40 + 문 사이 26) / 130)
export const fitDoors = (width, door = 104, gap = 26, pad = 20) => Math.max(1, Math.floor((width - 2 * pad + gap) / (door + gap)));

// 이 질문 답에 문 이름이 나온 수와, 그중 지금 원서 받는 문의 수
export const mentionSums = L => ({ all: L.reduce((s, d) => s + d.n, 0), open: L.filter(d => d.st.s === 'o').reduce((s, d) => s + d.n, 0) });

// 문 앞 9주(정한모양.md 4차 2번). ai: 두 줄 칸 윗줄('1' 권함, '0', '-' 못 잼), rec: 아랫줄('o' 받음, '.' 안 받음, '?' 확인 못 함)
export const porchSteps = (ai, rec) => [...ai].map((x, i) => ({ a: x === '1', o: rec[i] === 'o', nq: rec[i] === '?', miss: x === '-' }));
// 제목 두 줄. 숫자는 모집을 확인한 주만 센다. s: 문 상태(u이거나 확인한 주가 하나도 없으면 열렸는지 모름)
export function porchTitle(steps, s) {
  const M = steps.filter(x => !x.miss), m = M.length, nq = M.some(x => x.nq);
  const k = M.filter(x => x.a).length, C = M.filter(x => !x.nq);
  if (s === 'u' || !C.length) return { l1: k === m ? `AI는 ${m}주 내내 이\u00a0문으로 보냈는데` : `AI는 ${m}주 중 ${k}주 이\u00a0문으로 보냈는데`, l2: '열렸는지는 확인하지 못했어요', open: 0, m, nq };
  const kc = C.filter(x => x.a).length, open = C.filter(x => x.o).length, both = C.filter(x => x.a && x.o).length;
  if (!open) return { l1: kc === C.length ? `AI는 ${C.length}주 내내 이\u00a0문으로 보냈는데` : `AI가 ${C.length}주 중 ${kc}주 이\u00a0문으로 보냈는데`, l2: '문은 한 번도 안 열렸어요', open, m, nq };
  if (!kc) return { l1: 'AI가 이\u00a0문으로 보낸 주는 없었는데', l2: `문은 ${open}주 열려 있었어요`, open, m, nq };
  return { l1: both === kc ? `AI가 보낸 ${kc}주는 모두` : `AI가 보낸 ${kc}주 중 ${both}주는`, l2: '문이 열려 있었어요', open, m, nq };
}
