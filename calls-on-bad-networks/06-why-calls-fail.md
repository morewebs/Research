# Why calls fail

An early real call went badly: people could not hear each other, joining was slow and the shared screen was choppy. Production had recorded nothing about joins or media, so **we cannot prove which of these faults hit that call**. All were confirmed in the code, and most were reproduced locally.

## No network fault needed

**A person with the camera off is silent in Chrome.** One stream held the sound and a video track that had not started. Chrome waits for the first picture before a `<video>` element plays anything, sound included. Packets arrive, the call says "connected", and nothing is heard. The same track in its own `<audio>` element plays.

| Element | Stream | Plays? |
|---|---|---|
| `<video>` | sound + video not started | no, `readyState` 0 |
| `<audio>` | the same sound | yes |
| `<video>` | sound only | yes |

Repeat it with [silent-camera-off.mjs](tools/repro/silent-camera-off.mjs). **Fix:** give each person a separate audio element that is always present. Keep video elements muted.

**Refreshing locks you out.** The server kept the old seat for 45 s and refused the newcomer as a duplicate: 43–47 s and 70–81 refusals in five measurements. Refreshing is exactly what people do when sound fails. **Fix:** the newest signed-in connection takes the seat. The replaced page must stop for good, or two tabs evict each other forever.

**Two rooms for one meeting.** Nothing prevented two live sessions of the same meeting, so people could sit in different ones. **Fix:** make "start" return the running session, and enforce one in the database.

**Blocked autoplay, ignored.** The browser refuses to play sound and the page says nothing. **Fix:** a visible "tap to hear" button.

## A brief drop is enough

| Fault | Effect | Fix |
|---|---|---|
| Signalling came back, media did not | Reconnected in 0.6 s, then no sound for good, while the page said "connected" | Agree explicitly on whether the media connection survived |
| Login token expired mid-call | After about 16 minutes, any drop meant endless refused reconnects | Fetch a fresh token before connecting. Retry if the server is unreachable; stop only if it refuses |
| Renewing the token rebuilt the call | A routine renewal cut everyone's sound | Never tie the life of a call to a token |
| No reaction to a failed media path | Silence for good while chat still worked | Restart ICE, then rebuild |
| Reload while the server restarts | Signed-in people saw the sign-in form | Tell "unreachable" apart from "signed out" |
| Relay credentials expire | Expected after about an hour on the relay (from code, not run) | Let an existing relay session renew |

## Weak networks

- **Renumbered packets.** The server numbered packets in order of arrival, so a successful retransmission landed in the wrong place. One percent upload loss gave 7.8 fps and 9.3 of 15 s frozen for every viewer, while statistics showed 0% loss.
- **No bandwidth control.** Every camera was sent at full rate until the link was full and voice broke up.
- **One quality only.** With a single video quality, a weak phone gets either everything or nothing.
- **Large rooms.** Session descriptions grow with every participant and rejoin. By calculation, about 20–30 people reach a 128 KiB message limit, and the connection then closes in a loop.

## What to record

Log these per person from the first day: join and refusal reasons, media path state, UDP or TCP, loss, round-trip time, concealed voice, and frozen video. Show the state of sound separately from the state of chat. "Connected" must mean that sound can flow.
