// 폰 뒤 두 번 두드리기를 알아듣는 귀(정한모양.md 3차 1번). 화면과 센서를 모르고, 세기(m/s², 중력 뺀 값)와 시각(ms)만 받는다.
// 센서 값은 여기서 세고 버린다. 기기 밖으로 보내거나 저장하지 않는다.
//
// 똑 하나 = 조용하다가 min을 넘는 순간(올라선 때). 탭을 연 직후에는 화면을 그리느라 표본이 100ms 넘게 빌 때가 있어,
// 첫 똑에서 값이 내려간 표본을 못 받고 바로 두 번째 똑을 받는다(12/25 안드로이드 크롬 기록). 그래서 표본이 gapLost보다
// 오래 비었으면 그사이에 내려갔다고 보고, 바탕 세기는 조용한 표본만으로 시간에 맞춰 잰다.
export function knockEar({ min = 2.2, ratio = 3, gapMin = 120, gapMax = 600, rest = 1200, walk = 1.5, ring = 90, push = 150, gapLost = 60 } = {}) {
  let hist = [], first = null, lastSpike = -1e9, quietUntil = -1e9, held = false;
  let prevT = -1e9, prevM = 0, upSince = null;
  return {
    // 손가락이 화면에 닿은 동안, 복도를 미는 동안은 듣지 않는다
    hold(v) { held = !!v; if (held) first = null; },
    quiet(now, ms = rest) { quietUntil = Math.max(quietUntil, now + ms); first = null; },
    feed(m, t) {
      // 걷는지는 1초 평균으로 본다. 탭을 연 직후라 표본이 1초가 안 되면 0.5초로 나눈다(짧은 기록에서 똑 두 번이 평균을 차지했다)
      const avg1 = timeAvg(hist, t, 1000, min, gapLost, Infinity, 500), base = timeAvg(hist, t, 300, min, gapLost, min);
      const lost = t - prevT > gapLost, up = m > min;
      const rise = up && (prevM <= min || lost);
      // 이어진 표본으로 min 위에 머문 시간. 길게 미는 힘이면 똑이 아니다
      if (!up) upSince = null; else if (rise) upSince = t;
      prevT = t; prevM = m;
      hist.push([t, m]);
      while (hist.length > 1 && t - hist[1][0] > 1000) hist.shift();
      if (held || t < quietUntil) return false;
      if (avg1 > walk) { first = null; return false; } // 걷거나 흔드는 중
      if (up && !rise && t - upSince > push) { first = null; return false; }
      if (first !== null && t - first > gapMax) first = null;
      if (!(rise && m > ratio * base && t - lastSpike > ring)) return false;
      lastSpike = t;
      if (first !== null && t - first >= gapMin) { first = null; quietUntil = t + rest; return true; }
      first = t;
      return false;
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
