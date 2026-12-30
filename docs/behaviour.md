# How guests and friends behave

This document says how visitors, regular guests and Pip's friends decide, wait, walk and show what they feel. Version 1 is built ([progress/BH.md](progress/BH.md) says what of it is not). The first measurements are of the reference in [`reference/behaviour/`](reference/behaviour/README.md), which is small, runs in Node and passes every test in section 9. Why these rules and not others: [`research/behaviour.md`](research/behaviour.md).

**In one paragraph.** Everybody follows a short list of rules in a fixed order. The first rule that gives something is what happens, and that rule is the picture above the head. Nobody books a seat: a visitor gets a place in a real line, and first come is first on. Nobody ever holds a way that ends on a path, so nobody is ever stuck and nobody walks through anybody. Friends keep the park tidy and cheerful, and never solve what the child can solve.

## 1. What a child must be able to see
1. **What does this one want?** One small picture, always true, because it is the rule itself.
2. **Where is it going?** To the thing in that picture, by the short way.
3. **Did what I did help?** Somebody reacts at once: the nearest ones turn round for a new ride.
4. **Who is this?** Mice are careful, ducks dare anything. Exceptions are regular guests, who wear something of their own.

If a behaviour cannot be seen in one of these four ways, it is left out.

## 2. How a visitor chooses
The list is gone through at each decision. A decision falls when somebody comes out of a ride, stands at a stall, gets up from a bench, or strolls, and when a ride opens near somebody who walks.

| | Rule | `why` | Picture |
| --- | --- | --- | --- |
| 0 | Only a regular guest: its wish of today, when the moment is there and the place exists | `wish` | A thought with a picture of the wish |
| 1 | Toilet, then food, then drink: what is wanted and is within 110 steps. It tries the five nearest stalls | `toilet`, `food`, `drink` | Toilet, ice cream, drop |
| 2 | A ride that came after this visitor, in sight (60 steps), not too wild. 6 of 10 are curious enough | `new` | A star |
| 2b | From tick 1000: the Moonflower, also once more, for the last round of the evening | `book`, `room`, `again` | That ride |
| 3 | The next page of its book: the nearest one with a line that is not too long | `book` | That ride |
| 4 | Another ride it dares that it has not been on, or once more what it liked very much | `room`, `again` | That ride, with a heart for `again` |
| 5 | Nothing suits. A bench within 50 steps: sit and look for 30 ticks | `look` | An eye |
| 6 | Otherwise a stroll to a place with a view, ready to change its mind at every step | `look` | An eye |
| 7 | The end of its day | `home` | A small gate |

- **The Sun Clock calls on the hour.** Who walks within 7 tiles of it, and is not on the way to a stall, stands 20 ticks to look up.
- **The book.** Five rides that it likes best of those it finds on arrival. Four or seven pages make no difference. Liking comes from a fixed number for each visitor and ride, less what the ride is too wild or too calm.
- **The line is seen in three steps:** short (under 65 ticks of waiting), middling, too long (over 110). A middling line counts as 45 steps of extra walking. Too long, or a yard that is full, is not joined. What a visitor sees is what the child sees; nobody works with exact waiting times.
- **Everybody knows the whole park.** Visitors who only saw lines near them were turned away 3 to 23 times per 100, and more waited too long. That looks silly and a child cannot help it.
- **Rules, no sum of points.** A sum gives a few more happy visitors, but only 21 to 59 of 100 choices have one clear reason. With rules it is 95 to 100.

### Numbers
All in `rules.js`. 100 ticks is an hour in the park, 1.7 ticks a second on the screen; a step is a quarter tile and takes one tick.

| Name | Value | | Name | Value |
| --- | --- | --- | --- | --- |
| Pages in a book | 5 | | At a stall | 6 ticks |
| Dares above its own nerve | 0.9 | | On a bench | 30 ticks |
| Short, too long | 65, 110 ticks | | Waiting becomes `waiting` | 130 ticks |
| Sees something new | 60 steps | | Decides before the end of a stroll | 12 ticks |
| Is curious | 0.6 | | Tries again when no way is free | 6 ticks |
| Walks for a stall | 110 steps | | Thinks of it before it is missed | 130 ticks |
| Stalls tried for one need | 5 | | Ticks tried for a way to a stall | 35, elsewhere 12 |

**The first day keeps the older numbers,** because its story rests on them: 40 steps, 40 ticks, 2 stalls, 12 ticks, and 10 ticks at a stall.

Why so long: with 40 steps and 40 ticks a park that a child had solved was still happy in only 46 to 76 of 100. Most who were counted as missing something were in a line or on a ride when the 40 ticks ran out, and then found no free way to the stall at once.

