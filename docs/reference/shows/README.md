# One-of-a-kind rides, as a sketch

The Sun Clock and the Moonflower ([sheets](../../rides/README.md)) as they were tried out in the first pixel park, and a third for the beach, the Bottle Ship. For SC, MF and RS. It does not run by itself: the park round it is [`../park/`](../park/README.md).

| File | What |
| --- | --- |
| `show-rules.js` | Where everything is at every moment, from the tick alone, so that the sun can go back through a show: `clockwork`, `hourAnimal`, `clockSeat`; `moon`, `moonBench`, `moonSeat`, `moth`, `petalLine`; `bottle` |
| `models.js` | The models, in Three.js: tree, house, pine cones, thirteen animals; cup, leaf, heart, moth |
| `stage.js` | How the parts were put in the picture |
| `tunes.json` | The tunes of the areas and their chords, for the chime and the evening music |

**What the game does otherwise**
- What moves is a live part with its exact turn, not one of 8, 16 or 60 pictures (`wrap` and `round` in `stage.js`).
- A petal is made of stiff pieces (`joins` in the contract). In the sketch all petals are made anew for each picture, which is too much for an old iPad.
- Petals and moth stay inside the lot of the flower. In the sketch they reach 0.65 and 3 tiles past it, where a neighbour or a coaster may stand.
- `sin` and `cos` are fine here, because this is only a picture. Nothing in `src/core/` may ask it anything.
