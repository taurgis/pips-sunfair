# Fun for months

How the game stays good after the first weeks. Good means: a child likes to come back. It does not mean: a child plays longer at a time. The evening stays the end of a visit. The owner chose all of this, step by step in the order below. What was looked up and calculated: [research/lasting.md](research/lasting.md). The packages: [plan.md](plan.md) sections 4 and 5.

**Why it is needed.** By the first plan everything new ends in the same week. Around park day 20 the forty rides stand there and the last cloud is open. From day 30 on, 96 to 98 of 100 visitors are happy before the child does anything, on every kind of day. At six park days a week that is after five weeks.

## Rules for all of it
1. **Surprise, never promise.** Nothing says beforehand what somebody will get, and nothing says that something is still missing: no list with gaps, no counter, no percentage.
2. **No calendar and no pressure.** Nothing depends on a date (Pip's hat in December is all), nothing is lost by staying away, nothing has to be fed, no gift for each day.
3. **No chance.** What happens follows from the park, so the same park gives the same to everybody, and what somebody tells a friend is true.
4. **A park that works well is never punished.** Visitors do not get harder to please by themselves.
5. Everything stays on the device. Nothing is shared online.
6. The rules of the day still count for whatever is added: nothing before a change moves, nobody goes through anybody.

## 1. Small secrets (version 1, package SE)
Things a child finds by accident. Pip says nothing about them, there is no list and no sound that calls. With the sun a child can go back and look again. Six, in meadow and garden:

| Secret | What the park needs | From park day |
| --- | --- | --- |
| Fireflies, in the evening | three green things close together, no lamp or lit stall near | 3 |
| A duck and her four young cross a path in a row | a bench near a pond; without a path to cross they go their round on the grass | 4 |
| A cat asleep on a roof, that stretches and yawns | an ice cream cart or a toilet hut that has stood three days | 6 |
| An owl in an old tree at dusk, that turns her head after whoever passes | a tree that has stood four days | 8 |
| A peacock that raises his train and turns to show it | three kinds of flowers close together, and free grass beside them | 10 |
| A squirrel that jumps onto the train and rides a round | rails with a stop, and a tree close to it | 12 |

While the park is young (before day 20) each comes only every third day, each on its own turn, so that two new ones seldom come on the same day; later they are there every day. `node tools/secrets/run.mjs` builds a hundred parks over thirty days and prints when each could first happen.

**Who walks on a path is in the day.** The ducklings reserve their places like everybody, else they would go through visitors. When something is put down right where they are, they are gone at that tick and look for a new home. What stays off the paths is only drawn, from the park and the tick.

## 2. Coming back softly (version 1, package D2)
After a pause of a week or more Pip shows the last photo, or else the park as it was, and says in one line what the two of you were doing. The hands that show the gestures come back once, each when it is needed. Never "where were you", never what was missed, never how long it was. A tap puts it away.

As built (D2, `app/visit.js`, `coach-back.js`, `coach-again.js`): a pause is seven days or more since that island was last played (`played` in the save). The line names the rails when they came last, else the building. The gestures that come back are putting down, the balloon, the sun, walking along, drawing rails and drawing the train, each only when the park has a use for it.

## 3. Giving a party (version 2, two packages)
The child chooses a party (dancing, lanterns, water), puts it somewhere in the park and picks the hour with the sun. A third of the visitors come, and get hungry and thirsty there. Who gets nothing sways towards a stall for a moment, and dances on. **The stalls for it come out of a party chest and go back in it in the evening.** That is what keeps it alive: the fortieth party asks as much as the first, and with stalls that stay about half after thirty. A party can wear a theme.

*That dancers get hungry and thirsty is made up for the calculation. Measure it again with the rules of the real day before the pictures are made.*

## 4. A ride of one's own (version 2, three packages)
The child chooses how it moves (round, to and fro, up and down, in a wave), what you sit in (swan, cup, snail), a roof, colours, and a voice in the tune. Everything fits everything, and it works at once.

**This is what the cart brings when it is full.** At forty rides it brings parts every morning instead of rides. In a full park **the child** picks which ride goes back, never the cart. That ride is kept as it was, with its colours, and can always return.

- Begin with two movements and five seats of version 1, and look whether they move well. Each movement starts from a real ride, by its [sheet](rides/README.md).
- A part must not cost a set of its own for each combination: movement, seat and roof are baked apart, once. Memory first, on paper.
- Room each combination needs is measured, as for every ride: no seat through a roof, a post or another seat.

## 5. A park that grows along (version 2, two packages)
After some park days a tree has a nest, later young birds. A calf walks beside the elephant and gets bigger. A regular guest whose wishes came true brings a friend. It goes by days that were played (`since`), never by the calendar. Nothing goes back, nothing needs care, and shade and the rules of the day stay the same. Try one tree in four steps over twenty park days first.

## 6. A guided tour (version 2, one small package)
The child puts a few photos of the album in a row. Pip then walks past those places with whoever is watching, each at its hour, and ends with a ride on the coaster. For showing to a parent, grandparent or friend beside you.

## 7. Hide and seek with the sun (version 2, one small package)
One child hides Pip's cuddly toy at a place and an hour. The other looks for it by moving the view and the sun. Pip helps when tapped: warmer, or earlier. Two children at one tablet; it exists only where the sun can be turned.

## 8. Islands with a question (version 3, two packages)
A bottle washes ashore with a small ready-made island: four rides, three friends, a warm day. Can everybody be happy? The child picks easy or hard itself, or leaves the bottle. The own park stays the heart, so these come last and never open anything.

**How to make them:** build an island that works and take one to four things out. Of 120 made so, 98 could be used. Making one from nothing failed: in 149 of 240, twelve moves were too few. A program makes and checks them all.

## What was left out
Seasons by the calendar, a gift a day, streaks and messages, animals to feed, weeds, more and more rides or areas, visitors who get harder to please, collections with gaps, sharing parks online, new rewards for hearts after the last cloud. Each brings pressure, guilt or only delay. After the last cloud hearts just rise beautifully.
