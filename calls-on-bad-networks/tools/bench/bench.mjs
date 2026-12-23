#!/usr/bin/env node
// node bench.mjs --site <dir with dist> --server <linux binary> --name <label> [--quick] [--only id,prefix*] [--keep-going]
import { createRequire } from 'module';
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { scenarios, quick } from './scenarios.mjs';
import { report } from './report.mjs';
import { LABELS, createCall } from './app.mjs';   // everything that is specific to the app under test
const { chromium } = createRequire(import.meta.url)('playwright-core');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const flag = (k) => argv.includes('--' + k);
const site = arg('site'), server = arg('server'), name = arg('name');
const selftestOnly = argv[0] === 'selftest';
if (!selftestOnly && !(site && server && name)) {
  console.error('usage: node bench.mjs --site <dir with dist> --server <linux binary> --name <label> [--quick] [--only ids]\n       node bench.mjs selftest --site <dir> --server <binary>\n       node compare.mjs <labelA> <labelB>');
  process.exit(2);
}
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const thresholds = JSON.parse(fs.readFileSync(path.join(HERE, 'thresholds.json')));
const wslPath = (p) => path.resolve(p).replace(/^(\w):/, (_, d) => `/mnt/${d.toLowerCase()}`).replace(/\\/g, '/');
const IP = execFileSync('wsl.exe', ['-e', 'hostname', '-I']).toString().trim().split(/\s+/)[0];
const WEB = [5380, 5381, 5382, 5383];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ------------------------------------------------------------------ lab (WSL)
function startLab() {
  const p = spawn('wsl.exe', ['-e', 'python3', wslPath(path.join(HERE, 'lab.py')), wslPath(site), wslPath(server), IP], { stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', n = 0, err = '';
  const waiting = new Map();
  const ready = new Promise((ok, bad) => {
    p.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
        if (m.ready) ok();
        else if (m.fatal) bad(new Error(m.fatal));
        else { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w[1](new Error(m.error)) : w[0](m.out); }
      }
    });
    p.on('exit', () => bad(new Error('lab exited: ' + err.slice(-1500))));
  });
  p.stderr.on('data', (d) => { err = (err + d).slice(-20000); if (process.env.SERVERLOG) fs.appendFileSync(process.env.SERVERLOG, d); });
  const call = (cmd, o = {}) => new Promise((ok, bad) => { const id = ++n; waiting.set(id, [ok, bad]); p.stdin.write(JSON.stringify({ id, cmd, ...o }) + '\n'); });
  const stop = () => new Promise((r) => { if (p.exitCode !== null) return r(); p.on('exit', r); p.stdin.end(); setTimeout(() => { p.kill(); r(); }, 8000); });
  return { ready, call, stop, errors: () => err };
}

// Pages are served from 127.0.0.1 (a secure context, so the Secure login cookie works as on the live site).
// A byte-for-byte relay; the impairment is all in the lab behind it.
const socks = WEB.map(() => new Set());
// close this person's connections at the browser end; httpOnly keeps the WebSocket, as Chrome flushing its pool would
function dropSockets(i, httpOnly) { for (const c of socks[i]) if (!(httpOnly && c.ws)) c.destroy(); }
function relays() {
  return Promise.all(WEB.map((port, i) => new Promise((ok, bad) => {
    const s = net.createServer((c) => {
      const u = net.connect(port, IP);
      socks[i].add(c);
      c.once('data', (d) => { c.ws = d.subarray(0, 8).toString() === 'GET /ws/'; });
      c.on('close', () => socks[i].delete(c));
      for (const [x, y] of [[c, u], [u, c]]) { x.setNoDelay(true); x.pipe(y); x.on('error', () => y.destroy()); x.on('close', () => y.destroy()); }
    });
    s.on('error', bad);
    s.listen(port, '127.0.0.1', () => { s.unref(); ok(s); });
  })));
}

