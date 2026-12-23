# baseline-2 (full, 27 min)

**5/29 scenarios pass, 190/242 checks pass.** Thresholds are suggestions (thresholds.json).

| scenario | result | join | audible in/out | concealed in/out | longest silence in/out | recovery | share | camera | others audible% / silence ms | taps by hand | failed checks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| switch-silent-rtt50 | **FAIL** | 648 ms |  |  |  | 33.7 s med, 34.7 s worst (n=10) |  |  | 100 / 0 | 20 | manual 20 (<=0), soundBackMedianMs 33680 (<=1000), soundBackWorstMs 34681 (<=1000) |
| switch-silent-rtt150 | **FAIL** | 1.2 s |  |  |  | 35.4 s med, 36.0 s worst (n=10) |  |  | 100 / 0 | 20 | manual 20 (<=0), soundBackMedianMs 35422 (<=1000), soundBackWorstMs 35993 (<=1000) |
| switch-events-rtt50 | **FAIL** | 512 ms |  |  |  | 11.0 s med, 14.0 s worst (n=10) |  |  | 100 / 0 | 0 | soundBackMedianMs 11040 (<=1000), soundBackWorstMs 14030 (<=1000) |
| switch-events-rtt150 | **FAIL** | 1.2 s |  |  |  | 14.8 s med, 16.3 s worst (n=10) |  |  | 100 / 20 | 0 | soundBackMedianMs 14785 (<=1000), soundBackWorstMs 16255 (<=1000) |
| loss-10-down | **FAIL** | 566 ms | 100% / 100% | 9.6% / 0% | 0 ms / 0 ms |  |  | 9.6 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 9.6 (<=2), camFps 9.6 (>=12) |
| loss-20-down | **FAIL** | 1.1 s | 100% / 100% | 18% / 0% | 0 ms / 0 ms |  |  | 9.7 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 18 (<=4) |
| loss-30-down | **FAIL** | 912 ms | 99.9% / 100% | 27.9% / 0% | 20 ms / 0 ms |  |  | 9.7 fps 320 wide, frozen 11.5% | 99.9 / 20 | 0 | inConceal 27.9 (<=8) |
| loss-burst-down | **FAIL** | 171 ms | 98.7% / 100% | 8.9% / 0% | 61 ms / 0 ms |  |  | 9.5 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 8.9 (<=8) |
| loss-10-up | **FAIL** | 584 ms | 100% / 100% | 0% / 3.3% | 0 ms / 0 ms |  |  | 6.1 fps 320 wide, frozen 21.5% | 100 / 0 | 0 | outConceal 3.3 (<=2), camFps 6.1 (>=12), camFreeze 21.5 (<=3) |
| loss-20-up | **FAIL** | 755 ms | 100% / 100% | 0% / 6.4% | 0 ms / 0 ms |  |  | 4.6 fps 320 wide, frozen 42.5% | 100 / 0 | 0 | outConceal 6.4 (<=4), camFps 4.6 (>=8), camFreeze 42.5 (<=8) |
| loss-30-up | **FAIL** | 2.0 s | 100% / 100% | 0% / 12.8% | 0 ms / 0 ms |  |  | 2.4 fps 320 wide, frozen 66.7% | 100 / 0 | 0 | outConceal 12.8 (<=8), camFps 2.4 (>=5), camFreeze 66.7 (<=15) |
| loss-burst-up | **FAIL** | 213 ms | 99.5% / 99.1% | 0.1% / 8.8% | 154 ms / 82 ms |  |  | 7.3 fps 320 wide, frozen 18.4% | 100 / 0 | 0 | outConceal 8.8 (<=8), camFps 7.3 (>=8), camFreeze 18.4 (<=8) |
| 1m-4cams | **FAIL** | 487 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.7 fps 320 wide, frozen 0% | 99.9 / 19 | 0 | camFps 9.7 (>=10) |
| 1m-share | **FAIL** | 484 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  | 6 fps 320 wide, frozen 28.5% | 9.6 fps 320 wide, frozen 0% | 100 / 0 | 0 | shareFps 6 (>=8), shareWidth 320 (>=1280), shareFreeze 28.5 (<=3) |
| 1m-mobile-4cams | **FAIL** | 3.0 s | 100% / 100% | 4.5% / 0.8% | 0 ms / 0 ms |  |  | 9.9 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 4.5 (<=1) |
| 1m-mobile-share | **FAIL** | 4.7 s | 99.9% / 100% | 5.3% / 1.5% | 20 ms / 0 ms |  | 7.8 fps 320 wide, frozen 13.3% | 10 fps 320 wide, frozen 5% | 99.9 / 20 | 0 | joinMs 4660 (<=4000), inConceal 5.3 (<=1), outConceal 1.5 (<=1), shareWidth 320 (>=1280), shareFreeze 13.3 (<=5) |
| clean | **FAIL** | 181 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.6 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 9.6 (>=15) |
| 300k | PASS | 1.6 s | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 9.9 fps 320 wide, frozen 0% | 100 / 0 | 0 |  |
| 80k | **FAIL** | 7.1 s | 88.3% / 92.1% | 58.7% / 6.5% | 1.3 s / 1.8 s |  |  | 0.6 fps 320 wide, frozen 78.5% | 100 / 0 | 0 | inAudible 88.3 (>=95), outAudible 92.1 (>=95), inConceal 58.7 (<=5), outConceal 6.5 (<=5) |
| loss-5 | **FAIL** | 733 ms | 100% / 100% | 4.8% / 0.9% | 0 ms / 0 ms |  |  | 9.8 fps 320 wide, frozen 0% | 100 / 0 | 0 | inConceal 4.8 (<=1), camFps 9.8 (>=14) |
| delay-200-j60 | **FAIL** | 3.4 s | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 10 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 10 (>=12) |
| outage-3s | PASS | 218 ms |  |  | 2.9 s / 2.9 s | 0 ms |  |  | 100 / 0 | 0 |  |
| outage-10s | PASS | 204 ms |  |  | 10.1 s / 10.2 s | 2.1 s |  |  | 100 / 0 | 0 |  |
| outage-40s | **FAIL** | 200 ms |  |  | 48.6 s / 48.6 s | 8.6 s |  |  | 100 / 0 | 0 | recoverMs 8630 (<=5000) |
| udp-blocked | **FAIL** | 196 ms | 100% / 100% | 0% / 0.1% | 0 ms / 0 ms |  |  | 9.8 fps 320 wide, frozen 0% | 100 / 0 | 0 | camFps 9.8 (>=12) |
| udp-cut-midclass | **FAIL** | 284 ms |  |  | 33.1 s / 33.1 s | 33.3 s |  |  | 100 / 0 | 4 | manual 4 (<=0), recoverMs 33343 (<=5000) |
| server-restart | PASS | 421 ms |  |  | 4.6 s / 9.2 s | 1.7 s |  |  |  | 0 |  |
| browser-killed | PASS | 263 ms |  |  | 6.2 s / 6.0 s | 3.1 s |  |  | 100 / 0 | 1 |  |
| share-loss-5 | **FAIL** | 393 ms | 100% / 100% | 4.4% / 0% | 0 ms / 0 ms |  | 6.8 fps 320 wide, frozen 21.6% | 9.6 fps 320 wide, frozen 0% | 100 / 0 | 0 | shareFps 6.8 (>=10), shareWidth 320 (>=1280), shareFreeze 21.6 (<=3) |

