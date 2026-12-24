# MU: Music

## 1. Status: done, with one line of "Done when" not wholly met

On a computer made six times slower, the first step of the music takes about 90 ms, and a few later ones 17 to 22 ms (below).

## 2. "Done when"

| Line | How it was checked | Result |
| --- | --- | --- |
| All tests of the reference | The four test files are in `tests/audio/` | Green. One call was renamed for this engine (`setMix`), and long lines were split |
| Music between -21 and -25 LUFS with everything on, in every theme | `node tools/sound-levels.mjs` | Start -21.8, meadow -23.1, garden -22.9, beach -23.2, wood -22.7, rocks -23.4, mountain -23.0, evening -22.7 |
| Notes at most 8 MB, and what 4 MB costs | `tests/audio/instruments.test.js`; a script over `notesFor` | The park holds 8.1 million bytes (7.7 units of 1024). To come back to about 4: `bank.js` keeps only the notes of the theme that plays (3.1 to 4.1 million bytes), and each change of place builds its new notes again, 5 to 31 ms of work on a desktop, in slices. Until then those notes are played live |
| No step over 16 ms at six times slower | `tools/sounds.html` with ten rides in Chromium, CPU six times slower, all seven themes, about 400 steps and 1270 slices of note building, twice | **Not wholly met.** Middle 0.3 to 0.5 ms, 99 in 100 under 16 ms. Over: the very first step when the music starts (89 to 94 ms), up to four later ones (17 to 22 ms), and three or four of the first slices of note building (18 to 27 ms). No full park stood beside it |
| No flicker at the border of two areas, in a recorded walk | `tests/app/around.test.js`: a minute to and fro over a border | No change of tune |
| `tools/sounds.html` lets the owner hear one, three and ten rides | Its own section on the page, clicked through in the run above | No errors |

In the real game (`npm run dev`, 375 by 667, sound on): the start screen plays its tune, an empty park the ground of the meadow, a carousel joins when the sun is where it turns, and the evening has its own tune.

## 3. Lessons

- **Loudness:** measured, see above.
- **Ten rides are noise:** one tune, one voice for each kind, only as loud as the nearest one that turns. A ride that stands still is silent.

## What was built

- The seven park tunes and `engine.setVoices` of the reference, over A2's engine. `openBar` moved to `music/bar.js`, to undo an import cycle.
- A phrase is written one bar before it is needed. Without that, ten steps in 400 were over 16 ms.
- `audio/voices/`: a line for each ride and giant that has a sheet, and for the ice cream stall. A kind without a line rings with the stalls (a thing) or plays the tune (a ride).
- `audio/music/park-door.js`: which theme, how loud each voice, soft while the sun is dragged, notes built while no finger is on the screen.
- `app/around.js`: which rides and stalls are near and turn, the area in the middle (another after two seconds), the evening from tick 1050, animals and sea near by.

## 4. Not checked

By ear. Safari, a real iPhone or iPad. A park with many rides in the real game. How the music and the effects sound together. The animals and the sea that `around` counts were not listened to in the game.

## 5. Changes in files of others

- **A2:** `src/audio/index.js` has a few new lines and is at 394 of 400. On a scene other than `park` it now also forgets which rides and animals were near, so that they do not sound on behind the start screen.
- **A2:** `around` does not pass `speed`: the plan of the day does not say how fast a ride turns at a moment. It can come from `render/rides/` once a ride shows it (the ride packages, or PK).

## 6. For the other Pip games

Writing the next phrase a bar ahead, on a quiet step, suits every Pip game whose arranger runs on a slow iPad.
