# engine-early (full, 20.4 min)

**17/29 scenarios pass, 206/230 checks pass.** Thresholds are suggestions (thresholds.json).

| scenario | result | join | audible in/out | concealed in/out | longest silence in/out | recovery | share | camera | others audible% / silence ms | taps by hand | failed checks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| switch-silent-rtt50 | PASS | 519 ms |  |  |  | 913 ms med, 975 ms worst (n=10) |  |  | 100 / 0 | 0 |  |
| switch-silent-rtt150 | **FAIL** | 1.5 s |  |  |  | 855 ms med, 1.0 s worst (n=10) |  |  | 100 / 0 | 0 | soundBackWorstMs 1024 (<=1000) |
| switch-events-rtt50 | PASS | 421 ms |  |  |  | 339 ms med, 769 ms worst (n=10) |  |  | 100 / 0 | 0 |  |
| switch-events-rtt150 | PASS | 1.4 s |  |  |  | 639 ms med, 905 ms worst (n=10) |  |  | 100 / 0 | 0 |  |
| loss-10-down | PASS | 595 ms | 100% / 100% | 0.1% / 0% | 0 ms / 0 ms |  |  | 19.1 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-20-down | PASS | 1.8 s | 100% / 99.9% | 0.2% / 0% | 0 ms / 19 ms |  |  | 18.7 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-30-down | PASS | 1.7 s | 100% / 99.9% | 0.3% / 0% | 0 ms / 21 ms |  |  | 17.7 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-burst-down | **FAIL** | 191 ms | 99.9% / 71.8% | 0.3% / 0% | 21 ms / 8.5 s |  |  | 19 fps 640 wide, frozen 0% | 100 / 0 | 0 | outAudible 71.8 (>=97), outSilenceMs 8521 (<=400) |
| loss-10-up | PASS | 544 ms | 99.9% / 100% | 0% / 0.2% | 20 ms / 0 ms |  |  | 19.4 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-20-up | PASS | 697 ms | 99.9% / 100% | 0% / 1.4% | 19 ms / 0 ms |  |  | 19 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| loss-30-up | **FAIL** | 1.1 s | 55% / 99.9% | 46.5% / 2.6% | 723 ms / 21 ms |  |  | 0.1 fps 640 wide, frozen 98.3% | 100 / 0 | 0 | inAudible 55 (>=95), inConceal 46.5 (<=8), camFps 0.1 (>=5), camFreeze 98.3 (<=15) |
| loss-burst-up | **FAIL** | 189 ms | 100% / 99.1% | 0% / 8.5% | 0 ms / 120 ms |  |  | 19.1 fps 640 wide, frozen 0% | 100 / 0 | 0 | outConceal 8.5 (<=8) |
| 1m-4cams | PASS | 389 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.7 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| 1m-share | **FAIL** | 445 ms | 96.9% / 100% | 3.3% / 0% | 939 ms / 0 ms |  | 16.4 fps 640 wide, frozen 0% | 7.5 fps 160 wide, frozen 16.4% | 100 / 0 | 0 | inAudible 96.9 (>=99), inConceal 3.3 (<=1), inSilenceMs 939 (<=300), shareWidth 640 (>=1280), camFreeze 16.4 (<=10) |
| 1m-mobile-4cams | PASS | 1.8 s | 100% / 100% | 0.8% / 0% | 0 ms / 0 ms |  |  | 10.7 fps 160 wide, frozen 0% | 99.9 / 21 | 0 |  |
| 1m-mobile-share | **FAIL** | 2.4 s | 99.3% / 100% | 2.8% / 0.1% | 219 ms / 0 ms |  | 14.7 fps 640 wide, frozen 0% | 9.4 fps 160 wide, frozen 3.3% | 100 / 0 | 0 | inConceal 2.8 (<=1), shareWidth 640 (>=1280) |
| clean | PASS | 168 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.4 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| 300k | **FAIL** | 1.3 s | 100% / 99.9% | 0% / 2.5% | 0 ms / 19 ms |  |  | 7.8 fps 160 wide, frozen 25.2% | 100 / 0 | 0 | outConceal 2.5 (<=2) |
| 80k | **FAIL** | 5.7 s | 15.5% / 32.3% | 19.2% / 14.6% | 5.6 s / 20.5 s |  |  | 0 fps 0 wide, frozen 100% | 99.9 / 20 | 0 | inAudible 15.5 (>=95), outAudible 32.3 (>=95), inConceal 19.2 (<=5), outConceal 14.6 (<=5), inSilenceMs 5600 (<=2000), outSilenceMs 20526 (<=2000) |
| loss-5 | PASS | 375 ms | 100% / 100% | 0.1% / 0.1% | 0 ms / 0 ms |  |  | 19.3 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| delay-200-j60 | PASS | 3.0 s | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 15.7 fps 640 wide, frozen 0% | 100 / 0 | 0 |  |
| outage-3s | **FAIL** | 200 ms |  |  |  |  |  |  |  |  | locator.waitFor: Timeout 20000ms exceeded. |
| outage-10s | **FAIL** | 195 ms |  |  |  |  |  |  |  |  | locator.waitFor: Timeout 20000ms exceeded. |
| outage-40s | **FAIL** | 251 ms |  |  |  |  |  |  |  |  | locator.waitFor: Timeout 20000ms exceeded. |
| udp-blocked | PASS | 290 ms | 100% / 100% | 0% / 0% | 0 ms / 0 ms |  |  | 19.4 fps 640 wide, frozen 3.3% | 100 / 0 | 0 |  |
| udp-cut-midclass | PASS | 194 ms |  |  | 2.3 s / 2.6 s | 2.8 s |  |  | 100 / 0 | 0 |  |
| server-restart | PASS | 170 ms |  |  | 3.1 s / 4.2 s | 269 ms |  |  |  | 0 |  |
| browser-killed | PASS | 194 ms |  |  | 4.7 s / 4.8 s | 1.6 s |  |  | 100 / 0 | 0 |  |
| share-loss-5 | **FAIL** | 367 ms | 100% / 100% | 0.1% / 0% | 0 ms / 0 ms |  | 32.3 fps 640 wide, frozen 3.3% | 19.3 fps 640 wide, frozen 3.3% | 100 / 0 | 0 | shareWidth 640 (>=1280), shareFreeze 3.3 (<=3) |

