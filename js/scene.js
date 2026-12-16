// The gift box scene: a soft clay box, a lid on a spring, a character that pops out, and floating beads for each season.
import * as THREE from 'three';
import { drawDecor, paintShine } from './decor.js';
import { CHARS, SMALL, spriteUrl, setUploader, buildCharacter, blobShadow, animateCharacter, makeEnv, clay, FINISH, finishMat, addFur } from './chars.js';
import { buildSketchCharacter, animateSketch } from './sketch.js';

export const PEN = ['#2b2530', '#ffffff', '#ff5d73', '#ffb020', '#35c28a', '#3f8cff', '#8f5cff'];
export const PEN_W = [3, 6, 11];

// every season: sky colours, box and ribbon choices, what floats in the air, and the little pattern on the box
export const THEMES = [
  { id: 'every', name: 'Everyday', bg: ['#fff3e6', '#f9d3e3'], boxes: ['#ffa99b', '#a6d2f7', '#ffd685', '#a6dcbd', '#cbb7f7'], ribbons: ['#e0766a', '#f3a9c2', '#7ea6e0', '#6fbd8f'], fx: 'sparkle', fxCol: ['#ffffff', '#ffd6e5', '#ffd86b', '#ff9a8a'], pat: 'dots', ink: '#2b2530' },
  { id: 'diwali', name: 'Diwali', bg: ['#3a1146', '#f08a3c'], boxes: ['#b3123f', '#f5a623', '#7a1fa2', '#e8590c', '#0b7a75'], ribbons: ['#ffd24a', '#ffffff', '#ffb020', '#ff5d73'], fx: 'sparkle', fxCol: ['#ffd24a', '#ffb020', '#ff9a3c', '#fff1b0'], pat: 'diya', ink: '#fff6dd' },
  { id: 'xmas', name: 'Christmas', bg: ['#123d2f', '#c43b3b'], boxes: ['#e8483d', '#2e9e5b', '#ffffff', '#2f7fc4', '#f4b73b'], ribbons: ['#f2a93b', '#ffffff', '#e8483d', '#2e9e5b'], fx: 'snow', fxCol: ['#ffffff', '#e6f3ff', '#ffd86b'], pat: 'flake', ink: '#ffffff' },
  { id: 'newyear', name: 'New Year', bg: ['#0d1033', '#5a3a9c'], boxes: ['#1b2a6b', '#f4c542', '#2b2530', '#ff5d9e', '#35c2d4'], ribbons: ['#f4c542', '#ffffff', '#ff5d9e', '#35c2d4'], fx: 'confetti', fxCol: ['#f4c542', '#ff5d9e', '#35c2d4', '#ffffff', '#8f5cff'], pat: 'star', ink: '#f4c542' },
];
export const themeOf = id => THEMES.find(t => t.id === id) || THEMES[0];

const FW = 512, FH = 320;   // the drawing on the front of the box (same ratio for the drawing pad)
const BEV = .13, H = 1.5 + 2 * BEV;   // how soft the box edges are, and how tall the box is
function roundedShape(w, r) {
  const s = new THREE.Shape(), h = w / 2;
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h); return s;
}
function softBox(w, depth, color, bevel, radius, style = 'clay') {
  const geo = new THREE.ExtrudeGeometry(roundedShape(w, radius), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 9, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, finishMat(style, color)); m.castShadow = style !== 'glass'; m.receiveShadow = true;
  if (style === 'fluffy') addFur(m, color);
  return m;
}
const darker = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const lerp = (a, b, t) => a + (b - a) * t;
class Spring { constructor(x = 0, k = 120, d = 9) { this.x = x; this.v = 0; this.t = x; this.k = k; this.d = d; } step(dt) { const n = Math.ceil(dt / .004); const h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.d * this.v) * h; this.x += this.v * h; } return this.x; } }

