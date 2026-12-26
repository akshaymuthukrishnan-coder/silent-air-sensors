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
  const hov = (e, text) => {
    const show = v => {
      tip.textContent = text;
      tip.style.display = 'block';
      const r = tip.getBoundingClientRect();
      tip.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, v.clientX + 12)) + 'px';
      tip.style.top = Math.max(6, v.clientY - r.height - 12) + 'px';
    };
    e.addEventListener('pointermove', show);
    e.addEventListener('click', show); // a tap on a phone
    e.addEventListener('pointerleave', v => { if (v.pointerType !== 'touch') hide(); });
    e.dataset.tip = '';
  };
  // On a phone the note stays until the next tap somewhere else, or until the page scrolls.
  document.addEventListener('pointerdown', v => { if (!('tip' in (v.target.dataset || {}))) hide(); });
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
  // Draw district lines and a scale bar. Returns a function that places a station, and the drawing layer.
  const map = (svg, city) => {
    svg.replaceChildren();
    const W = svg.clientWidth, H = svg.clientHeight, G = places.geo[city], [a, b, d, e] = G.b;
    const k = Math.cos((b + e) / 2 * Math.PI / 180), z = Math.min(W / ((d - a) * k), H / (e - b));
    const ox = (W - (d - a) * k * z) / 2, oy = (H - (e - b) * z) / 2;
    const X = v => ox + (v - a) * k * z, Y = v => oy + (e - v) * z, id = 'clip' + ++clip;
    el(el(el(svg, 'defs'), 'clipPath', { id }), 'rect', { width: W, height: H });
    el(svg, 'rect', { width: W, height: H, fill: 'var(--land)' });
    const g = el(svg, 'g', { 'clip-path': `url(#${id})` });
    el(g, 'path', { d: G.l.map(l => l.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('')).join(''),
      fill: 'none', stroke: 'var(--soft)', 'stroke-opacity': .55 });
    const km = [1, 2, 5, 10, 20, 50].filter(v => v / 111 * z < W * .35).pop() || 1;
    el(svg, 'line', { x1: 14, x2: 14 + km / 111 * z, y1: H - 14, y2: H - 14, stroke: 'var(--ink)', 'stroke-width': 2 });
    el(svg, 'text', { x: 14, y: H - 22 }, km + ' km');
    const place = sid => {
      const t = station[sid];
      if (!t || t.x == null) return null;
      const x = X(t.x), y = Y(t.y);
      return x < 0 || x > W || y < 0 || y > H ? null : [x, y];
    };
    return { g, place };
  };
  const press = (e, fn) => {
    e.addEventListener('click', fn);
    e.addEventListener('keydown', v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); fn(); } });
  };
  return { $, el, h, hov, hide, line, runs, nice, mean, station, map, press, keepFocus };
})();
