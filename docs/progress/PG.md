# PG Plants to put down

Status: done.

The palm, the pine, the cactus and the red rock can be put down like any other plant: a name, a drawing in the tray,
free, on grass. The palm and the pine give a little shade. The cactus and the red rock stand with the other things,
not with the trees.

## The "Done when" lines

1. **A hundred of each on a full island:** `tests/core/day/plants.test.js` plants 400 on the grass of a full park,
   beside the paths first: nobody walks through anybody or anything. `npm run clip` picks the new kinds in its thrown
   parks. `npm run verify` is run.
2. **The tray at 375x667, in grey:** looked at. The cactus has its arms and a flower, the pine its tiers, the palm its
   leaves and the rock its layers, its crack and the smaller stone.

## What was decided on the way

- **The pine is slimmer than the sketch** (0.58 tile to each side, was 0.75). At 0.75 who walked on the next path went
  through its branches. It is one model for the planted and the wild pine; wild pines grow only in the forest, which
  lies under clouds in this version. The pine under snow is as it was.
- **A red rock** stands in the way like the grey rock: its tile is taken, a track keeps over its height, a post keeps
  off its middle.
- **After a look at the pictures:** the red rock was a smooth ball and read as a potato. It is a stack of flat layers
  with a crack now, a smaller stone beside it and a pebble. Each of the four stands on a patch of sand or earth, as the
  other plants have their ring of earth. A patch lies flatter than a visitor's feet are high, so it changes nothing for
  who walks.
- **No voice of its own:** no plant in the park has one (T2's report).

## Lessons

No line in `docs/lessons.md` names PG.

## Not checked

- No real phone or tablet.
- Themes: whether a palm should be dressed at Christmas as the other trees are. It is not.
- A coaster beside a planted palm or pine: a track keeps off the tile and over the height, not round the whole crown,
  as with the apple tree.

## In files of others

`src/core/coaster/tall.js`, `src/core/wishes/places.js` (a palm and a pine are trees), `src/app/building-find.js`,
`src/render/along/who.js`, `src/ui/play/pictures/things.js`, `art/models/green/{pine,parts}.js` and the baked pine.
`tests/render/along/coaster-trees.test.js` has its park written down now (`coaster-trees.park.js`): filled at random
from everything there is, it moved its stone pine with every new ride and plant.
`tests/core/park/random.test.js` takes the middle of five rounds for its time per ask (with the build's yes). Most of
that time is laying a coaster: about 5 ms an ask before the raised station, about 7.5 since.

## For the other Pip games

A measure that knows a thing only as its tile does not see a crown that is wider. Holding the baked outline against
where somebody walks does.
