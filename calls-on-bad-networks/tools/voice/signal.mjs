// A speech-like source whose every 40 ms is recognisable, and the scorer that finds it again in what was played.
import { createRequire } from 'module';
import os from 'node:os';
export const { chromium } = createRequire(import.meta.url)('playwright-core');
// The address Chrome offers as its own: any non-loopback IPv4 address of this machine.
export const HOST = process.env.HOST_IP || Object.values(os.networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal).address;

export const launch = () => chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required'], ignoreDefaultArgs: [] });

// ---- in the page: the source instead of a microphone, taps on what is played, path rewriting ----
export function pageHooks({ seed, via, tcpVia, noTaps }) {
  const RATE = 48000;
  const RealPC = window.RTCPeerConnection;
  window.__pcs = [];
  window.__rec = { base: [], voice: [], capture: [] };
  window.__errors = [];
  window.__sent = [];
  const RealWorker = window.Worker;
  window.Worker = class extends RealWorker { constructor(...a) { super(...a); window.__worker = this; } };
  window.__stats = () => new Promise((ok) => {
    if (!window.__worker) return ok(null);
    const listen = (e) => { if (e.data.type === 'stats') { window.__worker.removeEventListener('message', listen); ok(e.data); } };
    window.__worker.addEventListener('message', listen);
    window.__worker.postMessage({ type: 'stats' });
  });
  const record = (ctx, node, list) => {
    if (noTaps) return; // CPU runs: the recorders would count against the listener
    const tap = ctx.createScriptProcessor(1024, 1, 1);
    let offset = Infinity;
    tap.onaudioprocess = (e) => {
      const data = e.inputBuffer.getChannelData(0).slice();
      const wall = performance.timeOrigin + performance.now();
      offset = Math.min(offset, wall - e.playbackTime * 1000);
      list.push({ at: e.playbackTime * 1000, data, offset: () => offset });
    };
    const mute = ctx.createGain();
    mute.gain.value = 0;
    node.connect(tap);
    connect.call(tap, mute);
    connect.call(mute, ctx.destination);
  };
  const connect = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  AudioNode.prototype.connect = function (target, ...rest) {
    const out = connect.call(this, target, ...rest);
    if (target instanceof AudioWorkletNode) record(this.context, this, window.__rec.capture);
    if (target instanceof AudioDestinationNode && !tapped.has(this.context)) {
      tapped.add(this.context);
      record(this.context, this, window.__rec.voice);
    }
    return out;
  };
  let baseContext = null;
  const rewrite = (sdp) => sdp.split('\r\n').flatMap((line) => {
    if (!line.startsWith('a=candidate') || !via) return [line];
    const p = line.split(' ');
    const tcp = p[2].toLowerCase() === 'tcp';
    const to = tcp ? tcpVia : via;
    if (!to) return [];
    p[4] = to[0];
    p[5] = String(to[1]);
    return [p.join(' ')];
  }).join('\r\n');
  window.RTCPeerConnection = class extends RealPC {
    constructor(...args) {
      super(...args);
      window.__pcs.push(this);
      this.addEventListener('track', ({ track }) => {
        if (track.kind !== 'audio') return;
        baseContext ??= new AudioContext({ sampleRate: RATE });
        baseContext.resume();
        record(baseContext, baseContext.createMediaStreamSource(new MediaStream([track])), window.__rec.base);
      });
    }
    setRemoteDescription(d) { return super.setRemoteDescription({ type: d.type, sdp: rewrite(d.sdp) }); }
  };
  if (via) {
    // The server must learn this browser only through the link.
    const send = WebSocket.prototype.send;
    WebSocket.prototype.send = function (data) {
      if (typeof data === 'string') {
        const m = JSON.parse(data);
        if (m.type === 'ice_candidate') return undefined;
        if (m.sdp) return send.call(this, JSON.stringify({ ...m, sdp: m.sdp.split('\r\n').filter((l) => !l.startsWith('a=candidate')).join('\r\n') }));
      }
      return send.call(this, data);
    };
  }

  // Speech-like source: a new pair of tones every 40 ms, with pauses, so each moment is identifiable.
  let s = seed;
  const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const SYMBOL = RATE * 0.04;
  const symbols = [];
  for (let i = 0; i < 1500; i++) symbols.push(i % 40 >= 32 ? null : [Math.floor(rnd() * 20), Math.floor(rnd() * 20)]);
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  let source = null;
  navigator.mediaDevices.getUserMedia = async (c) => {
    if (!c.audio) return real(c);
    window.__constraints = c.audio;
    if (!source) {
      const ctx = new AudioContext({ sampleRate: RATE });
      const buffer = ctx.createBuffer(1, symbols.length * SYMBOL, RATE);
      const out = buffer.getChannelData(0);
      symbols.forEach((sym, i) => {
        if (!sym) return;
        const f1 = 300 + sym[0] * 60, f2 = 1600 + sym[1] * 100;
        for (let k = 0; k < SYMBOL; k++) {
          const env = Math.min(1, k / 160, (SYMBOL - k) / 160);
          out[i * SYMBOL + k] = env * (0.22 * Math.sin((2 * Math.PI * f1 * k) / RATE) + 0.14 * Math.sin((2 * Math.PI * f2 * k) / RATE));
        }
      });
      const dest = ctx.createMediaStreamDestination();
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.loop = true;
      connect.call(node, dest);
      await ctx.resume();
      const at = ctx.currentTime + 0.05;
      node.start(at);
      window.__source = { wall: performance.timeOrigin + performance.now() + (at - ctx.currentTime) * 1000, symbols, symbolMs: 40 };
      source = dest.stream.getAudioTracks()[0];
    }
    return new MediaStream([source.clone()]);
  };
}

