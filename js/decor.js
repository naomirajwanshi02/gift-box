// Decorations on the front of the box: cross-stitched words and patterns, die-cut stickers, and glitter.
// Every item is a small array so it fits in the link. Positions are on the same 255 x 159 grid as the doodles.
//   ['t', thread, x, y, 'WORD']   a cross-stitched word, centred on x, y
//   ['p', thread, 'h'|'f'|'z'|'r'] a stitched pattern: hearts, flowers, zigzag bands, or a frame
//   ['s', sticker, x, y, turn, size]
//   ['g', glitter, size, x, y, x, y, ...]   a glitter stroke
// Two pictures are painted from them: the colours, and a "shine" map (green = roughness, blue = metal) so glitter
// glints like real metal flakes, stickers look like glossy vinyl, and thread stays soft and matte.

export const THREADS = ['#e0475f', '#ff8fab', '#f5a623', '#2e9e5b', '#3f8cff', '#7a4fd6', '#ffffff', '#2b2530'];
export const GLITTER = ['#f4c542', '#dfe3ec', '#ff8fb8', 'holo', '#7fb8ff', '#b28bff', '#6fd6a6'];
export const STICKERS = ['heart', 'star', 'flower', 'smile', 'cherry', 'rainbow', 'moon', 'cloud', 'bow', 'sparkle'];
export const STICKER_SIZE = [30, 44, 62];
export const GLITTER_R = [5, 9, 14];
export const PATTERNS = [['h', 'Hearts'], ['f', 'Flowers'], ['z', 'Zigzag'], ['r', 'Frame']];
const GW = 255, GH = 159;

// a 5 x 7 stitch alphabet (each row is 5 bits)
const FONT = {
  A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010',
  G: '0e11101711110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f',
  M: '111b1515111111', N: '11111915131111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211',
  S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111',
  Y: '11110a04040404', Z: '1f01020408101f', 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e',
  4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
  '!': '04040404040004', '?': '0e110102040004', '.': '00000000000c0c', ',': '000000000c0408', "'": '0c040800000000', '-': '0000001f000000',
  '&': '0c12140815120d', '♥': '000a1f1f0e0400', '*': '000a1f1f0e0400', ' ': '00000000000000'
};
const rows = ch => { const s = (FONT[ch] || FONT[' ']).replace(/ /g, ''); const r = []; for (let i = 0; i < 7; i++) r.push(parseInt(s.slice(i * 2, i * 2 + 2), 16) || 0); return r; };
export const cleanWord = s => [...(s || '').toUpperCase()].filter(c => FONT[c]).join('').slice(0, 16);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
const shade = (c, k) => { const [r, g, b] = hex(c); return k < 1 ? rgb(r * k, g * k, b * k) : rgb(r + (255 - r) * (k - 1), g + (255 - g) * (k - 1), b + (255 - b) * (k - 1)); };

/* ---------- cross stitch ---------- */
function stitch(ctx, x, y, c, col, shine) {
  const a = c * .16, b = c * .84;
  const two = () => { ctx.beginPath(); ctx.moveTo(x + a, y + a); ctx.lineTo(x + b, y + b); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + b, y + a); ctx.lineTo(x + a, y + b); ctx.stroke(); };
  ctx.lineCap = 'round'; ctx.lineWidth = c * .3;
  if (shine) { ctx.strokeStyle = 'rgb(0,245,0)'; two(); return; }
  ctx.save(); ctx.translate(c * .05, c * .07); ctx.strokeStyle = shade(col, .62); two(); ctx.restore();   // the thread's own shadow
  ctx.strokeStyle = col; two();
  ctx.lineWidth = c * .09; ctx.strokeStyle = 'rgba(255,255,255,.45)';   // a sheen along the top thread
  ctx.beginPath(); ctx.moveTo(x + b - c * .1, y + a + c * .04); ctx.lineTo(x + c * .5, y + c * .46); ctx.stroke();
}
function stitchGrid(ctx, cells, x0, y0, c, k, shine) {   // cells: [[i, j, colour], ...] in stitch units
  for (const [i, j, col] of cells) stitch(ctx, (x0 + i * c) * k, (y0 + j * c) * k, c * k, col, shine);
}
function wordCells(text, col) {
  const out = []; [...text].forEach((ch, n) => rows(ch).forEach((r, j) => { for (let i = 0; i < 5; i++) if (r & (16 >> i)) out.push([n * 6 + i, j, col]); }));
  return out;
}
const MOTIF = {
  h: { m: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'], p: 7 },
  f: { m: ['.X.', 'XYX', '.X.'], p: 5 },
  z: { m: ['X...', '.X.X', '..X.'], p: 4 },
};
function patternCells(id, col) {
  const c = 3.2, out = [];
  if (id === 'r') {   // a stitched frame, with a little heart tucked in each corner
    const nx = Math.floor((GW - 6) / c), ny = Math.floor((GH - 6) / c), x0 = (GW - nx * c) / 2, y0 = (GH - ny * c) / 2;
    for (let i = 0; i < nx; i++) { out.push([i, 0, col]); out.push([i, ny - 1, col]); }
    for (let j = 1; j < ny - 1; j++) { out.push([0, j, col]); out.push([nx - 1, j, col]); }
    return { cells: out, x0, y0, c };
  }
  const M = MOTIF[id], mh = M.m.length, mw = M.m[0].length, n = Math.floor((GW - 8) / (M.p * c));
  const x0 = (GW - ((n - 1) * M.p + mw) * c) / 2, yb = Math.round((GH - 5) / c) - mh;
  for (let t = 0; t < n; t++) M.m.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return; const cc = ch === 'Y' ? '#ffd24a' : col;
    out.push([t * M.p + i, 1 + j, cc]); out.push([t * M.p + i, yb + j, cc]);
  }));
  return { cells: out, x0, y0: 0, c };
}

