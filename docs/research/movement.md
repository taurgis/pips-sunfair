# How rides and animals really move

Read on 24 December 2026. The sizes and seconds of each ride are in its sheet in [`../rides/`](../rides/README.md), which leads. Here is what more than one package needs.

## Rides
| Ride | What was found |
| --- | --- |
| Carousel | At most 5 to 6.5 rounds a minute, counterclockwise. Jumping horses hang from a crank above, so neighbours are never high together |
| Wheel | 2.5 to 3 rounds a minute. A gondola stays upright by its own weight, lags on starting and swings out |
| Swing boat (version 2) | Its centre of mass hangs about 14 m below the axle, and the wheel below only pushes within 30 degrees of the lowest point ([physics of the ride](https://phys23p.sl.psu.edu/~mrg3/interactives/EJSS_mrg/ejss_model_gallis_PirateShip/PirateShip/PirateShipRide_Intro.xhtml)). A large swing takes longer: 9.8 s becomes 13.2 s at 120 degrees ([measured](https://doi.org/10.1088/1361-6552/aac3cb)). So it builds up in a few swings, hangs still at the turn and dies away |
| Family coaster | Slow and even up the chain, nearly still over the top, then faster. Speed follows from height |
| Giraffe slide | Sit with the legs forward on a mat, go faster lower down and lean into the bend. Whoever comes next waits until the one before is well down |

The owner found motion too fast in earlier games: tipping, sliding and falling became 1.7 times as slow and were then approved. Start calm.

## Animals
- **Pip** is a fox: [fox-motion.md](fox-motion.md).
- Four kinds of visitors in our 3D trial each walk in their own way: a hedgehog takes short steps, a rabbit springs, a duck waddles, a mouse trips. Waddling saves energy and comes from short legs and wide hips ([Scientific American](https://www.scientificamerican.com/article/why-penguins-waddle-2000-12-26/)). Steps and speed: [PMC1628350](https://pmc.ncbi.nlm.nih.gov/articles/PMC1628350/), [PMC7990735](https://pmc.ncbi.nlm.nih.gov/articles/PMC7990735/), [PMC2978950](https://pmc.ncbi.nlm.nih.gov/articles/PMC2978950/).
- **The step follows from the ground covered, not from the time.** Then feet do not slide.
- **Penguin** (in the game: rocks from foot to foot, head held level, flippers a little out). A waddle is a pendulum that swings from side to side, and by it up to 80% of the energy of a step is won back ([Griffin and Kram](https://www.nature.com/articles/35050167), [the university's account](https://newsarchive.berkeley.edu/news/media/releases/2000/12/20_wadl.html)). That the head stays level is the game's choice (plan.md, V2); neither says anything about it.
- **Mole** (a heavy trot). Diagonal legs come down together, each foot is down 0.56 of a stride, the body bends little from side to side ([the gait study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6832175)). The game keeps all three; upright, the hands go with the other foot.
- **Hedgehog** (short stiff-legged steps). At a slow pace it sets one foot after another and carries its body over its legs like a pendulum ([abstract](https://sicb.org/?p=28291)). So it is highest in the middle of a step and leans over the leg that carries it.
- **Mouse** (quick little steps with a bounce). Mice go faster mostly by longer strides in a bound, with several strides a second ([running study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4687864), in a wheel, no walk seen); a wood mouse bounces ([Burrow's notes](https://github.com/taurgis/pips-burrow/blob/develop/docs/research/animals.md)). Upright steps and the bounce in each are the game's choice.
- All six cover the same ground in a tick. Their rhythm differs by the length of a round (`WALK` in `src/render/crowd/looks.js`): at park speed about 3.5 rounds a second for a mouse, 2.5 for a mole, 1.7 hops for a rabbit.
- Ducklings walk exactly where their mother walked, a few steps later. Children hold a hand. (For families, version 2.)
- Giraffes stand and watch for long stretches, turn head and neck slowly after what moves, blink and twitch their ears. The eyes are large and dark with long lashes ([Nature Institute](https://www.natureinstitute.org/article/craig-holdrege/the-giraffe-in-its-world), [San Diego Zoo library](https://ielc.libguides.com/sdzg/factsheets/giraffes/behavior)).
- Elephants: how they sleep and yawn, [PMC5328991](https://pmc.ncbi.nlm.nih.gov/articles/PMC5328991). They never jump: a foot is always on the ground.
- More about rabbits, hedgehogs, moles, mice and ducks, with sources: [`docs/research/animals.md` of Pip's Burrow](https://github.com/taurgis/pips-burrow/blob/develop/docs/research/animals.md). There they walk on four legs. Here they walk upright, so take the rhythm, ears, tail and head from it.

## Light and wet
- The golden hour is warm and low, the blue hour cool ([PhotoPills](https://www.photopills.com/articles/understanding-golden-hour-blue-hour-and-twilights)).
- Wet things are darker and shine at the edge ([fxguide](https://www.fxguide.com/?p=43362)).
