# Reconnect storms

**Status: cause understood, partly fixed, not proven solved.**

## What happened

The merged engine passed a full test run. Repeating a few scenarios then exposed a fault that came and went: everyone in the call kept reconnecting for about 30 s, and up to half the sound was lost. At 5% loss, three repeats gave 100%, 62% and 100% audible.

## Cause

The page treated 250 ms without a packet as a dead path. That is right after a network change. It is wrong when packets are only **late**, because the cure adds load:

1. Something holds packets up: a busy computer, a stalled radio, a paused server.
2. The page restarts ICE. That means new ports, more connectivity checks, and a bandwidth estimate that starts over.
3. The page also probes signalling, gets no answer in time, drops that connection and joins again.
4. All of this adds work where there was already too much, so more packets are late. Back to 2.

Every client does it at the same moment, because they share the cause.

## Things that made it start

| Trigger | Detail |
|---|---|
| Media sharing threads with everything else | Logins and database work held media up for 0.4–0.9 s. Media now has its own threads |
| First encryption certificate | Took 80 ms to create, while holding a lock |
| Leftover checks | The server could follow a check from an *older* attempt and move media back to a path the page had given up. It now accepts only the newest attempt, or a check that nominates the path |
| `navigator.connection` change event | Also fires when only the speed *estimate* changes. Now ignored unless the connection type changes |
| Impatient signalling probe | Gave up after 1.5 s. Now 4 s |
| Test computer at full load | See below |

## Fix so far: notice false alarms

When the page gives up on a path, it remembers how many bytes each path had received. If an abandoned path later receives more, it was late, not dead. For the next 60 s the page waits for 2.5 s of silence instead of 250 ms. A real network change reported by the device clears this at once. The first 3 s of a call are also treated patiently.

An earlier version doubled the waiting time after each restart. That also slowed recovery from paths that really were dead, so it was replaced.

## Measurements

All on a clean simulated link. "Heard" is in / out. Raw: [rounds.csv](data/rounds.csv).

**Server frozen for 0.5 s every 5 s, before the fix**

| Round | New: heard, concealed, restarts | Old: heard, concealed, restarts |
|---|---|---|
| no fault | 100 / 100%, 0%, 2 | 100 / 100%, 0%, 0 |
| 1 | 99.9 / 100%, 0.2%, 8 | 100 / 100%, 1.4%, 0 |
| 2 | 99.9 / 99.6%, 0.2%, 6 | 99.9 / 100%, 0.9%, 0 |
| 3 | **67.7 / 66.1%**, 12.2%, 17 | 100 / 99.9%, 2.2%, 0 |

**Every packet held for 0.8–2.5 s now and then, after the fix.** "Busy" counts half-seconds in which the computer's processor was over 75% used, measured by a separate probe.

| Round | Busy | Heard | Camera |
|---|---|---|---|
| 1 | 10 | 69.4 / 72.9% | 11 fps |
| 2 | 0 | 99.8 / 99.7% | 13.3 fps, frozen 18% |
| 3 | 69 | 57.8 / 56.3% | 2.5 fps, frozen 80% |
| 4 | 2 | 99.2 / 99.3% | 11.4 fps, frozen 34% |
| 5 | 38 | 48.5 / 45.1% | none |

The collapses line up with the busy rounds. That shows the test computer was part of the problem. It does not clear the engine: a real user's laptop can be just as busy.

**Same fault, old and new in turn, busy rounds repeated**

| Round | Build | Heard | Concealed | Longest silence | Camera | Restarts |
|---|---|---|---|---|---|---|
| 1 | new | 97 / 97% | 3 / 2.9% | 0.44 s | 5.8 fps, frozen 64% | 6 |
| 1 | old | 94 / 94.5% | 7.6 / 8.3% | 1.7 s | 17.7 fps, frozen 5% | 0 |
| 2 | new | 92.6 / 92.3% | 4.5 / 4.4% | 1.7 s | 15.4 fps, frozen 5% | 6 |
| 2 | old | 94 / 94% | 7.5 / 7% | 1.6 s | 17.5 fps, frozen 5% | 0 |

Five more rounds were thrown away because the computer was busy: two new (97 / 97.2% and 56.5 / 0% heard) and three old (94–97% heard).

Read with care: very few rounds, and the fault is random. So far the new engine conceals less voice but is heard no more of the time. Its video froze badly in one round, and neither build is good. The worst result of all, one direction completely silent, was the new engine in a thrown-away round.

## Lessons

- **"Nothing arrived" is not "the path is dead".** Keep the old path under observation after leaving it. It tells you whether leaving was right.
- **Recovery must cost less than the fault.** Anything that every client does at once under load needs a brake.
- **Media needs its own threads.**
- **Repeat before you ship.** One good-looking full run showed this only as a single odd result.
