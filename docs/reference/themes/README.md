# Three feasts on the park in pixels

Files that go over those of [`../park/site/`](../park/README.md). The design is in [`docs/themes.md`](../../themes.md). The coordinator of the build looked at all three, by day and in the evening; the owner chose them for version 1.

`node tools/look.mjs xmas` (or `lny`, `hallo`) joins both in `out/site` and makes three pictures: by day, in the evening, and fireworks. `node tools/day.mjs` shows that the day stays the same. To play it, open `out/site` with any small server and call `big.test.theme('xmas')`.

| File | What |
| --- | --- |
| `js/themes.js` | Everything that a theme is, as data: rows of colours, pieces, what falls, the light, the evening |
| `js/dress.js`, `js/dress-sheet.js`, `img/` | Hangs the pieces on every ride, stall, lamp and tree; where they lie in the sheets; the sheets |
| `js/draw.js` | Changed: snow on what faces up. **The halo:** programs `lamps` and `soft`, the end of `show`, and `vLamp` in `sprite` |
| `js/scene.js` | Changed: `BURST` and `fireworks`, each rocket from the tick alone |
| `js/{play,ui,coaster}.js` | Changed a little: the button, undo, colours of the rails |
| `bake/`, `tools/bake.mjs` | The models of the pieces |

**What the build does otherwise**
- The points where pieces hang were worked out here from the outline of each picture. In the game every model gives them (`Hang`).
- Colours were replaced one by one here. In the game a theme is a row for the roles.
- `dress.js` draws all 7,000 pieces of the island. In the game they are cut in blocks like the land.
- A yellow chick has the colour of a lamp and nearly shone. In the game only a real lamp has light code 0.
- In the ride only ground and rails follow the theme.

**Not measured:** the halo on an old iPad. It reads the whole drawn park once more.
