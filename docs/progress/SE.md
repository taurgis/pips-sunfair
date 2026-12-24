# SE: small secrets

Status: done. All six are in the game. What a child makes of them has not been tried with a child.

## 1. The six, and where they are

| Secret | When (`render/secrets/when.js`, `core/day/passers.js`) | Picture |
| --- | --- | --- |
| Fireflies | from day 3, evening; three green things within 2 tiles, no lamp within 4 and no lit stall within 2 | specks of light, `fireflies.js` |
| Ducklings | from day 4; a bench within 5 tiles of a pond. They cross a path near the pond, else go their round on grass | `core/day/passers.js`, `ducklings.js` |
| Cat on a roof | from day 6; an ice cream cart or a toilet hut that has stood 3 days | `cat.js` |
| Owl | from day 8; the oldest tree of 4 days or more, from dusk till late evening | `owl.js` |
| Peacock | from day 10; three kinds of flowers within 3 tiles and a free spot as wide as his open train | `peacock.js`, `ground.js` |
| Squirrel | from day 12; a tree within 3.4 tiles of a stop of the train. It rides one round on the kettle's grip over the driver, behind the star of a dressed train | `squirrel.js` |

While the park is younger than 20 days each comes only every third day, on its own turn; later every day. All of it
follows from the park, the day number and the tick: no chance, no calendar, nothing kept.

The animals move as the real ones do, as far as their size lets it show: the duck walks with a roll from foot to foot
and the young follow in a row; the owl glides without a sound, blinks slowly and turns her head far; the cat yawns,
arches and stretches its front legs; the peacock raises the train in one go, shivers it and turns slowly from the back
to the front; the squirrel sits up with its tail curled over its back and leaps in one bound with the tail streaming;
a firefly lights in the shape of a J. In calm motion they move slowly, without shivering, fluttering or flashing.

## 2. "Done when"

- **A hundred parks for thirty days** (`node tools/secrets/run.mjs`): fireflies could happen in 99 parks, ducklings in 85,
  the cat in 100, the owl in 100, the peacock in 85, the squirrel in 83. Two new ones on the same day in 10 of 100.
  The program is not a child: it draws paths, decorates a corner along one each morning with things picked by
  chance, puts a bench by a new pond, lays a train from day 8 and puts a tree by each of its stations.
- **The checks of DY with the ducklings in it:** `npm run clip`, 995 days: nobody nearer than a body, nobody inside a
  thing, no step too far, nothing different before a change. `tests/core/day/passers.test.js` holds a small part.
- **The same each time:** `tests/core/day/passers.test.js` and `tests/render/secrets/when.test.js`. Everything is read
  from the tick, so the sun may go back and forth.
- **A film of each:** shown in the conversation.
- **All checks:** `npm run verify` (1023 tests) and `npm run e2e` (31 pass, 8 skipped: WebKit runs only on GitHub).
- **At most 1 MB:** `art/baked/secrets/` is 676 KB, loaded only when a park is old enough to have one of them.
- **Speed:** a full park's day costs about 4 to 20 ms more with the ducklings on the build machine (two ways of
  measuring disagree), so at most about a quarter of a second on the old iPad at twelve times slower. No step of the
  day without a worker was over 3 ms here. Looking for their home costs under 2 ms, once.

## 3. Lessons

- **Standing still on a path makes a collision:** they rest only on grass, and set out only when the path tile is free
  for the whole crossing, which they then hold like a train does.
- **Surprise, never promise:** no list, word, sound or counter; a secret is not announced and can be missed.

## 4. Not checked

- No iPad, no Safari, no WebKit: the same bytes of the day with ducklings were checked in Node only.
- The squirrel's leap clears lamps and other trees by the lie of the ground; it is not measured against a coaster
  whose rails pass over that spot.
- The calm versions were not filmed.
- The owl sits in her tree while the evening's fireworks go off, and on the screen a burst can cover her for a moment.
  With the sun stopped just before the first rocket she is in full view.

## 5. Changed in files of others

Each a few lines, needed to get the secrets in: `core/day/sim.js`, `pack.js`, `read.js` (the ducklings as `passers`),
`contracts.js` (`passers`, `passerAt`), `contracts/picture.js` and `render/gl/sprite-shaders.js`, `live.js`
(`HOW.unlit`: the owl without the warm evening light on her), `render/park/index.js` (the secrets drawn, a tap wakes
the cat, and the time of a train's lap of honour, so that the squirrel stays in its tree meanwhile), `tools/clip/measure.mjs` (the ducklings are measured like everybody).

## 6. For the other Pip games

A secret that follows from what the child built, and shows itself only by moving, asks for no words in any language.

## 7. For the turned view (VW)

All six are drawn live from shapes, or as specks. So there is a picture of each animal from every side, and nothing
needs baking. What does assume the side that is baked now (the child looks from +x +y, a heading of 0.125):

| Secret | Where it is | What has to turn with the view |
| --- | --- | --- |
| Fireflies | specks around the green things, in park places | nothing of their own; see that the specks turn with the view |
| Ducklings | on the path and grass, walking their own way | nothing |
| Cat | on the roof: `BED` in `cat.js`, turned with the stall's `face` | from another side the roof or the cone may hide her: look at all four |
| Owl | in the crown, moved towards the child (`SEAT` in `owl.js`) | the move, `FACING`, and where she flies in from (`FAR`) |
| Peacock | on free grass, with no tree in front of him (`ground.js`) | `SIDE`, `AWAY`, `FRONT` in `peacock.js`; a tree may stand in front from another side |
| Squirrel | in a tree by a stop, moved towards the child (`BRANCH` in `squirrel.js`); on the kettle's grip when it rides | the move and the way it looks in the tree; on the train nothing |

