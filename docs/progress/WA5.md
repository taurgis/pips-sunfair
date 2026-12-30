# WA5 Moon ferry

Status: done. Not judged by somebody who knows no park, and not on a real device (see below).

## What is there

- **The ride** `moon-ferry`: a line that a finger draws, as a coaster's. Card in the track tab, between the coaster and
  the train. A station of 4 x 3 with four rows, a ferry of two halves with a hinge, 8 seats, `wild` 2.
- **After the station** the boats go level and straight under a grassy hill with a boathouse: round windows, lamps,
  fireflies, a row of boots, and a mole in a nightcap who waves with a lantern (not in the calm version, where he stands).
- **The moon** on the hill sleeps. In the evening it opens an eye when the boat comes up to it.
- **Over water** it glides level and throws up less than a coaster. Without water it rides all the same, and the sign of a
  pond shows where a lake would give the splash.
- **It comes** at 800 hearts on one's own island, and is there on the free island.
- Riding along in the boat, its card, name, voice and noise. A set of its own, fetched when the ride comes near.
- In the rules it is a coaster's line with a sort of its own (`core/coaster/sorts.js`): what a coaster does, byte for byte,
  is as before. The save keeps the sort and the length of the hill after the four fields of a track.

## The "Done when" lines of the sheet

1. **One boat from station to station, always on its rail, never through hill, gate or bridge:** its halves are points of
   the track (`tests/core/coaster/ferry.test.js`). `node tools/ride-room.mjs 30 mixed --ferry`: 30 tracks ridden on full
   parks, nothing comes into the eyes, the boat or Pip, and Pip takes at most 23% of the picture. A film from a seat.
2. **In the dark no more than 6 s, a light always in view:** the hill is 5 tiles (3 where 5 do not fit) at 1 tile a
   second or less (test). The way out and lamps are in view (film).
3. **The splash from four sides:** pictures in the thread.
4. **Somebody who knows no park says what the story is about:** not done.

## Lessons and the rules

- What was, stays, and nobody through anybody: the track is part of the park's plan as a coaster's is; `npm run clip`,
  995 days, all zero. The parks of `clip` hold the station, not a drawn track.
- A file of the packer changed changes every baked picture's note of it: `3e9429f` turned the check on GitHub red, mended
  in `9bd943c`. After touching `tools/bake/png.mjs`, bake all again.
- Pip ducks under the ferry's rails too, and one can ride along from the card of a visitor who is on it.

## Cost

- About 250 kB as sent and 0.6 MB of picture memory, not the 60 kB that was thought (`docs/water.md` section 10). Most of
  it is shapes: the station is the coaster's house once more. The audit of the download has a way to pack shapes much
  smaller; nothing of the ferry was cut for it.

## Not checked

- A real iPad or phone, a child, somebody who knows no park. Sounds are not judged by ear.
- Rain, snow, the feasts and ghosts on the ferry.

## Changes made in files of others

- `core/coaster/`, `core/park/{build,grid,newcomers,record}.js`, `contracts.js`: the sort of a track.
- `render/rides/coaster*.js` (now a kit for any sort), `render/track/`, `render/along/`, `render/sky/`,
  `render/pip/under.js`: drawing and riding along.
- `app/` (building, coach, coaster line and pond, follow card), `ui/`, `audio/`: card, hand, name and sound.
- `art/models/rides/{station,car,form}.js`: shared pieces are now exported; the coaster's pictures are unchanged.
- `tests/core/park/{newcomers,room}.test.js`, `tests/tools/pack/pack.test.js`: the new ride added. In `room`, a ride
  drawn as a line is held to the height of the coaster's station, as the coaster itself.
- `tools/ride-room.mjs`: `--ferry`.

## Still wanted, by others

- `tools/days/{run,weeks}.mjs` take the ferry for a ride that is put down; it wants a line, as the coaster does.
- `core/park/build.js` `ride()` would put down a station without a line for any ride drawn as one; only tools ask that.

## What would suit the other Pip games

Nothing.
