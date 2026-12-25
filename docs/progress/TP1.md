# TP1 Four beginnings

Status: done, with what TP1 builds of the four: the empty island and the village fair, and the screen and the save for
more. The story wood and the western lake are TP2.

Who opens the free island chooses a picture. The fair stands there at once, with its sun running: ten rides, the
elephant, 118 things. A card that was built on shows the child's own picture and says "go on building". The button
under it, "Start again", opens the park as the recipe made it; after that a yellow button with a picture of the old
park brings it back.

## The "Done when" lines

1. **The same day everywhere:** `tests/e2e/beginnings.e2e.mjs` compares the day in Node with Chromium, and with
   WebKit on GitHub.
2. **`clip` finds nothing:** `tests/app/beginnings-day.test.js`, as built and after 100 random changes.
3. **Everything can be changed:** `tests/app/beginnings.test.js` takes away every ride but the elephant, and every
   thing, and puts it back with Undo, picks each up where it stands, and turns it. In a tight spot a quarter turn is
   refused, as anywhere in the game. A new ride goes in beside the avenue, from the tray.
4. **Limits:** 10 rides and the elephant, 118 things, no train, 2328 characters.
5. **Budgets** (headless Chromium, three zooms, day and evening): 22 drawings at most. 46 MB on a phone and 60 MB on
   a tablet at most. **Live triangles in the opening view: 33,920 on a tablet, 21,632 on a phone.** Zoomed all the way
   out 49,856.
6. **Save:** three islands with every card full and ninety photos stay under 300 KB (`beginnings.test.js`).
7. **Cards apart:** `beginnings.test.js`, also from two tabs, and a card that this version cannot read is put by.
8. **Keyboard, screen reader, sizes:** buttons with names, Escape goes back, the focus follows. Laid out at 320x568,
   375x667, 667x375, 768x1024 and 1024x768 with every button on the screen, 44 px or larger and clear of the others,
   looked at in grey too.
9. **Download:** 9.87 of 10 MB for the first visit; the two card pictures are 101 KB of it.

## What was decided on the way

- **A ride is where the fair ends, not 120 things:** the trial said the fair was the fullest. It opens with at most
  five turning rides in view and open grass below the avenue.
- **Wishes on the sun.** With about 180 visitors a first day always has some. The stalls were placed by a search so
  that the fair shows four marks over its first day, three times thirst and once waiting; before it was seven or
  eight. Two or three were not found: a day changes wholly with every stall that moves, and fewer rides did not help.
- **Changing the recipe** changes the day. Count the marks again, and run `npm run beginnings`.
- **A ride that comes later changes nothing.** The text of the fair names only the rides of a first day, and the free
  island adds every other one when the park is opened. So nobody has to make the fair again for a new ride. With the
  swing boat there it still has the same park and the same four marks.

## Lessons

No line in `docs/lessons.md` names TP1. For all: nothing shared was made slower to push, no limit of another package's
test was changed, and no browser test waits with an `async` predicate.

## Not checked

- No real phone or tablet, so no frames per second and no memory limit of iOS.
- WebKit only on GitHub.
- Whether a child knows what the two buttons under a card do.
- The words in 16 languages were not read by a native speaker.

## In files of others

Small lines in `src/app/{menus,state,visit,park-picture,game,islands}.js`, `src/main.js`,
`src/platform/save-shape.js`, `src/ui/base/icons.js` (an icon `again`, two arrows round, so that it is not the arrow of
Undo), `package.json` (`npm run beginnings`), `tests/app/menus.test.js` and `CLAUDE.md` (the card pictures).

## For the other Pip games

A search over places, run against the simulation, makes a ready-made world start calm. It only works where the world
is data and the day can be worked out in Node.
