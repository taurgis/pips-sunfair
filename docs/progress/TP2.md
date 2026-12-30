# TP2 Story wood and western lake

Status: done. The owner looked at both parks and their names and said yes on 26 December 2026.

Two more cards on the free island. **Story wood:** a lake with an island and lily boats, the little train all round,
the Moonflower, the Sun Clock, a carousel, three story corners, dark trees and toadstools. **Western lake:** a lake
with lily boats and a coaster that makes its looping above the water, the swing boat, the wheel, a carousel, red rocks,
cactuses and the little train along the shore. Each opens with the lake in view.

## The "Done when" lines (all of TP1's, and two of its own)

1. **The same day everywhere:** `tests/e2e/beginnings.e2e.mjs` compares each card's day in Node with Chromium, and
   with WebKit on GitHub.
2. **`clip` finds nothing:** `tests/app/beginnings-day.test.js`, each park as built and after 100 random changes.
3. **Everything can be changed:** `tests/app/beginnings.test.js`, for every park.
4. **Limits:** story wood 7 rides, 180 things, one train, 2138 characters. Western lake 5 rides, 180 things, one
   train, 2592 characters.
5. **Budgets** (headless Chromium, both lakes, three zooms, day and evening): 26 drawings at most (limit 80). 45.7 MB
   on a phone (65) and 65.2 MB on a tablet (90) at most. **Live triangles in the opening view: 52,544 at most**
   (65,000), story wood in the evening on a tablet; western lake 49,632. `beginnings.e2e.mjs` holds the fair at three
   zooms and each lake as it opens.
6. **Save:** three islands with every card full and ninety photos stay under 300 KB (`beginnings.test.js`).
7. **Cards apart, keyboard, screen reader, sizes:** the screen is TP1's. Four cards are two by two on a tablet and
   under one another on a phone, where the list scrolls. On a tablet all four show at once until a card was built on:
   its button then pushes the second row partly below the edge, and the list scrolls there too.
   **Download:** 9.03 of 10 MB for the first visit, 9.87 of 10 MB kept when everything has come: 0.13 MB is left.
8. **Somebody who was told nothing names the kind of park:** not checked with a person.
9. **The owner has seen both:** yes.

## What was decided on the way

- **A card can open at its own place** (`at` in `app/beginnings/index.js`). From where every park opens, the lake of a
  new one was half out of sight.
- **No room for a large ride in the first view** of either lake: both are full there. South of the train there is
  room, and stalls and trees go in anywhere. The test asks for that place.
- **The bridge over the boats is left out:** neither park needs one.
- **Wishes on the sun:** story wood shows four on its first day, western lake two.
- **Recipes** were drawn in trials and then written as lists; `tools/beginnings/build.mjs` learnt paths, water,
  lines of rails and story corners, and counts a placing as far off by its distance to the lot.

## Lessons

No line in `docs/lessons.md` names TP2. No limit of another package's test was changed.

## Not checked

- No real phone or tablet.
- WebKit only on GitHub.
- The names in 16 languages were not read by a native speaker.

## Changes in files of others

Small lines in `src/app/{camera,flight,game,visit}.js`, `src/contracts/screens.js`, `src/shared/beginnings.js`, and the
tests of TP1.

## Found for others

A thing put down after a coaster can take away the posts of its looping: a lily boat within 0.6 tile of the post is
accepted, and the drawing then has no post there. The recipe places the boats first. Told to the coaster's package.

## For the other Pip games

A ready-made world should say where the child looks first.
