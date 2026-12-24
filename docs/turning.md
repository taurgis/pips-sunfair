# Turning, moving, and a place that finds its own way round

What a child can do with a ride or stall that stands there, and how something new finds its path. Package TU builds it ([plan.md](plan.md)). What others do and what we measured: [research/turning.md](research/turning.md).

**The owner asked for:** turning stalls and rides easily, a place that sees where the path is, and after choosing a stall being able to turn it, move it and so on.

**The answer in one line:** it turns to the path by itself, and who wants it otherwise taps it and gets the buttons Turn, Move and Take away.

## 1. For the child

**Putting something down.** Nothing new to learn. While the finger moves, the thing that is lit turns by itself: to the path that is there. What is lit is what comes. Pip says nothing about it.

**A tap on something that stands there chooses it.** An edge comes round its tiles and three buttons right under it, each with a picture and a word:

| Button | What it does |
| --- | --- |
| **Turn** | It looks the other way, on the same spot. Again: back to exactly where it was |
| **Move** | It is in the hand. A tap on the park puts it down there, turned to the path. A tap on itself lets it be |
| **Take away** | It goes; a ride goes back on the cart. One tap on Undo brings it back |

- **A finger that starts on what is chosen carries it along** at once. A finger that starts anywhere else pushes the park. So nothing ever moves by accident.
- A tap elsewhere lets go of it and does nothing else. Until now a tap picked something up, and the next tap anywhere moved it.
- What was just put down is chosen at once. So Turn is there when it is wanted, without looking for it.
- A stall is touched from its foot to its roof. The friend behind the counter counts as the stall: small fingers land on the friend.
- A long press selects as a tap does, and carries when the finger goes on. The bin that asked for a second tap stays for a tile of path only.
- Flowers, trees, lamps and other small things have Move and Take away: they look the same from every side, so there is nothing to turn. A giant has no buttons. A train keeps its bells. A coaster has Move and Take away; its station follows its track.
- **The buttons stay with the thing,** at most 24 px from its edge or its roof: under it, else pushed sideways along the edge, else beside it, else right above the roof, and over the thing itself before they go far away. On the screen, at least 64 px high, and clear of the strip, Undo, Pip and the buttons at the top right. In the prototype they jump to above the roof at once, which for a carousel is too far.
- **Take away stands apart** from the other two, with half a button of room between, so that a finger on Move does not land on it. It does not ask again. Undo lights up and gives one hop at that moment, stays lit until the next thing is done, and brings it all back, on the same spot and with its path. In calm motion it lights up without the hop.
- **On a phone the row of stalls or rides in the strip closes** when something in the park is chosen with a tap; its tab stays, and one tap opens it. After putting something down the row stays open, because the next one often follows, until Turn, Move or a tap in the park.
- **Keyboard:** Enter chooses what is under the marker, Enter once more takes it into the hand, Delete takes away what is chosen, and `R` turns: what is chosen, and also what is in the hand.

**When somebody is on it.** What was, stays: they finish their round, and nobody is put off. So that the child is not left waiting, **the sun hastens to the moment at which the last one is out**, in about a second and a half, and then goes on as before. With the sun standing still it stands still again there. The same holds for Move. A thing that nobody used yet turns at once.

## 2. Four ways to look

**This changed on 24 December 2026:** the owner asked for all four sides and for turning the view. A ride or stall looks to the south, east, north or west, each a quarter turn on: a true turn, not a mirror image. Turn goes to the next quarter; four times is back. The device makes the pictures of the other sides itself ([view.md](view.md)), so nothing is mirrored and nothing more is baked. Without a wish of the child the park still prefers the ways that show the counter from the front, south and east, when a path lies there.

What follows is the older choice, two ways with a mirror image, and why. Of it the mirrored drawing and the light rows for it fall away, here and in section 4.

A ride or stall looks **to the south** (on the screen down to the left, as all do now) or **to the east** (down to the right). Never away from the child.

