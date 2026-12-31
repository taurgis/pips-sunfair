# Explaining the game better

Written on 31 December 2026. The owner asked for a much better start and explanation, also of making the day go faster, with buttons for it beside run and pause. **Built:** EX1 ([report](progress/EX1.md)), EX2 ([report](progress/EX2.md)) and EX3 ([report](progress/EX3.md)). [onboarding.md](onboarding.md) says how it is now. Each package brings its part over to onboarding.md and [screen.md](screen.md), which lead from then on.

## 1. What is wrong now

Day one was played on 31 December in the built game, by a program that does what Pip's hand shows, at 375x667 and 1024x768, and every change was looked at. No child was asked.

| Seconds | What happens | What is wrong |
| --- | --- | --- |
| 0 | "Kies een attractie." in a small bubble | Nobody says where we are, who Pip is, or why there should be a ride |
| 4 to 61 | The animals come | **57 seconds in which nothing happens** and nothing is said |
| 61 to 63 | A tap on the balloon | **The sun jumps back in one frame.** The one thing that only this game has goes by unseen, and no word is said about it |
| 131 to 407 | "Tik op een dier en loop mee." | **Four and a half minutes** without anything new |
| about 600 | "Sleep de zon eens terug." | The sun is explained when the day is nearly over |

And further:
- A day takes twelve minutes and cannot go faster. That the sun can be dragged ahead is said nowhere. Run and pause are never explained.
- There is nowhere to look something up. A tap on Pip helps with a balloon, and otherwise says that all goes well.
- The free island explains nothing. A new thing on days 2 to 9 gets one short line, often without what to do.

## 2. Rules for all three packages

1. **Show, let it be done, then name it.** Not a word about what a child cannot do at that moment.
2. **One thing at a time:** one line, one hand. A line has at most twelve words. When more is needed, it comes in two beats, the second after the first was read aloud or stood there for 3 seconds, whichever is later.
3. **Say why, not only what.** "Somebody misses something. Tap the balloon."
4. **Each lesson once.** Who has done it already does not hear it. The help that fades and comes back stays as in onboarding.md section 5.
5. **Every explanation can be skipped by a tap,** and that tap also does what it does.
6. Nothing here hurries. The faster day is a choice, never a clock against the child, and nothing is missed by it: balloons stay until they are helped.

## 3. EX1: the faster day, and the sun that turns back in sight

### The button
A round button with two arrows, "Sneller" · "Faster", beside run and pause. Each tap takes the next speed:

| Tap | Speed | A whole day | Looks like |
| --- | --- | --- | --- |
| | 1 | 12 minutes | white, two arrows |
| 1 | 3 times | 4 minutes | yellow, pressed in, two arrows |
| 2 | 6 times | 2 minutes | yellow, pressed in, **three** arrows |
| 3 | 1 | | white, two arrows |

- Tapped while the sun stands still, the sun runs, at 3 times. Pause keeps the speed: run goes on with it.
- **Back to 1 by itself** when a balloon is tapped, when Pip or the game turns the sun, at 19:00 (tick 1100: from then on no balloon asks anything, and the evening is there to be seen), on a new day, on another island and after riding along. Not when something is put down, and not when the child drags the sun.
- Later balloons do not slow the day down. Only the first of all does (section 4).
- The state is not kept in the save.
- At 3 and 6 times each sound of the park (a bell, the word of those who get on, the strike of a clock) comes once a second at most.

**Where.** Tried at four sizes:
- From 600 px wide and high: between run and the sun's bar. Run at `50% - 256px`, faster at `50% - 200px`, both 48 px, the bar from `50% - 144px`, 380 wide.
- On a phone: **under** run (44 px, 62 px from the top, so that each of the two answers over 52 px and more). Beside it the bar would keep only 140 px at 375 wide, and less than 90 at 320.
- On a low phone (320x568) Pip's bubble hangs in that place. It starts to the right of the button there, at 116 px.
- In left-handed play it goes along with run. Where run is hidden or faded, so is this.
- It goes into both lists of what lies over the park: `OVER` in `src/ui/play/free.js` and in `tests/e2e/zones.e2e.mjs`. The limits there do not move.

**For who cannot see it:** the label says the speed, and `aria-pressed` says whether it is on. Words: "Sneller" · "Faster", "Sneller: {n} keer" · "Faster: {n} times".

### The sun turns back in sight
A tap on a balloon, and Pip's own help, no longer jumps. The sun rolls back along its bar and **everybody walks backwards** to where the wish began.

