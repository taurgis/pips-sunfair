# HB: the happy balloon

`Status: done`

The owner saw that an ice cream stayed on the sun bar beside a new ice cream stall, and nothing said whether it had helped. Now the balloon answers: it flies to what was put down, turns pink, and bursts into hearts when the first has it. The bar is only the sun.

## 1. How each "Done when" was checked

| Line | How |
| --- | --- |
| `clip` finds nothing | `npm run clip` on this, 995 days and 168,678 visitors: 0 on all five lines, nobody closer than 0.300 |
| `days` has no more parks to look at | Before and after, the same program: the child that helps has 57 and 58 of 100 happy over sixty days, and 8 mornings without a balloon instead of none. Of twelve parks ten have as many happy or more; two with 7 rides have 2 and 3 of 100 fewer. The flower garden opens on the evening of day 2, as before |
| Helped within a minute in nine of ten | 23 of 24 small parks, 30 of 32 large ones without another stall. The middle one has its first ice cream after 19 and 21 seconds; it was 58 and 57 |
| Calm motion | `tests/app/gladness.test.js`, and a film: the balloon is over the stall at once, hearts come and go without moving |
| Grey | The pink balloon has a heart at its corner, one at the edge of the screen has a solid ring instead of a dashed one. Looked at in grey |
| Nothing covers a button | The hearts lie under every button; balloons keep clear of them as before (`tests/ui/play/balloons.test.js`), and the browser tests go over the screens |
| Day one | `coach` and `first-day` tests; looked at the whole of it on phone and tablet. The one balloon of that day stays over its rabbit and turns pink there |

## 2. Lessons

- **Nothing before a change moves** (rule 6): the friend is there from the tick after building, and so is the call. The tests of that rule did not change.
- **A test that fails because the machine is busy:** nothing here has a limit in seconds. `balloons()` takes less than a millisecond for 400 visitors.
- **Everything readable without colour,** see grey above.
- **What a balloon promises comes from the day itself.** In 4 of 24 small parks of the trial nobody from the balloon reached a stall right beside it within a minute; a circle on the ground would have promised it.
- In my first films stalls seemed missing. They were not: my camera skipped drawings to go faster. Film every frame.

## 3. Where it differs from the plan

[research/happy.md](../research/happy.md), section 7.

## 4. What I did not check

- No child has seen it. The question for the child test is in [playtest.md](../playtest.md).
- No real phone or tablet, and nobody has listened to the sound of the hearts at a burst (`heart`, an existing one).
- How often a second balloon comes in a full park of the free island with 420 visitors. There the hearts are at most eight and the balloons three, as before.

## 5. Changes needed in files of others

- **U1:** on a phone with the tray open, Undo lies over the last words of Pip. It did before this change.
- `src/contracts.js` is at its 400 lines. `Trouble` and `Balloon` moved to `src/contracts/balloons.js`; the next one who needs room can do the same with trains or coasters.

## 6. For the other Pip games

An answer within a second, there where the child is looking, also when nothing else moves. Penguins and Burrow show beforehand what will happen; this shows afterwards that it was right.
