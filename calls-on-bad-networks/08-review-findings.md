# What a code review found

An independent review of the new engine, by reading only, before it was merged. The unit tests were passing. The blocker and the findings rated high were then worked on, and each has a change in the code; not every fix has its own test. They are kept here because each is easy to repeat.

| Severity | Finding | General lesson |
|---|---|---|
| Blocker | People admitted from a waiting room got no sound or video. "Joined" was set while they waited, so media never started | Test every way into a call, not only the direct one |
| High | Firefox was thought to lack the `transport` statistic used to detect silence, so media would never count as working. Not tested at review time | Do not build the health check on one browser's statistics |
| High | One crafted 1,200-byte voice packet could hold about 290 redundant frames, each forwarded to every listener: about 8,600 packets in a 30-person room | Anything you copy for others needs a limit. Four copies is enough |
| High | A repeatable negotiation error rebuilt the call at once, forever, because each rebuild reset the retry delay | Reset a retry delay only after real success |
| High | "Keep my media" checked the person, not the page. A phone could resume with the laptop's connection and hear nothing | Identify the connection, not the user |
| High | Login renewal ran after the socket opened, inside a 5 s limit | Renew first, then connect |
| High | Pages loaded before and after an update disagreed on where a shared screen appears | Old pages survive a server restart. Plan for both |
| Medium | A session description for 30 people was estimated at 100–130 KB, near a 128 KiB limit | Measure the largest message you can produce |
| Minor | Redundant frames could carry a little sound from before a person was unmuted | Permission applies to copies too |
| Minor | A recorded connectivity check might be replayed from another address, by someone able to see the traffic. It could disrupt media, not expose it. Not confirmed | Moving a path on a valid check has a cost |
