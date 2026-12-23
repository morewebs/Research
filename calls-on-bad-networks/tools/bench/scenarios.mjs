// What is run. Thresholds live in thresholds.json. Link values: rate kbit/s, delay/jitter ms (one way, per direction),
// loss 0..1, burst/every ms. "who": T = host, S1 = the impaired guest. up = that person sends, down = receives.
const both = (p) => ({ up: p, down: p });
const bursts = { burst: 200, every: 2000 };
const loss = [['10', { loss: 0.1 }], ['20', { loss: 0.2 }], ['30', { loss: 0.3 }], ['burst', bursts]];
const mobile = { rate: 1000, loss: 0.05, delay: 100 };

export const scenarios = [
  // headline: network switch
  ...['silent', 'events'].flatMap((variant) => [50, 150].map((rtt) => ({
    id: `switch-${variant}-rtt${rtt}`, fault: 'switch', variant, link: both({ delay: rtt / 2 }), switchers: ['S1', 'S2'], reps: 5,
  }))),
  // headline: packet loss, listener downlink and speaker uplink
  ...loss.map(([n, p]) => ({ id: `loss-${n}-down`, who: 'S1', link: { down: p }, secs: 30 })),
  ...loss.map(([n, p]) => ({ id: `loss-${n}-up`, who: 'T', link: { up: p }, secs: 30 })),
  // headline: 1 Mbit/s
  { id: '1m-4cams', who: 'S1', link: { down: { rate: 1000 } }, guests: 3, secs: 30 },
  { id: '1m-share', who: 'S1', link: { down: { rate: 1000 } }, guests: 3, share: true, secs: 30 },
  { id: '1m-mobile-4cams', who: 'S1', link: both(mobile), guests: 3, secs: 30 },
  { id: '1m-mobile-share', who: 'S1', link: both(mobile), guests: 3, share: true, secs: 30 },
  // the rest of the list
  { id: 'clean', who: 'S1', link: {}, secs: 30 },
  { id: '300k', who: 'S1', link: both({ rate: 300 }), secs: 30 },
  { id: '80k', who: 'S1', link: both({ rate: 80 }), secs: 30 },
  { id: 'loss-5', who: 'S1', link: both({ loss: 0.05 }), secs: 30 },
  { id: 'delay-200-j60', who: 'S1', link: both({ delay: 200, jitter: 60 }), secs: 30 },
  ...[3, 10, 40].map((s) => ({ id: `outage-${s}s`, who: 'S1', fault: 'outage', outage: s })),
  { id: 'udp-blocked', who: 'S1', link: { blockUdp: true }, secs: 30, needTcp: true },
  { id: 'udp-cut-midclass', who: 'S1', fault: 'udpcut' },
  { id: 'server-restart', who: 'S1', fault: 'restart' },
  { id: 'browser-killed', who: 'S1', fault: 'kill' },
  { id: 'share-loss-5', who: 'S1', link: { down: { loss: 0.05 } }, share: true, secs: 30 },
];

// A smoke test of a minute or two: short windows, one repetition. Not for release decisions.
const pick = (id, over) => ({ ...scenarios.find((s) => s.id === id), ...over });
export const quick = [
  pick('clean', { secs: 6 }), pick('loss-20-down', { secs: 8 }), pick('1m-mobile-share', { secs: 10 }),
  pick('outage-3s', {}), pick('udp-blocked', { secs: 6 }), pick('switch-events-rtt50', { reps: 1 }),
];