// ------------------------------------------------------------------ voice signal: never silent, so it needs no gap correction
function writeVoice(file) {
  const sr = 48000, secs = 10, n = sr * secs, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (2 * Math.PI * (190 + 60 * Math.sin(2 * Math.PI * 0.7 * t) + 25 * Math.sin(2 * Math.PI * 2.3 * t))) / sr;
    const env = 0.7 + 0.3 * Math.sin(2 * Math.PI * 4 * t);
    const v = env * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.35 * Math.sin(3 * ph) + 0.25 * Math.sin(5 * ph)) / 2.1;
    b.writeInt16LE(Math.round(v * 16000), 44 + i * 2);
  }
  fs.writeFileSync(file, b);
}

// ------------------------------------------------------------------ browsers and people
const VOICE = path.join(HERE, '.tmp', `voice-${process.pid}.wav`);
const PROBE = fs.readFileSync(path.join(HERE, 'probe.js'), 'utf8');
const origin = (i) => `http://127.0.0.1:${WEB[i]}`;   // localhost: a secure context, so the Secure refresh cookie works as on the live site
const servers = [], browsers = [];
async function browser(i) {
  const s = await chromium.launchServer({ executablePath: CHROME, headless: true, host: '127.0.0.1',
    // always muted: the machine's speakers must stay silent. What is "heard" is read from the received tracks.
    args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${VOICE}`,
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  servers[i] = s;
  browsers[i] = await chromium.connect(s.wsEndpoint());
}

class Person {
  constructor(i) { this.i = i; this.key = i ? 'S' + i : 'T'; this.ids = new Set(); this.ev = []; this.st = []; this.srcs = new Set(); this.errors = []; }
  async open(storageState) {
    if (!browsers[this.i]?.isConnected()) await browser(this.i);
    this.ctx = await browsers[this.i].newContext({ viewport: { width: 1280, height: 800 }, storageState });
    await this.ctx.addInitScript({ content: PROBE });
    this.page = await this.ctx.newPage();
    this.page.on('pageerror', (e) => this.errors.push(String(e).slice(0, 200)));
    this.page.on('console', (m) => { if (process.env.MLOG && /^media (ice|restart|path|false|quality)/.test(m.text())) console.log('  M', this.i, Date.now() % 1000000, m.text().slice(0, 1500)); if (process.env.DBG && m.text().startsWith('MC ')) console.log('MC', this.i, Date.now() % 100000, m.text().slice(3, 200)); });
  }
  async button(re, timeout = 15000) { await this.page.getByRole('button', { name: re }).first().click({ timeout }); }
  async login() {
    const p = this.page;
    await p.locator('input').nth(0).fill(this.creds[0]); await p.locator('input').nth(1).fill(this.creds[1]);
    await p.getByRole('button', { name: LABELS.signIn, exact: true }).click();
    await p.waitForFunction(() => !document.querySelector('input[type=password]'), null, { timeout: 20000 });
  }
  async lobby(code) {
    await this.page.goto(`${origin(this.i)}/?room=${code}`);
    // Newer lobby: both may already be on. Turn on whatever is off.
    await this.page.getByRole('button', { name: LABELS.join }).first().waitFor({ timeout: 20000 });
    const mic = this.page.getByRole('button', { name: LABELS.mic });
    await mic.first().waitFor({ timeout: 20000 });
    await this.page.waitForTimeout(700);
    for (const name of [LABELS.micOn, LABELS.cameraOn]) {
      const off = this.page.getByRole('button', { name });
      if (await off.count()) await off.first().click();
    }
  }
  async prepare(creds, code) {
    this.creds = creds; this.code = code;
    await this.open();
    await this.page.goto(`${origin(this.i)}/`);
    // Setup happens on a clean link, yet a login has been seen to hang now and then: try once more and say so.
    try { await this.login(); } catch {
      this.hung = true;
      await this.page.goto(`${origin(this.i)}/`);
      if (await this.page.locator('input[type=password]').count()) await this.login();
    }
    await this.lobby(code);
  }
  async join() { const t = Date.now(); await this.button(LABELS.join); return t; }
  async drain() {
    let d;
    try { d = await this.page.evaluate(() => window.__bench?.drain()); } catch { return; }
    if (!d) return;
    if (d.self) this.ids.add(d.self);
    for (const e of d.ev) { this.ev.push(e); this.srcs.add(e[1]); }
    this.st.push(...d.st);
  }
  hush(t = Date.now()) { for (const s of this.srcs) this.ev.push([t, s, 0]); }   // page gone: it hears nothing
  // what a passive user would do as a last resort: reload and tap back in
  async byHand() {
    await this.drain(); this.hush();
    let taps = 1;
    dropSockets(this.i);                       // as if they switched the radio off and on first
    await this.page.reload();
    await sleep(1500);
    if (await this.page.locator('input[type=password]').count()) { await this.login(); taps++; await this.page.goto(`${origin(this.i)}/?room=${this.code}`); }
    await this.lobby(this.code); taps += 2;
    await this.join(); taps++;
    return taps;
  }
}


// ------------------------------------------------------------------ measurements
// stretches [from,to] in which listener L heard source person S inside [a,b]
function heard(L, S, a, b) {
  const on = new Map(), out = [];
  let n = 0, from = 0;
  for (const [t, src, v] of L.ev) {
    if (!S.ids.has(src) || !!on.get(src) === !!v) continue;
    on.set(src, v);
    const was = n;
    n += v ? 1 : -1;
    if (!was && n) from = t;
    if (was && !n) out.push([from, t]);
  }
  if (n) out.push([from, b]);
  return out.map(([x, y]) => [Math.max(x, a), Math.min(y, b)]).filter(([x, y]) => y > x);
}
function gaps(iv, a, b) {
  const g = [];
  let at = a;
  for (const [x, y] of iv) { if (x > at) g.push([at, x]); at = Math.max(at, y); }
  if (b > at) g.push([at, b]);
  return g;
}
const r1 = (x) => Math.round(x * 10) / 10;
function voice(L, S, a, b) {
  const g = gaps(heard(L, S, a, b), a, b);
  let conc = 0, total = 0;
  for (const s of L.st) if (s.kind === 'audio' && S.ids.has(s.src) && s.t > a && s.t <= b + 250) { conc += s.conc - s.silent; total += s.total; }
  return { audible: r1(100 - (100 * g.reduce((n, [x, y]) => n + y - x, 0)) / (b - a)), silence: Math.round(Math.max(0, ...g.map(([x, y]) => y - x))), conceal: total ? r1((100 * conc) / total) : 100 };
}
function video(L, S, a, b) {
  const rows = L.st.filter((s) => s.kind === 'video' && S.ids.has(s.src) && s.t > a && s.t <= b);
  const live = rows.filter((s) => s.frames > 0);
  const med = (k) => live.map((s) => s[k]).sort((x, y) => x - y)[live.length >> 1] || 0;
  const g = gaps(live.map((s) => [s.t - 500, s.t]), a, b).filter(([x, y]) => y - x > 1000);
  return { fps: r1((1000 * rows.reduce((n, s) => n + s.frames, 0)) / (b - a)), w: med('w'), h: med('h'), freeze: r1((100 * g.reduce((n, [x, y]) => n + y - x, 0)) / (b - a)) };
}
const worst = (list, k, low) => (list.length ? (low ? Math.min : Math.max)(...list.map((v) => v[k])) : null);
function metrics(people, X, a, b, share) {
  const rest = people.filter((p) => p !== X);
  const into = rest.map((s) => voice(X, s, a, b)), out = rest.map((l) => voice(l, X, a, b));
  const others = rest.flatMap((l) => rest.filter((s) => s !== l).map((s) => voice(l, s, a, b)));
  if (process.env.DBG) for (const p of people) { const last = (k, f) => p.st.filter((x) => x.kind === k && (!f || f(x))).at(-1); const series = p.st.filter((x) => x.kind === 'pair').map((x) => x.avail); console.log('P', p.i, 'avail', series.filter((_, i) => i % 6 === 0).join(','), 'send', JSON.stringify(['l', 'h', undefined].map((r) => last('send', (x) => x.rid === r)).filter(Boolean).map((x) => [x.rid, x.w, x.fps, x.kbps, x.limit, x.active, x.enc])), 'rr', JSON.stringify(['audio', 'video'].map((k) => last('rr', (x) => x.k === k)).filter(Boolean).map((x) => [x.k, x.lost, x.of, x.frac, x.rid])), 'rtt', last('pair')?.rtt); const by = {}; for (const x of p.st.filter((x) => x.kind === 'video' && x.t > a && x.t <= b)) by[String(x.src).slice(-4)] = (by[String(x.src).slice(-4)] || 0) + x.frames; console.log('   sees', JSON.stringify(by)); }
  const m = {};
  for (const [k, v] of [['in', into], ['out', out], ['others', others]]) {
    if (!v.length) continue;
    m[k + 'Audible'] = worst(v, 'audible', true);
    m[k + 'SilenceMs'] = worst(v, 'silence');
    m[k + 'Conceal'] = worst(v, 'conceal');
  }
  // video: what the impaired person receives; if they are the host (upload fault), what others get from them
  const T = people[0];
  const pairs = X === T ? rest.map((l) => [l, T]) : rest.map((s) => [X, s]);
  const cams = pairs.filter(([, s]) => !(share && s === T)).map(([l, s]) => video(l, s, a, b));
  if (cams.length) Object.assign(m, { camFps: worst(cams, 'fps', true), camWidth: worst(cams, 'w', true), camHeight: worst(cams, 'h', true), camFreeze: worst(cams, 'freeze') });
  if (share) { const v = video(X, T, a, b); Object.assign(m, { shareFps: v.fps, shareWidth: v.w, shareHeight: v.h, shareFreeze: v.freeze }); }
  // what the impaired person's own camera or screen encoder was aiming for, and why it held back
  const sent = X.st.filter((s) => s.kind === 'send' && s.t > a && s.t <= b && s.kbps);
  if (sent.length) {
    const mid = (k) => sent.map((s) => s[k]).sort((x, y) => x - y)[sent.length >> 1];
    const why = {};
    for (const s of sent) why[s.limit] = (why[s.limit] || 0) + 1;
    Object.assign(m, { sendKbps: mid('kbps'), sendWidth: mid('w'), sendFps: mid('fps'), sendLimit: Object.entries(why).sort((x, y) => y[1] - x[1])[0][0] });
  }
  return m;
}

// ------------------------------------------------------------------ running
async function waitFor(people, cond, timeout, step = 100) {
  const t = Date.now();
  while (Date.now() - t < timeout) {
    await Promise.all(people.map((p) => p.drain()));
    const r = cond();
    if (r !== undefined && r !== null && r !== false) return r;
    await sleep(step);
  }
  return null;
}
const firstHeard = (L, S, from) => heard(L, S, from, Date.now())[0]?.[0] ?? null;
// first moment at or after `from` at which every listed pair has been audible without a break for `stable` ms
function backSince(pairs, from, stable = 2000) {
  const now = Date.now();
  let at = from;
  for (let again = true; again;) {
    again = false;
    for (const [L, S] of pairs) {
      const bad = gaps(heard(L, S, at, now), at, now).filter(([x, y]) => y - x >= 100).find(([x]) => x < at + stable);
      if (bad) { at = bad[1]; again = true; }
      if (at + stable > now) return null;
    }
  }
  return at;
}
async function watch(people, ms) { const t = Date.now(); while (Date.now() - t < ms) { await Promise.all(people.map((p) => p.drain())); await sleep(500); } }

async function run(lab, sc, isQuick) {
  const guests = sc.guests ?? (sc.switchers ? 3 : 2);
  const people = Array.from({ length: guests + 1 }, (_, i) => new Person(i));
  const [T, S1] = people;
  const X = sc.who === 'T' ? T : S1;
  const res = { id: sc.id, metrics: {}, notes: [] };
  const m = res.metrics;
  const link = (p, l) => lab.call('set', { person: p.i, link: l });
  let base;
  // a hung page must fail this scenario, not the whole run
  const watchdog = setTimeout(() => { res.notes.push('scenario watchdog fired'); for (const p of people) p.ctx?.close().catch(() => {}); }, 12 * 60000);
  try {
    for (const p of WEB.keys()) await lab.call('set', { person: p, link: {} });
    base = await lab.call('stats');
    const call = await createCall(origin(0), guests);
    await Promise.all(people.map((p) => p.prepare(call.creds[p.i], call.code)));
    for (const p of people) if (p.hung) res.notes.push(`${p.key}: the first login got no answer in 20 s on a clean link; retried`);
    // switchers carry their added delay from the start
    if (sc.switchers) for (const k of sc.switchers) await link(people.find((p) => p.key === k), sc.link);
    for (const p of people) if (p !== X) await p.join();
    const first = people.filter((p) => p !== X);
    const two = [first[0], first[1] ?? first[0]];
    if (!(await waitFor(first, () => two[0] === two[1] || (firstHeard(two[0], two[1], 0) && firstHeard(two[1], two[0], 0)), 25000))) res.notes.push('clean participants did not hear each other within 25 s');
    if (sc.share && X !== T) { await T.button(LABELS.share); }
    if (sc.link && !sc.switchers) await link(X, sc.link);                    // join happens on the impaired link
    const src = X === T ? people[1] : T;
    const tJoin = await X.join();
    const got = await waitFor(people, () => { const x = firstHeard(X, src, tJoin), y = firstHeard(src, X, tJoin); return x && y ? [x, y] : null; }, 45000);
    const h = firstHeard(X, src, tJoin), hb = firstHeard(src, X, tJoin);
    m.joinMs = h ? h - tJoin : 45000;
    m.joinHeardMs = hb ? hb - tJoin : 45000;
    if (!got) res.notes.push('no two-way sound within 45 s of tapping join');
    if (sc.share && X === T) await T.button(LABELS.share);
    const settle = isQuick ? 3000 : 8000;
    const pairs = (list) => list.flatMap((p) => p === T ? [] : [[p, T], [T, p]]);
    const limit = 30000;

    // wait until sound is back after a fault ended at `end`; fall back to reload like a user would
    async function recover(end, check, who = X) {
      let at = await waitFor(people, () => backSince(check, end), limit, 250);
      if (at === null) {
        m.manual = (m.manual || 0) + (await who.byHand());
        res.notes.push(`no recovery ${limit / 1000} s after the fault ended; reloaded by hand`);
        at = await waitFor(people, () => backSince(check, end + limit), 30000, 250);
      }
      return at === null ? 90000 : Math.max(0, Math.round(at - end));
    }

    if (!sc.fault) {
      await watch(people, settle);
      const a = Date.now();
      await watch(people, (sc.secs ?? 20) * 1000);
      Object.assign(m, metrics(people, X, a, Date.now(), sc.share));
      m.manual = 0;
    } else {
      await watch(people, 6000);
      const a = Date.now();
      if (sc.fault === 'switch') {
        const sw = sc.switchers.map((k) => people.find((p) => p.key === k));
        const values = [];
        m.manual = 0;
        for (let rep = 0; rep < sc.reps; rep++) {
          const t0 = Date.now();
          await Promise.all(sw.map((p) => lab.call('flush', { person: p.i })));
          // the noticed variant: Chrome drops its pooled HTTP connections on a network change and fires offline/online
          if (sc.variant === 'events') await Promise.all(sw.map((p) => { dropSockets(p.i, true); return p.page.evaluate(() => { window.dispatchEvent(new Event('offline')); setTimeout(() => window.dispatchEvent(new Event('online')), 50); }); }));
          await watch(people, 700);                       // let the silence show up
          await Promise.all(sw.map(async (p) => {
            const check = [[p, T], [T, p]];
            let at = await waitFor(people, () => backSince(check, t0 + 100), limit, 200);
            let manual = false;
            if (at === null) { manual = true; m.manual += await p.byHand(); at = await waitFor(people, () => backSince(check, t0 + limit), 30000, 200); }
            // the outage is the end of the last real silence that started before sound was stable again
            const dir = ([L, S]) => { const g = gaps(heard(L, S, t0, at ?? Date.now()), t0, at ?? Date.now()).filter(([x, y]) => y - x >= 60).at(-1); return g ? Math.round(g[1] - t0) : 0; };
            values.push({ rep, who: p.key, hearMs: dir(check[0]), heardMs: dir(check[1]), ms: at === null ? 90000 : Math.max(dir(check[0]), dir(check[1])), manual });
          }));
          await watch(people, 2000);
          log(`   switch rep ${rep + 1}/${sc.reps}:`, values.filter((v) => v.rep === rep).map((v) => `${v.who} ${v.ms}${v.manual ? ' (by hand)' : ''}`).join(', '));
        }
        const s = values.map((v) => v.ms).sort((x, y) => x - y);
        const med = (l) => { const q = [...l].sort((x, y) => x - y); return Math.round((q[(q.length - 1) >> 1] + q[q.length >> 1]) / 2); };
        Object.assign(m, { soundBackMedianMs: med(s), soundBackWorstMs: s.at(-1), soundBackBestMs: s[0], hearAgainMedianMs: med(values.map((v) => v.hearMs)), heardAgainMedianMs: med(values.map((v) => v.heardMs)), reps: s.length });
        const control = people[3];
        const c = [voice(control, T, a, Date.now()), voice(T, control, a, Date.now())];
        Object.assign(m, { othersAudible: worst(c, 'audible', true), othersSilenceMs: worst(c, 'silence') });
        res.switches = values;
      } else {
        let end;
        if (sc.fault === 'outage') {
          await link(X, { dark: true });
          if (process.env.DBG) console.log('DARK', Date.now() % 100000);
          await watch(people, sc.outage * 1000);
          end = Date.now();
          await link(X, {});
        } else if (sc.fault === 'udpcut') {
          end = Date.now();
          await link(X, { blockUdp: true });
          await watch(people, 1000);
        } else if (sc.fault === 'restart') {
          await lab.call('restart', { down: 3 });
          end = Date.now();
        } else if (sc.fault === 'kill') {
          await X.drain();
          const state = await X.ctx.storageState();
          await servers[X.i].kill();
          X.hush();
          await watch(people.filter((p) => p !== X), 3000);
          end = Date.now();
          await X.open(state);
          await X.page.goto(`${origin(X.i)}/?room=${X.code}`);
          await sleep(1000);
          let taps = 0;
          if (await X.page.locator('input[type=password]').count()) { await X.login(); taps++; await X.page.goto(`${origin(X.i)}/?room=${X.code}`); res.notes.push('had to log in again'); }
          await X.page.getByRole('button', { name: LABELS.join }).first().waitFor({ timeout: 20000 });
          // the lobby remembers nothing about devices: the person has to switch the mic back on before joining
          const mic = X.page.getByRole('button', { name: LABELS.micOn });
          if (await mic.count()) { await mic.first().click(); taps++; }
          const cam = X.page.getByRole('button', { name: LABELS.cameraOn });
          if (await cam.count()) await cam.first().click();
          await X.join(); taps++;
          res.notes.push(`taps after reopening: ${taps} (join included)`);
          m.manual = taps - 1;                        // the join tap itself cannot be avoided
        }
        const check = sc.fault === 'restart' ? pairs(people) : [[X, T], [T, X]];
        m.recoverMs = await recover(end, check);
        m.manual ??= 0;
        await watch(people, 3000);
        // for information: what the fault sounded like, from just before it until now
        const whole = [voice(X, T, a, Date.now()), voice(T, X, a, Date.now())];
        Object.assign(m, { inSilenceMs: whole[0].silence, outSilenceMs: whole[1].silence });
        const rest = people.filter((p) => p !== X);
        if (sc.fault !== 'restart') {
          const o = rest.flatMap((l) => rest.filter((s) => s !== l).map((s) => voice(l, s, a, Date.now())));
          Object.assign(m, { othersAudible: worst(o, 'audible', true), othersSilenceMs: worst(o, 'silence') });
        }
      }
    }
    await Promise.all(people.map((p) => p.drain()));
    if (process.env.BENCH_DUMP) fs.writeFileSync(path.join(HERE, '.tmp', `dump-${sc.id}.json`), JSON.stringify(people.map((p) => ({ key: p.key, ids: [...p.ids], ev: p.ev, st: p.st }))));
    // the lab counts what it carried, which shows the transport really used and that nothing went around it
    const carried = await lab.call('stats');
    for (const p of people) {
      const used = Object.entries(carried[p.i]).map(([k, v]) => [k, v - base[p.i][k]]).sort((x, y) => y[1] - x[1]);
      if (p === X) res.path = used.filter(([, v]) => v > 20000).map(([k, v]) => `${k} ${Math.round(v / 1024)} KiB`).join(', ');
      if (used[0][1] < 20000) res.notes.push(`INVALID: ${p.key} media did not pass through the lab`);
      if (p.errors.length) res.notes.push(`${p.key} page errors: ${p.errors.slice(0, 2).join(' | ')}`);
    }
  } catch (e) {
    res.error = e.message.split('\n')[0].slice(0, 300);
    log('   ERROR', res.error);
    for (const p of people) await p.page?.screenshot({ path: path.join(HERE, '.tmp', `error-${sc.id}-${p.key}.png`) }).catch(() => {});
  } finally {
    clearTimeout(watchdog);
    for (const p of people) await p.ctx?.close().catch(() => {});
  }
  return res;
}

function judge(res) {
  const rules = { ...thresholds._all };
  const key = Object.keys(thresholds).filter((k) => res.id === k || (k.endsWith('-') && res.id.startsWith(k))).sort((a, b) => b.length - a.length)[0];
  Object.assign(rules, thresholds[key]);
  res.checks = Object.entries(rules).filter(([k]) => k in res.metrics).map(([k, [op, lim]]) => {
    const v = res.metrics[k];
    return { metric: k, value: v, op, limit: lim, pass: v !== null && (op === '<=' ? v <= lim : v >= lim) };
  });
  const missing = Object.keys(thresholds[key] || {}).filter((k) => !(k in res.metrics));
  res.pass = !res.error && !missing.length && res.checks.every((c) => c.pass) && !res.notes.some((n) => n.startsWith('INVALID'));
  return res;
}

// ------------------------------------------------------------------ proof that the impairment is real (no app involved)
async function selftest() {
  const dgram = await import('dgram');
  const port = WEB[3];
  const set = (l) => lab.call('set', { person: 3, link: l });
  const sock = dgram.createSocket('udp4');
  sock.bind(); await new Promise((r) => sock.once('listening', r));
  sock.setRecvBufferSize(4 << 20);
  const send = (b) => sock.send(b, port, IP);
  const msg = (k, extra = Buffer.alloc(0)) => Buffer.concat([Buffer.from('BN' + k), extra]);
  async function udp() {
    // round trip: 100 small probes
    const sent = new Map(), rtt = [];
    const on = (d) => { if (d[2] === 69) rtt.push(performance.now() - sent.get(d.readUInt32BE(3))); };
    sock.on('message', on);
    for (let i = 0; i < 100; i++) { const b = Buffer.alloc(100); msg('E').copy(b); b.writeUInt32BE(i, 3); sent.set(i, performance.now()); send(b); await sleep(20); }
    await sleep(1500);
    sock.off('message', on);
    // upload at ~3 Mbit/s for 4 s: 1200-byte datagrams
    const up = Buffer.alloc(1200); msg('U').copy(up);
    let n = 0; const t = performance.now();
    while (performance.now() - t < 4000) { while (n < (performance.now() - t) / 3.2) { send(up); n++; } await sleep(4); }
    await sleep(1500);
    const reply = new Promise((r) => sock.once('message', (d) => r(JSON.parse(d))));
    send(msg('Q'));
    const q = await reply;
    // download
    let dn = 0, bytes = 0, t0 = 0, t1 = 0;
    const onD = (d) => { if (d[2] !== 100) return; dn++; t0 ||= performance.now(); t1 = performance.now(); bytes += d.length; };
    sock.on('message', onD);
    const req = Buffer.alloc(12); req.writeUInt32BE(1250, 0); req.writeUInt32BE(1200, 4); req.writeUInt32BE(3200, 8);
    send(msg('D', req));
    await sleep(6500);
    sock.off('message', onD);
    rtt.sort((a, b) => a - b);
    return { rttMs: Math.round(rtt[rtt.length >> 1] ?? -1), rttSpreadMs: rtt.length ? Math.round(rtt[Math.floor(rtt.length * 0.95)] - rtt[Math.floor(rtt.length * 0.05)]) : -1, echoLost: 100 - rtt.length,
      upKbps: q.secs ? Math.round(((q.bytes + 28 * q.n) * 8) / q.secs / 1000) : 0, upLossPct: r1(100 - (100 * q.n) / n),
      downKbps: t1 > t0 ? Math.round(((bytes + 28 * dn) * 8) / (t1 - t0)) : 0, downLossPct: r1(100 - (100 * dn) / 1250) };
  }
  const tcp = (mode, size) => new Promise((ok) => {
    const c = net.connect(port, IP); let got = 0; const t = performance.now();
    const done = (v) => { c.destroy(); ok(v); };
    c.setTimeout(15000, () => done(null));
    c.on('data', (d) => { got += d.length; if (mode === 'U' || got >= size) done(Math.round((size * 8) / (performance.now() - t))); });
    c.write(`BENCH ${mode} ${size}\n`);
    if (mode === 'U') c.write(Buffer.alloc(size));
  });
  const cases = [['none', {}], ['delay 100 ms each way', { up: { delay: 100 }, down: { delay: 100 } }], ['delay 200 +/- 60 ms', { up: { delay: 200, jitter: 60 }, down: { delay: 200, jitter: 60 } }],
    ['1 Mbit/s', { up: { rate: 1000 }, down: { rate: 1000 } }], ['300 kbit/s', { up: { rate: 300 }, down: { rate: 300 } }], ['80 kbit/s', { up: { rate: 80 }, down: { rate: 80 } }],
    ['10% loss', { up: { loss: 0.1 }, down: { loss: 0.1 } }], ['30% loss', { up: { loss: 0.3 }, down: { loss: 0.3 } }], ['200 ms bursts every 2 s', { up: { burst: 200, every: 2000 }, down: { burst: 200, every: 2000 } }], ['UDP blocked', { blockUdp: true }]];
  const out = [];
  for (const [label, l] of cases) {
    await set(l);
    const size = l.up?.rate ? Math.max(20000, l.up.rate * 400) : 500000;
    const u = l.blockUdp ? { udpBlocked: await new Promise((r) => { const on = () => r(false); sock.once('message', on); send(msg('E', Buffer.alloc(8))); setTimeout(() => { sock.off('message', on); r(true); }, 1000); }) } : await udp();
    const row = { case: label, ...u, tcpUpKbps: await tcp('U', size), tcpDownKbps: await tcp('D', size) };
    out.push(row);
    log('  selftest', JSON.stringify(row));
  }
  await set({});
  sock.close();
  return out;
}

// ------------------------------------------------------------------ main
fs.mkdirSync(path.join(HERE, '.tmp'), { recursive: true });
fs.mkdirSync(path.join(HERE, 'results'), { recursive: true });
writeVoice(VOICE);
let list = flag('quick') ? quick : scenarios;
const only = arg('only');
if (only) list = list.filter((s) => only.split(',').some((o) => (o.endsWith('*') ? s.id.startsWith(o.slice(0, -1)) : s.id === o)));
const lab = startLab();
let code = 0;
const bye = async () => { for (const s of servers) await s?.close().catch(() => {}); await lab.stop(); fs.rmSync(VOICE, { force: true }); };
process.on('SIGINT', async () => { await bye(); process.exit(130); });
try {
  await lab.ready;
  await relays();
  log('lab ready on', IP);
  if (selftestOnly) {
    fs.writeFileSync(path.join(HERE, 'results', 'selftest.json'), JSON.stringify(await selftest(), null, 1));
  } else {
    const out = { name, mode: flag('quick') ? 'quick' : 'full', when: new Date().toISOString(), site: path.resolve(site), server: path.resolve(server), serverBytes: fs.statSync(server).size, results: [] };
    const file = path.join(HERE, 'results', `${name}.json`);
    const t = Date.now();
    for (const [i, sc] of list.entries()) {
      log(`[${i + 1}/${list.length}] ${sc.id}`);
      const res = judge(await run(lab, sc, flag('quick')));
      out.results.push(res);
      out.minutes = r1((Date.now() - t) / 60000);
      log(`   ${res.pass ? 'PASS' : 'FAIL'}`, JSON.stringify(res.metrics), res.notes.join('; '));
      fs.writeFileSync(file, JSON.stringify(out, null, 1));
      fs.writeFileSync(file.replace(/json$/, 'md'), report(out));
    }
    console.log('\n' + report(out));
    code = out.results.every((r) => r.pass) ? 0 : 1;
  }
} catch (e) {
  console.error('bench failed:', e.message, '\n', lab.errors().slice(-2000));
  code = 2;
} finally {
  await bye();
  if (process.env.BENCH_DUMP) fs.writeFileSync(path.join(HERE, '.tmp', 'lab.log'), lab.errors());
}
process.exit(code);
