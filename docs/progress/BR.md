# BR: Icon and name

## 1. Status

Status: done. The owner chose this icon from four: Pip in the front car of the coaster, paws up, over the top of the hill, on plum (`#7a4b9d`). The other three were Pip pushing the sun along its arc, Pip beside the Sun Clock and Pip on the sleeping elephant.

Pip is drawn as the fox on four paws of the park: wide white eyes, blush, cheek tufts, pointed muzzle and turquoise scarf, flat with the ink line of the series. The name "PIP'S SUNFAIR" is in the letters of the series, drawn as outlines, with a small sun in the U and the yellow line under it. Pip as the sun, on the start screen, the loading screen, his button and the sign over him, has the same new head.

Everything is in `tools/brand/`, and `npm run images` draws it: five icons, `favicon.svg`, 48 launch images, the drawings and launch links in `index.html`, four pictures for the install window and the strip in the README. The method is that of `tools/brand/` in Pip's Burrow (commit 826902c) and, for the pictures of the game, of Pip's Penguins.

The package ran before D1 was done; it needed nothing of it.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| The owner chose | On 24 December 2026, from one picture with all four, each also at 40 px, and the icons of the six other Pip games |
| Readable at 40 px and in grey | All four at 512, 180, 64 and 40 px, on a light and a dark home screen and in grey. The chosen one at 40 px reads as a fox with its paws up in a car |
| Everything made by one command | `npm run images`, about three minutes. `tests/tools/brand/art.test.js` fails when `index.html` or `favicon.svg` no longer matches, or a picture is missing or of the wrong size |

A ground that no other Pip game has: plum. In the maskable icon Pip and the car stay inside the circle that every launcher keeps.

In the built game the start screen was looked at at 320x568, 375x667, 667x375 and 1024x768, in grey too, with the loading screen.

`npm run verify` and `npm run e2e` green; the WebKit tests run only on GitHub.

The pictures of the game show the first island with a park that `tools/brand/screenshots.mjs` puts together itself. They are of the game as it was that evening; run the command again when it has changed much.

## 3. Lessons

No line in [lessons.md](../lessons.md) names BR.

## 4. Not checked

- No real iPhone, iPad or Safari: installing, the icon on a home screen and the launch images.
- Android: the maskable icon on a real launcher, and the install window with the pictures.
- A copy that is already installed may keep the old icon; on iOS probably until the game is added again.

## 5. Changes in files of other packages

- `index.html` (shared): the drawings, the launch links and the drawn name on the loading screen, between marks that `npm run images` writes.
- `src/ui/base/brand.{js,css}` (A0) and `src/ui/home/{index.js,home.css}` (H1): the name is a drawing now, so the code that made a long name of letters smaller is gone.
- `CLAUDE.md`: `npm run images` also makes pictures that are kept.
- The pictures of the install window lie in `public/icons/`, which is neither kept offline nor counted in the first visit.
- **PC:** run `npm run images` once more on the finished game, so that the pictures show it.

## 6. For the other Pip games

Nothing new: they have this already.