### Helping shows
With 80 steps, 100 ticks, 10 ticks at a stall and 17 new visitors for every ride, what a child put down hardly showed from day 6 on: 28 to 53 of 100 were happy in the evening of its second week, and the help of a day added 5 of 100. The first day kept every one of its numbers. What changed after it:

| | Before | Now |
| --- | --- | --- |
| New visitors for each ride | 17 | 17 for the first twelve, 9 for every one after them. On the free island 17 |
| At a stall | 10 ticks | 6 ticks |
| Walks for a stall, thinks of it, stalls tried, ticks tried | 80, 100, 4, 30 | 110, 130, 5, 35 |
| Shelter, parasol, bandstand reach (tiles) | 3, 2, 2 | 5, 3, 4 |
| A balloon in a park of more than 40 | 4, or one in 60 | 4 |

`npm run days -- weeks`, the child that helps, happy of 100 in the evening:

| Day | 3 | 4 | 5 | 6, warm | 7 | 8, rain | 9 | 10, warm | 11 | 12, rain | 13 | 14, warm |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Before | 58 | 44 | 49 | 28 | 34 | 28 | 43 | 34 | 49 | 39 | 53 | 38 |
| Now | 70 | 67 | 81 | 56 | 73 | 55 | 70 | 54 | 76 | 63 | 73 | 53 |

The help of a day now adds 8 of 100 on average from day 6 to day 14, and a balloon hangs on 57 of 59 mornings.

A patient program chose these, not a child. What it does not tell: whether a child of seven sees the difference.

## 3. Needs: three steps
1. **Thinks of it.** From the tick that it is hungry. Posture `want` (or `wiggle`), no balloon. It goes to a stall as soon as rule 1 can.
2. **Misses it.** After 130 ticks (the first day: 40) without setting off for a stall. The balloon of this place counts it. Once a day for each need.
3. **Lets it go.** After 260 ticks. Then the day goes on as usual. Nobody goes home for it and nobody is angry.

| Need | When | Takes it away |
| --- | --- | --- |
| Hungry | Once, 130 to 430 ticks after coming | Food. Then paper for 26 to 56 ticks |
| Thirsty | Once, 90 to 420 ticks after coming. On a warm day again 330 after each drink | Drink. 45 of 100 need a toilet 110 to 170 ticks later |
| Toilet | After drinking | Toilet |
| Paper | After eating | A bin within 4 tiles of its way. Else it falls, and that counts |
| Hot | Warm day, more than 75 ticks in line in the sun between 450 and 800, no drink in the last 150 | Shade over the line |
| Wet | In a line when the rain comes, no umbrella. Ducks and penguins like it | A roof |
| Waiting | 130 ticks in one line, or twice nothing to choose | Another ride. A bench helps with nothing to choose |

**Balloons** (`balloons.js`, `answer.js`): a group counts from 4 visitors: fewer than that are often only moved there by what was done elsewhere (section 8). In a park of up to 40 visitors one is enough, and on the first day three.

**A balloon that was helped.** The finished day is asked who of this group has something at a thing put down since, within 100 ticks. Is there somebody, then the balloon belongs to that thing until the first has it. Shade, a roof, a bin or a bench help who is within reach, after 5 ticks. Who misses the same more than 100 ticks after the thing was put down makes a new group, and its balloon comes up when there are enough of them.

## 4. Characters
| Animal | Nerve, 0 to 2.4 | What a child notices |
| --- | --- | --- |
| Mouse | 0.3 | Carousel, cups. Looks at the wild ones from a distance |
| Mole | 0.7 | Calm, stays near |
| Hedgehog | 0.9 | In between |
| Rabbit | 1.2 | Nearly everything |
| Penguin | 1.7 | Likes speed, likes puddles |
| Duck | 2.2 | Everything, wildest first |

Each visitor lies at most 0.45 from the middle of its kind. So a park of only calm rides has bored ducks, and a child can find out why.

**Families (version 2)** of two or three, about one party in four. They walk one behind the other, as ducklings do; a quarter tile holds one body. They are one party in the rules: one book, one decision, one round of the ride. They need two things of their own: they walk 20 steps further for a stall and wait 20 ticks longer before missing it, and they try three stalls. Without that, families were happy in 46 to 64 of 100 against 80 to 91 alone. **No families of four:** four places at a stall are then all needed at once. A family does not stand still on a path; it goes round the small roundabout.

**Regular guests.** Visitors like everybody, with a kind, a nerve and clothes of their own, who stay until evening, plus rule 0. Three in version 1: the shy rabbit, the mouse in the raincoat and the old mole, three wishes each, one after the other. `DayInput.guests` says who comes today and with which wish (`rabbit-0`). Rule 0 is in `core/day/guests.js`, the checks are in `core/wishes/`.

