# WA1 Water in the rules

Status: done. Nothing of it can be seen or asked for by a child yet: WA2 draws it, WA3 lets a finger draw it, WA4 brings the first quay.

## What is there

- `src/core/park/`: `water.js` (tiles and lakes), `pour.js` (the asks `water` and `dry`), `boats.js` (the round of a quay), `bridges.js`
  (arches and ramps), `afloat.js` (what boats and bridges make of every other change, and of a park that is read).
- A ride has boats when its `RideSpec` says `boats: true`. No kind says so yet; the tests lend it to the teacups.
- The answer of `water` and `dry` has `wet`: the tiles that changed. `bridgesOf` gives the picture its arches and ramps.
- Water may be drawn under any coaster rail. A rail is bank only where it hangs too low for a boat with riders.
- Grass in a round dries the inside too, when the whole line lay on water.
- Three words for a refusal, in Dutch and English: `no-water`, `boats`, `bridge`.

## The "Done when" lines

1. **10,000 asks:** `tests/core/park/water.test.js`, 100 parks of 100 asks and undos. `can` and `ask` agree, a refusal changes nothing,
   Undo is exact, and after every change nothing lies on water that may not, every way of boats is whole and every bridge has its ramps.
2. **Old parks, and parks with water:** run once against `develop` as it was before this push. 200 parks of that version
   came back letter for letter, with the same day. 200 parks with water went through its reader and writer and came back whole. After it
   then changed them and let a morning pass, every park was still read and sound; 70 quay records waited in the text, where it had
   built on their water or their lot.
3. **What was, stays:** the same test compares every stretch before the tick of each change. `npm run clip` has water drawn during the
   day in half of the thrown parks: 0 different before a change. The same day in Node and Chromium: `tests/e2e/same-day.e2e.mjs`, with
   water in every other park. WebKit runs on GitHub only.
4. **What the child put down stays:** 1,000 lakes over one full park of rides, stalls and things. Every thing stood where it stood, and
   Undo gave the park and everything that grows back. One start park with 1,000 lakes, not 1,000 parks.
5. **Ways of boats:** 500 drawn waters, each way one ring of neighbours without a tile twice. 1,000 changes under sailing boats on four
   quays: always a way, or a refusal.
6. **Bridges:** both directions of an arch, and a path across the lake of a quay that looks each of the four ways.
7. **Speed,** processor time on this machine: `can` 2.7 ms, 150 tiles laid and undone 2.8 ms, `can` with boats 1.6 ms. Not on an iPad.
   `npm run clip`: all zeros over 995 days, water in the full, fair and thrown parks in about half; the train parks have none.

## Lessons

- **Nothing is put down into anything:** water stays off rides, stalls, counters and feet; nothing but a path and rails goes over it.
- **What is shown before letting go is what letting go does:** `can` and `ask` agree, held by the 10,000 asks.
- **What was, stays:** water and a changed way of boats count from the tick of the change; the old quay stays until then.
- **Small fingers do not aim:** a quay is looked for round the finger, as every ride is.
- **A save never loses:** water has keys of its own (`W`, `WR`, `WD`); what an older version cannot know, it writes back.

## Not checked

- No real iPad, no WebKit on this machine.
- Timing on a park with forty rides and 300 tiles of water (WA12).
- Two quays on one water are refused until WA4.
- A clouds area that opens beside a bridge: the boats then turn back before it, not looked at on screen.

## Changes for files of others

- **A ride with boats** (WA4, then others): tests that put down every kind need water behind its quay; `tests/core/park/water.js`
  has `quayPark` for that.
- **WA2:** the picture still draws paths and ground over water as if there were none.

## For the other Pip games

Nothing: the rules of water are about this park.
