# FX: faults found when the whole game was looked over (30 December 2026)

Status: done.

## What was wrong, and what holds now

| Fault | Now | Test that failed first |
| --- | --- | --- |
| The evening card could count the day from before the last change, or a day not yet worked out | The card waits for the day of the park as it is, and counts again when that changes | `tests/app/evening-wait.test.js` |
| A phone that took the picture away during a ride left it black | The ride ends calmly when the picture is back, and the next one is whole | `tests/e2e/zz-aboard.e2e.mjs` |
| The card of a moved or turned ride counted the guests of whatever got its old number | A ride or thing remembers the number it had (`was`, in the contract, until the next morning) | `tests/app/about-card.test.js` |
| "Ride along" did nothing when the code of the ride did not come | Pip says so (Dutch and English), and the ride is not made ready again every frame | `tests/app/no-ride.test.js` |
| Photos of very different parks were silently dropped from a full save | A photo may be written against an earlier one that is more alike; what has to go leaves the album too | `tests/platform/save-photos.test.js` |
| A carried square ride turned with R and put back where it stood lost the turn | The turn is done | `tests/app/turn-carried.test.js` |

`platform/replaced.js` is gone: the engine's `startUpdates` does the same, with `makeRoom` before a park opens (`tests/platform/replaced.test.js`).

## The save

- `was` is the field `b` of a ride or thing. A version before this one keeps a letter it does not know and writes it back.
- A photo that is written against an earlier one has `e` and `b` in place of `d`. Old saves read as before. The version before reads only `d`:
  it leaves such a photo out and never reads it wrongly, because no `d` follows an `e`.
- With thirty photos on each of the three islands, of very different parks, all ninety are kept. Writing the save again takes about 1 ms here.

## How it was checked

`npm run verify` and the browser tests in Chromium. Pip's new line was looked at 320, 375 and 1024 wide.

## Not checked

- No real phone or iPad, and no WebKit here: GitHub runs those tests.
- The time of a save on an old iPad.
- Pip's new line in the fourteen languages of TR: they read the English one until then.

## Changes needed in others' files

None.

## For the other Pip games

A save that drops something to fit should take it out of what is shown too. A choice that is put back on its own spot still counts what was turned.
