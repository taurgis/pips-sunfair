# Turning, moving, and a place that finds its own way round

What a child can do with a ride or stall that stands there, and how something new finds its path. Package TU builds it ([plan.md](plan.md)). What others do and what we measured: [research/turning.md](research/turning.md).

**The owner asked for:** turning stalls and rides easily, a place that sees where the path is, and after choosing a stall being able to turn it, move it and so on.

**The answer in one line:** it turns to the path by itself, and who wants it otherwise taps it and gets the buttons Turn, Move and Take away.

## 1. For the child

**Putting something down.** Nothing new to learn. While the finger moves, the thing that is lit turns by itself: to the path that is there. What is lit is what comes. Pip says nothing about it.

**A tap on something that stands there chooses it.** It becomes lighter, a yellow arrow hangs over it, a yellow edge comes round the front of its tiles, and three buttons right under it, each with a picture and a word. A ride or stall also has a card that says how it goes there today ([research/ride-info.md](research/ride-info.md), a trial):

| Button | What it does |
| --- | --- |
| **Turn** | It looks a quarter turn further, on the same spot. Four times: back to exactly where it was |
| **Move** | It is in the hand. A tap on the park puts it down there, turned to the path. A tap on itself lets it be |
| **Take away** | It goes; a ride goes back on the cart. One tap on Undo brings it back |

- **A kind that the painter cannot draw from all four sides** ([view.md](view.md), no `sides: 4`) has no Turn button and the park does not turn it. Every ride and stall that can turn has it.
- **A finger that starts on what is chosen carries it along** at once. A finger that starts anywhere else pushes the park. So nothing ever moves by accident.
- A tap elsewhere lets go of it and does nothing else. Until now a tap picked something up, and the next tap anywhere moved it.
- What was just put down is chosen at once, for a few seconds ([screen.md](screen.md)). So Turn is there when it is wanted, without looking for it.
- A stall is touched from its foot to its roof. The friend behind the counter counts as the stall: small fingers land on the friend.
- **Beside somebody who queues means the ride or stall.** A finger on an animal is for the animal. The room round it, which makes it easy to tap, yields to a ride or stall that the finger is on: else the line in front would cover them.
- A long press selects as a tap does, and carries when the finger goes on. The bin that asked for a second tap stays for a tile of path only.
- Flowers, trees, lamps and other small things have Move and Take away: they look the same from every side, so there is nothing to turn. A giant has no buttons. A train keeps its bells. A coaster has Move and Take away; its station follows its track.
- **The buttons stay with the thing,** at most 24 px from its edge or its roof: under it, else pushed sideways along the edge, else beside it, else right above the roof, and over the thing itself before they go far away. On the screen, at least 64 px high, and clear of the strip, Undo, Pip and the buttons at the top right. In the prototype they jump to above the roof at once, which for a carousel is too far.
- **Take away stands apart** from the other two, with half a button of room between, so that a finger on Move does not land on it. It does not ask again. Undo lights up and gives one hop at that moment, stays lit until the next thing is done, and brings it all back, on the same spot and with its path. In calm motion it lights up without the hop.
- **On a phone the row of stalls or rides in the strip closes** when something in the park is chosen with a tap; its tab stays, and one tap opens it. After putting something down the row stays open, because the next one often follows, until Turn, Move or a tap in the park.
- **Keyboard:** Enter chooses what is under the marker, Enter once more takes it into the hand, Delete takes away what is chosen, and `R` turns: what is chosen, and also what is in the hand.

**When somebody is on it.** What was, stays: they finish their round, and nobody is put off. So that the child is not left waiting, **the sun hastens to the moment at which the last one is out**, in about a second and a half, and then goes on as before. With the sun standing still it stands still again there. The same holds for Move. A thing that nobody used yet turns at once.

## 2. Four ways to look

A ride or stall looks to the south (on the screen down to the left), east, north or west, each a quarter turn on: a true turn, not a mirror image. The device makes the pictures of the other sides itself ([view.md](view.md)), so nothing is mirrored and nothing more is baked. Without a wish of the child the park prefers the ways that show the counter from the front, south and east, when a path lies there. Two ways with a mirror image were designed first; the owner asked for all four on 24 December 2026.

