# baseline-1 (full, 27.7 min)

**4/29 scenarios pass, 186/240 checks pass.** Thresholds are suggestions (thresholds.json).

| scenario | result | join | audible in/out | concealed in/out | longest silence in/out | recovery | share | camera | others audible% / silence ms | taps by hand | failed checks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| switch-silent-rtt50 | **FAIL** | 2.1 s |  |  |  | 34.7 s med, 36.0 s worst (n=10) |  |  | 100 / 0 | 20 | manual 20 (<=0), soundBackMedianMs 34676 (<=1000), soundBackWorstMs 36017 (<=1000) |
| switch-silent-rtt150 | **FAIL** | 1.3 s |  |  |  | 36.7 s med, 37.9 s worst (n=10) |  |  | 100 / 0 | 20 | manual 20 (<=0), soundBackMedianMs 36673 (<=1000), soundBackWorstMs 37931 (<=1000) |
| switch-events-rtt50 | **FAIL** | 1.1 s |  |  |  | 12.1 s med, 14.8 s worst (n=10) |  |  | 100 / 17 | 0 | soundBackMedianMs 12139 (<=1000), soundBackWorstMs 14800 (<=1000) |
| switch-events-rtt150 | **FAIL** | 1.5 s |  |  |  | 14.4 s med, 16.4 s worst (n=10) |  |  | 100 / 0 | 0 | soundBackMedianMs 14435 (<=1000), soundBackWorstMs 16430 (<=1000) |
| loss-10-down | **FAIL** | 492 ms | 99.9% / 100% | 10% / 0% | 20 ms / 0 ms |  |  | 9.2 fps 320 wide, frozen 6.3% | 100 / 0 | 0 | inConceal 10 (<=2), camFps 9.2 (>=12), camFreeze 6.3 (<=3) |
| loss-20-down | **FAIL** | 1.2 s | 99.9% / 100% | 19.6% / 0% | 16 ms / 0 ms |  |  | 8.4 fps 320 wide, frozen 4.1% | 100 / 0 | 0 | inConceal 19.6 (<=4) |
| loss-30-down | **FAIL** | 1.2 s | 99.9% / 100% | 28.4% / 0% | 20 ms / 0 ms |  |  | 10.1 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 28.4 (<=8) |
| loss-burst-down | **FAIL** | 505 ms | 96.8% / 98.2% | 10% / 0.4% | 679 ms / 554 ms |  |  | 9.4 fps 320 wide, frozen 0% | 100 / 0 | 0 | inAudible 96.8 (>=97), inConceal 10 (<=8), inSilenceMs 679 (<=400), outSilenceMs 554 (<=400) |
| loss-10-up | **FAIL** | 418 ms | 100% / 100% | 0% / 3.3% | 0 ms / 0 ms |  |  | 7.9 fps 320 wide, frozen 16.7% | 100 / 0 | 0 | outConceal 3.3 (<=2), camFps 7.9 (>=12), camFreeze 16.7 (<=3) |
| loss-20-up | **FAIL** | 568 ms | 100% / 100% | 0% / 6.2% | 0 ms / 0 ms |  |  | 5.2 fps 320 wide, frozen 33.2% | 100 / 0 | 0 | outConceal 6.2 (<=4), camFps 5.2 (>=8), camFreeze 33.2 (<=8) |
| loss-30-up | **FAIL** | 2.3 s | 100% / 100% | 0% / 10.8% | 0 ms / 0 ms |  |  | 2.6 fps 320 wide, frozen 61.7% | 100 / 0 | 0 | outConceal 10.8 (<=8), camFps 2.6 (>=5), camFreeze 61.7 (<=15) |
| loss-burst-up | **FAIL** | 158 ms | 99.9% / 99.5% | 0% / 8.5% | 20 ms / 61 ms |  |  | 9.4 fps 320 wide, frozen 0% | 100 / 0 | 0 | outConceal 8.5 (<=8) |
| 1m-4cams | **FAIL** | 423 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.5 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 9.5 (>=10) |
| 1m-share | **FAIL** | 471 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  | 6.7 fps 320 wide, frozen 21.5% | 9.7 fps 320 wide, frozen 0% | 100 / 0 | 0 | shareFps 6.7 (>=8), shareWidth 320 (>=1280), shareFreeze 21.5 (<=3) |
| 1m-mobile-4cams | **FAIL** | 2.7 s | 99.9% / 100% | 5.1% / 0.7% | 20 ms / 0 ms |  |  | 10.1 fps 320 wide, frozen 0% | 99.9 / 20 | 0 | inConceal 5.1 (<=1) |
| 1m-mobile-share | **FAIL** | 2.3 s | 100% / 100% | 5.1% / 0.9% | 0 ms / 0 ms |  | 6.6 fps 320 wide, frozen 22.4% | 9.8 fps 320 wide, frozen 0% | 99.9 / 20 | 0 | inConceal 5.1 (<=1), shareWidth 320 (>=1280), shareFreeze 22.4 (<=5) |
| clean | **FAIL** | 322 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.7 fps 320 wide, frozen 0% | 99.9 / 20 | 0 | camFps 9.7 (>=15) |
| 300k | PASS | 1.6 s | 100% / 99.9% | 0% / 0% | 14 ms / 20 ms |  |  | 9.8 fps 320 wide, frozen 0% | 100 / 0 | 0 |  |
| 80k | **FAIL** | 5.9 s | 91.5% / 87.6% | 55.2% / 13.3% | 753 ms / 2.2 s |  |  | 0 fps 0 wide, frozen 100% | 100 / 0 | 0 | inAudible 91.5 (>=95), outAudible 87.6 (>=95), inConceal 55.2 (<=5), outConceal 13.3 (<=5), outSilenceMs 2236 (<=2000) |
| loss-5 | **FAIL** | 657 ms | 100% / 99.9% | 5.1% / 1.1% | 0 ms / 16 ms |  |  | 9.5 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 5.1 (<=1), outConceal 1.1 (<=1), camFps 9.5 (>=14) |
| delay-200-j60 | **FAIL** | 4.2 s | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.4 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 9.4 (>=12) |
| outage-3s | PASS | 175 ms |  |  | 2.9 s / 2.9 s | 108 ms |  |  | 100 / 0 | 0 |  |
| outage-10s | PASS | 170 ms |  |  | 10.1 s / 10.3 s | 2.0 s |  |  | 100 / 0 | 0 |  |
| outage-40s | **FAIL** | 172 ms |  |  | 49.3 s / 48.8 s | 9.1 s |  |  | 100 / 20 | 0 | recoverMs 9085 (<=5000) |
| udp-blocked | **FAIL** | 248 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.7 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 9.7 (>=12) |
| udp-cut-midclass | **FAIL** | 204 ms |  |  | 32.9 s / 32.9 s | 33.2 s |  |  | 100 / 0 | 4 | manual 4 (<=0), recoverMs 33158 (<=5000) |
| server-restart | **FAIL** |  |  |  |  |  |  |  |  |  | page.waitForFunction: Timeout 20000ms exceeded. |
| browser-killed | PASS | 188 ms |  |  | 5.1 s / 4.9 s | 2.1 s |  |  | 100 / 0 | 1 |  |
| share-loss-5 | **FAIL** | 231 ms | 100% / 100% | 4.9% / 0% | 0 ms / 0 ms |  | 5.9 fps 320 wide, frozen 30.5% | 9.7 fps 320 wide, frozen 0% | 100 / 0 | 0 | shareFps 5.9 (>=10), shareWidth 320 (>=1280), shareFreeze 30.5 (<=3) |

