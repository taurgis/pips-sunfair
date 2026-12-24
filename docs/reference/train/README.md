# A train through the park, as a sketch

The whistling kettle ([sheet](../../rides/park-train.md)) as it was tried out in the first pixel park: rails from one stroke of a finger, stops, crossings, visitors who take it, and riding along. For TN1, TN2 and RS. The day and its tests run in Node; the pictures need the park of [`../park/`](../park/README.md).

| File | What |
| --- | --- |
| `site/js/train-line.js` | From a stroke to rails, stops and timetable: `design`, `rails`, `timetable`, `mended` |
| `site/js/train-day.js` | Seats, getting on and off, which tiles of a crossing are taken when: `createTrain` |
| `site/js/{big-rules,crowd,park}.js` | The first day of the pixel park, with the train in it |
| `site/js/{train-mesh,train,train-view}.js` | Rails, platforms and barriers as triangles; the train at any tick; the finger |
| `site/ride/ride-rail.js`, `bake/train.js` | Riding along; the shapes, in Three.js |
| `t1.mjs`, `t3.mjs`, `t4.mjs`, `t5.mjs` | A map of a line; how often a stroke succeeds; a day with and without a train, and who touches it; the platforms. `node t3.mjs`, `node t4.mjs 0 6 5 0` |

**What the game does otherwise**
- **The rails are worked out in small steps** while the finger draws. Here it is one piece of 65 to 150 ms.
- **A train can come, change or go in the middle of a day,** and nothing before that moment moves. Here it drives from the morning on, and every change makes a new day.
- `Math.hypot` and `sin` are not allowed in `src/core/`: lengths by `Math.sqrt`, corners by the eight directions.
- Whoever gets off at the gate of a platform first takes a place on the path. Here two can stand in one place there; `t5.mjs` shows it.
- What is saved is `Train` of the contract: rails with their direction, and three numbers for a stop. Here it is more, and all of that follows from those.
- Rails, sleepers and pebbles take about 250 triangles a tile here. The game has room for 64.
- Everything of the train is new for each picture here. In the game its parts are live parts with an exact turn, and the rails are given once.
