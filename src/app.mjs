// 브라우저에서 누른 뒤의 일. 처음 화면은 정적 HTML이고, 같은 view 함수로 다시 그린다.
import { todayKST } from './domain.mjs';
import { homeBody, doorBody, doorsFor, doorFor, card, icsText, qHref, doorHref, slip, backBand, alertBand, staleBand, weekLabel, TAP, porch, knockLabel } from './view.mjs';
import { knockEar } from './knock.mjs';

const R = document.documentElement, B = document.body;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem = { get() { try { return localStorage.getItem('light'); } catch (e) { } }, set(v) { try { localStorage.setItem('light', v); } catch (e) { } } };
const isDay = () => R.dataset.t === 'day';
const smooth = () => reduce ? 'auto' : 'smooth';
let site = null;
const today = todayKST();
const FORCE = new URLSearchParams(location.search).get('state'); // 안내 화면을 바로 보는 주소 꼬리: slow, fail, stale, empty

// 기다리기: 기기에만 둔다. {key: {day, s}}
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const waits = () => store('wait') || {};
let backKeys = null, seenWeek = null; // 이번에 열 때 띠에 올린 문, 지난번 본 마지막 주
function syncWait() {
  const W = waits();
  document.querySelectorAll('[data-w]').forEach(b => { const on = !!W[b.dataset.w]; b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '기다리는 중' : '기다리기'; });
}
function drawBack(all = false) {
  const box = document.getElementById('back');
  if (!box || !site) return;
  const W = waits();
  if (!backKeys) backKeys = Object.keys(W);
  const items = backKeys.filter(k => W[k]).map(k => ({ key: k, ...W[k] }));
  box.innerHTML = backBand(site, items, today, seenWeek, all);
  box.querySelector('[data-more]')?.addEventListener('click', () => drawBack(true));
}
function toggleWait(b, d) {
  const W = waits(), on = !W[d.key];
  if (on) W[d.key] = { day: today, s: d.st.s }; else delete W[d.key];
  store('wait', W);
  syncWait(); // 같은 문의 단추가 어디 있든 함께 바뀐다
  drawBack();
}

// 두드리는 소리: 누를 때만 만든다. 파일 없음
let ac = null;
function thud() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ac.currentTime;
    [0, .16].forEach(t => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(110, t0 + t); o.frequency.exponentialRampToValueAtTime(55, t0 + t + .09);
      g.gain.setValueAtTime(.5, t0 + t); g.gain.exponentialRampToValueAtTime(.001, t0 + t + .12);
      o.connect(g).connect(ac.destination); o.start(t0 + t); o.stop(t0 + t + .13);
    });
  } catch (e) { }
}

// 발소리: 낮게 한 번(70→45Hz 0.08초)
function step() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + .08);
    g.gain.setValueAtTime(.45, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .1);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .11);
  } catch (e) { }
}

