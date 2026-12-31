# EX1: the faster day, and the sun that turns back in sight

Status: done. 31 December 2026.

## Built
- A button beside run: 1, 3 or 6 times. It goes back to 1 by itself in the cases of [explaining.md](../explaining.md) section 3. The speed is not saved.
- A tap on a balloon and Pip's help roll the sun back in sight. The day is back at once (`t`), only the picture runs behind (`shown`, `src/app/sun.js`). The hand, the ring, the balloon's place and the next line wait. A finger on the park or on the sun ends it. In calm motion the park fades and an arrow back stands on the bar for a second.
- The first balloon of day one counts in ticks, not in seconds (100 after the first ride, 14 after the third), and the day goes at its own pace when it comes.
- At 3 and 6 times each sound of the park comes once a second at most (`src/app/noises.js`).
- The fingers on the park moved from `game.js`, which had 399 lines, to `src/app/park-fingers.js`.

## "Done when"
- **A test for every way back to 1, and the same evening.** `tests/app/faster.test.js`: balloon, Pip, 19:00, a new day, another island, after riding along (`no-ride.test.js`, with a ride that ends at once), putting down and dragging keep the speed; a day at 6 times ends in the same evening card and the same saved park as at 1.
- **`t` is the tick of the wish from the first frame; a stall put down in the middle of the rolling opens then.** Same file.
- **`zones.e2e.mjs` green with the button.** Its list and `OVER` in `free.js` take `.play-run`, which the new button has too, so neither file changed. Looked at, in the built game: 320x568, 375x667, 768x1024, 1024x768, left-handed, a balloon at the top.
- **At 6 times nobody stutters or jumps.** Twelve pictures in a row, 30 a second, of a day 7: every walker goes on in small steps.
- **Sounds do not pile up.** A test in `faster.test.js`; not judged by ear.
- **The frame takes no longer.** On the fullest free island of version 1 (30 rides), the script of a frame took 1.5 to 1.8 ms at 1 time and 1.8 ms at 6, with the drawing left out, on a computer. The drawing itself does not depend on the speed.
- **In grey the three speeds are told apart:** two arrows or three, pressed in or not.
- **On film,** at 375x667 and 1024x768: a whole day at 3 and at 6 times, and a balloon tapped early and late in the day.

## Other than designed
- On a phone the button stands 62 px from the top, not 58: closer, and run and this button would not both answer over 52 px.
- The sounds of the park are held back at 3 and 6 times; the design asked only that they do not pile up.
- Changed beside the files that the design names, each only where the faster or the rolling day asks for it: `coach.js`, `coach-story.js`, `hanging.js`, `guests.js`, `along.js`, `evening.js`, `park-fingers.js` (new) and `ui/play/arc.js`. `free.js` and `cards.css` did not change.

## Lessons met
- Nothing over the park without a place in `ui/play/free.js`: see above.
- Colour is never the only signal: the number of arrows and the button pressed in.
- A test counts ticks, not seconds of a busy machine.

## Not checked
- No iPad, no phone, no Safari by hand, and no child. Whether 6 times is nice to look at or only useful.
- No sound was heard.
- The film pictures come 8 times a second, so turning rides look less even in them than in the game.
- The frame time is script time on a computer, not the frames of an old iPad.

## Changes needed in files of others
- None. EX2 takes over `coach*.js`: `wait()` in `coach.js` and the counting in ticks in `coach-story.js` are new there.

## After the push
The first run on GitHub was red: in `tests/e2e/beginnings.e2e.mjs` (TP1) the tap on run, on the fair at a tablet, took more than 30 seconds on a busy runner. Before and after this package the tap takes 2 seconds here and a frame the same time. The test now gives that one tap the time it gives the park to load; what it measures did not change.

## For the other Pip games
A button for a faster playback that goes back by itself where there is something to see, and a way back that is shown instead of jumped, suit any game that plays a solution or a move out by itself.
