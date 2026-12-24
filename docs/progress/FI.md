# FI: fingers and building

Status: done, except that no track of a real finger was recorded (sections 2 and 4).

`src/input/` turns fingers, mouse and keys into a few calls, and `src/app/building.js` (with `building-find.js` and
`building-keys.js`) does them on the park. In short:

- One finger pushes the park, or, with something chosen, lights the place and puts it there when it lets go. Two zoom.
- A tap picks up. A long press brings a bin; a second tap takes away. A long press that goes on into a drag carries.
- A finger that slides onto a button or off the park puts nothing down. What was picked up stays in the hand.
- Flowers, trees and other things without end stay chosen for the next one. A ride or stall does not.
- What is about to be put down shows whole, picked out, with a light and dark edge round the tiles it will take.
  Where it does not fit it shows half, and the edge is broken and crossed: told apart by shape, in grey too.
- With the keyboard a marker walks over the tiles: Enter puts down or picks up, Delete asks to throw away, Escape lets go.
- While a finger builds, the sun stands still.

In the contract: `onHover` and `onPlace` say whether the finger dragged, `onHold` and `onKey` are new, and the `n`
of a hit is described. `createFingers` takes `{ calm }`, for the glide. `onGlide` is not called: a glide pushes with `onPan`.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| Up to 24 px off the aim puts down what was lit, 2,000 tries | `tests/app/building.test.js`, with the real fingers, building and rules of the park on a flat picture: a carousel, teacups, caterpillar train, tulip, tree or bin. 1,305 came exactly where they were lit; 695 did not fit, and nothing changed |
| Tap, stroke and pinch are told apart, in recorded and made-up tracks | `tests/input/fingers.test.js`, made-up tracks only. The browser test sends real touch events. **No track of a real finger was recorded** |
| In the browser: every tab, by touch, mouse and keyboard, at both sizes, while the day runs and a new one is worked out | `tests/e2e/fingers.e2e.mjs` at 375x667 and 1024x768: rides, stalls, green, path and coaster, each by the three, with the day running, and each step follows the one before at once. A second test has the bin, undo, carrying, throwing away by key and a pinch |

The test shows the tabs of green, path and coaster itself, and starts from a save in which the coaster is known. It
draws the lightest picture: without a graphics chip the full one takes so long that the test ran out of time.

## 3. Lessons

- **Guard every finger call.** Fingers are off until the park is open. A second finger or a resting hand puts
  nothing down and a third is not counted. A lost release, a release the device takes back, a page that goes away
  and a mode that changes under a finger all let go quietly. Keys leave buttons, fields and dialogs alone.
- **No touch is lost.** A finger is answered in its own event. Two ways of losing one were found and mended: in
  Chromium a quick drag kept the next tap, on a button too (`touchmove` is now stopped), and on a busy page a long
  press could count as a tap (now the time that the finger stayed decides).
- **What is shown is what happens.** Letting go uses the last point that was lit, not the point where the finger
  left, and both ask the park the same question.
- **Small fingers do not aim.** The park takes the nearest place; a small thing is caught from 30 px away. Nothing
  ever says "you missed".
- **Playing by keyboard.** The browser test builds with every tab by keyboard.

Nothing was copied from another repository.

## 4. What was not checked

- No real phone or iPad, so no iOS 15 and no real finger. The finger test runs in Chromium only.
- No child. Whether a long press is found, and whether "tap to pick up" is expected, is for the child test.
- No screen reader: the park has a name and a role, and no more.
- A tap on a very slow device can in theory still show the bin; the frame before a long press is meant to prevent it.

## 5. Changes needed in files of others

- **D1 or ON** (`app/game.js`, `buttons()`): `tab-green`, `tab-path` and `tab-track` are never asked for, so the game
  cannot yet build green, paths or coasters.
- **PK** (`app/game.js`): FI changed the finger calls there, with the coordinator's yes, only passing on to
  `building.js`. `peek().rides` and `.things` also count what was taken away today.
- **PK** (`render/park/rides.js`, `index.js`): FI changed how the preview is drawn, with the coordinator's yes. The
  still picture of a ride holds nothing that turns, so a carousel about to be put down was only its floor and pole.
  `rides.hold` now draws it like one that stands there.
- **PK** (`render/park/hit.js`): a ride or thing that was taken away today is still hit. Building passes over it.
- **CR:** a stroke in the coaster tab already asks `{ do: 'track' }`. Pulling a hill (`high`) has no gesture yet.
- **ON:** painting and themes have no gesture here either. A word from Pip at the first thing picked up may help.

Found while testing and mended by S1: a park built between two ticks could not be read back, and the photo test
failed now and then.

## 6. For the other Pip games

Look for the two lost touches of section 3 wherever a game drags on a canvas or has a long press on a timer. The
first was only seen in the test browser.
