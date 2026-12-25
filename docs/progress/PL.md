# PL: putting down easily, and seeing what it helps

Status: the first half is done (a finger pushes the park with something in the hand). What a bin, a toilet or shade reaches is not shown yet.

## Built
- `src/input/index.js`: with something in the hand a tap puts it down and a finger that slides further than 24 px pushes the park. It carries after lying still for half a second, or when it lands on what is held. The table is in [../screen.md](../screen.md), section 7.
- Paths, water, coasters and trains still draw with one finger; two fingers push the park meanwhile, and so does the edge.

## How it was checked
- `tests/app/building.test.js`: 2000 random fingers. Within 24 px they put down what was lit; further they push, light nothing, put nothing down and keep the thing in the hand.
- `tests/input/`: a flick glides on, a slow tap still puts down, a finger that wobbles before it lies still carries, a resting thumb holds up nothing.
- `tests/e2e/fingers.e2e.mjs`, with real touches in Chromium at 375x667 and 1024x768.

## Not checked
No real iPad or phone, no Safari, no child.