// pattern on the front of the box, drawn on a small canvas
export function paintFront(ctx, boxCol, theme, strokes, decor) {
  const FW = ctx.canvas.width, FH = ctx.canvas.height;
  ctx.clearRect(0, 0, FW, FH); ctx.fillStyle = boxCol; ctx.fillRect(0, 0, FW, FH);
  ctx.save(); ctx.scale(FW / 512, FH / 320); ctx.globalAlpha = .28; ctx.fillStyle = theme.ink; ctx.strokeStyle = theme.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const x = ((i * 97) % 11) * 50 + 24 + (i % 2) * 20, y = ((i * 53) % 7) * 48 + 22, r = 8 + (i % 3) * 3;
    if (theme.pat === 'dots') { ctx.beginPath(); ctx.arc(x, y, r * .7, 0, 7); ctx.fill(); }
    else if (theme.pat === 'star') { ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, rr = j % 2 ? r * .45 : r * 1.1; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    else if (theme.pat === 'flake') { for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); } }
    else if (theme.pat === 'diya') { ctx.beginPath(); ctx.ellipse(x, y + 3, r * 1.1, r * .6, 0, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y - r * .9); ctx.quadraticCurveTo(x + r * .5, y - r * .2, x, y); ctx.quadraticCurveTo(x - r * .5, y - r * .2, x, y - r * .9); ctx.fill(); }
  }
  ctx.restore();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of strokes || []) {
    const [c, w, ...p] = s; ctx.strokeStyle = PEN[c] || PEN[0]; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = (PEN_W[w] || 6) * FW / 512;
    const sx = FW / 255, sy = FH / 159;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) { const x = p[i] * sx, y = p[i + 1] * sy; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    if (p.length <= 2) { ctx.arc(p[0] * sx, p[1] * sy, ctx.lineWidth / 2, 0, 7); ctx.fill(); } else ctx.stroke();
  }
  drawDecor(ctx, decor);
}

const D = new THREE.Object3D();   // a scratch object for placing many little shapes at once

