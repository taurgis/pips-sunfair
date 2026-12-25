# Seeing what visitors miss, and that they are happy

The question of the owner, 25 December 2026: an ice cream appears on the bar with the sun, you put down another ice cream stall, and it stays. That is unclear, for children above all. What does the game show, and what would a child of 7 understand?

Status: research and a proposal. **Nothing in the game has changed yet;** the owner chooses first.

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
4. **A stall helps slowly.** The first customer comes after 25 seconds (middle of 40 tries), four or five in the first minute. A new ride makes visitors turn round at once; a new stall does not.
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
4. **Hungry visitors who walk near a new stall turn round at once,** as they do for a new ride. In a trial the first customer then came after 12 seconds instead of 25.
5. **The evening card** shows happy faces with "59 happy visitors", and hearts that fill a way to the cloud. No fraction.
6. **Turning back stays as it is,** also by a tap on a balloon: then those who missed it before get something too.

A balloon that nobody helps stays, does not blink and does not run out. A new one comes only when, after the help, a group misses the same again.

**Also possible:** a heart by the bar that fills during the day (one more thing to look at, close to a score); or marks that stay on the bar for groups only and turn into a heart after help (keeps the diary, and the bar keeps two meanings).

## 5. To check when it is built
- Rule 6 of `CLAUDE.md`: a stall that calls visitors changes nothing before it stands. `npm run clip` and `npm run days` before and after.
- One stall is not much in a park where many want something: beside a balloon in 40 parks, three or more wanted something at the same time again later on in 11, with point 4 in. Look at how often a new balloon comes, and at how many a stall can serve, before the numbers of needs are touched.
- The first day has its own story and its own balloon; it must stay as it is.
- In calm motion the balloon is there without flying, and hearts fade.

**Not known:** no child has seen the old or the new way. For the child test: "You put this stall down. Did it help? How can you see that?"
