// Soft 3D characters, built from rounded shapes (no model files, so the page stays tiny).
// Three casts, each made for its own material:
//   clay   — matte hand-pressed clay figures with happy faces (dino, lion, seal, a little hooded kid)
//   glass  — see-through jelly friends, all with the same pill eyes and small smile
//   fluffy — felted / flocked plush with short fuzz all over
import * as THREE from 'three';

export const CHARS = [
  { id: 'dino',    style: 'clay',   name: 'Rex',     kind: 'rex',      sprite: 'rex',   turn: 0,      body: '#9fd8ad', belly: '#fff4df', inner: '#ffd28c' },
  { id: 'lion',    style: 'clay',   name: 'Sunny',   kind: 'sunny',    sprite: 'sunny', turn: 0, body: '#ffd690', belly: '#fff3df', inner: '#f9be74', mane: '#f5a46c', nose: '#a8645c' },
  { id: 'seal',    style: 'clay',   name: 'Mochi',   kind: 'mochi',    sprite: 'mochi', turn: 0, body: '#f8bcc6', belly: '#fff1f3', inner: '#e98a9c', nose: '#8c4c5c' },
  { id: 'kid',     style: 'clay',   name: 'Melon',   kind: 'melon',    sprite: 'melon', turn: 0, body: '#a8d88c', belly: '#e6f6c8', inner: '#ffe0c0', skin: '#fff1e6', hair: '#8c5c45', stem: '#8a5b3e', leaf: '#78c06a', arm: '#fff0d8', boot: '#f5c493' },
  { id: 'gbear',   style: 'glass',  name: 'Gummy',   kind: 'gbear',    turn: 0, neck: [1.55,0.62], body: '#ff6f86', belly: '#ffc2cc', inner: '#ffffff' },
  { id: 'jelly',   style: 'glass',  name: 'Jiggle',  kind: 'jelly',    sy: 1.75, float: 1, turn: 0, body: '#a98cff', belly: '#e2d8ff', inner: '#ffffff' },
  { id: 'star',    style: 'glass',  name: 'Twinkle', kind: 'star',     float: 1, turn: 0, body: '#ffc93c', belly: '#fff1b0', inner: '#ffffff' },
  { id: 'gbunny',  style: 'glass',  name: 'Minty',   kind: 'gbunny',   sy: 1.75, turn: 0, neck: [1.48,0.62], body: '#5fd6b4', belly: '#c9f4e6', inner: '#ffffff' },
  { id: 'duck',    style: 'fluffy', name: 'Pip',     kind: 'duck',     neck: [1.62,0.6], body: '#f7cd45', belly: '#fbe08a', inner: '#f08a3a' },
  { id: 'bunny',   style: 'fluffy', name: 'Peaches', kind: 'bunny',    neck: [1.5,0.6], body: '#f4abb7', belly: '#ffdbe1', inner: '#ee7f97' },
  { id: 'squirrel',style: 'fluffy', name: 'Hazel',   kind: 'squirrel', neck: [1.5,0.6], body: '#d6a474', belly: '#f8e6cf', inner: '#8a5a3b' },
];

const WHITE = new THREE.Color('#ffffff');
export const FINISH = { mode: 'clay' };
export const setFinish = m => { FINISH.mode = ['clay', 'soft', 'glass', 'fluffy'].includes(m) ? m : 'clay'; };

// ---------- materials ----------
function bumpTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) { const v = 90 + Math.random() * 120 | 0; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; const s = .8 + Math.random() * 2; x.fillRect(Math.random() * 256, Math.random() * 256, s, s * 1.8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 7); t.anisotropy = 4; return t;
}
let BUMP = null;
const clayMat = (c, r = .62) => {
  const col = new THREE.Color(c); BUMP = BUMP || bumpTex();
  return new THREE.MeshPhysicalMaterial({ color: col, roughness: Math.max(r, .88), metalness: 0, bumpMap: BUMP, bumpScale: .12, specularIntensity: .18, envMapIntensity: .5 });   // matte, like dry clay
};
export const clay = (c, r) => clayMat(c, r);

// felt: a matte velvety core, the fuzz itself comes from the shells (furShells)
const feltMat = c => { const col = new THREE.Color(c).multiplyScalar(.7); BUMP = BUMP || bumpTex(); return new THREE.MeshPhysicalMaterial({ color: col, roughness: 1, metalness: 0, bumpMap: BUMP, bumpScale: 1.2, sheen: 1, sheenRoughness: .4, sheenColor: col.clone().lerp(WHITE, .55), envMapIntensity: .55 }); };

// glass jelly: see-through in the middle, denser at the rim (like real gummy/glass), bright glints stay solid
const GLASS = {};
const glassMat = c => GLASS[c] || (GLASS[c] = makeGlass(c));
const makeGlass = c => {
  const col = new THREE.Color(c), hsl = {}; col.getHSL(hsl);
  const tint = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.05), Math.min(.72, Math.max(.5, hsl.l)));
  return new THREE.MeshPhysicalMaterial({
    color: tint, transmission: 1, thickness: 1.1, ior: 1.42, roughness: .04, metalness: 0,
    attenuationColor: tint, attenuationDistance: .9, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: .02,
    envMapIntensity: 1.3, side: THREE.FrontSide,
  });
};
// the gift box can be made of any of the three too
export const finishMat = (style, c) => style === 'glass' ? makeGlass(c) : style === 'fluffy' ? feltMat(c) : clayMat(c);
export const addFur = (m, c) => furShells(m, c);
const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .08, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.7 });
const matte = c => new THREE.MeshStandardMaterial({ color: c, roughness: .75 });
const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });

