// 브라우저에서 누른 뒤의 일. 처음 화면은 정적 HTML이고, 같은 view 함수로 다시 그린다.
import { todayKST } from './domain.mjs';
import { homeBody, doorBody, doorsFor, doorFor, card, icsText, qHref } from './view.mjs';

const R = document.documentElement, B = document.body;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem = { get() { try { return localStorage.getItem('light'); } catch (e) { } }, set(v) { try { localStorage.setItem('light', v); } catch (e) { } } };
const isDay = () => R.dataset.t === 'day';
const smooth = () => reduce ? 'auto' : 'smooth';
let site = null;
const today = todayKST();

function light() {
  const s = document.querySelector('.sw');
  if (s) s.setAttribute('aria-checked', String(isDay())); // 정적 HTML은 늘 꺼짐이라 지금 것으로 맞춘다
  if (s) s.onclick = () => {
    const day = !isDay();
    day ? R.dataset.t = 'day' : delete R.dataset.t;
    s.setAttribute('aria-checked', String(day));
    mem.set(day ? 'day' : 'night');
  };
}

// 고른 질문이 줄 밖에 있으면 다 보이게 민다
function showChip() {
  const n = document.querySelector('.q'), a = n?.querySelector('[aria-pressed=true]');
  if (!a) return;
  const N = n.getBoundingClientRect(), A = a.getBoundingClientRect();
  if (A.right > N.right - 20) n.scrollLeft += A.right - N.right + 20;
  else if (A.left < N.left + 20) n.scrollLeft -= N.left + 20 - A.left;
}

// 처음 보일 때 열린 문이 왼쪽부터 0.08초 간격으로 열린다
function openDoors() {
  const shut = [...document.querySelectorAll('.door.shut')];
  if (reduce) { shut.forEach(e => e.classList.remove('shut')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => shut.forEach((e, i) => setTimeout(() => e.classList.remove('shut'), 80 * i))));
}

function knock(e) {
  if (reduce) return;
  e.classList.remove('knock'); void e.offsetWidth; e.classList.add('knock');
  navigator.vibrate?.(30);
}

// 단추 묶음: 누르면 화면은 그대로 두고 단추 자리만 바뀐다
function wire(box, d, next) {
  box.querySelector('[data-cal]')?.addEventListener('click', () => {
    const f = icsText(d, today);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([f.text], { type: 'text/calendar' }));
    a.download = f.file; document.body.appendChild(a); a.click(); a.remove();
    const after = d.st.s === 'o' && d.p.url ? `<a class="b1" href="${d.p.url}" target="_blank" rel="noopener">공식 원서 쓰러 가기</a>` : '<button type="button" class="b1" data-open>지금 열린 문 보기</button>';
    box.querySelector('.act').outerHTML = `<p class="done" role="status">달력 파일을 내려받았어요</p><p class="ck">${f.told}</p><div class="act">${after}</div>`;
    wire(box, d, next);
  });
  box.querySelector('[data-open]')?.addEventListener('click', next);
}

const homeTitle = q => q.key === 'free' ? '거기 문 열었어요? AI가 권한 부트캠프, 지금 열린 문' : `${q.chip} 부트캠프, AI가 권한 문 중 지금 열린 문 | 거기 문 열었어요?`;

// render: 다시 그릴지, push: 주소를 바꿀지
function home(qi, { render = false, push = false } = {}) {
  const q = site.questions[qi];
  if (render) {
    const x = document.querySelector('.q')?.scrollLeft || 0;
    B.innerHTML = homeBody(site, qi, today, isDay());
    B.dataset.view = `home:${qi}`;
    document.querySelector('.q').scrollLeft = x;
    document.title = homeTitle(q);
    if (push) { history.pushState(null, '', qHref(site, q)); document.querySelector('.q [aria-pressed=true]').focus({ preventScroll: true }); }
  }
  showChip();
  light();
  const L = doorsFor(site, q, today), N = [...document.querySelectorAll('.door')];
  const nOpen = L.filter(d => d.st.s === 'o').length;
  const toOpen = () => {
    if (nOpen) { pick(0, 1); document.querySelector('.hall').scrollIntoView({ block: 'center', behavior: smooth() }); }
    else { const f = document.getElementById('free'); f.open = true; f.scrollIntoView({ block: 'center', behavior: smooth() }); }
  };
  // far: 0 처음, 1 그 문 앞으로, 2 돌아와서 되살림
  const pick = (i, far) => {
    const e = N[i]; if (!e) return;
    document.querySelector('.door.sel')?.classList.remove('sel');
    e.classList.add('sel');
    const c = document.getElementById('card');
    c.innerHTML = card(site, L[i], q, today); // 이야기 칸은 움직임을 기다리지 않고 바로 바뀐다
    wire(c, L[i], toOpen);
    if (far !== 0) {
      if (far !== 2) { if (L[i].st.s !== 'o') knock(e); history.replaceState({ k: L[i].key }, ''); }
      const r = e.parentNode, padL = parseFloat(getComputedStyle(r).paddingLeft) || 20;
      r.scrollTo({ left: e.offsetLeft - padL - (far ? 0 : Math.min(e.offsetLeft - padL, 60)), behavior: far === 2 ? 'auto' : smooth() });
    }
  };
  N.forEach((e, i) => e.onclick = () => pick(i));
  document.querySelectorAll('.q a').forEach(b => b.onclick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    const i = +b.dataset.qi;
    if (i !== qi) home(i, { render: true, push: true });
  });
  document.querySelectorAll('.q a').forEach(b => b.onkeydown = ev => { if (ev.key === ' ') { ev.preventDefault(); b.click(); } });
  const off = L.findIndex(d => d.st.s === 'x');
  document.getElementById('off')?.addEventListener('click', () => pick(off, 1));
  const kept = L.findIndex(d => d.key === history.state?.k); // 문 쪽에 갔다 돌아오면 보던 문
  kept > 0 ? pick(kept, 2) : pick(0, 0);
  openDoors();
}

