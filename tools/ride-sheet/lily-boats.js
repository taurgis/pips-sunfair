/**
 * @file The answer of the lily boats to every point of their sheet (docs/rides/lily-boats.md), for the page of the ride
 * (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [1, 2],
  answers: [
    ['Build', [
      ['Boats on the water that the child drew, no cable to be seen', 'yes', 'They follow the bank and keep it on their left.'],
      ['A stage as high as the floor of the boat', 'partly', 'The deck is 0.25 above the water: one hops down into the boat and up out of it.'],
    ]],
    ['Size', [
      ['Boat 1.2 x 0.62 tiles, a leaf with a turned-up rim, 4 seats in two rows', 'partly',
        '1.17 long with its bud, and 0.85 wide: two visitors did not fit side by side in 0.62.'],
      ['Water: a ring of at least 10 tiles', 'yes', ''],
      ['Quay 4 x 2 with its yard, lamp', 'yes', 'The lamp is 1.1 high, the booth at the end 1.04.'],
      ['Two boats, 8 seats', 'yes', ''],
    ]],
    ['Movement', [
      ['The round is as long as the way, 0.36 tile a tick, at most 150 ticks', 'yes', ''],
      ['Everybody gets in one after the other, the first boat leaves, the second 1.5 tiles behind', 'yes', ''],
      ['Soft start and a long glide, the bow turns first', 'yes', ''],
      ['Bobs 0.02 tile in 2.5 s and leans 2 degrees out of a bend, each boat in its own time', 'yes', ''],
      ['A wake in a V, rings where it turns', 'yes', ''],
      ['Under an arch the riders in front look up', 'yes', 'About 7 degrees.'],
      ['Calm: no bobbing and no leaning', 'yes', 'And no foam.'],
    ]],
    ['Seats', [
      ['Two rows of two, facing forward, sunk in to the waist', 'partly', 'On benches low in the leaf: the rim comes to their knees.'],
      ['On from the quay, off at its other end, nobody steps from boat to boat', 'partly',
        'Both from the middle of the quay: the far one of a pair hops in first and out last, and nobody hops over anybody.'],
      ['Loved by rabbits, moles and who is tired', 'no', 'What visitors love is chosen in core/wishes, another package; here nobody is left out.'],
    ]],
    ['Seen', [
      ['From far: two bright green leaves, a yellow bud at the bow, the long quay with its row', 'yes', ''],
      ['Close by: veins in the leaf, two benches', 'yes', ''],
      ['Close by: a booth with a friend at the end of the quay', 'yes', ''],
    ]],
    ['Evening and sound', [
      ['Lantern, lamp and their light on the water', 'yes', ''],
      ['Soft splashing, a few notes of a harp', 'yes', 'Made by the computer; not judged by ear.'],
      ['No cable, turning disc or commentary', 'yes', ''],
    ]],
    ['Known from the trial', [
      ['A tree before the quay hides it: a free front is looked for', 'partly',
        'The quay may be turned any of four ways; the park picks the best free place, but does not yet weigh a tree before it.'],
      ['Boats have a wake', 'yes', ''],
    ]],
    ['Done when', [
      ['One looks into both boats along the water', 'yes', ''],
      ['Under an arch no ear, lantern or leaf touches it', 'yes', 'Measured on the triangles, with every visitor on every seat.'],
      ['Nobody walks on water', 'yes', 'Measured for every walker at every quarter tick.'],
    ]],
  ],
};
