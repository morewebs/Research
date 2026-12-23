# The new media engine

## Design

The server is ICE-lite: it answers connectivity checks and never starts them. ICE, DTLS, SRTP and SDP come from an existing library ([str0m](https://github.com/algesten/str0m) 0.16.2). Everything that decides what is sent, when, and how it is protected is our own.

| Part | Idea |
|---|---|
| **Bandwidth estimate** | A full link shows up as delay; radio loss does not. Only a standing queue (over 60 ms, or over 30 ms with more than 10% loss) lowers the estimate. Loss alone never does |
| **Jitter against queue** | Take the *fastest* packet of the last 400 ms. If even that one waited, there is a queue. If not, it was jitter |
| **Growth** | Fast at first, slow near the rate that last overfilled the link, faster again well past it |
| **Allocation** | Voice always goes through. Then the shared screen, the current speaker, and other cameras. The shared screen gets its detail first; after that, every camera gets a minimal picture before any gets a better one |
| **Stability** | Step down at once, step up one level at a time. A step that fails within 8 s makes the next attempt wait longer |
| **Pacing** | Release video evenly instead of in frame-sized bursts. Drop video that waited too long and ask for a keyframe |
| **Voice** | RED in both directions, rebuilt by the server for each listener according to that listener's loss |
| **Numbering** | Keep the sender's packet numbers plus an offset, so a late retransmission lands in its own place |
| **Path change** | See below |

### Copies of voice frames per listener

| Loss at the listener | Frames repeated (how many frames back) |
|---|---|
| under 0.5% | none |
| 0.5–2% | 1 |
| 2–6% | 1, 2 |
| 6–15% | 1, 2, 3 |
| over 15% | 1, 2, 3, 4 |
| over 2%, in runs of 4 or more | 1, 2, 3, 12 |
| link is full | none, or 1 if loss is over 5% |

The single distant copy (12 frames, 240 ms) is for bursts, which take the neighbouring copies with them. On a full link, more copies make things worse.

### Changing networks without asking the server

1. The server sends something at least every 100 ms, so silence means trouble. If there is no other traffic, it sends a 4-byte packet that browsers count and discard.
2. After 250 ms of silence, the page restarts ICE on its own. Because the server is ICE-lite and its credentials do not change, the page can answer its own offer with the server's earlier description. No signalling round trip is needed, which matters because the signalling connection is usually dead too.
3. The server sees a valid, password-protected check from a new address and username, and moves the media there.

Step 2 is also what caused [reconnect storms](05-reconnect-storms.md).

## Results

29 scenarios. "Early" is a full run before the last connection fixes, "merged" is the later build inside the app. Both have the corrected clock; the old path's runs do not, so only voice and recovery are compared here. Raw: [early](data/bench/engine-early.md), [merged](data/bench/engine-merged.md).

| | Old (run 1 / 2) | Early | Merged |
|---|---|---|---|
| Scenarios passed | 4 / 5 | 17 | 19 |
| Unnoticed change, +50 ms: median, worst | never | 0.91 s, 0.98 s | 0.88 s, 1.07 s |
| Unnoticed change, +150 ms | never | 0.86 s, 1.02 s | 0.98 s, 1.06 s |
| Noticed change, +50 ms | 12.1 / 11.0 s median | 0.34 s, 0.77 s | 0 s, 0.68 s |
| Noticed change, +150 ms | 14.4 / 14.8 s median | 0.64 s, 0.91 s | 0.63 s, 1.78 s |
| Concealed, 10% download loss | 10 / 9.6% | 0.1% | 0% |
| Concealed, 20% download loss | 19.6 / 18% | 0.2% | **13.1%** (see below) |
| Concealed, 30% download loss | 28.4 / 27.9% | 0.3% | 0.4% |
| Concealed, 10 / 20 / 30% upload loss | 3.3 / 6.2 / 10.8% (run 1) | 0.2 / 1.4 / 2.6% | 0.4 / 1.1 / 3.6% |
| Concealed, upload bursts | 8.5 / 8.8% | 8.5% | 7.6% |
| UDP blocked mid-call | never | 2.8 s | 2.8 s |
| Outage 3 / 10 / 40 s, recovery | 0.1 / 2.0 / 9.1 s (run 1) | test error | 0.34 / 1.4 / 7.1 s |

**The bad 20% result** is lower than both its neighbours. In that run the call had moved to the TCP relay and lost sound for 2.1 s. Three repeats gave 0–0.1%. We now read it as the first sight of the reconnect fault, not as a limit of the repair.

### Still failing in the merged run

- **80 kbit/s:** 35.6% audible in, 72.5% out. The old path managed 88–92%. This is a step backwards.
- **Screen share at 1 Mbit/s:** 640 wide instead of at least 1280, 2% concealed. With 5% loss and delay added: 160 wide and frozen 29% of the time.
- **Four cameras at 1 Mbit/s with 5% loss:** 1.5% concealed in, 2.5% out (limit 1%), a 0.94 s silence.
- **40 s outage:** 7.1 s to recover (limit 5 s).
- **Network change:** the worst case is still over 1 s in three of four variants: 1.06, 1.07 and 1.78 s.

### Simulated call

| | Old, local | Early engine, local | Merged, local (2 runs) |
|---|---|---|---|
| Concealed, bad line | 31.1% | 0.3% | 0.3 / 0.6% |
| Concealed, other three | 0.6–1.0% | 0–0.2% | 0–0.1% |
| Bad line's video | 0 fps | 13–17 fps | 11–19 fps |
| Sound back after a network change | 11.7 s | 2.0 s | 3.2 / 3.3 s |
| Bad line refreshes the page | test timed out | 23.6 s | timed out / 7.7 s |
| Sound back after 10 s dead | not reached | 0.04 s | not reached / 4.7 s |

One change includes 1 s with no network at all. An earlier run of the old build over the real internet gave 34.7% concealed on the bad line, 12.1 s after a change, 14.5 s after a refresh and 13.4 s after the dead line. Logs: [data/simulated-call](data/simulated-call/).

Good clients still showed 7–11 s of summed freezes across three videos in about 25 s. That is not solved.
