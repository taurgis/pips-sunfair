# Seeing what visitors miss, and that they are happy

The question of the owner, 25 December 2026: an ice cream appears on the bar with the sun, you put down another ice cream stall, and it stays. That is unclear, for children above all. What does the game show, and what would a child of 7 understand?

Status: the owner chose section 4, "the happy balloon", on 25 December 2026. **It is built** (package HB, [plan.md](../plan.md)). Sections 1 to 6 are what was found before that; section 7 says what the building added and where it differs.

## 1. What the ice cream on the bar means now

Not a fault: it does what it was made for. A mark says "in this part of the day somebody missed this" (`cluster` in `ui/play/arc.js`, `drawSun` in `app/game.js`). The bar is a diary, and a child reads it as a list of what is wrong now.

Played in the browser at 375x667 and 1024x768, day 2, four rides, one ice cream stall, a second one put beside the largest balloon at about 13:45:

| What the child does | Marks on the tablet | Balloons |
| --- | --- | --- |
| Looks, before it helps | 3 ice creams | 11, 10 and 9 |
| Puts down the stall | 3 ice creams | 9, 8 and 8 |
| Lets the sun go on for a minute, and for another one | 4 ice creams, then 5 | 9, 8 and 8 |
| Turns the sun back to before the first mark | 3 ice creams, now ahead of the sun | none |
| Then on to 15:00 | 4 ice creams | 7, 6 and 6 |

Five reasons why it does not go away:
1. **What was, stays.** A stall that comes at 13:45 changes nothing before 13:45, so the marks before it stay. Only turning the sun back can take them away, and nothing says so.
2. **One visitor is enough for a mark.** A balloon asks for a group (four, or one in sixty), a mark does not. In 24 parks that a patient program had solved, 171 marks were left; for 87 of them no balloon of that kind was on the screen.
3. **The number in a balloon is of the whole day,** also of the hours to come. Near a balloon with 20 or more only about 2 visitors want something at that moment.
4. **A stall helps slowly.** In small parks (24 tries) the first ice cream is in a paw after 52 seconds (the middle one). Mostly that is the friend who sells: he walks in from the gate, 32 seconds in the middle of 40 other tries. Visitors do not look up either: a new ride makes them turn round at once, a new stall does not.
5. **The same picture has three meanings:** on the bar (it was missed then), in a balloon (missed here today) and over a head (this one wants it now).

## 2. What the game shows of being happy

| Where | What | What a child misses |
| --- | --- | --- |
| Over a head | Only what is missing. The day knows who is glad after a stall, a ride or a train (`glad`), and it is never drawn | There is a sign for "wants" and none for "got it" |
| At a stall | Eating, with the ice cream in the paw | Small, and far from the balloon that was tapped |
| Balloon | A picture and a number | It does not react when help comes |
| Day one | The ring, and an ice cream with a smile over the rabbit (`coach-glad.js`) | It works, and is there once |
| Evening | "68/93" and "+229" | A fraction and a sum, long after what caused them |

## 3. What is known about children

