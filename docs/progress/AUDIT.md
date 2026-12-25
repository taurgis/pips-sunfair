# Touch faults from the audit on every screen

Commits of this work start with `AF:`. It is not the forest package that the plan names AB and AF.

## 1. Status

Status: done, for the faults that were given to this work. The numbers are those of the audit.

| Fault | What was done |
| --- | --- |
| 1: two fingers on two buttons zoomed the page | The page takes no pinch anywhere, the start screen and settings too |
| 3: Turn, Move and Take away under Pip's words or a guest's thought | Done by the calmer buttons (`ui/play/free.js`, `input/marks.js`) |
| 4: the evening card came up under a finger | It hears nothing for 0.6 s, and only a finger that landed on it |
| 6: a turned view snapped back | A twist of 25 degrees on the screen counts too, however the hand stands |
| 8: a line let go on a button was lost | It is drawn up to where it left the park |
| 9: a resting thumb blocked taps | After half a second it does not count until it or the other one moves |
| 11: the cross on a visitor's card was small | 52 px, over the corner of the card on a phone |
| 14: left hand, phone on its side | Pip's words stay clear of the tabs. The buttons do not change sides yet |
| 15: Pip asked for a track while the train was chosen | Not while the train is the chosen one |
| 16: no tap for a moment after a photo | The flash takes none; nor does the card of a photo visit hold the park any more |
| 17: a line too short got words only | Pip's hand draws one that is long enough |
| 21: turning the device mid-line laid extra tiles | The line is let go |

## 2. How each was checked

Each mend has a test that fails without it, except fault 3, which the calmer buttons brought.

1. `tests/e2e/touch.e2e.mjs`: real touches of two fingers in the park at 375x667, 667x375 and 1024x768, on the start
   screen and in the settings. Without the mend the page is five times as large.
4. `tests/ui/play/cards.test.js`, and `tests/e2e/touch.e2e.mjs` with a finger on its way.
6. `tests/input/twist.test.js` on a real view: from 25 degrees one side; a pinch or a push with 10 to 18 degrees none.
8, 9, 21. `tests/input/fingers.test.js`. Fault 21 also played: a turn mid-line laid three tiles before, none now.
11. `tests/e2e/follow.e2e.mjs`: size, and 8 px or more to the camera.
14, 16. `tests/e2e/touch.e2e.mjs`.
15, 17. `tests/app/first-days.test.js`. The line that the hand draws was also drawn in the game at 320x568, 375x667,
   667x375 and 1024x768: it builds a coaster, and a round for the train.

## 3. Lessons

- A finger never has to aim; what lights up is what letting go does: a resting thumb, a line that ends off the park
  and a turn of the device now end in what the child sees, or in nothing.
- The browser tests of two fingers draw nothing and load the game once, because the machines of the checks have no
  graphics card and a wait there ends after half a minute.

## 4. Not checked

- Nothing on a real phone or iPad: that Safari on iOS 15 keeps the page still is from its documents, not seen.
- The 0.6 s of the evening card, the half second of a resting thumb and the 25 degrees are chosen, not tried with a child.
- Fault 14 in other languages than Dutch.

## 5. Changes needed in files of others

- The buttons on the other side for a left hand on a phone on its side (fault 14): the package of the calmer screen.
- `src/input/index.js` is at 399 lines: split it before it grows.

## 6. For the other Pip games

A page-wide `touch-action` with `gesturestart` stopped on the document; an end card that waits before it hears a finger;
and a flash or veil under `#ui-root` must really let taps through.
