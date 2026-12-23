# Browser calls on bad networks

How far can a browser voice and video call be pushed on slow, lossy and unstable connections? This folder holds the measurements, the designs that came out of them, the mistakes, and the tools to repeat the work. December 2026.

The subject was a private group-call web app with its own media server (an SFU, which forwards each person's audio and video to the others). "Old" means the app's first media path. "New engine" means the replacement built during this work; its general parts are open source in [OmniRTC](https://github.com/morewebs/OmniRTC).

## What we found

1. **Lost voice can be repaired cheaply.** Sending copies of earlier audio frames in each packet (RED, RFC 2198) cut patched-over voice from about 28% to 0.4% at 30% download loss. [Media engine](03-media-engine.md)
2. **A network change can cost under a second.** Median return of sound went from 11–15 s (browser notices the change) and "never" (it does not) to 0–0.98 s. The worst single case was 1.8 s. [Media engine](03-media-engine.md)
3. **Fast recovery is dangerous.** Reconnecting after 250 ms of silence works on a dead path and backfires on a path that is only late. It caused calls to collapse, and it is not solved: when packets are held up, the new engine still does worse than the old path. [Reconnect storms](05-reconnect-storms.md)
4. **A custom voice channel beats RED only on extreme networks.** It took about twice the listener's CPU and up to three times the bandwidth of the built-in path. [Voice protection](04-voice-protection.md)
5. **Much of a "bad call" has nothing to do with the network.** With the camera off, a person was inaudible in Chrome on a perfect connection. [Why calls fail](06-why-calls-fail.md)
6. **The test computer lies.** A drifting virtual clock very likely cut video to 10 fps, and other programs using the CPU looked like bugs in our code. [Test bed traps](07-test-bed-traps.md)

## Status

The new engine passes 19 of 29 test scenarios; the old path passes 4 or 5. **It is not proven ready for production.** It is still weak at 80 kbit/s, when packets are held up and then released, and in keeping video smooth after a reconnect. See [open questions](09-open-questions.md).

## Contents

| File | About |
|---|---|
| [01-method.md](01-method.md) | How the tests work, what they measure, what they cannot show |
| [02-baseline.md](02-baseline.md) | How the old path behaved |
| [03-media-engine.md](03-media-engine.md) | Design of the new engine and its results |
| [04-voice-protection.md](04-voice-protection.md) | Data channel, RED and custom error correction compared |
| [05-reconnect-storms.md](05-reconnect-storms.md) | The investigation into calls that kept reconnecting |
| [06-why-calls-fail.md](06-why-calls-fail.md) | Causes that need no bad network, or only a brief drop |
| [07-test-bed-traps.md](07-test-bed-traps.md) | Ways our own measurements misled us |
| [08-review-findings.md](08-review-findings.md) | Faults an independent code review found in the new engine |
| [09-open-questions.md](09-open-questions.md) | Unsolved, untested and next |
| [data/](data/) | Raw results |
| [tools/](tools/) | Network simulator, probes and small reproductions |

## Words used here

| Term | Meaning |
|---|---|
| Concealed | Share of voice the browser had to invent because the real audio was missing. Silence is not counted |
| Audible | Share of time a voice was really playing |
| In / out | What the person on the bad link receives / what others receive from them |
| Frozen | Share of time in video gaps longer than one second |
| ICE restart | WebRTC looking for a network path again without rebuilding the call |