const mat = (c, solid) => {
  const m = FINISH.mode;
  if (m === 'glass') return solid ? gloss(c) : glassMat(c);
  if (m === 'fluffy') return feltMat(c);
  return clayMat(c);
};

// ---------- fur (felted fuzz) ----------
let FURTEX = null;
function furTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  const im = x.getImageData(0, 0, 512, 512), px = im.data;
  for (let i = 0; i < 70000; i++) { const v = 110 + Math.random() * 145 | 0, p = ((Math.random() * 512 | 0) + (Math.random() * 512 | 0) * 512) * 4; px[p] = px[p + 1] = px[p + 2] = v; }   // thousands of fine hairs
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 5); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;   // no mipmaps, or the fuzz blurs away
}
// phones and tablets get fewer fur layers (each layer redraws the whole friend)
export const SMALL = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 820;
const FURN = SMALL ? 8 : 14, FURLEN = .3, FURMATS = {};
function furShells(m, color) {
  FURTEX = FURTEX || furTex();
  for (let i = 1; i <= FURN; i++) {
    const key = color + '|' + i;
    if (!FURMATS[key]) {
      const k = i / FURN, off = (k * FURLEN).toFixed(4);
      const mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(.62 + .4 * k).lerp(WHITE, .28 * k * k), alphaMap: FURTEX, alphaTest: .1 + .82 * Math.pow(k, .9), roughness: 1, metalness: 0 });   // plain soft light: the fuzz is many layers, so each must be cheap
      mt.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * ' + off + '; transformed.y -= ' + (k * k * .07).toFixed(4) + ';'); };
      mt.customProgramCacheKey = () => 'fur' + i;
      FURMATS[key] = mt;
    }
    const s = new THREE.Mesh(m.geometry, FURMATS[key]); s.userData.shell = true; m.add(s);
  }
}
const furry = () => FINISH.mode === 'fluffy';
const clayM = clayMat, feltM = feltMat;

// soft studio light that every shiny and velvety surface can reflect
export function makeEnv(renderer) {
  const s = new THREE.Scene(), c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#ffeede'); g.addColorStop(1, '#d9b8c9'); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const panel = (px, py, pz, w, h, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * .96), side: THREE.DoubleSide })); m.position.set(px, py, pz); m.lookAt(0, 0, 0); s.add(m); };
  panel(6, 8, 8, 9, 6, 9); panel(-9, 4, 3, 5, 9, 6); panel(0, 10, -6, 10, 3, 5); panel(-3, 2, 9, 3, 7, 4);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(s, .03).texture; pm.dispose(); return env;
}

