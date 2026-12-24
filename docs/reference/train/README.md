# A train through the park, as a sketch

The whistling kettle ([sheet](../../rides/park-train.md)) as it was tried out in the first pixel park: rails from one stroke of a finger, stops, crossings, visitors who take it, and riding along. For TN1, TN2 and RS. The day and its tests run in Node; the pictures need the park of [`../park/`](../park/README.md).

| File | What |
| --- | --- |
| `site/js/train-line.js` | From a stroke to rails, stops and timetable: `design` in one go, `designing` in small steps, `rails`, `timetable`, `mended` |
| `site/js/train-day.js` | Seats, getting on and off without anybody in one place, which tiles of a crossing are taken when: `createTrain` |
| `site/js/{big-rules,crowd,park}.js` | The first day of the pixel park, with the train in it |
| `site/js/{train-mesh,train,train-view}.js` | Rails, platforms and barriers as triangles; the train at any tick; the finger |
| `site/ride/ride-rail.js`, `bake/train.js`, `bake/train-simple.js` | Riding along; the shapes, in Three.js: close by, and for the usual zoom and far out |
| `t1.mjs`, `t3.mjs`, `t4.mjs`, `t5.mjs`, `t6.mjs` | A map of a line; how often a stroke succeeds; a day with and without a train, and who touches it; the platforms; the rails in small steps. `node t3.mjs`, `node t4.mjs 0 6 5 0` |

**What the game does otherwise**
- **A train can come, change or go in the middle of a day,** and nothing before that moment moves. Here it drives from the morning on, and every change makes a new day.
- `Math.hypot` and `sin` are not allowed in `src/core/`: lengths by `Math.sqrt`, corners by the eight directions.
- The day goes in order of time, so all who get off at a stop are known at once and can go one after the other. Here visitors are worked out one by one, and `train-day.js` has to look whether two bodies come near each other.
- What is saved is `Train` of the contract: rails with their direction, and three numbers for a stop. Here it is more, and all of that follows from those.
- Everything of the train is new for each picture here. In the game its parts are live parts with an exact turn, and the rails are given once.
