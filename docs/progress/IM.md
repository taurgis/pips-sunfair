# IM4 and IM5: two things the other Pip games got

## 1. Status: done

- **IM5, a refused shader gets one more try.** Safari now and then refuses a sound shader when it links it. `render/gl/device.js` now links it once more with other text before it counts as failed, as the engine does.
- **IM4, a steady 30 on a slow device.** `app/loop.js` judges the moving pictures with the engine's `look/steady.js` (in the pinned version). A device that cannot keep the pace of its screen gets 30 even pictures a second. A device that can keeps every frame; on a screen faster than 60 it now draws 60.

Nothing else looks or sounds different.

## 2. How it was checked

- `tests/render/gl/relink.test.js`: a chip that refuses once, and twice.
- `tests/shared/pace.test.js` and `tests/app/loop.test.js`: a held beat gives 30 pictures, what stops between two beats is still drawn, a screen of 60 keeps every frame and one of 40 gets 30.

## 3. Lessons

No line in `docs/lessons.md` is of this step.

## 4. What I did not check

A real iPad or phone. So it is not known whether the old iPad reaches the steady 30 in the game, or how it feels there.

## 5. Changes needed in files of others

None.

## 6. What would also suit the other Pip games

Nothing: both came from them.
