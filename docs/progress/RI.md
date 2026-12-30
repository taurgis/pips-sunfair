# RI: what is chosen, and how it goes there

Status: done. The owner said yes to the pictures of the trial on 30 December 2026.

## Built
- What is chosen is told apart in four ways: it is lighter, a yellow arrow hangs over it, a thick yellow edge lies round the front of its tiles, and its picture is on the card. The old edge went right over the ride.
- A card for a ride or stall that a child taps: name, guests today, the faces of the last five with a heart or what they miss. One more tap: how many were glad, the two things missed most, the line now, who comes most. [research/ride-info.md](../research/ride-info.md) says why these and no marks.
- `src/app/about-card.js` counts, `src/app/about.js` lights, points and keeps the card clear of the ride, `src/ui/play/about.js` draws. `pick` of the view makes something lighter.

## "Done when"
- **Told apart by day, in the evening, in grey and in calm motion.** Looked at, in the built game: a ride by day and in the evening, a stall by day, one picture in grey, calm motion by day and in the evening, a tree, and a ride with the park turned round.
- **Every number is counted in the day up to the sun.** `tests/app/about-card.test.js`: whole days by the real rules, each guest once, as they left the last time, nothing of later, and a ride that was moved keeps its guests.
- **The card covers neither the ride nor its buttons.** `tests/e2e/zones.e2e.mjs` asks it at 375x667 and 1024x768, with 52 px for each button and no balloon under it; 320 and 768 wide were looked at. Opened further on an upright phone, the plate with Turn, Move and Take away is away until the card is folded.
- **All sixteen languages.** Measured in the built game at 320, 375, 768 and 1024 wide: names of all rides and stalls, the line with guests, the words of the tiles. Dutch names were cut off at 320; there the picture and the letters are a little smaller now.

## Lessons met
- Nothing over the park without a place in `ui/play/free.js`, or a balloon lies on it: `.play-about` is in its list.
- Colour is never the only signal: arrow, edge and picture are shapes, and the signs on the faces are the ones from over the heads.

## Not checked
- No real iPad, phone or Safari by hand, and no child. Whether a child of 7 knows that a face with a drop means "went away thirsty" is in [playtest.md](../playtest.md).
- The card of a coaster and of a giant animal was tested in Node, not looked at.
- On a phone on its side there is no card to see: the game asks to hold it upright there.
- The languages other than Dutch and English were not read by somebody who speaks them (TR).

## Changes in files of others
- `tests/e2e/fingers.e2e.mjs` (FI): on a quick machine its tap on a card came within 450 ms of the tap on the tab in the same place, and the game drops such a tap on purpose. The test waits half a second there now, as it already did before the tab. It failed the same way without this package.

## For the other Pip games
The arrow over what is chosen, with the thing itself lighter, suits any board on which something is chosen first and used after. No other game has something to count for each thing.
