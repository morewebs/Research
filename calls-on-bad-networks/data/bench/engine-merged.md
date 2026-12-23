# engine-merged (full, 18.2 min)

**19/29 scenarios pass, 215/242 checks pass.** Thresholds are suggestions (thresholds.json).

| scenario | result | join | audible in/out | concealed in/out | longest silence in/out | recovery | share | camera | others audible% / silence ms | taps by hand | failed checks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| switch-silent-rtt50 | **FAIL** | 579 ms |  |  |  | 878 ms med, 1.1 s worst (n=10) |  |  | 99.9 / 21 | 0 | soundBackWorstMs 1066 (<=1000) |
| switch-silent-rtt150 | **FAIL** | 1.1 s |  |  |  | 980 ms med, 1.1 s worst (n=10) |  |  | 100 / 0 | 0 | soundBackWorstMs 1057 (<=1000) |
| switch-events-rtt50 | PASS | 434 ms |  |  |  | 0 ms med, 682 ms worst (n=10) |  |  | 100 / 0 | 0 |  |
| switch-events-rtt150 | **FAIL** | 1.2 s |  |  |  | 634 ms med, 1.8 s worst (n=10) |  |  | 100 / 0 | 0 | soundBackWorstMs 1778 (<=1000) |
| loss-10-down | PASS | 357 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.3 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-20-down | **FAIL** | 1.8 s | 86.8% / 100% | 13.1% / 0% | 2.1 s / 0 ms |  |  | 15 fps 640 wide, frozen 11.5% | 100 / 0 | 0 | inAudible 86.8 (>=98), inConceal 13.1 (<=4), inSilenceMs 2080 (<=500), camFreeze 11.5 (<=8) |
| loss-30-down | PASS | 580 ms | 100% / 100% | 0.4% / 0% | 0 ms / 0 ms |  |  | 18.2 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-burst-down | PASS | 186 ms | 100% / 100% | 0.4% / 0% | 0 ms / 0 ms |  |  | 19 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-10-up | PASS | 524 ms | 100% / 100% | 0% / 0.4% | 0 ms / 0 ms |  |  | 19 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-20-up | PASS | 874 ms | 100% / 99.9% | 0% / 1.1% | 0 ms / 19 ms |  |  | 19.5 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-30-up | PASS | 900 ms | 100% / 100% | 0% / 3.6% | 0 ms / 0 ms |  |  | 14.2 fps 160 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-burst-up | PASS | 187 ms | 100% / 99.6% | 0.3% / 7.6% | 0 ms / 121 ms |  |  | 19.2 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| 1m-4cams | PASS | 415 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.7 fps 640 wide, frozen 0% | 99.9 / 20 | 0 |  |
| 1m-share | **FAIL** | 453 ms | 99.3% / 100% | 2% / 0% | 201 ms / 0 ms |  | 17.7 fps 640 wide, frozen 0% | 10.2 fps 160 wide, frozen 0% | 100 / 0 | 0 | inConceal 2 (<=1), shareWidth 640 (>=1280) |
| 1m-mobile-4cams | **FAIL** | 2.0 s | 100% / 96.4% | 1.5% / 2.5% | 0 ms / 940 ms |  |  | 10.3 fps 160 wide, frozen 16.5% | 100 / 0 | 0 | outAudible 96.4 (>=99), inConceal 1.5 (<=1), outConceal 2.5 (<=1), outSilenceMs 940 (<=300), camFreeze 16.5 (<=8) |
| 1m-mobile-share | **FAIL** | 1.9 s | 100% / 100% | 1.9% / 0.1% | 0 ms / 0 ms |  | 10 fps 160 wide, frozen 29% | 9.8 fps 160 wide, frozen 29% | 100 / 0 | 0 | inConceal 1.9 (<=1), shareWidth 160 (>=1280), shareFreeze 29 (<=5), camFreeze 29 (<=15) |
| clean | PASS | 163 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.4 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| 300k | PASS | 1.3 s | 99.9% / 100% | 0.4% / 1.1% | 19 ms / 0 ms |  |  | 10.5 fps 160 wide, frozen 0% | 99.9 / 21 | 0 |  |
| 80k | **FAIL** | 5.3 s | 35.6% / 72.5% | 33.7% / 18.1% | 3.1 s / 3.7 s |  |  | 0 fps 160 wide, frozen 95.9% | 100 / 0 | 0 | inAudible 35.6 (>=95), outAudible 72.5 (>=95), inConceal 33.7 (<=5), outConceal 18.1 (<=5), inSilenceMs 3138 (<=2000), outSilenceMs 3741 (<=2000) |
| loss-5 | PASS | 546 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.6 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| delay-200-j60 | **FAIL** | 2.7 s | 99.3% / 99.1% | 1.4% / 1.5% | 227 ms / 265 ms |  |  | 17 fps 640 wide, frozen 0% | 98.2 / 559 | 0 | othersAudible 98.2 (>=99), othersSilenceMs 559 (<=500) |
| outage-3s | PASS | 194 ms |  |  | 2.9 s / 3.0 s | 338 ms |  |  | 100 / 0 | 0 |  |
| outage-10s | PASS | 182 ms |  |  | 11.5 s / 11.5 s | 1.4 s |  |  | 100 / 0 | 0 |  |
| outage-40s | **FAIL** | 172 ms |  |  | 47.0 s / 46.7 s | 7.1 s |  |  | 100 / 0 | 0 | recoverMs 7105 (<=5000) |
| udp-blocked | PASS | 298 ms | 100% / 100% | 0.1% / 0.2% | 0 ms / 0 ms |  |  | 19.5 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| udp-cut-midclass | PASS | 216 ms |  |  | 2.5 s / 2.6 s | 2.8 s |  |  | 100 / 0 | 0 |  |
| server-restart | PASS | 188 ms |  |  | 4.3 s / 4.4 s | 733 ms |  |  |  | 0 |  |
| browser-killed | PASS | 311 ms |  |  | 5.7 s / 6.2 s | 3.0 s |  |  | 100 / 0 | 0 |  |
| share-loss-5 | PASS | 353 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  | 33.1 fps 1920 wide, frozen 0% | 19.5 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |

