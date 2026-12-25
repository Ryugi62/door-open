// 폰 뒤 두 번 두드리기를 알아듣는 귀(정한모양.md 3차 1번). 화면과 센서를 모르고, 세기(m/s², 중력 뺀 값)와 시각(ms)만 받는다.
// 센서 값은 여기서 세고 버린다. 기기 밖으로 보내거나 저장하지 않는다.
export function knockEar({ min = 2.2, ratio = 3, gapMin = 120, gapMax = 600, rest = 1200, walk = 1.5, ring = 90 } = {}) {
  let hist = [], first = null, lastSpike = -1e9, quietUntil = -1e9, held = false;
  return {
    // 손가락이 화면에 닿은 동안, 복도를 미는 동안은 듣지 않는다
    hold(v) { held = !!v; if (held) first = null; },
    quiet(now, ms = rest) { quietUntil = Math.max(quietUntil, now + ms); first = null; },
    feed(m, t) {
      let s3 = 0, n3 = 0, s1 = 0;
      for (const [x, v] of hist) { s1 += v; if (t - x <= 300) { s3 += v; n3++; } }
      const avg1 = hist.length ? s1 / hist.length : 0, base = n3 ? s3 / n3 : 0;
      hist.push([t, m]);
      while (hist.length && t - hist[0][0] > 1000) hist.shift();
      if (held || t < quietUntil) return false;
      if (avg1 > walk) { first = null; return false; } // 걷거나 흔드는 중
      if (first !== null && t - first > gapMax) first = null;
      if (!(m > min && m > ratio * base && t - lastSpike > ring)) return false;
      lastSpike = t;
      if (first !== null && t - first >= gapMin) { first = null; quietUntil = t + rest; return true; }
      first = t;
      return false;
    },
  };
}