- **The day itself is back at once,** as now. Only the picture runs behind: `shown = t + rest`, where `rest` goes to 0 with a soft start and end, in 1.2 seconds plus one for every 400 ticks, at most 2.4. The view, the light and the sun's bar take `shown`; every rule takes `t`. So "what was, stays" is not touched. In the trial this was forty lines in `src/app/sun.js` and two places in `game.js`.
- **The hand, the ring, the balloon's place and the next line wait** until the sun is there. In the trial they came at once, and pointed at an empty spot.
- The sun stands still at the end, as now. A finger on the park or on the sun ends the rolling at once: then everything is where it belongs.
- The sound of the sun goes along, downwards. No other sound of the park plays backwards or all at once.
- **Calm version:** no rolling. The picture fades to the new moment in 0.3 seconds, and the sun's bar shows an arrow back for a second.
- Undo, a drag by the child, a visit to a photo's day and the end of a day do not roll.

### Files
`src/app/sun.js`, `src/app/game.js`, `src/app/noises.js`, `src/ui/play/index.js`, `play.css`, `cards.css`, `layout.css`, `messages.js`, `pictures/screen.js`, `free.js`, `src/contracts/screens.js` (`onSpeed`, `ui.speed`), `src/shared/clock.js` for the numbers. `game.js` is near 400 lines: split first.

### Done when
- A test for every line of "back to 1 by itself", and one that a day at 6 times ends in the very same evening as at 1.
- With the picture rolling back, `t` is the tick of the wish from the first frame. A stall put down in the middle of the rolling opens at that tick.
- `zones.e2e.mjs` is green with the button in its list, at both its sizes; looked at too at 320x568, 768x1024, left-handed, and with a balloon at the top of the screen.
- At 6 times nobody stutters or jumps: a row of pictures of a busy day 7, frame by frame. Sounds do not pile up. On the largest park the frame takes no longer than at 1, or the report says how much.
- In grey it can be told which of three speeds is on.
- On film, at both sizes: a day at 3 and at 6 times, and a balloon tapped at tick 100 and at tick 900.

## 4. EX2: the first day, told again

**Needs** EX1. The table replaces section 2 of onboarding.md. Seconds are what we aim for, with a child that does what the hand shows.

| Seconds | Sees and hears | Does |
| --- | --- | --- |
| 0 | **Pip waves, close by,** more than a fifth of the screen high. "Hoi, ik ben Pip! Dit eiland wordt jouw pretpark." | |
| 4 | The view goes close to the gate, where ten animals wait and look round. "Zij komen spelen. Maar er staat nog niets!" | |
| 8 | The view goes out, the carousel in the tray wiggles. "Kies jij de eerste attractie?" | Taps it, and the grass |
| 15 | Hammering, dust, and there it stands. The view goes along with the first animals until they get on. "Kijk, daar komen ze al!" | Watches |
| 23 | At the latest 10 seconds after "Kijk, daar komen ze al!", while the day goes by itself, the hand taps the button with the arrows. "Duurt het lang? Hiermee gaat de dag sneller." | Taps it. Everybody hurries, the sun moves in sight |
| 35 to 60 | **The day slows down by itself.** The view comes close to a rabbit with hanging ears, and a balloon. "Iemand mist iets. Tik op de ballon." | Taps it |
| +1 | **The sun rolls back,** everybody walks backwards, the rabbit walks away from its hunger | Watches |
| +3 | "De zon draaide terug. Hier kreeg hij honger." Then: "Wat helpt tegen honger?", with the hand at the stalls | Puts down the ice cream stall |
| +15 | The same rabbit eats and springs on. "Dezelfde dag, maar nu met een ijsje!" | |
| +25 | The hand drags the sun far, on to about 11 o'clock while that is far and else back three hours, and back again, with the dotted trail of "Show me". "Jij bent de baas over de zon. Sleep maar!" | Drags it |
| +45 | "Er past nog een attractie bij." | Puts one down |
| +75 | "Tik op een dier en loop mee." | Follows one |
| then | One suggestion at a time, when nothing was done for 25 seconds: the last ride once more, a photo, flowers | What it likes |
| nothing left | "Alles gedaan? Spoel maar door naar de avond.", with the hand at the arrows | Taps it, or not |
| evening | As now, and after "Wat een dag!" a second beat: "De harten blazen de wolken weg." | |

**The start (0 to 8).** The sun stands still already until there is a ride. The first tap anywhere skips all of it, with the view back at once, and a tap on the tray also chooses. It is played once for each save, and not when a ride already stands. In calm motion the view does not travel: the three pictures fade. Pip waves without stopping until the view goes out for the choice, with his own waving pictures; the animals only do what they do now while they wait.

