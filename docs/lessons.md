# Lessons from the six earlier games

Every new Pip game took the repairs of the one before as requirements, and that worked. **The lists of [Burrow](https://github.com/taurgis/pips-burrow/blob/develop/docs/lessons.md), [Penguins](https://github.com/taurgis/pips-penguins/blob/main/docs/lessons.md), [Starfish](https://github.com/taurgis/pips-starfish/blob/main/docs/lessons.md) and [Fireflies](https://github.com/taurgis/pips-fireflies/blob/main/docs/lessons.md) still count here.** Most of it arrives with the copied code. Do not take it out while adapting.

Below is what counts most, what Burrow taught, and what this game asks for itself. The last column says which package of [plan.md](plan.md) has to meet it. A package reads the lines with its name before it starts, and its report says how it met them. "Rides" are R1 to R6, SC, MF, TN2, CR and EL. "Animals" are V1, V2, PP, EL and T1's friends.

## Animals and movement

| Lesson | Packages |
| --- | --- |
| **The owner asked in every game, in so many words, for animals that move like the real ones and never clip.** A statue that slides was turned down, and so was a fox whose body was not right for a fox | animals, rides, DY |
| **Show the shape before all the movements.** In Burrow Pip's body was made three times because the first film was the first time the owner saw it. One still from four sides, then a film, then the rest | animals |
| Plan every movement as numbers that the screen only draws, and measure them in Node. Then the same test runs over hundreds of parks | DY, CO, RA |
| Boxes and balls hide what sticks out. Measure with the outlines that the bake makes, ears and tails too | AR, DY, V1, rides |
| **Too fast.** The owner found tipping, sliding and falling too fast. Start on the slow side; a child has to see what happens and why | rides, animals, PK, RA |
| The step follows from the ground covered. Then feet do not slide, also when the sun is dragged | V1, PK |
| Real movement is looked up first, and written down with its source | animals, rides |
| Something that wakes, breathes or looks round once in a while makes a thing alive for hardly any memory | EL, T1, PP |

## Speed and memory

| Lesson | Packages |
| --- | --- |
| **Every earlier sketch was too heavy, and it showed late.** Here too: 112 MB of pictures. Memory and drawings are counted in a test from the first day, for each set | AR, GL, all that bake |
| **The build machine has no graphics chip.** It counts our own work, drawings and long steps, and says nothing about frames per second. Only M0 on a real iPad does | M0, GL, PK, RA |
| **Six times slower is not slow enough for computing.** The first old iPad took 774 ms for a day that a build machine at six times slower does in 440, and Chromium's slowing does not reach a worker | M0, DY, PK, RA, MU |
| **The first screen of a visit stuttered on an old iPad.** Make every shader program and the first of each set behind the start screen, one a frame, and the reverb in small steps | A0, GL, H1, D1 |
| Long steps came from loading: 80 to 126 ms on a slowed processor. Pieces of a set, a few a frame | GL, PK, RA |
| 420 visitors a frame may not make garbage. `where` writes into an object that is there already | DY, PK |

## Safari, iOS and text

| Lesson | Packages |
| --- | --- |
| **Safari before 26 squeezed buttons to nothing,** because a button there does not stretch what is in it. One line for all buttons, and a look in WebKit | A0, U1, H1 |
| **A lookbehind in a regular expression breaks all of iOS 15.** `tools/compat-lint.mjs` refuses it | A0, TR |
| A button of one long word broke that word. It gets `min-width: min-content`. Japanese and Korean have rules of their own, that are in the copied styles | U1, H1, TR |
| Words were cut off at 320 px wide and on a phone on its side. Look at both sizes with a long language, for every card | U1, H1, FO, TR |
| Tablets: buttons at the sides, and the size for tablets starts at 600 px high | U1, H1 |
| Headless Chromium does not hyphenate. A split word there proves nothing | TR |

## Fingers and screens

| Lesson | Packages |
| --- | --- |
| A finger that lands while something loads or a card slides in did something nobody meant. Guard every call that a finger can cause | A0, FI, D1 |
| No touch is lost: a finger that lands while something moves is answered in that frame | FI, PK |
| **What is shown before letting go has to be what letting go does.** Here: the place that lights up is the place where it comes | FI, BD |
| Small fingers do not aim. The nearest place where it fits, never "you missed" | BD, FI |
| The hand comes back after a tap on nothing | ON |
| Playing by keyboard broke without anyone seeing. A test plays day one with it | FI, D1 |
| `storageWorks()` said "no" while there was a good save. Without a voice on the device a switch for reading aloud may not promise one | A0, S1 |
| A function that nobody calls is not done. Sounds and hooks stayed without a caller until D1 | A2, PK, U1 |

## Own to this game

| Lesson | Packages |
| --- | --- |
| **Nothing is put down into anything, also not up in the air.** A ride fitted under a coaster's rail that went through its roof, because placing only knew of the low rails, and stalls and new trees were counted lower than their models. One list of heights (`core/coaster/tall.js`), held against the baked models by a test, for laying a track and for putting things down | CO, BD, CR, T1, T2, TH2, rides |
| **Something put down at one o'clock may not change what happened at noon.** In the sketch it did for half of the visitors. In order of time, and a test that proves it for every rule | DY, BH, WE, EL, GU |
| **A yard for every ride, and a line in it with places.** Without one, visitors stood inside things in 18 of 100 looks | BD, DY, rides |
| Booking a seat on deciding lets others push in. The first in the line gets on first | DY |
| A child reads one picture above a head. So there is one reason, and it is true | DY, BH, U1 |
| Friends never do the child's work. Children help less when somebody else could | BH, T1, PP |
| **Standing still on a path makes a collision.** A way ends in a safe place, always | DY, BH, SE, PP |
| One change may not upset everything else. Visitors keep their small book of rides | DY, BH |
| New things that all end in the same week leave nothing for the week after. Surprise, never promise; no calendar, no counter ([lasting.md](lasting.md)) | SE, D2 |
| **What goes may still be in use.** Path that went together with its stall left people standing in the yard until the evening, and something new stood there before the last one was out ([research/turning.md](research/turning.md)) | TU, BH, GU |
| A theme lives in its own files, and no ride knows of it. If one ride needs a line for one theme, the base is wrong | TH1, TH2 |
| **A sign that is seen in everything costs twice.** Scribbles read as rows of hills made planning a track twice as slow, for pieces nobody had drawn. What stands in the way of a try is looked at once, and a try stops at its first fault ([research/coaster-pieces.md](research/coaster-pieces.md)) | LO, LO2 |
| A solved park stays solved. What makes a child come back is other days, wishes, its own taste, its own coaster | GU, WE, D2 |
| Seats that are drawn full while nobody rides, or empty while the animal you follow rides: draw the real ones | R1, rides, PK |
| **A ride seen from the slanted side hides its faults.** In the car a child sees the back, the inside and below | rides, T1, RA |
| Whole rounds as pictures jerk and cost most of the memory. Even apart, in 16 directions, a roof that turns in place still ticks. What moves on a ride is drawn live from its shape ([research/smooth.md](research/smooth.md)) | rides, AR, GL, CR, EL |
| Judge movement as a film at 60 pictures a second, or as one line of pixels over time. A still says nothing about it | rides, GL, PK, EL |
| A browser may round a sine differently. Then a photo leads to another day | DY, CO |
| Many small things near by are cheap in the park and dear in the ride: 130 drawings in the middle. Join them for each block of land | RA, T2 |

## Working side by side

| Lesson | Packages |
| --- | --- |
| **A queue for pushing cost Burrow hours.** The full check took 2 to 5 minutes, a push 10 to 17, and who came second began again. Here: a quick check after a rebase, the full one on GitHub, and files that nobody shares | A0, all |
| **A test with a time limit failed on a busy machine, and threads then skipped the hook.** Count processor time, only locally. `--no-verify` does not exist for us | A0, DY, GL |
| Stubs that meet the contract let many packages work at once, when `app/` is wired from A0 on and every package looks at its part in the real game before it is done | A0, all |
| One package makes a thing completely: facts, shape, pictures, movement, voice, name | rides, T1, T2 |
| Limits of a test belong to its owner. A package that needs another limit asks in its report, and never changes it | all |
| **Links to conversations slipped into commits of a public repository.** The tools propose such a line. Look at `git log -1` before you push | all |
| Browser tests grew to over ten minutes on one runner. They run on three from the start | A0, D1 |
| A long line of 1000 characters is under any limit of lines. Lines have a limit too: 160 | A0, all that take code from the sketch |
| **Test an update with the old page still running.** The new service worker may take over while an iPad holds the old page still, and that page then gets files in a form it does not know. Files that are fetched after the start need that test: a changed form broke rides without one error on the page | all that change a file which is fetched later |
| **`page.waitForFunction` does not wait for a promise:** the promise itself counts as true, so an `async` predicate passes at once. Two browser tests looked as if they waited and failed now and then. Ask `page.evaluate` in a loop with an end | all with a browser test |

## Sound and signs

| Lesson | Packages |
| --- | --- |
| Measure loudness: music between -21 and -25 LUFS, effects against their targets. Every effect can be heard on a small speaker | A2, MU |
| Ten rides that all play at once are noise. One tune, a voice for each ride, and only the nearest few | MU |
| Look at everything in grey. A glow that is only yellow is gone there | AR, rides, T1, U1 |
| Signs never cover a face | U1, PK |

## Documents

- They fall behind unless the change that makes one wrong also corrects it, in the same push. In `docs/research/`, keep what was found and add what changed.
- Screenshots and measurements stay out of the repository, except the few pictures that the documents show and the baked art.
- Say what was not checked. A phone-sized browser is not a phone, and a simulated child is not a child.
- What improves one Pip game may suit the others. Each report has a line about it.
