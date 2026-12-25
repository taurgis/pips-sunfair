# SR Room on the screen

Status: done, with two things short of the design: see line 1 and "Not checked".

The buttons of the play screen take a half to a third of what they took ([screen.md](../screen.md)). All five steps of
the design are built: one Build button with one tray, a slim sun, the backpack, Pip's words as a balloon that leaves
by itself, one plate for what is chosen, the two cards in one row, riding along on the ride itself, buttons that step
back while a finger is busy, and a park that slides under a finger at the edge. The wish balloons are smaller, one
for a place, and stand beside a ride.

## The "Done when" lines (screen.md section 10)

1. **The table:** day 9, share of the screen under buttons, in per cent. At rest and with the green row open every
   screen is within 2 points of the drawing. `tests/e2e/zones.e2e.mjs` holds 1024x768 and 375x667.

   | Screen | Nothing open | Rides | Green |
   | --- | --- | --- | --- |
   | 1024x768 | 5.3 | 9.6 | 14.5 |
   | 1024x698 | 5.9 | 10.9 | 16.6 |
   | 768x1024 | 5.3 | 9.6 | 11.0 |
   | 1366x1024 | 2.9 | 5.4 | 9.9 |
   | 375x667 | 10.0 | 17.9 | 17.9 |
   | 667x375 | 11.6 | **21.9** (drawing 18) | 24.4 |

2. **52 px:** asked with `elementFromPoint` on the park, the tray, the plate and both cards. The cross of what is in
   the hand answers over 44, so that it takes no tap meant for the park beside it. On a phone 320 wide the buttons of
   the visitor's card are smaller than 52 (44 to 52).
3. **Nothing under a button:** balloons, thoughts, bells, the offer of the train, the bin and the plate take their
   place from `ui/play/free.js`. The test asks it for balloons at rest; the other states were looked at.
4. **Day one:** `first-day.e2e.mjs` passes, the keyboard child too.
5. **A tulip:** four taps the first time, three the next: `zones.e2e.mjs`.
6. **Words:** `words.e2e.mjs` passes at 320 and up, in the languages that exist.
7. **The sun:** `touch.e2e.mjs` and the tests of the arc. A faded button answers again as soon as the finger leaves the
   park, earlier than the design first said: a drag of the sun right after a push of the park pushed the park instead.
8. **Grey:** looked at, 1024x768 and 375x667. Calm motion: the one rule of `base.css` stops the fading too; not looked
   at in pictures.

## Lessons

`docs/lessons.md` has no lines of its own for SR. Of "Fingers and screens": what lights up is still what letting go
does, also while the park slides (the ghost is asked again, a drawn line moves with the ground); a finger never has to
aim; the hand finds a folded-away button (`tray-way.js`); the keyboard child plays day one and with keys nothing
fades.

## Not checked

- No real iPad or iPhone, no Safari of iOS 15, no child. Whether a child finds what is folded away is not known.
- The slide at the edge was tried with fingers that a test makes, not with a hand: its speed is a guess.
- The first day was filmed with a computer child that does what Pip's hand shows, waiting time sped up.

## Mended on the way

A park sometimes never came after Play: in WebKit on GitHub when it was opened again or offline, seldom in Chromium,
since 24 December and on nearly every run after step 5. `ui/home/index.js` gave one number to `clearTimeout` and to
`cancelAnimationFrame`. The two kinds are numbered apart, so a timer's number called off somebody's frame, often the
one that compiles the shaders. Step 5 only added a timer at the start, which moved the numbers onto it. The other Pip
games were searched for the same mistake: none has it. The fix is in a file of H1's, `ui/home/`, with a test there.

The new browser test is called `zones.e2e.mjs` so that it sorts last: GitHub's runners get the files in turn.

## A second round, asked by the coordinator

Done in files of other packages:

- **The card of who goes home** (FO): it says "Tot ziens!", the face waves, and after 2.5 seconds it closes by itself;
  the view goes back to where the child was looking. Looked at in stills at 1024x768 and 375x667; the wave itself was
  not filmed.
- **A ride just put down** (D1) keeps its plate for 5 seconds, or until the park is pushed or the sun taken.
- **The child that taps** (ON): it asked whether Play was there and then waited for it, while one of its own taps could
  have started the park already. It now taps where the button is, once.
- **The words test** (TU): four tests, one for each language and island, and nothing of the park is drawn.

## Changes in the files of others

- **PC:** on a phone on its side the open Rides row covers 22% of the screen, the drawing says 18. All of it can be
  reached; it may stay.

## For the other Pip games

Give each kind of waiting its own variable: a frame's number and a timer's number can be the same.
Measure what of the screen no button covers and place from that (`free.js`); let what Pip says go by itself and keep
it behind a tap on Pip; let buttons step back while a finger drags.
