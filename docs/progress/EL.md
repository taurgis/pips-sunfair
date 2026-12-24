# EL The sleeping elephant

Status: done on her side. What the game still needs from others to show all of it is under "Changes needed in files of others".

She is drawn live from shapes (`Painter.live`), so nothing of her jumps: body, head, jaw, eyes, ears, trunk in eight pieces,
legs in three, tail, basket, bridge and water. The tower, stairs, slide and yard are one picture. The stairs and the slide stand
on the side of her that is seen; who has slid down walks under her chin to the way out. Where the pieces go is in
`src/shared/elephant/` (her ride, the giants and the models all read it). The ride is now 100 ticks (about 60 s; it was 60),
so that fourteen visitors have time to climb the stairs and to walk from the slide to the way out.

## The "Done when" lines

- **Her sheet.** The four faults of the first drawing are mended: stairs, bridge, railing and slide; fourteen seats that are
  all used; shoulders and hips that flow into the body; no worried eyebrows. The movement of a round (breath, the basket
  leaning 2 degrees in 6 s, ears one after the other, the trunk once, water) is in `src/render/rides/elephant.js`, and her
  feet never leave the ground. `docs/rides/elephant.md` says what is now different from the first drawing.
- **Film of waking, and in calm motion.** 60 pictures a second, large and at the size of the park, made with the rasteriser
  of the bake tool. A second film, at 30, was made with the painter of the game (GL, in Chromium with graphics in software):
  the basket landing, then a whole round with fourteen of all six kinds who climb, ride and slide. All were shown in the
  conversation.
- **Asleep at most 1.5 MB, awake 8** (since made 1 and 2). `node tools/pack/run.mjs`: the sleeping set takes 0.8 MB of
  pictures and 0.44 MB of live shapes, the awake set 1.6 MB of pictures; `tests/tools/pack` holds the limits. Her shapes are
  in the sleeping set, so both states share them. The sheet of the sketch took about 16.
- **The trick is in the day as `deeds`.** Her ride lifts its trunk and sprays for the 60 ticks of a deed, and the day keeps
  visitors cool round her (core/day, as it was). A test plans a day with her deed twice and gets the same day.

`tests/render/giants/elephant.test.js` also measures: nothing sinks into the ground in any posture; at 60 pictures a second
and 32 pixels a tile no joint moves more than 2 pixels, waking or in a round; the riders are never closer than 0.27 tiles to
each other and move without jumps; no point of her skin is inside anybody who walks, sits or slides, and the stairs and the
slide stay clear of her while she sways.

## The lines of docs/lessons.md

- Look up how it moves first: elephants sleep mostly standing, young ones often on the breastbone; they get up front legs
  first; a yawn opens slowly, is held and snaps shut; they never jump. Calm motion leaves out the flicks and the widest yawn.
- Measure, and look at rows of pictures: the tests above, and strips of the whole waking.

## Not checked

No real phone or iPad, no WebKit, no 375x667 in the running park. Her sounds were not heard. `npm run clip` does not measure
anything yet, so who passes whom is measured only by the test of her ride, not against the rest of a park. From the fixed view
her head and ears hide some of the front seats. The tower, stairs and fence are one still picture and are there all at once
when she stands.

## Seen in the running park

Chromium with graphics in software, 1024x768. On the free island, where the garden is open from the start: the line outside
her fence, the riders in the basket, the trunk and the water, the slide and the walk under her chin. On the island of the
game, from a saved park with enough hearts: the cloud that blows away in the evening, her waking the next morning and the
ride that then stands. That showed three faults, all mended and held by tests: she stood with her eyes shut while the
morning stood still (tick 0 fell in a blink), she was gone for a frame when the waking ended (and there twice in its first),
and she woke again on going from an island where she sleeps to one where the garden is open.

## Changes needed in files of others

- **BD, U1 or FI:** choose the hour of a giant's trick, so that `deeds` of the day is filled
  (`{ kind: 'elephant', x, y, at }`).
- **Whoever wires the new distance in a line into rides (DY):** it does not apply at rides yet. `shared/catalog/yard.js` still
  has `GAP = 34` and `ROW = 30`, while at the stalls who waits stands 0.39 back. Her line follows from `yard()`: at 39 her
  yard would hold 33 places, more than a round and a half.
- **BD:** `tests/core/park/random.test.js` allows 8 ms for can and ask. Here it takes 7.4 to 8.5, with and without this
  package, so it fails now and then on a developer's machine.

Her four sleeping pictures `s0` to `s3` are no longer drawn by the game, which draws her live. They stay in the sleeping set
for the gallery (0.8 MB, inside her share of 1).

## Other Pip games

A big animal in stiff pieces that are drawn live, with one function from a posture to the pieces, keeps films, tests and
game on the same numbers.
