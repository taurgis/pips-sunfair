# PP Pip in his park

Status: done, but for what waits for others (below). Pip is the fox on four paws of Pip's Burrow, with a small flag. He
walks the day plan's way (`plan.pip`), sits, blinks, waves, sees to the bins and points at what is being put down. Help
comes in three steps. Zoomed far out, a sign with his face stands over his flag. Under a coaster he walks low and tips
his flag back. Code: `art/models/pip.js` with
`art/models/pip/`, `src/render/pip/`, `src/app/help.js`, `src/app/pip-mark.js`, `src/ui/pip-mark/`.

## The "Done when" lines

- **The owner's choice.** On 24 December 2026 the owner saw two stills beside each other, Pip on two legs as in the
  older games and the four-legged fox of Burrow, and chose **the fox**. His skin comes from Burrow (commit 1399f29,
  `tools/pip-fox`); the two-legged Pip is gone from this repository.
- **A film.** Made of the real game and shown in the build conversation: at the gate, walking, at a bin, waving.
- **A set of his own.** The plan gave 2 MB; with the low walk he has 2.5 MB (agreed by the coordinator of the build):
  `pip`, 1.44 MB of 1.45, and `pip-low`, 1.03 MB of 1.05, which is loaded once a coaster stands (measured by
  `tests/tools/pack`). Both are full: a new posture needs room from another.
- **Nobody passes through him; he is in `clip`.** The day plan holds his way, keeps the others two quarters from him
  along it, and `clip` measures it. In 12 parks the day plan's package counted 5 of 23,444 walking moments with somebody
  within 0.6 before or behind him, never closer than 0.45.
- **Found within a second at the smallest zoom, on ten pictures.** Yes, as far as its maker can tell: on ten pictures
  of a full park on a phone the sign with his face is what the eye falls on, in grey too on a tablet. The flag alone did
  not do it (about 15 pixels among roofs and trees), so the sign was added. No child has looked for him yet.
- **`help` always gives a step that is possible, on 200 parks.** `tests/app/help.test.js`: 200 parks of a ninth day,
  plain, warm and rainy, each step carried out. Coaster pieces are left to their own tests.

## How he behaves

| What | How |
| --- | --- |
| Walking | A walk of four beats, hind left, front left, hind right, front right, the tail held up. A wrist folds as its paw comes through, hips and chest rise and sink one after the other, the head stays nearly level. The pictures follow the ground covered |
| Held up on the way | He stops in the middle of a step |
| Waiting | Sits, blinks; at the gate he looks down the way in |
| Before the park opens, and in a `wave` leg | Greets the child as a fox does: half aside, a paw held out before him with a bent wrist, patting up to his chin and down, ears out, tail beating along |
| At a bin | On his hind legs, a paper in his mouth, nose in, up again. It stops with the sun |
| While something is being put down | Turns and points at it, from where he is |
| Under a coaster | Walks low, or stands so, with his flag tipped back (below) |
| Zoomed out far | The large flag in place of his own, and the sign with his face over it |
| Calm | The paw is held up and still |