// ---------- shape helpers ----------
const DARK = '#2b2026';
const SPH = new THREE.SphereGeometry(1, 32, 22);
function ball(parent, color, r, x, y, z, sx = 1, sy = 1, sz = 1, m) {
  const fz = !m && furry() && r * Math.max(sx, sy, sz) >= .17;   // under fur a simpler ball looks the same, and each fur layer redraws it
  const msh = new THREE.Mesh(fz ? new THREE.SphereGeometry(r, 24, 16) : new THREE.SphereGeometry(r, 44, 30), m || mat(color));
  msh.position.set(x, y, z); msh.scale.set(sx, sy, sz); parent.add(msh);
  if (fz) furShells(msh, color);
  return msh;
}
// a rounded teardrop: wide at the base, a soft round tip (nothing sharp)
function drop(parent, color, r, h, x, y, z, rx = 0, rz = 0, m) {
  const pts = []; for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push(new THREE.Vector2(r * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (1.1 - .6 * u), (u - .5) * h)); }
  const msh = new THREE.Mesh(new THREE.LatheGeometry(pts, !m && furry() && r >= .17 ? 20 : 32), m || mat(color));
  msh.position.set(x, y, z); msh.rotation.set(rx, 0, rz); parent.add(msh);
  if (!m && furry() && r >= .17) furShells(msh, color);
  return msh;
}
function tube(parent, color, pts, r) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const msh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 14, false), mat(color)); parent.add(msh);
  ball(parent, color, r, ...pts[pts.length - 1]); ball(parent, color, r, ...pts[0]);
  return msh;
}
// a leg: the foot, plus a rounded thigh that sinks into the body so it grows out of it instead of sticking on
function leg(parent, col, r, x, y, z, sx = 1, sy = 1, sz = 1) {
  ball(parent, col, r, x * .88, y, z, sx, sy, sz);
  ball(parent, col, r * 1.15, x * .72, y + r * 1.15, z * .35, 1, 1.15, 1);
}
function grp(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ---------- faces ----------
// A face lives on the front of an ellipsoid: give it the centre, radius and stretch, then place features by (x, y).
function face(parent, cx, cy, cz, R, sx, sy, sz) {
  const lift = furry() ? .2 : .012, a = R * sx, b = R * sy, c = R * sz;
  return (obj, x, y, extra = 0) => {
    const X = x / a, Y = y / b, z = c * Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
    const n = new THREE.Vector3(x / (a * a), y / (b * b), z / (c * c)).normalize();
    obj.position.set(cx + x, cy + y, cz + z).addScaledVector(n, lift + extra);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); parent.add(obj); return obj;
  };
}
function dotEye(r, pill) {
  const g = new THREE.Group();
  if (FINISH.mode === 'clay') { const e = new THREE.Mesh(SPH, matte('#3a2a28')); e.scale.set(r * .9, r * 1.12, r * .5); g.add(e); return g; }   // matte clay beads
  const e = new THREE.Mesh(SPH, Object.assign(gloss(DARK), { envMapIntensity: .7 })); e.scale.set(r * (pill ? .78 : 1), r * (pill ? 1.5 : 1.14), r * .5); g.add(e);
  const h1 = new THREE.Mesh(SPH, shine); h1.scale.setScalar(r * .3); h1.position.set(r * .3, r * (pill ? .55 : .36), r * .42); g.add(h1);
  const h2 = new THREE.Mesh(SPH, shine); h2.scale.setScalar(r * .13); h2.position.set(-r * .25, -r * (pill ? .5 : .32), r * .42); g.add(h2);
  return g;
}
function happyEye(w, col = '#3b2a2c') {        // closed, smiling eye: a little arch
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(w, w * .26, 10, 26, Math.PI), matte(col));
  m.position.y = -w * .5; m.scale.z = .6; g.add(m); return g;
}
function smileLine(w, col = '#4a2434') {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(w, w * .2, 10, 26, Math.PI), FINISH.mode === 'clay' ? matte(col) : gloss(col));
  m.rotation.z = Math.PI; m.position.y = w * .45; m.scale.z = .6; g.add(m); return g;
}
function openMouth(w, h) {                       // a wide D-shaped grin with a tongue
  const g = new THREE.Group(), opt = { depth: .015, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 22 };
  const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.absellipse(0, 0, w, h, 0, Math.PI, true);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, opt), matte('#5a1f2c')); g.add(m);
  const t = new THREE.Shape(); t.absellipse(0, -h * .58, w * .5, h * .3, 0, Math.PI * 2, false);
  const tm = new THREE.Mesh(new THREE.ExtrudeGeometry(t, opt), matte('#ff8796')); tm.position.z = .02; g.add(tm);
  return g;
}
function talkMouth() { const m = new THREE.Mesh(SPH, matte('#5a1f2c')); m.scale.set(.12, .12, .05); const g = new THREE.Group(); g.add(m); return g; }
function dot(r, col) { const m = new THREE.Mesh(SPH, matte(col)); m.scale.set(r, r, r * .4); return m; }

// ---------- sculpted models (made in Blender, see ../blender) ----------
// Each model is a set of smooth parts: positions, normals and triangles, Y up. Parts with a pivot are limbs.
const MODELS = {};
const unb64 = (b, T) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
async function loadModel(name) {
  const j = await (await fetch(new URL('../models/' + name + '.json', import.meta.url))).json();
  j.parts.forEach(p => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(unb64(p.pos, Float32Array), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(unb64(p.nor, Float32Array), 3));
    g.setIndex(new THREE.BufferAttribute(unb64(p.idx, p.big ? Uint32Array : Uint16Array), 1));
    g.computeBoundingSphere(); p.geo = g;
  });
  MODELS[name] = j;
}
await Promise.all([].map(n => loadModel(n).catch(e => console.warn('model', n, e))));
// add a model's parts: head parts ride on the head, body parts breathe with the body, feet stay put,
// limbs (parts with a pivot) become arm groups (on the head when the model has no separate body)
function modelParts(c, C, name, headY) {
  const M = MODELS[name], h = c.head(headY, 1), hasBody = M.parts.some(p => p.grp === 'body');
  for (const p of M.parts) {
    const col = C[p.col] || C.body, m = new THREE.Mesh(p.geo, mat(col));
    if (p.pivot) {
      const onHead = !hasBody, a = grp(onHead ? h : c.b, p.pivot[0], p.pivot[1] - (onHead ? headY : 0), p.pivot[2]); a.add(m);
      const s = Math.sign(p.pivot[0]); a.userData.side = s; a.userData.tilt = .12; a.rotation.z = s * .12; c.rig.arms.push(a);
    } else if (p.grp === 'foot' || /^foot/.test(p.name)) c.g.add(m);
    else if (p.grp === 'body') c.b.add(m);
    else { m.position.y = -headY; h.add(m); }
  }
  const F = M.face; return { h, f: face(h, F.c[0], F.c[1] - headY, F.c[2], 1, F.abc[0], F.abc[1], F.abc[2]) };
}

// ---------- the characters ----------
const B = {};

// CLAY: a chubby dino, a wide bean head on a pear body, a cream belly panel and soft cone spikes
B.rex = (c, C) => {
  const { f } = modelParts(c, C, 'rex', 2.05);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .34, .08); c.rig.eyes.push(e); }
  const sm = f(smileLine(.07), 0, -.18); c.mouth(f(talkMouth(), 0, -.2), .22, 4, sm);
};

// CLAY: a lion cub with a scalloped petal mane, puffy muzzle and a tufted tail
B.sunny = (c, C) => {
  const { f } = modelParts(c, C, 'sunny', 2.08);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .34, .14); c.rig.eyes.push(e); }
  const sm = f(smileLine(.06), 0, -.44); c.mouth(f(talkMouth(), 0, -.46), .22, 4, sm);
};

