import { GiftScene, THEMES, themeOf, paintFront, PEN, PEN_W, makeThumbs } from './scene.js';
import { FILLS, drawSketch } from './sketch.js';
import { CHARS, setFinish } from './chars.js';
import { THREADS, GLITTER, STICKERS, PATTERNS, stickerImage, cleanWord } from './decor.js';
import { packCard, unpackCard, blobToAudio, Recorder, MAX_SECONDS } from './share.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const scene = new GiftScene($('#c')); if (/[?&]debug/.test(location.search)) window.__gs = scene;
let card = { bs: 'clay', fn: 'clay', ch: 'dino', th: 'every', bx: THEMES[0].boxes[0], rb: THEMES[0].ribbons[0], st: [], dc: [], sk: [], sf: 0, to: '', fr: '', m: '' };
let voiceReset = () => { };
let voice = null;          // { blob, k, bytes } while making;  { blob } while viewing
let viewing = false;

/* ---------- look of the page and the box ---------- */
function applyTheme() {
  const T = themeOf(card.th);
  document.body.style.setProperty('--bg1', T.bg[0]); document.body.style.setProperty('--bg2', T.bg[1]); document.body.style.setProperty('--sink', T.ink);
  setFinish(card.fn); scene.setBoxStyle(card.bs || 'clay'); scene.setTheme(card.th); scene.setBox({ box: card.bx, rib: card.rb, strokes: card.st, decor: card.dc || [] }); scene.setCharacter(card.ch, card.sk, FILLS[card.sf || 0]);
}

/* ---------- the voice + lip movement ---------- */
let actx = null, analyser = null, audio = null, buf = null, talkUntil = 0;
function prepareAudio() {
  if (!voice || !voice.blob) { audio = null; return; }
  audio = new Audio(URL.createObjectURL(voice.blob)); audio.preload = 'auto'; audio.playsInline = true;
  ['play'].forEach(ev => audio.addEventListener(ev, () => bubble.classList.add('live'))); ['ended', 'pause'].forEach(ev => audio.addEventListener(ev, () => bubble.classList.remove('live')));
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const src = actx.createMediaElementSource(audio); analyser = actx.createAnalyser(); analyser.fftSize = 512; buf = new Uint8Array(analyser.fftSize);
    src.connect(analyser); analyser.connect(actx.destination);
  } catch (e) { analyser = null; }
}
scene.talkFn = () => {
  if (audio && !audio.paused && !audio.ended) {
    if (analyser) { analyser.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } return Math.min(1, Math.sqrt(s / buf.length) * 5.5); }
    return .35 + Math.abs(Math.sin(performance.now() / 90)) * .5;
  }
  if (performance.now() < talkUntil) return .25 + Math.abs(Math.sin(performance.now() / 95)) * .55;   // no voice: just a happy little hello
  return 0;
};
function unlockAudio() {   // phones only let sound start after a tap, so do a silent play right inside the tap
  if (actx && actx.state === 'suspended') actx.resume();
  if (audio) { audio.muted = true; audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; }); }
}
function speakNow() {
  if (actx && actx.state === 'suspended') actx.resume();
  if (audio) { audio.currentTime = 0; audio.muted = false; audio.play().catch(() => { }); }
  else talkUntil = performance.now() + 1400;
}

