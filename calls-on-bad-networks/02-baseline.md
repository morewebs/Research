# Baseline: the old path

Two full runs of the same build: 4 and 5 of 29 scenarios passed. Raw tables: [run 1](data/bench/baseline-1.md), [run 2](data/bench/baseline-2.md), [difference](data/bench/baseline-1-vs-baseline-2.md).

**Do not quote the video numbers.** These runs used an uncorrected virtual clock, which breaks bandwidth estimation. With the clock corrected, a slightly later build of the old path sent 19.5 fps at 640 wide on a clean link instead of 9.7 fps at 320. See [test bed traps](07-test-bed-traps.md). Voice and recovery are less exposed to this, but we did not repeat the full baseline with the corrected clock.

## Network change (run 1 / run 2)

| Case | Median until sound is back | Worst |
|---|---|---|
| Browser does not notice, +50 ms round trip | 34.7 / 33.7 s | 36.0 / 34.7 s |
| Browser does not notice, +150 ms | 36.7 / 35.4 s | 37.9 / 36.0 s |
| Browser fires offline/online, +50 ms | 12.1 / 11.0 s | 14.8 / 14.0 s |
| Browser fires offline/online, +150 ms | 14.4 / 14.8 s | 16.4 / 16.3 s |

The first two rows include a 30 s wait after which the test reloads the page. Read them as **never recovers**.

Two causes: the app declared a link dead only after 12 s of silence, and its next request went out on a dead pooled HTTP connection with no timeout.

## Packet loss (concealed voice, run 1 / run 2)

| Loss | On the listener's download | On the speaker's upload |
|---|---|---|
| 10% | 10 / 9.6% | 3.3 / 3.3% |
| 20% | 19.6 / 18% | 6.2 / 6.4% |
| 30% | 28.4 / 27.9% | 10.8 / 12.8% |
| 200 ms bursts | 10 / 8.9% | 8.5 / 8.8% |

On the download, concealment is about equal to the loss: nothing repaired it. The upload was partly repaired.

## Everything else

| Scenario | Result |
|---|---|
| 300 kbit/s | voice clean |
| 80 kbit/s | 55 / 59% concealed on the download, 88–92% audible |
| 1 Mbit/s, 5% loss, 100 ms each way | 5.1 / 4.5% concealed on the download |
| UDP blocked from the start | voice fine over TCP |
| UDP blocked during the call | never recovers |
| Outage of 3 / 10 / 40 s | back 0–0.1 / 2 / 9 s after the network returns |
| Browser killed and reopened | back after 2–3 s |

In the single-person fault scenarios, everyone else's audio was unaffected.