// CLAY: a plump seal pup, one round teardrop with flippers, whisker pads and a pale tummy
B.mochi = (c, C) => {
  const { f } = modelParts(c, C, 'mochi', 1.0);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .36, .08); c.rig.eyes.push(e); }
  const sm = f(smileLine(.06), 0, -.42); c.mouth(f(talkMouth(), 0, -.44), .22, 4, sm);
};

// CLAY: a little friend in a round melon hood with bear ears, a leafy stem and a soft fringe
B.melon = (c, C) => {
  const { f } = modelParts(c, C, 'melon', 1.5);
  for (const s of [-1, 1]) { const e = f(dotEye(.085), s * .25, .03); c.rig.eyes.push(e); }
  const sm = f(smileLine(.06), 0, -.17); c.mouth(f(talkMouth(), 0, -.19), .22, 4, sm);
};

// CLAY: a dinosaur with soft back spikes, eyes squeezed shut from smiling
B.dino = (c, C) => {
  const { g, b } = c;
  ball(b, C.body, .82, 0, .78, 0, 1.08, .96, 1);
  ball(b, C.body, .7, 0, 1.38, -.02, .95, .9, .95);
  ball(b, C.belly, .58, 0, .95, .52, .9, 1.05, .45);
  for (const s of [-1, 1]) leg(g, C.body, .3, s * .44, .17, .36, 1.12, .62, 1.4);
  c.arms(.8, 1.32, .3, .2, C.body, .55);
  const t = c.tail(0, .6, -.72);
  ball(t, C.body, .45, 0, 0, -.18, .85, .78, 1.3); ball(t, C.body, .3, 0, .06, -.72, .78, .74, 1.2); ball(t, C.body, .18, 0, .14, -1.1);
  const h = c.head(2.2, 1.06);
  ball(h, C.body, 1, 0, 0, 0, 1.05, .92, .95);
  // soft spikes from the top of the head down the back and tail
  [[-.25, 0], [.35, 0], [.95, 0]].forEach(([a]) => drop(h, C.inner, .2, .38, 0, Math.cos(a) * .95, -Math.sin(a) * .95, -a));
  [[1.55, -.86, -1.75], [1.08, -.93, -1.95], [.62, -.84, -2.25]].forEach(([y, z, rx]) => drop(b, C.inner, .18, .34, 0, y, z, rx));
  drop(t, C.inner, .14, .28, 0, .38, -.7, -.5);
  const f = face(h, 0, 0, 0, 1, 1.05, .92, .95);
  for (const s of [-1, 1]) { f(happyEye(.13), s * .37, .08); }
  c.mouth(f(openMouth(.24, .2), 0, -.27), 1, .9);
};

// CLAY: a lion cub, a petal mane like a little sun
B.lion = (c, C) => {
  const { g, b } = c;
  ball(b, C.body, .8, 0, .8, 0, 1.05, .98, .95);
  ball(b, C.belly, .55, 0, .82, .5, .88, 1, .45);
  for (const s of [-1, 1]) { ball(g, C.body, .3, s * .4, .22, .55, 1, .75, 1.35); ball(g, C.belly, .13, s * .4, .2, .95, 1.2, .9, .5); }
  c.arms(.74, 1.18, .25, .22, C.body, .45);
  const t = c.tail(0, .4, -.7);
  tube(t, C.body, [[0, 0, 0], [0, .2, -.35], [0, .55, -.5]], .07); ball(t, C.inner, .17, 0, .64, -.5);
  const h = c.head(2.12, 1.04);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const m = drop(h, i % 2 ? C.inner : '#ec9a3f', .4, .62, Math.sin(a) * 1.02, Math.cos(a) * .95, -.3, 0, -a); m.scale.z = .7; }
  ball(h, C.body, 1, 0, 0, 0, 1.04, .94, .95);
  for (const s of [-1, 1]) { ball(h, C.body, .24, s * .62, .74, .1); ball(h, C.belly, .13, s * .62, .74, .26, 1, 1, .5); }
  const f = face(h, 0, 0, 0, 1, 1.04, .94, .95);
  for (const s of [-1, 1]) { f(happyEye(.13), s * .38, .14); }
  for (const s of [-1, 1]) f(new THREE.Mesh(SPH, clayM(C.belly)), s * .16, -.3, -.05).scale.set(.24, .19, .14);
  f(new THREE.Mesh(SPH, clayM('#7c3f2c')), 0, -.16, .05).scale.set(.12, .08, .07);
  for (const s of [-1, 1]) for (const [dx, dy] of [[.12, 0], [.2, -.07], [.1, -.1]]) f(dot(.02, '#9a5a3a'), s * (.12 + dx), -.3 + dy, .14);
  c.mouth(f(openMouth(.16, .15), 0, -.46, .02), 1, .9);
};

