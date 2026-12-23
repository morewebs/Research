# Open questions

## Not solved

1. **Reconnect storms.** Is the false-alarm rule enough? It needs many more quiet rounds, old against new.
2. **Video after a restart.** Pictures can stay frozen long after sound is back. Suspects: a bandwidth estimate that starts too low, or a lost keyframe request. Neither is proven.
3. **80 kbit/s.** The new engine is worse than the old path here. One voice with headers takes about 70 kbit/s before any repair, so several voices do not fit. Ideas: send only the loudest speakers, longer frames, a lower voice bitrate.
4. **Shared screen at 1 Mbit/s.** It stays at 640 wide or less. The share is sent in one quality, so the server has no sharp, slow version to choose.
5. **40 s outage.** 7–9 s to return. Retry delays in signalling are suspected, not proven.
6. **Worst-case network change** under 1 s.

## Not tested

- Real phones, iPhone and Safari, real mobile networks, a real move from Wi-Fi to mobile data.
- Echo with the custom voice path, on real speakers.
- How any of this sounds to a person.
- The engine under 30 real media streams, or many rooms at once.
- Other products under the same conditions. **No claim of being better than any of them is supported by this work.**

## Next, in order

1. Finish the old/new comparison with held packets, at least ten quiet rounds each, on a computer doing nothing else.
2. Re-run the server's unit tests and all 29 scenarios on the current build. The full results here come from an earlier one.
3. Repeat the old path's full baseline with the corrected clock, so video can be compared.
4. Send only the few loudest voices on very slow links and measure 80 kbit/s again.
5. Put it in front of real people on real phones.
