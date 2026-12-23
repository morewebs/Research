# Method

## Setup

Real headless Chrome browsers, one per person, join a real call on a real server. A user-space simulator sits between them. Each person has their own ports, so one person can be impaired while the others stay clean and act as controls. Signalling, media over UDP, media over TCP and the TURN relay all pass through it.

The simulator limits rate, adds delay and jitter, drops packets at random or in bursts, blocks UDP, and can kill every existing connection at once to imitate a network change. Nothing on the host's own network is altered.

- **Voice** is a synthetic signal that is never silent, so every gap is a fault.
- **What is heard** is sampled every 20 ms from the received tracks, and counts only if an unmuted audio element is playing that track.
- **Concealment** comes from Chrome's `concealedSamples` minus `silentConcealedSamples`.
- **Recovery** is the first moment at which every affected direction stays audible for 2 s.
- **Path check:** the simulator counts the bytes it carried, and flags anyone whose media went around it.

29 scenarios and their pass limits are in [scenarios.mjs](tools/bench/scenarios.mjs) and [thresholds.json](tools/bench/thresholds.json). The limits are our own suggestions, not a standard.

## Is the impairment real?

Measured with independent traffic, not with the app ([data](data/bench/impairment-selftest.json)):

| Setting | Measured |
|---|---|
| 100 ms each way | round trip 202 ms |
| 200 ± 60 ms each way | round trip 387 ms, spread 151 ms |
| 1000 / 300 / 80 kbit/s | UDP up 1001 / 302 / 82; TCP up 999 / 296 / 78 |
| 10% / 30% loss | UDP up 10.6 / 30.5%, down 9.7 / 33.7% |
| 200 ms bursts every 2 s | up 10.1%, down 5.2% (short sample) |
| UDP blocked | no UDP passes, TCP works |

## How repeatable is it?

Two full runs of the same build agreed on 230 of 240 checks (95.8%).

- **Steady:** concealment under random loss (within about 2 points), outage recovery, median switch time (within about 1.3 s).
- **Noisy:** video freeze percentages (up to about 18 points), join time on the slow mobile link, longest silence under burst loss. One run says little about these.
- **Rare faults:** a single full run can miss them completely. The fault in [reconnect storms](05-reconnect-storms.md) appeared in one of the first three repeats, after a full run that had looked good.

## What this cannot show

- **Network change:** the browser keeps the same interface and the new path works at once. Real changes are probably worse.
- **TCP:** loss is modelled as stalls with growing retry delays, not real congestion control.
- **Sound quality:** voice processing (echo cancellation and so on) is off, because it cut holes in the test signal. Nobody scored how it sounds.
- **Devices:** desktop Chrome on one computer. No phones, no Safari, no real microphones.
- **Delay figures** are one way, in each direction. The switch figures are the added round trip.

## Second test: a simulated call

A separate test puts four people in Linux network namespaces shaped with `tc netem` ([net.sh](tools/simulated-call/net.sh)): a host at 50/20 Mbit/s, two mobile users at 8/3 Mbit/s with 30 ms ± 8 ms added each way, and one bad line at 1/0.5 Mbit/s, 60 ms ± 15 ms and 5% loss. It changes a network, refreshes a page, kills a browser and cuts a line for 10 s.