// 문 두드리기(정한모양.md 4차 2번): 두 번 덜컹, 0.3초 쉬고 맨 아래 주부터 0.32초마다 발자국, 다 찍히면 글
let playT = [], playing = null;
const skipToEnd = () => { playT.forEach(clearTimeout); playT = []; if (playing) { playing.querySelectorAll('.fp').forEach(f => f.classList.add('on')); playing.classList.add('end'); playing = null; } };
function knockPorch(d, el, box, q, no) {
  if (!box) return;
  const cur = box.querySelector('.porch');
  if (playing && cur && cur === playing && cur.dataset.k === d.key) return skipToEnd(); // 찍히는 중 다시 두드리면 끝 그림으로
  skipToEnd();
  if (el && !reduce) { el.classList.remove('knock', 'knock2', 'answer'); void el.offsetWidth; el.classList.add(d.st.s === 'o' ? 'answer' : 'knock2'); }
  ear.quiet(performance.now());
  thud(); navigator.vibrate?.([20, 140, 20]);
  box.innerHTML = porch(site, d, q, today, no);
  const P = box.querySelector('.porch');
  foldFinding(d.key);
  hint(P);
  // 쪽지(AI가 한 말)는 장면 아래에 펼친다
  P.querySelector('[data-said]')?.addEventListener('click', ev => {
    const b = ev.currentTarget, sb = P.querySelector('.saidbox'), on = b.getAttribute('aria-expanded') === 'true';
    if (on) { sb.innerHTML = ''; b.setAttribute('aria-expanded', 'false'); b.textContent = 'AI가 한 말 보기'; return; }
    const sl = slip(site, d, q);
    sb.innerHTML = sl ? sl.html : '<p class="ck" role="status">이 주 답 원문은 받지 못했어요.</p>';
    b.setAttribute('aria-expanded', 'true'); b.textContent = 'AI가 한 말 접기';
  });
  P.querySelector('[data-share]').onclick = async ev => {
    const btn = ev.currentTarget; // await 뒤에는 currentTarget이 비므로 먼저 잡는다
    const url = location.origin + doorHref(site, d, q), t = P.querySelector('h3').textContent;
    try { if (navigator.share) { await navigator.share({ title: `${d.p.name} 문 앞`, text: t, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); } catch (e) { }
    P.querySelector('.copied')?.remove();
    btn.parentNode.insertAdjacentHTML('afterend', '<p class="ck copied" role="status">주소를 복사했어요</p>');
  };
  // 장면 위가 화면 위 8에 오게
  const r = P.getBoundingClientRect();
  if (Math.abs(r.top - 8) > 4) scrollBy({ top: r.top - 8, behavior: smooth() });
  const fps = [...P.querySelectorAll('.fp')];
  if (reduce) { fps.forEach(f => f.classList.add('on')); P.classList.add('end'); return; }
  playing = P;
  const t0 = 560 + 300; // 덜컹 두 번 뒤 0.3초
  fps.forEach((f, i) => playT.push(setTimeout(() => {
    f.classList.add('on'); step();
    if (f.classList.contains('lit')) { P.classList.remove('blink'); void P.offsetWidth; P.classList.add('blink'); }
  }, t0 + 320 * i)));
  playT.push(setTimeout(() => { P.classList.add('end'); playing = null; }, t0 + 320 * fps.length + 60));
}
// 두드린 문이 찾은 것의 문과 같으면 찾은 것의 두 줄 칸을 접는다(같은 칸이 연달아 안 보이게)
function foldFinding(key) { document.querySelectorAll('.find').forEach(f => f.classList.toggle('fold', !!key && f.dataset.k === key)); }
function closePorch() { skipToEnd(); const b = document.getElementById('porch'); if (b) b.innerHTML = ''; foldFinding(null); }
// 한 번 누르기는 고르기와 덜컹, 0.35초 안에 두 번이면 두드리기
function tapper(fn1, fn2) {
  let last = 0;
  return () => { const t = performance.now(); if (t - last < 350) { last = 0; fn2(); } else { last = t; fn1(); } };
}

// 진짜 노크(정한모양.md 3차 1번): 폰 뒤 두 번, PC는 K 두 번. 대답하는 문은 지금 고른 문(밑줄)
const ear = knockEar();
let knockNow = null; // 화면마다 고른 문을 두드리는 함수
let heardSensor = false;
function onMotion(e) {
  const a = e.acceleration;
  if (!a || a.x == null) return; // 중력 뺀 값이 없는 기기는 듣지 않는다
  if (!heardSensor) { heardSensor = true; hint(); }
  const m = Math.hypot(a.x, a.y, a.z || 0);
  if (ear.feed(m, e.timeStamp || performance.now()) && knockNow && !document.hidden) knockNow();
}
const coarse = matchMedia('(pointer:coarse)').matches;
const needAsk = () => typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
let asked = store('motion'); // 'no'면 아이폰에서 거절함
// 두드린 뒤 한 줄(정한모양.md 4차 1번): 센서가 있는 폰은 폰 뒤, 아니면 K 두 번. 아이폰 허락 단추도 이 줄 옆
function hint(P = document.querySelector('.porch')) {
  const t = P?.querySelector('.hint'); if (!t) return;
  const phone = coarse && innerWidth < 900 && asked !== 'no' && (heardSensor || needAsk());
  t.querySelector('span').textContent = phone ? TAP.phone : TAP.pc;
  t.querySelector('[data-ask]')?.remove();
  if (phone && needAsk() && !heardSensor) {
    t.insertAdjacentHTML('beforeend', '<button type="button" class="ask" data-ask>두드려서 묻기 켜기</button>');
    t.querySelector('[data-ask]').onclick = async () => {
      let r = 'denied';
      try { r = await DeviceMotionEvent.requestPermission(); } catch (e) { }
      if (r === 'granted') { addEventListener('devicemotion', onMotion); asked = 'yes'; }
      else { asked = 'no'; store('motion', 'no'); }
      hint();
    };
  }
}
if (typeof DeviceMotionEvent !== 'undefined' && !needAsk()) addEventListener('devicemotion', onMotion);
// 손가락이 닿은 동안, 복도를 미는 동안은 듣지 않는다
addEventListener('touchstart', () => ear.hold(true), { passive: true, capture: true });
addEventListener('touchend', () => { ear.hold(false); ear.quiet(performance.now(), 250); }, { passive: true, capture: true });
addEventListener('touchcancel', () => ear.hold(false), { passive: true, capture: true });
addEventListener('scroll', () => ear.quiet(performance.now(), 300), { passive: true, capture: true });
let lastK = 0;
addEventListener('keydown', e => {
  if (e.key === 'Escape') { // 열린 쪽지는 Esc로 접는다
    const sb = [...document.querySelectorAll('.saidbox')].find(b => b.querySelector('.slip'));
    if (!sb) return;
    const inside = sb.contains(document.activeElement);
    sb.innerHTML = '';
    const b = sb.parentNode.querySelector('[data-said]');
    if (b) { b.setAttribute('aria-expanded', 'false'); b.textContent = 'AI가 한 말 보기'; if (inside) b.focus({ preventScroll: true }); }
    return;
  }
  if (e.key !== 'k' && e.key !== 'K' && e.key !== 'ㅏ') return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest?.('input,textarea,[contenteditable]')) return;
  const t = performance.now();
  if (t - lastK < 600) { lastK = 0; knockNow?.(); } else lastK = t;
});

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
  if (reduce || e.classList.contains('open')) return; // 열린 문은 한 번 누르면 고르기만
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
  box.querySelector('[data-w]')?.addEventListener('click', e => toggleWait(e.currentTarget, d));
  syncWait();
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
  // far: 0 처음, 1 그 문 앞으로, 2 돌아와서 되살림. wait: 복도를 굴리기 전 기다릴 ms(두 번 누르기 받는 동안 복도를 밀지 않는다). now: 옆 굴림을 바로
  let rollT = 0;
  const pick = (i, far, wait = 0, now = false) => {
    const e = N[i]; if (!e) return;
    document.querySelector('.door.sel')?.classList.remove('sel');
    e.classList.add('sel');
    const c = document.getElementById('card');
    c.innerHTML = card(site, L[i], q, today); // 이야기 칸은 움직임을 기다리지 않고 바로 바뀐다
    wire(c, L[i], toOpen);
    c.querySelector('[data-knock]')?.addEventListener('click', () => knockAt(i));
    // 두드리기 단추는 밑줄 그은 문을 따라간다. 다른 문 장면이 떠 있으면 접는다
    const kb = document.querySelector('[data-kb]');
    if (kb) { kb.querySelector('span').textContent = knockLabel(101 + i, L[i].p.name); kb.setAttribute('aria-label', `${101 + i}호 ${L[i].p.name} 문 두드리기`); fitKb(kb, i); }
    const pk = document.querySelector('#porch .porch');
    if (pk && pk.dataset.k !== L[i].key) closePorch();
    if (far !== 0) {
      if (far !== 2) { if (L[i].st.s !== 'o') knock(e); history.replaceState({ k: L[i].key }, ''); }
      const r = e.parentNode, padL = parseFloat(getComputedStyle(r).paddingLeft) || 20;
      const roll = () => r.scrollTo({ left: e.offsetLeft - padL - (far ? 0 : Math.min(e.offsetLeft - padL, 60)), behavior: far === 2 || now ? 'auto' : smooth() });
      clearTimeout(rollT);
      wait ? rollT = setTimeout(roll, wait) : roll();
    }
  };
  const knockAt = i => {
    const c = document.getElementById('card');
    if (!N[i].classList.contains('sel')) pick(i);
    knockPorch(L[i], N[i], document.getElementById('porch'), q, 101 + i);
  };
  // 이름이 길어 한 줄을 넘으면 호수와 두드리기만
  const fitKb = (kb, i) => { const sp = kb.querySelector('span'); sp.textContent = knockLabel(101 + i, L[i].p.name); if (sp.scrollWidth > sp.clientWidth + 1) sp.textContent = `${101 + i}호 두드리기`; };
  const kb = document.querySelector('[data-kb]');
  if (kb) {
    kb.onclick = () => { if (!site || failed) return; knockNow?.(); };
    const refit = () => { const i = N.findIndex(e => e.classList.contains('sel')); if (i >= 0 && kb.isConnected) fitKb(kb, i); };
    document.fonts?.ready.then(refit); onresize = refit; // 글꼴이 늦게 오거나 폭이 바뀌면 다시 잰다
  }
  // 두 번 누르기(정한모양.md 2차 5번): 첫 누르기 뒤 0.4초는 복도를 굴리지 않고, 그 안의 두 번째 누르기는 옆문에 닿아도 처음 누른 문이 받는다
  const TWICE = 400;
  let lastT = 0, lastI = -1;
  N.forEach((e, i) => e.onclick = () => {
    const t = performance.now();
    if (t - lastT < TWICE && lastI >= 0) { const j = lastI; lastT = 0; lastI = -1; knockAt(j); }
    else { lastT = t; lastI = i; pick(i, undefined, TWICE); }
  });
  knockNow = () => { const i = N.findIndex(e => e.classList.contains('sel')); if (i >= 0) knockAt(i); };
  drawBack();
  document.querySelectorAll('.q a').forEach(b => b.onclick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    const i = +b.dataset.qi;
    if (i !== qi) home(i, { render: true, push: true });
  });
  document.querySelectorAll('.q a').forEach(b => b.onkeydown = ev => { if (ev.key === ' ') { ev.preventDefault(); b.click(); } });
  const off = L.findIndex(d => d.st.s === 'x');
  // 안내판 아래 단추: 폰에서는 복도가 한참 위라 복도가 보이게 올린 뒤 그 문 앞에 있게 한다.
  // 복도가 화면 밖이면 옆 굴림은 안 보이니 바로 옮기고(두 부드러운 굴림이 겹치면 안드로이드 크롬과 사파리가 위로 올리기를 멈춘다),
  // 위로 올리기가 멈춘 뒤에도 복도가 제자리가 아니면 그 자리로 마저 올린다.
  document.getElementById('off')?.addEventListener('click', () => {
    const h = document.querySelector('.hall'), r = h.getBoundingClientRect();
    const up = r.top < 0 || r.bottom > innerHeight;
    if (!up) return pick(off, 1);
    pick(off, 1, 0, true);
    requestAnimationFrame(() => {
      h.scrollIntoView({ block: 'start', behavior: smooth() });
      let y = scrollY, still = 0, n = 0;
      const watch = () => {
        still = scrollY === y ? still + 1 : 0; y = scrollY;
        if (still < 8 && ++n < 150) return requestAnimationFrame(watch);
        const t = h.getBoundingClientRect().top;
        if (t < -2 || t > innerHeight / 2) h.scrollIntoView({ block: 'start', behavior: 'auto' });
      };
      requestAnimationFrame(watch);
    });
  });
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
  knockNow = null;
  if (big && d) {
    const no = doorsFor(site, q, today).findIndex(x => x.key === key), go = () => knockPorch(d, big, document.getElementById('porch'), q, no >= 0 ? 101 + no : 0);
    big.onclick = tapper(() => knock(big), go);
    document.querySelector('[data-knock]')?.addEventListener('click', go);
    knockNow = go;
  }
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
    const same = first && v === 'home' && +a1 === r.qi && site.built === today && !FORCE; // 정적 HTML이 오늘 것이면 그대로 쓴다
    home(r.qi, { render: !same });
  } else {
    const same = first && v === 'door' && a1 === r.key && +a2 === r.qi && site.built === today && !FORCE;
    doorPage(r.key, r.qi, !same);
    if (location.hash === '#said' && !same) document.getElementById('said')?.scrollIntoView();
  }
}