- switch-silent-rtt50: carried over udp-sfu 2545 KiB, udp-turn 24 KiB
- switch-silent-rtt150: carried over udp-sfu 2824 KiB, udp-turn 23 KiB
- switch-events-rtt50: carried over udp-sfu 2436 KiB, udp-turn 21 KiB
- switch-events-rtt150: carried over udp-sfu 2569 KiB, udp-turn 22 KiB
- loss-10-down: carried over udp-sfu 1500 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-20-down: carried over udp-sfu 2200 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-30-down: carried over udp-sfu 1433 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-burst-down: carried over udp-sfu 1617 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-10-up: carried over udp-sfu 1299 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-20-up: carried over udp-sfu 1424 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- loss-30-up: carried over udp-sfu 1295 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- loss-burst-up: carried over udp-sfu 1510 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-4cams: carried over tcp-sfu 2002 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-share: carried over udp-sfu 2407 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-mobile-4cams: carried over udp-sfu 1851 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-mobile-share: carried over udp-sfu 1978 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- clean: carried over udp-sfu 1317 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 300k: carried over udp-sfu 1450 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 80k: carried over udp-sfu 420 KiB, tcp-sfu 358 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-5: carried over udp-sfu 1259 KiB, tcp-sfu 60 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- delay-200-j60: carried over udp-sfu 1521 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- outage-3s: carried over udp-sfu 638 KiB
- outage-10s: carried over udp-sfu 893 KiB
- outage-40s: carried over udp-sfu 837 KiB
- udp-blocked: carried over tcp-turn 1535 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- udp-cut-midclass: carried over udp-sfu 439 KiB, tcp-turn 258 KiB; no recovery 30 s after the fault ended; reloaded by hand
- browser-killed: carried over udp-sfu 829 KiB; taps after reopening: 2 (join included)
- share-loss-5: carried over udp-sfu 1785 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
