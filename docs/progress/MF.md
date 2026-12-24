# MF The Moonflower

Status: done. The coordinator looked at the petals and at the film of the evening, and accepted both.

She has one lot of 8 x 8 with her yard. The cup, its ground leaves, the bridge at rest and the booth are pictures; the
ten petals, the disc, the leaves with their bars, the fireflies, the bridge as it swings and the hawkmoth are drawn
live. The show is in `src/render/rides/moonflower-time.js`, the petals in `moonflower-petals.js`, the way of the
visitors in `moonflower-walk.js`. Each petal is ten stiff pictures in one: six pieces in three bends, joined with `joins`.

A round that begins from tick 960 on is one of the evening. With the hour it began with (1040) the show of the evening
was almost never played in a park: the rounds come every 140 ticks or so, and the next one was cut off by the end of the
day. There is a test that the show is over before the day is.

## The "Done when" lines

- **Its sheet, every point:** below, and as a page (`node tools/ride-sheet.mjs moonflower`).
- **14,500 close by, 6,000 at normal zoom, 800 far out, without riders.** 10,400, 5,340 and 3,320. **Far out is not
  met:** forty curved pieces of petals do not go into 800. Accepted by the coordinator; the limits far out are looked at
  again for all rides together, after the measurement on the old iPad.
- **At most 0.5 MB of pictures:** 0.28 MB, and 0.55 MB of shapes (a quarter of them the petals with a lit vein).
- **No hole in the bud:** `tests/render/rides/moonflower-fit.test.js`, nothing to see into it but the way in.
- **No petal through a petal, a visitor or the edge of the lot, at 60 moments a second of a whole round:** the same
  test, on the baked shapes, with all 18 riders, for a round of the evening, one as the dark comes and one by day. The
  moth, the disc, the leaves and the bridge are in it too.
- **Smooth:** `moonflower-smooth.test.js`, nothing jumps more than 2 pixels in a sixtieth of a second, by day, in the
  evening and as the dark comes, also calm.
- **The light never grows by more than 20% in a third of a second:** on the frames of the film of the evening, the mean
  light over the flower grows 4.7% at most in a third of a second. Her paint is a lamp that is always lit, so it cannot
  jump.
- **50 parks with the flower.** `npm run days` has no day to play yet, so the parks came from a generator of my own
  (2 to 13 rides, stalls, all kinds of visitors), run through the real day. Of the 18 seats, in the round that begins as
  it gets dark: 13.5 on average, under nine in 6 of the 50 parks, less than one in five. The round after it (from tick
  1136, which the day cuts off): 9.9, under nine in 23 of 50. By day: 11.2.
- **A film of an evening round and one of the day:** recorded from the game itself and shown in the conversation.

## The sheet

| Point | Here |
| --- | --- |
| Turntable 3.7, bud 3.9 x 2.6, ten petals of 2.85, at most 8 from tip to tip | Turntable 3.5; bud 3.96 x 2.74; never past the lot |
| Two ways to stay inside the lot | The bowl, chosen from pictures; the two petals in front lie lower |
| Above the tallest ears | Yes, measured |
| 18 seats on six leaves, lot 8 x 8, yard for 27 | Yes: ten places from the door to the right, seventeen back along the front, 0.39 apart. The way out is far to the left |
| 0 to 3 s: faces to the middle, music box | Yes: her waltz begins with the music box alone |
| 3 to 8.5 s: petals close, dark | Yes |
| 5.5 to 12 s: light climbs the veins, fireflies wake | Yes: the middle of each petal lights from the heart upward, petal after petal, and stays lit until she comes to rest |
| 11.5 to 19 s: petals open one after another, benches turn outward | Yes; the benches turn from 16 to 22 s |
| 14 to 21 s: the disc rises 0.95 | From 16 to 23 s, when nothing has to get past anybody |
| 20 to 43 s: the lean travels round | Yes, not when calm |
| 25 to 49 s: the hawkmoth comes, drinks, goes | Yes. It drinks at the left of the view, so that it is seen from the side |
| 1.5 turns by day, 2.5 in the evening, everything from the tick | Yes |
| A seat at most 0.45 tile a second | 0.46 by day; up to 0.95 in the evening while the disc rises and the benches turn |
| By day half open, the moth asleep | Yes; it sleeps on the cup beside the bridge, not under it, where the one view would not see it |
| Calm: no lean, less than half the turns | Half a turn |
| Way out from a seat | No: riding along is RS |
| Three on a leaf with a bar; on and off over the bridge | Yes |
| From far: flower larger than any tree, white petals that give light, the purple moth | Yes, white with pink |
| Close by: the moth asleep, the pot and stamens, fireflies only when open | Yes; the first fireflies wake in the bud, as the table of the round says |
| The line sees the bud glow | Yes: the flower and the lantern buds light the first who wait |
| A visitor points at the sleeping moth | No: there is no pointing posture |
| The evening waltz: music box, low note, strings, flute, silence | Yes, 47 s of her own; long soft chords and soft piano stand for the strings. The park's tune steps back to a tenth under it |
| One on an island, a gift | One. The gift is SC |
| The photo shows the moth; the wish "see the moth" | No: the album and wishes are not this package |
| Nothing that frightens | Yes |

