# ON: the first days

Status: done.

Built: days 1 to 7 as [onboarding.md](../onboarding.md) has them. `src/shared/first-days.js` says what belongs to which day. Pip's hand,
his lines in Dutch and English, the one balloon of day one, the buttons that come on their day, and the evening and next morning are in
`src/app/coach*.js`, `src/app/evening.js` and `src/ui/play/coach*`.

## Done when

| Line | How it was checked |
| --- | --- |
| Four program children play day one by touch at 375x667 and 1024x768 and reach the evening | `tests/e2e/first-day.e2e.mjs`, in Chromium, on the built game: one follows the hand, one taps anywhere, one never touches the balloon, one drags the sun at once |
| No line comes twice or at a wrong moment | The same test: no line twice in one park (tapping Pip asks him, and he may say it again), and the story in its order. Another island says its lines anew |
| Exactly one balloon on day one, in 50 different first parks | `tests/app/first-days.test.js` |
| With the sound off and all words hidden the pictures still tell what to do | A row of eight pictures and films at both sizes, looked at by eye and shown in the conversation of the build, not kept in the repository (no screenshots go in it). No child has judged it |

## Choices made here

- The view comes close to the rabbit of the story as it gets hungry and as it gets its ice cream, with a ring that stays on it in
  between. In calm motion it cuts. A child that pinches keeps its own zoom.
- A tap on a balloon ends walking along: the card of who walks along hides the strip that is needed then.
- On day one the sun runs on by itself three seconds after a drag. A child may not know the button yet.
- Green and the camera come on day one once a food stall stands, or from 14:00. Paths come on day 2, which onboarding.md does not name.
- The strip of rides is open at the first start.

## Lessons

- **The hand comes back after a tap on nothing:** it does, and `first-day.e2e.mjs` checks it.

## Not checked

- No child, no real phone and no real iPad. WebKit was not run.
- Nothing was heard: the read-aloud voice and the sounds.
- Days 2 to 7 by tests of what comes when, not walked through by eye. The line for the themes on day 7 was not seen.
- The wait for the first balloon is about three minutes after the third ride. Whether a child waits that long is for the
  child test.

## Needed elsewhere

- **The train's day 8** (the two lines and the hand that draws a round, onboarding.md sections 3 and 4) is not built: package ON ends
  at day 7. It needs a lesson in `src/app/coach-lessons.js` and words in `src/ui/play/coach-words.js`. For TN2 or D2.
- **U1:** `say.js` could take a picture with a line, so that the coach need not paint it back after the bubble is drawn anew.
- **D1:** `tests/e2e/first-day.e2e.mjs` moves to you with `tests/e2e/`. It steps the clock by hand and draws nothing.

Mended by their owners on the way: rides and stalls vanished at the last tick (PK), bought food was not seen in the paws (PK), and on
day one nearly everybody got hungry, so that one stall left the day half unhappy (DY). One line of ON's went into `src/app/game.js`,
the end of walking along.

## For the other Pip games

A program child that only does what the hand shows, on the built game with a stepped clock, finds dead ends that unit tests miss.
