# The first days

Written on 24 December 2026. The rules: [design.md](design.md). This document leads for days 1 to 7, Pip's lines and when help comes. The owner approved the order with the game plan. The minutes are our estimate. **No child has played it yet.**

A faster day, and a sun that turns back in sight, are built. A better start and a book to look things up in are designed and not built yet: [explaining.md](explaining.md).

## 1. What a child should know after day one

> I can put something down. I can turn the sun back. I can walk along with an animal.

1. **One new thing a day.** Day one asks for a ride, a stall and the sun, and nothing else.
2. **Show the gesture, not the solution.** A hand shows a gesture once, the first time. After that only the child taps.
3. **The park explains itself.** The rabbit gets its ice cream and springs on. Pip only gives it a name, afterwards.
4. **Picture first, words second.** With the sound off and nothing read, it still has to work.
5. **Nothing can go wrong.** A balloon may hang there all day. No line ever says that something was not good.
6. **Help fades and comes back,** counted per thing that is learnt, not per day.

## 2. Day one, minute by minute

| Minute | Sees and hears | Does | What makes sure it happens |
| --- | --- | --- | --- |
| 0 | The sun comes up over the sea. Ten animals and Pip at the gate, looking at you. Three rides on the cart below; the carousel wiggles | Taps the carousel, then the grass. A hand shows it once | The sun stands still until the first ride is there |
| 1 | Hammering, a cloud of dust, and there it is. A path grows to the road, the animals walk to it | Watches them get on. Puts down the other two | |
| 3 | **One balloon** with an ice cream, above a rabbit with hanging ears | Taps it. The sun rolls back and everybody walks backwards, to when the rabbit got hungry | Hunger is the only need on day one, and one rabbit at the gate misses its food at about 8:25, others at about 10:30 at the earliest. The first balloon comes when the sun is 14 ticks past the third ride, or 100 past the first (a minute by itself, 20 seconds at three times): counted in ticks, so it comes at the same moment of the day at every speed. Then the day goes at its own pace again. The view comes close to the rabbit, with a ring round it |
| 4 | Pip points at the ice cream stall, and at the place | Puts it down. The balloon over the rabbit turns pink at once, with a heart. **The same rabbit** eats an ice cream and springs on, and the balloon goes up in hearts | The ring stays on that rabbit, and the view comes close again as it gets its ice cream. After that the view goes to see a ride in use: with the rabbit when its walk there is short, else to the nearest ride with somebody on it. A finger ends it at once |
| 6 | Nothing that must be done. The park runs | Taps an animal and walks along, takes a photo, plants flowers | Pip suggests one of these, once |
| 6 to 9 | A ride still on the cart, and nothing built for half a minute | Taps Build and puts it down, or lets it be | Pip points at Build and offers it once, and once more in the afternoon. With a visitor's card open he waits for 20 seconds without a touch, and the hand shows the cross first. A child that put a second ride down by itself does not hear it |
| 9 | The sun sinks, the lamps go on, fireworks | Drags the sun to noon and back | A hand shows it once, when the child has not touched the sun yet |
| 10 | Hearts drift to a cloud. It gets thinner, and a large grey ear sticks out | Waves the animals goodbye. **Stops, or begins day two.** Both buttons are equally friendly | |

**The view is the child's first.** Pip's story never moves it while something is in the hand or chosen, while a finger drags or draws, or
for three seconds after a touch: it waits and comes then. A tap on the balloon or on Pip asks for it, so then it goes at once.

**The moment that counts is minute 4:** does a child see that it was the same rabbit, and that the day is now another day? The child test looks at that first.

## 3. The days after

| Day | New | How it shows itself |
| --- | --- | --- |
| 1 | Rides, food, the sun. In the evening the free island opens | Section 2 |
| 2 | **The coaster, and riding along.** In the evening the clouds over the flower garden go; the next morning the view goes to the elephant, who wakes | Pip rolls a chest full of rails into the park. The hand draws one line, unless the little train is what is chosen. A minute later a "ride along" button at the train. Later, with the coaster tool in hand again, the hand pulls a handle once, and after that draws a line with a curl in it |
| 3 | Drinks | First thirst, first balloon with a drop. The stall is new in the tray: Build wiggles, and the stall where the tray shows it, once |
| 4 | Paper and bins | A bin that eats. Paper lies a little past the food |
| 5 | **Three letters:** ordinary, warm or rain tomorrow. Shade and shelter | The first evening card with letters. If warm: Pip taps on a tree on the next day. If rain: on a parasol |
| 6 | Toilet. The first regular guest | Somebody at the gate waves, with a wish in its book |
| 7 | **Themes:** the button "Feest" ([themes.md](themes.md)) | The button wiggles once. Pip wears a hat. On the free island it was there from the start |
| 8 | **The train** through the park ([park-train.md](rides/park-train.md)) | It stands beside the coaster in the tray and wiggles once. The hand draws a round, once. On the free island it was there from the start. On that day the hand does not go on to "ride along" on the coaster: it would sound like the train |
| 9 | **Water and grass** beside the path ([water.md](water.md)) | The Path tray has three cards from now on. The hand picks water and draws a round, once. A day later than the train if the train came that day. On the free island it was there from the start |

