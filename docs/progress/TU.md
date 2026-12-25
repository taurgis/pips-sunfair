# TU Turning and moving

Status: done. Every ride and stall that can turn has four sides now (VW), so the Turn button shows and the park
turns what is put down to its path.

A tap chooses what stands there; Move and Take away stand beside it (Turn joins them for a kind with four sides). A
finger that starts on what is chosen carries it. Take away does not ask again: Undo lights up. The park, the crowd and
the themes draw a ride or stall on the side that it looks to (`facing.js` is the one place that turns points).

## The "Done when" lines

1. **10,000 asks and undos in all four ways:** `tests/core/park/random.test.js` asks to look some way for half of
   what it puts down or moves. Four turns bring everything back, path too: `turning.test.js` and `building.test.js`.
2. **Old saves:** 200 old parks came back letter for letter, and 200 turned parks were read and written by the
   version before this package and came back whole. Checked once by hand, not a test in the repository.
3. **`npm run clip`:** 995 days, 168017 visitors, all zeros, when the rules went in. Nobody in the yard of something
   gone: in 200 parks 843 things went, the longest time was 152 ticks, and only that one was over 150 (the line of
   a sunflower wheel waits for the last one on the way before it leaves).
4. **2,000 fingers:** `building.test.js`, also the way it looks. **40 parks:** of 845 stalls put down within three
   tiles of a path, 798 had it straight ahead and 47 beside the front, none elsewhere. **Not met:** 96 of them grew a
   path of two tiles, not one. With 0.25 a tile (turning.md section 3) a stall stays under the finger rather than
   move a tile closer. Kept as it is, by choice: turning.md says why.
5. **All four ways, side by side, in every light and theme:** not done here; the pictures of the sides are VW's, and
   the fence of a turned ride and the small frames over a turned stall are still to come. `can` takes about 0.5 ms
   for a ride and 0.8 ms for a stall.
6. **Touch, mouse, keyboard:** `tests/app/` and `tests/e2e/fingers.e2e.mjs` at 375x667 and 1024x768. The buttons stay
   within 24 px and cover nothing of the screen at 30 places for each size of thing: `tests/input/tools-place.test.js`
   (sizes as on screen, not every kind by name). Grey and colour looked at; calm motion stops the hop and the sway.
7. **Film:** recorded on a phone-sized screen with all four sides switched on in a local build, not in the game.

**Mended afterwards.** The browser test of choosing failed once on GitHub. A finger up to 24 px beside an animal was
for the animal, also on a ride with a line in front: the ride was not chosen, and a long press did nothing. Now that
room yields to a ride or stall under the finger. The test also stops the day, which runs by itself on day one:
animals walk exactly under the finger (still theirs), and later the story of Pip moves the view.

**Checked with four sides.** 576 pictures from the built game: the 12 kinds that turn, on each of the four sides, plain
and with the three themes, in the morning, at midday and in the evening. No side lacks a part, and the dressing follows.
A film on a phone-sized screen puts an ice cream stall down, turns it, moves it, takes it away, brings it back with
Undo, and turns the carousel.

**Words on the two bottom rows.** On a narrow phone, and on a phone on its side, a word could touch the edge of its
button. A tab's word now gets smaller letters, or two lines, before it would (`ui/play/fit.js`); a card in the row grows
with its word and keeps room inside its chosen ring. A chosen tab's thick edge is above and below only, so that it takes
no room from the word. Sideways the two columns of tabs are 2 px wider each. `tests/e2e/words.e2e.mjs` measures every
language at 320, 360 and 375 px wide and at 568 by 320. Today only Dutch and English have these words.

## docs/lessons.md

- A finger never has to aim; what lights up is what letting go does: 2,000 tries, `can` and `ask` agree.
- What goes may still be in use: a tile is free only when the last one is out, and the sun hastens to that moment,
  after Move and after Take away.
- No park is ever lost: what looks another way is saved in a list of its own; an older open tab keeps it.

## Not checked

- No real phone or iPad, and no child. Frame rate with many turned rides.
- A turned friend at a counter only stands: the pictures of serving face south (`render/gl/turned.js`).

## Changes in files of others

- `app/coach.js` (CO) passes `folded` through to the strip.
- The row of rides that Pip closes on day one now leaves what was just put down chosen (`app/building.js`).
- The buttons lie under the balloons and keep clear of the handles of a coaster's hills (`input/marks.js`).

- TR: give a long tab word a soft hyphen (U+00AD) where it may break; without one it breaks at any letter.

## For the other Pip games

Buttons with a picture and a word that stay beside what is chosen, and Undo that lights up after something went.