// 자료가 오기 전에 누른 것은 기억했다가 오면 바로 한다
const WAITS = '.door, [data-cal], [data-open], #off, [data-kb]';
let early = null;
function onEarly(ev) {
  const e = ev.target.closest?.(WAITS);
  if (!e) return;
  early = e.dataset.k ? `.door[data-k="${CSS.escape(e.dataset.k)}"]` : e.id ? '#' + e.id : e.dataset.kb != null ? '[data-kb]' : e.dataset.cal != null ? '[data-cal]' : '[data-open]';
  if (e.dataset.k) { document.querySelector('.door.sel')?.classList.remove('sel'); e.classList.add('sel'); }
  if (failed) fail();
}
let failed = false, tries = 0, slowT = [];
// 알림 띠는 복도(문 쪽은 큰 문) 바로 아래 한 자리에만 둔다
function band(html) {
  const at = document.getElementById('bandat');
  if (!at) return;
  at.querySelector('#note')?.remove();
  if (html) { at.insertAdjacentHTML('afterbegin', html); at.querySelector('[data-retry]')?.addEventListener('click', load); }
}
const hall = () => document.querySelector('.hall') || document.querySelector('.big');
// 자료를 받는 중이거나 못 받았으면 두드리기 단추는 흐리게, 누를 수 없게
function kbOff(on) { const k = document.querySelector('[data-kb]'); if (k) { k.disabled = on; k.classList.toggle('off', on); } }
function waitLook(on) {
  kbOff(on || failed);
  const h = hall(); if (!h) return;
  h.classList.toggle('wait', on);
  h.querySelector('.say')?.remove();
  if (on) h.insertAdjacentHTML('beforeend', '<p class="say">문을 세우는 중이에요</p>');
}
function fail() {
  failed = true;
  slowT.forEach(clearTimeout); waitLook(false);
  hall()?.classList.add('dim'); kbOff(true);
  band(alertBand(`자료를 못 받았어요. 문은 ${weekLabel(document.body.dataset.week || '') || '지난번'} 그대로예요. 문을 누르는 건 다시 받은 뒤에 돼요.`, { role: 'alert', retry: true }));
}
const base = document.querySelector('link[rel=icon]').getAttribute('href').replace('favicon.svg', '');
async function load() {
  const my = ++tries;
  failed = false; slowT.forEach(clearTimeout);
  hall()?.classList.remove('dim');
  band('');
  // 1.2초 넘으면 문틀만, 4초 넘으면 띠
  slowT = [setTimeout(() => waitLook(true), FORCE === 'slow' ? 0 : 1200), setTimeout(() => band(alertBand('조금 오래 걸려요. 인터넷이 느린 것 같아요.', { retry: true })), FORCE === 'slow' ? 0 : 4000)];
  if (FORCE === 'slow') return;
  let got;
  try {
    if (FORCE === 'fail') throw new Error('state=fail');
    const r = await fetch(`${base}data/site.json`, { cache: tries > 1 ? 'reload' : 'default' });
    if (!r.ok) throw new Error(r.status);
    got = await r.json();
  } catch { if (my === tries) fail(); return; }
  if (my !== tries) return; // 다시 받기를 또 눌렀으면 뒤의 것만 쓴다
  slowT.forEach(clearTimeout); waitLook(false); band(''); kbOff(false);
  site = got;
  if (FORCE === 'empty') { const q = site.questions[route().qi]; q.doors = []; }
  if (FORCE === 'stale') { site.weeks = site.weeks.slice(0, -2); for (const q of site.questions) for (const k in q.ai) q.ai[k] = q.ai[k].slice(0, -2); }
  seenWeek = store('seenWeek'); if (!FORCE) store('seenWeek', site.weeks[site.weeks.length - 1]); // 시험용 꼬리로 본 주는 기억하지 않는다
  removeEventListener('click', onEarly, true);
  start(true);
  if (early) document.querySelector(early)?.click();
}

if (B.dataset.view === '404') light();
else if (B.dataset.view !== 'none') { // 없는 쪽은 그대로 둔다
  light();
  showChip();
  openDoors();
  addEventListener('click', onEarly, true);
  load();
  addEventListener('popstate', () => { if (site) start(false); else location.reload(); });
}
