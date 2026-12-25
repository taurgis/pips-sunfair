/**
 * @file The answer of the chair swing to every point of its sheet (docs/rides/chair-swing.md), for the page of the ride
 * (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [2, 6],
  answers: [
    ['Build', [
      ['A tower that stands still, a crown that turns on it', 'yes', 'The crown also goes up 1.2 tiles before it is fast.'],
      ['Chairs hang free from a ring of hooks', 'yes', 'One ring of eight, not two: with two, chairs would swing through each other.'],
      ['Before the start the chairs hang low enough to climb in', 'yes', 'The seat hangs 0.35 above the ground.'],
    ]],
    ['Size', [
      ['4.0 tiles high with the crown up, 2.3 tiles of crown across', 'partly', '2.5 across; the swallow on top reaches about 4.3.'],
      ['Chains 1.35 tiles, at most 3.95 across with legs', 'yes', ''],
      ['At most 12 seats, lot 5 x 5 with the yard', 'yes', 'Eight seats: with more, neighbours would touch.'],
    ]],
    ['Movement', [
      ['0 to 7 s up and round, 7 to 23 s one turn in 7 s, 23 to 32 s down', 'yes', '8.5 turns a minute, three and a half turns a round.'],
      ['The angle follows from the speed, 35 degrees at 8.5 turns', 'yes', 'Measured at every hundredth of a second.'],
      ['Never out before it turns, never back before it slows', 'yes', 'The chairs follow the crown 0.4 s late.'],
      ['Chairs trail 7 degrees behind, more while speeding up', 'yes', ''],
      ['Calm', 'yes', 'Two turns a round, at most 16 degrees, no trailing.'],
    ]],
    ['Seats', [
      ['One in each chair, facing the way it turns, bar over the lap', 'yes', 'The bar comes down when it starts.'],
      ['Legs stretched forward, arms out for the brave ones', 'no', 'The visitors have one way of sitting and no arms to hold out.'],
      ['On and off on the ground, all round the tower', 'yes', 'Round a ring outside the chairs, then in between two and backwards onto the seat.'],
    ]],
    ['Seen', [
      ['From far: chairs that fly out in a circle, a mushroom on a tower, wider when faster', 'yes', ''],
      ['From far: the striped crown', 'yes', 'A dome in yellow and coral, not the red and white of the carousel, and a swallow of our own that flies on top.'],
      ['Close by: painted ceiling with sun, birds and clouds', 'yes', ''],
      ['Close by: chains, hooks, bars, shadows that race over the sand', 'partly', 'Thin light chains, two a side; the hooks are the ends of the arms.'],
      ['Lamps round the edge, under the ceiling and below each chair', 'yes', ''],
      ['A waltz and rushing air', 'yes', 'Made by the computer; not judged by ear.'],
      ['No top that tilts, no double chairs', 'yes', ''],
    ]],
    ['Done when', [
      ['A row of pictures from start to full speed: angle and speed belong together, nobody through crown, tower or a neighbour', 'yes',
        'Measured on the shapes through the whole round, too.'],
    ]],
  ],
};