/* ---------- opening ---------- */
const bubble = $('#bubble'), hint = $('#hint');
function showBubble() {
  bubble.innerHTML = ''; bubble.classList.remove('live');
  if (!voice && viewing) { bubble.hidden = true; return; }
  const eq = document.createElement('span'); eq.className = 'eq'; eq.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
  const who = document.createElement('span'); who.className = 'who';
  if (!voice) who.textContent = 'No voice yet. Record one in the Voice tab';
  else if (card.fr) { who.append('A familiar voice from '); const b = document.createElement('b'); b.textContent = card.fr; who.append(b); }
  else who.textContent = 'A familiar voice, just for you';
  bubble.append(eq, who); bubble.hidden = false; bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
}
// a tiny sound made on the spot (no sound files): a glass "chink" for glass friends, a soft "thud" for clay ones
function openSound() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime + .02, out = actx.createGain(); out.gain.value = .5; out.connect(actx.destination);
    const tone = (f, t, len, vol, type = 'sine') => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); };
    if ((card.bs || 'clay') === 'glass') {   // two quick glass taps, each ringing with a few bright, slightly out-of-tune overtones
      // a short, dry clink: two little glass taps, gone almost at once
      const hit = (dt, f, vol) => {
        const t = t0 + dt, nb = actx.createBuffer(1, Math.floor(actx.sampleRate * .006), actx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const n = actx.createBufferSource(), hp = actx.createBiquadFilter(), ng = actx.createGain(); n.buffer = nb; hp.type = 'highpass'; hp.frequency.value = 4000; ng.gain.value = vol * .6; n.connect(hp); hp.connect(ng); ng.connect(out); n.start(t);
        [[1, 1, .09], [1.83, .45, .06], [2.71, .25, .04]].forEach(([r, a, len]) => tone(f * r, t, len, vol * a * .35));
      };
      hit(0, 4400, 1); hit(.06, 5100, .7);
    } else {   // clay: a short, round, low knock whose pitch drops, plus a little muffled tap
      const o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(190, t0); o.frequency.exponentialRampToValueAtTime(62, t0 + .14);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(card.bs === 'fluffy' ? .45 : .9, t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t0 + .24); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + .3);
      const nb = actx.createBuffer(1, actx.sampleRate * .05, actx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const n = actx.createBufferSource(), lp = actx.createBiquadFilter(), ng = actx.createGain(); n.buffer = nb; lp.type = 'lowpass'; lp.frequency.value = 500; ng.gain.value = .35; n.connect(lp); lp.connect(ng); ng.connect(out); n.start(t0);
    }
  } catch (e) { /* no sound is fine */ }
}
function openIt() {
  if (scene.state !== 'closed') return;
  prepareAudio(); unlockAudio(); openSound(); scene.open(); hint.hidden = true; document.body.classList.add('opened');
  setTimeout(() => { showBubble(); speakNow(); if (viewing) $('#viewerBar').hidden = false; }, 900);
}
function closeIt() {
  if (audio) { audio.pause(); } talkUntil = 0; scene.reset(); bubble.hidden = true; hint.hidden = false; document.body.classList.remove('opened');
}
scene.onTap = () => { if (scene.state === 'closed') openIt(); else if (scene.state === 'open') { showBubble(); speakNow(); } };   // tap the open box to hear it again
$('#replay').addEventListener('click', () => speakNow());

/* ---------- viewer: someone opened a link ---------- */
function startViewer() {
  let data = null;
  try { data = unpackCard(location.hash); } catch (e) { data = null; }
  if (!data) return false;
  viewing = true; card = Object.assign(card, data.card); voice = data.audio;
  document.body.dataset.mode = 'view'; scene.fit(); applyTheme();
  const tag = $('#tag'); tag.textContent = card.to ? 'For ' + card.to : 'A gift for you'; tag.hidden = false;
  hint.textContent = 'tap the box to open it'; document.title = tag.textContent + ' 🎁';
  return true;
}

