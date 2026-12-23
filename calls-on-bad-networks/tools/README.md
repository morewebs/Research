# Tools

Node 24, Python 3 and Chrome; the simulator runs in Linux (here WSL 2). Run `npm install` in this folder once to get `playwright-core`. Set `CHROME` if Chrome is not in the default Windows location. All test browsers are muted.

| Path | What it does | State |
|---|---|---|
| `repro/silent-camera-off.mjs` | Shows that Chrome's `<video>` stays silent until video starts | runs on its own |
| `voice/sctp.mjs` | Data channel under loss | runs on its own |
| `voice/red.mjs` | Opus against RED, Chrome to Chrome: `node red.mjs loss10 loss30` | runs on its own |
| `voice/signal.mjs` | Recognisable speech-like source, and the scorer | library |
| `voice/proxy.mjs` | Impaired UDP and TCP links | library |
| `rounds/link-probe.mjs`, `echo.py` | Watches the link and the processor during a test: `node link-probe.mjs <ip of echo.py> <seconds> <log>` | runs on its own |
| `clock/` | Compares the clocks; replaces the fast one with `LD_PRELOAD` | runs on its own |
| `simulated-call/net.sh` | Shaped network namespaces. **Needs root and changes iptables**; `net.sh off` undoes it | runs on its own |
| `bench/` | The 29-scenario bench | needs adapting |

`bench/` drove a private app. Its page and API were removed: write `createCall()` and the button names in `bench/app.mjs`, and adjust the server start, the URLs and the message names in `lab.py`. The adapted copy has been checked for syntax only.
