# EL The sleeping elephant

Status: done on her side. What the game still needs from others to show all of it is under "Changes needed in files of others".

She is drawn live from shapes (`Painter.live`), so nothing of her jumps: body, head, jaw, eyes, ears, trunk in eight pieces,
legs in three, tail, basket, bridge and water. The tower, stairs, slide and yard are one picture. Where the pieces go is in
`src/shared/elephant/` (her ride, the giants and the models all read it). The ride is now 84 ticks (about 50 s; it was 60),
so that fourteen visitors have time to climb the stairs.

## The "Done when" lines

- **Her sheet.** The four faults of the first drawing are mended: stairs, bridge, railing and slide; fourteen seats that are
  all used; shoulders and hips that flow into the body; no worried eyebrows. The movement of a round (breath, the basket
  leaning 2 degrees in 6 s, ears one after the other, the trunk once, water) is in `src/render/rides/elephant.js`, and her
  feet never leave the ground. `docs/rides/elephant.md` says what is now different from the first drawing.
- **Film of waking, and in calm motion.** 60 pictures a second, large and at the size of the park, shown in the conversation.
  Both were made with the rasteriser of the bake tool. Still pictures of asleep, yawning and a round were also taken with
  the painter of the game (GL, in Chromium with graphics in software), at 1024x768 and 375x667, by day and in the evening.
- **Asleep at most 1.5 MB, awake 8** (since made 4). `node tools/pack/run.mjs`: the sleeping set takes 0.77 MB of pictures
  and 0.44 MB of live shapes, the awake set 1.66 MB of pictures; `tests/tools/pack` holds both limits. Her shapes are in the
  sleeping set, so both states share them. The sheet of the sketch took about 16.
- **The trick is in the day as `deeds`.** Her ride lifts its trunk and sprays for the 60 ticks of a deed, and the day keeps
  visitors cool round her (core/day, as it was). A test plans a day with her deed twice and gets the same day.

`tests/render/giants/elephant.test.js` also measures: nothing sinks into the ground in any posture; at 60 pictures a second
and 32 pixels a tile no joint moves more than 2 pixels, waking or in a round; the riders are never closer than 0.27 tiles
and move without jumps.

## The lines of docs/lessons.md

- Look up how it moves first: elephants sleep mostly standing, young ones often on the breastbone; they get up front legs
  first; a yawn opens slowly, is held and snaps shut; they never jump. Calm motion leaves out the flicks and the widest yawn.
- Measure, and look at rows of pictures: the tests above, and strips of the whole waking.

## Not checked

No real phone or iPad, no WebKit. She has not been seen waking in the running park: PK's view calls the giants, but no day
there opens the garden yet. Her sounds were not heard. `npm run clip` does not measure anything yet, so who passes whom is
measured only by the test of her own riders, not against the rest of a park. From the fixed view her ears hide some of the
front seats, and the slide is on her far side, so mostly its foot is seen.

## Changes needed in files of others

- **PK, `render/park/index.js`:** give the giants the sound and the motion: `createGiants(painter, { sound })` and
  `part.put(plan, t, { how, calm })`. Without `calm` she always moves at full.
- **PK, `render/park/rides.js`:** leave out the ride of the kind that `giants.waking()` names, or she is there twice while
  she gets up.
- **BD, U1 or FI:** choose the hour of a giant's trick, so that `deeds` of the day is filled
  (`{ kind: 'elephant', x, y, at }`).
- **LA, `render/land/`:** her sleeping pictures `s0` to `s3` are only for a painter without `live`. The game has none, so
  they and that fallback can go (about 0.8 MB while she is awake).

## Other Pip games

A big animal in stiff pieces that are drawn live, with one function from a posture to the pieces, keeps films, tests and
game on the same numbers.
