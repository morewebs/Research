// Chrome to Chrome with RED, same link and source.
import { createLink } from './proxy.mjs';
import * as L from './signal.mjs';

const NETS = { loss5: { loss: 0.05 }, loss10: { loss: 0.1 }, loss20: { loss: 0.2 }, loss30: { loss: 0.3 }, loss40: { loss: 0.4 }, burst200: { burstMs: 200 }, burst500: { burstMs: 500 }, jitter60: { jitter: 60 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await L.launch();

async function run(scenario, red, port) {
  const link = await createLink({ port, seed: 11 });
  link.set({ delay: 25 });
  const context = await browser.newContext({ bypassCSP: true });
  const page = await context.newPage();
  await page.addInitScript(L.pageHooks, { seed: 101 });
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<p>x' }));
  await page.goto('http://127.0.0.1:5390/');
  const cands = await page.evaluate(async (red) => {
    const a = new RTCPeerConnection(), b = new RTCPeerConnection();
    const track = (await navigator.mediaDevices.getUserMedia({ audio: true })).getAudioTracks()[0];
    const tx = a.addTransceiver(track, { direction: 'sendonly' });
    const codecs = RTCRtpSender.getCapabilities('audio').codecs;
    const first = codecs.filter((c) => c.mimeType === (red ? 'audio/red' : 'audio/opus'));
    tx.setCodecPreferences([...first, ...codecs.filter((c) => !first.includes(c) && c.mimeType !== 'audio/red')]);
    const c = { a: [], b: [] };
    const gathered = Promise.all([[a, 'a'], [b, 'b']].map(([pc, k]) => new Promise((ok) => { pc.onicecandidate = (e) => { if (!e.candidate) ok(); else c[k].push(e.candidate.candidate); }; })));
    b.addEventListener('track', ({ track }) => { const el = new Audio(); el.muted = true; el.srcObject = new MediaStream([track]); el.play(); window.__el = el; });
    const offer = await a.createOffer();
    await a.setLocalDescription(offer);
    await b.setRemoteDescription(offer);
    const answer = await b.createAnswer();
    await b.setLocalDescription(answer);
    await a.setRemoteDescription(answer);
    await gathered;
    window.t = { a, b, tx };
    return c;
  }, red);
  const pick = (list) => {
    const rows = list.map((s) => s.split(' ')).filter((p) => p[2].toLowerCase() === 'udp' && p[4].includes('.') && p[7] === 'host');
    const row = rows.find((p) => p[4] === L.HOST) || rows[0];
    return { host: row[4], port: Number(row[5]) };
  };
  link.pair(pick(cands.a), pick(cands.b));
  await page.evaluate(async ([host, port]) => {
    const c = { candidate: `candidate:1 1 udp 2130706431 ${host} ${port} typ host`, sdpMid: '0' };
    await window.t.a.addIceCandidate(c);
    await window.t.b.addIceCandidate(c);
  }, [L.HOST, port]);
  await sleep(3000);
  link.set({ delay: 25, ...NETS[scenario] });
  await sleep(4000);
  link.reset();
  const from = performance.timeOrigin + performance.now();
  await sleep(20000);
  const bytes = link.stats().up;
  await sleep(3000);
  const source = await page.evaluate(() => window.__source);
  const heard = await page.evaluate(L.detect, { path: 'base', from, to: from + 23000 });
  const codec = await page.evaluate(async () => {
    const stats = [...(await window.t.a.getStats()).values()];
    const out = stats.find((s) => s.type === 'outbound-rtp');
    return stats.find((s) => s.id === out?.codecId)?.mimeType;
  });
  const line = JSON.stringify({ scenario, path: red ? 'p2p-red' : 'p2p-opus', down: L.score(source, heard, from, from + 20000), kbps: { down: Math.round((bytes.bytes * 8) / 20000) }, codec });
  console.log(line);
  await context.close();
  link.close();
}

try {
  for (const scenario of process.argv.slice(2)) await Promise.all([run(scenario, false, 5391), run(scenario, true, 5392)]);
} finally {
  await browser.close();
  process.exit(0);
}