- At the gate each waves, then thinks of its wish: a cloud with a picture over its head, no words to read.
- Before a moment (noon, the lamps, the fireworks) it starts no ride that would still hold it then. The rabbit keeps away from a ride that her wish is about until the moment is there. The mouse goes by way of puddles in a shower.
- With nothing else to do it joins a line or takes a seat, so that it does not go home early.
- Whether a wish came true is read from the finished day: which ride, which bench, when, in the shade or not. Nothing is kept beside it. It counts from the next morning.
- **Measured** in 20 parks as a child might have them (`tests/core/wishes/`): a program grants each of the nine wishes in 20 of 20, with at most seven changes. By itself: the mouse's puddles in 5, the mole's noon by the pond in 4, his fireworks in 5, the other six in none. The mole gets his shade with up to five parasols around a bench by the gate.

## 5. The line
- A yard in front of each ride. Way in at one end of the front, way out at the other. Behind the front runs a strip of path as wide as the lot, so that who comes and who goes never meet. A yard holds at least one and a half rounds.
- A place in the line is taken when somebody **chooses** the ride. The place itself is the end of the line on arrival.
- **The ride is an event.** At each round it takes the first ones whose turn it is, up to its seats. A family that does not fit waits, and nobody goes past it.
- **The line moves up like a real one:** the front one starts, the next follows a quarter tick later, at half walking pace, along the line. Who comes while it moves stands behind the last one, then follows. Those who board still count as places until the line has moved.
- Places are 0.39 apart, in a row and from row to row: a standing animal is up to 0.38 deep. A body on the way is 0.30.
- Out by the other door, one a tick. Who cannot get onto the path yet stays inside a little longer.
- **A stall** has four places in front of it, the back two 0.39 behind the front two. They come and go up the middle, two at once when they stay clear of each other all the way, looked at four times a tick. A place stays taken until its visitor has a way on; it chooses that while eating.

## 6. Walking: the one rule that keeps it moving
**Nobody ever holds a way that ends on a path.** It ends in a yard, at a stall, on a bench or at the gate.
- Who goes somewhere holds every quarter tile of the way there, with its tick, before the first step.
- Who only strolls or works holds the way to that place **and the way on to the gate**. At every step it may let go of the rest and take another way. When nothing better is free it simply walks on.
- Who has no way yet is always in a safe place, and waits there.

Before this rule, 0 to 34 visitors in six parks had to stand where somebody else came by. With it: none, in 144 days.

**Changes during the day**
- **Put down at u:** it exists for decisions from u on. A new ride brings visitors of its own (17, or 9 when twelve rides stood before it), 8 ticks apart, from u + 10. They must not change the numbers or the times of those who were there.
- **A new ride is answered at once.** The nearest ones who walk to another ride in sight of it, and would like it, turn round at u: at most one round of them. Without this the first one came after 26 ticks, 15 seconds. With it, up to 8 at once.
- **A new stall is answered at once too.** The friend comes up from behind the counter in the first tick after u. Who walks within 110 steps of it, wants just that by now and is not on the way to another stall turns round, the nearest first, up to the places at the counter. Nobody leaves a line for it. In 24 small parks the first has it after 19 seconds in the middle, where it was 58, and four are served in the first minute instead of one ([research/happy.md](research/happy.md), section 7).
- **A ride goes at u.** Who is on the way chooses again from where it is. A round that runs ends. Who stands in the line walks out by the other door. The yard was empty after 10 to 60 ticks, most often 40. The picture takes the ride away then, not before, and nothing new opens on that spot until then.
- **A path goes at u.** Who still had to cross it chooses again. The tile was empty at the latest 4 ticks after u. Again: only then something new may open on it.
- A stall or bench that goes works like a ride.

## 7. Friends of Pip
Two for each ride, as in the plan. They do three kinds of things. In version 1 at most three walk about at once (two on the free island), and only on days on which paper counts.

1. **In a stall.** They serve; that is the use the child makes of them. What they look like comes from the day itself and needs no rules: `serve` when somebody arrives, `wait`, and **`yawn` when nobody came for 100 ticks. That is the sign that this friend can be moved.**
2. **At a ride.** `wave on` at the start of each round.
3. **Free.** Who sits on the bench in the strip walks in the park with one tool. Rules, in this order:

| | Rule | Shows |
| --- | --- | --- |
| 1 | Something was just built: one free friend goes and looks | A child sees that it is noticed |
| 2 | Its own tool. **Broom:** the nearest paper. **Fiddle:** the longest line within 60 steps, not the same one within 60 ticks. **Can:** flowers beside the path | Sweeps, plays, waters |
| 3 | On its round to places with a view | Walks |

**Friends never solve what a child can solve.** Paper that a friend sweeps up has still been missed, because there was no bin. It leaves the ground only when the broom touches it. Music shortens no line. So the child stays the one who helps, and the friends make the park alive. Measured: nine friends bring lying paper from about 550 down to 50 to 145 ticks, and change happy visitors by -7 to +8 of 100, up as often as down: chance, not help.

