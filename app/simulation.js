// Simulation tab. Part 1 replays a real night. Part 2 hides real readings, estimates them, then reveals them.
{
  const { $, el, h, hov, shade, hatch, field, line, hide, runs, nice, mean, station, map, axes, press, keepFocus } = APP;
  const num = v => Math.round(v).toLocaleString('en');
  const hh = i => String(i % 24).padStart(2, '0') + ':00';

  // ---------- Part 1: replay ----------
  let R, hour = 12, timer = null, speed = 1, lit = null;
  const at = (r, i) => r.v[i] ?? r.e[i];
  const avg = (get, i) => { const a = R.r.map(r => get(r, i)).filter(v => v != null); return a.length ? mean(a) : null; };
  const lost = r => r.g.split('L').length;
  const tell = (r, i) => station[r.s].n + (i == null ? '' : `, ${hh(i + R.h)}: ` + (r.g[i] === '.' ? `${r.v[i]} µg/m³` : r.g[i] === 'L' ? 'silent, probably over the limit' : 'silent for another reason') +
    (r.g[i] !== '.' && r.e[i] != null ? `. Estimate ${r.e[i]}` : ''));

  // The map: the area around each station takes the colour of its reading. Silent areas stay blank.
  const drawReplayMap = () => {
    const M = map($('rmap'), R.c, drawReplayMap), rows = Object.fromEntries(R.r.map(r => [r.s, r])), fill = $('fill').checked, lines = hatch($('rmap'), 'var(--bg)');
    const all = M.areas(R.r.map(r => r.s));
    for (const [id, d] of all) {
      const r = rows[id], v = r.v[hour], e = fill && v == null ? r.e[hour] : null, p = el(M.g, 'path', { d, fill: v != null ? shade(v) : e != null ? shade(e) : 'var(--bg)', stroke: v != null || e != null ? 'var(--bg)' : 'var(--out)', 'stroke-width': v != null || e != null ? 1 : .75 });
      if (e != null) el(M.g, 'path', { d, fill: lines, opacity: .55, 'pointer-events': 'none' });
      hov(p, tell(r, hour));
    }
    const on = all.find(q => q[0] === lit);
    if (on) el(M.g, 'path', { d: on[1], fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.5, 'pointer-events': 'none' });
  };
  // The three strips in the introduction: one real sensor before, during and after the model's work
  const drawSteps = () => {
    const day = window.REPLAYS.find(q => q.d === '2025-10-20'), r = day.r.find(q => station[q.s].n === 'ITO');
    for (const id of ['s1', 's2', 's3']) {
      const s = $(id), w = s.clientWidth / 24, H = 40, gap = r.g.indexOf('L'); s.replaceChildren();
      const lines = hatch(s, 'var(--bg)');
      for (let i = 0; i < 24; i++) {
        const e = id === 's3' && r.v[i] == null ? r.e[i] : null, v = id === 's1' && i >= gap ? null : r.v[i] ?? e;
        if (v != null) el(s, 'rect', { x: i * w, y: 0, width: w - 1, height: H, fill: shade(v) });
        if (e != null) el(s, 'rect', { x: i * w, y: 0, width: w - 1, height: H, fill: lines, opacity: .55 });
      }
      for (const i of [0, 6, 12, 18]) el(s, 'text', { x: i * w, y: H + 19, class: 's' }, hh(i + day.h));
    }
  };
  // The part of the picture that does not depend on the hour. A veil over the later hours moves with the replay.
  let G, seen, est;
  const drawStage = () => {
    const s = $('rline'), W = s.clientWidth, wide = W > 640, L = wide ? 150 : 0, Rt = wide ? 132 : 0, H = s.clientHeight, T = 24, w = (W - L - Rt) / 24;
    const x = i => L + (i + .5) * w, y = v => H - v / 1200 * (H - T);
    for (const [k, v] of [['--L', L], ['--R', Rt], ['--w', w]]) $('plot').style.setProperty(k, v + 'px');
    s.replaceChildren();
    for (const v of [250, 500, 750, 1000]) {
      el(s, 'line', { x1: L, x2: W - Rt, y1: y(v), y2: y(v), class: 'grid' });
      el(s, 'text', { x: wide ? L - 10 : 0, y: y(v) + (wide ? 5 : -4), 'text-anchor': wide ? 'end' : 'start', class: 's halo' }, v.toLocaleString('en'));
    }
    el(s, 'text', { x: L, y: 14, class: 'b' }, 'Average of all stations, µg/m³');
    const all = get => Array.from({ length: 24 }, (_, i) => avg(get, i));
    seen = all((r, i) => r.v[i]); est = all(at);
    // The space between the two lines is what the official average misses
    for (let i = 0; i < 23; i++) el(s, 'path', { d: `M${x(i)} ${y(seen[i])}L${x(i + 1)} ${y(seen[i + 1])}V${y(est[i + 1])}L${x(i)} ${y(est[i])}Z`, fill: 'var(--over)', 'fill-opacity': .16 });
    const mons = $('others').checked ? R.m : [];
    for (const m of mons) runs(s, m.v, x, y, 'var(--dust)', m.n.startsWith('US') ? { 'stroke-width': 2 } : { 'stroke-width': 1.25, 'stroke-dasharray': '4 3' });
    runs(s, est, x, y, 'var(--over)', { 'stroke-width': 2.5 });
    runs(s, seen, x, y, 'var(--ink)', { 'stroke-width': 2.5 });
    const f = $('field'), rows = [...R.r].sort((p, q) => lost(q) - lost(p) || mean(q.v.filter(v => v != null)) - mean(p.v.filter(v => v != null))).map(r => ({ id: r.s, ...r }));
    const F = field(f, rows, { L, R: Rt, fill: $('fill').checked, tell, down: (r, i) => { if (i != null) { stop(); hour = i; drawReplay(); } },
      over: id => { if (lit !== id) { lit = id; drawReplayMap(); } } });
    const veil = [[s, H], [f, F.H]].map(([p, height]) => el(p, 'rect', { y: 0, height, fill: 'var(--veil)', 'pointer-events': 'none' }));
    if (wide && !$('fill').checked) { // say what a hole is
      ['A white hole is', 'an hour when the', 'sensor gave no', 'PM2.5 reading.'].forEach((t, k) => el(f, 'text', { x: W - Rt + 14, y: 12 + k * 18, class: k ? '' : 'b' }, k || document.documentElement.dataset.theme === 'light' ? t : 'A dark hole is'));
    }
    for (let i = 0; i < 24; i++) hov(el(s, 'rect', { x: x(i) - w / 2, y: T, width: w, height: H - T, class: 'hit' }),
      `${hh(i + R.h)}: reported ${Math.round(seen[i])}, with estimates ${Math.round(est[i])}` + mons.filter(m => m.v[i] != null).map(m => `. ${m.n}: ${m.v[i]}`).join(''));
    G = { s, W, L, Rt, w, x, y, wide, veil, mons, marks: el(s, 'g', { 'pointer-events': 'none' }) };
  };
  const drawReplay = () => {
    const { W, Rt, w, x, y, wide, veil, mons, marks } = G, from = x(hour) + w / 2;
    for (const v of veil) { v.setAttribute('x', from); v.setAttribute('width', Math.max(0, W - Rt - from)); }
    marks.replaceChildren();
    const tags = [['With our estimates', est[hour], 'var(--over)', 1], ['As reported', seen[hour], 'var(--ink)', 1]];
    for (const m of mons) if (m.v[hour] != null && (m.n.startsWith('US') || !tags.some(t => t[0] === 'Citizen sensors'))) tags.push([m.n.startsWith('US') ? 'US Embassy' : 'Citizen sensors', m.v[hour], 'var(--dust)', 0]);
    for (const [, v, fill, big] of tags) if (big) el(marks, 'circle', { cx: x(hour), cy: y(v), r: 4, fill });
    if (wide) { // names at the line ends, moved apart where they would touch
      const a = tags.map(([t, v, fill]) => ({ t, fill, y: y(v) + 5 })).sort((p, q) => p.y - q.y);
      for (let k = 1; k < a.length; k++) a[k].y = Math.max(a[k].y, a[k - 1].y + 17);
      const low = y(0) - 4 - (a.at(-1)?.y ?? 0);
      if (low < 0) for (let k = a.length - 1, cap = y(0) - 4; k >= 0; k--, cap -= 17) a[k].y = Math.min(a[k].y, cap);
      for (const q of a) el(marks, 'text', { x: from + 8, y: q.y, class: 'b halo', style: `fill:${q.fill}` }, q.t);
    }
    drawReplayMap();
    const over = R.r.filter(r => r.g[hour] === 'L').length, other = R.r.filter(r => !'.L'.includes(r.g[hour])).length;
    $('clock').textContent = hh(hour + R.h);
    $('cday').textContent = nice(new Date(Date.parse(R.d + 'T00:00Z') + (hour + R.h >= 24 ? 864e5 : 0)).toISOString().slice(0, 10));
    const gap = Math.round(est[hour]) - Math.round(seen[hour]);
    $('rgap').textContent = gap ? `The estimate is ${num(Math.abs(gap))} ${gap > 0 ? 'higher' : 'lower'}.` : 'The two are the same.';
    $('rseen').textContent = num(seen[hour]);
    $('rest').textContent = num(est[hour]);
    const many = (k, one, more) => `${k} ${k === 1 ? one : more}`;
    $('rcount').textContent = over + other === 0 ? `All ${R.r.length} stations are reporting.`
      : (over ? `${over} of ${R.r.length} stations ${over === 1 ? 'is' : 'are'} silent and probably over the limit.` : `None of the ${R.r.length} stations is silent because of the limit.`) +
        (other ? ` ${many(other, 'is silent for another reason', 'are silent for other reasons')}.` : '');
    const n = hour + 1;
    $('rsum').textContent = `Average of the ${n === 1 ? 'first hour' : `first ${n} hours`}: ${Math.round(mean(seen.slice(0, n)))} as reported, ${Math.round(mean(est.slice(0, n)))} with estimates.`;
    $('others').parentNode.hidden = $('osay').hidden = !R.m.length;
    for (const e of $('okey').querySelectorAll('.mon')) e.hidden = !R.m.length || !$('others').checked;
    $('osay').textContent = !$('others').checked ? '' : R.t === 'Winter smog'
      ? 'The US Embassy runs its own monitor in Delhi. Around noon, when up to 14 stations were silent, it reached about 1,000. Our line comes closer to it than the reported average does. The cheaper citizen sensor read much lower that day, so sensors like it cannot settle the question.'
      : 'On average, these monitors read lower than our line during the silent hours. Each shows one spot, fireworks smoke differs from street to street, and cheap sensors can read low in very thick smoke. ' + (R.d === '2026-11-08'
        ? 'Readings that Delhi\'s pollution committee released later point the other way: at the 11 silent stations named in the news, they are even higher than our estimates.'
        : 'So they neither confirm our estimates nor rule them out.');
    $('hour').value = hour;
    $('hour').setAttribute('aria-valuetext', `${$('clock').textContent}, ${$('cday').textContent}`);
  };
  const stop = () => { clearInterval(timer); timer = null; $('play').textContent = hour >= 23 ? 'Play again' : 'Play'; $('play').classList.remove('on'); };
  const tick = () => setInterval(() => { hour++; if (hour >= 23) stop(); drawReplay(); }, 1000 / speed);
  const play = () => {
    if (timer) return stop();
    if (hour >= 23) hour = 0;
    $('play').textContent = 'Pause';
    $('play').classList.add('on');
    drawReplay();
    timer = tick();
  };
  window.REPLAYS.forEach((r, i) => { h($('episode'), 'option', `${r.c}, ${nice(r.d)} (${r.t})`).value = i; });
  $('episode').onchange = () => { R = window.REPLAYS[$('episode').value]; hour = 0; lit = null; stop(); drawTicks(); drawStage(); drawReplay(); };
  $('play').onclick = play;
  // A new speed takes over at once and keeps the hour
  for (const b of $('speed').children) b.onclick = () => {
    speed = +b.dataset.speed;
    for (const q of $('speed').children) q.setAttribute('aria-pressed', q === b);
    if (timer) { clearInterval(timer); timer = tick(); }
  };
  const drawTicks = () => {
    $('ticks').replaceChildren();
    for (const i of [0, 6, 12, 18, 23]) h($('ticks'), 'span', hh(i + R.h)).style.left = 100 * (i + .5) / 24 + '%';
  };
  $('others').onchange = $('fill').onchange = () => { drawStage(); drawReplay(); };
  $('hour').oninput = () => { hour = +$('hour').value; stop(); drawReplay(); };
  R = window.REPLAYS[0];
  drawTicks();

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

  let hiddenHours = []; // how many hours each station of this date loses at this limit, kept while the map is dragged
  const drawTestMap = () => {
    const M = map($('tmap'), T.c, drawTestMap);
    const by = new Map(hiddenHours.map(q => [q[0].s, q])), all = M.areas([...by.keys()]).sort((p, q) => (p[0] === T.s) - (q[0] === T.s));
    for (const [id, d] of all) {
      const [t, k] = by.get(id), on = t === T;
      const q = el(M.g, 'path', { d, fill: k ? 'var(--over)' : 'var(--ink)', 'fill-opacity': k ? .85 : .16, stroke: on ? 'var(--ink)' : 'var(--ground)', 'stroke-width': on ? 3.5 : 1, class: 'dot', tabindex: 0, role: 'button', 'aria-label': station[t.s].n });
      hov(q, `${station[t.s].n}: ${k} hour${k === 1 ? '' : 's'} hidden at this limit`);
      press(q, () => keepFocus($('tmap'), () => choose(t)));
    }
  };

  const drawTest = () => {
    const start = performance.now(), V = view(T, limit), took = performance.now() - start;
    const n = V.hidden.length, S = SCORES.reduce((p, q) => Math.abs(q.limit - limit) < Math.abs(p.limit - limit) ? q : p);
    const changed = [...V.hidden, ...V.part], show = V.ok ? stage : 0, round = v => v == null ? null : Math.round(v);
    hiddenHours = dayList().sort((a, b) => (a === T) - (b === T)).map(t => [t, view(t, limit).hidden.length]);
    drawTestMap();
    const s = $('tline'); s.replaceChildren();
    const W = s.clientWidth, H = s.clientHeight, L = 44, R0 = 0, Y0 = 50, B = 28, w = (W - L - R0) / 24;
    const x = i => L + (i + .5) * w, y = v => H - B - Math.min(v, 1000) / 1000 * (H - Y0 - B);
    axes(s, { L, R: R0, T: Y0, B, W, H, y, ticks: [0, 250, 500, 750, 1000], yName: 'PM2.5, µg/m³' });
    { // the names of the lines that are on the chart now, each in its own colour
      const k = el(s, 'text', { x: 0, y: 34, class: 'b' });
      for (const [t, c] of [['Readings left', 'ink'], ...(show > 0 ? [[W < 480 ? 'Model, likely range' : 'Model estimate and likely range', 'over']] : []), ...(show > 1 ? [['Real readings', 'dust']] : [])]) el(k, 'tspan', { style: `fill:var(--${c})`, dx: k.childNodes.length ? 14 : 0 }, t);
    }
    const lines = hatch(s, 'var(--over)', 7);
    for (const i of V.hidden) el(s, 'rect', { x: L + i * w, y: Y0, width: w + .3, height: H - Y0 - B, fill: lines, opacity: .3 });
    for (const i of [0, 6, 12, 18]) el(s, 'text', { x: x(i), y: H - B + 18, 'text-anchor': 'middle', class: 's' }, hh(i));
    el(s, 'line', { x1: L, x2: W - R0, y1: y(limit), y2: y(limit), stroke: 'var(--over)', 'stroke-width': 1.5 });
    // around(values): only the changed hours and the hour on each side, so the added line joins the record
    const near = i => changed.some(q => Math.abs(q - i) <= 1), around = a => a.map((v, i) => near(i) ? v : null);
    if (show > 0) {
      for (const i of changed) el(s, 'rect', { x: L + i * w, y: y(V.high[i]), width: w + .3, height: Math.max(2, y(V.low[i]) - y(V.high[i])),
        fill: 'var(--over)', 'fill-opacity': .26 });
    }
    if (show > 1) runs(s, around(V.truth), x, y, 'var(--dust)', { 'stroke-width': 3 });
    if (show > 0) {
      runs(s, around(V.best), x, y, 'var(--over)', { 'stroke-width': 3 });
      for (const i of changed) el(s, 'circle', { cx: x(i), cy: y(V.best[i]), r: V.hidden.includes(i) ? 3.5 : 2, fill: 'var(--over)' });
    }
    runs(s, V.left, x, y, 'var(--ink)', { 'stroke-width': 2.5 });
    // put the label on the side with fewer readings near the limit
    const busy = a => a.reduce((q, i) => q + (V.hidden.includes(i) || Math.abs((V.left[i] ?? 0) - limit) < 90), 0);
    const left = busy([18, 19, 20, 21, 22, 23]) > busy([0, 1, 2, 3, 4, 5]);
    el(s, 'text', { x: left ? L + 4 : W - R0, y: y(limit) - 6, 'text-anchor': left ? 'start' : 'end', class: 'b halo', style: 'fill:var(--over)' }, `Limit ${limit}`);
    for (let i = 0; i < 24; i++) hov(el(s, 'rect', { x: L + i * w, y: Y0, width: w, height: H - Y0 - B, class: 'hit' }),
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
    else if (stage === 1) say = `Your browser worked this out just now, in ${Math.max(1, r(took))} ms. The red line is the estimate and the shaded blocks are the likely range. The model gives a ${r(100 * mean(V.chance))}% chance that the missing hours were over the limit.`;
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
  // Error of the three methods at each limit, from the same numbers as the table
  const drawErr = () => {
    const s = $('err'), W = s.clientWidth, H = s.clientHeight, R0 = 104, B = 30, T0 = 26, x = i => 6 + i * (W - R0 - 12) / 4, y = v => H - B - v / 55 * (H - B - T0); s.replaceChildren();
    el(s, 'text', { x: 0, y: 14, class: 'b' }, 'Average error, µg/m³, at each sensor limit');
    el(s, 'line', { x1: 0, x2: W - R0, y1: y(0), y2: y(0), class: 'base' });
    SCORES.forEach((q, i) => el(s, 'text', { x: x(i), y: H - 8, class: 's', 'text-anchor': i ? 'middle' : 'start' }, q.limit));
    for (const [key, t, c, wide] of [['ignore', 'Gap ignored', 'var(--ink)', 2], ['line', 'Straight line', 'var(--out)', 2], ['model', 'Our model', 'var(--over)', 3.5]]) {
      line(s, SCORES.map((q, i) => [x(i), y(q[key])]), c, { 'stroke-width': wide });
      SCORES.forEach((q, i) => { el(s, 'circle', { cx: x(i), cy: y(q[key]), r: 3.5, fill: c }); el(s, 'text', { x: x(i), y: y(q[key]) - 9, 'text-anchor': i ? 'middle' : 'start', class: 's' }, q[key].toFixed(1)); });
      el(s, 'text', { x: x(4) + 12, y: y(SCORES[4][key]) + 5, class: 'b', style: `fill:${c}` }, t);
    }
  };
  for (const s of SCORES) {
    const t = h($('scores'), 'tr');
    for (const v of [s.limit, s.days.toLocaleString('en'), s.ignore.toFixed(1), s.line.toFixed(1), s.model.toFixed(1), Math.abs(s.bias).toFixed(1), Math.round(s.inside) + '%', Math.round(s.worse) + '%', Math.round(s.worse_line) + '%']) h(t, 'td', v);
    t.children[4].className = 'm';
  }
  $('tcity').onchange = () => { const a = TESTS.filter(t => t.c === $('tcity').value); choose(a.findLast(eligible) || a.at(-1)); };
  $('tdate').onchange = () => { const a = TESTS.filter(t => t.c === T.c && t.d === $('tdate').value); choose(a.find(eligible) || a[0]); };
  $('tstation').onchange = () => choose(dayList().find(t => t.s === $('tstation').value));
  $('trandom').onclick = random;
  $('tnext').onclick = () => { if (stage < 2) { stage++; drawTest(); } else random(); };
  // Open on a typical Delhi day: at least 4 hidden hours at 400, and an error close to the median of those days.
  T = TESTS.find(t => t.d === '2025-01-09' && t.s === 'site_1428');
  APP.simulation = { draw: () => { drawSteps(); drawStage(); drawReplay(); drawErr(); drawTest(); }, stop: () => { if (timer) stop(); } };
  choose(T);
}
