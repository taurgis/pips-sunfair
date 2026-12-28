# SF1: Pip's figure comes from pips-engine

Status: done. Step SF1 of section 5a of `docs/plan.md` in [pips-engine](https://github.com/taurgis/pips-engine), at engine `v0.7.1` (`ade23941096ab3110fb9002b49db9b2a6f2a2723`). The pin has moved since: see the last section.

## What moved
- `art/models/pip/fox/`, `geo.js` and `materials.js` are gone. Skin, bones, joints, head and scarf come from the engine, through `art/models/pip/figure.js`.
- `art/models/pip/poses.js` sets its sheets with the engine's `fox/sheet.js`, which also gives his tail its lengths. His postures, the flag and the eight pieces for the ride stay here.
- No one-line files stand at the old paths: nothing else used them, and no open branch touched them.

## What looks different
A thicker scarf and more cream on chest and belly, as the other games have had for some days. Postures and size look the same.

Two changes in the pieces for the ride: the shoulders under the fur of his legs lie a little deeper (`UNDER` in `art/models/pip.js`), which takes away most of the dark specks that showed on his back from close by. A few single pixels remain there.

## How it was checked
- `npm run verify` and the browser tests of `tests/e2e` (WebKit left to GitHub).
- `tools/ride-room.mjs`, 100 tracks: the same three tracks with a sunflower wheel in the eyes as before this step, and nothing of Pip in the way. He takes at most 18.7% of the picture (was 18.2%).
- Old beside new: his pictures large, in the park at 1024x768 and 375x667, and in the car of a coaster at 375x667.

## Cost
- In the park nothing: his pictures have the same size.
- In the car the near shape has 9,000 triangles (was 8,213), within the budget of the ride.
- The sets `pip` and `pip-low` send 57 kB more. On the first visit 8.8 MB are sent, and 9.7 MB of at most 10 are kept once everything has come.
- Nothing of the fox is downloaded: the engine is used by the bake only.

## What was not checked
A real iPad or phone, and the ride in calm motion or a feast.

## Changes needed in files of others
None.

## For the other games
The engine's `roll-out` now bakes Pip anew in a game that draws him as pictures.

## Later: the engine's new face (engine `v0.18.1`, `366a835a4ea06b99bc0aeaf495fe06616d0e3d41`)
The engine gave Pip brows, blush and a mouth that it paints in a material, and a rounder head. The bake reads only shapes and colours, so `art/models/pip/face.js` paints the face into the shape, with the engine's `fox/face-flat.js`. Sunfair's blush is fuller and has a clear edge: the soft one is lost in a picture this small.

- In the park the face is hardly to be seen; in the car of a coaster the mouth, the brows and the inside of the ears are.
- The hat of the feast sits a little higher and his ears lean a little further out (`HAT`, `EARS` in `src/render/along/feast-pip.js`), so that the hat still goes through neither ear.
- The new head has nearly three times the triangles. To stay within the limits of the download and the picture memory (`tests/tools/pack`, unchanged), face points that are alike are one point, Pip in the park of a ride is the engine's `balanced` shape, and the packer tries page widths in steps of 16 pixels instead of 64 (all sets together take 0.5 MB less picture memory).
- Checked: `npm run verify`, the browser tests, `tools/ride-room.mjs` (nothing of Pip in the way, at most 18.6% of the picture), and old beside new in the park and in the car. The owner saw those pictures and said yes.
- Not checked: a real iPad or phone.