// CLAY: a round pink seal, flippers out, grinning
B.seal = (c, C) => {
  const { g, b } = c;
  ball(b, C.body, 1, 0, 1.12, -.28, 1.02, 1.14, 1.0);
  ball(b, C.belly, .6, 0, .85, .38, .95, 1.0, .45);
  for (const s of [-1, 1]) { const fl = ball(g, C.body, .3, s * .3, .12, -1.0, 1.25, .35, .95); fl.rotation.y = s * .5; }
  c.arms(.92, 1.0, .2, .3, C.body, .9, [.45, 1.25, .85]);
  const h = c.head(2.15, 1.02);
  ball(h, C.body, .94, 0, 0, 0, 1.06, .94, .98);
  const f = face(h, 0, 0, 0, .94, 1.06, .94, .98);
  for (const s of [-1, 1]) { f(happyEye(.12), s * .42, .14); f(new THREE.Mesh(SPH, clayM(C.belly)), s * .17, -.22, -.06).scale.set(.25, .2, .15); }
  f(new THREE.Mesh(SPH, gloss('#3a2028')), 0, -.08, .07).scale.set(.11, .075, .07);
  for (const s of [-1, 1]) for (const [dx, dy] of [[.12, .02], [.2, -.05], [.12, -.1]]) f(dot(.022, '#8a4a5a'), s * (.12 + dx), -.22 + dy, .13);
  c.mouth(f(openMouth(.2, .17), 0, -.42, .02), 1, .9);
};

// CLAY: a little kid in a yellow hood with a red bow, holding a slice of watermelon
B.kid = (c, C) => {
  const { g, b } = c, SKIN = C.belly, SUIT = C.inner, BOOT = '#f29b90';
  for (const s of [-1, 1]) leg(g, BOOT, .3, s * .36, .2, .3, 1, .78, 1.35);
  ball(b, SUIT, .72, 0, .9, 0, 1.05, 1.05, .95);
  ball(b, '#d6ebfa', .78, 0, .55, 0, 1.12, .3, 1.06);
  // watermelon slice held in front of the chest
  const wm = grp(b, 0, 1.22, .78); wm.rotation.set(-.2, 0, .32);
  const half = r => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, true); return s; };
  const ex = (r, d) => new THREE.ExtrudeGeometry(half(r), { depth: d, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 4, curveSegments: 28 });
  const rind = new THREE.Mesh(ex(.46, .12), clayM('#4f9e5a')); rind.position.z = -.06; wm.add(rind);
  const pale = new THREE.Mesh(ex(.41, .14), clayM('#e9f5d6')); pale.position.z = -.07; wm.add(pale);
  const flesh = new THREE.Mesh(ex(.37, .16), clayM('#ff6f73')); flesh.position.z = -.08; wm.add(flesh);
  flesh.position.y = .0; [[-.17, -.12], [.05, -.2], [.2, -.1], [-.05, -.08]].forEach(([x, y]) => { const s = new THREE.Mesh(SPH, gloss('#2b2026')); s.scale.set(.025, .04, .02); s.position.set(x, y, .14); wm.add(s); });
  // arms reach round to hold it
  for (const s of [-1, 1]) { const a = grp(b, s * .62, 1.2, .25); ball(a, SUIT, .21, s * -.05, -.05, .2, .8, .8, 1.4); ball(a, SKIN, .14, s * -.2, .05, .48); a.userData.hold = true; }
  const h = c.head(2.18, 1.06);
  ball(h, C.body, .98, 0, .04, -.12, 1.05, .98, .98);
  ball(h, SKIN, .84, 0, -.08, .2, 1.06, .95, .88);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.8, .13, 18, 48), clayM(C.body)); rim.position.set(0, -.08, .55); rim.scale.set(1.1, 1.02, 1); h.add(rim);
  for (const s of [-1, 1]) ball(h, C.body, .2, s * .7, .76, -.05);
  // a red bow on top
  for (const s of [-1, 1]) { const l = ball(h, '#e8574c', .2, s * .2, 1.08, -.05, 1.25, .9, .7); l.rotation.z = s * .4; }
  ball(h, '#e8574c', .1, 0, 1.06, .02);
  const f = face(h, 0, -.08, .2, .84, 1.06, .95, .88);
  for (const s of [-1, 1]) {
    const e = f(dotEye(.1, true), s * .28, .02); c.rig.eyes.push(e);
    for (const [dx, dy] of [[0, 0], [.08, .05], [.1, -.05]]) f(dot(.018, '#c9714f'), s * (.42 + dx), -.13 + dy, .01);
  }
  const sm = f(smileLine(.07), 0, -.32); c.mouth(f(talkMouth(), 0, -.34), .25, 4, sm);
};

// GLASS: one shared face for every jelly friend
function jellyFace(c, f, y = 0, s = 1) {
  for (const sd of [-1, 1]) { const e = f(dotEye(.1 * s, true), sd * .3 * s, y + .06 * s); c.rig.eyes.push(e); }
  const sm = f(smileLine(.09 * s), 0, y - .2 * s); c.mouth(f(talkMouth(), 0, y - .22 * s), .25, 4, sm);
}
function bubbles(parent, list) {
  const air = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2 });
  list.forEach(([x, y, z, r]) => { const m = new THREE.Mesh(SPH, air); m.scale.setScalar(r); m.position.set(x, y, z); parent.add(m); });
}

// GLASS: a gummy bear
B.gbear = (c, C) => {
  const { g, b } = c;
  for (const s of [-1, 1]) leg(g, C.body, .36, s * .42, .3, .32, 1, .85, 1.2);
  ball(b, C.body, .78, 0, .95, 0, 1, 1.08, .88);
  c.arms(.7, 1.25, .12, .26, C.body, .45);
  bubbles(b, [[.2, 1.1, .1, .07], [-.25, .7, .2, .05], [.1, .6, -.2, .04]]);
  const h = c.head(2.08, 1.04);
  ball(h, C.body, .9, 0, 0, 0, 1.1, .96, .92);
  for (const s of [-1, 1]) ball(h, C.body, .3, s * .66, .68, -.05, 1, 1, .7);
  bubbles(h, [[.35, .3, .1, .07], [-.3, -.35, .2, .05], [-.45, .25, -.1, .04]]);
  jellyFace(c, face(h, 0, 0, 0, .9, 1.1, .96, .92));
};

