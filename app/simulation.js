// Simulation tab. Part 1 replays a real night. Part 2 hides real readings, estimates them, then reveals them.
{
  const { $, el, h, hov, hide, runs, nice, mean, station, map, press, keepFocus } = APP;
  const num = v => Math.round(v).toLocaleString('en');
  const hh = i => String(i % 24).padStart(2, '0') + ':00';

  // ---------- Part 1: replay ----------
  const steps = [100, 200, 300, 450, 600];
  const shade = v => `var(--h${steps.filter(q => v >= q).length})`;
  let R, hour = 0, timer = null;
  const at = (r, i) => r.v[i] ?? r.e[i];
  const avg = (get, i) => { const a = R.r.map(r => get(r, i)).filter(v => v != null); return a.length ? mean(a) : null; };

  const drawReplay = () => {
    const M = map($('rmap'), R.c);
    for (const r of R.r) {
      const p = M.place(r.s);
      if (!p) continue;
      const [cx, cy] = p, g = r.g[hour], v = r.v[hour];
      if (g === '.') el(M.g, 'circle', { cx, cy, r: 9, fill: shade(v), stroke: 'var(--ink)', 'stroke-width': 1 });
      else if (g === 'L') {
        el(M.g, 'circle', { cx, cy, r: 12, fill: 'var(--over)' });
        el(M.g, 'path', { d: `M${cx - 4.5} ${cy - 4.5}l9 9m0 -9l-9 9`, stroke: 'var(--bg)', 'stroke-width': 2.5 });
      } else el(M.g, 'circle', { cx, cy, r: 7, fill: 'var(--land)', stroke: 'var(--out)', 'stroke-width': 2 });
      const est = r.e[hour];
      hov(el(M.g, 'circle', { cx, cy, r: 15, fill: 'transparent' }), `${station[r.s].n}: ` +
        (g === '.' ? `${v} µg/m³` : g === 'L' ? 'silent, probably over the limit' : 'silent for another reason') +
        (g !== '.' && est != null ? `. Estimate ${est}` : ''));
    }
    const s = $('rline'); s.replaceChildren();
    const W = s.clientWidth, H = s.clientHeight, L = 42, T = 12, B = 26, x = i => L + i * (W - L - 14) / 23, y = v => H - B - v / 1200 * (H - T - B);
    for (const v of [0, 250, 500, 750, 1000]) {
      el(s, 'line', { x1: L, x2: W - 14, y1: y(v), y2: y(v), stroke: 'var(--line)' });
      el(s, 'text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 's' }, v);
    }
    for (const i of [0, 6, 12, 18]) el(s, 'text', { x: x(i), y: H - 7, 'text-anchor': i ? 'middle' : 'start', class: 's' }, hh(i + R.h));
    const upto = get => Array.from({ length: 24 }, (_, i) => i <= hour ? avg(get, i) : null);
    const seen = upto((r, i) => r.v[i]), est = upto(at);
    if ($('others').checked) for (const m of R.m) runs(s, m.v.map((v, i) => i <= hour ? v : null), x, y, 'var(--dust)', m.n.startsWith('US') ? { 'stroke-width': 3 } : { 'stroke-width': 1.75, 'stroke-dasharray': '5 4' });
    runs(s, est, x, y, 'var(--over)', { 'stroke-width': 3 });
    runs(s, seen, x, y, 'var(--ink)', { 'stroke-width': 2.5 });
    el(s, 'line', { x1: x(hour), x2: x(hour), y1: T, y2: H - B, stroke: 'var(--soft)', 'stroke-dasharray': '3 3' });
    for (let i = 0; i <= hour; i++) hov(el(s, 'rect', { x: x(i) - (W - L) / 48, y: T, width: (W - L) / 24, height: H - T - B, fill: 'transparent' }),
      `${hh(i + R.h)}: reported ${Math.round(seen[i])}, with estimates ${Math.round(est[i])}` +
      ($('others').checked ? R.m.filter(m => m.v[i] != null).map(m => `. ${m.n}: ${m.v[i]}`).join('') : ''));
    const over = R.r.filter(r => r.g[hour] === 'L').length, other = R.r.filter(r => !'.L'.includes(r.g[hour])).length;
    $('clock').textContent = hh(hour + R.h) + (hour + R.h >= 24 ? ', next day' : '');
    $('rseen').textContent = num(seen[hour]);
    $('rest').textContent = num(est[hour]);
    const many = (k, one, more) => `${k} ${k === 1 ? one : more}`;
    $('rcount').textContent = over + other === 0 ? `All ${R.r.length} stations are reporting.`
      : (over ? `${over} of ${R.r.length} stations ${over === 1 ? 'is' : 'are'} silent and probably over the limit.` : `None of the ${R.r.length} stations is silent because of the limit.`) +
        (other ? ` ${many(other, 'is silent for another reason', 'are silent for other reasons')}.` : '');
    const n = hour + 1;
    $('rsum').textContent = `Average of the ${n === 1 ? 'first hour' : `first ${n} hours`}: ${Math.round(mean(seen.slice(0, n)))} as reported, ${Math.round(mean(est.slice(0, n)))} with estimates.`;
    $('others').parentNode.hidden = $('osay').hidden = !R.m.length;
    $('osay').textContent = !$('others').checked ? '' : R.t === 'Winter smog'
      ? 'The US Embassy runs its own monitor in Delhi. Around noon, when up to 14 stations were silent, it reached about 1,000. Our line comes closer to it than the reported average does. The cheaper citizen sensor read much lower that day, so sensors like it cannot settle the question.'
      : 'On average, these monitors read lower than our line during the silent hours. Each shows one spot, fireworks smoke differs from street to street, and cheap sensors can read low in very thick smoke. ' + (R.d === '2026-11-08'
        ? 'Readings that Delhi\'s pollution committee released later point the other way: at the 11 silent stations named in the news, they are even higher than our estimates.'
        : 'So they neither confirm our estimates nor rule them out.');
    $('hour').value = hour;
    $('hour').setAttribute('aria-valuetext', $('clock').textContent);
  };
  const stop = () => { clearInterval(timer); timer = null; $('play').textContent = hour >= 23 ? 'Play again' : 'Play'; };
  const play = () => {
    if (timer) return stop();
    if (hour >= 23) hour = 0;
    $('play').textContent = 'Pause';
    drawReplay();
    timer = setInterval(() => { hour++; if (hour >= 23) stop(); drawReplay(); }, 1000);
  };
  window.REPLAYS.forEach((r, i) => { h($('episode'), 'option', `${r.c}, ${nice(r.d)} (${r.t})`).value = i; });
  $('episode').onchange = () => { R = window.REPLAYS[$('episode').value]; hour = 0; stop(); drawReplay(); };
  $('play').onclick = play;
  $('others').onchange = drawReplay;
  $('hour').oninput = () => { hour = +$('hour').value; stop(); drawReplay(); };
  R = window.REPLAYS[0];

  // ---------- Part 2: hide, estimate, reveal ----------
  const TESTS = window.TESTS, SCORES = window.SCORES, ENGINE = window.ENGINE;
  let limit = 400, stage = 0, T, tried = 0, won = 0, counted = new Set();
  // Everything here is worked out by the model in engine.js at the moment it is needed.
  const category = v => ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very poor', 'Severe'][[30, 60, 90, 120, 250].filter(q => v > q).length];
  const view = (t, c) => ENGINE.run(t.c, t.d, t.s, c);
  const eligible = t => { const v = view(t, limit); return v.hidden.length > 0 && v.hidden.length <= 8 && v.ok; };
  const by = (key, list) => [...new Set(list.map(t => t[key]))];
  const fill = (select, items, value) => {
    select.replaceChildren();
    for (const [v, text] of items) h(select, 'option', text).value = v;
    select.value = value;
  };
  const dayList = () => TESTS.filter(t => t.c === T.c && t.d === T.d);

  const choose = t => {
    T = t; stage = 0; hide();
    fill($('tcity'), by('c', TESTS).sort().map(c => [c, c]), T.c);
    fill($('tdate'), by('d', TESTS.filter(q => q.c === T.c)).sort().reverse().map(d => [d, nice(d)]), T.d);
    fill($('tstation'), dayList().map(q => [q.s, station[q.s].n]).sort((a, b) => a[1] < b[1] ? -1 : 1), T.s);
    drawTest();
  };
  const random = () => {
    let t;
    for (let i = 0; i < 2000 && !(t && eligible(t)); i++) t = TESTS[Math.floor(Math.random() * TESTS.length)];
    choose(t);
  };

  const drawTest = () => {
    const start = performance.now(), V = view(T, limit), took = performance.now() - start;
    const n = V.hidden.length, S = SCORES.reduce((p, q) => Math.abs(q.limit - limit) < Math.abs(p.limit - limit) ? q : p);
    const changed = [...V.hidden, ...V.part], show = V.ok ? stage : 0, round = v => v == null ? null : Math.round(v);
    const M = map($('tmap'), T.c);
    for (const t of dayList().sort((a, b) => (a === T) - (b === T))) {
      const p = M.place(t.s);
      if (!p) continue;
      const k = view(t, limit).hidden.length, [cx, cy] = p;
      if (t === T) el(M.g, 'circle', { cx, cy, r: 14, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.5 });
      el(M.g, 'circle', { cx, cy, r: 8, fill: k ? 'var(--over)' : 'var(--ink)', stroke: 'var(--land)', 'stroke-width': 2 });
      const q = el(M.g, 'circle', { cx, cy, r: 16, fill: 'transparent', class: 'dot', tabindex: 0, role: 'button', 'aria-label': station[t.s].n });
      hov(q, `${station[t.s].n}: ${k} hour${k === 1 ? '' : 's'} hidden at this limit`);
      press(q, () => keepFocus($('tmap'), () => choose(t)));
    }
    const s = $('tline'); s.replaceChildren();
    const W = s.clientWidth, H = s.clientHeight, L = 42, R0 = 8, Y0 = 20, B = 26, w = (W - L - R0) / 24;
    const x = i => L + (i + .5) * w, y = v => H - B - Math.min(v, 1000) / 1000 * (H - Y0 - B);
    for (const v of [0, 250, 500, 750, 1000]) {
      el(s, 'line', { x1: L, x2: W - R0, y1: y(v), y2: y(v), stroke: 'var(--line)' });
      el(s, 'text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 's' }, v);
    }
    for (const i of V.hidden) el(s, 'rect', { x: L + i * w, y: Y0, width: w - 1, height: H - Y0 - B, fill: 'var(--over)', 'fill-opacity': .18 });
    for (const i of [0, 6, 12, 18]) el(s, 'text', { x: x(i), y: H - 7, 'text-anchor': 'middle', class: 's' }, hh(i));
    el(s, 'line', { x1: L, x2: W - R0, y1: y(limit), y2: y(limit), stroke: 'var(--over)', 'stroke-dasharray': '5 4' });
    // around(values): only the changed hours and the hour on each side, so the added line joins the record
    const near = i => changed.some(q => Math.abs(q - i) <= 1), around = a => a.map((v, i) => near(i) ? v : null);
    if (show > 0) {
      for (const i of changed) el(s, 'rect', { x: L + i * w + 1, y: y(V.high[i]), width: w - 2, height: Math.max(2, y(V.low[i]) - y(V.high[i])),
        fill: 'var(--over)', 'fill-opacity': .32, rx: 2 });
    }
    if (show > 1) runs(s, around(V.truth), x, y, 'var(--dust)', { 'stroke-width': 3 });
    if (show > 0) {
      runs(s, around(V.best), x, y, 'var(--over)', { 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
      for (const i of changed) el(s, 'circle', { cx: x(i), cy: y(V.best[i]), r: V.hidden.includes(i) ? 4 : 2.5, fill: 'var(--over)' });
    }
    runs(s, V.left, x, y, 'var(--ink)');
    // put the label on the side with fewer readings near the limit
    const busy = a => a.reduce((q, i) => q + (V.hidden.includes(i) || Math.abs((V.left[i] ?? 0) - limit) < 90), 0);
    const left = busy([18, 19, 20, 21, 22, 23]) > busy([0, 1, 2, 3, 4, 5]);
    el(s, 'text', { x: left ? L + 4 : W - R0, y: y(limit) - 6, 'text-anchor': left ? 'start' : 'end', 'font-weight': 600, stroke: 'var(--bg)', 'stroke-width': 4, 'paint-order': 'stroke' }, `Limit ${limit}`);
    for (let i = 0; i < 24; i++) hov(el(s, 'rect', { x: L + i * w, y: Y0, width: w, height: H - Y0 - B, fill: 'transparent' }),
      `${hh(i)}: ` + (V.hidden.includes(i) ? 'hidden' : V.part.includes(i) ? `${round(V.left[i])} from the 15-minute readings left` : `${round(V.left[i])} µg/m³`) +
      (show > 0 && changed.includes(i) ? `. Model ${round(V.best[i])}, likely ${round(V.low[i])} to ${round(V.high[i])}` : '') +
      (show > 1 && changed.includes(i) ? `. Real ${round(V.truth[i])}` : ''));

    $('tname').textContent = `${station[T.s].n}, ${T.c}, ${nice(T.d)}`;
    $('tnext').textContent = ['Estimate the hidden hours', 'Reveal the real readings', 'Try a random day'][stage];
    const box = $('tbars'), r = Math.round, m = V.mean; box.replaceChildren();
    const rows = [['Average of the readings left', m.left, 'var(--out)']];
    if (n && show > 0) rows.push(['Straight line across the gap', m.line, 'var(--out)'], [`Our model, likely ${r(m.low)} to ${r(m.high)}`, m.best, 'var(--over)']);
    if (n && show > 1) rows.push(['Real average', m.truth, 'var(--dust)']);
    const top = Math.max(400, ...rows.map(q => q[1] || 0), n && show > 0 ? m.high : 0); // never hints at the real average before the reveal
    for (const [text, v, colour] of rows) {
      const b = h(box, 'div', null, 'bar'), off = v == null ? 0 : v - m.truth;
      h(b, 'em', text + (n && show > 1 && text !== 'Real average' && v != null ? ` (${Math.abs(off).toFixed(1)} too ${off < 0 ? 'low' : 'high'})` : ''));
      if (v == null) { h(b, 'small', 'No readings left'); continue; }
      const track = h(b, 'div', null, 'track'), fillBar = h(track, 'i');
      fillBar.style.cssText = `width:${100 * v / top}%;background:${colour}`;
      if (colour === 'var(--over)') h(track, 'u').style.cssText = `left:${100 * m.low / top}%;width:${100 * (m.high - m.low) / top}%`;
      h(b, 'b', r(v));
      h(b, 'small', category(v), 'cat');
    }
    let say;
    const eM = Math.abs(m.best - m.truth), eI = Math.abs(m.left - m.truth), eL = Math.abs(m.line - m.truth);
    if (!n) say = `No full hour is lost at a limit of ${limit} on this day. Choose a lower limit or another station.`;
    else if (!V.ok) say = `${n} hours are hidden, and there is no reading within 24 hours on one side of the gap. The model gives no estimate here.`;
    else if (stage === 0) say = `${n} hour${n === 1 ? ' is' : 's are'} hidden. The model sees only what is left here and at the other stations, which have the same limit.`;
    else if (stage === 1) say = `Your browser worked this out just now, in ${Math.max(1, r(took))} ms. The dashed line is the estimate and the shaded blocks are the likely range. The model gives a ${r(100 * mean(V.chance))}% chance that the missing hours were over the limit.`;
    else say = (eM < eI ? `The model got closer than ignoring the gap (error ${eM.toFixed(1)}, not ${eI.toFixed(1)}).` : `The model did worse than ignoring the gap here (error ${eM.toFixed(1)}, not ${eI.toFixed(1)}).`) +
      (eM < eL ? '' : ' A straight line was closer this time.') +
      (m.truth >= m.low && m.truth <= m.high ? ' The real average is inside the likely range.' : ' The real average is outside the likely range.') +
      (category(m.left) === category(m.truth) ? '' : ` Without the hidden hours, this day looks "${category(m.left)}". It was really "${category(m.truth)}", and the model says "${category(m.best)}".`) +
      ` The average error at a limit of ${S.limit} is ${S.model.toFixed(1)}.`;
    if (n > 8 && V.ok) say += ' More than 8 hours are hidden, so no official average would exist. Days like this are outside our tests.';
    $('tsay').textContent = say;
    $('tnext').disabled = !n || !V.ok;
    if (n && n <= 8 && show === 2) {
      const key = T.s + T.d + limit;
      if (!counted.has(key)) { counted.add(key); tried++; if (eM < eI) won++; }
    }
    $('tally').textContent = tried ? `Your tries: the model beat ignoring the gap in ${won} of ${tried}.` : '';
    $('limit').value = limit;
    $('limitnow').textContent = limit;
  };
  $('limit').oninput = () => { limit = +$('limit').value; stage = 0; drawTest(); };
  for (const s of SCORES) {
    const t = h($('scores'), 'tr');
    for (const v of [s.limit, s.days.toLocaleString('en'), s.ignore.toFixed(1), s.line.toFixed(1), s.model.toFixed(1), Math.abs(s.bias).toFixed(1), Math.round(s.inside) + '%', Math.round(s.worse) + '%', Math.round(s.worse_line) + '%']) h(t, 'td', v);
  }
  $('tcity').onchange = () => { const a = TESTS.filter(t => t.c === $('tcity').value); choose(a.findLast(eligible) || a.at(-1)); };
  $('tdate').onchange = () => { const a = TESTS.filter(t => t.c === T.c && t.d === $('tdate').value); choose(a.find(eligible) || a[0]); };
  $('tstation').onchange = () => choose(dayList().find(t => t.s === $('tstation').value));
  $('trandom').onclick = random;
  $('tnext').onclick = () => { if (stage < 2) { stage++; drawTest(); } else random(); };
  // Open on a typical Delhi day: at least 4 hidden hours at 400, and an error close to the median of those days.
  T = TESTS.find(t => t.d === '2025-01-09' && t.s === 'site_1428');
  APP.simulation = { draw: () => { drawReplay(); drawTest(); }, stop: () => { if (timer) stop(); } };
  choose(T);
}