Not turned: giants, the coaster (its station lies along x, and the track was drawn from it), trains, and everything of one tile without a front. A bench turns to its path already.

## 3. The place that finds the path

For every place near the finger the park counts, in tiles, and takes the lowest:

| What counts | How much |
| --- | --- |
| How far the middle comes from the finger | its distance |
| Path that would have to grow | 0.25 a tile, at most 1.5 |
| A stall whose path does not lie straight ahead of the counter | 0.6 |
| Another way to look than it had, when it is moved | 0.25 |
| A counter on a side that cannot be seen (north, west) | 0.2 |
| Something high before the counter, such as a tree or another stall | 0.5 |

- So near a path it comes against the path and looks at it. Far from any path it comes under the finger, and the path grows.
- **The 0.25 a tile is kept low on purpose:** a stall that stays under the finger matters more to a child than one tile of path less. So near a path it may still grow two tiles instead of one: measured, 96 of 845 stalls put down within three tiles of a path.
- **When the child chose the way with Turn, that way is kept** in that move, also when the path lies elsewhere.
- **What stands in the way.** What grows wild makes way, as it does now. What a child put down, a path, rails and a low track never do: a place on them does not count, so it takes the other way to look, or the next place near the finger.
- **Turn** stays on its spot when it can, whatever path that takes. With no room there it shifts, by two tiles at most. When there is no such place either it stays as it was, sways once, and what is in the way lights up; Pip says that there is no room.
- `can` and `ask` give the same answer, always. What is lit is what comes.
- Straight in front of the place where people stand at a stall there has to be path or grass, and nothing is put there later. Else two people stand closer than a body.
- The lines of two rides stay 0.375 tile apart, as far as two who stand one behind the other (`grid.spaced`). Two that look south are never nearer; turned, they can stand with the narrow ends of their yards to each other.
- A stall never comes in by the way in or out of a ride, and no ride puts one where a stall comes in (`grid.doors`, `grid.taken`): two lines at one tile walk through each other. The clip measurement found it once the park turned stalls by itself.
- **A path that grew by itself goes with what it grew for** (`grew`), as long as nothing else needs it: at once when nobody can have walked on it yet, else on the next morning. What a child drew stays. Taking it away while somebody is still in the yard left them standing there until the evening.

## 4. For who builds it

**The contract.** `face?: 0|1|2|3` on `Ride`, `Thing`, `Answer.lot`, the ghost, and in the asks `ride`, `thing` and `move`: south, east, north, west. Without it: south. In an ask without it: the park chooses. `grew?: Tile[]` on `Ride` and `Thing`. Turning is `move` to `turnOnSpot(stay, face)` (`core/park/stays.js`) with the other `face`: one ask, one step of Undo.

**One place knows it:** `src/shared/catalog/facing.js` turns points, directions and headings, and `specOf(stay)` gives the facts for the way it looks. `core/park/stays.js` gives the tiles. Who asks `RIDES[kind].w` for something that stands in the park has a fault. The day works in south and turns at the edge (`yard.js`, `stalls.js`), so its rules have no second version. **`sides: 4` in the facts of a kind** says that it can be drawn from all sides; without it the park chooses nothing but south.

**Paths.** A ride's path is the row just outside its lot on the side it looks to, the way in at one end and the way out at the other, as in south, turned round. A stall's path may meet the place before it straight ahead or from either side.

**Drawing.** [view.md](view.md) leads.

**The save.** Two fields: `d` with the way (1 to 3), `j` with the tiles of `grew`. Not `w`: the trains use that letter, and with it every train was lost on reading.
- An old park reads and writes back the same, letter for letter: 200 of 200.
- **A new park in an older version.** A tab that was left open, or a device that has not updated, would refuse a park with something turned. So what looks another way than south stands in lists of its own (`FR`, `FT`, with `F` for the day), by the names of the kinds. An older version does not show those, keeps them and writes them back: 200 of 200 parks come back whole. When it has built where one stands, that one waits in the text, never the whole park.

**What it costs.** Nothing in memory or download. `can` in a sketch park takes about 0.5 ms for a ride and 0.8 ms for a stall with four ways to choose from (1.5 ms at the 95th of 400 asks), measured on a desktop processor.
