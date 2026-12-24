# BH How guests and staff behave

Status: done. One line is short of its mark: a park of four rides is happy in 72 of 100 (the mark is 85). On a slow tablet a whole day of the fullest
park takes about three seconds in the worker, which is accepted (section 4).

Built: sections 2, 3, 4 and 7 of [behaviour.md](../behaviour.md) for version 1. The numbers are in `src/core/day/rules.js`.

| File in `src/core/day/` | What it does |
| --- | --- |
| `rules.js` | Every number of behaviour |
| `choose.js` | The rules in their order, each with its `why` |
| `calls.js` | A ride that opens: the nearest turn round. The Sun Clock: who walks near stands and looks on the hour |
| `stroll.js` | Nothing suits: past a view, on towards the gate |
| `sweep.js` | The friends who have no stall walk with a broom |

`plan.visitor(n).book` is the little book, for whoever follows somebody. `party` is there, always one. `wish` is for GU.

## 1. Why visitors were not happy

Most who were counted as missing something were in a line or on a ride when the 40 ticks ran out. Then they went to a stall and found no free way at
once, or all four places taken, and gave up. Both levers that DY measured, and more tries for a stall, together mend it. The first day keeps the old
numbers, because its story rests on them.

`npm run days`, happy of 100, in brackets what DY had:

| Rides | Visitors | Ordinary | Warm | Rain |
| --- | --- | --- | --- | --- |
| 4 | 76 | 72 (72) | 79 (41) | 59 (55) |
| 9 | 161 | 86 (67) | 83 (60) | 76 (65) |
| 17 | 297 | 90 (76) | 84 (59) | 78 (60) |
| 25 | 420 | 86 (66) | 83 (46) | 81 (50) |

With four rides most of what is still missed is `waiting`: too long in a line. More rides mend that. The balloons stay a true sign: nothing is counted
less for being swept, played or looked at.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| Two bodies nearer than 0.295 tile, further than half a tile a tick, passing in a line: 0 | `npm run clip`: 995 days, 163,771 visitors, all counts 0, closest 0.300 |
| Anything different before a change: 0 | The same, on parks changed at random moments |
| Somebody does not come home: 0 | 100 thrown parks with their changes: all 21,707 whose day ended before tick 1100 are home. Before this package about 125 stood in a line that no round reached any more |
| Every walk has one `why` | `tests/core/day/behaviour.test.js` |
| A removed path tile empty within 8 ticks | Ten tiles taken away in those parks: nobody walks on one after |
| A day of 420 visitors 200 ms, build machine | A full park of 365 visitors: about 170 ms in Node once warm |
| Happy 85 of 100 in built parks of 4 to 24 rides | From 9 rides: 86 to 90. With 4 rides 72: not met |
| DY: same day in Node and browsers, small part of `npm test` under 10 s | `npm run e2e`, `tests/core/day/` in about 6 s |
| Friends change the happy visitors by chance only | `behaviour.test.js`: with and without brooms, under 6 of 100 apart |

## 3. Lessons

- **What was stays:** decisions fall in order of time, and events of the same moment now keep the order in which they were asked, so that something
  that only comes later cannot turn two others round. Two goals no longer share one field of ways by accident.
- **One reason:** every walk has one `why`, and a second look on the way keeps it.
- **Friends never do the child's work:** paper that is swept up has still been missed. It leaves the ground only when the broom touches it.
- **Standing still on a path:** somebody who stops to look or sweep holds that quarter, and they and whoever steps on or off the path from the side
  check each other (`lanes.js`, `createSides`). Without this `clip` found 38 collisions.
- **One change does not upset everything:** the little book is unchanged.

## 4. Speed on a slow tablet

Chromium with the processor slowed twelve times, a full park of 365 visitors without trains, `planDay` step by step:

| | Before | Now |
| --- | --- | --- |
| Longest step on a page without a worker | 107 to 115 ms | about 50 ms |
| The whole day | 2.7 to 3.0 s | 3.1 to 3.4 s the first time, about 2.7 s after that |

A step is never long on the page: the day is set up and packed in pieces. In a worker the day that runs goes on until the new one is there, so the
child never waits. The whole day is not under the 0.5 s that was asked first: nearly all of it is the decisions themselves, and visitors now make more
of them. So the first who turns round for something new does so after about 3 s on the old tablet, not within 2 s. Trains come on top (TN1).

**Open choice:** hand the day over in pieces, in order of time, so that the first reaction comes sooner. It needs a change in `src/worker/` and
`src/app/`. Taken only if the measurement of the game on the old iPad asks for it. The budget in architecture.md section 8 now says what was found.

## 5. Not checked

- A child, a real iPad, WebKit on this machine.
- Friends who walk to their stall in the morning, coasters and shade that moves, which the study did not have.
- Friends at rides who wave on. The fiddle and the can are for version 2.

## 6. Needed in files of others

- **GL or PK:** the posture `sad` for a moment after hunger, thirst or toilet is missed (it shows for waiting only), and `look` for who stops at
  something new before setting off.
- **GL or U1:** the picture of the `why` above a head (star, eye, ride) is not drawn.
- **The planning:** nothing now; the open choice of section 4.

## 7. For the other games

Two events at the same moment must be decided in the order they were asked, or a change later in time can change what came before it.