**When the balloon comes.** Now after 60 **seconds**. In the trial the day at 6 times was at tick 476 by then. It has to be counted in **ticks: 100 after the first ride,** or 14 after the third (`PATIENCE` and `SETTLE` in `coach-story.js`). That is 60 seconds by itself, and 20 at 3 times. Before that moment the lesson of the arrows is the only thing asked. When the rabbit is about to get its balloon, the day goes back to 1. The counting in ticks and the slowing came with EX1.

**The first time that the sun turns back** has to be seen. On the film of EX1 it takes 1.4 seconds here, the sun moves about 30 px, and the view slides and comes closer in the same moment. So for the balloon of the story it takes **2.4 seconds,** and the view **stands still until the sun is there,** wide enough that the animals are seen walking from the carousel back to the gate. Only then does it go to the rabbit. Every other time stays as EX1 made it.

**A balloon that is out of sight** has a small hand that points to its place (`src/ui/play/balloons.js`). On a tablet it lay over the sun's bar for a whole day, and looked like Pip showing where to tap. It may not touch the bar, run or faster. This was so before EX1, and matters now that Pip's hand explains the sun.

**The lesson of the arrows** is learnt by a tap on them. The hand shows it for 8 seconds and comes back once, as in onboarding.md section 5. A child that puts down a second ride at once does not hear it now, but in the first quiet moment.

**The lesson of the sun** is no longer at tick 1000. It comes 6 seconds after the rabbit has eaten, and is learnt by one drag of more than 100 ticks: a nudge teaches nothing, and on a phone 40 ticks are 4 pixels. A child that dragged the sun before does not hear it. After the drag the sun runs on by itself on this day, as now.

**Pip's bubble** is larger on this day: letters of 18 px on a phone, 16 on a low one and 22 on a tablet, where they are 15, 13 and 19 now, with Pip's face 44 px high. From day two on 16, 15 and 19. A line stays at least 3 seconds, and as long as it is read aloud.

**The number on the cart** wiggles once, as the second ride is offered.

### The later days, in two beats
| Day | First | Then, 3 seconds later |
| --- | --- | --- |
| 2 | Een kist vol rails! · *A chest full of rails!* | Teken met je vinger een baan. · *Draw a track with your finger.* |
| 3 | Van rijden krijg je dorst. · *Riding makes you thirsty.* | Een kraampje met drinken helpt. · *A stall with drinks helps.* |
| 4 | Mijn vuilbak lust papier! · *My bin likes paper!* | Zet hem waar ze eten. · *Put it where they eat.* |
| 5, evening | Drie brieven! · *Three letters!* | Kies wat voor dag het morgen wordt. · *Choose what tomorrow will be like.* |
| 5, warm | Oef, wat warm! · *Phew, it's hot!* | Onder een boom is het koel. · *It's cool under a tree.* |
| 5, rain | Straks regent het. · *Rain is coming.* | Waar kunnen ze schuilen? · *Where can they shelter?* |
| 6 | Iemand moet heel nodig. · *Somebody really needs to go.* | Zet een toilet dichtbij. · *Put a toilet close by.* |
| 7 | Zullen we het park versieren? · *Shall we dress up the park?* | Tik op Feest. · *Tap Party.* (the word on that button) |
| 8 | Een trein voor het park! · *A train for the park!* | Teken een rondje waar hij mag rijden. · *Draw a circle where it may go.* |
| 9 | Nu kun je water maken. · *Now you can make water.* | Teken een rondje op het gras. · *Draw a circle on the grass.* |

### New lines for day one
| Key | Dutch | English |
| --- | --- | --- |
| `hello` | Hoi, ik ben Pip! Dit eiland wordt jouw pretpark. | Hi, I'm Pip! This island will be your fun fair. |
| `gate` | Zij komen spelen. Maar er staat nog niets! | They have come to play. But there is nothing here yet! |
| `welcome` | Kies jij de eerste attractie? | Will you choose the first ride? |
| `faster` | Duurt het lang? Hiermee gaat de dag sneller. | Too slow? This makes the day go faster. |
| `balloon` | Iemand mist iets. Tik op de ballon. | Somebody is missing something. Tap the balloon. |
| `back` | De zon draaide terug. Hier kreeg hij honger. | The sun went back. This is where it got hungry. |
| `hungry` | Wat helpt tegen honger? | What helps when you're hungry? |
| `sun` | Jij bent de baas over de zon. Sleep maar! | You're the boss of the sun. Go on, drag it! |
| `ahead` | Alles gedaan? Spoel maar door naar de avond. | All done? Go on to the evening. |
| `clouds` | De harten blazen de wolken weg. | The hearts blow the clouds away. |

