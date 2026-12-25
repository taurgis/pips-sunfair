# GU Three regular guests

Status: done. A colour as a reward is left out: version 1 has no painting (design.md section 8).

The shy rabbit, the mouse in the raincoat and the old mole come as visitors like everybody, one more at least two days
after the one before, and each has three wishes, one after the other. At the gate they wave and then think of their wish:
a cloud with a picture over the head. A tap walks along with them and Pip says the wish; their card has their own face
and a book with the wishes in it. When a wish comes true there is a sound, a word of Pip and a photo for the album, and
the next wish counts from the next morning.

The photo of a wish is a portrait (`render/park/photo.js`): two photo pixels for each pixel of the pictures, the guest in
the middle of 120 by 160 of them. No bubble, nothing lit up, and a stall or parasol of the child's in front of the guest
is left out; the fireworks burst over the part that is kept, and that wish's photo waits for the heart. Who sits is
taken at once. Who rides is looked at for up to half a minute (`app/guest-photo.js`), and the best moment is kept: much
of the head showing, turned to us, eyes to be seen. While somebody is walked along with, no other thought hangs there.

`core/wishes/` (who they are, what they wish, whether it came true, who comes today), `core/day/guests.js` (rule 0),
`app/guests.js`, `ui/guest/` (the thought and the words), `ui/play/pictures/wishes.js` (faces and wishes, drawn) and
`art/models/animals/guest-*.js`.

## The three

- **Rabbit:** cream, one ear up and one folded, a blue bow, a thick dark red scarf up to the nose, paws held together. A hop.
- **Mouse:** a yellow raincoat with a pointed hood and boots. A quick patter; jumps when something comes true.
- **Mole:** grey, a white moustache, a straw hat and a stick that he sets down as he walks, and leans beside a bench.

Each was drawn beside an ordinary rabbit, mouse and mole, far off and in grey too, and tells apart by its outline. Each
also likes two rides more than others do, and picks them first for its book.

## The "Done when" lines

- **Each of the nine wishes comes true in a park where a program tries to grant it within ten changes, in 20 of 20.**
  `tests/core/wishes/wishes.test.js`, parks and program in `parks.js`. The most changes needed: watch 2, ice cream 3,
  coaster with Pip 2, sea 3, puddles 5, lamps 7, shade 5, pond 3, fireworks 2.
- **Seldom true by itself.** In the same 20 parks: the mouse's puddles in 5, the mole's noon by the pond in 4, his
  fireworks in 5, the other six in none. The test fails above 6 of 20.
- **A guest never stands in the way of a test of DY.** Without `DayInput.guests` the day is worked out as before, so DY's
  tests run unchanged. `tests/core/wishes/clip.test.js` runs its two measurements with all three in the park: nobody
  through anybody or anything, nobody pushes in, and what was put down for a wish during the day changes nothing before
  it. Also run once over 200 thrown parks, 12 fairs and 60 parks of the program: no finding in any.
- **In a browser.** `tests/e2e/guest.e2e.mjs`: a finger on the thought opens the card with the guest's own face and book.

## Lessons

- *Something put down at one o'clock may not change what happened at noon:* the rules of a guest look only at what is
  there at their tick; the test above puts things down during the day.
- *A child reads one picture above a head, and it is true:* one thought, with the wish of rule 0; after it came true it
  gets a tick.
- *A solved park stays solved:* a wish that came true stays in the book. The next one is another.
- *What goes may still be in use:* the guests take seats and lines as everybody does.
- *Judge movement as a film:* walking, waving, jumping, the stick and sitting looked at as rows of pictures. How mice,
  rabbits and moles move follows V1's animals; the mole's stick goes down with the opposite foot.
- *Nobody through anybody:* seated in the caterpillar train and walking beside the swan pond the three are held to the
  same limits as everybody (the mouse's coat and tail and the rabbit's ears were drawn in for it). On the way in and out of
  the coaster too: the mole holds his stick closer, and the rabbit's standing ear is little longer than a rabbit's, so
  that on a stair two still pass one over the other.

## What I did not check

- What the looks at a ride cost on an old iPad: each is two more drawings of the park and one to put it back, every 0.7 s
  for some twenty seconds after a wish on a ride came true.
- On the carousel the rider's own pole stands where their face looks straight at us, so the rabbit's photo is from a
  little aside.
- A bench turns to its path. Where the path is behind it, the photo of the mole shows their back and straw hat. The
  wish for shade comes true late in the day, so that photo is in evening light.
- No real phone or iPad, no WebKit by hand. Working out a full park takes no longer with the three (about 140 ms in Node
  on the build machine, longest step 6 ms; twelve times slower is about 1.7 s, reckoned, not measured on a device).
- No child has played it: whether the pictures of the wishes are understood without a word is not known.
- The words in the fourteen languages besides Dutch and English are mine and were not read by a speaker (TR).
- In one park of the measurements, without any help, the rabbit found no free seat and strolled for a while.

## Changes in files of others

- For the portrait, asked for after the film of one wish: `picture(..., of)` and `pose()` in `contracts/picture.js` and
  `render/park/`, `portray()` in `render/crowd/index.js`, the margins of a burst in `render/sky/fireworks.js`, and
  `photo()` and `size()` in `app/album.js`.
- `render/gl/sprite-shaders.js` (GL): who is picked is brighter in their own light. Mixed with cream, as before, whoever
  was followed in the evening looked pale and half see-through.

- **V1:** `art/models/animals/{visitor,form}.js`, `render/crowd/{looks,frames,index}.js`: an animal with a look of its
  own, a wave, a stick. **WE:** `render/sky/{walkers,puddles}.js` for the three in rain.
- **DY and BH:** `core/day/`: guests stand first in the plan's list (`sim.js`), rule 0 and staying in `choose.js`, a way
  by several stops (`move.js`), a kept seat (`serve.js`, `sim.keeps`), `pack.js`, `read.js`, `who.js` (what a guest
  likes), `where.js`, `around.js` (`treesOf`); comments in `contracts.js`.
- **The app:** `app/game.js`; `ui/play/pictures/index.js`.
- **Rides:** `tests/render/rides/caterpillar-fit.test.js` asks only for the looks that an animal has.
- **A0:** `tools/quick.mjs`: the two long test files of GU are in `LONG`.
- **The budget:** all shapes may be 10.5 MB in place of 10 (`tests/tools/pack/pack.test.js`, architecture.md section 8), decided
  by the coordinator of the build. Back to 10 when the sets of areas that version 1 does not have are out of the download.

## For the other Pip games

A wish as one picture in a thought, checked from what happened and not from what was built, lets a child grant it in any
way. It suits every game with a character who wants something.
