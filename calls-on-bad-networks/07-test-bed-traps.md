# Test bed traps

Each of these misled us at least once.

## The virtual clock ran fast

In WSL 2 the normal clock (`CLOCK_MONOTONIC`) ran 3–9% fast against `CLOCK_MONOTONIC_RAW`, and wall time sometimes stepped back. Bandwidth estimation compares send and arrival times, so a drifting clock looks like a queue that never stops growing. Chrome's encoder target sat at 30 kbit/s on a perfect link.

| Old path, clean link | Camera | Encoder target |
|---|---|---|
| uncorrected clock | 9.7 fps, 320 wide | 30 kbit/s |
| corrected clock, slightly later build | 19.5 fps, 640 wide | 1,700 kbit/s |

We did not switch only the clock on one build, so the cause is very likely rather than proven.

We first took this for the app's biggest quality problem. **Fix:** preload [rawclk.c](tools/clock/rawclk.c) into the server, which answers with the raw clock. Compare your clocks first with [clocks.sh](tools/clock/clocks.sh). If browser and server share one clock, leave it alone.

## Other programs used the processor

Builds started elsewhere on the same computer pushed it to 90–100% for seconds. Test calls collapsed at the same moments. We blamed the engine, then the computer, then the engine again.

One of those verdicts came from a probe that **had already stopped** when the failure happened. "The probe saw nothing" was true and worthless.

**Fix:** [link-probe.mjs](tools/rounds/link-probe.mjs) runs for the whole session, independent of the app. It logs late packets, processor load and its own timer gaps. Throw away busy rounds and repeat them, and report how many were thrown away.

## Comparing one run with one run

Rare faults and noisy numbers make single runs worthless for judging a change. Alternate old and new, use the same conditions, repeat, and keep every result.

## Smaller ones

- **Slow disk:** a server binary on a mounted Windows drive loads pieces on demand. The first join stalled. Run it from the Linux disk.
- **Stolen port:** WSL's localhost relay grabbed a port the simulator was listening on at `0.0.0.0`. Bind the exact address.
- **Several addresses, one server:** replies left from a different address than the one advertised, so every client quietly fell back to TCP. Always record which transport was used.
- **Wrong page under test:** four rounds were invalid because the page was built from the wrong folder. Record what was tested.
- **Voice processing:** Chrome's echo canceller cut 20–60 ms holes in the test signal on a clean network. Turn it off for network tests, and remember that you did.
- **Frame counts:** headless browsers throttle timers in background pages unless told not to.
- **Sound:** mute test browsers. Test tones through someone's speakers at night are not popular.
