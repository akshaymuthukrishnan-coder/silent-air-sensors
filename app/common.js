// Shared helpers for the two tabs. Plain JavaScript, no libraries, so the app opens with a double click.
window.APP = (() => {
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (parent, tag, attrs = {}, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    parent.append(e);
    return e;
  };
  const h = (parent, tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    parent.append(e);
    return e;
  };
  const tip = $('tip');
  const hide = () => { tip.style.display = 'none'; };
  const say = (v, text) => {
    tip.textContent = text;
    tip.style.display = 'block';
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, v.clientX + 12)) + 'px';
    tip.style.top = Math.max(6, v.clientY - r.height - 12) + 'px';
  };
  const hov = (e, text) => {
    const show = v => say(v, text);
    e.addEventListener('pointermove', show);
    e.addEventListener('click', show); // a tap on a phone
    e.addEventListener('pointerleave', v => { if (v.pointerType !== 'touch') hide(); });
    e.dataset.tip = '';
  };
  // On a phone the note stays until the next tap somewhere else, or until the page scrolls.
  document.addEventListener('pointerdown', v => { if (!v.target.closest?.('[data-tip]')) hide(); });
  addEventListener('scroll', hide, { passive: true });
  // Redrawing removes the button that has the keyboard focus. This puts the focus on its replacement.
  const keepFocus = (box, draw) => {
    const a = document.activeElement, label = box.contains(a) && (a.getAttribute('aria-label') || a.textContent);
    draw();
    if (label) [...box.querySelectorAll('[tabindex],button')].find(q => (q.getAttribute('aria-label') || q.textContent) === label)?.focus();
  };
  const line = (parent, pts, colour, more = {}) => el(parent, 'path', {
    d: pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(''),
    fill: 'none', stroke: colour, 'stroke-width': 2, 'stroke-linejoin': 'round', ...more });
  // Draw a line that breaks where a value is missing; single points become dots.
  const runs = (parent, values, x, y, colour, more) => {
    let p = [];
    for (let i = 0; i <= values.length; i++) {
      if (i < values.length && values[i] != null) { p.push([x(i), y(values[i])]); continue; }
      if (p.length > 1) line(parent, p, colour, more);
      else if (p.length) el(parent, 'circle', { cx: p[0][0], cy: p[0][1], r: 3, fill: colour });
      p = [];
    }
  };
  const months = 'January February March April May June July August September October November December'.split(' ');
  const nice = d => { const [y, m, q] = d.split('-'); return `${+q} ${months[m - 1]} ${y}`; };
  const mean = a => a.reduce((p, q) => p + q, 0) / a.length;
  const places = window.PLACES;
  const station = Object.fromEntries(places.stations.map(s => [s.id, s]));
  let clip = 0;
  // Zoom buttons and dragging for one map. The view is kept until the city changes.
  const views = new Map();
  const viewOf = (svg, city, redraw) => {
    let v = views.get(svg);
    if (!v) {
      views.set(svg, v = { z: 1, x: 0, y: 0 });
      const box = h(svg.parentNode, 'div', null, 'zoom');
      const set = z => {
        const k = z / v.z;
        v.z = z; v.x *= k; v.y *= k;
        keep(); hide(); v.redraw();
      };
      const keep = () => {
        const mx = svg.clientWidth / 2 * (v.z - 1), my = svg.clientHeight / 2 * (v.z - 1);
        v.x = Math.max(-mx, Math.min(mx, v.x)); v.y = Math.max(-my, Math.min(my, v.y));
        svg.style.cursor = v.z > 1 ? 'grab' : ''; svg.style.touchAction = v.z > 1 ? 'none' : '';
        plus.disabled = v.z >= 4; minus.disabled = v.z <= 1;
      };
      const button = (text, name, fn) => { const b = h(box, 'button', text); b.type = 'button'; b.setAttribute('aria-label', name); b.onclick = fn; return b; };
      const plus = button('+', 'Zoom in', () => set(Math.min(4, v.z * 1.5))), minus = button('−', 'Zoom out', () => set(Math.max(1, v.z / 1.5 < 1.1 ? 1 : v.z / 1.5)));
      v.keep = keep;
      let from = null, moved = false;
      svg.addEventListener('pointerdown', e => { moved = false; if (v.z > 1) from = [e.clientX - v.x, e.clientY - v.y, e.clientX, e.clientY]; });
      svg.addEventListener('pointermove', e => {
        if (!from || (!moved && Math.hypot(e.clientX - from[2], e.clientY - from[3]) < 5)) return;
        if (!moved) svg.setPointerCapture(e.pointerId);
        moved = true;
        v.x = e.clientX - from[0]; v.y = e.clientY - from[1];
        keep(); hide(); v.redraw();
      });
      for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { from = null; });
      svg.addEventListener('click', e => { if (moved) { e.stopPropagation(); moved = false; } }, true); // the end of a drag is not a click
    }
    if (v.city !== city) { v.city = city; v.z = 1; v.x = v.y = 0; }
    v.redraw = redraw;
    v.keep();
    return v;
  };
  // Draw district lines and a scale bar. Returns a function that places a station, and the drawing layer.
  const map = (svg, city, redraw) => {
    const view = viewOf(svg, city, redraw);
    svg.replaceChildren();
    const W = svg.clientWidth, H = svg.clientHeight, G = places.geo[city], [a, b, d, e] = G.b;
    const k = Math.cos((b + e) / 2 * Math.PI / 180), fit = Math.min(W / ((d - a) * k), H / (e - b)), z = fit * view.z;
    const X = v => W / 2 + (v - (a + d) / 2) * k * z + view.x, Y = v => H / 2 + ((b + e) / 2 - v) * z + view.y, id = 'clip' + ++clip;
    el(el(el(svg, 'defs'), 'clipPath', { id }), 'rect', { width: W, height: H });
    const top = el(svg, 'g', { 'clip-path': `url(#${id})` }), g = el(top, 'g');
    el(top, 'path', { d: G.l.map(l => l.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('')).join(''),
      fill: 'none', stroke: 'var(--ink)', 'stroke-opacity': .4, 'stroke-width': .75, 'pointer-events': 'none' });
    const km = [1, 2, 5, 10, 20, 50].filter(v => v / 111 * z < W * .25).pop() || 1;
    el(svg, 'line', { x1: 0, x2: km / 111 * z, y1: H - 1, y2: H - 1, stroke: 'var(--ink)', 'stroke-width': 1.5 });
    el(svg, 'text', { x: 0, y: H - 8, class: 'halo' }, km + ' km');
    const at = sid => { const t = station[sid]; return !t || t.x == null ? null : [X(t.x), Y(t.y)]; };
    // The area nearest to each station, inside an outline drawn 5 km around the outer stations. Returns [station, path] pairs.
    const areas = ids => {
      const pts = ids.map(i => [i, at(i)]).filter(p => p[1]), R = 5 / 111 * z;
      const rim = pts.flatMap(([, [px, py]]) => Array.from({ length: 24 }, (_, a) => [px + R * Math.cos(a * Math.PI / 12), py + R * Math.sin(a * Math.PI / 12)])).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const half = list => { const o = []; for (const p of list) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
      const outline = [...half(rim), ...half([...rim].reverse())]; // convex, so cutting it in half always leaves one piece
      return pts.map(([i, [px, py]]) => {
        let poly = outline;
        for (const [j, [qx, qy]] of pts) {
          const dx = qx - px, dy = qy - py;
          if (j === i || !(dx || dy)) continue;
          const side = p => (p[0] - (px + qx) / 2) * dx + (p[1] - (py + qy) / 2) * dy; // above 0 is nearer to the other station
          const next = [];
          poly.forEach((p, n) => {
            const q = poly[(n + 1) % poly.length], a = side(p), b = side(q);
            if (a <= 0) next.push(p);
            if (a * b < 0) next.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]);
          });
          poly = next;
        }
        return [i, poly.length < 3 ? '' : 'M' + poly.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z'];
      });
    };
    return { g, areas };
  };
  // The smog scale
  const steps = [100, 200, 300, 450, 600];
  const shade = v => `var(--h${steps.filter(q => v >= q).length})`;
  const hatch = (svg, colour, gap = 5) => {
    const id = 'hatch' + ++clip, p = el(el(svg, 'defs'), 'pattern', { id, width: gap, height: gap, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
    el(p, 'line', { x1: 0, x2: 0, y1: 0, y2: gap, stroke: colour, 'stroke-width': 1.5 });
    return `url(#${id})`;
  };
  // One row for each station and one column for each hour. A silent hour stays blank, so the page shows through.
  // rows: { id, v, g, e } with 24 values, 24 letters and 24 estimates
  const field = (svg, rows, { L, R, fill, sel, tell, down, over }) => {
    svg.replaceChildren();
    const W = svg.clientWidth, w = (W - L - R) / 24, rh = rows.length < 12 ? 24 : rows.length > 45 ? 13 : 16, H = rows.length * rh;
    svg.style.height = H + 'px';
    const lines = hatch(svg, 'var(--bg)');
    rows.forEach((r, j) => {
      const y = j * rh;
      if (L > 60) {
        const t = el(svg, 'text', { x: L - 10, y: y + rh / 2 + 4.5, 'text-anchor': 'end', class: r.id === sel ? 'b' : 's', style: `font-size:${Math.min(14, rh - 1)}px` }, station[r.id].n);
        while (t.getComputedTextLength() > L - 12 && t.textContent.length > 4) t.textContent = t.textContent.replace(/….*$/, '').slice(0, -1).trimEnd() + '…';
      }
      // Neighbouring hours in the same step are drawn as one block
      for (let i = 0; i < 24; i++) {
        const v = r.v[i], est = fill && v == null ? r.e[i] : null, c = v != null ? shade(v) : est != null ? shade(est) : null;
        if (c) {
          el(svg, 'rect', { x: L + i * w, y, width: w + .4, height: rh - 1, fill: c });
          if (est != null) el(svg, 'rect', { x: L + i * w, y, width: w, height: rh - 1, fill: lines, opacity: .55 });
        } else if (r.g[i] !== 'L') el(svg, 'circle', { cx: L + (i + .5) * w, cy: y + (rh - 1) / 2, r: 2, fill: 'var(--out)' });
      }
      if (r.id === sel) el(svg, 'rect', { x: L, y: y - 1, width: 24 * w, height: rh + 1, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 });
    });
    svg.dataset.tip = '';
    const cell = v => { const b = svg.getBoundingClientRect(), i = Math.floor((v.clientX - b.left - L) / w), j = Math.floor((v.clientY - b.top) / rh); return rows[j] && i < 24 ? [rows[j], i < 0 ? null : i] : null; };
    svg.onpointermove = v => { const q = cell(v); if (!q) return hide(); say(v, tell(...q)); over?.(q[0].id); };
    svg.onpointerleave = v => { if (v.pointerType !== 'touch') hide(); over?.(null); };
    svg.onclick = v => { const q = cell(v); if (q) { down(...q); say(v, tell(...q)); } };
    return { w, H, rh };
  };
  // Grid lines with their values, and the names of both axes
  const axes = (svg, { L, R, T, B, W, H, y, ticks, unit = '', yName, xName }) => {
    for (const v of ticks) {
      el(svg, 'line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? 'grid' : 'base' });
      el(svg, 'text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 's' }, v.toLocaleString('en') + unit);
    }
    el(svg, 'text', { x: 0, y: 12, class: 's' }, yName);
    el(svg, 'text', { x: (L + W - R) / 2, y: H - 3, 'text-anchor': 'middle', class: 's' }, xName || '');
  };
  const press = (e, fn) => {
    e.addEventListener('click', fn);
    e.addEventListener('keydown', v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); fn(); } });
  };
  return { $, el, h, hov, say, shade, hatch, field, hide, line, runs, nice, mean, station, map, axes, press, keepFocus };
})();
