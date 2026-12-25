/**
 * @file The answer of the swing boat to every point of its sheet (docs/rides/swing-boat.md), for the page of the ride
 * (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [1, 9],
  answers: [
    ['Build', [
      ['One axle on two A-frames, the boat hanging from it on stiff rods, swinging as one piece', 'yes',
        'Two rods, from the axle to the curl at each end, above every head. Four rods at the sides stood where one climbs in.'],
      ['A tyre under the hull that pushes and brakes, a flat strip along the keel', 'yes', 'The keel is an arc round the axle.'],
      ['Rows across the boat, one bar a row, the halves facing each other', 'yes', 'Three benches look to the bow, two to the stern.'],
    ]],
    ['Size', [
      ['Axle at 2.15, 2.3 tiles high', 'yes', 'The flags on the beam and the curls at full swing reach about 2.6.'],
      ['Boat 2.3 long, 0.8 wide, keel 0.36 above the ground', 'partly', '2.3 long, 0.76 wide: so that who climbs in passes the frames.'],
      ['3.8 tiles at 40 degrees, frame 1.45 deep', 'partly', '40 degrees fits in 3.9; the frame is 1.9 deep, to leave room to walk beside the boat.'],
      ['10 seats, lot 4 x 3 with the yard', 'yes', ''],
    ]],
    ['Movement', [
      ['0 to 9 s two swings to 15 and 30; 9 to 18 s two to 40; 18 to 24 s 30, 15, still', 'yes', ''],
      ['One swing there and back in 4.5 s', 'yes', ''],
      ['Fast in the middle, still for a moment at the top, never a straight line', 'yes', 'A sine, measured 60 times a second.'],
      ['Riders lean the other way a little later', 'yes', 'About 7 degrees, 0.35 s later.'],
      ['Ears and scarves lag half a second', 'no', 'The visitors have no loose ears or scarves to move; they lean as a whole.'],
      ['Calm', 'yes', 'Half as wide, and riding along the view tips half as much.'],
    ]],
    ['Seats', [
      ['Two side by side in five rows, three to the bow, two to the stern, a bar over the lap', 'yes', ''],
      ['On and off in the middle over a step at the front, when still', 'partly',
        'A step 0.3 high on both sides, so that nobody climbs over anybody: who sits at the back walks round the stern.'],
    ]],
    ['Seen', [
      ['From far: a half-moon boat hanging from a high point, the two A-frames, the swing', 'yes', ''],
      ['Close by: rods with a bolt at both ends', 'yes', ''],
      ['Close by: bar, benches, the tyre under the keel', 'yes', ''],
      ['Close by: waves along the hull, a shell at each end', 'partly',
        'A wave, but no shells: a sea horse of our own at the bow and its curled tail with a pennant at the stern, so that it is not just a rowing boat.'],
      ['Lamps along the legs and the edge of the boat', 'yes', ''],
      ['Creaking, a whoosh at every pass, "ooh" at the top', 'yes', 'Made by the computer; not judged by ear.'],
      ['No masts, sails or pirates', 'yes', ''],
    ]],
    ['Faults of the sketch', [
      ['It hangs on nothing', 'yes', 'Mended: rods in the axle at every moment.'],
      ['The swing goes to 47 degrees', 'yes', 'Mended: 40.'],
      ['Riders stand, no seats, bars or step', 'yes', 'Mended.'],
    ]],
    ['Done when', [
      ['Nine pictures of one swing: rods end in the axle, keel never touches the ground, nobody through the frame', 'yes',
        'Measured on the shapes at every top of a swing and between.'],
    ]],
  ],
};
