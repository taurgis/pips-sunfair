# How should guests and friends behave? What we found

Read and measured on 24 December 2026. The design that came out: [`behaviour.md`](../behaviour.md).

## 1. What other park games do, and what goes wrong
| Game | How guests choose | What players see go wrong | What we take from it |
| --- | --- | --- | --- |
| RollerCoaster Tycoon, OpenRCT2 | They walk about, and are drawn to the most exciting ride | [Crowds at one ride while others stay empty](https://github.com/OpenRCT2/OpenRCT2/discussions/21931); guests who get lost on wide paths and in unfinished corners | Never one "best" ride for all. Every visitor its own book |
| Planet Coaster | Needs and wishes; the crowd flows like water over the paths, a group is one particle ([deep dive](https://www.gamedeveloper.com/audio/game-design-deep-dive-creating-believable-crowds-in-i-planet-coaster-i-)) | Whoever is stuck gets thinner until it walks through the others. Players noticed that [guests go straight for one thing and pass everything else](https://forums.frontier.co.uk/goto/post?id=7665117), and do not know a line is long until they stand there | Our visitors reserve their way, so nobody has to get thinner |
| Planet Coaster 2 | The same, with waiting times | [Wrong waiting times kept guests away from good rides](https://steamcommunity.com/app/2688950/discussions/0/4634860720019780656/) | A visitor sees the line as the child sees it: short, middling, too long |
| Croakwood (makers of Parkitect) | Fixed lists of steps, now plans made of small actions ([devlog 10](https://www.texelraptor.com/blog/croakwood-devlog-10-how-villagers-interact-with-the-world)) | Lists break as soon as something disappears halfway | Every step can be undone; the list of rules is gone through again |
| The Sims | They look after themselves | [They did it better than the player](https://www.pcgamer.com/games/the-sims/will-wright-says-the-original-sims-ai-was-actually-too-good-almost-anything-the-player-did-was-worse-than-the-sims-running-on-autopilot), so the makers let them choose badly now and then | Friends never do the child's work |

Several of these pages were read as a summary only.

## 2. What real parks and crowds do
- **Kinds of visitors differ in tempo.** A model of a real park and GPS tracks give about 0.6, 1.5 and 2.9 attractions an hour for those who paddle, swim or dive ([arXiv 2606.24434](https://arxiv.org/abs/2606.24434)). Ours do 5 to 6 a day, on purpose: a child has to be able to follow one.
- **Waiting rises in the first part of the day and falls later** ([a thesis about a Dutch park](https://studenttheses.universiteitleiden.nl/access/item%3A4297328/view)). Ours does so too, because most come in the morning.
- **55 to 70 of 100 walkers in a street walk in a group,** side by side when there is room, in a V when it gets busy, and the larger the group the slower ([Moussaïd and others, 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2850937/)). In our quarter tiles side by side is not possible. So a family walks one behind the other, which fits animals.
- **People who clean** in a large park [draw](https://disneyparksblog.com/wdw/3-creative-ways-walt-disney-world-custodial-cast-members-add-to-the-magic/) with water, make figures out of leaves and towels. Visitors remember that, not the clean floor. That is why the friends have a tool that is nice to look at.

## 3. What a child can read
- **Sad and afraid are seen best from the posture alone:** 92 of 100 children of 11 to 13 named both, 83 happy, 58 angry. Head up or down helps most (a study with a small robot). So: head and ears down for sad, up for something new. Nobody is angry anyway.
- **A thought bubble is understood from about 3 or 4 years** ([PMC3758439](https://pmc.ncbi.nlm.nih.gov/articles/PMC3758439/)). So a small picture above a head can carry the reason.
- **Showing that you are going to do something makes you look cleverer and easier to follow.** In [a study with animated robots](https://www.wendyju.com/publications/151r-takayama.pdf), people were surer of what they saw when it first looked or paused (5.69 against 5.20 out of 7), and a robot that reacted to the result seemed smarter. So: first look at the new ride, then turn.
- **Children of 5 help less when somebody else is there who could help** ([Plötner and others](https://doi.org/10.1177/0956797615569579)). A friend who walks to a problem would take the child's reason to help away.

## 4. Twelve ways of choosing, measured
Twelve made-up parks (4, 8, 16 and 26 rides, three each), up to 420 visitors. For each way a program solved the park first. "One reason": how often one single thing explains the choice.

| Way of choosing | Happy, of 100 | Waiting (ticks) | Rides nearly empty, of 100 | One reason, of 100 |
| --- | --- | --- | --- | --- |
| The nearest | 4 to 17 | 100 to 125 | 38 to 46 | |
| The most exciting | 43 to 89 | 53 to 70 | 17 to 53 | |
| Anything, by chance | 64 to 88 | 30 to 45 | 0 | |
| Sum of points, seat booked (the sketch) | 86 to 96 | 56 to 63 | 0 to 17 | 22 to 60 |
| Sum of points, real line | 88 to 99 | 36 to 43 | 0 to 10 | 21 to 59 |
| **Rules and a book, real line** | **73 to 98** | **about 44** | **0** | **95 to 100** |
| The same, line seen only from near by | 57 to 90 | 42 to 49 | 0 | 97 to 100 |
| The same, line not seen at all | 43 to 70 | 51 to 60 | 0 to 3 | 98 to 100 |
| The same, exact waiting times | 80 to 95 | 37 to 41 | 0 | 86 to 96 |

- A book of 4, 5 or 7 pages: hardly any difference.
- Two things changed after this table, a bench as an answer to "nothing suits" and stalls with four real places. In the final reference the rules reach 88 to 96.
- **Booking a seat lets others push in:** 32 to 100 times for 100 visitors a day. The real line has none and waiting falls by a third.
- **By chance does well for the park and badly for the child:** they walk twice as far and nobody can say why.

## 5. Dead ends
1. **Arriving at an exact tick,** so that a small jam does not change a day. Everybody waited in front of the same doors. One ride fewer for each visitor and far slower to work out.
2. **Standing still on a path when there is no way.** Somebody else had already reserved that spot. It gave up to 34 collisions in six parks. The rule that a way never ends on a path solved it at once.
3. **A stall where everybody comes and goes at will.** They walked through each other in front of the counter.
4. **Families of four.** They need all four places of a stall.

## 6. For the other Pip games
- "First rule that fits, and that rule is the picture" also suits any figure that does something by itself, such as the animals in the background of a level.
- First look, then move: half a second is enough. It makes every animal look more alive.
