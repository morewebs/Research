// User-space impaired UDP link: clients -> [port] -> target. Touches only its own sockets.
// Also usable as a P2P relay between two fixed endpoints (link.pair).
import dgram from 'node:dgram';

const clean = () => ({ loss: 0, burstMs: 0, burstEveryMs: 4000, delay: 25, jitter: 0, kbps: 0, queueMs: 300, block: false });

export function createLink({ port, target, seed = 1 }) {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s ^ (s << 13)) >>> 0, s = (s ^ (s >>> 17)) >>> 0, s = (s ^ (s << 5)) >>> 0) / 4294967296);
  const dir = () => ({ cfg: clean(), busyUntil: 0, pkts: 0, bytes: 0, dropped: 0 });
  const up = dir(), down = dir();
  const t0 = Date.now();
  const front = dgram.createSocket('udp4');
  const flows = new Map();
  let pair = null;
  const dead = new Set(); // addresses that stopped existing (a network switch)

  function shape(d, size, deliver) {
    const c = d.cfg, now = Date.now();
    d.pkts++; d.bytes += size + 28;
    const inBurst = c.burstMs && (now - t0) % c.burstEveryMs < c.burstMs;
    if (c.block || inBurst || rnd() < c.loss) { d.dropped++; return; }
    let wait = 0;
    if (c.kbps) {
      const start = Math.max(now, d.busyUntil);
      if (start - now > c.queueMs) { d.dropped++; return; }
      d.busyUntil = start + ((size + 28) * 8) / c.kbps;
      wait = d.busyUntil - now;
    }
    const ms = wait + c.delay + rnd() * c.jitter;
    if (ms < 1) deliver(); else setTimeout(deliver, ms);
  }
  const send = (sock, buf, p, h) => { try { sock.send(buf, p, h, () => {}); } catch { /* closed */ } };

  front.on('message', (buf, from) => {
    if (pair) {
      const toB = from.port === pair.a.port;
      const d = toB ? up : down, to = toB ? pair.b : pair.a;
      return shape(d, buf.length, () => send(front, buf, to.port, to.host));
    }
    const key = `${from.address}:${from.port}`;
    if (dead.has(key)) return;
    let flow = flows.get(key);
    if (!flow) {
      flow = dgram.createSocket('udp4');
      flow.on('message', (back) => !dead.has(key) && shape(down, back.length, () => send(front, back, from.port, from.address)));
      flow.bind(0);
      flows.set(key, flow);
    }
    shape(up, buf.length, () => send(flow, buf, target.port, target.host));
  });

  return new Promise((resolve) => front.bind(port, '0.0.0.0', () => resolve({
    up, down,
    pair: (a, b) => { pair = { a, b }; },
    // Same settings in both directions unless a side is given.
    set(cfg, side) { for (const [n, d] of [['up', up], ['down', down]]) if (!side || side === n) d.cfg = { ...clean(), ...cfg }; },
    reset() { for (const d of [up, down]) Object.assign(d, { pkts: 0, bytes: 0, dropped: 0, busyUntil: 0 }); },
    stats: () => ({ up: { pkts: up.pkts, bytes: up.bytes, dropped: up.dropped }, down: { pkts: down.pkts, bytes: down.bytes, dropped: down.dropped } }),
    // A network switch: the old path dies (every known flow) and clients must come from a new one.
    drop() { for (const k of flows.keys()) dead.add(k); },
    revive() { dead.clear(); },
    close() { front.close(); for (const f of flows.values()) f.close(); },
  })));
}

// TCP side: adds delay, counts bytes, and can freeze every open connection (a network switch).
import net from 'node:net';
export function createPipe({ port, targetPort, targetHost = '127.0.0.1', listen = '127.0.0.1', delay = 25 }) {
  const open = new Set();
  const stats = { bytes: 0 };
  let blocked = false;
  const server = net.createServer((a) => {
    const conn = { dead: blocked };
    open.add(conn);
    const b = net.connect(targetPort, targetHost);
    const forward = (from, to) => from.on('data', (d) => {
      if (conn.dead) return;
      stats.bytes += d.length;
      setTimeout(() => { if (!conn.dead && !to.destroyed) to.write(d); }, delay);
    });
    forward(a, b);
    forward(b, a);
    for (const [x, y] of [[a, b], [b, a]]) { x.on('error', () => {}); x.on('close', () => { open.delete(conn); if (!conn.dead) setTimeout(() => y.destroy(), delay); }); }
  });
  return new Promise((ok) => server.listen(port, listen, () => ok({
    stats,
    freeze() { for (const c of open) c.dead = true; },
    block(on) { blocked = on; if (on) for (const c of open) c.dead = true; },
    close() { server.close(); },
  })));
}