/* ---------- maker ---------- */
function buildMaker() {
  // tabs
  $$('#tabs button').forEach(b => b.addEventListener('click', () => {
    $$('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + b.dataset.tab));
    if (b.dataset.tab === 'send') updateLink();
    setDecorating(b.dataset.tab === 'draw');
  }));
  // characters: each style has its own cast (small pictures are drawn once, in 3D, so they look like the real thing)
  const grid = $('#chars'), styleBox = $('#styles'), STYLES = [['clay', 'Clay'], ['glass', 'Glass'], ['fluffy', 'Fluffy']];
  const mark = () => { $$('.char', grid).forEach(b => b.classList.toggle('on', b.dataset.id === card.ch)); $('#skOpen').classList.toggle('on', card.ch === 'sketch'); $$('.chip', styleBox).forEach(x => x.classList.toggle('on', x.dataset.id === card.fn)); };
  const fillGrid = () => {
    grid.innerHTML = '';
    CHARS.filter(c => c.style === card.fn).forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'char'; b.dataset.id = c.id; b.innerHTML = `<span style="display:block;aspect-ratio:1"></span><span>${c.name}</span>`; b.onclick = () => { card.ch = c.id; card.fn = c.style; scene.setCharacter(c.id); mark(); $('#sketchBox').hidden = true; if (scene.state !== 'closed') { closeIt(); } }; grid.append(b); });
    const want = card.fn; setTimeout(() => { if (card.fn !== want) return; const th = makeThumbs(256, want); $$('.char', grid).forEach(b => { b.firstChild.outerHTML = `<img alt="" src="${th[b.dataset.id]}">`; }); setFinish(card.fn); }, 30);
    mark();
  };
  STYLES.forEach(([id, name]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = name; b.dataset.id = id; b.onclick = () => {
    card.fn = id; if (card.ch !== 'sketch') card.ch = CHARS.find(c => c.style === id).id;
    scene.setCharacter(card.ch, card.sk, FILLS[card.sf || 0]); fillGrid(); if (scene.state !== 'closed') closeIt();
  }; styleBox.append(b); });
  if (!CHARS.some(c => c.id === card.ch) && card.ch !== 'sketch') card.ch = CHARS[0].id;
  fillGrid();
  buildSketch(mark);
  // colours
  const colRow = (el, list, key) => { el.innerHTML = ''; list.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { card[key] = c; scene.setBox(key === 'bx' ? { box: c } : { rib: c }); drawPad(); marks(); }; el.append(b); }); };
  function marks(keepDots) {
    const T = themeOf(card.th);
    colRow($('#boxCols'), T.boxes, 'bx'); colRow($('#ribCols'), T.ribbons, 'rb');
    $$('#boxCols .sw').forEach((b, i) => b.classList.toggle('on', T.boxes[i] === card.bx)); $$('#ribCols .sw').forEach((b, i) => b.classList.toggle('on', T.ribbons[i] === card.rb));
    if (!keepDots) $$('.grad .dot').forEach(d => { d.hidden = true; });
  }
  marks();
  // what the box is made of
  const bst = $('#boxStyles');
  [['clay', 'Clay'], ['glass', 'Glass'], ['fluffy', 'Fluffy']].forEach(([id, name]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (id === (card.bs || 'clay') ? ' on' : ''); b.textContent = name; b.dataset.id = id; b.onclick = () => { card.bs = id; scene.setBoxStyle(id); $$('.chip', bst).forEach(x => x.classList.toggle('on', x.dataset.id === id)); }; bst.append(b); });
  gradPicker($('#boxGrad'), 'bx'); gradPicker($('#ribGrad'), 'rb');

  // mix any colour: the rainbow across, light tints at the top, deep shades at the bottom
  function gradPicker(el, key) {
    const cv = $('canvas', el), dot = $('.dot', el), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    // pastels only: soft tints at the top to gentle mid-tones at the bottom, never near-white, never loud or dark
    const img = x.createImageData(W, H);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const k = py / (H - 1), h = px / (W - 1) * 360, s = 52 + k * 10, l = 84 - k * 16;
      // hsl to rgb
      const a = s / 100 * Math.min(l / 100, 1 - l / 100), f = n => { const q = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))); };
      const i = (py * W + px) * 4; img.data[i] = f(0); img.data[i + 1] = f(8); img.data[i + 2] = f(4); img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    let down = false;
    const pick = e => {
      const r = cv.getBoundingClientRect(), px = Math.max(0, Math.min(W - 1, Math.round((e.clientX - r.left) / r.width * (W - 1)))), py = Math.max(0, Math.min(H - 1, Math.round((e.clientY - r.top) / r.height * (H - 1))));
      const d = x.getImageData(px, py, 1, 1).data, hex = '#' + [d[0], d[1], d[2]].map(n => n.toString(16).padStart(2, '0')).join('');
      card[key] = hex; scene.setBox(key === 'bx' ? { box: hex } : { rib: hex }); if (window.drawPad) window.drawPad();
      dot.hidden = false; dot.style.left = (px / (W - 1) * 100) + '%'; dot.style.top = (py / (H - 1) * 100) + '%'; dot.style.background = hex;
      marks(true); $$('.sw', el.previousElementSibling.classList.contains('swatches') ? el.previousElementSibling : el).forEach(b => b.classList.remove('on'));
    };
    cv.addEventListener('pointerdown', e => { down = true; if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId); pick(e); });
    cv.addEventListener('pointermove', e => { if (down) pick(e); });
    cv.addEventListener('pointerup', () => { down = false; }); cv.addEventListener('pointercancel', () => { down = false; });
  }

  // the front of the box: pen, cross stitch, stickers and glitter. Works on the pad below, and right on the 3D box too
  const pad = $('#pad'), px = pad.getContext('2d'); let tool = 'pen', pen = 0, size = 1, thread = 0, glit = 0, stk = 0, cur = null, pts = 0;
  const hist = [];   // which list each addition went into, so Undo takes back the very last thing
  window.drawPad = () => paintFront(px, card.bx, themeOf(card.th), card.st, card.dc); const drawPad = window.drawPad; drawPad();
  const sync = () => { scene.setBox({ strokes: card.st, decor: card.dc }); drawPad(); };
  const swRow = (el, cols, get, set) => {
    el.innerHTML = '';
    cols.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (i === get() ? ' on' : '');
      b.style.background = c === 'holo' ? 'conic-gradient(#ff9ad5,#ffe07a,#8ff0c2,#8fc8ff,#c49bff,#ff9ad5)' : c;
      if (el.id === 'glitters') b.classList.add('glit');
      b.setAttribute('aria-label', c); b.onclick = () => { set(i); $$('button', el).forEach((x, j) => x.classList.toggle('on', j === i)); }; el.append(b);
    });
  };
  swRow($('#pens'), PEN, () => pen, i => { pen = i; });
  swRow($('#threads'), THREADS, () => thread, i => { thread = i; });
  swRow($('#glitters'), GLITTER, () => glit, i => { glit = i; });
  const sizes = $('#sizes'); PEN_W.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sz' + (i === 1 ? ' on' : ''); b.innerHTML = `<i style="width:${4 + i * 4}px;height:${4 + i * 4}px"></i>`; b.onclick = () => { size = i; $$('.sz', sizes).forEach((x, j) => x.classList.toggle('on', j === i)); }; sizes.append(b); });
  const stEl = $('#stickers');
  STICKERS.forEach((id, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'stk' + (i ? '' : ' on'); b.setAttribute('aria-label', id);
    const im = new Image(); im.alt = ''; im.src = stickerImage(id, 64).toDataURL(); b.append(im);
    b.onclick = () => { stk = i; $$('.stk', stEl).forEach((x, j) => x.classList.toggle('on', j === i)); }; stEl.append(b);
  });
  const pats = $('#stitchPats'); const markPats = () => $$('.chip', pats).forEach(x => x.classList.toggle('on', card.dc.some(d => d[0] === 'p' && d[2] === x.dataset.id)));
  PATTERNS.forEach(([id, name]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.id = id; b.textContent = name;
    b.onclick = () => {
      const at = card.dc.findIndex(d => d[0] === 'p' && d[2] === id);
      if (at >= 0) card.dc.splice(at, 1); else { card.dc.push(['p', thread, id]); hist.push('dc'); }
      markPats(); sync();
    };
    pats.append(b);
  });
  const NOTES = {
    pen: 'Draw here, or right on the box up there.',
    stitch: 'Type a word and stitch it, or tap the box or the pad to stitch it right there. Drag to move it.',
    sticker: 'Pick a sticker, then tap the box (or the pad) to stick it on. Drag to move it.',
    glitter: 'Glide your finger or mouse over the box to sprinkle glitter.',
  };
  const TOOLS = [['pen', 'Pen'], ['stitch', 'Cross-stitch'], ['sticker', 'Stickers'], ['glitter', 'Glitter']], tEl = $('#decoTools');
  const setTool = id => {
    tool = id; $$('.chip', tEl).forEach(x => x.classList.toggle('on', x.dataset.id === id));
    ['stitch', 'sticker', 'glitter'].forEach(k => { $('#opt-' + k).hidden = k !== id; });
    $('#pens').hidden = id !== 'pen'; sizes.hidden = id === 'stitch'; $('#decoNote').textContent = NOTES[id];
  };
  TOOLS.forEach(([id, name]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.id = id; b.textContent = name; b.onclick = () => setTool(id); tEl.append(b); });
  setTool('pen');
  const placeWord = (x, y) => { const w = cleanWord($('#stitchText').value); if (!w) { $('#stitchText').focus(); return null; } const it = ['t', thread, x, y, w]; card.dc.push(it); hist.push('dc'); return it; };
  $('#stitchAdd').onclick = () => { if (placeWord(128, 80)) sync(); };
  // one handler for both surfaces: x, y on the 255 x 159 grid
  const clampP = ([x, y]) => [Math.max(0, Math.min(255, Math.round(x))), Math.max(0, Math.min(159, Math.round(y)))];
  function act(p, phase) {
    if (phase === 'up') { cur = null; return; }
    const [x, y] = clampP(p);
    if (phase === 'down') {
      if (pts > 2400) return;
      if (tool === 'pen') { cur = [pen, size, x, y]; card.st.push(cur); hist.push('st'); }
      else if (tool === 'glitter') { cur = ['g', glit, size, x, y]; card.dc.push(cur); hist.push('dc'); }
      else if (tool === 'sticker') { cur = ['s', stk, x, y, Math.round((Math.random() - .5) * 5), size]; card.dc.push(cur); hist.push('dc'); }
      else if (tool === 'stitch') cur = placeWord(x, y);
      pts++; sync(); return;
    }
    if (!cur) return;
    if (tool === 'sticker' || tool === 'stitch') { cur[2] = x; cur[3] = y; sync(); return; }   // drag it into place
    const n = cur.length; if (Math.abs(x - cur[n - 2]) + Math.abs(y - cur[n - 1]) < 2) return; cur.push(x, y); pts++; sync();
  }
  const pos = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 255, (e.clientY - r.top) / r.height * 159]; };
  pad.addEventListener('pointerdown', e => { try { pad.setPointerCapture(e.pointerId); } catch (err) { } act(pos(e), 'down'); });
  pad.addEventListener('pointermove', e => { if (cur) act(pos(e), 'move'); });
  const end = () => act(null, 'up'); pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  window.setDecorating = on => { scene.onPaint = on ? act : null; $('#c').style.touchAction = on ? 'none' : ''; if (on && scene.state !== 'closed') closeIt(); };
  $('#undo').onclick = () => { const k = hist.pop() || (card.dc.length ? 'dc' : 'st'); const s = card[k].pop(); if (s && k === 'st') pts -= (s.length - 2) / 2; markPats(); sync(); };
  $('#clear').onclick = () => { card.st = []; card.dc = []; hist.length = 0; pts = 0; markPats(); sync(); };

  // words
  $('#to').oninput = e => { card.to = e.target.value.trim(); }; $('#from').oninput = e => { card.fr = e.target.value.trim(); };

  // voice
  const rec = new Recorder(), recBtn = $('#rec'), info = $('#recInfo'), after = $('#recAfter'); let recording = false, preview = null;
  const setVoice = async (r) => {
    const bytes = await blobToAudio(r.blob, r.k); voice = { blob: r.blob, k: r.k, bytes: bytes.bytes }; voiceReset();
    info.textContent = `your voice · ${(performance.now() - rec.t0) / 1000 > MAX_SECONDS ? MAX_SECONDS : ((performance.now() - rec.t0) / 1000).toFixed(1)} s · ${(bytes.bytes.length / 1024).toFixed(1)} KB`; after.hidden = false; recBtn.textContent = '● Record again';
  };
  recBtn.onclick = async () => {
    if (!recording) {
      try { await rec.start(s => { info.textContent = `recording… ${s.toFixed(1)} / ${MAX_SECONDS} s`; }); } catch (e) { info.textContent = "can't use the microphone — allow it in your browser, then try again"; return; }
      recording = true; recBtn.textContent = '■ Stop'; recBtn.classList.add('live');
      rec.done.then(async r => { recording = false; recBtn.classList.remove('live'); await setVoice(r); });
    } else rec.finish();
  };
  $('#recPlay').onclick = () => { if (!voice) return; if (preview) preview.pause(); preview = new Audio(URL.createObjectURL(voice.blob)); preview.play(); };
  $('#recDel').onclick = () => { voice = null; voiceReset(); after.hidden = true; info.textContent = 'no voice yet'; recBtn.textContent = '● Record'; };

  // link, and the "make it smaller" option
  const linkBox = $('#link'), li = $('#linkInfo'), meter = $('#meter'), shrinkBtn = $('#shrink'), shrinkInfo = $('#shrinkInfo');
  let small = false, voiceSmall = null;
  const makeUrl = shrunk => {
    const c = { ch: card.ch, th: card.th, bx: card.bx, rb: card.rb };
    if (card.fn && card.fn !== 'clay') c.fn = card.fn;
    if (card.bs && card.bs !== 'clay') c.bs = card.bs;
    if (card.ch === 'sketch') { c.sk = shrunk ? thin(card.sk) : card.sk; c.sf = card.sf; }
    if (card.st.length) c.st = shrunk ? thin(card.st) : card.st;
    if (card.dc.length) c.dc = shrunk ? card.dc.map(d => d[0] === 'g' ? [d[0], ...thin([d.slice(1)])[0]] : d) : card.dc;
    if (card.to) c.to = card.to; if (card.fr) c.fr = card.fr;
    const v = shrunk && voiceSmall ? voiceSmall : voice;
    return location.href.split('#')[0] + '#' + packCard(c, v && v.bytes ? { k: v.k, bytes: v.bytes } : null);
  };
  window.updateLink = () => {
    const url = makeUrl(small); linkBox.value = url; const n = url.length, nv = !(voice && voice.bytes);
    meter.firstElementChild.style.width = Math.max(3, Math.min(100, n / 300)) + '%'; meter.classList.toggle('warn', n >= 30000);
    li.textContent = (nv ? 'No voice recorded yet, so your friend will stay quiet. Go to the Voice tab and record one. ' : '') + (n < 8000 ? 'Short and easy to send.' : n < 30000 ? 'Longish (' + Math.round(n / 1000) + 'k characters). Fine for WhatsApp, email and most chat apps.' : 'Very long (' + Math.round(n / 1000) + 'k characters). Some apps may cut it. Try making it smaller below.');
    shrinkBtn.textContent = small ? 'Back to full quality' : 'Make the link smaller';
  };
  shrinkBtn.onclick = async () => {
    if (small) { small = false; shrinkInfo.textContent = ''; updateLink(); return; }
    const before = makeUrl(false).length; shrinkBtn.disabled = true;
    try { if (voice && voice.blob && !voiceSmall) { shrinkInfo.textContent = 'squeezing your voice…'; voiceSmall = await shrinkVoice(voice.blob); } } catch (e) { voiceSmall = null; }
    small = true; shrinkBtn.disabled = false; updateLink();
    const after = linkBox.value.length, k = x => (Math.round(x / 100) / 10) + 'k';
    shrinkInfo.textContent = after < before * .97 ? 'Down from ' + k(before) + ' to ' + k(after) + ' characters.' : 'It was already about as small as it gets. A shorter recording is the best way to go smaller.';
  };
  voiceReset = () => { voiceSmall = null; small = false; shrinkInfo.textContent = ''; };
  $('#copy').onclick = async e => { updateLink(); try { await navigator.clipboard.writeText(linkBox.value); e.target.textContent = 'Copied! ✓'; } catch (err) { linkBox.select(); document.execCommand('copy'); e.target.textContent = 'Copied! ✓'; } setTimeout(() => { e.target.textContent = 'Copy link'; }, 2000); };
  if (navigator.share) { const sh = $('#share'); sh.hidden = false; sh.onclick = () => { updateLink(); navigator.share({ title: 'A gift for you', text: 'I recorded you a little gift', url: linkBox.value }).catch(() => { }); }; }
}

