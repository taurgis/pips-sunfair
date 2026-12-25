# CR The coaster on the screen

Status: done, but for one thing: "no step over 16 ms" is not wholly met on a slowed processor. Nothing was run on a real
iPad.

The coaster stands in the park with its raised station, a train of six cars that are live parts, its rails, supports, chain,
brakes, walk beside the lift, flags and lamps. A line of a finger becomes a coaster: the own line lies there, glows after
letting go, the station stands, the rails are laid from it, the view steps back and the train does a first round.

## Done when

| Line | How it was checked | Met |
|---|---|---|
| Every point of the sheet | the table below; twenty lines and more pass the table of rules in CO's tests | yes, but for the points named there |
| A row of pictures over the top of the lift | eight pictures, shown to the coordinator; films of the whole round | yes |
| Wheels on the rail, measured | `tests/render/rides/coaster.test.js`: every wheel of every car, all the way round | yes |
| Three coasters cost at most 12 drawings | the painter's count, park with and without three coasters: 8 more at zoom 0.5 and 1, 11 more at zoom 2 | yes |
| The track follows a finger without a step over 16 ms | in Chromium, processor 12 times slower (the coordinator's measure), see "Speed" | no, see there |

Also measured: the pictures of station, car and gate are 424 KB (limit 2 MB). Three coasters take about 4.5 MB more
graphics memory (lines of the tracks and shapes). Everybody gets on and off without walking through the station, a car or
somebody else, and the train and its riders pass the station without touching anything (same test file).

### Speed

Processor 12 times slower, software graphics, 1024x768, a heart of about 60 tiles:

- While the finger draws: most steps of the planner are under 40 ms, about 1 in 16 is over 16 ms, and the first, cold one
  can take 50 to 95 ms. The park's own picture: under 40 ms.
- Letting go: the track starts about 5 s later. Until then the line glows and sparks run along it.
- The picture in which it is laid: 40 to 80 ms (was 277), most of it saving and the buttons, which every placing does.
- The first redraws after that: 100 to 150 ms. That is the park painter drawing everything anew.

The planner gives the same answers to the last number as before it was cut into shorter steps (1,000 lines compared).

## Checked

The browser tests: 31 pass, 0 fail, 8 skipped (no WebKit here; GitHub runs those). `npm run clip`: 995 days, nobody nearer
than 0.300 tile to another, nothing inside anything. `npm run bake -- --check` is clean.

## Lessons and the sheet

- **Animals move like real ones, never clip.** Riders climb the stairs, wait behind a gate, sit two by two, put their arms up
  on the way down and leave by the other stairs; tested as above. Pip does not sit in the first round, see below.
- **Too fast.** The lift goes at one slow speed and hangs a moment at the top; at most 5 tiles a second after.
- **Nothing is put down into anything, also not up in the air.** Placing now knows the rails: nothing goes where it would
  reach into them. On a full island this costs room: of 125 child lines 82 become a coaster, 108 before.
- **Live, not rounds of pictures.** Cars, gates and track are drawn from their shapes.
- **A ride from the slanted side.** Looked at from four sides while it was modelled.
- **Grey.** The track, the train and the station read without colour.

| Sheet | Met |
|---|---|
| Lift, drops, hills, bends, bank, roll, track above track, free space, brakes, over a path | yes (CO's planner and its tests) |
| Supports: blocks, columns, A-frames, braces, portals, feet of stone, none on a path | yes, from `supportsOf`; a wide bridge over a road is CO's portal |
| Size: station 4 by 3, six short cars, twelve seats | yes |
| Movement: one speed for all cars, each at its own place, exact turn, slope and lean | yes |
| Seats: two beside each other, bar, arms up | yes |
| Station: deck, two stairs, platforms, gates, roof, booth, in and out as drawn | yes, in two directions |
| Recognisable from far, only from close by | yes: lift, one bright rail, train with a face, roof; wheels, chain, fins, bar |
| Evening and sound | lamps along the lift and in the station; the sounds are A2's, not judged by ear |

## Drawing with the finger

As for the little train. Rails show under the finger only once they look like the line (within 2 tiles for 85% of both);
a half drawn line would show a round of its own. What finds no room is tried aside and smaller, and offered. The view only
steps back, never follows the train, and keeps clear of the round buttons.

## Pulling a hill

While the coaster tool is chosen, every hill that can move has a round handle on its top, 44 pixels, with an arrow up,
down or both, for only the ways it can go (`app/coaster-handles.js`). A finger that comes down on a handle and goes up or
down pulls that hill; anywhere else it draws as before, and a tap on a handle makes it hop. The rails that would come of
it are lit under the finger, and letting go lays them. The line on the ground stays to the last number: only the change in
height is added to the saved points, and what results passes the same rules as a drawn track. The top of the lift is hill
0; a later hill that goes up takes the lift along. It is the ask `{ do: 'hill', id, hill, by }`; the old `high` of the
`track` ask is still unused.

- The first time, Pip's hand pulls one handle, with the rails of that lit, without words (lesson `pull`, once).
- Handles keep clear of the buttons and of each other: one moves a little off its top, or is left out.
- With nobody in the old coaster and nobody on the way to it, the new one stands at that very tick, also while the sun
  stands still, and it is not laid again from nothing. Otherwise the old rails are drawn faded, the new ones full, until
  the riders are off and the yard is empty. Undo works.
- Not every hill can move both ways. On 96 planned tracks: the lift up on 95 and down on 63, the second hill up on 59 and
  down on 86. Where it cannot, it has no arrow for that way.
- What can move is worked out a few milliseconds in each picture, so on a slow device the handles come a second or so
  after the tool.
- A fault it brought to light, mended: a coaster that was moved lost its posts for as long as the old one still stood.

## Not checked

A real iPad, Safari and WebKit on the screen, the sound by ear, a child. Pulling and the handles were run in Chromium only, not slowed, and not tried by a child. The films were made with a stepped clock. In the
film the camera rides along; the game does not.

## Changes in files of others (made)

- **CO:** the planner stops more often; `readSteps` and a small memory of tracks that were read; `shape.js` moved here.
- **BD:** `drawTrack` and the stepped `track` ask; the rule that nothing is put down into the rails; `pull` in `edit.js`.
- **DY:** `closeRide` in `core/day/rides.js`: a ride that nobody is in or on the way to is gone at the tick it goes,
  not a tick later. This holds for every ride, not only coasters.
- **PK, GL:** coaster parts and the lap in `render/park`, `feet.js`; the glowing line in `dust.js`; contracts for the ghost,
  `away` parts and the lap.
- **TN2:** `building-lines.js` (the last search of a line has more of each picture), `rails-offer.js`, `rails-honour.js` (also for
  the train: the view keeps clear of the buttons at the right), `tris.js` moved to `render/gl/`.
- **ON:** the example hand goes while a finger draws (a line in ON.md); the lesson `pull` in `coach-lessons.js`, and a
  lesson may now be a hand without words.
- `shared/clock.js` has `lasting`.

## Changes needed in files of others

- **RA:** Pip cannot sit in the first round with what exists: the park's figure sticks out of the car, his sitting picture lies
  on top of it, and the small one for the ride shows as a blot. A seated Pip at the size of a car is needed.
- **U1:** an empty `.play-items` strip of 12 px stays in the middle of the bottom edge and takes touches meant for the park.
- **DY:** a round of the coaster can begin before the last rider of the round before has left (seen: it began 6 ticks after
  the end of a round whose last rider left 21 ticks after it).

## For the other Pip games

A long search as a generator, a few milliseconds of it in each picture, with a test that compares 1,000 answers before and
after. Nothing else: no other game has a drawn track.
