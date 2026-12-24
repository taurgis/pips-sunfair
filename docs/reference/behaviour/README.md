# Reference: a day with lines, rules, families and friends

Small, pure JavaScript: no DOM, no clock, no `Math.random()`, and in the files of the day only `+ - * /`, `Math.sqrt` and whole numbers. It shows that the design in [`behaviour.md`](../../behaviour.md) works. It is not the code of the game: names and shapes there follow `src/contracts.js`, and the lines here are far too long.

| File | What |
| --- | --- |
| `js/ways.js` | Paths that open and close, who is where at which tick, looking for a way, the rule that no way ends on a path |
| `js/line.js` | Places in the yard, moving up, way in and way out |
| `js/stall.js` | Four places in front of a stall |
| `js/rules.js` | All numbers, and the list of rules for the next ride |
| `js/visitor.js` | One visitor or family: needs, ride, rest, stroll, wish, home |
| `js/friends.js` | Friends with broom, can or fiddle |
| `js/day.js` | The heap in order of time, rounds of rides, what comes and goes, who comes |
| `js/where.js` | Where a body is between two ticks |
| `js/wishes.js` | Three regular guests, and whether their wish came true |
| `js/{big-rules,crowd,park,world}.js`, `park2.mjs` | Copies from the pixel park, and made-up parks with a patient player. Only for the tests |

Run with Node 22. `many` and `change` take one to two minutes in four parts:

```
node touch.mjs                                             # four parks: does anybody touch anybody
for i in 0 1 2 3; do node many.mjs $i 4 & done; wait       # 24 parks, six kinds of days
for i in 0 1 2 3; do node change.mjs $i 4 & done; wait     # something comes or goes at tick 500
for i in 0 1 2 3 4 5; do node ripple.mjs $i 6 & done; wait # what one move does elsewhere
for i in 0 1 2 3; do node numbers.mjs $i; done             # friends, families, weather, time. One after the other, else the times are wrong
node wishes.mjs; node mole.mjs; node families.mjs 2; node why.mjs 16
```

In `many` and `change` all of `bad`, `lost`, `over` and `before` must be empty or 0. `glad` is low in `many`, because the program that builds there gets few moves; use `numbers` for that.

## Traps we met
- **A line that is still moving up is longer than the number that waits.** Those who board keep their places until it has moved, or two visitors get the same one.
- **An early departure is a look ahead.** Anything that is chosen when a walk begins must be undone when it is cut short: places, seats, numbers.
- **Paper that falls** was once put on a tick before the decision, because a bin opened later. Only the test with a new bin found it.
- **A family that stands still on a path stands on itself.** It goes round.
- **A new visitor in the middle of the day** must get a number after all others, or everybody's fixed numbers shift.
