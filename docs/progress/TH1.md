# TH1 Themes, and Christmas

Status: done. One ride or stall, one area or the whole park wears Christmas with one tap on "Feest", and comes off again. No file of a ride,
thing, animal or giant has a line for it. Looked at in pictures and two films; the coordinator accepted the first round and asked for a second
(a deeper evening, sunflowers, the spread of the tap, squares over the evening), which is in.

## How it works

`src/render/themes/` stands between the park view and the painter. The view does not know of it: what it puts, stands and draws live is given
the colours of the theme of its tile, pieces of the theme are hung on the points that the bake wrote, and visitors and Pip get hats. The day
does not know either (`dayInput` leaves themes out).

| File | What it does |
| --- | --- |
| `index.js` | The wrapper round the painter and the view; sends one block of the island a frame |
| `tiles.js` | Which theme each tile wears: thing, area, park, `plain` |
| `kinds.js` | What each model is, from the catalog: ride, roofed, tree, edged, flower bed, gate, lamp, wonder, other |
| `dress.js` | What is hung on each kind: strings, stars, things at its feet, glows |
| `worn.js`, `hats.js` | Hats on visitors, riders, the elephant and Pip; the colours of the parts of a ride |
| `spread.js` | A whole area or park goes over from the middle of the screen in 0.9 s |

In the painter (GL's folder, in turn): a row of colours says what snow does with it. 1: along the top of the outline of a picture, for what is
built and for flower beds. 2: on whatever looks up, for what grows. Snow drifts over the edges of dressed paths, flakes fall in the last pass,
and lamp light keeps less blue, on every evening.

## The "Done when" lines

- **Without one line in the files of a ride or thing.** True: the changes of this package are in the files of its own list, the painter, the
  fireworks (one argument in `sky.js`), the button (`ui/play/dock.js`, `index.js`), `main.js` and `app/game.js`.
- **The day is byte for byte the same.** `tests/render/themes/dressing.test.js`.
- **At most five drawings more.** None: 14 by day and 22 in the evening, dressed and not, on the look park (Chromium, graphics in software).
- **At most 1 MB, in `theme-christmas`.** About 0.16 MB of files; 16 models.
- **No step over 16 ms at six times slower.** The longest was 11 ms, measured in Chromium with the processor slowed six times, on the tap
  "whole park". One block of the island is dressed a frame.
- **Stripes, paths and needs in grey.** Looked at by day and in the evening; a test holds the paths darker than the snow. In the grey evening
  paths are told from snow mostly by their outline.
- **Pictures of one ride, one area and the whole park, by day and in the evening.** Made and shown, not kept in the repository.
- **In calm motion nothing falls**, and an area or the park changes at once. Tests in `dressing.test.js`.
- **Through no ears and no animal.** `tests/render/themes/hats.test.js` builds each visitor and measures hat against ears. Decoration on the
  ground stands inside the outline of its own thing.

## The squares over the evening picture

They are the first rocket of the fireworks (WE), seen late: its sparks falling, white and red because Christmas gives its colours. On an
ordinary evening the same squares are gold and orange.

## The next feasts (TH2)

Only pieces, rows and numbers:

1. `src/shared/themes/<name>.js`, like `christmas.js`: `built` (two rows of role colours, taken lot by lot), `plant`, `land`, `tint` (`day` and
   `dusk`), `glow` (reach and strength), `fall` (red, green, blue, how much), `string` (step, sag, lights, every, hook), `fireworks` (colours,
   and a shape for the special rockets: add it to `SHAPES` in `render/sky/fireworks-look.js`, which is WE's). One line in
   `shared/themes/index.js`.
2. `art/models/themes/<name>.js`: a model `<name>-<piece>` for every name in `PIECES`, all in the set `theme-<name>`, with `outline: false`.
   Then `npm run bake -- <names>`.
3. `src/ui/play/themes.js`: its word in `nl` and `en` (and the other languages when they come) and a drawing.
4. Rows from 200, five a theme. Three themes take 200 to 214; `land-shader.js` draws drifts on the paths of rows 200 to 239, so **a theme
   without snow needs a number for the drifts** in `land-shader.js`, and leaves snow 0 on its rows in `index.js` (`colour`): that is the one
   change in this package's code that TH2 needs.

| Piece | Where it goes |
| --- | --- |
| `cord`, `light0` to `light2`, `hang` | Strings from point to point of a rim; `hang` under every second point |
| `top` | On top points high up (the towers of the gate) |
| `hub` | On front points (the heart of a wheel, the middle of the gate) |
| `post` | On corner posts, for a ride without a roof |
| `foot0`, `foot1` | On the ground at foot points; `foot0` wears the colours of what grows |
| `lamp` | On a path lamp |
| `rim` | Round a flower bed |
| `hat`, `pip`, `giant` | On a visitor's head, Pip's, the elephant's |
| `wonder` | In place of the fountain |

**What a ride or thing must give** to be dressed well, all in its model (`art/kit/`: `rim`, `ringRim`, `topPoint`, `postPoint`, `frontPoint`,
`footPoint`): a `rim` if it has a roof or an edge, `foot` points inside its own lot, `front` for a heart. A ride without a rim gets posts round
its lot. Use colours with a role, or the theme cannot colour it. A new animal needs its line in `HEADS` (`hats.js`).

## The lines of docs/lessons.md

- A theme lives in its own files, and no ride knows of it: yes, see above.

## Not checked

- No real phone, iPad or WebKit beyond what GitHub runs; no child. Frames a second were not measured. The old iPad reads two more things in the
  shaders (the rim of snow, the flakes).
- The ride along is not dressed (TH3): the change from park to car shows.
- Dressing by keyboard alone is not built. A tap on somebody who walks, or on the train, is theirs and dresses nothing.
- Only the elephant of the giants wears something. Trees in the snow area stay snowy in every theme.
- Three themes at once were not tried: there is one.

## Changes needed in files of others

- **TH3:** the rows and strings in the ride along.
- **CR:** the rails and supports of a coaster keep their own colours; give them the colour roles or a row.
- **TN1 and TN2:** the lamps of the train are not dressed; a `front` or `top` point on the kettle and baskets would do it (TN2 did it: the train is dressed).
- **SC, MF, R2 to R6:** look at your ride dressed once; it needs no line if it has `rim`, `foot` and role colours.

## Also for the other Pip games

Snow along the top of a sprite's outline, told by its row of colours, dresses finished pictures for winter without new ones.
