# ON: the first days

Status: done.

Built: days 1 to 7 and the train's day 8 as [onboarding.md](../onboarding.md) has them. `src/shared/first-days.js` says what belongs to which day. Pip's hand,
his lines in Dutch and English, the one balloon of day one, the buttons that come on their day, and the evening and next morning are in
`src/app/coach*.js`, `src/app/evening.js` and `src/ui/play/coach*`.

## Done when

| Line | How it was checked |
| --- | --- |
| Four program children play day one by touch at 375x667 and 1024x768 and reach the evening | `tests/e2e/first-day.e2e.mjs`, in Chromium, on the built game: one follows the hand, one taps anywhere, one never touches the balloon, one drags the sun at once |
| No line comes twice or at a wrong moment | The same test: no line twice in one park (tapping Pip asks him, and he may say it again), and the story in its order. Another island says its lines anew |
| Exactly one balloon on day one, in 50 different first parks | `tests/app/first-days.test.js` |
| With the sound off and all words hidden the pictures still tell what to do | A row of eight pictures and films at both sizes, looked at by eye and shown in the conversation of the build, not kept in the repository (no screenshots go in it). No child has judged it |

On GitHub the checks, the clip and both first-day browser tests were green on `develop` at af02f42. The last change of ON's after
that commit was run here only: the tests of `tests/app/first-days.test.js` and `tests/e2e/first-day.e2e.mjs`. Some runs that day
were red on one test that is GL's, "no visitor flickers in webkit".

## Choices made here

- The view comes close to the rabbit of the story as it gets hungry and as it gets its ice cream, with a ring that stays on it in
  between. In calm motion it cuts. A child that pinches keeps its own zoom.
- The story never moves the view while something is in the child's hand or chosen by them, while a finger drags or draws,
  or for three seconds after a touch (`coach-quiet.js`): a small finger would land on another thing than it aimed at. It
  comes afterwards; a tap on the balloon or on Pip asks for the view, so then it goes at once. Added after the report.
- A tap on a balloon ends walking along: the card of who walks along hides the strip that is needed then.
- On day one the sun runs on by itself three seconds after a drag. A child may not know the button yet.
- Green and the camera come on day one once a food stall stands, or from 14:00. Paths come on day 2, which onboarding.md does not name.
- The strip of rides is open at the first start.
- While nothing is asked yet, the view goes once to the first who ride, when all three rides stand.
- After the ice cream the story plays at the gate, so the view goes to see a ride in use. The rabbit mostly walks a minute or
  more to its next one, so it is the nearest ride where somebody sits or is about to get on; a walk of under twenty seconds is
  followed. A finger ends it, and Pip's next hint waits until the view is back.
- The balloon takes a hungry rabbit that stands free rather than one in a line, so that the ring holds only that one.
- Day 8: the hand points at the rails, then at the train, then draws a round. The round is one that the park says it can lay,
  with its rails near the line, all of it free of cloud and in sight. Water or rides in the way get the train's own line.
- Added with the coaster (CR): while a finger draws a line, the example hand and its dotted trail go at once and stay away.
  They come back only when nothing happens for a while.

## Lessons

- **The hand comes back after a tap on nothing:** it does, and `first-day.e2e.mjs` checks it.

## Not checked

- No child, no real phone and no real iPad. WebKit was not run.
- Nothing was heard: the read-aloud voice and the sounds.
- Days 2 to 7 by tests of what comes when, not walked through by eye. The line for the themes on day 7 was not seen.
- In 50 parks the first balloon hangs about eight seconds after the third ride, and the rabbit eats about half a minute after
  the stall is put down. Measured by program, with its sun; whether a child waits that long is for the child test.
- Day 8 was walked through once at 1024x768 with a finger along the hand's round, not on a phone.

## Needed elsewhere

- **U1:** `say.js` could take a picture with a line, so that the coach need not paint it back after the bubble is drawn anew.
- **D1:** `tests/e2e/first-day.e2e.mjs` moves to you with `tests/e2e/`. It steps the clock by hand and draws nothing.

Mended by their owners on the way: rides and stalls vanished at the last tick (PK), bought food was not seen in the paws (PK), and on
day one nearly everybody got hungry, so that one stall left the day half unhappy (DY). One line of ON's went into `src/app/game.js`,
the end of walking along.

## For the other Pip games

A program child that only does what the hand shows, on the built game with a stepped clock, finds dead ends that unit tests miss.
