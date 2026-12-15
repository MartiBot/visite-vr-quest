// Mini lecteur DXF (texte) : LWPOLYLINE, POLYLINE/VERTEX, LINE, unités $INSUNITS.
function parseDXF(text) {
  const lines = text.split(/\r?\n/);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([parseInt(lines[i].trim(), 10), lines[i + 1].trim()]);
  let units = 0, i = 0;
  const ents = [];
  // en-tête
  for (let k = 0; k < pairs.length - 1; k++) {
    if (pairs[k][0] === 9 && pairs[k][1] === '$INSUNITS') { units = parseInt(pairs[k + 1][1], 10); break; }
    if (pairs[k][0] === 2 && pairs[k][1] === 'ENTITIES') break;
  }
  while (i < pairs.length && !(pairs[i][0] === 2 && pairs[i][1] === 'ENTITIES')) i++;
  const bulgePts = (pts, bul, closed) => {
    // remplace les arcs (bulge) par des segments
    const out = [];
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const a = pts[k];
      out.push(a);
      const b = bul[k] || 0;
      if (!b || (k === n - 1 && !closed)) continue;
      const c = pts[(k + 1) % n];
      const th = 4 * Math.atan(b), dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 1e-9) continue;
      const r = L / (2 * Math.sin(th / 2));
      const mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
      const h = r * Math.cos(th / 2);
      const cx = mx - (dy / L) * h, cy = my + (dx / L) * h;
      const a0 = Math.atan2(a[1] - cy, a[0] - cx);
      const seg = Math.max(2, Math.ceil(Math.abs(th) / (Math.PI / 12)));
      for (let s = 1; s < seg; s++) {
        const t = a0 + (th * s) / seg;
        out.push([cx + Math.abs(r) * Math.cos(t) * Math.sign(r), cy + Math.abs(r) * Math.sin(t) * Math.sign(r)]);
      }
    }
    return out;
  };
  let cur = null, poly = null;
  const flush = () => {
    if (!cur) return;
    if (cur.t === 'LWPOLYLINE' && cur.p.length > 1) ents.push({ l: cur.l, c: !!(cur.f & 1), p: bulgePts(cur.p, cur.b, !!(cur.f & 1)) });
    if (cur.t === 'LINE') ents.push({ l: cur.l, c: false, p: [[cur.x1, cur.y1], [cur.x2, cur.y2]] });
    if (cur.t === 'POLYLINE') poly = { l: cur.l, f: cur.f, p: [], b: [] };
    if (cur.t === 'VERTEX' && poly) { poly.p.push([cur.x1, cur.y1]); poly.b.push(cur.bb || 0); }
    if (cur.t === 'SEQEND' && poly) {
      if (poly.p.length > 1 && !(poly.f & 16) && !(poly.f & 64)) ents.push({ l: poly.l, c: !!(poly.f & 1), p: bulgePts(poly.p, poly.b, !!(poly.f & 1)) });
      poly = null;
    }
    cur = null;
  };
  for (i++; i < pairs.length; i++) {
    const [g, v] = pairs[i];
    if (g === 0) {
      flush();
      if (v === 'ENDSEC') break;
      cur = { t: v, l: '0', f: 0, p: [], b: [] };
      continue;
    }
    if (!cur) continue;
    if (g === 8) cur.l = v;
    else if (g === 70) cur.f = parseInt(v, 10);
    else if (cur.t === 'LWPOLYLINE') {
      if (g === 10) { cur.p.push([parseFloat(v), 0]); cur.b.push(0); }
      else if (g === 20) cur.p[cur.p.length - 1][1] = parseFloat(v);
      else if (g === 42) cur.b[cur.b.length - 1] = parseFloat(v);
    } else {
      if (g === 10) cur.x1 = parseFloat(v);
      else if (g === 20) cur.y1 = parseFloat(v);
      else if (g === 11) cur.x2 = parseFloat(v);
      else if (g === 21) cur.y2 = parseFloat(v);
      else if (g === 42) cur.bb = parseFloat(v);
    }
  }
  flush();
  const scale = { 1: 0.0254, 2: 0.3048, 4: 0.001, 5: 0.01, 6: 1 }[units] || 0.01;
  return { units, scale, ents };
}
if (typeof module !== 'undefined') module.exports = { parseDXF };