**Repairing:** nothing breaks, so nobody repairs. A friend who oils a ride that already runs would only make a child think that something is wrong.

This does not change the approved plan. If the child test shows that children want to choose, "who gets which tool" can become a choice in version 3.

## 8. What one move does
Measured with 60 single moves in six solved parks and 71 changes at tick 500 in twelve others:
- **Before the move nothing changes.** Not one body, not one missed thing.
- **After it, 0 to 93 of 100 visitors take other rides,** half of the time at most 25. This cannot be avoided: one ice cream shifts a line, and the line shifts the next one.
- **The park as a whole hardly notices:** the share of happy visitors moved by at most 5 of 100.
- In 13 of 60 moves a new group of 3 or more appeared elsewhere, once one of 10. With the limit of section 3 that leaves a new balloon after 4 of 60 moves.
- Exact arrival times, meant to calm this, made it worse: walkers waited in front of the doors, 1 ride fewer each. Tried and dropped.

## 9. Tests that are never loosened
Each has a command in the reference. "Look" is one body at one moment, twice a tick.

| | Limit | Measured |
| --- | --- | --- |
| Two bodies nearer than 0.295 tile, everywhere, lines, stalls, families and friends too | 0 | 0 of 48 million looks, 144 days (`many`) |
| Further than half a tile a tick | 0 | 0 |
| Somebody passes somebody else in a line | 0 | 0 |
| Somebody does not come home | 0 | 0 |
| Anybody or anything different before a change: stall, bin, ride put down; stall, ride, path taken away | 0 | 0 in 71 changed days (`change`) |
| Every walk has one `why`, and it is the rule that was used | all | by construction |
| A path tile that is taken away is empty | within 8 ticks | 4 at most |
| A day of 420 visitors, build machine, one thread | 200 ms | 91 to 122 ms (`numbers`). The game, a full park of 365: about 180 ms |
| Happy visitors in a park that a patient program built, 4 to 24 rides | 85 of 100 | 88, 96, 90, 90 (`numbers`) |

With only three rides it is 76 of 100: 9 of 59 visitors then find no line that is short enough. More rides mend that, and that is what a child does next.

On a warm or a rainy day in a park that was only solved for ordinary days: 75 to 82 and 79 to 91.

## 10. Postures and pictures
| Posture | When | Version |
| --- | --- | --- |
| walk, 4 directions; in line at half pace | always; steps follow the ground covered | 1 |
| wait, 2 pictures, 3 sides | in a line, looks the way the line goes | 1 |
| look: head up, ears or neck stretched | first 3 ticks of `new` and `look`; on a bench | 1 |
| want: paw on belly | hungry or thirsty, not yet missed | 1 |
| wiggle: knees together, 2 | toilet | 1 |
| sad: head and ears down | 5 ticks after something is missed | 1 |
| eat, 2; sit; cheer | stall; bench; off the ride and at the fireworks | 1 |
| hot, shake | warm day, rain | 1, first to drop if memory is short |
| shy, point, wave | before a wild ride; parent; regular guest at the gate | 2 |
| Friends: serve 2, wave on, yawn, sweep 2 | section 7 | 1 |
| Friends: water 2, play 2 | section 7 | 2 |

**Pictures above heads.** They show for the first 7 ticks of a walk (4 seconds), 16 for the star. In the film every visitor has one and that is a lot when it is busy: show at most eight, those nearest the middle of the screen, and none below half zoom. A tap on a visitor always shows its picture. A friend has a different edge around it, and wears an apron, so nobody takes a friend for a visitor.

## 11. What goes in which version
1. **Meadow and garden:** sections 2, 3, 5, 6. Friends in stalls and at rides, and one tool: the broom. Three regular guests. The field `party` is there, always one.
2. **Beach and forest:** families, `shy`, can and fiddle, nine more regular guests.
3. **Rocks and snow:** twelve more. Perhaps choosing tools.

## 12. Not known
- With the numbers of section 2 the game's own parks (`npm run days`, 4 to 25 rides) are happy in 72 to 90 of 100 on ordinary days, 79 to 84 on warm and 59 to 81 on rainy ones. The park of 4 rides stays under 85, mostly from waiting in line.
- No child has seen this. That a picture above a head is understood at 7 comes from research on thought bubbles, not from our game.
- Not on an iPad. If one core of the oldest is five times slower than the build machine, a full day takes about half to six tenths of a second in the worker.
- Friends walking to their stall in the morning, school trips and the green face are not in the reference.
- In the film visitors and friends use the pictures of the sketch: most postures of section 10 do not exist yet.
- The parks were built by a program. A child builds other parks.
