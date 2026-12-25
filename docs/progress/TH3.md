# TH3 Themes in the ride, and their voices

Status: built and in the game. **One line is not met: the two pictures at the change** (see below). Nothing was run on a real iPad or phone.

The ride dresses its park with the code that dresses the park, so a child who gets on stays at the same feast: colours, strings, lights,
hats, snow, petals or leaves, and at Halloween ghosts round the pumpkins. Each feast has its own voices for the park's tunes.

## Done when

All numbers are from the build machine, which draws with its processor.

| Line | How it was checked | Met |
|---|---|---|
| The two pictures at the change differ by at most 12 of 255 in each theme | the park and the ride's picture at the change, same camera, the coaster at one moment | **no:** Christmas 18.7, Chinese New Year 14.9, Halloween 16.3, and 16.3 without a feast. The undressed park is already over (the ride's way in, from RA and RS), and visitors walk on between the two pictures; a feast adds at most 2.4 |
| `ride-room` finds nothing on 100 tracks in dressed parks | `node tools/ride-room.mjs 100 mixed`, and the same without themes | the feasts add nothing. **The 4 findings that are left are the same in the undressed park** (3 tracks with the coaster's own rail in the car, 1 with a stone pine), so they are not this package's to mend |
| RA's limit of drawings with at most five more | drawings counted in the real game at 14 moments of the three kinds of ride, per theme | yes: at most 2 more (10 to 13 undressed, 11 to 15 dressed). Triangles go up to about 110,000 in one frame against about 86,000 undressed: the undressed look park is already over RA's 45,000 in the middle |
| Films with sound of each theme | 24 s on the coaster each, the game's music and ride sounds rendered into it | yes, made and shown to the coordinator |

**The change, what it would take.** The park's picture here is taken a moment after the ride's, from the same camera. The two differ
where something has moved between them (visitors, turning rides, the waves) and along the outline of nearly everything. To meet the line
both pictures have to be taken at one tick and one screen clock, which needs a hook that holds both; what is then left is the ride's own
way of drawing the park at the change (RA, RS). The limit was not raised. For the package that checks the whole (PC).

## Mended on the way

- A dressed coaster car and the little train changed colour as they went, in the park and in the ride: the theme took the row from the
  tile under the middle of the train. `Painter.live` now says where such a thing is at home (`themes/moving.test.js`).
- Pip's Christmas hat close by was drawn coarse, and its bobble was a spike.

## What differs from the park

- **Strings** are one mesh for the island (`feast-strings.js`): thin rods and small bulbs. As pieces they would be thousands of shapes.
- **What would come into the car, the basket or a seat is left out**, a string from hook to hook (`feast-room.js`).
- **Ghosts** are things in the park, not pictures over the screen, which would lie over Pip (`feast-ghosts.js`).
- **Pip** wears a small round hat on the crown of his head, and his ears lean out to make room. At Chinese New Year, when nobody wears
  anything on their head, two red ribbons with golden ends hang from the knot of his scarf (`feast-pip.js`).
- **In the evening** Pip and whoever is close by are drawn in a warm lamp's light, in every park, dressed or not: without it they were
  almost black, and no face could be read.
- **Voices** (`audio/music/feast.js`): hand bells and sleigh bells at Christmas; plucked strings and a soft gong at Chinese New Year;
  a wooden xylophone, pizzicato and a low clarinet at Halloween. No existing carol, nothing that imitates somebody's music as a joke.
  Loudness stays between -22.2 and -25.2 LUFS on all seven backgrounds (measured offline; the target is -21 to -25).

## Lessons

- A theme lives in its own files, and no ride knows of it: yes. The rides have a few lines for "a feast": what to leave free and what Pip
  wears. None names a theme.
- Nothing is put down into anything: what of a feast would come into the car or a seat is left out, and a test holds the hat against the
  ears and the ribbons against the fur in many poses.
- A ride seen from a seat hides nothing: the hat had to move onto the crown, or the head hid it; the lantern that stood on the nose of
  the car read as a flat patch and was taken away.
- Join small things: the strings are one drawing.
- Grey: looked at once, at Chinese New Year; hats, ribbons and strings read without colour.

## Not checked

- No iPad, phone or WebKit for the ride's feasts. How many pictures a second a dressed ride makes is not known.
- **Nobody who celebrates Chinese New Year has heard its voices,** and nobody has listened to any of the voices by ear.
- No child has seen it.
- Whether the ducklings, the cat and the peacock, which walk too, change colour in a dressed park.
- The evening's warm light was looked at in the dressed parks; in an undressed park it is the same code.
- Upright phone: one still at 375x667, of the coaster at Christmas. The other feasts and rides were not looked at upright.

## Changes in files of others

- `app/around.js` (MU): two lines, which tell the music which feast dresses the place. With the coordinator's leave.
- `contracts/screens.js`: the `feast` field, in a commit of its own (affects MU only).
- `contracts/picture.js`: `home` for `Painter.live`, in a commit of its own (themes, rides, trains).
- `render/themes/index.js` (TH1), `render/park/rides.js` and `render/trains/` (RS, TR): a line or a few each for the colour of what
  runs about. `render/along/batch.js` (RA): the hat close by. With the coordinator's leave.
- `render/along/coaster-ride.js`, `seated-ride.js`, `train-ride.js`, `gather.js`, `who.js`, `world.js`, `scene.js` (RA, RS): a few lines
  each for the feasts and the warm light.
- Still needed, from RS: close by, some trees show a bare pointed trunk with the crown floating above it (seen beside the train's track
  and from the coaster), also without a feast.
- Still needed, from RS: at the end of a coaster ride in the evening the car is gone from under Pip for the last two seconds, so Pip and
  a rider hang in the air on the way out, also without a feast.

## For the other Pip games

Nothing carries over: the other games have no ride and no feasts.