/** Recorded sound as detected tone pairs, one look every 10 ms. Runs in the page. */
export function detect({ path, from, to }) {
  const RATE = 48000, WIN = 960, HOP = 480;
  const blocks = window.__rec[path];
  if (!blocks.length) return [];
  const offset = blocks[0].offset();
  const found = [];
  const power = (x, f) => {
    const c = 2 * Math.cos((2 * Math.PI * f) / RATE);
    let a = 0, b = 0;
    for (let i = 0; i < x.length; i++) { const v = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN)) + c * a - b; b = a; a = v; }
    return (a * a + b * b - c * a * b) / (WIN * WIN / 16);
  };
  const window_ = new Float32Array(WIN);
  // Blocks from several taps (one per remote track) overlap in time; mix them on a common line.
  const start = Math.floor(((from - offset) * RATE) / 1000), length = Math.ceil(((to - from) * RATE) / 1000);
  const line = new Float32Array(length);
  for (const b of blocks) {
    const at = Math.round((b.at * RATE) / 1000) - start;
    for (let i = 0; i < b.data.length; i++) if (at + i >= 0 && at + i < length) line[at + i] += b.data[i];
  }
  for (let p = 0; p + WIN <= length; p += HOP) {
    window_.set(line.subarray(p, p + WIN));
    const best = (base, step) => {
      let top = 0, sum = 0, index = 0;
      for (let k = 0; k < 20; k++) { const v = power(window_, base + k * step); sum += v; if (v > top) { top = v; index = k; } }
      return { index, ok: top > 0.0004 && top > 0.35 * sum };
    };
    const a = best(300, 60), b = best(1600, 100);
    if (a.ok && b.ok) found.push([from + (p / RATE) * 1000, a.index, b.index]);
  }
  return found;
}

/** Share of the speech sent between `from` and `to` that came out, and how long it took. */
export function score(source, heard, from, to) {
  const byPair = new Map();
  for (const [t, a, b] of heard) { const k = a * 20 + b; if (!byPair.has(k)) byPair.set(k, []); byPair.get(k).push(t); }
  const sent = [];
  for (let n = Math.ceil((from - source.wall) / source.symbolMs); source.wall + n * source.symbolMs < to; n++) {
    const sym = source.symbols[n % source.symbols.length];
    if (sym) sent.push({ t: source.wall + n * source.symbolMs, k: sym[0] * 20 + sym[1] });
  }
  const has = (s, d) => (byPair.get(s.k) || []).some((t) => Math.abs(t - s.t - d) <= 45);
  const delays = [];
  let delivered = 0, onTime = 0;
  // The delay may move, so it is found again for every 0.5 s of speech.
  for (let i = 0; i < sent.length;) {
    const block = [];
    const end = sent[i].t + 500;
    while (i < sent.length && sent[i].t < end) block.push(sent[i++]);
    let best = 0, bestD = null;
    for (let d = 0; d <= 2500; d += 10) {
      const n = block.filter((s) => has(s, d)).length;
      if (n > best) { best = n; bestD = d; }
    }
    if (bestD === null || best < Math.min(2, block.length)) continue;
    // Middle of the run of equally good delays.
    let last = bestD;
    while (block.filter((s) => has(s, last + 10)).length === best) last += 10;
    const d = (bestD + last) / 2;
    for (const s of block) if (has(s, d)) { delivered++; delays.push(d); if (d <= 450) onTime++; }
  }
  delays.sort((a, b) => a - b);
  const q = (p) => (delays.length ? Math.round(delays[Math.floor(p * (delays.length - 1))]) : null);
  return { n: sent.length, delivered: +(delivered / sent.length).toFixed(3), under450: +(onTime / sent.length).toFixed(3), p50: q(0.5), p95: q(0.95) };
}

