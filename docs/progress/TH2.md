# TH2 Chinese New Year and Halloween

Status: done. "Feest" offers Christmas, Chinese New Year and Halloween, for one ride or stall, one area or the whole park. The coordinator
looked at a picture of each by day and in the evening and at a film of the tap, asked for a violet Halloween night and for Pip to wear
nothing on their head at Chinese New Year, and accepted both.

## What differs from Christmas

| | Chinese New Year | Halloween |
| --- | --- | --- |
| Rides and stalls | Red with gold, gold with red | Orange with cream, purple with cream |
| Trees and bushes | Pink blossom, bushes stay green | Orange and gold, rusty bushes |
| Ground | Spring grass, petals along the paths, red kerb | Autumn grass, leaves along the paths, plum kerb |
| Middle of the park | Great blossom tree with lanterns, wish ribbons and mandarin trees | Great laughing pumpkin |
| Visitors, about half | A small lantern in the paw | A pointed hat |
| Pip and the elephant | A lantern on Pip's flagpole, under its knob, and a great one on her tower; nothing on their heads | A hat |
| Falls | Petals | Leaves |
| Rises in the evening | Sky lanterns | Small friendly ghosts |
| Evening | Deep plum | Violet, with the glow of a moon |
| Fireworks | Red, gold, pink, a blossom | Orange, purple, green, a laughing pumpkin |

## The "Done when" lines

As TH1, for each:
- **Without one line in the files of a ride or thing.** True.
- **The day is byte for byte the same.** The test of TH1 (`tests/render/themes/dressing.test.js`). Nothing in `src/core/` changed.
- **At most five drawings more.** One theme on the whole park: none more (14 by day, dressed or not, on the look park). See below for three.
- **At most 1 MB a theme.** Pictures in memory: `theme-lunar` 0.15 MB, `theme-halloween` 0.14 MB (Christmas 0.13 MB). 16 models each.
- **No step over 16 ms at six times slower.** The longest on the tap "whole park" was 8.3 ms (Chinese New Year) and 9.0 ms (Halloween),
  in Chromium with the processor slowed six times.
- **Stripes, paths and needs in grey.** Looked at; a test holds, for every theme, the paths apart from the ground and from their kerb.
  Both feasts needed lighter paths for that.
- **Pictures of one ride, one area and the whole park, by day and in the evening.** Made and shown, not kept in the repository.
- **In calm motion nothing falls** and nothing rises. Looked at; the test of TH1 now runs for every theme.
- **Through no ears and no animal.** `hats.test.js` (hats of Christmas and Halloween against ears), `lanterns.test.js` (the lantern in a
  paw through nothing in every frame that carries one; Pip's never higher than the knob of the flag, which goes under rails, and through
  nothing of Pip however low the flag is).

Of TH2 itself:
- **In grey the three are told apart by shape.** Fir, blossom tree and pumpkin in the middle; bow and star, round lantern, pumpkin on the
  strings; red hat, lantern, pointed hat on visitors.
- **Three themes at once stay in the budget of memory.** Look park at 1024x768 in Chromium (graphics in software), with one area
  Christmas, one Chinese New Year and every third ride Halloween: 48.37 MB against 47.85 MB with no theme (limit 100, phone 70). Drawings
  then go from 14 to 20 by day and from 17 to 21 in the evening (limit 80): more than the five of one theme.
- **The list for somebody who celebrates Chinese New Year:** below.

## The lines of docs/lessons.md

- A theme lives in its own files, and no ride knows of it: yes. Both feasts are data, models and words. A feast without snow and a feast
  with lanterns needed code of the themes, the painter and the fireworks (see below), none in a ride.

## What somebody who celebrates Chinese New Year should look at

Please look at these before the game goes live. They are what we believe, from what we read, and nobody who celebrates it has seen them.

1. The name: "Chinees Nieuwjaar", "Chinese New Year". Not Tet or Seollal, which look different.
2. Red and gold everywhere, and no white decoration added. The park's own white things (swans, clouds, the snow area) stay white. Is that
   right?
3. Lanterns: visitors carry a small red one, Pip has one on their flagpole, a great one hangs on the elephant's tower, strings of small ones
   run along the roofs, one stands on a curved pole. Is there a moment or a shape that is wrong?
4. **Sky lanterns rise in the evening.** They belong to the Lantern Festival, which ends the New Year period. May they stay, or should they
   go?