export class GiftScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.r.setPixelRatio(Math.min(SMALL ? 1.5 : 1.75, devicePixelRatio || 1)); this.r.outputColorSpace = THREE.SRGBColorSpace;
    setUploader(t => this.r.initTexture(t));
    if ('transmissionResolutionScale' in this.r) this.r.transmissionResolutionScale = SMALL ? .5 : .75;   // glass sees a smaller copy of the scene: cheaper, and still reads as glass
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
    this.r.toneMapping = THREE.NoToneMapping;   // clay colours stay clean and saturated
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene.environment = makeEnv(this.r);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#ffe6ea', .6));
    const key = new THREE.DirectionalLight('#fff4e6', 1.35); key.position.set(2.5, 9, 5); key.castShadow = true;
    key.shadow.mapSize.set(SMALL ? 512 : 1024, SMALL ? 512 : 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 9, bottom: -7, near: 1, far: 24 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 8;
    this.scene.add(key);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ opacity: .14 })); gp.rotation.x = -Math.PI / 2; gp.receiveShadow = true; this.scene.add(gp);
    const rim = new THREE.DirectionalLight('#ffffff', .5); rim.position.set(-4, 3, -3); this.scene.add(rim);
    const fill = new THREE.DirectionalLight('#ffd9cf', .45); fill.position.set(-5, 2.5, 5); this.scene.add(fill);

    this.root = new THREE.Group(); this.scene.add(this.root);
    this.shadow = blobShadow(4.6); this.root.add(this.shadow);
    this.boxG = new THREE.Group(); this.root.add(this.boxG);
    this.charG = new THREE.Group(); this.root.add(this.charG);
    this.state = 'closed'; this.t = 0; this.talk = 0; this.wave = 0; this.talkFn = null; this.openT = 0;
    this.lid = new Spring(0, 90, 8); this.rise = new Spring(0, 70, 7); this.squash = new Spring(0, 220, 12); this.spin = new Spring(0, 40, 6);
    this.fx = null; this.burst = null;
    this.boxStyle = 'clay'; this.theme = THEMES[0]; this.boxCol = THEMES[0].boxes[0]; this.ribCol = THEMES[0].ribbons[0]; this.strokes = []; this.decor = [];
    this.buildBox(); this.setCharacter(CHARS[0].id); this.setTheme('every');
    this.fit(); addEventListener('resize', () => this.fit());
    this.last = performance.now(); this.running = true;
    const loop = now => { if (!this.running) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.update(dt); this.r.render(this.scene, this.cam); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    // while decorating, a finger or mouse on the front of the box paints on it; anywhere else (or otherwise) a tap opens the box
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const hit = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, this.cam); const h = ray.intersectObject(this.front)[0]; return h && h.uv ? [h.uv.x * 255, (1 - h.uv.y) * 159] : null; };
    canvas.addEventListener('pointerdown', e => {
      if (this.onPaint && this.state === 'closed') { const p = hit(e); if (p) { this.painting = true; try { canvas.setPointerCapture(e.pointerId); } catch (err) { } this.onPaint(p, 'down'); return; } }
      if (this.onTap) this.onTap();
    });
    canvas.addEventListener('pointermove', e => { if (this.painting) { const p = hit(e); if (p) this.onPaint(p, 'move'); } });
    const up = () => { if (this.painting) { this.painting = false; this.onPaint && this.onPaint(null, 'up'); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }

  fit() {
    const p = this.canvas.parentElement, w = p.clientWidth || 600, h = p.clientHeight || 600;
    this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const f = Math.tan(this.cam.fov * Math.PI / 360), need = Math.max((this.state === 'closed' ? 3.9 : 7.5) / 2 / f, 4.6 / 2 / (f * this.cam.aspect));
    this.camD = need; this.cam.updateProjectionMatrix();
  }

  buildBox() {
    const g = this.boxG; g.clear(); const st = this.boxStyle, fluffy = st === 'fluffy';
    const W = 2.5, LW = 2.78, LB = .11, front = W / 2 + BEV + .004;
    this.bodyM = softBox(W, 1.5, this.boxCol, BEV, .36, st); this.bodyM.position.y = BEV; g.add(this.bodyM);
    this.innerM = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape(2.05, .3)), st === 'glass' ? finishMat('glass', darker(this.boxCol, .8)) : clay(darker(this.boxCol, .62)));
    this.innerM.rotation.x = -Math.PI / 2; this.innerM.position.y = H + .006; this.innerM.receiveShadow = true; g.add(this.innerM);
    const cv = () => Object.assign(document.createElement('canvas'), { width: FW * 2, height: FH * 2 });
    this.frontTex = new THREE.CanvasTexture(cv()); this.frontTex.colorSpace = THREE.SRGBColorSpace; this.frontTex.anisotropy = 8;
    this.shineTex = new THREE.CanvasTexture(cv()); this.shineTex.anisotropy = 8;   // green: how rough, blue: how metal (glitter glints, stickers are glossy)
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), new THREE.MeshStandardMaterial({ map: this.frontTex, roughness: 1, metalness: 1, roughnessMap: this.shineTex, metalnessMap: this.shineTex, envMapIntensity: 1.2, color: 0xcfcfcf }));   // a touch darker so stitches, stickers and doodles keep their real colours under the bright light
    fr.position.set(0, H / 2, front + (fluffy ? .3 : 0)); fr.receiveShadow = true; g.add(fr); this.front = fr;
    // the lid swings from its back edge
    this.lidPivot = new THREE.Group(); this.lidPivot.position.set(0, H - .02, -LW / 2); g.add(this.lidPivot);
    this.lidM = softBox(LW, .3, this.boxCol, LB, .4, st); this.lidM.position.set(0, 0, LW / 2); this.lidPivot.add(this.lidM);
    this.ribM = finishMat(st, this.ribCol); const fur = m => { if (fluffy) addFur(m, this.ribCol); return m; };
    const rm = new THREE.Mesh(new THREE.BoxGeometry(.54, .6, LW + .24), this.ribM), rn = new THREE.Mesh(new THREE.BoxGeometry(LW + .24, .6, .54), this.ribM);
    rm.position.set(0, .14, LW / 2); rn.position.set(0, .14, LW / 2); rm.castShadow = rn.castShadow = st !== 'glass'; fur(rm); fur(rn); this.lidPivot.add(rm, rn);
    // a bow of two soft loops and a knot, like a ribbon tied by hand
    const bow = new THREE.Group(); bow.position.set(0, .5, LW / 2); this.lidPivot.add(bow);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(.36, .12, 24, 56), this.ribM);
      loop.position.set(s * .46, .16, 0); loop.rotation.set(.95, s * .35, s * .22); loop.scale.set(1, 1.15, 1); loop.castShadow = st !== 'glass'; fur(loop); bow.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(.21, 32, 24), this.ribM); knot.scale.set(1.05, .85, 1); knot.position.y = .08; knot.castShadow = st !== 'glass'; fur(knot); bow.add(knot);
    this.paint();
  }
  paint() {
    this.dirty = false; this.paintedAt = this.t;
    const d = this.decor || [], n = d.length, F = this.frontTex.image.getContext('2d'), Sh = this.shineTex.image.getContext('2d');
    if (n && d[n - 1][0] !== 'p') {   // the item being added right now goes on top of a saved picture of the rest
      const rest = d.slice(0, -1), sig = this.boxCol + '|' + this.theme.id + '|' + JSON.stringify(this.strokes) + '|' + JSON.stringify(rest);
      if (!this.base || this.base.w !== F.canvas.width) { const mk = () => Object.assign(document.createElement('canvas'), { width: F.canvas.width, height: F.canvas.height }).getContext('2d'); this.base = { f: mk(), s: mk(), w: F.canvas.width }; this.baseSig = null; }
      if (sig !== this.baseSig) { this.baseSig = sig; paintFront(this.base.f, this.boxCol, this.theme, this.strokes, rest); paintShine(this.base.s, rest); }
      F.drawImage(this.base.f.canvas, 0, 0); Sh.drawImage(this.base.s.canvas, 0, 0); drawDecor(F, d, false, n - 1); drawDecor(Sh, d, true, n - 1);
    } else { paintFront(F, this.boxCol, this.theme, this.strokes, d); paintShine(Sh, d); }
    this.frontTex.needsUpdate = this.shineTex.needsUpdate = true;
  }

  setBoxStyle(st) { st = ['clay', 'glass', 'fluffy'].includes(st) ? st : 'clay'; if (st === this.boxStyle) return; this.boxStyle = st; this.buildBox(); }
  setBox({ box, rib, strokes, decor }) {
    if (decor) this.decor = decor;
    if (this.boxStyle !== 'clay' && ((box && box !== this.boxCol) || (rib && rib !== this.ribCol))) { if (box) this.boxCol = box; if (rib) this.ribCol = rib; if (strokes) this.strokes = strokes; this.buildBox(); return; }   // glass and fur are made per colour, so rebuild
    if (box) { this.boxCol = box; this.bodyM.material.color.set(box); this.lidM.material.color.set(box); this.innerM.material.color.set(darker(box, .62)); }
    if (rib) { this.ribCol = rib; this.ribM.color.set(rib); }
    if (strokes) this.strokes = strokes;
    this.dirty = true;   // painted on the next frame, so a fast brush never paints twice a frame
  }
  // soft little beads drifting in the air (sparkles, snow or confetti, depending on the season)
  setTheme(id) {
    this.theme = themeOf(id); this.paint();
    if (this.fx) { this.root.remove(this.fx.mesh); this.fx.mesh.dispose(); }
    const T = this.theme, N = T.fx === 'snow' ? 90 : 64, mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), clay('#ffffff'), N);
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const pos = [], seed = [], size = [], base = T.fx === 'snow' ? .08 : (T.fx === 'confetti' ? .1 : .07);
    for (let i = 0; i < N; i++) {
      pos.push([(Math.random() - .5) * 11, Math.random() * 8 - 1, Math.random() * 5 - 4]); seed.push(Math.random() * 6.28); size.push(base * (.55 + Math.random() * 1.1));
      mesh.setColorAt(i, new THREE.Color(T.fxCol[i % T.fxCol.length]));
    }
    mesh.instanceColor.needsUpdate = true; this.root.add(mesh); this.fx = { mesh, pos, seed, size, N };
  }
  setCharacter(id, sk, fill) {
    this.charG.clear();
    if (id === 'sketch') { this.charId = 'sketch'; this.char = buildSketchCharacter(sk, fill); }
    else { const def = CHARS.find(c => c.id === id) || CHARS[0]; this.charId = def.id; this.char = buildCharacter(def); }
    this.char.scale.setScalar(.88); this.charG.add(this.char);
    this.char.traverse(o => { if (o.isMesh) { o.receiveShadow = !o.userData.flat; o.castShadow = !o.userData.shell && !o.userData.flat && FINISH.mode !== 'glass'; } });
    this.rig = this.char.userData.rig; this.boxFinish();
    if (this.state === 'closed') this.charG.visible = false;
  }

  boxFinish() {
    const gl = false; if (this.boxStyle !== 'clay') return;
    for (const m of [this.bodyM.material, this.lidM.material, this.ribM]) {
      m.roughness = .9; m.clearcoat = 0; m.specularIntensity = .18; m.bumpScale = .12; m.envMapIntensity = .5; m.needsUpdate = true;   // matte clay, like the friends
    }
  }
  reset() {
    this.state = 'closed'; this.lid.x = this.lid.t = 0; this.lid.v = 0; this.rise.x = this.rise.t = 0; this.rise.v = 0; this.spin.x = this.spin.t = 0;
    this.charG.visible = false; this.wave = 0; this.talk = 0; this.fit();
  }
  open() {
    if (this.state !== 'closed') return; this.state = 'opening'; this.openT = 0;
    this.lid.t = -2.7; this.lid.v = -11; this.squash.v = -3.2; this.fit(); this.pop();
  }
  // opening: a burst of clay beads and little ribbon strips, like the reference pictures
  pop() {
    if (this.burst) { this.burst.meshes.forEach(m => { this.root.remove(m); m.dispose(); }); this.burst = null; }
    const cols = [...this.theme.fxCol, this.ribCol, this.boxCol].map(c => new THREE.Color(c));
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), clay('#ffffff'), 56), strips = new THREE.InstancedMesh(new THREE.BoxGeometry(.36, .03, .1), clay('#ffffff'), 24);
    const items = [];
    for (const [m, n] of [[balls, 56], [strips, 24]]) {
      m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(m);
      for (let i = 0; i < n; i++) {
        m.setColorAt(i, cols[(i * 7 + (m === strips ? 3 : 0)) % cols.length]);
        const a = Math.random() * 6.28, s = 2.2 + Math.random() * 4;
        items.push({ m, i, p: [0, H + .2, 0], v: [Math.cos(a) * s * .75, 4.5 + Math.random() * 5, Math.sin(a) * s * .5], r: [Math.random() * 6, Math.random() * 6, Math.random() * 6], w: [(Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 12], s: m === balls ? .06 + Math.random() * .08 : .8 + Math.random() * .6 });
      }
      m.instanceColor.needsUpdate = true;
    }
    this.burst = { meshes: [balls, strips], items, life: 0 };
  }

  update(dt) {
    this.t += dt; const t = this.t;
    const cd = this.camD;
    this.cam.position.set(0, 2.5 + (this.state === 'closed' ? -.2 : .5), cd + 1.8); this.cam.lookAt(0, this.state === 'closed' ? .9 : 3.05, 0);
    // box: idle wobble while closed (it asks to be opened), squash when it pops
    const sq = this.squash.step(dt);
    let wob = 0, hop = 0;
    if (this.dirty && (!this.painting || this.t - (this.paintedAt || 0) > .033)) this.paint();   // while a finger paints, the 3D box catches up about 30 times a second
    if (this.state === 'closed' && !this.onPaint) { const c = t % 2.8; if (c < .9) { const e = Math.sin(c / .9 * Math.PI); wob = Math.sin(c * 22) * .07 * e; hop = e * .13; } }
    this.boxG.rotation.z = wob; this.boxG.position.y = Math.max(0, hop);
    this.boxG.scale.set(1 - sq * .08, 1 + sq * .14, 1 - sq * .08);
    this.lidPivot.rotation.x = this.lid.step(dt);
    this.shadow.scale.setScalar(1 - hop * .3);
    // character
    if (this.state === 'opening') {
      this.openT += dt;
      if (this.openT > .22 && !this.charG.visible) { this.charG.visible = true; this.rise.t = 1; this.rise.v = 5; this.spin.t = 1; }
      if (this.openT > 1.4) this.state = 'open';
    }
    if (this.charG.visible) {
      const r = this.rise.step(dt), sp = this.spin.step(dt);
      const R = Math.max(0, r);
      this.charG.position.y = lerp(.6, H, Math.min(1.25, R));
      this.charG.scale.setScalar(Math.max(.01, R));
      this.charG.rotation.y = this.rig && this.rig.sprite ? 0 : (1 - Math.min(1, sp)) * 5.5;   // a picture does not spin
      this.charG.scale.y = Math.max(.01, R) * (1 + Math.max(0, r - 1) * .6);
      const amp = this.talkFn ? this.talkFn() : 0;
      this.talk += (amp - this.talk) * Math.min(1, dt * 18);
      this.wave += ((this.talk > .08 ? 1 : 0) - this.wave) * Math.min(1, dt * 5);
      if (this.rig.type === 'sketch') animateSketch(this.rig, t, this.talk); else animateCharacter(this.rig, t, this.talk, this.wave);
    }
    // beads floating in the air
    const f = this.fx; if (f) {
      const T = this.theme.fx;
      for (let i = 0; i < f.N; i++) {
        const p = f.pos[i];
        if (T === 'snow') { p[1] -= dt * (.5 + (i % 5) * .12); p[0] += Math.sin(t * .8 + f.seed[i]) * dt * .3; if (p[1] < -1) p[1] = 7.5; }
        else if (T === 'confetti') { p[1] -= dt * (.7 + (i % 4) * .22); p[0] += Math.sin(t * 1.5 + f.seed[i]) * dt * .6; if (p[1] < -1) p[1] = 7.5; }
        else { p[1] += dt * (.25 + (i % 4) * .07); p[0] += Math.sin(t * .7 + f.seed[i]) * dt * .2; if (p[1] > 7.5) p[1] = -1; }
        D.position.set(p[0], p[1], p[2]); D.rotation.set(0, 0, 0);
        D.scale.setScalar(f.size[i] * (T === 'sparkle' ? .8 + .3 * Math.sin(t * 2.4 + f.seed[i]) : 1)); D.updateMatrix(); f.mesh.setMatrixAt(i, D.matrix);
      }
      f.mesh.instanceMatrix.needsUpdate = true;
    }
    const b = this.burst; if (b) {
      b.life += dt;
      const fade = 1 - Math.min(1, Math.max(0, (b.life - 1.7) / .7));
      for (const it of b.items) {
        it.v[1] -= 9 * dt; it.v[0] *= .992; for (let k = 0; k < 3; k++) { it.p[k] += it.v[k] * dt; it.r[k] += it.w[k] * dt; }
        D.position.set(...it.p); D.rotation.set(...it.r); D.scale.setScalar(it.s * fade); D.updateMatrix(); it.m.setMatrixAt(it.i, D.matrix);
      }
      b.meshes.forEach(m => { m.instanceMatrix.needsUpdate = true; });
      if (b.life > 2.5) { b.meshes.forEach(m => { this.root.remove(m); m.dispose(); }); this.burst = null; }
    }
  }
}

