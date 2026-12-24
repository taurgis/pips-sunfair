# The day in order of time

`rules.js` is the planner of the sketch, turned into one that handles everybody in order of time. `node check.mjs` compares the two in 12 parks. What came out, and why: [`docs/research/day.md`](../../research/day.md).

It shows that the way works. It is not yet the planner of the game. Still to make, in package DY:
1. **A real line.** Here a seat is still booked on deciding. In the game a visitor reserves a place in the yard and the ride takes the first ones.
2. **Choosing by rules in a fixed order,** each walk with its reason. Here it is still a sum.
3. **Paths, bins, trees and roofs with `opens` and `until`.** Here only rides and stalls have `opens`.
4. Taking away and moving during the day.
5. Friends who walk to their stall.
6. `Math.hypot` and `**`: not allowed in the game ([architecture.md](../../architecture.md) section 3).

It uses `../park/site/js/` for the land and the parks.