function buildSketch(mark) {
  const pad = $('#skpad'), px = pad.getContext('2d'); let pen = 0, size = 1, cur = null, pts = 0;
  const redraw = () => { px.fillStyle = '#fffdf9'; px.fillRect(0, 0, 512, 512); px.strokeStyle = 'rgba(0,0,0,.05)'; px.lineWidth = 1; for (let i = 64; i < 512; i += 64) { px.beginPath(); px.moveTo(i, 0); px.lineTo(i, 512); px.moveTo(0, i); px.lineTo(512, i); px.stroke(); } drawSketch(px, card.sk, 512); };
  redraw();
  $('#skOpen').onclick = () => { const b = $('#sketchBox'); b.hidden = !b.hidden; };
  const pens = $('#skPens'); PEN.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (i ? '' : ' on'); b.style.background = c; b.onclick = () => { pen = i; $$('.sw', pens).forEach((x, j) => x.classList.toggle('on', j === i)); }; pens.append(b); });
  const sizes = $('#skSizes'); PEN_W.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sz' + (i === 1 ? ' on' : ''); b.innerHTML = '<i style="width:' + (4 + i * 4) + 'px;height:' + (4 + i * 4) + 'px"></i>'; b.onclick = () => { size = i; $$('.sz', sizes).forEach((x, j) => x.classList.toggle('on', j === i)); }; sizes.append(b); });
  const fills = $('#skFills'); FILLS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (i === card.sf ? ' on' : ''); b.style.background = c; b.onclick = () => { card.sf = i; $$('.sw', fills).forEach((x, j) => x.classList.toggle('on', j === i)); }; fills.append(b); });
  const pos = e => { const r = pad.getBoundingClientRect(); return [Math.max(0, Math.min(255, Math.round((e.clientX - r.left) / r.width * 255))), Math.max(0, Math.min(255, Math.round((e.clientY - r.top) / r.height * 255)))]; };
  pad.addEventListener('pointerdown', e => { if (pts > 1800) return; pad.setPointerCapture && pad.setPointerCapture(e.pointerId); const [x, y] = pos(e); cur = [pen, size, x, y]; card.sk.push(cur); pts++; redraw(); });
  pad.addEventListener('pointermove', e => { if (!cur) return; const [x, y] = pos(e), n = cur.length; if (Math.abs(x - cur[n - 2]) + Math.abs(y - cur[n - 1]) < 2) return; cur.push(x, y); pts++; redraw(); });
  const end = () => { cur = null; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  $('#skUndo').onclick = () => { const s = card.sk.pop(); if (s) pts -= (s.length - 2) / 2; redraw(); };
  $('#skClear').onclick = () => { card.sk = []; pts = 0; redraw(); };
  $('#skMake').onclick = () => { if (!card.sk.length) { $('#skNote').textContent = 'Draw something first — a face, a monster, anything.'; return; } $('#skNote').textContent = ''; card.ch = 'sketch'; scene.setCharacter('sketch', card.sk, FILLS[card.sf]); mark(); closeIt(); openIt(); };
}
const updateLink = () => window.updateLink && window.updateLink();
const setDecorating = on => window.setDecorating && window.setDecorating(on);

