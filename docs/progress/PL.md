# PL: putting down easily, and seeing what it helps

Status: done

## Built
- `src/input/index.js`: with something in the hand a tap puts it down and a finger that slides further than 24 px pushes the park. It carries after lying still for half a second, or when it lands on what is held. The table is in [../screen.md](../screen.md), section 7.
- Paths, water, coasters and trains still draw with one finger; two fingers push the park meanwhile, and so does the edge.
- What a stall, a bin or a bench reaches lights up on the paths, with where somebody missed it. The table is in the same section. `src/core/day/reach.js` knows how far, `src/app/building-reach.js` what to show and when, `src/render/park/reach.js` how it looks.
- `Painter.veil`: triangles that colour the ground and let it shine through, without a shadow. Any name of `lines` that begins with `veil`.
- The bubbles over the heads show the same bowl and cup as the balloons (`ui/play/pictures/needs.js`). There was a heart on the toilet, and a heart is for who is happy.
- `Answer.stands`: a question to the park also gives the stall or thing as it would stand, for all who want to know what it would do.

- Putting down and moving stay where the finger is, green or red on the tiles, and Pip says why at once over red ([../screen.md](../screen.md), section 7). Asks carry `exact`; `src/core/park/blocked.js` names the tiles that are in the way. No nudge to a neighbour tile: the owner asked that nothing jumps, so a bin must lie right beside a path.

## How it was checked
- `tests/core/park/exact.test.js`, `tests/app/red-green.test.js`, `tests/app/coach-warn.test.js`: nothing jumps, what is red, and what Pip says.
- Green or red filmed with real touches at 375x667 and 1024x768, and looked at in grey.
- `tests/app/building.test.js`: 5000 random fingers. Within 24 px they put down what was lit; further they push, light nothing, put nothing down and keep the thing in the hand.
- `tests/input/`: a flick glides on, a slow tap still puts down, a finger that wobbles before it lies still carries, a resting thumb holds up nothing.
- `tests/input/slow.test.js`: a slow pinch puts nothing down. On GitHub it once did: when both fingers lay still for half a second before they spread, or when a busy page got to the second one late, that finger counted as one that carries. Now two fingers that move are always two, and the time of the fingers themselves counts.
- `tests/e2e/fingers.e2e.mjs`, with real touches in Chromium at 375x667 and 1024x768.
- `tests/core/day/reach.test.js`: for stalls and benches every tile of path is lit exactly when all four quarters of it are near enough by the field that the day itself uses, on the first day and later. In twelve parks no more than one paper in five hundred falls where a bin is lit; it was 1 of 2817 in thirty parks. A path that grows along is counted before it is laid.
- `tests/app/building-reach.test.js`, `tests/render/park/reach.test.js`: what glows, what is mended, what the child may know, the order of the layers.
- Speed, Chromium slowed down six times, 1024x768: while a finger goes on, a new place costs 2 to 6 ms for the reach (90% within 9), beside 1 to 10 ms for the light that was there already. Pushing the park costs nothing extra: nothing is made again. At most five drawings more.
- Pictures and a film at 375x667 and 1024x768, in grey too.

## Not checked
No real iPad or phone, no Safari, no child. The speed is of a slowed down computer, not of an iPad Air 2.

## Left for later
A parasol, a tree and a shelter on a warm or rainy day. Their shade moves with the sun, so what is lit would have to say for when.

## For the other Pip games
Nothing: none of them has things that reach. A veil over the ground instead of a second picture is worth remembering.
