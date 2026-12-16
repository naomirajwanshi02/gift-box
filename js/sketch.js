// Draw anything, get a soft puffy 3D toy. The drawing's outline becomes the toy's shape, then it is "inflated" like a balloon.
import * as THREE from 'three';
import { PEN, PEN_W } from './scene.js';

export const FILLS = ['#fff1e2', '#ffd9a8', '#ffb5c4', '#bfe6f5', '#cbe6b0', '#e3d0f6', '#ffe38a', '#d9d9de'];
const N = 192;          // the shape is worked out on a 192 x 192 grid
const TEX = 512;        // and the picture on it is kept sharper than that

export function drawSketch(ctx, strokes, size) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const k = size / 255;
  for (const s of strokes) {
    const [c, w, ...p] = s; ctx.strokeStyle = ctx.fillStyle = PEN[c] || PEN[0]; ctx.lineWidth = (PEN_W[w] || 6) * k * 1.5;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) i ? ctx.lineTo(p[i] * k, p[i + 1] * k) : ctx.moveTo(p[i] * k, p[i + 1] * k);
    if (p.length <= 2) { ctx.arc(p[0] * k, p[1] * k, ctx.lineWidth / 2, 0, 7); ctx.fill(); } else ctx.stroke();
  }
}

export function buildSketchCharacter(strokes, fill = FILLS[0]) {
  const root = new THREE.Group(), pivot = new THREE.Group(); root.add(pivot);
  const rig = { type: 'sketch', g: root, pivot };
  root.userData.rig = rig;
  if (!strokes || !strokes.length) return root;

  // 1. the picture itself (strokes only), and the same drawn small to find the outline
  const big = document.createElement('canvas'); big.width = big.height = TEX; const bx = big.getContext('2d'); drawSketch(bx, strokes, TEX);
  const sm = document.createElement('canvas'); sm.width = sm.height = N; const sx = sm.getContext('2d'); sx.drawImage(big, 0, 0, N, N);
  const a = sx.getImageData(0, 0, N, N).data; const ink = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) ink[i] = a[i * 4 + 3] > 40 ? 1 : 0;

  // 2. close small gaps in the line, then flood from the outside: whatever the flood can't reach is inside the toy
  const dil = new Uint8Array(N * N), R = 3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ink[y * N + x]) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && dx * dx + dy * dy <= R * R) dil[Y * N + X] = 1; }
  const out = new Uint8Array(N * N), q = [];
  const push = i => { if (!out[i] && !dil[i]) { out[i] = 1; q.push(i); } };
  for (let i = 0; i < N; i++) { push(i); push((N - 1) * N + i); push(i * N); push(i * N + N - 1); }
  while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0; if (x > 0) push(i - 1); if (x < N - 1) push(i + 1); if (y > 0) push(i - N); if (y < N - 1) push(i + N); }
  const S = new Uint8Array(N * N); let minX = N, minY = N, maxX = 0, maxY = 0, count = 0;
  for (let i = 0; i < N * N; i++) { S[i] = (!out[i] || ink[i]) ? 1 : 0; if (S[i]) { const x = i % N, y = (i / N) | 0; count++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; } }
  if (count < 30) return root;

  // 3. how far each inside point is from the edge (this is what makes the middle puff up more than the rim)
  const D = new Float32Array(N * N).fill(1e4);
  for (let i = 0; i < N * N; i++) if (!S[i]) D[i] = 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? 0 : D[y * N + x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!S[i]) continue; D[i] = Math.min(D[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!S[i]) continue; D[i] = Math.min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
  let maxD = 1; for (let i = 0; i < N * N; i++) if (D[i] > maxD) maxD = D[i];
  const Rr = Math.max(4, maxD * .92);
  const Z = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) if (S[i]) { const d = Math.min(1, Math.max(0, (D[i] - 1) / Rr)); Z[i] = Rr * .78 * Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d))); }
  for (let pass = 0; pass < 3; pass++) {   // smooth it so it looks soft, not stepped
    const Z2 = Z.slice();
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (S[i] && D[i] > 1) Z2[i] = (Z[i] * 4 + Z[i - 1] + Z[i + 1] + Z[i - N] + Z[i + N]) / 8; }
    Z.set(Z2);
  }

  // 4. the picture: lines on top of a soft body colour
  const tex = document.createElement('canvas'); tex.width = tex.height = TEX; const tx = tex.getContext('2d');
  const body = document.createElement('canvas'); body.width = body.height = N; const bc = body.getContext('2d'); const bd = bc.createImageData(N, N);
  const fc = new THREE.Color(fill);
  for (let i = 0; i < N * N; i++) { bd.data[i * 4] = fc.r * 255; bd.data[i * 4 + 1] = fc.g * 255; bd.data[i * 4 + 2] = fc.b * 255; bd.data[i * 4 + 3] = S[i] ? 255 : 0; }
  bc.putImageData(bd, 0, 0); tx.imageSmoothingEnabled = true; tx.drawImage(body, 0, 0, TEX, TEX); tx.drawImage(big, 0, 0);
  const map = new THREE.CanvasTexture(tex); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;

  // 5. build the front and the back of the balloon
  const w = maxX - minX + 1, h = maxY - minY + 1, sc = Math.min(2.9 / h, 2.7 / w), cx = (minX + maxX) / 2;
  const idx = new Int32Array(N * N).fill(-1), pos = [], uv = [], nIn = []; let n = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S[y * N + x]) { idx[y * N + x] = n++; }
  const zs = Z;
  for (let side = 0; side < 2; side++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S[y * N + x]) {
    const z = zs[y * N + x] * sc * (side ? -1 : 1);
    pos.push((x - cx) * sc, (maxY - y) * sc, z); uv.push((x + .5) / N, 1 - (y + .5) / N);
  }
  const ind = [];
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
    const a0 = idx[y * N + x], b0 = idx[y * N + x + 1], c0 = idx[(y + 1) * N + x], d0 = idx[(y + 1) * N + x + 1];
    if (a0 < 0 || b0 < 0 || c0 < 0 || d0 < 0) continue;
    ind.push(a0, c0, b0, b0, c0, d0);                       // front
    ind.push(a0 + n, b0 + n, c0 + n, b0 + n, d0 + n, c0 + n);   // back, facing the other way
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ind); geo.computeVertexNormals();
  const col = new THREE.Color(fill);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .74, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true; pivot.add(m);
  return root;
}

export function animateSketch(rig, t, talk) {
  const br = Math.sin(t * 2.2) * .02, p = rig.pivot;
  const bounce = talk > .05 ? Math.abs(Math.sin(t * 10)) * talk * .07 : 0;
  p.scale.set(1 - br - bounce * .5, 1 + br * 1.6 + bounce, 1 - br);
  p.rotation.z = Math.sin(t * 1.3) * .04 + (talk > .05 ? Math.sin(t * 6) * .05 * talk : 0);
  p.rotation.y = Math.sin(t * .8) * .22;
}