// small pictures of each character for the picker
const READY = ['gbear', 'jelly', 'star', 'gbunny', 'duck', 'bunny', 'squirrel'];   // drawn once ahead of time, so switching style never freezes the page
export function makeThumbs(size = 168, style = 'clay') {
  const defs = CHARS.filter(d => d.style === style), out = {};
  for (const def of defs) { if (def.sprite) out[def.id] = spriteUrl(def.sprite); else if (READY.includes(def.id)) out[def.id] = new URL('../thumbs/' + def.id + '.webp', import.meta.url).href; }
  if (defs.every(d => out[d.id])) return out;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size, false); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NoToneMapping;
  const s = new THREE.Scene(); s.environment = makeEnv(r); s.add(new THREE.HemisphereLight('#fff', '#ffe6ea', .6)); const d = new THREE.DirectionalLight('#fff4e6', 1.25); d.position.set(3, 5, 5); s.add(d);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 2.7, 10.4); cam.lookAt(0, 1.95, 0);
  for (const def of defs) {
    if (out[def.id]) continue;   // the Blender render is its own picture
    const ch = buildCharacter(def); ch.rotation.y = def.turn ?? -.42; s.add(ch); r.render(s, cam); out[def.id] = c.toDataURL('image/png'); s.remove(ch);
  }
  r.dispose(); r.forceContextLoss(); return out;
}
