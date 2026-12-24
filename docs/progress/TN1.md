# TN1 Rails, and the train in the day

Status: built and on `develop`, but not all "Done when" lines are met. Not met: the 0.5 s for a new day, the 100 ms
for the first rails on the longest strokes, the steps of 4 ms in every case, sheet point 2 to the letter, sheet point 4,
and taking the train as a way when that is faster.

The rails from a stroke are in `src/core/train/`, the train in the day in `src/core/day/trains.js` and
`train-crossings.js`. Tools: `tools/train/run.mjs` (strokes), `days.mjs` (random days), `time.mjs` (times),
`hearts.mjs` (with and without a train).

Times are from the build machine, without a graphics chip, in Chromium slowed twelve times where it says so. Runs differ
by about a fifth.

## The "Done when" lines

- **Sheet 1, `clip` holds with a train in every park.** Met. `npm run clip -- trains`: 180 days with crossings,
  platforms and gates. Nobody nearer than 0.295, inside anything, out of step or overtaking, nothing different before a
  change, nobody left in a train at the end of the day.
- **Sheet 2, a train never makes a day worse, and nothing before its tick changes.** The second half is met. The first is
  not, to the letter. `hearts.mjs` (150 parks, the same paths with and without a train all day, 18,931 visitors): hearts
  20,153 without and 19,985 with (0.8% fewer), rides 73,866 and 74,461. Fewer balloons for waiting (3,179 to 2,943),
  more for litter (10,348 to 10,463), almost the same for the rest. By park: more hearts in 43, the same in 30, fewer in
  77. I did not find why litter goes up a little. `npm run days` lays no trains; `hearts.mjs` stands in for it.
- **Sheet 3, the preview within 100 ms on the measuring iPad, in slices.** Not measured on an iPad. At twelve times
  slower the first rails take 315, 178 and 407 ms (2, 8 and 16 rides), the whole answer 482, 257 and 2,447 ms in the
  middle and 750, 622 and 4,183 ms at most. One step: 0.1 ms in the middle, at most 4.9 ms for 95 in 100, at the longest
  47, 24 and 23 ms, and at most 20 ms on a second go. Before this it was up to 116 ms.
- **Sheet 4, nobody is moved at or before the tick, and the first stop is left at most 60 ticks later.** The first half
  is met. The second is not. Of 113 trains laid during a day, 28 leave within 60 ticks; in the middle it takes 111
  ticks, for 95 in 100 at most 210. Who would cross late is sent another way, and so is a friend on the way to a view or
  home. Most of the late ones have somebody on the way with no other road, which the sheet allows: before friends were
  sent round, 61 of 95. About 20 of the 113 are late with a road round, mostly the friend with the broom on the way to a
  paper: it vanishes at the tick at which they arrive, so turning them needs a change in `sweep.js` (below).
- **Sheet 4, nobody disappears from a platform that is taken away.** Met. A train that is taken away drives on until the
  last rider is on the path. Who already waits for it, or is on the way to it, still rides it.
- **Sheet 5, nine of ten strokes give a railway up to 16 rides.** Met: `run.mjs 2000`, empty island 100%, 6 rides 99%,
  16 rides 90%. Where there is no room, the answer says where and shows a line that fits.
- **2,000 strokes, every railway keeps every rule of the sheet.** Met: none breaks one.
- **The same stroke gives the same bytes in Node, Chromium and WebKit.** Met: `tests/e2e/same-train.e2e.mjs`, green on
  GitHub in all three, for rails and for days with a train.
- **1,000 random days with trains laid, changed and taken away, with undo and saving.** Met: `days.mjs 1000`: 0 faults
  (nothing on the rails, no park lost, nothing different before a change).
- **A park without a train gives byte for byte the day of before.** Checked when the train came into the day: 92 days
  the same. One later fix in `rides.js` changes a day only where somebody walked inside a ride before.
- **With a train a new day stays within 0.5 s at twelve times slower.** Not met, and not without a train either. The
  fullest island of version 1 (420 visitors): 2.4 s without trains and 3.5 s with three, the second time; 2.7 and 5.0 s
  the first time. The three trains add about 1.1 s. It is spread over choosing, walking and memory, with no one place
  to take out. The day itself is BH's to make faster.
- **A train is at most 200 characters in the save.** Met, tested.

## Lines of `docs/lessons.md`

No line names TN1. For what applies: what was is kept (measured by `clip` and `days.mjs`); nobody waits on a path in a
train's way; what goes stays until nobody uses it; times were measured twelve times slower; no test has a time limit.

## Choices that differ from a plain reading

- Who cannot step off before the train leaves rides on to the next stop, and who may not yet step on the path waits at
  the end of the platform.
- A quarter of a tile beside a bend closes while the train passes, only where a car really reaches.

## Not built

- **The train as a way, taken when it is faster.** Visitors take it for the ride and the view only.

## Not checked

An iPad, a child, sound. WebKit only on GitHub.

## Changes in files of others

- **BH**, `src/core/day/visit.js` (one line made: a place may say how often it tries, `v.place.tries`). In `sweep.js`,
  not made: let `think` wait until a job is done when a friend has been turned (and move the paper's tick with them),
  so that a friend with the broom can be sent round a new train too.
- **BH**, the speed of the day: `tools/train/time.mjs` measures it with and without trains.
- **Also touched, a few lines each:** `tools/quick.mjs` and its test, `src/contracts.js`, the lines of `src/core/day/`
  and `src/core/park/` that call the train, `tools/clip/`.

## For other Pip games

A step under the finger is best measured on a slowed processor, the first and the second time: most long ones were new
memory and many small searches with no pause between them.