// GLASS: a floating jellyfish with a frilly skirt and swaying tentacles
B.jelly = (c, C) => {
  const { b } = c; c.rig.float = true;
  const h = c.head(1.95, 1.0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 30, 0, Math.PI * 2, 0, Math.PI * .62), glassMat(C.body)); dome.scale.set(1.12, 1.0, 1.05); h.add(dome);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(h, C.body, .2, Math.sin(a) * 1.02, -.42, Math.cos(a) * .96, 1, .8, 1); }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + .3, x = Math.sin(a) * .55, z = Math.cos(a) * .5, t = grp(b, x, 1.5, z);
    tube(t, i % 2 ? C.belly : C.body, [[0, 0, 0], [.12, -.35, 0], [-.08, -.75, .05], [.1, -1.1, 0], [0, -1.35, .02]], .075);
    c.rig.sway.push(t);
  }
  bubbles(h, [[.4, .35, .2, .07], [-.35, .55, .1, .05], [.1, .7, -.2, .05]]);
  jellyFace(c, face(h, 0, 0, 0, 1, 1.12, 1.0, 1.05), -.05);
};

// GLASS: a puffy star
B.star = (c, C) => {
  const { g } = c; c.rig.float = true;
  const h = c.head(1.8, 1.0);
  // a soft star: round, puffy points instead of sharp ones
  const s = new THREE.Shape(), Ro = 1.3, Ri = .74;
  for (let i = 0; i < 240; i++) {
    const a = i / 240 * Math.PI * 2, r = Ri + (Ro - Ri) * Math.pow(.5 + .5 * Math.cos(5 * a), 1.6), x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (!i) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: true, bevelThickness: .32, bevelSize: .3, bevelSegments: 10, curveSegments: 6 }); geo.center();
  const star = new THREE.Mesh(geo, glassMat(C.body)); h.add(star);
  bubbles(h, [[.3, .3, 0, .08], [-.4, -.2, .05, .05], [.1, -.45, -.05, .05], [-.15, .7, 0, .045]]);
  const zf = .5;
  jellyFace(c, (obj, x, y, extra = 0) => { obj.position.set(x, y, zf + extra); h.add(obj); return obj; }, -.1, 1.05);
};

// GLASS: a sitting bunny with long ears
B.gbunny = (c, C) => {
  const { g, b } = c;
  for (const s of [-1, 1]) leg(g, C.body, .3, s * .38, .2, .4, 1, .7, 1.4);
  ball(b, C.body, .76, 0, .85, 0, 1.02, 1.02, .95);
  c.arms(.68, 1.15, .22, .22, C.body, .4);
  const t = c.tail(0, .6, -.75); ball(t, C.belly, .26, 0, 0, 0);
  bubbles(b, [[.25, 1.0, .2, .06], [-.2, .6, .25, .05]]);
  const h = c.head(2.0, 1.04);
  ball(h, C.body, .92, 0, 0, 0, 1.06, .95, .95);
  for (const s of [-1, 1]) { const e = c.ear(s * .36, .78, 0, -s * .12); ball(e, C.body, .26, 0, .62, 0, .72, 2.5, .55); ball(e, C.body, .22, 0, .1, 0, 1, 1, .8); }
  bubbles(h, [[.35, .35, .1, .06], [-.4, -.1, .2, .05]]);
  jellyFace(c, face(h, 0, 0, 0, .92, 1.06, .95, .95));
};

// FLUFFY: a felted duckling with a tuft on top and skinny orange legs
B.duck = (c, C) => {
  const { g, b } = c, OR = C.inner;
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .42, 6, 14), feltM(OR)); leg.position.set(s * .24, .4, .05); g.add(leg); if (furry()) furShells(leg, OR);
    ball(g, OR, .17, s * .24, .1, .2, 1.15, .45, 1.55);
  }
  ball(b, C.body, .72, 0, 1.12, -.05, 1, .95, 1.05);
  const tl = ball(b, C.body, .3, 0, 1.2, -.75, .9, .75, 1.1); tl.rotation.x = .5;
  c.arms(.7, 1.22, -.02, .27, C.body, .25, [.42, 1.2, .95]);
  const h = c.head(2.12, 1.0);
  ball(h, C.body, .95, 0, 0, 0, 1, 1.03, .96);
  ball(h, C.body, .2, -.06, 1.02, .05, .9, 1.3, .9); ball(h, C.body, .16, .14, .98, -.02, .9, 1.25, .9);
  const f = face(h, 0, 0, 0, .95, 1, 1.03, .96);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .34, .1); c.rig.eyes.push(e); }
  // bill: a wide flat upper bill, and a lower one that moves when it talks
  f(new THREE.Mesh(SPH, feltM(OR)), 0, -.2, -.02).scale.set(.38, .15, .3);
  const lo = new THREE.Group(), lm = new THREE.Mesh(SPH, feltM('#e47a2e')); lm.scale.set(.3, .1, .24); lo.add(lm); f(lo, 0, -.34, -.08);
  for (const m of [h.children[h.children.length - 2], lm]) furShells(m, OR);
  c.mouth(lo, 1, 1.4);
};

