# The day: from one after the other to in order of time

24 December 2026. The program: [`../reference/day/`](../reference/day/README.md).

## What was wrong
The sketch worked out visitor 0's whole day, then visitor 1's, and so on. Each reserved seats and places for the entire day. Then a ride that a child puts down at noon changes the choices of visitor 3 at noon, who now frees a seat at 9:10 that visitor 40 takes. **So the past changed.** Measured in 12 parks, with a ride put down at tick 500: at that very moment 49 to 229 visitors stood somewhere else. On the screen they would jump.

## What works
Everything that decides is handled in order of time, over all visitors together. Who decides at t sees only what is there at t and what was settled before.
- A ride put down at 500: **0** visitors stood elsewhere at that tick, and 0 at any tick before, in all 12 parks.
- Happy visitors stay within about 4 of 100 of the old way.
- Nobody was lost. 6 to 86 ms for 76 to 420 visitors on the build machine.

## What the study of guests and staff added
Measured in the same 12 parks:
- **A seat that is booked on deciding lets others overtake.** Somebody near by books a round before somebody who decided earlier but walks longer. With a real line (reserve a place in the yard, the ride takes the first ones) overtaking is 0, waiting falls from 59 to 40 ticks, and everybody has one ride more.
- **A sum of weighted wishes cannot be explained** in one picture. A short list of rules in a fixed order can: each walk has one reason.
- Legs for `look` and `sit` belong in the plan, and a number that says who belongs together, from the first version on.

## What this asks of every later rule
1. Nothing may look ahead.
2. Everything a child can put down, bins, trees and roofs too, has a tick from which it is there.
3. A change of the paths during the day must not change ways that were already chosen, unless they cross it.
4. The number of visitors is fixed in the morning. More come after a new ride, not before.
5. The test puts down, moves and takes away every kind of thing at random ticks and compares everything before.

**Not solved in the reference:** paths that open and close during the day, a real line, staff. Package DY makes them.