- switch-silent-rtt50: carried over udp-sfu 4992 KiB
- switch-silent-rtt150: carried over udp-sfu 5101 KiB
- switch-events-rtt50: carried over udp-sfu 4784 KiB
- switch-events-rtt150: carried over udp-sfu 4964 KiB
- loss-10-down: carried over udp-sfu 5547 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- loss-20-down: carried over udp-sfu 5757 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- loss-30-down: carried over udp-sfu 5558 KiB; impaired person's encoder 640 wide 19 fps 327 kbit/s, limited by none
- loss-burst-down: carried over udp-sfu 5744 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- loss-10-up: carried over udp-sfu 6731 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- loss-20-up: carried over udp-sfu 5160 KiB; impaired person's encoder 640 wide 20 fps 352 kbit/s, limited by none
- loss-30-up: carried over udp-sfu 5811 KiB, udp-turn 43 KiB; impaired person's encoder 160 wide 14 fps 120 kbit/s, limited by bandwidth
- loss-burst-up: carried over udp-sfu 4697 KiB; impaired person's encoder 640 wide 19 fps 544 kbit/s, limited by none
- 1m-4cams: carried over udp-sfu 6183 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- 1m-share: carried over udp-sfu 5018 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- 1m-mobile-4cams: carried over udp-sfu 5144 KiB; impaired person's encoder 640 wide 20 fps 530 kbit/s, limited by none
- 1m-mobile-share: carried over udp-sfu 5492 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- clean: carried over udp-sfu 4749 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- 300k: carried over udp-sfu 2378 KiB; impaired person's encoder 160 wide 15 fps 120 kbit/s, limited by bandwidth
- 80k: carried over tcp-turn 540 KiB, udp-sfu 306 KiB, tcp-sfu 181 KiB; impaired person's encoder 160 wide 15 fps 30 kbit/s, limited by bandwidth
- loss-5: carried over udp-turn 5334 KiB, tcp-turn 84 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
- delay-200-j60: carried over udp-sfu 5454 KiB, udp-turn 21 KiB; impaired person's encoder 160 wide 16 fps 120 kbit/s, limited by none
- udp-blocked: carried over tcp-turn 4785 KiB; impaired person's encoder 640 wide 19 fps 600 kbit/s, limited by none
- udp-cut-midclass: carried over tcp-turn 1038 KiB, udp-sfu 755 KiB
- server-restart: carried over udp-sfu 1544 KiB
- browser-killed: carried over udp-sfu 1740 KiB; taps after reopening: 1 (join included)
- share-loss-5: carried over udp-sfu 9579 KiB; impaired person's encoder 640 wide 20 fps 600 kbit/s, limited by none