// FLUFFY: a pink bunny with a kissy pout and big blushy cheeks
B.bunny = (c, C) => {
  const { g, b } = c;
  for (const s of [-1, 1]) leg(g, C.body, .28, s * .36, .18, .38, 1.05, .7, 1.3);
  ball(b, C.body, .72, 0, .88, 0, 1, 1.05, .95);
  c.arms(.68, 1.15, .2, .22, C.body, .4);
  const t = c.tail(0, .6, -.72); ball(t, C.belly, .26, 0, 0, 0);
  const h = c.head(2.02, 1.02);
  ball(h, C.body, .95, 0, 0, 0, 1.06, .95, .96);
  [[-1, -.14], [1, .55]].forEach(([s, tilt]) => { const e = c.ear(s * .36, .82, 0, -s * .1 - tilt * s * .5); ball(e, C.body, .28, 0, .62, 0, .72, 2.3, .55); ball(e, C.body, .24, 0, .1, 0, 1, 1, .8); ball(e, C.belly, .16, 0, .6, .14, .6, 2.0, .3, feltM(C.belly)); });
  const f = face(h, 0, 0, 0, .95, 1.06, .95, .96);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .3, .08); c.rig.eyes.push(e); }
  const lips = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.085, .055, 12, 28), matte(C.inner)); ring.scale.set(1, .85, .8); lips.add(ring);
  c.mouth(f(lips, 0, -.26, .02), 1, .7);
};

// FLUFFY: a squirrel with a huge curled tail
B.squirrel = (c, C) => {
  const { g, b } = c;
  for (const s of [-1, 1]) leg(g, C.body, .28, s * .36, .18, .38, 1.05, .7, 1.3);
  ball(b, C.body, .72, 0, .88, 0, 1, 1.05, .95);
  ball(b, C.belly, .5, 0, .88, .45, .9, 1.05, .45);
  for (const s of [-1, 1]) { const a = grp(b, s * .55, 1.18, .3); ball(a, C.body, .18, -s * .12, -.06, .3, .9, .9, 1.2); }
  const t = c.tail(0, .5, -.7);
  [[0, .05, -.1, .36], [.05, .55, -.45, .48], [.12, 1.15, -.6, .55], [.22, 1.8, -.55, .55], [.32, 2.4, -.35, .5], [.4, 2.85, 0, .42], [.42, 3.0, .3, .3]].forEach(([x, y, z, r], i) => ball(t, i > 5 ? C.belly : C.body, r, x, y, z));
  const h = c.head(2.0, 1.0);
  ball(h, C.body, .92, 0, 0, 0, 1.08, .95, .95);
  for (const s of [-1, 1]) { const e = c.ear(s * .5, .72, -.05, -s * .25); drop(e, C.body, .22, .42, 0, .12, 0); ball(e, C.body, .1, 0, .36, 0, .8, 1.5, .8, feltM('#b98a5e')); }
  const f = face(h, 0, 0, 0, .92, 1.08, .95, .95);
  for (const s of [-1, 1]) { const e = f(dotEye(.075), s * .32, .1); c.rig.eyes.push(e); }
  f(new THREE.Mesh(SPH, gloss('#6b3a3a')), 0, -.16, .02).scale.set(.07, .05, .05);
  const sm = f(smileLine(.06), 0, -.27, .02); c.mouth(f(talkMouth(), 0, -.3), .25, 4, sm);
};


