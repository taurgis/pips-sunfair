/**
 * @file The answer of the Sun Clock to every point of its sheet (docs/rides/sun-clock.md), for the page of the ride
 * (tools/ride-sheet.mjs). Each: the point, yes, partly or no, and what was done or why not.
 */
export default {
  seat: [0, 5],
  answers: [
    ['Size', [
      ['Height 7.4 tiles', 'yes', 'The ridge of the roof; nothing reaches higher.'],
      ['House 2.7 wide, 2.4 high, on a trunk of 3.7', 'yes', 'House 2.4 wide with a balcony of 2.5, 2.25 high, floor at 3.75; the roof is 4.5 wide.'],
      ['Cabin 1.0 across, 1.25 high, seats four', 'partly',
        'Seats four. 1.3 across and 2.1 high, so that it reads as a pine cone and ears stay under the cap.'],
      ['8 seats', 'yes', 'Four in each cone.'],
      ['Lot 5 x 6 with the line', 'yes', 'Tree, roof, cabins and pendulum stay inside at every height (measured).'],
    ]],
    ['Movement', [
      ['0 to 1.5 s: doors fold up', 'yes', 'A little gate at each way in shuts, and opens again at the end.'],
      ['1.5 to 9.5 s: both cabins up, softly; gears purr', 'yes', 'The purr is in the noise of the ride.'],
      ['9.5 to 18.5 s: one goes half a tile down, the other up, twice', 'yes', ''],
      ['18.5 to 30 s: down again, off and on', 'yes', 'Riders walk on and off through the gates.'],
      ['On the hour the animal comes out, walks, flies or hops along the balcony, bows, goes in', 'yes',
        'Out 17 s before the hour, in 4 s before it; then the chime.'],
      ['Who comes, 8 to 20 o’clock', 'yes', 'All thirteen, each on its hour.'],
      ['Turn the sun and they run back in', 'yes', 'Animals, doors, hand, pendulum and bird follow the tick of the day only.'],
      ['It runs for the park as well as for its riders', 'yes', ''],
      ['Calm: cabins straight up and down, the pendulum half as wide', 'yes', 'The animals move less too.'],
      ['Way out: the round cross stays on the screen', 'no', 'Belongs to the ride along (RS), not to this ride.'],
    ]],
    ['Seats', [
      ['Four in a cone, two by two facing each other, look out over a low rim', 'yes',
        'Measured with the six visitors: nobody touches another, the cap or a post, ears too.'],
    ]],
    ['Recognisable from far', [
      ['1. A house on a tree trunk with a large red roof', 'yes', ''],
      ['2. A sun as the dial that shows the park’s hour', 'yes', 'A large light face with one thick dark red hand.'],
      ['3. A yellow pendulum that swings', 'yes', ''],
    ]],
    ['Only from close by', [
      ['1. The animal of the hour', 'yes', ''],
      ['2. A very small bird above the dial that calls on the half hour too', 'yes', ''],
      ['3. The rooster comes only in the first minute', 'yes', 'At 8:00, before anybody is in.'],
    ]],
    ['In line', [
      ['At the hour everybody near stops to look', 'no', 'How visitors behave is the day’s (core/day); the clock cannot ask for it.'],
    ]],
    ['Riding along', [
      ['Up through the leaves, the animal walks past at arm’s length', 'partly',
        'The cabins rise past the crown to the balcony; the ride along itself is RS’s and was not looked at.'],
    ]],
    ['Sound', [
      ['Tick and tock in the beat, gears, six notes of the tune as chime, then the little bird', 'yes',
        'Not judged by ear. Silent while the sun is dragged. On a half hour only the bird.'],
    ]],
    ['How it plays', [
      ['One on an island, a gift on the morning of day 3, no place on the cart', 'yes', 'The rules of gifts (core/park/gifts.js).'],
    ]],
    ['What it costs', [
      ['Pictures 0.7 MB: tree, house, doors', 'partly', '0.79 MB on the chip, within the 0.8 of the plan. The doors are live.'],
      ['Live: cabins, pendulum, hand, bird, doors, animal and visitors, inside the limits', 'yes',
        'At most 4,500 triangles at normal zoom with 8 riders (measured).'],
    ]],
    ['Left out', [
      ['No numbers, no clock to learn to read, no cuckoo of the Black Forest', 'yes', 'Twelve dots, no figures.'],
    ]],
    ['Done when', [
      ['All thirteen in one picture, each known without its name, in grey too', 'yes', 'Judged by eye on our own pictures; no child has seen them.'],
      ['Each moves like the real animal, with its own legs or wings', 'yes', ''],
      ['Going back over an hour looks as good as going forward', 'yes', 'Every part is a function of the tick.'],
      ['Roof and cabins stay inside the lot at every height', 'yes', 'Measured.'],
    ]],
  ],
};