The walk's order is that of most four-legged animals at a walk
([horses, footfall order](https://animalrangeextension.montana.edu/equine/locomotion.html);
[gaits of mammals](https://en.wikipedia.org/wiki/Gait)). At the pace of this park, about two thirds of his own length a second, he walks; a trot was
tried beside it and read as mincing. Burrow's fox trots. What was read about foxes is in
[research/fox-motion.md](../research/fox-motion.md).

He is never drawn in the shade: the painter tells shade from one point behind the feet, his own shadow reaches it at
some hours, and the whole fox went dark.

His pictures are drawn 0.18 tile ahead of his place in the plan, so that at the visitors' height he takes as much room
before as behind. His flag is drawn live from three shapes: two halves of a pole that slide into each other, and the
pennant.

## Under a rail

A coaster leaves 1.14 tile under its rails where it crosses a path, at the least. Walking he is 1.28 with his ears, and
his flag stands at 2.2. So he slips under as an animal does under a fence:

- **Body.** Legs bent, so that the hips come down by a quarter; the head drawn down to the height of the back; ears
  flat; tail low. 1.06 tile at the lowest. His walk keeps its pace and its four beats. A step half as deep lies between
  (6 pictures a round, seen for under half a second); the low walk has 12, as the walk.
- **Flag.** The pole slides together and tips back and a little out to the child's side, past his tail; the pennant
  swings down along his back.
- **When.** He is low from about a second before the rail reaches his nose, and up again after his flag is past. It
  follows from the plan and the tick (`src/render/pip/under.js`), so turning the sun back shows the same. A rail counts
  from the tick at which its coaster stands.
- **Sitting, a bin, waving** under a rail: he stands there low instead.
- **Beside a rail** as low as his ears, where nothing is over him, he neither sits nor waves: he stays on his four paws and
  does not duck. His ears and paw reach further to the side than he does standing (found by TU, when other parks came up).

**Measured** by `tests/render/pip/under.test.js`: the real figure and flag against the rails of four drawn coasters,
along straight ways through the places where they are low over a path, walking, waiting, at a bin and waving. Nothing of
him or his flag is in a rail or over one.

**How real animals do it.** The one study found with numbers is of cats walking under a low ceiling
([Trank and others, 1996](https://read.qxmd.com/read/8899606/forms-of-forward-quadrupedal-locomotion-i-a-comparison-of-posture-hindlimb-kinematics-and-motor-patterns-for-normal-and-crouched-walking)):
the back stays level, the head comes in line with it, the hips come down by about 30%, knees and ankles stay more bent,
and the time of a step is as in normal walking. Nothing was found about foxes, or about ears and tail: those two are a
choice, how a fox looks that makes itself small.

## The sign over him

It shows below zoom 0.45, so not at the start of a visit (0.5 on a phone). It fades in and out. It lies under every
button, balloon and card, so it never covers one, and no finger takes it. It stays away while something is chosen to put
down, on the evening card and while a visitor is followed. ON said its first-day steps need nothing from it. A tap on
Pip's button does not fly to him: that button asks for help (design.md section 9).

`src/app/game.js` makes it and calls it on every frame (three lines, agreed with PK, whose file it was last).

## The sheet (rides/pip-in-the-car.md), what is PP's

| Point | Met |
| --- | --- |
| Head, eyes, muzzle, nose, mouth and ears finely finished | Yes: the finest skin and head of Burrow's fox, 5,200 triangles. **Not seen at half a tile: there is no ride along yet** |
| The mouth opens from its hinge | The open mouth is a part of its own (6) for RA to move |
| Parts for RA | `friend`: 0 body, 1 head, 2 and 3 ears, 4 and 5 front legs, 6 mouth, 7 lids. No tail: it lies in the car. Lids and mouth are parts that RA shows and hides |

## The lessons

- **Show the shape before all the movements.** The owner chose from two stills before anything moved.
- **Animals move like the real ones.** See above; the whole round of the walk and of the low walk was looked at as rows of
  pictures.
- **Something that looks round or blinks makes a thing alive.** He blinks and waves.
- **Friends never do the child's work.** Help comes only on a tap, one step each tap, and what Pip puts down can be undone.
- **Standing still on a path makes a collision.** He waits on a paved tile of his own; the day plan sees to it.

## Not met in full

- **He builds:** the plan says that Pip in the park "points, builds"; he only points. There is no `build` leg in the
  day plan and no picture of it, and he would need a free spot beside every new thing. In the third step of help what
  Pip puts down appears as if the child had put it down.
- **Sits in the first car:** there is no train in the park yet. `sit.0` to `sit.3` are his seated pictures.

## Not checked

No device, only Chromium with graphics in software. Frames a second with him were not measured (he is one picture and
three small shapes). The evening and rain were not looked at apart, so neither was the warm glow that live shapes get at
dusk. **The rails of a coaster are not drawn yet** (CR): he was filmed under a rail that the film itself put across his
way at the lowest height. The supports of a coaster are not looked for: only rails. On the parks tried, his own way
crossed rails at 1.25 and higher; he ducks fully there too. His pointing was tested, not seen in the game. Whether a child finds him.

## Needed from others

- **CR and RA:** draw him in the first car from `sit`; ride along uses the shapes `idle` and `friend`.
- **U1 and ON:** step 1 of help asks to light `balloon-n`; step 2 says `pip.point` for what is not a stall.

## For the other Pip games

The fox walks now: `art/models/pip/poses.js` has a four-beat walk, a greeting with the paw held out, pointing and standing up on the hind legs on
the skin of Burrow.
