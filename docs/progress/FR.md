# FR The free island

Status: done, with "Done when" not wholly met (section 2): in a very full park the live rides draw more triangles than
their budget and a new day can take more than 0.5 s, and frame times can only be said by a real iPad.

## 1. What is there

- Each of the three islands has its free one. It opens after the first evening (`freeOpen` in `app/islands.js`: hearts,
  a second day, a kept morning, or a free island that was visited). The start screen then shows it beside Play, with
  "new" until the first visit.
- No cart, no bench, every area of the version open. A free island made before a ride or an area came gets them
  (`everything` in `core/park/state.js`), and keeps what was built.
- Its balloons are off. On the free island the balloon switch of the settings is its own (`freeBalloons`), and with it
  off Pip's help speaks of no balloon either.
- No evening there promises a next area, and leaving it does not change the picture on the start screen.
- **A park that cannot be read is never written over** (`docs/architecture.md` section 6): it moves aside and comes back
  once it can be read. `tests/app/saves/first-parks.json` is a save of the first version and must never be written again.

## 2. "Done when"

The fullest parks are built by the park's own rules (`tests/app/full-island.js`). Forty rides, three trains and 400
things fit only with all six areas open, which version 1 does not have. On its two areas there is room for thirty rides
with three trains, or a few more with fewer trains. Measured: `everyArea` (the plan's numbers) and `version1` (what a
child can have now), in Chromium on the build machine at 375x667 and 1024x768, during a day and zoomed out.

| Line | Measured | Budget | |
| --- | --- | --- | --- |
| 420 visitors; nobody walks through anybody or anything | both parks, `tests/app/free-island.test.js` | 0 | met |
| A park in the save | 4,517 and 3,374 characters | 6 KB | met |
| Drawings in a frame | 22 | 80 | met |
| Picture memory | 29 to 35 MB on a phone, 41 to 48 MB on a tablet | 70 and 100 MB | met |
| A new day | 0.36 to 0.85 s of processor time in Node on the build machine | 0.5 s | **not met** |
| No frame over 50 ms | longest task 73 to 240 ms; a first day on the same machine: 85 and 187 ms | 50 ms | not measurable: no graphics chip |
| Triangles of live rides in view | 42,000 to 128,000, the most on a tablet zoomed in | 45,000 | **not met** |

**Neither island ever changes the other:** `tests/app/islands.test.js` plays both and compares the stored texts, also
for the picture of the start screen and the balloon switch; in the built game the own park's text was the same after a
visit to the free island.

## 3. Lessons

No line of `docs/lessons.md` names FR. Of the general ones: a finger is guarded as before (no new call), the start
screen was looked at at both sizes and in grey, "new" is a word and not a colour, and no sound or hook was added
without a caller.

## 4. What I did not check

- No real phone or iPad, no Safari, no iOS 15. No frames per second. No child.
- The park of a photo that was taken on the free island was not opened from the own island in a browser.
- A save of a really newer version of the game: the tests stand in for it with a park text of a later number.
- "Vrij eiland, nieuw" is Dutch and English only, like the rest of the start screen until TR.

## 5. Changes needed in files of others

Files outside FR's two that I changed, each a few lines, because the free island did not work without them:
`contracts/screens.js`, `platform/save-shape.js` (S1), `core/park/state.js` and `index.js` (BD), `app/state.js`,
`app/menus.js`, `app/evening.js`, `app/game.js`, `app/help.js` (D1 and others), `tools/quick.mjs`.

- **BH or DY:** the time of a new day in a very full park (section 2).
- **GL:** the live rides of a very full park (section 2). The count includes the padding of each shape's last block of
  32 triangles (`render/gl/shapes.js`), which a park with many parts pays often.
- **FO:** the album is one for an island and its free one. A card could say from which of the two a photo is.
- **D2:** on the park of the game the evening card can name an area that version 1 does not have (the beach, at 900
  hearts).

## 6. For the other Pip games

Keep a save that cannot be read beside the new one, never only in place of nothing: a fallback that loads is not enough,
because the next write still replaces the text.
