# SN Story corners

Status: done for three of the four stories. The hare and the hedgehog are not built yet.

A small stage beside the path on which a very old story plays for eight who stand and watch: the big turnip, the town
musicians or the three little pigs, played by our own animals in costumes. It stands in the tray of the free island, comes
to the own island at 650 hearts, and its set is fetched when its ride comes near (`shared/later-sets.js`). Which story a
corner plays is kept with the park (`Ride.tale`, ask `{ do: 'tale', id }`); a tap shows the funny moment and the button
"another story" ([sheet](../rides/story-corner.md)).

## The "Done when" lines

- **A row of pictures of a whole round of each story.** Thirteen moments of each, looked at, and a film in the real park.
- **Nobody's hand leaves the turnip or goes through it.** Measured with the triangles of the models
  (`tests/render/rides/story-corner.test.js`): nobody is in anybody or anything in any story, calm or not, the first friend
  keeps hold, everybody stays on the stage and nobody skips from one place to another. A climber may press 0.05 into the hood below.
- **The watchers look at the stage.** Same test; and screenshots from all four sides in the real game.
- **A child who knows the story says which one it is, without a name on it.** Not checked with a child. There is no text and no
  voice on the stage.
- **The garden comes when it did, and no day brings two new things.** `tests/core/park/newcomers.test.js`.

## The sheet, point by point

- Outlines from far: the turnip, the tower of four, three houses, the painted board with cut corners, watchers in a half
  circle: yes, the watchers in two straight rows.
- Lamps at the foot of the stage, a creak, a plop, a cheer, no voice: yes. The effects were not judged by ear.
- Calm version of every story: yes.
- **Photos of real scenes in the open: not looked at.** Wikimedia refused the machine (429) every time.
- Two to eight watch, a round of 24 s, `wild` 0: yes. It does not yet count as dry under a tree or as a rest: that is in
  `core/day` (to decide, not needed for the story).

## The lessons

- Nobody through anybody: the park measure and the new stage measure. Calm and slow: a jump takes 1.1 s.
- Shown before the movements: a sketch first, approved.
- Colour is not the only signal: costumes are shapes (ears, snout, tail), the button has a picture for each story.

## Changed in files of others

- `core/day/passers.js` (SE): the ducklings turn 0.05 sooner. With a new ride the thrown parks changed, and in one of them
  the ducklings came 0.288 from a line in the lot next door. Also: they keep off the yard of a ride that was just taken
  away, where its line is still walking out.
- `render/gl/print-shaders.js` and `shared/shape.js`: a part of a shape that is a painted cloth (`CUT_PART`) throws the
  shadow of a turned view only while its front is seen. So the painted board casts none where it is not there.
- `core/park/newcomers.js` (R7's list), `render/crowd/index.js` (a posture to watch standing), `render/park/rides.js` and
  `render/park/index.js` (a tap can show a part of the round: `RideShow.lapK`), `app/building*.js`, `input/marks.js`.

## Needed in files of others

WA4: the set `lily-boats` (share 1) is not yet in the sum of architecture.md section 8. With it the sum of version 1 is 70.25,
just over the 70 of a phone; what the two new sets really take is 0.5 together.

## Not checked

A real old iPad, Safari, a child, the sound by ear, riding along (there is no seat on a stage). The new words are in
Dutch and English, like the other names so far.

## What suits the other Pip games

Measuring actors with their own triangles, as here, catches what a picture from one side hides.