- **Two gifts,** one of a kind: the [Sun Clock](rides/sun-clock.md) on the morning of day 3, the [Moonflower](rides/moonflower.md) on the first morning after the clouds over the flower garden have gone, from day 4 on. Never two on one morning. They stand in front in the tray with a bow, and cost no place on the cart. **A gift is no lesson:** no hand, no balloon, nothing asked, so it may come on a day with something new. It waits as long as the child likes.
- **What is new belongs to the day,** in `src/shared/first-days.js`: which needs there are, what is in the tray, what Pip shows. A child that stays on day two as long as it likes meets nothing new.
- The rules of the day know it too (`needsOn(day)`): on day one nobody is thirsty.
- The other two guests come once the park has what their first wish needs, at least two days after each other.
- The free island knows everything from the start. Pip shows nothing there, except when tapped. On the first visit he says once where to look: in his backpack.
- **The book "Zo werkt het"** in the backpack tells each thing again when a child asks, and shows it in its own park ([explaining.md](explaining.md), section 5).

## 4. What Pip says

Dutch leads. At most six words where possible, twelve when he explains. Every line is a message key.

| Moment | Pip says |
| --- | --- |
| Day 1, the start | Kies een attractie. · *Choose a ride.* |
| It is on the finger | Tik waar hij mag staan. · *Tap where it may stand.* |
| It stands | Kijk, daar komen ze al! · *Look, here they come!* |
| All three stand | Wat een mooi park! · *What a lovely park!* |
| A ride still on the cart, after the ice cream, and once more in the afternoon | Er past nog een attractie bij. · Op de kar ligt er nog een. · *There's room for another ride. · One is still on the cart.* |
| First balloon | Tik op de ballon. · *Tap the balloon.* |
| The sun turned back | Hier kreeg hij honger. Wat helpt? · *This is where it got hungry. What would help?* |
| The stall stands | Dezelfde dag, maar nu met een ijsje! · *The same day, but now with an ice cream!* |
| Nothing to do | Tik op een dier en loop mee. · *Tap an animal and walk along.* |
| The sun, never touched | Sleep de zon eens terug. · *Try dragging the sun back.* |
| Evening | Wat een dag! Tot morgen. · *What a day! See you tomorrow.* |
| Day 2 | Een kist vol rails! Teken een baan. · *A chest full of rails! Draw a track.* |
| The train leaves | Rijd je mee? · *Are you coming along?* |
| A ride that cannot be made, such as when its code did not come over | Meerijden lukt nu niet. Probeer het straks nog eens! · *No riding just now. Try later!* |
| The cloud goes | Sst, daar wordt iemand wakker. · *Shh, somebody is waking up.* |
| Day 3 | Van rijden krijg je dorst. · *Riding makes you thirsty.* |
| A gift | Kijk eens, een cadeau! · *Look, a present!* |
| Day 4 | Mijn vuilbak lust papier! · *My bin likes paper!* |
| Day 5, evening | Wat voor dag wordt het morgen? · *What will tomorrow be like?* |
| Day 5, warm · rain | In de schaduw is het koel. · Straks regent het. Waar kunnen ze schuilen? · *It's cool in the shade. · Rain is coming. Where can they shelter?* |
| Day 6 | Iemand moet heel nodig. · *Somebody really needs to go.* |
| Day 8 | Teken waar de trein mag rijden. · *Draw where the train may go.* |
| Day 9 | Teken water in een rondje. · *Draw water in a circle.* |
| It has its rails | Tuut! Daar gaat hij. · *Toot! Off it goes.* |
| No room for rails | Hier kan de trein niet door. Teken er eens omheen. · *The train can't get through here. Try drawing around it.* |
| A line too short for rails | Maak de lijn wat langer, and the hand draws one that is long enough. · *Make the line a bit longer.* |
| A regular guest | Ken jij dat konijntje al? · *Have you met that little rabbit?* |
| Themes | Zullen we het park versieren? · *Shall we dress up the park?* |
| Back after a week or more | Hier waren we aan het bouwen. · *This is where we were building.* After rails: Hier legden we samen rails. · *Here we were laying rails together.* |
| It came true | Daar droomde hij van! · *That was its dream!* |
| Something will not go there | Daar is geen plek. Hier wel! · Daar liggen nog wolken. · Dat is zee! · Er is geen vriend meer vrij. Verhuis er een? · *No room there. Here there is! · There are still clouds. · That's the sea! · No friend is free. Move one?* |
| Cart empty | Morgen komt er een nieuwe wagen. · *A new cart comes tomorrow.* |
| A tap on Pip, and nothing to help or suggest | Weet je iets niet? Kijk in mijn rugzak. · *Not sure about something? Look in my backpack.* |
| The first visit to the free island | Hier mag alles! Weet je iets niet? Kijk in mijn rugzak. · *Anything goes here! Not sure? Look in my backpack.* |

**When the child taps Pip,** one step each time: the largest balloon lights up · Pip points at what helps and where · Pip puts it down. Without a balloon: something nice to do that it has not done today.

## 5. When help comes by itself

- After 20 seconds without a touch, while something new has not been done yet: Pip looks at it, and the hand comes once more.
- After a second time without it: nothing more today. Pip never asks a third time.
- **Never by itself:** putting something down for the child, or turning the sun.
- On day one the sun runs on by itself a moment after a child has dragged it: it may not know the button yet.
- A child that puts a stall down without the balloon has understood it. The lines for that moment are skipped.

## 6. The child test

After D1, with a sheet, `playtest.md`, that D1 writes. No instruction, only "this is Pip's park". Look, and do not help.
1. Does the first ride stand within a minute?
2. Does the child tap the balloon by itself? What does it think that happened to the sun?
3. Does it notice that the same rabbit now has an ice cream? Ask: "what is different now?"
4. Does it drag the sun without being told? On purpose, to see something again?
5. After turning the sun back and letting go, everything it put down that day is there from that moment on. Does it expect that, or is it surprised?
6. Does it follow an animal, take a photo, go back to it?
7. Are three rides on the first day too few, or is it a rest?
8. When does it want to stop, and what does it want to do next time?
9. Does it get lost on the island? Does it find Pip?
