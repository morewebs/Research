// Runs inside each browser before the app. Records what this person actually hears and sees.
(() => {
  const B = (window.__bench = { pcs: [], ev: [], st: [], mids: {}, self: null, audio: [], last: {}, stalls: 0 });
  const Real = window.RTCPeerConnection;
  window.RTCPeerConnection = class extends Real {
    constructor(...a) {
      super(...a);
      B.pcs.push(this);
      const n = B.pcs.length;
      this.addEventListener('track', ({ track, transceiver, streams }) => {
        if (track.kind !== 'audio') return;
        B.ac ??= new AudioContext();
        B.ac.resume();
        const an = B.ac.createAnalyser();
        an.fftSize = 512;                       // 10.7 ms of audio
        B.ac.createMediaStreamSource(new MediaStream([track])).connect(an);
        B.audio.push({ pc: this, n, track, transceiver, an, fallback: streams?.[0]?.id });
      });
    }
  };
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(...a) {
      super(...a);
      this.addEventListener('message', (e) => {
        let m;
        try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === 'room_snapshot') B.self = m.snapshot.self_participant_id;
        for (const o of [m, m.event]) if (Array.isArray(o?.tracks)) for (const t of o.tracks) B.mids[t.mid] = t.participant_id;
      });
    }
  };

  const state = {};                              // source -> audible now
  const buf = new Float32Array(512);
  setInterval(() => {                            // audio, every 20 ms
    const t = Date.now();
    const playing = new Set();
    for (const el of document.querySelectorAll('audio')) if (!el.paused && !el.muted && el.srcObject) for (const x of el.srcObject.getTracks()) playing.add(x.id);
    const now = {};
    for (const a of B.audio) {
      if (a.pc.connectionState === 'closed' || a.track.readyState !== 'live') continue;
      const src = B.mids[a.transceiver.mid] || a.fallback;
      a.an.getFloatTimeDomainData(buf);
      let s = 0;
      for (const v of buf) s += v * v;
      if (Math.sqrt(s / buf.length) > 0.008 && playing.has(a.track.id)) now[src] = 1;
      else now[src] ??= 0;
    }
    for (const src of new Set([...Object.keys(state), ...Object.keys(now)])) {
      const v = now[src] || 0;
      if (state[src] !== v) { state[src] = v; B.ev.push([t, src, v]); }
    }
  }, 20);

  let busy = false;
  setInterval(async () => {                      // media counters, every 500 ms
    if (busy) return;
    busy = true;
    try {
      for (const [n, pc] of B.pcs.entries()) {
        if (pc.connectionState === 'closed') continue;
        const rep = await pc.getStats();
        const t = Date.now();
        rep.forEach((s) => {
          if (s.type === 'candidate-pair' && s.nominated) { B.st.push({ t, kind: 'pair', avail: Math.round((s.availableOutgoingBitrate || 0) / 1000), rtt: s.currentRoundTripTime, sent: s.bytesSent }); return; }
          if (s.type === 'remote-inbound-rtp') { B.st.push({ t, kind: 'rr', k: s.kind, lost: s.packetsLost, frac: s.fractionLost, of: rep.get(s.localId)?.packetsSent, rid: rep.get(s.localId)?.rid }); return; }
          if (s.type === 'outbound-rtp' && s.kind === 'video') {
            B.st.push({ t, kind: 'send', rid: s.rid, enc: s.framesEncoded, active: s.active, w: s.frameWidth || 0, fps: s.framesPerSecond || 0, limit: s.qualityLimitationReason || '', kbps: Math.round((s.targetBitrate || 0) / 1000) });
            return;
          }
          if (s.type !== 'inbound-rtp') return;
          const src = B.mids[s.mid];
          const key = `${n}:${s.ssrc}`;
          const cur = s.kind === 'audio'
            ? { conc: s.concealedSamples || 0, silent: s.silentConcealedSamples || 0, total: s.totalSamplesReceived || 0 }
            : { frames: s.framesDecoded || 0 };
          const old = B.last[key] || {};
          const d = { t, src, kind: s.kind };
          for (const k in cur) d[k] = cur[k] - (old[k] || 0);
          if (s.kind === 'video') { d.w = s.frameWidth || 0; d.h = s.frameHeight || 0; }
          B.last[key] = cur;
          B.st.push(d);
        });
      }
    } finally { busy = false; }
  }, 500);

  B.drain = () => ({ self: B.self, ev: B.ev.splice(0), st: B.st.splice(0) });

  // Everyone's fake microphone carries a test signal and everyone "talks" at once. Chrome's echo canceller would
  // duck those senders (measured: 20-60 ms holes on a clean network), so voice processing is off: the bench
  // measures the network path, not Chrome's audio processing.
  const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = (c) => {
    if (c?.audio) c = { ...c, audio: { ...(c.audio === true ? {} : c.audio), echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
    return gum(c);
  };

  // A deterministic "screen": 1920x1080 page of text that scrolls, for screen sharing.
  navigator.mediaDevices.getDisplayMedia = async () => {
    const c = document.createElement('canvas');
    c.width = 1920; c.height = 1080;
    const g = c.getContext('2d');
    let n = 0;
    const paint = () => {
      n++;
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1920, 1080);
      g.fillStyle = '#111'; g.font = '26px sans-serif';
      const off = (n * 3) % 36;
      for (let i = 0; i < 31; i++) g.fillText(`${i + Math.floor((n * 3) / 36)}  The quick brown fox jumps over the lazy dog  x² + 5x + 6 = 0`, 60, 36 * i - off + 40);
      g.fillStyle = '#c33'; g.fillRect((n * 17) % 1800, 1040, 120, 30);
    };
    paint();
    setInterval(paint, 1000 / 15);
    return c.captureStream(15);
  };
})();