/* ---------- stickers ---------- */
function shape(ctx, id) {   // drawn in a 100 x 100 box around 0, 0
  const C = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const E = (x, y, rx, ry, rot, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); ctx.fill(); };
  const face = (y, col = '#4a2e26', w = 9) => { E(-w, y, 3.2, 4.6, 0, col); E(w, y, 3.2, 4.6, 0, col); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, y + 5, 5, .2 * Math.PI, .8 * Math.PI); ctx.stroke(); C(-w - 8, y + 6, 4, 'rgba(255,120,140,.45)'); C(w + 8, y + 6, 4, 'rgba(255,120,140,.45)'); };
  if (id === 'heart') {
    ctx.fillStyle = '#ff5d73'; ctx.beginPath(); ctx.moveTo(0, 38); ctx.bezierCurveTo(-62, -4, -32, -58, 0, -24); ctx.bezierCurveTo(32, -58, 62, -4, 0, 38); ctx.fill();
    E(-20, -20, 8, 5, -.6, 'rgba(255,255,255,.55)');
  } else if (id === 'star') {
    ctx.fillStyle = ctx.strokeStyle = '#ffc93c'; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 20 : 44; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 4); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); face(4, '#6b4416', 8);
  } else if (id === 'flower') {
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; C(Math.cos(a) * 24, Math.sin(a) * 24, 19, i % 2 ? '#ffb3d1' : '#ff9ec8'); }
    C(0, 0, 16, '#ffd24a'); C(-5, -5, 4, 'rgba(255,255,255,.6)');
  } else if (id === 'smile') {
    C(0, 0, 43, '#ffd24a'); C(-14, -18, 9, 'rgba(255,255,255,.35)'); face(-4, '#3b2a20', 14);
  } else if (id === 'cherry') {
    ctx.strokeStyle = '#4f9a4a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, 12); ctx.quadraticCurveTo(-10, -26, 6, -40); ctx.stroke(); ctx.beginPath(); ctx.moveTo(18, 14); ctx.quadraticCurveTo(14, -20, 6, -40); ctx.stroke();
    E(20, -38, 14, 7, -.4, '#6cc56a');
    C(-18, 22, 18, '#e8364f'); C(18, 25, 18, '#e8364f'); C(-24, 16, 5, 'rgba(255,255,255,.55)'); C(12, 19, 5, 'rgba(255,255,255,.55)');
  } else if (id === 'rainbow') {
    ['#ff6b6b', '#ffb020', '#ffe066', '#5fd08a', '#5aa9ff'].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 22, 44 - i * 6.5, Math.PI, 0); ctx.stroke(); });
    for (const s of [-1, 1]) { C(s * 38, 26, 10, '#eef4ff'); C(s * 28, 28, 8, '#eef4ff'); C(s * 46, 29, 7, '#eef4ff'); }
  } else if (id === 'moon') {
    ctx.fillStyle = '#ffe38a'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(22, -14, 34, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#6b4a20'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-18, 6, 5, .1 * Math.PI, .9 * Math.PI); ctx.stroke(); C(-24, 16, 4, 'rgba(255,120,140,.5)');
  } else if (id === 'cloud') {
    [[-22, 8, 20], [0, -4, 26], [24, 8, 19], [0, 16, 20]].forEach(([x, y, r]) => C(x, y, r, '#cfe6ff')); face(6, '#2f4a6b', 9);
  } else if (id === 'bow') {
    E(-24, 0, 24, 16, -.35, '#ff8fb8'); E(24, 0, 24, 16, .35, '#ff8fb8');
    ctx.fillStyle = '#ff6fa3'; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-20, 36); ctx.lineTo(-8, 32); ctx.lineTo(0, 40); ctx.lineTo(6, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(20, 36); ctx.lineTo(8, 32); ctx.lineTo(0, 40); ctx.fill();
    C(0, 0, 11, '#ff6fa3'); E(-28, -5, 8, 4, -.4, 'rgba(255,255,255,.5)');
  } else if (id === 'sparkle') {
    const sp = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * .14, y - r * .14, x + r, y); ctx.quadraticCurveTo(x + r * .14, y + r * .14, x, y + r); ctx.quadraticCurveTo(x - r * .14, y + r * .14, x - r, y); ctx.quadraticCurveTo(x - r * .14, y - r * .14, x, y - r); ctx.fill(); };
    sp(-4, 4, 44, '#b28bff'); sp(30, -30, 16, '#7fd8ff');
  }
}
const cache = new Map();
export function stickerImage(id, px, shine) {   // the sticker, cut out with a white border, a soft shadow and a glossy top
  const key = id + '|' + Math.round(px) + '|' + (shine ? 1 : 0); if (cache.has(key)) return cache.get(key);
  const bw = Math.max(2, px * .07), S = Math.ceil(px * 1.12 + bw * 4), mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const A = mk(), a = A.getContext('2d'); a.translate(S / 2, S / 2); a.scale(px / 100, px / 100); shape(a, id);
  const B = mk(), b = B.getContext('2d');
  for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; b.drawImage(A, Math.cos(t) * bw, Math.sin(t) * bw); }
  b.drawImage(A, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = shine ? 'rgb(0,60,0)' : '#ffffff'; b.fillRect(0, 0, S, S);
  if (shine) { cache.set(key, B); return B; }
  const C = mk(), c = C.getContext('2d');
  c.shadowColor = 'rgba(60,30,40,.28)'; c.shadowBlur = bw * 1.6; c.shadowOffsetY = bw * .6; c.drawImage(B, 0, 0); c.shadowColor = 'transparent';
  c.drawImage(A, 0, 0);
  c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, S * .6, S); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  cache.set(key, C); return C;
}