The other lines of day one stay as they are.

### Files
`src/app/coach*.js`, `src/app/camera.js` and `flight.js` where the start needs it, `src/app/sun.js` for the longer way back, `src/ui/play/balloons.js`, `say.js`, `coach-words.js`, `coach.css`, `layout.css`. A new `src/app/coach-hello.js` for the start. `docs/onboarding.md` sections 2 to 5, `docs/playtest.md`.

### Done when
- The five children of `first-day.e2e.mjs` still reach the evening, also with a sixth that taps the arrows whenever it can. No line comes twice, and never two at a time.
- For the child that follows the hand: the first ride stands within 20 seconds, the balloon hangs within 60, and **until the sun was dragged there are never 30 seconds in a row** without a new line, a new hand or something it was asked to do. A test counts it.
- On film the first turn back takes 2.4 seconds with a view that stands still. A test for both, and one that no hand of a balloon lies on the sun's bar or its buttons, at 375x667 and 1024x768.
- In fifty parks exactly one balloon hangs on day one until it is tapped, also at 3 and at 6 times, and the sun turns back at least 40 ticks.
- A child that taps through the start, one that puts down three rides at once and one that drags the sun first hear nothing that they did already.
- A game saved in the middle of day one, before this package, goes on without the start and without an error.
- No letters outside the bubble at 320, 375, 768 and 1024 wide, in Dutch and English; `zones.e2e.mjs` is green on day one too.
- On film, with sound: the first two minutes at both sizes, and in calm motion.

## 5. EX3: "Zo werkt het", a book in Pip's backpack

**Needs** EX1. It can go at the same time as EX2; the only file of both is `src/ui/play/pack.js`, which is of EX3.

- **A fourth choice in the backpack:** "Zo werkt het" · "How it works", a book with a question mark. Four choices lie two by two on a phone. On another island it is there as well. In the evening the card covers the backpack, as before: the book is there after "Nog kijken".
- **Tiles, not a text.** One tile for each topic, with a picture and one or two words. A tap opens its card: a small moving picture of what the finger does, one line, the speaker, and **"Laat zien" · "Show me"**.
- **"Show me" closes the book and Pip does it in the child's own park:** the same hand as on day one, at a place where it can be done now. It only points, and never puts something down. When it cannot be done now (nothing to turn, no balloon), the button is not there and the moving picture is enough.
- The moving picture is made of what is there: the hand, the pictures of the tray and the buttons, moved by CSS. No film, no new pictures to download. **What is dragged goes along with the finger,** so that the picture explains without the line: the sun on a bar like the one at the top (back, and ahead again), the park when looking round, and the line that grows behind the finger for a path, a coaster, the train and a pond; what it makes comes when the line is done. In calm motion: two still pictures beside each other, the finger half way, and after.
- **Only what is there already.** A topic comes on the day its thing comes (`src/shared/first-days.js`), so the book gives nothing away. A topic that came after the book had been open has a dot until its card was opened; the first time there are none, for when all have a dot it says nothing. The free island has all of them.
- While the book is open, the sun stands still. After it, the day goes on as before.
- **A tap on Pip,** when no balloon hangs and nothing nice is left to suggest, says "Weet je iets niet? Kijk in mijn rugzak." and the hand points at it. The first visit to the free island says the same after "Hier mag alles!", once.

