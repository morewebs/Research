# Protecting voice

Three ways to get voice through heavy loss, measured side by side with the same source and link. Each figure is **one 20 s run** unless noted, so small differences mean nothing. Raw: [voice.jsonl](data/voice.jsonl).

"Delivered" is the share of a recognisable test signal that came out at the other end. It is not a quality score.

## 1. Data channel: no

An unordered data channel with no retransmission looks ideal and is not. Its congestion control reads loss as a full link and stops sending. One packet of 200 bytes every 20 ms, Chrome to Chrome, 50 ms each way:

| Loss | Arrived within 200 ms | 95th percentile delay |
|---|---|---|
| 0% | 100% | 63 ms |
| 10% | 89% | 62 ms |
| 20% | 81% | 62 ms |
| 30% | 24% | 5.4 s |
| 40% | 6% | 5.1 s |

An earlier run gave 7% and 2.2 s at 40%. Repeat it with [sctp.mjs](tools/voice/sctp.mjs).

## 2. RED: yes

RED puts copies of earlier frames into each packet. Browsers support it already. Chrome to Chrome, one direction, delivered:

| Loss | Opus only | With RED | kbit/s, Opus → RED |
|---|---|---|---|
| 5% | 98.2% | 100% | 100 → 121 |
| 10% | 98% | 100% | 81 → 141 |
| 20% | 97% | 98% | 66 → 99 |
| 30% | 93.7% | 97.7% | 59 → 93 |
| 40% | 82.9% | 93.7% | 59 → 93 |
| 200 ms bursts | 95.7% | 95.7% | 59 → 91 |
| 500 ms bursts | 90.7% | 92.7% | 60 → 103 |

A repeat at 30% gave 89.2% and 95.2%. This is Chrome's own fixed choice of copies. The [media engine](03-media-engine.md) picks copies per listener, reaches further back, and does better.

## 3. Our own error correction: only for extremes

**How it works.** Chrome's Opus frames are taken through an encoded transform. Each packet carries, in the Opus padding, repair data computed over a sliding window of up to 48 earlier frames. An ordinary receiver skips the padding and plays the frame, so old and new clients mix. Our own jitter buffer plays the result through an AudioWorklet. A WebSocket carries the same packets when media is blocked.

Download / upload delivered for the impaired person. "Built-in" is the old path with Opus's own error correction and no RED:

| Link | Built-in | Custom | Median delay | kbit/s |
|---|---|---|---|---|
| Clean | 100 / 100 | 100 / 100 | 175 → 170 ms | 70 → 95 |
| 10% loss | 96 / 99 | 100 / 100 | 150 → 183 ms | 73 → 152 |
| 20% | 92 / 97 | 100 / 100 | 152 → 190 ms | 72 → 180 |
| 30% | 86 / 92 | 100 / 100 | 153 → 210 ms | 73 → 220 |
| 40% | 81 / 80 | 98 / 99 | 165 → 235 ms | 75 → 250 |
| 200 ms bursts | 95 / 94 | 99 / 100 | 160 → 328 ms | 70 → 140 |
| 500 ms bursts | 84 / 86 | 88 / 90 | 150 → 360 ms | 72 → 225 |
| 60 ms jitter | 100 / 100 | 100 / 100 | 188 → 178 ms | 70 → 175 |
| 80 kbit/s with video (2 runs) | 74–84 | 68–83 | 700 → 480 ms | full |
| UDP blocked | 100 / 100 | 100 / 100 | 165 → 180 ms | over TCP |
| UDP and media TCP blocked | 0 | 100 / 100 | none → 160 ms | 150 over WebSocket |
| Network change (3 runs) | back in 11.8–13.8 s | 0.52–0.84 s | | |

**Costs.** With 10 people talking, a listener used about 35% of a desktop core against 17%. The server used 16.5% against 9% (one run each, [data](data/voice-cpu.jsonl)).

**Unproven.** Echo cancellation: playback through Web Audio may escape it. Chrome accepts `echoCancellation: 'all'`, but nobody has tested it with real speakers, and it could rule the idea out. Loss on the WebSocket path was not simulated.

## Conclusion

Use RED by default. It gives most of the gain and leaves playback and echo cancellation to the browser. Two parts of the custom path are worth keeping in reserve: the **WebSocket fallback**, the only thing that worked when all media was blocked, and deeper repair above roughly 30% loss. The fast network change did not need the custom path; quicker detection was enough.