| Source | What it says | What we take |
| --- | --- | --- |
| [Schlottmann 1999](https://www.ucl.ac.uk/brain-sciences/sites/brain_sciences/files/13_1999_DevPsy.pdf), 5 to 10 years | With about 3 seconds between cause and effect, children of 5 and 7 took what happened just before the effect for the cause, also when they had seen the slow mechanism | Something must happen within a second of putting down, and also while the sun stands still |
| [Rafetseder and others 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3582172), 5 years to adults | "What if it had been otherwise" in its hard form: 18% right at 5 to 6, 53% at 7 to 10, 95% for adults | Turning back may be a bonus, never the only way to see that help worked |
| [Rankin and McCormack 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3647108), 3 and 4 years | Already at 4 most know that a cause comes first | A mark in the past that a later stall should mend goes against that |
| [Fletcher-Watson and others](https://durham-repository.worktribe.com/output/1570654/the-development-of-change-blindness-childrens-attentional-priorities-whilst-viewing-naturalistic-scenes), 6 to 12 years | Younger ones find a change in a picture later and less often | One change at a time, where the child is looking, with movement |
| [Nielsen Norman Group, change blindness](https://www.nngroup.com/articles/change-blindness-definition/) | Use animation, keep it near where somebody looks, not several at once | The balloon itself answers, not the bar at the top |
| [Chiasson and Gutwin 2005](https://chorus.scs.carleton.ca/wp-content/papercite-data/pdf/chiasson2005design-tr.pdf) | Children need immediate feedback; pictures instead of text | No fraction, no number that has to be compared |
| [Drawn faces, 138 preschool children](https://pubmed.ncbi.nlm.nih.gov/8976595/) | They read feelings from simple drawings better than from photos | A heart or a smile is enough |
| [Planet Coaster, guests](https://planetcoaster.com/player-guides/guests) | Needs in percentages and colours, thoughts as text, in panels | Not for a child who does not read |

Read through a summary of each page, not every paper in full.

## 4. The proposal: the happy balloon

1. **The bar is only the sun:** morning, evening, and the shower on a rainy day. No marks.
2. **A balloon answers at once.** Put down what helps, near it, and within a second it flies to what you put there and turns pink. When the first visitor has got something there, it bursts into hearts. It says a picture, no number.
3. **Who gets what they wanted has a small heart** over the head for a few seconds, at most eight on the screen.
4. **Hungry visitors who walk near a new stall turn round at once,** as they do for a new ride, and the friend who sells is there from the start (section 5).
5. **The evening card** shows happy faces with "59 happy visitors", and hearts that fill a way to the cloud. No fraction.
6. **Turning back stays as it is,** also by a tap on a balloon: then those who missed it before get something too.

A balloon that nobody helps stays, does not blink and does not run out. A new one comes only when, after the help, a group misses the same again.

**Also possible:** a heart by the bar that fills during the day (one more thing to look at, close to a score); or marks that stay on the bar for groups only and turn into a heart after help (keeps the diary, and the bar keeps two meanings).

## 5. Three things that hold for every choice
Tried in a copy of the game, thrown away since. Tries: 24 in small parks of day 2 to 4 (3 to 5 rides, about 76 visitors), 40 in parks of 4 to 10 rides without any stall.

### Hearts within two seconds, and true ones
| When | What a child sees |
| --- | --- |
| 1 second | The balloon has flown to the stall and is pink |
| 1 to 2 seconds | The first visitors who will come look up, one after the other, with a heart over the head, and turn round |
| 14 to 19 seconds (the middle ones) | The first has the ice cream in the paw: a heart, and the balloon bursts into hearts |

- **The first hearts are not a promise that may break.** The whole day is worked out, so the game knows who gets something at this stall within a minute. Only they have a heart.
- **The friend stands in a new stall from the start,** as in the morning: he comes up from behind the counter. Alone this brings the first ice cream from 43 to 22 seconds in the large parks.
- **Those who want it now and walk within 80 steps turn round,** the nearest first: from 22 to 14 seconds. In the small parks the friend alone brings it from 52 to 46, and both together to 19. Calling once, when the stall opens, does as much as calling for a minute.
- **The heart comes when the ice cream is in the paw,** not when somebody leaves the counter.
- **Fair:** nobody is taken out of a line, nobody loses a place at the counter, and who does not want anything walks on. In the small parks 809 things were missed after that moment without the stall, 657 with it as it works now, 676 with this; happy visitors 676, 766 and 762. So the stall helps about as many as now, only sooner.
- **Not chosen:** calling visitors who would want it only later (hardly sooner: the middle stays at 14 seconds), and running. Running can save about four seconds, but the way over the paths reckons with one quarter tile a tick, and "nobody walks through anybody" rests on that. The hearts of the first two seconds make it needless.

### When the sun stands still
The same first two seconds: the balloon flies, turns pink, and those who will come have a heart. Balloon and hearts run on the clock of the screen, not on that of the day. Nobody in the park moves, so nothing pretends that the sun goes on. The balloon stays pink over the stall, and the button that lets the sun go on hops once. When the sun goes on, they come.

### When one stall is not enough
| Case | What a child sees |
| --- | --- |
| The stall is too far, or cannot be reached: the day has nobody from this balloon there within a minute | The balloon stays where it is, white, and hops once in its place: "here". No heart, no sad sound, no text that says it is wrong |
| The stall helps some, and more come than it can serve | Who gets something has a heart, the balloon bursts. Who still waits keeps the small picture over the head |
| At least a minute later four or more want it at the same time, and nobody will serve them within a minute | A new white balloon rises over them, where they stand. A second stall can take that one too |

- Helped within a minute was somebody at the balloon in 40 of 40 tries with the stall beside it, 35 at 6 tiles, 30 at 10, 26 at 14, 22 at 18. So the day decides, not a circle on the ground. In the small parks 20 of 24.
- **A new balloon will come often:** in 17 of 24 small parks and in all 40 without other stalls, mostly soon after that minute, because five or more want the same at once and a stall serves about five a minute. With two stalls: 11 of 24. The pause of a minute and the new place make it a new wish, not a failure. When this is built, look first at how many a stall can serve; only then at the numbers of needs.
- As soon as somebody has a stall in the hand, the balloons it is for sway. That says who wants this, and promises nothing.
- Two balloons that fly to the same stall become one.

## 6. To check when it is built
- Rule 6 of `CLAUDE.md`. In the trial nobody was anywhere else, or in another mood, up to the moment of building (64 tries, every fifth tick). `npm run clip` and `npm run days` before and after.
- That the friend who comes up behind the counter looks like an animal that gets up, and leaves as he does now.
- The first day has its own story and its own balloon; it must stay as it is.
- In calm motion the balloon is there without flying, and hearts fade.

## 7. As built

**First, how many a stall can serve.** Two things held it back: only one body at a time could move in front of the counter, and a turn took 14 ticks. Now two may walk there at once when they stay clear of each other all the way, and a turn takes 10. With the friend behind the counter and the call, in 24 tries in small parks and 24 in large ones without other stalls (three quarters of the tries are faster than the last number):

| | Small, before | Small, now | Large, before | Large, now |
| --- | --- | --- | --- | --- |
| The first leaves with an ice cream, seconds | 49, 58, 88 | 15, 19, 24 | 44, 57, 61 | 15, 21, 26 |
| Served in the first minute, and in the second | 1 and 4 | 4 and 4 | 1 and 6 | 6 and 6 |
| Ticks at the stall, with walking in and out | 25 | 17 | 27 | 19 |
| Things missed after the stall came, of those without it | 657 of 809 | 578 of 734 | 3572 of 3667 | 3609 of 3667 |
| Four or more miss the same there later | 6 of 24 | 4 of 24 | 23 of 24 | 20 of 24 |

- In a small park one stall is nearly always enough. **In a large park without any other stall it is not,** and no stall could be: everybody there wants the same. A new balloon comes back after about a minute and a half, and the film shows it with a second stall.
- The balloon finds somebody to help within a minute in 23 of 24 small parks and 30 of 32 large ones.
- **Nobody walks through anybody:** `npm run clip` with all of this, 995 days and 174,027 visitors, found nothing on any line.

**What differs from section 4 and 5**
- A new balloon comes up when a whole group has missed the same from a minute after the stall on, so at its fourth visitor and not at its first.
- The hearts of the first seconds are for the first three who will be served, not for all: eight hearts at once hid the visitors.
- Two balloons that go to the same stall become one, and it bursts once.
- A tap on a pink balloon lets the sun go on.
- From 19:00 no white balloon hangs. A stall put down beside one helped in 17 of 17 tries at 16:00, 11 at 18:00, 3 at 19:00 and none at 19:30.
- Hearts are also for who had a ride they were glad of, at most four of the eight.
- On the evening card the bar of hearts starts where it stood this morning and fills up to now.
- The trial said that nobody was anywhere else up to the moment of building. That holds: the friend and the call are there from the tick after it, and the tests of rule 6 are unchanged.

**Not known:** no child has seen the old or the new way. For the child test: "You put this stall down. Did it help? How can you see that?"
