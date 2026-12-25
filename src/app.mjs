// 브라우저에서 누른 뒤의 일. 처음 화면은 정적 HTML이고, 같은 view 함수로 다시 그린다.
import { todayKST } from './domain.mjs';
import { homeBody, doorBody, doorsFor, card, icsText, qHref } from './view.mjs';

const R = document.documentElement, B = document.body;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem = { get() { try { return localStorage.getItem('light'); } catch (e) { } }, set(v) { try { localStorage.setItem('light', v); } catch (e) { } } };
const isDay = () => R.dataset.t === 'day';
const smooth = () => reduce ? 'auto' : 'smooth';
let site = null;
const today = todayKST();

function light() {
  const s = document.querySelector('.sw');
  if (s) s.onclick = () => {
    const day = !isDay();
    day ? R.dataset.t = 'day' : delete R.dataset.t;
    s.setAttribute('aria-checked', String(day));
    mem.set(day ? 'day' : 'night');
  };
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
    if (push) history.pushState(null, '', qHref(site, q));
  }
  light();
  const L = doorsFor(site, q, today), N = [...document.querySelectorAll('.door')];
  const nOpen = L.filter(d => d.st.s === 'o').length;
  const toOpen = () => {
    if (nOpen) { pick(0, 1); document.querySelector('.hall').scrollIntoView({ block: 'center', behavior: smooth() }); }
    else { const f = document.getElementById('free'); f.open = true; f.scrollIntoView({ block: 'center', behavior: smooth() }); }
  };
  const pick = (i, far) => {
    const e = N[i]; if (!e) return;
    document.querySelector('.door.sel')?.classList.remove('sel');
    e.classList.add('sel');
    const c = document.getElementById('card');
    c.innerHTML = card(site, L[i], q, today); // 이야기 칸은 움직임을 기다리지 않고 바로 바뀐다
    wire(c, L[i], toOpen);
    if (far !== 0) {
      if (L[i].st.s !== 'o') knock(e);
      const r = e.parentNode, padL = parseFloat(getComputedStyle(r).paddingLeft) || 20;
      r.scrollTo({ left: e.offsetLeft - padL - (far ? 0 : Math.min(e.offsetLeft - padL, 60)), behavior: smooth() });
    }
  };
  N.forEach((e, i) => e.onclick = () => pick(i));
  document.querySelectorAll('.q a').forEach(b => b.onclick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    const i = +b.dataset.qi;
    if (i !== qi) home(i, { render: true, push: true });
  });
  const off = L.findIndex(d => d.st.s === 'x');
  document.getElementById('off')?.addEventListener('click', () => pick(off, 1));
  pick(0, 0);
  openDoors();
}

function doorPage(key, qi, render) {
  if (render) { B.innerHTML = doorBody(site, key, qi, today, isDay()); B.dataset.view = `door:${key}:${qi}`; }
  light();
  const q = site.questions[qi];
  const d = doorsFor(site, q, today).find(x => x.key === key);
  const bar = document.getElementById('bar');
  if (d && bar) wire(bar, d, () => document.getElementById('alt').scrollIntoView({ behavior: smooth() }));
  const big = document.querySelector('.big .door');
  if (big && d) big.onclick = () => { if (d.st.s !== 'o') knock(big); };
  document.querySelectorAll('[data-q]').forEach(a => a.onclick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    history.pushState(null, '', a.href);
    doorPage(key, site.questions.findIndex(x => x.key === a.dataset.q), true);
    scrollTo(0, 0);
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
    const qi = find(want) >= 0 ? find(want) : find(site.programs[dm[1]].home);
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
  }
}

light();
openDoors();
const base = document.querySelector('link[rel=icon]').getAttribute('href').replace('favicon.svg', '');
fetch(`${base}data/site.json`).then(r => r.json()).then(s => { site = s; start(true); }).catch(() => { });
addEventListener('popstate', () => { if (site) start(false); else location.reload(); });
