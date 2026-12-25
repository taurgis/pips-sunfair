# UR: a step forward again (Redo)

Status: done. Asked because Undo is tapped by mistake easily, nothing asks first and there was no way back to what was there.

## Built
- `core/park/index.js`: `redo`, `canRedo`. A change after some Undos keeps the undone steps among the steps back (at most 400 in all), so one Undo takes the change away and the next gives the park back as it was.
- The play screen: a Redo button, seen only after an Undo, in a place of its own so that Undo never moves. Undo stands dimmed when nothing is left to take back.
- A sound, the words in Dutch and English, and the design: [../research/undo.md](../research/undo.md), [../screen.md](../screen.md).

## How it was checked
- `tests/core/park/redo.test.js`: ten steps with a coaster, a lake, a bridge, a moved and a removed ride, all back and all forward, three times: the saved park is the same to the letter, and so is the day.
- The random tests of parks, water and gifts now redo too.
- In the game at 375x667, 1024x768, 667x375 and left-handed: Undo's box is the same before and after Redo appears; ten taps back and ten forward, 150 ms apart, leave the same saved park.
- `tests/e2e/fingers.e2e.mjs`: Undo does not move, Redo puts the step there again.

## Not checked
No real iPad or phone, no Safari, no child. The two sounds were not judged by ear.

## For other packages
The new words are in Dutch and English, as all the park's words are; the other languages come with them.

## For the other Pip games
A game whose undo loses something that is hard to make again (a drawn line) can use the same pair of buttons.