if (!startViewer()) { buildMaker(); applyTheme(); }

// draw fewer points for the same shape (a straight run needs only its two ends)
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1; const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function thin(strokes) {
  return strokes.map(s => { const [c, w, ...p] = s, pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]); return [c, w, ...rdp(pts, 1.6).flat()]; });
}
// play the recording into a new recorder at a lower bitrate, so the voice takes fewer bytes
async function shrinkVoice(blob) {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  const buf = await ac.decodeAudioData(await blob.arrayBuffer());
  const dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = buf; src.connect(dest);
  const types = [['audio/webm;codecs=opus', 'w'], ['audio/ogg;codecs=opus', 'o'], ['audio/mp4', 'm']];
  const pick = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t[0])) || [undefined, 'w'];
  const mr = new MediaRecorder(dest.stream, pick[0] ? { mimeType: pick[0], audioBitsPerSecond: 8000 } : { audioBitsPerSecond: 8000 });
  const chunks = []; mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { mr.onstop = () => res(new Blob(chunks, { type: mr.mimeType })); });
  mr.start(); src.onended = () => setTimeout(() => mr.stop(), 200); src.start();
  const out = await done; ac.close();
  return { blob: out, k: pick[1], bytes: new Uint8Array(await out.arrayBuffer()) };
}
