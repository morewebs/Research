# baseline-1 vs baseline-2

Scenarios passing: 4/29 -> 5/29. Same verdict on 230/240 checks (95.8%).

## Scenario verdicts that changed

- server-restart: fail -> pass

## Metrics that moved more than the noise allowance

| scenario | metric | baseline-1 | baseline-2 |
|---|---|---|---|
| switch-silent-rtt50 | joinMs | 2122 | 648 |
| switch-silent-rtt50 | joinHeardMs | 2743 | 693 |
| switch-events-rtt50 | joinMs | 1129 | 512 |
| switch-events-rtt50 | joinHeardMs | 1192 | 547 |
| loss-10-down | camFreeze | 6.3 | 0 |
| loss-20-down | inConceal | 19.6 | 18 |
| loss-20-down | camFreeze | 4.1 | 0 |
| loss-30-down | joinMs | 1157 | 912 |
| loss-30-down | joinHeardMs | 610 | 315 |
| loss-30-down | camFreeze | 0 | 11.5 |
| loss-burst-down | joinMs | 505 | 171 |
| loss-burst-down | inAudible | 96.8 | 98.7 |
| loss-burst-down | inSilenceMs | 679 | 61 |
| loss-burst-down | inConceal | 10 | 8.9 |
| loss-burst-down | outAudible | 98.2 | 100 |
| loss-burst-down | outSilenceMs | 554 | 0 |
| loss-10-up | joinHeardMs | 397 | 615 |
| loss-10-up | camFreeze | 16.7 | 21.5 |
| loss-20-up | camFreeze | 33.2 | 42.5 |
| loss-30-up | outConceal | 10.8 | 12.8 |
| loss-30-up | camFreeze | 61.7 | 66.7 |
| loss-burst-up | inSilenceMs | 20 | 154 |
| loss-burst-up | camFps | 9.4 | 7.3 |
| loss-burst-up | camFreeze | 0 | 18.4 |
| 1m-share | shareFreeze | 21.5 | 28.5 |
| 1m-mobile-share | joinMs | 2320 | 4660 |
| 1m-mobile-share | joinHeardMs | 2006 | 4766 |
| 1m-mobile-share | camFreeze | 0 | 5 |
| 1m-mobile-share | shareFreeze | 22.4 | 13.3 |
| 80k | inAudible | 91.5 | 88.3 |
| 80k | inSilenceMs | 753 | 1280 |
| 80k | inConceal | 55.2 | 58.7 |
| 80k | outAudible | 87.6 | 92.1 |
| 80k | outConceal | 13.3 | 6.5 |
| 80k | camWidth | 0 | 320 |
| 80k | camHeight | 0 | 240 |
| 80k | camFreeze | 100 | 78.5 |
| loss-5 | joinHeardMs | 454 | 192 |
| browser-killed | recoverMs | 2080 | 3137 |
| share-loss-5 | shareFreeze | 30.5 | 21.6 |