- switch-silent-rtt50: carried over udp-sfu 5089 KiB
- switch-silent-rtt150: carried over udp-sfu 5222 KiB
- switch-events-rtt50: carried over udp-sfu 4579 KiB
- switch-events-rtt150: carried over udp-sfu 5108 KiB
- loss-10-down: carried over udp-sfu 5565 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- loss-20-down: carried over tcp-turn 3092 KiB, udp-sfu 2875 KiB, udp-turn 24 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- loss-30-down: carried over udp-sfu 5471 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- loss-burst-down: carried over udp-sfu 5729 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- loss-10-up: carried over udp-sfu 6396 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- loss-20-up: carried over udp-sfu 5373 KiB; impaired person's encoder 640 wide 19 fps 309 kbit/s, limited by none
- loss-30-up: carried over udp-sfu 3921 KiB; impaired person's encoder 160 wide 15 fps 120 kbit/s, limited by bandwidth
- loss-burst-up: carried over udp-sfu 4692 KiB; impaired person's encoder 640 wide 19 fps 566 kbit/s, limited by none
- 1m-4cams: carried over udp-sfu 6145 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- 1m-share: carried over udp-sfu 4950 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- 1m-mobile-4cams: carried over tcp-turn 2532 KiB, udp-sfu 725 KiB; impaired person's encoder 160 wide 10 fps 53 kbit/s, limited by bandwidth
- 1m-mobile-share: carried over udp-sfu 5015 KiB, tcp-sfu 420 KiB; impaired person's encoder 640 wide 16 fps 217 kbit/s, limited by none
- clean: carried over udp-sfu 4741 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- 300k: carried over udp-sfu 2492 KiB; impaired person's encoder 160 wide 15 fps 120 kbit/s, limited by bandwidth
- 80k: carried over tcp-sfu 492 KiB, udp-sfu 385 KiB; impaired person's encoder 160 wide 15 fps 30 kbit/s, limited by bandwidth
- loss-5: carried over udp-turn 5339 KiB, tcp-sfu 74 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- delay-200-j60: carried over udp-sfu 6498 KiB, udp-turn 20 KiB; impaired person's encoder 160 wide 16 fps 120 kbit/s, limited by none
- outage-3s: carried over udp-sfu 1669 KiB
- outage-10s: carried over udp-sfu 1471 KiB
- outage-40s: carried over udp-sfu 1911 KiB
- udp-blocked: carried over tcp-turn 4803 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- udp-cut-midclass: carried over tcp-turn 923 KiB, udp-sfu 762 KiB
- server-restart: carried over udp-sfu 1556 KiB
- browser-killed: carried over udp-sfu 1987 KiB; taps after reopening: 1 (join included)
- share-loss-5: carried over udp-sfu 9928 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