## The lines of docs/lessons.md

- Real animal, looked up: a hawkmoth beats its wings about 24 times a second and holds head and body still while it
  drinks (sources in the sheet). So its body hangs still, the wings tremble, and it unrolls its tongue.
- Never a statue that slides, never clipping: measured as above. The clip test found the moth in a visitor twice.
- Outlines that stick out: the tests use the triangles of the baked shapes, ears and tails too.
- Slow enough: the petals close over five seconds and open one after another; the light only comes and goes with them.
- A yard with places, real seats, seen from the slanted side and from four sides: yes.
- What moves is drawn live. Judged as films at 30 pictures a second; 60 a second is measured, not watched.
- In grey: petals, riders and moth are told apart by their edges and shapes.
- One package, complete: facts, shape, pictures, movement, voice, noise, name, picture in the list.

## Differences from the plan

- The fireflies are small live shapes, not `sparks`: nothing passes sparks of a ride to the painter yet.
- Her light is the paint of a lamp that is always lit and `glows`; no colours that follow the tick. The light in the
  veins is a second shape of every piece of petal, lit paint in its middle, and comes on piece by piece.
- By day the petals toward the child lie further open than the sheet's one half, so that those who ride are seen.
- The waltz is written as the park's tunes are and played by the game's instruments, on the music's volume, in step
  with the seconds of the show (`audio/music/show-tune.js`, `moonflower-waltz.js`). It needs no notes of its own built.
  It stops while the sun is dragged or stands. About -24 LUFS over the show, its loudest part -21.4 (rendered offline
  at the default volumes, nothing else near).
- The moth sleeps on the cup, not under the bridge.

## Not checked

No real iPad or phone, no WebKit, no frames per second: the old iPad will tell what 5,300 triangles and ten petals
cost. The sound was not heard by ear. No child. The calm version was measured, not filmed. Nothing seen from a seat in
the game, since riding along is not built. `npm run e2e` was not run here: GitHub runs it.

## Changes needed in files of others

- **A0** (`tools/quick.mjs`): two lines in `LONG` for the flower's two long tests, which run a part there now.
- **R1** (`art/models/rides/form.js`): `gate` is exported now, so that the flower's bridge end has the same gate. Nothing
  else changed.
- **MU** (made): `app/around.js` tells how many seconds a show with a tune is in; `audio/music/park-door.js` hands it
  on and turns the park's tune down; `engine.js` has a way beside the song for it (`aside`, `note`); `tunes.js` exports
  `notesOf`.
- **A2** (made): one line of `audio/index.js` hands the show to the engine.
- **The contract** (made, in a commit of its own): `RideShow.tune` and `show` on what `Audio.around` is told.
- **AR:** no far shape coarser than the one that is baked, so a ride of many curved pieces cannot reach 800.
- **PK:** `parts` of a ride cannot give `sparks`.
- **DY:** `npm run days` is still a stub. The test of the yards lets a last row stand 0.42 above the edge of a lot, but
  who walks to the end of the line then passes 0.30 from those in it, which the measure refuses. The flower's last row
  is 0.52 above the edge; the test could ask for 0.50.
- **BH:** nothing needed for the round at dusk. The last round of the day is often thin: if visitors liked her more
  from tick 1000 on, she would be fuller.

## For the other Pip games

Check in the real game that a show is ever played: a test on the clock of the show alone did not see that the hour was
never reached.
