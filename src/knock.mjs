// 폰 뒤 두 번 두드리기를 알아듣는 귀(정한모양.md 3차 1번). 화면과 센서를 모르고, 세기(m/s², 중력 뺀 값)와 시각(ms)만 받는다.
// 센서 값은 여기서 세고 버린다. 기기 밖으로 보내거나 저장하지 않는다.
//
// 똑 하나 = 조용하다가 min을 넘는 순간(올라선 때). 탭을 연 직후에는 화면을 그리느라 표본이 100ms 넘게 빌 때가 있어,
// 첫 똑에서 값이 내려간 표본을 못 받고 바로 두 번째 똑을 받는다(12/25 안드로이드 크롬 기록). 그래서 표본이 gapLost보다
// 오래 비었으면 그사이에 내려갔다고 보고, 바탕 세기는 조용한 표본만으로 시간에 맞춰 잰다.
// 똑은 짧다. min 위에 머문 표본들이 knockMax보다 길게 걸치면 미는 힘이다. 길게 민 것 가운데 표본이 비면 둘로 갈라져 보이므로(12/26 검수),
// 똑인지는 값이 내려간 뒤(또는 다음 묶음이 올라선 뒤) 그 묶음의 길이를 보고 정한다. 그래서 대답은 두 번째 똑이 끝난 다음 표본에 나온다.
export function knockEar({ min = 2.2, ratio = 3, gapMin = 120, gapMax = 600, rest = 1200, walk = 1.5, still = 0.5, calmMs = 400, calmAfter = 150, settle = 150, ring = 90, knockMax = 100, knockTight = 40, splitQuiet = 100, gapLost = 60 } = {}) {
  let hist = [], first = null, lastSpike = -1e9, quietUntil = -1e9, held = false;
  let prevT = -1e9, prevM = 0, run = null, pend = null; // pend = 두 번째 똑이 끝난 시각. 잠잠한 표본이 와야 대답한다 // run = { start, last, ok } 지금 min 위에 있는 묶음
  // 묶음 하나가 끝났을 때: 짧고 조건에 맞았으면 똑 하나. 두 번째 똑이면 true
  const close = (r, t) => {
    const long = r.last - r.start > (r.tight ? knockTight : knockMax);
    if (long) first = null;
    // 두 조각 사이 빈 시간이 짧으면 한 번 친 것(또는 아주 빨리 두 번)이 늘어난 것이다. 따로 친 두 똑은 사이에 조용한 때가 있다
    const near = r.quietBefore !== undefined && r.quietBefore < splitQuiet;
    if (near) first = null;
    if (!r.ok || held || t < quietUntil || long || near) return false;
    if (first !== null && r.start - first > gapMax) first = null;
    if (first !== null && r.start - first >= gapMin) { first = null; quietUntil = t + rest; return true; }
    first = r.start;
    return false;
  };
  return {
    // 손가락이 화면에 닿은 동안, 복도를 미는 동안은 듣지 않는다
    hold(v) { held = !!v; if (held) { first = null; run = null; pend = null; } },
    quiet(now, ms = rest) { quietUntil = Math.max(quietUntil, now + ms); first = null; run = null; pend = null; },
    feed(m, t) {
      // 걷는지는 1초 평균으로 본다. 탭을 연 직후라 표본이 1초가 안 되면 0.5초로 나눈다(짧은 기록에서 똑 두 번이 평균을 차지했다)
      const avg1 = timeAvg(hist, t, 1000, min, gapLost, Infinity, 500), base = timeAvg(hist, t, 300, min, gapLost, min);
      // 똑 앞의 바탕이 still보다 크면 걷거나 흔드는 중이다. 폰을 두거나 손에 든 채 치면 바탕이 0~0.3이고,
      // 걸을 때는 발걸음 사이에도 0.6~1이 남는다(12/26 검수 표본: 0.5초마다 3.5, 사이 0.8에 608ms 대답). 발걸음만 보면 짧은 똑과 같아 가를 수 없다.
      // 바탕은 최근 calmMs만, 센 표본과 그 뒤 calmAfter ms(똑의 잔울림)는 빼고 잰다. 1초로 재면 걷기 전 조용한 때가 묽혀 실제 주소에서 5판에 2판 대답했다
      const moving = avg1 > walk || calmAvg(hist, t, calmMs, min, calmAfter) > still;
      const lost = t - prevT > gapLost, up = m > min;
      // 표본이 gapLost보다 오래 비었으면 그사이에 내려갔다고 본다(탭을 연 직후 첫 똑의 내려간 표본을 못 받는다)
      let hit = false;
      // 올라선 채 표본이 비고 다시 올라선 채면 똑 두 번일 수도, 민 것이 끊긴 것일 수도 있다. 그때는 두 조각 모두 knockTight 안이어야 똑이다
      // (12/25 기록: 진짜 두 번 친 것은 조각이 11ms·3ms였다)
      const split = !!run && up && lost;
      const quietBefore = split ? t - run.last : undefined;
      if (run && (!up || lost)) { if (split) run.tight = true; if (close(run, t)) pend = t; run = null; }
      // 따로 친 두 똑은 끝나면 잠잠해진다(손에 들면 잔울림이 0.1초쯤). 걸음이 표본 틈으로 두 조각 나 똑 두 번처럼 들어온 것은 끝나도 흔들림이 이어진다
      // (12/26 실제 주소: 3.5 두 조각 뒤 바로 0.8). 그래서 두 번째 똑 뒤 settle ms 안에 still 이하 표본이 와야 대답하고, 또 세지거나 settle이 지나면 버린다
      if (pend !== null) {
        if (m <= still) { hit = true; pend = null; }
        else if (up || t - pend > settle) { pend = null; first = null; }
      }
      if (up && !run) {
        const ok = !held && t >= quietUntil && !moving && m > ratio * base && t - lastSpike > ring;
        if (ok) lastSpike = t;
        run = { start: t, last: t, ok, tight: split, quietBefore };
      } else if (up) run.last = t;
      prevT = t; prevM = m;
      hist.push([t, m]);
      while (hist.length > 1 && t - hist[1][0] > 1000) hist.shift();
      // 걷거나 흔드는 중. 똑 한가운데서는 그 똑이 평균을 키우므로, 걷는지는 올라선 때(run.ok) 보고 끝날 때까지 다시 안 본다
      if (moving && !hit && !run) first = null;
      return hit;
    },
  };
}