/* ---------- glitter ---------- */
function glitter(ctx, item, gi, k, ky, shine) {
  const [, gc, sz, ...p] = item, r = GLITTER_R[sz] || GLITTER_R[1], base = GLITTER[gc] || GLITTER[0], R = rng(gi * 9973 + (p[0] | 0) * 31 + (p[1] | 0));
  const flake = (cx, cy) => {
    const a = R() * 6.283, d = r * Math.sqrt(R()), x = (cx + Math.cos(a) * d) * k, y = (cy + Math.sin(a) * d) * ky, s = (.55 + R() * .9) * k, tone = R(), hue = R();
    if (shine) { ctx.fillStyle = tone > .25 ? 'rgb(0,35,240)' : 'rgb(0,90,180)'; ctx.fillRect(x - s / 2, y - s / 2, s, s); return; }
    ctx.fillStyle = base === 'holo' ? `hsl(${hue * 360},90%,${62 + tone * 20}%)` : tone > .8 ? '#ffffff' : shade(base, .7 + tone * .55);
    const ca = Math.cos(hue * 3), sa = Math.sin(hue * 3); ctx.setTransform(ca, sa, -sa, ca, x, y); ctx.fillRect(-s / 2, -s / 2, s, s * (.6 + tone * .5)); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (tone > .985) {   // now and then a little four-point twinkle
      const q = s * 2.6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y - q); ctx.lineTo(x + q * .18, y); ctx.lineTo(x, y + q); ctx.lineTo(x - q * .18, y); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - q, y); ctx.lineTo(x, y + q * .18); ctx.lineTo(x + q, y); ctx.lineTo(x, y - q * .18); ctx.fill();
    }
  };
  if (p.length <= 2) { for (let i = 0; i < r * 4; i++) flake(p[0], p[1]); return; }
  for (let i = 2; i < p.length; i += 2) {
    const x1 = p[i - 2], y1 = p[i - 1], x2 = p[i], y2 = p[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(L / 2));
    for (let s = 0; s < n; s++) { const t = (s + R()) / n, cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t; for (let f = 0; f < r * 1.1; f++) flake(cx, cy); }
  }
}

/* ---------- painting it all ---------- */
export function drawDecor(ctx, dc, shine = false, from = 0) {
  if (!dc || !dc.length) return;
  const W = ctx.canvas.width, H = ctx.canvas.height, k = W / GW, ky = H / GH;
  for (let i = from; i < dc.length; i++) { const it = dc[i]; if (it[0] === 'p') { const { cells, x0, y0, c } = patternCells(it[2], THREADS[it[1]] || THREADS[0]); stitchGrid(ctx, cells, x0, y0, c, k, shine); } }
  dc.forEach((it, gi) => {
    if (gi < from) return;
    if (it[0] === 'g') glitter(ctx, it, gi, k, ky, shine);
    else if (it[0] === 't') {
      const w = cleanWord(it[4]); if (!w) return; const c = Math.min(3.6, 236 / (w.length * 6));
      stitchGrid(ctx, wordCells(w, THREADS[it[1]] || THREADS[0]), it[2] - (w.length * 6 - 1) * c / 2, it[3] - 3.5 * c, c, k, shine);
    } else if (it[0] === 's') {
      const img = stickerImage(STICKERS[it[1]] || STICKERS[0], (STICKER_SIZE[it[5]] || STICKER_SIZE[1]) * k, shine);
      ctx.save(); ctx.translate(it[2] * k, it[3] * ky); ctx.rotate((it[4] || 0) / 10); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore();
    }
  });
}
// the shine map behind it all: plain clay-like paint (rough, not metal), then each decoration's own finish
export function paintShine(ctx, dc) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = 'rgb(0,184,0)'; ctx.fillRect(0, 0, W, H); drawDecor(ctx, dc, true);
}