| Topic | From day | Tile | Line, Dutch | Line, English | Show me |
| --- | --- | --- | --- | --- | --- |
| `build` | 1 | Bouwen · Build | Kies iets, en tik waar het mag staan. | Choose something, and tap where it may stand. | the tab, the card, a free spot |
| `balloon` | 1 | Ballon · Balloon | Iemand mist iets. Tik, en de zon draait terug. | Somebody is missing something. Tap, and the sun turns back. | a balloon that hangs |
| `sun` | 1 | De zon · The sun | Sleep de zon terug of vooruit. Er gaat niets kapot. | Drag the sun back or ahead. Nothing can break. | the sun's bar |
| `faster` | 1 | Sneller · Faster | Pijltjes: de dag gaat sneller. Streepjes: hij staat stil. | Arrows: the day goes faster. Bars: it stands still. | the arrows, then pause |
| `follow` | 1 | Meelopen · Walk along | Tik op een dier en loop mee. Wat zoekt het? | Tap an animal and walk along. What is it looking for? | somebody in sight |
| `look` | 1 | Rondkijken · Look round | Schuif met één vinger. Met twee kom je dichterbij. | Slide with one finger. Use two to come closer. | a slide over the park |
| `undo` | 1 | Terug · Undo | Toch niet? De pijl terug maakt het ongedaan. | Changed your mind? The arrow back undoes it. | the button, when it is there |
| `change` | 1 | Verzetten · Move | Tik op iets dat er staat. Je kunt het draaien, verzetten of weghalen. | Tap something that stands there. You can turn, move or remove it. | a ride or stall in sight |
| `photo` | 1 | Foto · Photo | Maak een foto. Later ga je er weer naartoe. | Take a photo. Later you can go back to it. | the camera |
| `cart` | 1 | De kar · The cart | Het cijfer zegt hoeveel attracties er nog zijn. Morgen komen er meer. | The number says how many rides are left. More come tomorrow. | the tab of the rides |
| `path` | 2 | Pad · Path | Teken een pad met je vinger. | Draw a path with your finger. | the tab, a line |
| `coaster` | 2 | Achtbaan · Coaster | Teken een baan. Trek aan een heuvel voor hoger. | Draw a track. Pull a hill to make it higher. | the tab, a line |
| `clouds` | 2 | Wolken · Clouds | Blije dieren laten harten achter. Die blazen de wolken weg. | Happy animals leave hearts. Those blow the clouds away. | |
| `bench` | 3 | Vriendjes · Friends | In elk kraampje werkt een vriendje. Is de bank leeg? Verhuis er een. | A friend works in every stall. Is the bench empty? Move one. | the bench |
| `weather` | 5 | Het weer · Weather | Warm? Zet bomen. Regen? Zet parasols en een afdak. | Hot? Put trees. Rain? Put parasols and a shelter. | the tab, a tree |
| `feast` | 7 | Feest · Party | Kies een feest, en tik op wat je wilt versieren. | Choose a party, and tap what you want to dress up. | the button |
| `train` | 8 | Trein · Train | Teken een rondje. Daar rijdt de trein. | Draw a circle. The train goes there. | the tab, a round |
| `water` | 9 | Water · Water | Teken een rondje op het gras voor een vijver. | Draw a circle on the grass for a pond. | the tab, a round |

The lines of `change`, `cart` and `bench` are longer than twelve words: two lines on the card, and Pip says the second three seconds after the first. On the free island `cart` and `clouds` have lines of their own (the cart is never empty, there are no clouds). Before writing: hold each line against what the game really does (the camera's day, the bench's day), and the words on tiles against the words on the buttons. The button wins.

### Files
New: `src/app/guide.js`, `src/ui/guide/` (`index.js`, `topics.js`, `pictures.js`, `guide.css`, `messages.js`). Also new: `src/app/guide-show.js` (what "Show me" does for each topic). It opens as the album does (`openDialog`), and loads when it is opened, as the album. The hand is the coach's (`ui/play/coach-hand.js`, `coach-gestures.js`, `ui/play/tray-way.js`); while the book or its hand is out, the coach waits.

### Done when
- On days 1 to 9 and on the free island the book shows the topics of that day and no others. Every word on a tile is a word that stands on the screen, or the report says why not.
- **Show me** is tried by a program for every topic, on a phone and a tablet: the hand comes within a second, points at something that is there and in sight, and doing it works.
- By keyboard, with a screen reader's names, in calm motion, in grey, without sound; closing gives the focus back. Tiles are at least 64 px, letters at least 16.
- At 320x568 nothing is cut off, and it can be scrolled where it does not fit.
- The first download does not grow by more than 2 kB; the book itself stays under 25.
- On film: the book opened, two cards, and "Show me" for the sun and for the coaster.

## 6. Languages
Dutch and English come with each package. The others follow in TR and fall back until then, as Pip's lines do now. Nothing here is read by a parent only.

## 7. What is not certain
- **No child has tried any of it.** For the child test ([playtest.md](playtest.md)): does it see that the sun turned back, and does it say so? Does it use the arrows to skip what it should look at? Does it tap through the start?
- 6 times stays: on the films of EX1 the park keeps its calm look, everybody goes in small steps, and the roofs of the carousels do not turn. Those films have 8 pictures a second, so whether it is pleasant on a real screen is for the child test. When it is not, 4 times is the highest: one number.
- The trial of the button and the rolling sun was made on 31 December in the built game, on a computer. No iPad.
