/**
 * @file The answer of the caterpillar train to every point of its sheet (docs/rides/caterpillar-train.md), for the page
 * of the ride (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [0, 6],
  answers: [
    ['Which real type', [
      ['A powered train on a flat track; from the coaster only that the whole train is one animal', 'yes', 'No lift, no drops.'],
    ]],
    ['How a real one is built', [
      ['Two rails at one constant distance on sleepers, on a low frame or gravel', 'yes', '0.2 apart everywhere, 44 sleepers on gravel.'],
      ['The motor in the front car or in every car', 'yes', 'The ring behind the head is closed: the motor is in it.'],
      ['Low open tubs, joined by a bar with a cover; wheels half hidden behind a skirt', 'partly',
        'Open tubs, a bare coupling between the bogies, and the little feet hide the wheels.'],
      ['A station: a platform as high as the floor of the cars, a fence and a gate', 'yes', 'Along the front, two gates, ramps.'],
      ['A garden in the middle, often with a tunnel', 'yes', 'Toadstools, bushes, flowers, stones; the tunnel is the leaf.'],
    ]],
    ['Size', [
      ['Oval of 4 by 2 tiles, 9.7 tiles of track', 'yes', '3.9 by 1.75 in the middle of the track.'],
      ['Head 1.05, 1.3 with feelers; wagons 0.45, the back of the seat 0.7', 'yes', 'The leaf is the highest, 1.7.'],
      ['4.75 long with head and four wagons, 0.86 from wagon to wagon', 'yes', ''],
      ['Rails 0.2 apart, everywhere', 'yes', 'Measured in the tests, the bogies too.'],
      ['8 seats: four wagons with two', 'yes', ''],
      ['Lot 5 x 4 with the yard', 'yes', 'Unchanged.'],
    ]],
    ['Movement', [
      ['Pulls away in 3.5 s, about 1.1 tiles a second, stops in the station after 21 s', 'yes', 'Soft at both ends.'],
      ['Two laps, counterclockwise; one in calm motion', 'yes', 'Three would not fit at the speed of a real one.'],
      ['One low hump of 0.2, so the back goes up and down', 'yes', 'At the back; the wagons lean with it.'],
      ['A small wave from tail to head, 0.05 high, once in 2 s', 'yes', 'Not in calm motion. The wheels stay on the rails.'],
      ['Wagons turn one after the other in the bend', 'yes', 'Each looks along the track between its own two axles.'],
      ['The track is a picture; what moves is drawn live', 'yes', 'No moment the same at full speed, no jumps (tested).'],
    ]],
    ['Seats', [
      ['Side by side, facing forward, sunk in to the waist, with a bar', 'yes',
        'Measured with all visitors. Two mice would touch: a mouse is wider than a seat allows for.'],
      ['On and off at the side of the station, never on the inside', 'yes', 'Nobody walks through anybody or anything (measured).'],
    ]],
    ['Recognisable from far', [
      ['1. A big round head with two feelers and eyes, higher than the rest', 'yes', 'It looks at the child in the station.'],
      ['2. Round wagons in two greens, like the rings of one animal', 'yes', ''],
      ['3. Two rails on sleepers', 'yes', ''],
      ['4. A tunnel of one big bent leaf over the back of the track', 'yes', ''],
    ]],
    ['Only from close by', [
      ['1. Little feet that hide the wheels, one pair to a wagon', 'yes', 'Two pairs, so that no wheel shows.'],
      ['2. The coupling between two wagons', 'yes', ''],
      ['3. Bite marks in the leaves, one of them still in its mouth', 'yes', 'Three bites in the tunnel, a leaf in the mouth.'],
    ]],
    ['Evening and sound', [
      ['The tips of the feelers, the eyes, and a lamp on every wagon', 'yes', 'The painter adds one warm light over the ride.'],
      ['A soft rattle and a small bell on leaving', 'yes', 'The rattle is the noise of the ride; the park rings the bell.'],
    ]],
    ['Seen on photos', [
      ['Side of the car up to the waist, round backs that carry the animal on over the train', 'yes', ''],
      ['Gravel under the sleepers, a low wooden fence with a gate, a flat platform', 'yes', ''],
      ['A garden with rocks, a pond, a small bridge and a little house', 'partly', 'Rocks and toadstools; no room for the rest.'],
      ['Looked at the linked photos', 'no', 'The sheet and its drawing were followed.'],
    ]],
    ['Left out', [['Chain lift, drops, figure of eight, apple and apple tunnel', 'yes', 'Left out.']]],
    ['Faults of the sketch', [
      ['1. Rails wider apart at the ends than at the sides', 'yes', 'Mended.'],
      ['2. Riders stand on closed balls', 'yes', 'Mended: open wagons with benches.'],
      ['3. No station, platform, fence or gate', 'yes', 'Mended.'],
      ['4. Four riders for eight seats', 'yes', 'Mended.'],
      ['5. No wheels, no coupling', 'yes', 'Mended.'],
      ['6. A plain ball for a head, and the ride very low', 'yes', 'Mended: neck, mouth, cheeks, feelers; the head stands above.'],
    ]],
  ],
};
