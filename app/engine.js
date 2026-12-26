// Runs the trained model in the browser. The steps mirror live_model.py, so both give the same answers.
window.ENGINE = (() => {
  const { MODEL, READINGS } = window;
  const code = {};
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => { code[c] = i; });
  const shift = (date, k) => new Date(Date.parse(date + 'T00:00Z') + k * 864e5).toISOString().slice(0, 10);

  // 15-minute readings of every station in the city for the day before, the day and the day after: [station][quarter]
  const unpack = (city, date) => {
    const { stations, days } = READINGS[city];
    const text = [-1, 0, 1].map(k => days[shift(date, k)]);
    return stations.map((_, s) => Float64Array.from({ length: 288 }, (_, q) => {
      const t = text[Math.floor(q / 96)], i = (s * 96 + q % 96) * 2;
      return code[t[i]] * 64 + code[t[i + 1]] || NaN;
    }));
  };
  // Whether the station's gas or humidity sensors reported, hour by hour, for the same three days
  const sensorsOn = (city, date, s) => [-1, 0, 1].flatMap(k => {
    const bits = parseInt(READINGS[city].on[shift(date, k)].slice(s * 6, s * 6 + 6), 16);
    return Array.from({ length: 24 }, (_, i) => bits >> (23 - i) & 1);
  });
  let last = {};
  const cityDay = (city, date) => {
    if (last.key !== city + date) last = { key: city + date, x: unpack(city, date) };
    return last.x;
  };

  // Hourly count, mean, highest, first and last reading for one station, after dropping readings above the limit
  const hourly = (x, limit) => {
    const n = [], mean = [], top = [], first = [], final = [];
    for (let h = 0; h < x.length / 4; h++) {
      let c = 0, sum = 0, t = -Infinity, one = NaN, two = NaN;
      for (let q = h * 4; q < h * 4 + 4; q++) if (x[q] <= limit) { c++; sum += x[q]; t = Math.max(t, x[q]); if (c === 1) one = x[q]; two = x[q]; }
      n.push(c); mean.push(c ? sum / c : NaN); top.push(t); first.push(one); final.push(two);
    }
    return { n, mean, top, first, final };
  };

  const score = (trees, x) => {
    let total = 0;
    for (const [cuts, leaves] of trees) {
      let i = 0;
      while (i >= 0) {
        const [f, cut, left, right, missingLeft] = cuts[i], v = x[f];
        i = (Number.isNaN(v) ? missingLeft : v <= cut) ? left : right;
      }
      total += leaves[-i - 1];
    }
    return total;
  };
  const clip = v => Math.min(5, Math.max(.2, v));

  // Hide readings above the limit at every station, then estimate each incomplete hour of the chosen station's day
  const run = (city, date, station, limit) => {
    const x = cityDay(city, date), me = READINGS[city].stations.indexOf(station);
    const all = x.map(v => hourly(v, limit)), { n, mean, top, first, final } = all[me], truth = hourly(x[me], Infinity).mean;
    const level = n.map((_, h) => {
      let sum = 0, c = 0;
      all.forEach((s, j) => { if (j !== me && s.n[h]) { sum += s.mean[h]; c++; } });
      return c >= 2 ? sum / c : NaN;
    });
    const others = all.filter((_, j) => j !== me), on = sensorsOn(city, date, me);
    const heard = (s, from, to) => { for (let h = from; h <= to; h++) if (s.n[h]) return true; return false; };
    // What the other stations show at hour h: how many report, their highest hourly mean, the share near the limit,
    // and the share that lost readings although they reported shortly before and after
    const around = h => {
      let count = 0, highest = -Infinity, near = 0, active = 0, lost = 0;
      for (const s of others) {
        if (s.n[h]) { count++; highest = Math.max(highest, s.mean[h]); if (s.top[h] > .7 * limit) near++; }
        if (heard(s, h - 6, h - 1) && heard(s, h + 1, h + 6)) { active++; if (s.n[h] < 4) lost++; }
      }
      return { count, highest: count ? Math.fround(highest) : NaN, hot: count > 1 ? Math.fround(near / count) : NaN, cut: active > 1 ? Math.fround(lost / active) : NaN };
    };
    const day = { chance: [], truth: truth.slice(24, 48), left: mean.slice(24, 48).map(v => Number.isNaN(v) ? null : v), best: [], low: [], high: [], line: [] };
    const month = +date.slice(5, 7);
    for (let t = 24; t < 48; t++) {
      if (n[t] === 4) { for (const k of ['best', 'low', 'high', 'line']) day[k].push(mean[t]); continue; }
      let a = t, z = t;
      while (a >= 0 && !n[a]) a--;
      while (z < 72 && !n[z]) z++;
      if (a < 0 || z > 71 || t - a > MODEL.reach || z - t > MODEL.reach) { for (const k of ['best', 'low', 'high', 'line']) day[k].push(null); continue; }
      const w = z > a ? (t - a) / (z - a) : 0, line = mean[a] * (1 - w) + mean[z] * w;
      let near = level[t] * (clip(mean[a] / level[a]) * (1 - w) + clip(mean[z] / level[z]) * w);
      if (Number.isNaN(near)) near = line;
      if (a === z) near = mean[a];
      const nearby = level.slice(a, z + 1).filter(v => !Number.isNaN(v));
      let own = 0, others24 = 0;
      for (let h = t - 24; h <= t + 24; h++) if (n[h] && !Number.isNaN(level[h])) { own += mean[h]; others24 += level[h]; }
      const ratio = own / others24, now = around(t), inside = t - a < MODEL.reach && z - t < MODEL.reach;
      const input = [mean[a], mean[z], top[a], top[z], line, near, level[t], level[a], level[z], nearby.length ? Math.max(...nearby) : NaN,
        final[a], first[z], inside ? mean[a] - mean[a - 1] : NaN, inside ? mean[z] - mean[z + 1] : NaN, now.highest, around(a).highest, ratio * level[t]]
        .map(v => v / limit).concat(t - a, z - t, n[a], n[z], t - 24, month, on[t], now.count, now.cut, now.hot, ratio, z - a);
      // Mix the two estimates by the chance that the lost readings were above the limit
      const { over, high, other, spread } = MODEL.trees, chance = 1 / (1 + Math.exp(-score(over, input)));
      const best = Math.max(1, chance * (near + score(high, input) * limit) + (1 - chance) * (near + score(other, input) * Math.max(near, 20)));
      const wide = MODEL.width * Math.max(0, score(spread, input)) * limit, v = { best, low: Math.max(1, best - wide), high: best + wide };
      if (!n[t]) day.chance.push(chance);
      for (const k of ['best', 'low', 'high']) day[k].push(((n[t] ? mean[t] * n[t] : 0) + v[k] * (4 - n[t])) / 4);
      day.line.push(line);
    }
    const avg = v => v.reduce((p, q) => p + q, 0) / v.length;
    const some = day.left.filter(v => v != null);
    day.hidden = day.left.flatMap((v, i) => v == null ? [i] : []);
    day.part = day.left.flatMap((v, i) => v != null && Math.abs(v - day.truth[i]) > 1e-9 ? [i] : []);
    day.ok = !day.best.includes(null);
    const [a, z] = MODEL.range, best = avg(day.best);
    day.mean = { truth: avg(day.truth), left: some.length ? avg(some) : null, line: avg(day.line), best,
      low: best - a * (best - avg(day.low)), high: best + z * (avg(day.high) - best) };
    return day;
  };
  return { run };
})();
