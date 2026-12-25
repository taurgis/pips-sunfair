# Pip's Sunfair

Run a fun fair on an island, and turn the sun back when somebody was not happy.

A game for children of about 7. Put rides, stalls and trees on the island, and animals come to visit. When some of them are hungry or too hot, turn the sun back to just before that moment, put something down, and watch the rest of the day go another way. The clouds over the island hide giants who are fast asleep. Draw a coaster with one stroke of your finger and ride along through your own park. No money, no luck, nothing to lose, no ads, no tracking, no accounts.

![Four phone screens: the start screen with Pip as the sun, and the park in the morning, at noon and in the evening](docs/pictures/screens.jpg)

**Status:** being built. [What is online](https://taurgis.github.io/pips-sunfair/) is the game as far as it is now, with the first island to play. [The plan](docs/plan.md) says what comes when.

| Document | What it answers |
| --- | --- |
| [docs/plan.md](docs/plan.md) | The work packages, their order, who owns which file and what "done" means |
| [docs/design.md](docs/design.md) | What the game is: the day, building, visitors, areas, giants, screens |
| [docs/onboarding.md](docs/onboarding.md) | The first seven days, what Pip says and when he helps |
| [docs/rides/](docs/rides/README.md) | Each ride: the real one, and what we take from it |
| [docs/architecture.md](docs/architecture.md) | How the code is split, the budgets, and the contracts between the parts |
| [docs/behaviour.md](docs/behaviour.md) | How visitors and friends choose, wait and walk |
| [docs/themes.md](docs/themes.md) | Rides, areas and the whole park dressed for a feast |
| [docs/turning.md](docs/turning.md) | Turning and moving what stands there, and a place that finds the path |
| [docs/view.md](docs/view.md) | Turning the view in quarters, and rides and stalls that look to four sides |
| [docs/loops.md](docs/loops.md) | Loopings and other pieces of real coasters in the line of a child |
| [docs/screen.md](docs/screen.md) | The calmer play screen: what stands on it at each moment, and in which steps it is built |
| [docs/lasting.md](docs/lasting.md) | What keeps the game good after the first weeks |
| [docs/lessons.md](docs/lessons.md) | What the earlier Pip games taught us, as requirements |
| [docs/research/](docs/research/) | Sources, measurements and what is still unproven |
| [docs/reference/](docs/reference/README.md) | The sketch, the day in order of time, the tunes |

```bash
npm install && npm run dev   # the game, on this machine
npm run quick                # lint, types, dead code and the tests of what changed
npm run verify               # all of those, all tests, the build and its checks
npm run e2e                  # the game in a real browser
npm run images               # the icons, the launch images, the name and the pictures of the game (tools/brand/)
```

## Credits

The 3D models, pictures, icons and sound effects are made by the game's own code and tools. The tunes of the music themes come from tracks generated with Google Flow Music (AI). They were arranged for this game with software and by AI. Only the Moonflower's own little waltz was written by an AI (Claude) without a track. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings. Parts of the code come from [Pip's Burrow](https://github.com/taurgis/pips-burrow), [Pip's Penguins](https://github.com/taurgis/pips-penguins), [Pip's Starfish](https://github.com/taurgis/pips-starfish), [Pip's Fireflies](https://github.com/taurgis/pips-fireflies), [Pip's Wind-Ups](https://github.com/taurgis/pips-wind-ups) and [Pip's Pocket Forts](https://github.com/taurgis/pips-pocket-forts), by the same author.

## Licence

The code is released under the [MIT License](LICENSE). The name "Pip's Sunfair" is not covered by that licence; please give a fork its own name.