- switch-silent-rtt50: carried over udp-sfu 2465 KiB
- switch-silent-rtt150: carried over udp-sfu 2658 KiB, udp-turn 22 KiB
- switch-events-rtt50: carried over udp-sfu 2221 KiB, udp-turn 20 KiB; clean participants did not hear each other within 25 s
- switch-events-rtt150: carried over udp-sfu 2552 KiB, udp-turn 21 KiB
- loss-10-down: carried over udp-sfu 1456 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-20-down: carried over udp-sfu 1511 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-30-down: carried over udp-sfu 1533 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-burst-down: carried over udp-sfu 1470 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-10-up: carried over udp-sfu 1426 KiB, tcp-sfu 85 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- loss-20-up: carried over udp-sfu 1434 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- loss-30-up: carried over udp-sfu 1294 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- loss-burst-up: carried over udp-sfu 1564 KiB; impaired person's encoder 320 wide 9 fps 30 kbit/s, limited by bandwidth
- 1m-4cams: carried over udp-sfu 1994 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-share: carried over udp-sfu 2321 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-mobile-4cams: carried over udp-turn 1605 KiB, udp-sfu 544 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 1m-mobile-share: carried over udp-sfu 2150 KiB, udp-turn 26 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- clean: carried over udp-sfu 1457 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 300k: carried over udp-sfu 1444 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- 80k: carried over tcp-sfu 449 KiB, udp-sfu 363 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- loss-5: carried over udp-sfu 1453 KiB, tcp-sfu 22 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- delay-200-j60: carried over udp-sfu 1546 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- outage-3s: carried over udp-sfu 652 KiB
- outage-10s: carried over udp-sfu 818 KiB
- outage-40s: carried over udp-sfu 860 KiB
- udp-blocked: carried over tcp-turn 1385 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
- udp-cut-midclass: carried over udp-sfu 373 KiB, tcp-turn 262 KiB; no recovery 30 s after the fault ended; reloaded by hand
- server-restart: carried over udp-sfu 740 KiB
- browser-killed: carried over udp-sfu 817 KiB; taps after reopening: 2 (join included)
- share-loss-5: carried over udp-sfu 1803 KiB; impaired person's encoder 320 wide 10 fps 30 kbit/s, limited by bandwidth
