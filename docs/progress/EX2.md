# EX2: the first day, told again

Status: done. 31 December 2026.

## Built
- The start (`src/app/coach-hello.js`): Pip waves and says who they are with the view close to them, the view comes close to the animals at the
  gate, then goes out for the first choice. Once for each save, not when a ride stands, and a tap anywhere skips it.
- As soon as the first ride stands the view goes along with the first animal until it gets on (`coach-tour.js`), and within 10 seconds of the
  line the arrows are shown.
- The first balloon waits at least 40 ticks past the wish. A tap on it: the view goes out and stands still, the sun rolls back in 2.4 seconds, then the view goes to the rabbit. Two lines follow, the second with the hand.
- The lesson of the sun comes 6 seconds after the rabbit has eaten: the hand drags the sun far, along a dotted trail, and only a drag of more
  than 100 ticks learns it. After the other lessons one suggestion at a time: the last ride, a photo, flowers, the evening (`coach-suggest.js`).
- Lines of two beats on day one and on days 2 to 9 (`coach-voice.js`), and a line stays as long as it is read aloud.
- The bubble is larger on day one. The evening of day one has a second beat about the clouds.
- A hand of a balloon keeps off the sun's bar, run and faster.
- `coach.js` was near 400 lines: the lesson on the screen moved to `coach-teach.js`, framing a few places to `coach-frame.js`.

## "Done when"
- **The five children still reach the evening, and a sixth that taps the arrows. No line twice, never two at a time.** `tests/e2e/first-day.e2e.mjs`, at 375x667 and 1024x768; a seventh child follows the hand from the first second and is timed. One bubble holds one line.
- **The first ride within 20 seconds, the balloon within 60, never 30 seconds without something new until the sun was dragged.** Same test: 12 to 13 seconds, 44 to 45, at most 23.
- **The first turn back takes 2.4 seconds with a view that stands still.** `tests/app/first-day.test.js`.
- **No hand of a balloon on the sun's bar or its buttons.** `tests/ui/play/balloons.test.js`, at both sizes, with balloons all along the top and the sides.
- **One balloon until it is tapped, also at 3 and 6 times, and at least 40 ticks back.** Fifty parks at each speed in `first-day.test.js`; at 1 time in `first-days.test.js`.
- **A child that taps through the start, puts down three rides at once or drags the sun first hears nothing it did already.** `first-day.test.js`.
- **A game saved in the middle of day one goes on without the start.** Same file.
- **No letters outside the bubble at 320, 375, 768 and 1024 wide, Dutch and English.** Every line of `coach-words.js` was put in the bubble in the built game and measured; `zones.e2e.mjs` is green.
- **On film, with sound:** the first two minutes at 375x667 and 1024x768, and again in calm motion on the phone.

## Other than designed
- The bubble's picture is 44 px on day one. It is Pip's face only for the two lines of the start; the other lines keep their own picture, because a child who does not read goes by it.
- Below 340 wide the day-one bubble has no padding above and below: with it, it lay over the gate.
- The picture of the sun going back takes 1.5 seconds more before it rolls, so that the view has arrived.
- The hand that shows somebody to follow no longer picks an animal that sits on a ride: a tap there takes the ride.
- A suggestion that points into the tray closes a visitor's card first.
- After the suggested flower is planted the hand points at the cross: a flower stays in the hand, and the day waits while it does.
- The last ride on the cart is offered once as a suggestion, no longer once more in the afternoon.
- After a first review of the films: Pip waves from the first second (`view.pipGreet`, `render/pip/`), the start is closer, the view follows
  the first animals, the arrows come sooner and the drag of the sun is longer. The design and onboarding.md say the same.
- After a second review: a line goes as soon as the child has done what it asks, and words at the top of an upright phone stand under the
  buttons, as wide as the screen (`layout.css`, `cards.css`; screen.md says so).
- Two lines are new beside the design's table: "Maak een foto van je park!" and "Plant ook eens bloemen!".
- Changed beside the files that the design names: `game.js`, `contracts/screens.js` (`reading`, so that words stay while they are read), `coach-hand.js`, `ui/play/coach.js`, `free.js`, `cards.css`, `say.js`, `render/pip/`, `render/park/index.js`, `contracts/picture.js` and `tools/quick.mjs`. `pack.js`, `camera.js` and `flight.js`
  did not change.

## Lessons met
- Nothing over the park takes a finger: the hand never does.
- Colour is never the only signal: every line has its picture, and no new state is told by colour.
- A test counts ticks and seconds of the game, not seconds of a busy machine.

## Not checked
- No iPad, no phone, no Safari by hand, and no child. The 30 seconds, the pace of the lines and the two beats were measured with program children.
- Nobody heard the sound. Reading aloud was not tried with a real voice.
- The films are made with a clock stepped by hand, 12 pictures a second.
- The new lines are Dutch and English; package TR adds the other languages.

## Changes needed in files of others
- None.

## For the other Pip games
A short start that shows who the guide is, what is waiting and what to do first, skipped by any tap, and explanations in two beats, what there is and then what to do, would suit every Pip game.
