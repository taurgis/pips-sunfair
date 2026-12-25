# Taking a step back, and forward again

The question: a child taps Undo by mistake, maybe many times, and what was built is gone. Ask first, or give a way forward?

## What others advise (read in December 2026)

| Source | What it says | What we take |
|---|---|---|
| [Nielsen Norman Group, confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/) | Do not ask before routine actions: who is asked often stops reading. Keep the question for what cannot be undone, and provide undo | Undo asks nothing |
| [Nielsen Norman Group, user control and freedom](https://www.nngroup.com/articles/user-control-and-freedom/) | "Support undo and redo", and put them where they are seen | A Redo button on the screen, not a gesture |
| [Apple Human Interface Guidelines, undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo) | People tap undo several times; show what it did; no needless limit; the standard symbols | The same arrow mirrored, sounds that go down and up |
| [Nielsen Norman Group, children's cognition](https://www.nngroup.com/articles/kids-cognition/) | In one drawing app young children did not know what the undo and redo arrows did | Redo comes only when it can do something, in yellow and with a hop, so it is found at the moment it is needed |

## Chosen

Redo beside Undo, no question. It is seen only after an Undo, so the screen is as calm as before. The behaviour is in [../screen.md](../screen.md).

After some Undos a new change usually throws away what was ahead. For a child that would turn one slip into a lost park, so here the park keeps those steps among the steps back (`core/park/index.js`, at most 400 steps).

## Not known

No child has tried it. Whether a child of seven finds the arrow forward by itself is for the child test.