function doorPage(key, qi, render) {
  if (render) { B.innerHTML = doorBody(site, key, qi, today, isDay()); B.dataset.view = `door:${key}:${qi}`; }
  light();
  const q = site.questions[qi];
  const d = doorFor(site, key, q, today);
  const bar = document.getElementById('bar');
  if (d && bar) wire(bar, d, () => { // PC에서는 목록이 이미 보일 수 있어 첫 줄을 짚어 준다
    const alt = document.getElementById('alt'), first = alt.querySelector('.r');
    alt.scrollIntoView({ behavior: smooth() });
    first.querySelector('.go')?.focus({ preventScroll: true });
    first.classList.remove('hit'); void first.offsetWidth; first.classList.add('hit');
  });
  const big = document.querySelector('.big .door');
  if (big && d) big.onclick = () => { if (d.st.s !== 'o') knock(big); };
  document.querySelectorAll('[data-q]').forEach(a => a.onclick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    history.pushState(null, '', a.href);
    doorPage(key, site.questions.findIndex(x => x.key === a.dataset.q), true);
    scrollTo(0, 0);
    const h = document.querySelector('.card h1'); h.tabIndex = -1; h.focus({ preventScroll: true });
  });
  const pad = () => { const w = document.querySelector('.pad'); if (w && bar) w.style.paddingBottom = innerWidth < 900 ? bar.offsetHeight + 'px' : ''; };
  if (bar) new ResizeObserver(pad).observe(bar);
  openDoors();
}

// 주소에서 지금 볼 화면을 읽는다
function route() {
  const dm = location.pathname.match(/\/door\/([^/]+)\/?$/), qm = location.pathname.match(/\/q\/([^/]+)\/?$/);
  const find = k => site.questions.findIndex(x => x.key === k);
  if (dm && site.programs[dm[1]]) {
    const want = new URLSearchParams(location.search).get('q');
    const ok = site.questions[find(want)]?.ai[dm[1]]; // 그 질문에서 센 값이 없으면 원래 질문으로
    if (want && !ok) history.replaceState(null, '', location.pathname + location.hash);
    const qi = ok ? find(want) : find(site.programs[dm[1]].home);
    return { view: 'door', key: dm[1], qi };
  }
  return { view: 'home', qi: qm && find(qm[1]) >= 0 ? find(qm[1]) : 0 };
}

function start(first) {
  const r = route(), [v, a1, a2] = (B.dataset.view || '').split(':');
  if (r.view === 'home') {
    const same = first && v === 'home' && +a1 === r.qi && site.built === today; // 정적 HTML이 오늘 것이면 그대로 쓴다
    home(r.qi, { render: !same });
  } else {
    const same = first && v === 'door' && a1 === r.key && +a2 === r.qi && site.built === today;
    doorPage(r.key, r.qi, !same);
    if (location.hash === '#said' && !same) document.getElementById('said')?.scrollIntoView();
  }
}

// 자료가 오기 전에 누른 것은 기억했다가 오면 바로 한다
const WAITS = '.door, [data-cal], [data-open], #off';
let early = null;
function onEarly(ev) {
  const e = ev.target.closest?.(WAITS);
  if (!e) return;
  early = e.dataset.k ? `.door[data-k="${CSS.escape(e.dataset.k)}"]` : e.id ? '#' + e.id : e.dataset.cal != null ? '[data-cal]' : '[data-open]';
  if (e.dataset.k) { document.querySelector('.door.sel')?.classList.remove('sel'); e.classList.add('sel'); }
  if (failed) fail();
}
let failed = false;
function fail() {
  failed = true;
  const act = document.querySelector('.act');
  if (!act) return;
  document.getElementById('miss')?.remove();
  act.insertAdjacentHTML('beforebegin', '<p class="ck" id="miss" role="status">자료를 다 못 받아서 문과 달력 단추가 아직 안 눌려요. <button type="button" class="lk">다시 받기</button></p>');
  document.querySelector('#miss button').onclick = load;
}
const base = document.querySelector('link[rel=icon]').getAttribute('href').replace('favicon.svg', '');
async function load() {
  try {
    const r = await fetch(`${base}data/site.json`);
    if (!r.ok) throw new Error(r.status);
    site = await r.json();
  } catch { fail(); return; }
  removeEventListener('click', onEarly, true);
  document.getElementById('miss')?.remove();
  start(true);
  if (early) document.querySelector(early)?.click();
}

if (B.dataset.view !== 'none') { // 없는 쪽은 그대로 둔다
  light();
  showChip();
  openDoors();
  addEventListener('click', onEarly, true);
  load();
  addEventListener('popstate', () => { if (site) start(false); else location.reload(); });
}
