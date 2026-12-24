/**
 * @file The answer of the carousel to every point of its sheet (docs/rides/carousel.md), for the page of the ride
 * (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [0, 6],
  answers: [
    ['Size', [
      ['3 tiles across, roof and floor alike', 'partly', 'Roof 3.0, floor 2.6 and a step of 2.8 round it: the fence stays inside the lot of 3.'],
      ['3.2 tiles high, 1.6 free between floor and boards', 'yes', 'Floor at 0.2, boards from 1.8, flag to 3.25.'],
      ['8 seats: six horses and one chariot with two', 'yes', 'At seven equal places. The chariot rests at the back.'],
      ['Lot 3 x 4 with the yard', 'yes', 'Unchanged.'],
    ]],
    ['Movement', [
      ['0 to 5 s from still to full speed, 24 to 30 s slowing', 'yes', 'Softly to full speed in 5 s, to a stop in 6 s.'],
      ['One turn in 14 s, counterclockwise', 'yes', ''],
      ['Together 1¾ turns', 'no', 'Two turns (33.6 s), so that it always stops with the chariot at the back and nobody has to walk past it. Calm: one.'],
      ['Four ups and downs in a turn, 0.12 tile up and down', 'yes', '3.5 s each. Calm: no bobbing.'],
      ['Neighbours are never high together; the chariot stays on the floor', 'yes', 'Measured in the tests.'],
      ['Bobbing is tied to turning', 'yes', 'The height follows from the angle.'],
      ['Bake floor, roof and middle, horses in 16 directions', 'no', 'Changed by the contract: what moves is drawn live from its shape, without steps.'],
    ]],
    ['Seats', [
      ['Astride, facing the way it turns, front paws on the pole, the pole just in front', 'yes',
        'Measured with the six visitors: the paws are on the pole. Their bottoms sink up to 8 cm into the saddle.'],
      ['Chariot side by side, facing forward, a low sledge with high curled sides', 'yes', 'The outer side is low: they step in there.'],
      ['On and off from the outside, over one step', 'yes', 'In at the pointed post, out at the flat one. Nobody walks into anybody (measured).'],
    ]],
    ['Recognisable from far', [
      ['1. Pointed striped roof with a small golden cap and a flag', 'yes', ''],
      ['2. A row of thin golden poles between roof and floor', 'yes', 'One through every horse.'],
      ['3. Horses at different heights', 'yes', ''],
      ['4. The edge of boards, each with a round shield, and lamps under it', 'yes', '18 boards.'],
    ]],
    ['Only from close by', [
      ['1. Under the roof: the arms and the cranks, turning', 'yes', 'Seen from a seat and on the ride along.'],
      ['2. The middle with mirrors or painted panels', 'yes', 'Eight panels, mirrors and painted in turn. It stands still.'],
      ['3. Horse: legs in a gallop, mane, saddle, reins, stirrups', 'yes', ''],
    ]],
    ['Evening and sound', [
      ['A lamp under each board and a row along each arm', 'yes', '18 and 7 x 2. In the evening the painter adds a warm light over the whole ride.'],
      ['Small organ voice of the park song, louder close by', 'yes', 'The voice is in the music. The noise of the ride now keeps time with the horses.'],
    ]],
    ['Seen on photos', [
      ['A skirt below the deck', 'partly', 'A red rim with gold knobs; the floor is too low for more.'],
      ['A height gauge at the entrance', 'no', 'Left out: in a game without size limits it would tell a child that somebody may not ride.'],
      ['Twisted brass pole, feet in stirrups, both hands on the pole', 'yes', ''],
      ['Looked at the linked photos', 'no', 'The photo site is not reachable from where this was built; the written sheet and drawing were followed.'],
    ]],
    ['Left out', [['Second and third row, second floor, organ with figures', 'yes', 'Left out.']]],
    ['Faults now', [
      ['1. Riders stand on the horses', 'yes', 'Mended: astride, holding the pole.'],
      ['2. Eight ups and downs in a turn', 'yes', 'Mended: four.'],
      ['3. Horses are two balls on pins', 'yes', 'Mended: neck, head, mane, tail, legs in a gallop, saddle, reins, stirrups.'],
      ['4. The middle is a smooth cone', 'yes', 'Mended: mirrors, panels, arms and cranks.'],
      ['5. Loose balls instead of boards', 'yes', 'Mended.'],
      ['6. A square slab without a step', 'yes', 'Mended: round, with a step.'],
    ]],
  ],
};
