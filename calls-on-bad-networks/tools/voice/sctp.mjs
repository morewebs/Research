// Does an unordered, maxRetransmits:0 data channel stall under loss? Chrome<->Chrome through our link.
import { createLink } from './proxy.mjs';
import { launch, HOST } from './signal.mjs';
const PORT = 5391;
const link = await createLink({ port: PORT });
const browser = await launch();
const page = await browser.newPage();
await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<p>x' }));
await page.goto('http://127.0.0.1:5390/');

async function run(name, cfg) {
  link.set({ delay: 50 }); link.reset();
  const cands = await page.evaluate(async () => {
    const a = new RTCPeerConnection(), b = new RTCPeerConnection();
    const opt = { ordered: false, maxRetransmits: 0, negotiated: true, id: 1 };
    const da = a.createDataChannel('v', opt), db = b.createDataChannel('v', opt);
    const c = { a: [], b: [] };
    const gathered = Promise.all([[a, 'a'], [b, 'b']].map(([pc, k]) => new Promise((ok) => { pc.onicecandidate = (e) => { if (!e.candidate) ok(); else c[k].push(e.candidate.candidate); }; })));
    const offer = await a.createOffer(); await a.setLocalDescription(offer); await b.setRemoteDescription(offer);
    const ans = await b.createAnswer(); await b.setLocalDescription(ans); await a.setRemoteDescription(ans);
    await gathered;
    window.t = { a, b, da, db };
    return c;
  });
  const pick = (l) => { const m = l.map((s) => s.split(' ')).find((p) => p[2].toLowerCase() === 'udp' && p[4].includes('.') && p[7] === 'host' && p[4] === HOST) || l.map((s) => s.split(' ')).find((p) => p[2].toLowerCase() === 'udp' && p[4].includes('.')); return { host: m[4], port: Number(m[5]) }; };
  const A = pick(cands.a), B = pick(cands.b);
  link.pair(A, B);
  await page.evaluate(async ({ HOST, PORT, A, B }) => {
    const c = (x) => ({ candidate: `candidate:1 1 udp 2130706431 ${HOST} ${PORT} typ host`, sdpMid: '0' });
    await window.t.a.addIceCandidate(c()); await window.t.b.addIceCandidate(c());
    await new Promise((ok) => { window.t.db.readyState === 'open' ? ok() : (window.t.db.onopen = ok); });
  }, { HOST, PORT, A, B });
  link.set(cfg); link.reset();
  const out = await page.evaluate(async () => {
    const { a, da, db } = window.t;
    const got = [], sent = 500;
    db.binaryType = 'arraybuffer';
    db.onmessage = (e) => { const v = new DataView(e.data); got.push(performance.now() - v.getFloat64(4)); };
    let maxBuffered = 0;
    const start = performance.now();
    for (let i = 0; i < sent; i++) {
      while (performance.now() < start + i * 20) await new Promise((r) => setTimeout(r, 4));
      const buf = new ArrayBuffer(200), v = new DataView(buf); v.setUint32(0, i); v.setFloat64(4, performance.now());
      da.send(buf); maxBuffered = Math.max(maxBuffered, da.bufferedAmount);
    }
    await new Promise((r) => setTimeout(r, 1500));
    got.sort((x, y) => x - y);
    const q = (p) => Math.round(got[Math.min(got.length - 1, Math.floor(p * got.length))] ?? -1);
    let type = '';
    (await a.getStats()).forEach((s) => { if (s.type === 'local-candidate') type ||= s.candidateType; });
    window.t.a.close(); window.t.b.close();
    return { delivered: +(got.length / sent).toFixed(3), onTime200: +(got.filter((x) => x < 200).length / sent).toFixed(3), p50: q(0.5), p95: q(0.95), maxBuffered };
  });
  const s = link.stats().up;
  console.log(name.padEnd(12), JSON.stringify(out), 'link dropped', (s.dropped / s.pkts).toFixed(3), 'pkts', s.pkts);
}
try {
  for (const [n, c] of [['clean', {}], ['loss10', { loss: 0.1 }], ['loss20', { loss: 0.2 }], ['loss30', { loss: 0.3 }], ['loss40', { loss: 0.4 }], ['burst500', { burstMs: 500 }]])
    await run(n, { delay: 50, ...c });
} finally { await browser.close(); link.close(); process.exit(0); }
