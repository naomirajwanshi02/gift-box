// Turning a card into a link (and back), and recording the voice. No server: everything lives inside the link itself.
const enc = new TextEncoder(), dec = new TextDecoder();
export const MAX_SECONDS = 10;
const KIND = { w: 'audio/webm', m: 'audio/mp4', o: 'audio/ogg' };

export function toB64(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
}
export const packCard = (card, audio) => toB64(enc.encode(JSON.stringify(card))) + (audio ? '~' + audio.k + toB64(audio.bytes) : '');
export function unpackCard(hash) {
  const h = (hash || '').replace(/^#/, ''); if (!h) return null;
  const [a, b] = h.split('~');
  const card = JSON.parse(dec.decode(fromB64(a)));
  const audio = b ? { blob: new Blob([fromB64(b.slice(1))], { type: KIND[b[0]] || 'audio/webm' }) } : null;
  return { card, audio };
}
export async function blobToAudio(blob, k) { return { k, bytes: new Uint8Array(await blob.arrayBuffer()) }; }

export class Recorder {
  async start(onTick) {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    const opts = [['audio/webm;codecs=opus', 'w'], ['audio/ogg;codecs=opus', 'o'], ['audio/mp4', 'm']];
    const pick = opts.find(o => window.MediaRecorder && MediaRecorder.isTypeSupported(o[0])) || [undefined, 'w'];
    this.k = pick[1]; this.chunks = [];
    this.mr = new MediaRecorder(this.stream, pick[0] ? { mimeType: pick[0], audioBitsPerSecond: 14000 } : { audioBitsPerSecond: 14000 });
    this.mr.ondataavailable = e => { if (e.data.size) this.chunks.push(e.data); };
    this.t0 = performance.now(); this.mr.start();
    this.timer = setInterval(() => {
      const s = (performance.now() - this.t0) / 1000; onTick && onTick(s);
      if (s >= MAX_SECONDS) this.finish();
    }, 100);
    this.done = new Promise(res => { this.mr.onstop = () => { clearInterval(this.timer); this.stream.getTracks().forEach(t => t.stop()); res({ blob: new Blob(this.chunks, { type: this.mr.mimeType }), k: this.k }); }; });
  }
  finish() { if (this.mr && this.mr.state !== 'inactive') this.mr.stop(); return this.done; }
}
