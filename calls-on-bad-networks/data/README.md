# Data

| Path | Contents |
|---|---|
| `bench/baseline-1`, `baseline-2` | Old path, 29 scenarios. Clock not corrected: ignore the video numbers |
| `bench/engine-early` | New engine, full run before the last connection fixes |
| `bench/engine-merged` | New engine inside the app |
| `bench/impairment-selftest.json` | What the simulator really does to traffic |
| `rounds.csv` | Repeated short rounds, one line per scenario. Rounds come from successive builds, so do not average them |
| `voice.jsonl` | Voice protection runs. `built-in` is the old path, `custom` our error correction, `chrome-to-chrome-*` the direct reference |
| `voice-cpu.jsonl` | Processor use with 10 speakers. A server figure of 0 means it was not captured |
| `simulated-call/` | Logs of the four-person simulated call |

In `rounds.csv`, names starting `ab-`, `r-` and `t-` say `new` or `old`; all others are the new engine. A blank restart count means it was not recorded.

In the simulated call logs, "made-up sound" is concealed voice, and "frozen" adds up all videos a person receives, so it can exceed the elapsed time. The four numbers in "first page" and "in the call" can be slightly negative when steps overlapped.

One known-bad row was left out of `voice.jsonl`: the built-in path with UDP blocked, first run, where the test proxy was at fault. The corrected run is included.