5. Mandarin trees in red pots with two red packets.
6. Pink blossom on the trees, as plum and peach blossom.
7. The great blossom tree in the middle: lanterns, red ribbons with no writing, mandarin trees round it.
8. Pink petals and small red bits of paper along the paths, on the ground.
9. Fireworks in red, gold and pink that open into a blossom.
10. No characters, no animal of the year, nobody wears anything on their head or a costume.

Read: [decorations and their meaning](https://thehoneycombers.com/hong-kong/chinese-new-year-decorations-symbolism/),
[decorations](https://www.chinahighlights.com/travelguide/festivals/new-year-decoration.htm),
[UNESCO on the Spring Festival](https://ich.unesco.org/en/RL/spring-festival-social-practices-of-the-chinese-people-in-celebration-of-their-traditional-new-year-02126),
[white and red](https://www.scmp.com/magazines/post-magazine/short-reads/article/3168933/how-colours-chinese-culture-can-still-strike),
[sky lanterns](https://en.wikipedia.org/wiki/Pingxi_Sky_Lantern_Festival).

## What TH3 (the ride along) needs from these models

- **The shapes** of every piece are in the sets `theme-<name>` (`<name>-<piece>.shape.bin`), baked with the pictures. Their colours are
  roles `roof1` and `trim` plus lamp colours, so they take the row `landRow(t)` (`shared/themes/`): the colours of the first row of what is
  built, with no snow.
- **Colour rows,** seven a theme from 200 (`ROW` in `shared/themes/index.js`): built (two, lot by lot), trees (two), plant, bed, land.
- **Strings** from `cord`, `light0` to `light2` and `hang`, as `dress.js` hangs them; `theme.string` says how far apart.
- **Heads.** `theme.wear` is `'hat'` or `'lantern'`. With `'lantern'` no rider and no Pip wears anything: a ride then dresses no head. With
  `'hat'`, riders wear `hat` at the head of the shape (`hats.js`), Pip wears `pip`.
- **Not in any model:** petals and leaves on the ground (`lies` in `land-shader.js`), what falls, sky lanterns, ghosts and the moon
  (`effect-shaders.js`). The ride has to draw its own. The light of the evening and of a lamp are `tint.dusk` and `pool` of the theme.

## What I did not check

- An iPad or a real phone, frames per second, a child. A screen of 375x667 was looked at.
- Pip's hat against the rails of a coaster: he wears none while he walks low, but with a rail only just over his ears the hat could
  touch it (TH1's hats as well).
- The lantern in a paw against a neighbour: `npm run clip` does not know of it. It reaches at most 0.265 tiles from whoever holds it, and
  visitors stand 0.34 apart. Moles carry none: their paws are too near the ground.
- The 3D ride has neither feast yet (TH3), and no feast has voices of its own yet (TH3).
- The other fourteen languages do not exist yet; the two words are in `nl` and `en`.
- Somebody who celebrates Chinese New Year has not looked at it.

## Seen, not mine

**GL: with many rides in view, the last ones lose their moving parts, and Pip the flag.** The small picture of what is drawn live is at
most 1024 rows (`HIGHEST` in `render/gl/live.js`). The look park at 1024x768 and zoom 1, with a train, needs 1027 to 1109 rows for 19 to
20 rides, with or without a feast; whatever does not fit is not drawn. With 4096 the flag is there.

## Changes in files of others

Made here, small, because a feast without snow or with lanterns could not be done in pieces, rows and numbers only:
- **TH1** (`src/render/themes/`, `shared/themes/christmas.js` and `index.js`, their tests, `tests/app/dressing.test.js`): seven rows a
  theme instead of five, snow only where a theme says so, `wear`, the lantern in the paw, on Pip's pole and on the elephant's tower.
  `TH1.md` still says 200 to 214: it is 200 to 220.
- **GL** (`render/gl/land-shader.js`, `effect-shaders.js`, `passes.js`): petals and leaves along dressed paths, what rises, the moon, the
  colour of lamp light from the theme.
- **WE** (`render/sky/fireworks.js`, `fireworks-look.js`): the blossom and the pumpkin in `FEAST_SHAPES`, colours of a shape and of the
  middle of a burst.
- **A0** (`contracts/picture.js`): two small commits of their own.

## For the other Pip games

A dressing for a feast is mostly rows of a palette and a few small pieces; take what the people who celebrate it put up themselves.