- One is the exact mirror image of the other. One picture serves for both, so it takes no memory and no download. Light and shadow are worked out anew, so the sun falls on it from the right side.
- From behind, one sees neither the counter, nor the friend, nor the line, nor who gets on. Those are what the game is about. Four ways would also take 6.8 MB more on the graphics chip, of the 7.5 that are left for the whole game, and 0.8 MB of the download.
- A mirror image turns writing and clocks round. There is no writing on rides. **To look at:** the numbers on the swans and the dial of the Sun Clock. A sign that has to be right gets its own picture (`<kind>@east`), and only that.

Not turned: giants, the coaster (its station lies along x, and the track was drawn from it), trains, and everything of one tile without a front. A bench turns to its path already.

## 3. The place that finds the path

For every place near the finger the park counts, in tiles, and takes the lowest:

| What counts | How much |
| --- | --- |
| How far the middle comes from the finger | its distance |
| Path that would have to grow | 0.25 a tile, at most 1.5 |
| A stall whose path does not lie straight ahead of the counter | 0.6 |
| Another way to look than it had, when it is moved | 0.25 |
| A tree or bush that hides the counter | 0.5 (not in the prototype yet) |

- So near a path it comes against the path and looks at it. Far from any path it comes under the finger, and the path grows.
- **When the child chose the way with Turn, that way is kept** in that move, also when the path lies elsewhere.
- **What stands in the way.** What grows wild makes way, as it does now. What a child put down, a path, rails and a low track never do: a place on them does not count, so it takes the other way to look, or the next place near the finger.
- **Turn, with no room for it there:** it shifts, by two tiles at most. When there is no such place either it stays as it was, sways once, and what is in the way lights up; Pip says that there is no room. In the prototype it can shift five tiles, which looks like a leap.
- `can` and `ask` give the same answer, always. What is lit is what comes.
- Straight in front of the place where people stand at a stall there has to be path or grass, and nothing is put there later. Else two people stand closer than a body.
- **A path that grew by itself goes with what it grew for** (`grew`), as long as nothing else needs it: at once when nobody can have walked on it yet, else on the next morning. What a child drew stays. Taking it away while somebody is still in the yard left them standing there until the evening.

## 4. For who builds it

**The contract.** `face?: 0|1` on `Ride`, `Thing`, `Answer.lot`, the ghost, and in the asks `ride`, `thing` and `move`. Without it: south. In an ask without it: the park chooses. `grew?: Tile[]` on `Ride` and `Thing`. Bit 256 of `how`: mirrored. Turning is `move` to its own middle with the other `face`: one ask, one step of Undo.

**One place knows it:** `src/shared/catalog/facing.js`. `specOf(stay)` gives the facts as they are for the way it looks, with width and height, places, door and exit changed round. Who asks `RIDES[kind].w` for something that stands in the park has a fault; a lint rule or test should find it. The day works in south and changes x and y at the edge (`yard.js`, `stalls.js`), so its rules have no second version.

**Paths.** South: the path is the row under the lot, in at the right, out at the left. East: the column to the right of it, in at the bottom, and **out straight ahead of the exit.** Out at the top corner made people who left meet people who came: 0.16 tile apart, with 0.295 allowed.

**Drawing.** x and y change places: the anchor from the other side, the picture read backwards, sun and lamps with x and y changed for that light, and in a live part the two outer corners of each triangle changed so that the front stays the front. A row of the table of light for each way. Hats and strings of a theme are hung mirrored. **Riding along** shows the whole park in 3D, so it needs the same change in its matrix (RA, RS).

**The save.** Two fields: `d1` for east, `j` with the tiles of `grew`. Not `w`: the trains use that letter, and with it every train was lost on reading.
- An old park reads and writes back the same, letter for letter: 200 of 200. Everything in it looks south.
- **Not solved in the prototype: a new park in an older version.** A tab that was left open, or a device that has not updated, refuses 192 of 200 parks with something turned. So what looks east gets a list with a letter of its own, as the trains did (`core/park/train-save.js`). An older version then does not show those rides, keeps them and writes them back. When it has built over one, that one is left out later, never the park.

**What it costs.** Nothing in memory or download. `can` for a ride takes 0.5 ms and was 0.2; for a stall 0.24 ms.