// 지금부터 ms 안의 시간 평균. 조용한 표본은 다음 표본까지 이어졌다고 보고, min을 넘는 표본(똑)은 길어도 hold ms까지만 친다.
// 표본이 빈 동안을 빼고 나누면 똑 두 번이 1초 평균을 차지해 걷는 중으로 잘못 보았다. cap을 주면 그보다 센 표본은 아예 뺀다. floor는 나누는 시간의 최소
function timeAvg(hist, t, ms, min, hold, cap = Infinity, floor = 0) {
  let sum = 0, span = 0;
  for (let i = 0; i < hist.length; i++) {
    const [x, v] = hist[i];
    const a = Math.max(x, t - ms), next = i + 1 < hist.length ? hist[i + 1][0] : t;
    const b = v > min ? Math.min(next, x + hold) : next;
    if (b <= a) continue;
    if (v <= cap) { sum += v * (b - a); span += b - a; }
  }
  return span ? sum / Math.max(span, floor) : 0;
}

// 최근 ms 안에서 조용한 표본만의 시간 평균. min을 넘는 표본과 그 뒤 after ms 안의 표본(잔울림)은 뺀다. 남은 시간이 없으면 0
function calmAvg(hist, t, ms, min, after) {
  let sum = 0, span = 0, lastUp = -1e9;
  for (let i = 0; i < hist.length; i++) {
    const [x, v] = hist[i];
    if (v > min) { lastUp = x; continue; }
    const a = Math.max(x, t - ms, lastUp + after), b = i + 1 < hist.length ? hist[i + 1][0] : t;
    if (b > a) { sum += v * (b - a); span += b - a; }
  }
  return span ? sum / span : 0;
}

// 문 두 번 누르기: 같은 것을 ms 안에 다시 누를 때만 true. 다른 것을 누르면 거기서 새로 센다
export const TWICE = 600;
export function pressTwice(ms = TWICE) {
  let id = null, at = 0;
  return (what, t) => {
    const hit = what === id && t - at < ms;
    id = hit ? null : what; at = t;
    return hit;
  };
}