// ---------- pictures rendered in Blender ----------
// A friend drawn as its own Blender render: a picture standing where the 3D friend would stand,
// swapping to its blink and talk pictures. The render already has all its soft light, so nothing else lights it.
export const SPRITE_EXT = '.webp', SPRITE_SIZE = 3.9, SPRITE_Y = 1.6;
export const spriteUrl = (name, state = 'open') => new URL('../sprites/' + name + '-' + state + SPRITE_EXT, import.meta.url).href;
const SPRITES = {}, texLoader = new THREE.TextureLoader();
let UPLOAD = null; export const setUploader = f => { UPLOAD = f; };   // sends each picture to the GPU as soon as it arrives, so the first blink never stutters
function spriteTex(name) {
  return SPRITES[name] || (SPRITES[name] = Object.fromEntries(['open', 'blink', 'talk'].map(k => {
    const t = texLoader.load(spriteUrl(name, k), tx => UPLOAD && UPLOAD(tx)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [k, t];
  })));
}
function buildSprite(def) {
  setFinish(def.style === 'glass' ? 'glass' : 'clay');
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const tex = spriteTex(def.sprite);
  const mat = new THREE.MeshBasicMaterial({ map: tex.open, transparent: true, alphaTest: .02, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SPRITE_SIZE, SPRITE_SIZE), mat); m.position.y = def.sy || SPRITE_Y; m.userData.flat = true; body.add(m);
  const head = new THREE.Group(); g.add(head);
  g.userData.rig = { g, body, head, headY: 0, ears: [], arms: [], eyes: [], sway: [], tail: null, mouth: new THREE.Group(), smile: null, my: 1, mo: 0, float: !!def.float, sprite: { mat, tex } };
  return g;
}

// ---------- assembly ----------
export function buildCharacter(def) {
  if (def.sprite) return buildSprite(def);
  setFinish(def.style || 'clay');
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const rig = { g, body, head: null, headY: 2, ears: [], arms: [], eyes: [], sway: [], tail: null, mouth: null, smile: null, my: 1, mo: 1 };
  const c = {
    g, b: body, rig,
    head(y, s) { const h = new THREE.Group(); h.position.set(0, y, .02); h.scale.setScalar(s); g.add(h); rig.head = h; rig.headY = y; return h; },
    arms(x, y, z, r, col, tilt, sc = [.82, 1.38, .82]) {
      for (const s of [-1, 1]) { const a = grp(body, s * x * .88, y, z); ball(a, col, r * 1.05, 0, -r * .15, 0, sc[0] * 1.15, 1, sc[2] * 1.1); ball(a, col, r, s * r * .1, -r * .95, 0, ...sc); a.rotation.z = s * tilt; a.userData.side = s; a.userData.tilt = tilt; rig.arms.push(a); }
    },
    tail(x, y, z) { const t = grp(body, x, y, z); rig.tail = t; return t; },
    ear(x, y, z, rz) { const e = grp(rig.head, x, y, z); e.rotation.z = rz; e.userData.base = rz; rig.ears.push(e); return e; },
    mouth(obj, base, open, smile) { rig.mouth = obj; rig.my = base; rig.mo = open; rig.smile = smile || null; obj.scale.y = base; if (smile) obj.visible = false; },
  };
  B[def.kind](c, def);
  if (def.neck) ball(body, def.body, def.neck[1], 0, def.neck[0], .02, 1, .6, .95);   // fills the crease between head and body
  if (!rig.mouth) c.mouth(new THREE.Group(), 1, 0);
  // glass bends whatever solid things it sees, so the eyes and mouth would show twice (once through the
  // glass). Marking them transparent keeps them out of what the glass refracts: only the real ones show.
  if (FINISH.mode === 'glass') g.traverse(o => { if (o.isMesh && !o.material.transmission) { o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = true; o.renderOrder = 2; } });
  g.userData.rig = rig;
  return g;
}

// a flat soft blob under the character
export function blobShadow(size = 2.4) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(40,20,40,.38)'); gr.addColorStop(1, 'rgba(40,20,40,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .01; return m;
}

// move the character: breathing, blinking, talking, a little wiggle
export function animateCharacter(rig, t, talk, wave) {
  if (rig.sprite) {   // a picture: breathe, sway a touch, blink now and then, flap the mouth while talking
    const br = Math.sin(t * 2.2) * .018;
    rig.body.scale.set(1 - br, 1 + br * 1.5, 1);
    rig.body.rotation.z = Math.sin(t * 1.3) * .03 + (talk > .05 ? Math.sin(t * 5.5) * .035 : 0) + wave * Math.sin(t * 7) * .06;
    rig.body.position.y = wave * Math.abs(Math.sin(t * 7)) * .08 + (rig.float ? .12 + Math.sin(t * 1.7) * .1 : 0);   // jelly and star drift up and down
    const blink = Math.sin(t * 1.9) > .985 || (t % 3.4) < .1;
    const k = talk > .08 && Math.sin(t * 13) > -.2 ? 'talk' : blink ? 'blink' : 'open';
    if (rig.sprite.mat.map !== rig.sprite.tex[k]) rig.sprite.mat.map = rig.sprite.tex[k];
    return;
  }
  const br = Math.sin(t * 2.2) * .02;
  rig.body.scale.set(1 - br, 1 + br * 1.6, 1 - br);
  if (rig.float) rig.g.position.y = .12 + Math.sin(t * 1.7) * .1;
  rig.head.position.y = rig.headY + br * 1.8 + (talk > .05 ? Math.abs(Math.sin(t * 9)) * .02 : 0);
  rig.head.rotation.z = Math.sin(t * 1.3) * .04 + (talk > .05 ? Math.sin(t * 5.5) * .05 : 0);
  rig.head.rotation.y = Math.sin(t * .9) * .08;
  const blink = (Math.sin(t * 1.9) > .985 || (t % 3.4) < .1) ? .12 : 1;
  rig.eyes.forEach(e => { e.scale.y += (blink - e.scale.y) * .6; });
  for (const e of rig.ears) e.rotation.z = e.userData.base + Math.sin(t * 2 + e.position.x) * .05 + (talk > .05 ? Math.sin(t * 8) * .05 : 0);
  rig.arms.forEach((a, i) => { const s = a.userData.side || (i ? 1 : -1), tl = a.userData.tilt ?? .35; a.rotation.z = s * (tl + wave * (.55 + Math.sin(t * 7 + i) * .4)); a.rotation.x = Math.sin(t * 1.6 + i) * .06; });
  rig.sway.forEach((s, i) => { s.rotation.z = Math.sin(t * 2.1 + i * 1.3) * .14; s.rotation.x = Math.sin(t * 1.7 + i) * .08; });
  if (rig.tail) rig.tail.rotation.y = Math.sin(t * 3.4) * .3;
  const o = Math.min(1, talk);
  if (rig.smile) { rig.smile.visible = o < .1; rig.mouth.visible = o >= .1; }
  rig.mouth.scale.y = rig.my * (1 + o * rig.mo);
}
