# Game design

Players are about 7. They play on a tablet or phone, often without reading much. **The park is the game:** there are no levels, and nothing has to be finished. A day in the park takes about twelve minutes when the sun runs by itself, and as long as the child likes when it moves the sun.

## 1. Decisions

| Topic | Decision |
| --- | --- |
| Type of game | Building and running a fun fair on an island, as large as in the well-known park games |
| What only this game has | **The sun can be turned back.** The child sees why somebody was not happy, puts something down there, and the rest of the day goes another way |
| Look | The park in pixels, with real light on them; riding along in live 3D with the same shapes, colours and pixels. Chosen by the owner on 2026-12-24 |
| Money | **None,** knowingly. A building cart and friends on a bench make choosing matter |
| When it goes wrong | It cannot. Nothing breaks, nobody is sent away, hearts never go down. A park is never lost |
| Animals | Every animal moves like the real one, with a calm version. Nobody walks through anybody or anything. Both are measured |
| Rides | Each starts from a real one ([rides/](rides/README.md)). A demand of the owner |
| Coming back | No calendar, no presents for returning, no "one more day". Who stays away for a month finds everything as it was |
| Music | Thirteen tunes from tracks that the owner made with Google Flow Music (one for the start, seven for places and the evening, a second for the garden, three for the feasts, and the Moonflower's own little waltz), approved by the owner in advance, played by the game's own instruments, one voice for each ride |
| Languages | Dutch and English from the first version, all 16 of the other Pip games in version 3 |
| Data | No ads, tracking, accounts or purchases. Crash reports are off until an adult turns them on |

The owner approved the game plan on 2026-12-24. Details that it did not spell out are ours and can still change. Numbers about happy visitors come from a program that plays, never from a child.

## 2. The game in one picture

![The island in pixels, with rides, paths and visitors](pictures/park.jpg)

1. The child puts rides, stalls and paths on the island. Everything works at once. The way to it grows by itself.
2. Animals come to visit. Each has a small book of what it wants that day.
3. When a few of them miss something, a balloon hangs there with a picture: an ice cream, a drop, a bin. Put down what helps, and the balloon flies to it, turns pink and bursts into hearts.
4. A tap on a balloon turns the sun back to just before that moment, so that those who missed it before get something too. The rest of the day runs another way at once.
5. In the evening the lamps go on. Visitors leave hearts, which blow away the clouds over a new part of the island, where a giant animal lies asleep.

## 3. A day, and the sun

**A day is 1200 ticks,** 8:00 to 20:00. By itself it runs at 1.7 ticks a second. The sun stands on an arc; the child drags it back and forth, over the whole day. The arc is slim and answers a finger from the edge of the screen down ([screen.md](screen.md)); a tap makes it evening only on the little moon at its end, else it stops at 19:30. The hour in it is decoration: reading a clock is hard until 11 or so. While a finger builds, the sun stands still.

**The day is worked out ahead, and it always comes out the same.** Everybody's whole day follows from the park, the kind of day and the day's number. So turning the sun back shows exactly what happened, and a wish can be checked.

**What was, stays.** These are exact:
1. Something put down while the sun stands at tick t is there from t on. Up to t the day stays as it was, to the last step of the last visitor. Nobody ever jumps.
2. **When the child turns the sun back and lets go at an earlier tick u, everything put down today comes along** and is there from u on. Until the finger lets go nothing changes, so looking back is free.
3. The next morning everything stands there from the start.
4. A balloon turns the sun to a little before the first animal of its group missed something, so there is time to help it.
5. Something that is taken away is gone from that tick on. Whoever was on their way to it chooses again from where they stand. A ride first lets its round end.

**The kinds of days** are chosen in the evening, from three letters, from the evening of day 5 on: ordinary, warm, rain. Later also a school trip, daredevils, shy mice and hungry bears. On the first five days the weather is ordinary.

**In the evening** (tick 1200) a card shows how it went, with the letters for tomorrow. The child can still turn the sun back and help; hearts that come out of that are added. No question to go on playing. The evening is a good moment to stop.

**Hearts.** One for each visitor who had a ride, three for one who also missed nothing. They open the areas at 200, 900, 3000, 7000 and 13000 hearts in all. A child that never helps gets there too, only later. The best version of a day counts, and hearts never go away. (The first area opens at 200 because three rides on day one give at most 177: that moment belongs to day two.)

## 4. Building

| | |
| --- | --- |
| **Rides** | The cart holds three on the first day (carousel, caterpillar train, teacups), and every morning two more. The child chooses which, from the kinds it knows, when it puts one down. What stays on the cart is there tomorrow. The same kind may stand there twice. At most 40 rides on the island. Then the cart is full for good, around day 20; in version 2 it brings parts for rides of one's own instead ([lasting.md](lasting.md)) |
| **One of a kind** | The [Sun Clock](rides/sun-clock.md) and the [Moonflower](rides/moonflower.md): one of each on an island, a gift that costs no place on the cart. Both look at the hour, so turning the sun shows more of them. Each later area brings one of its own |
| **The train** | From day 8: one stroke lays rails through the whole park, with stops and crossings by themselves ([park-train.md](rides/park-train.md)). Free, at most three. A calm ride with a view more than a way to get somewhere, because the park is small |
| **Friends on the bench** | Each ride brings two friends of Pip. A stall for food, drink or a toilet opens when a friend stands in it. When the bench is empty, a friend can be moved: the one with the least to do is offered |
| **Without end** | Trees, parasols, benches, bins, flowers, lamps, flags, fences and paths |
| **Changing** | A tap chooses what stands there and shows three buttons under it: Turn, Move, Take away. As often as the child likes; a ride goes back on the cart. Turn shows for a kind once the painter draws its four sides ([turning.md](turning.md)) |
| **Themes** | A thing, an area or the whole park dressed for a feast: Christmas, Chinese New Year, Halloween, on any day of the year. No visitor gets happier from it ([themes.md](themes.md)) |
| **Colours** | A tent, flags, cars and roofs can be painted. Nothing about beauty gets points |
| **Undo** | Takes back each step until the next morning. Redo puts it there again, and nothing is asked first. Yesterday's park is kept too ([research/undo.md](research/undo.md)) |

**Putting down.** Tap Build, choose in the tray, then tap on the park; a finger that slides pushes the park, also with something in the hand ([screen.md](screen.md), section 7). It comes where the finger is and nowhere else: its tiles light green where it fits and red with a cross where it does not, before letting go. A finger never has to aim, because it can slide on until they are green. The place that will be taken lights up first, and for a stall, a bin or a bench also the paths that it reaches. A stall or ride turns to the path by itself ([turning.md](turning.md)), and a way to the nearest path grows by itself. Where it cannot be, Pip says why in a few words.

**Rules of the ground**
- Every ride has a yard in front, where everybody waits. A stall is two tiles: the stall, and the place to stand.
- Trees and other tall things keep off the paths. What grows there by itself makes way.
- A low track never comes over a path or a yard.
- The land is flat. In version 3 two areas lie on a fixed terrace. No hills that a child makes, and the view does not turn.

**The free island** opens after the first evening: a second island without cart or bench, up to forty rides at once. Every area that exists is open from the start; the clouds over the later areas stay, with their giants asleep. Its balloons are off until the child turns them on. One can always change between the two.

**The free island has more than one beginning** (packages TP1 and TP2): an empty island, a village fair, a wood with stories, a lake in the west. A child taps a picture and the park stands there, with the sun already moving. Everything in it can be changed or taken away. Each is a park of its own that stays as it was left. They look like kinds of parks that a child knows, and never like one real park. The own park keeps beginning empty: there, building it is the game.

**Three islands,** so that a brother or sister has a park of their own. Each has its own free island.

## 5. Visitors

They come from the gate, walk over the paths, keep right, wait their turn and ride. **Whoever is first in the line gets on first;** nobody pushes in. The real animals from the line sit in the ride. In a full park there are 420.

An animal chooses what to do next by a few plain rules, in a fixed order, and that one reason is the picture above its head. So what a child reads there is always true. The full design of how guests and staff choose, wait and walk is in [behaviour.md](behaviour.md); package BH builds it in.

| Need | What a child sees | What helps |
| --- | --- | --- |
| Hungry | Hanging ears, an ice cream | A food stall on the way |
| Thirsty | Tongue out, a drop | A drink stall. Much sooner on a warm day |
| Toilet | Wiggling legs | A toilet near. Who drinks has to go later |
| Paper | Looks round with a paper in its paw | A bin, a little way past the food |
| Too hot | Pants in the line | A tree or parasol. **The shade moves with the sun** |
| Wet | Shakes itself | A parasol, a tent. Half of them bring an umbrella; ducks and penguins like puddles |
| Long waiting | Sits down | Another ride, a bench |
| Afraid (version 2) | Shrinks back, or runs ahead | Calm and wild rides side by side. Nobody has to dare anything |

Later: families who stay together, an ice cream before the coaster (a green face, a moment on a bench, and it is over), a lost cuddly toy that the sun finds back, a quiet corner.

**At most three balloons at once,** two on a phone, the largest group first, and one for a place. They do not blink and do not run out. From 19:00 on none asks for anything: a stall hardly serves anybody then. Who turns the sun back sees them again. **A balloon answers what is put down:** when the worked-out day has somebody from it at the new thing within a minute, it flies there within a second and turns pink, also while the sun stands still; when the first has it, it bursts into hearts. One that nothing helped stays, and hops once in its place when the thing was too far. After a burst a group that misses the same again gets a new balloon, at the earliest a minute after the thing was put down. Who got something has a heart over the head for a moment ([research/happy.md](research/happy.md)).

## 6. Areas, rides and giants

| Area | From | Light and colour | Rides | Giant | What it adds |
| --- | --- | --- | --- | --- | --- |
| Meadow | Start | Fresh green | Carousel, caterpillar train, teacups | | Pip starts here |
| Flower garden | 200 | Pink and yellow | Sunflower wheel, swan pond, giraffe slide | Elephant | It stays cool around her on a warm day, and once a day she sprays water |
| Beach | 900 | Sand and turquoise | Octopus ride, water slide, a third | Octopus | Holds up its arms as a roof when it rains |
| Forest | 3000 | Dark green, light between leaves | Frog tower, turtle ride, climbing nets | Giraffe | Sees everything, finds cuddly toys |
| Red rocks | 7000 | Orange, on a terrace | New ones, such as balloons | Turtle | Walks with visitors on her back; the child draws her way |
| Snow mountain | 13000 | White and blue, on a terrace | Three new, such as a sledge | Mountain goat | Rings a bell; while it sounds, shy animals dare something wild |

- Every giant sleeps under its cloud from the first day, and something of it sticks out. When the cloud goes she wakes slowly, as the real animal does. From then on she is a ride as well.
- A giant does her trick once a day, at the hour the child chooses with the sun. Whoever is near comes to look.
- **All six areas are in the land from version 1,** so a park from then still fits later. Clouds that no version opens yet stay closed. Hearts go on counting. Nothing says "more is coming".

**New rides that wait for no area:** swing boat, chair swing, mine train, story corners, tumble house, little cars, story ride. The owner asked for the rides that children know from a day out and that were missing here. On the free island they are there at once. On the own island they come one at a time ([plan.md](plan.md), "New rides").

**Water is laid as a path is.** A line is a stream, a round a lake, a path over it a bridge. Boats find their own way on it: lily boats first, then a coaster that ends in the water, and five more. Nobody can fall in. How it works leads in [water.md](water.md).

**Every ride** is recognised at a glance from above and is finished from all sides, because a child rides past it in 3D. It moves with the rhythm of the real one, on the slow side, and it is empty when nobody is in it.

## 7. The coaster, and riding along

**One stroke of a finger makes a coaster.** Station, lift, hills, supports and closing the loop come by themselves. Then a hill can be pulled higher or lower. Every track works. It bends round what stands there. It comes on day two.

**A small sign in the line is a piece of a real coaster:** a curl is a looping, curls in a row a corkscrew, a snail a helix, waves a row of hills, a sharp point a steep drop. It stands up while the finger still draws, and afterwards it can be made larger, smaller, into something else, or taken away. Tunnel, splash and more follow. The whole list: [loops.md](loops.md).

![Left the park in pixels, right the same place from the first car](pictures/park-and-ride.jpg)

**Riding along.** Pip sits in the first car and waves. A tap, and the picture sinks from above to the car behind his ears, and the child rides through its own park, in the same pixels, among its own visitors. It can look round and get off at any moment. The ride starts slowly. In calm motion the picture only fades, and nothing shakes. Version 1 rides along on the coaster, in the train, in the Sun Clock and in the Moonflower, in the swing boat, where the view tips with the boat, and on the chair swing, where it flies out with the chair and the swing turns a little slower meanwhile. Wheel, swan boats and giants may follow.

## 8. Following, photos and regular guests

**Follow somebody.** A tap on a visitor and the picture comes close, so that they are about twice as large, and walks along softly with them all day, into a ride too. A small arrow bobs above their ears, also through whatever stands in front. Pinching still works, and closing the card goes back to the view from before. Its book shows in small pictures what it did and still wants. Its card is small: its face with what it wears, the book, where it is going as a picture, and the camera. What grows in front of it makes way, and a tree or a stall of the child's there is drawn half away.

**Photos.** The camera button puts the moment in Pip's album; while somebody is followed the photo is of them, without the arrow. A photo leads back to that moment, also to the park as it was then. There that day goes by again, the park can only be looked at, and one large button leads home to today, which is as it was left. No empty places, no list to complete. At most 30 for each island.

**Regular guests** come back again and again; a child knows them by something small. Each has three wishes, one after the other, about a place and a moment. So they fit only in a game where the sun can be turned. A wish stays as long as the child likes, there is no list, and one that comes true gives a portrait of the guest: with their seat and enough of the ride round them to know it, their face seen, no bubble and no thought in it (and now and then a new colour, once there is painting: not in version 1). The day is known, so a program can check each wish.

| Guest (version 1) | First wish | Second | Third |
| --- | --- | --- | --- |
| The shy rabbit | Watch the carousel from a bench first, then get on | An ice cream on that bench | The coaster, once, with Pip |
| The mouse in the raincoat | See the sea, from a wheel that stands near it | Jump in three puddles on a rainy day | The wheel when the lamps go on |
| The old mole | A whole day in the shade | A bench under a tree near the pond, at noon | The fireworks, from a bench |

Twelve in version 2, 24 in version 3.

## 9. Help, and when it goes wrong

- **Help in three steps,** one for each tap on Pip: the balloon with the largest group lights up; Pip points at what helps; Pip puts it down himself. What Pip puts down can be undone like everything else.
- Without a balloon Pip suggests something nice to do, never something that must be done.
- Never a buzzer, a cross or "wrong". Pip never blames the child, and never says that something is still missing.
- Something new comes at most once a day, from day two on ([onboarding.md](onboarding.md)).

## 10. Screens

| Screen | Contents |
| --- | --- |
| Start | As in the other Pip games: globe, speaker and gear in the top row, Pip as the sun, the name, one large yellow Play that shows which island it opens, beside it that island's free one. Below it the three islands, each with the face of a visitor. Behind it the park of the last visit, in its evening light; on the first visit the empty island at sunrise. While there is no picture of that park, a painted island in the same pixels. In a browser tab that can show the whole screen, a button for it stands before the speaker (pips-engine `ui/base/fullscreen.js`); the settings have the same as a switch. An iPad has neither, because a drag there would leave the full screen: its settings name the home screen instead. |
| Park | Top: Home, run and pause, the arc with the sun, the camera and Pip's backpack (album, turning the view, settings). Balloons in the park. Bottom: the Build button, which opens one tray with rides, stalls, green, path, coaster and party, Undo after a step, with Redo beside it after an Undo, and Pip as the help button ([screen.md](screen.md)). Above it Pip's words, with read-aloud. Zoomed far out, a small sign with Pip's face stands over him. On a device on its side the buttons stand at the sides |
| Evening card | Low, at the edge. The park stays in view |
| Visitor | A small card with who it is, its book, the camera and "ride along" when it sits in a coaster |
| Ride or stall (RI) | A small card with how many guests came today and the last five faces, each with a heart or what they miss; a tap opens a few more numbers ([research/ride-info.md](research/ride-info.md)) |
| Album | Photos, the newest first. Tapping one shows it large, with a button back to that moment |
| Riding along | Only "get off" |
| Settings, grown-ups corner | The same names, order and texts as in the other Pip games. Also: calm balloons off. The title, Back and the close button stay at the top while a page scrolls, and an arrow at the foot says that there is more |
| How it is going | The first part of the grown-ups corner, behind the sum, as pips-engine draws it (its `docs/parents.md`). Tiles: the minutes of the last seven days, the rides and the stalls in the park played last (names behind a tap, green with them), and an invitation to let the child show the park. No score and no number of days to reach. Four weeks of days, on this device only; starting again empties them |

Buttons at least 52 px, nothing under 44; what is put down never asks for a precise finger. A finger may slide a little while it taps: up to 24 px on the park, 30 px on a button. A second quick tap in the same place does not press a button that has only just come there. A thumb that lies still on the park does not hold up a tap of another finger. A line that is let go on a button or past the edge is drawn up to where it left the park; a line under which the device is turned is let go. Everything also works with the keyboard: a marker walks over the tiles with the arrows, Enter puts down, Escape lets go.

A play-time limit never stops a day halfway. A break is only a nudge.

**A phone on its side** is not played on. A picture over everything asks to hold it upright, with one line that is also read aloud where reading aloud is on. The park stands still meanwhile and goes on where it was when the phone is turned back (`src/ui/base/turn.js`). A phone is a touch screen with a short side under 600 px; a tablet and a computer keep both ways up.

## 11. Look, movement and sound

![The park in the evening, with lamps](pictures/evening.jpg)

- **Pixels with real light.** Everything is made as a 3D model first, then drawn to pictures with their shape and depth. So sun, shade and lamps really fall on it during play. Light from morning to night, golden late in the afternoon, blue in the evening.
- **Colour is never the only sign.** Each need has its own picture and its own posture; everything reads in grey.
- **Animals:** look up first how the real one moves. Feet never slide. A visitor's mood shows in its ears and posture. Rabbits hop, ducks and penguins waddle, hedgehogs take short steps. They walk upright, as in the pictures the owner chose, with the rhythm of their own kind.
- **Pace:** the owner found motion too fast in earlier games. Start on the slow side.
- **Weather:** warm air, a shower that can be seen coming (a small cloud on the arc of the sun, dark clouds over the sea), umbrellas in all colours that make way for each other, puddles in which ducks paddle and penguins hop, everything a little darker after rain, and then a rainbow for a short while.
- **Evening:** lamps one after the other, then the fireworks, without flashes: one rocket, then single ones, pairs and a bouquet, over what the child looks at, lighting the park under them; while they go, the balloons over the park fade and the building buttons step back until a finger comes; hearts that drift to the clouds.
- **Sound:** each ride plays its own voice of the same tune, and you hear the park round the place you look at. Every sound tells something. Sound is off the first time, with one friendly invitation; off means off, also for reading aloud.
- **Calm motion** (the system's setting or the game's own switch): no flying picture, no shaking, no flashing. Everybody still walks and rides, because that shows what happens.

## 12. Three versions

| Version | What is in it | Done when |
| --- | --- | --- |
| **1. Meadow and garden** | Six rides, the coaster, a train through the park, the Sun Clock and the Moonflower. The free island. Food, drink, toilet, bins, shade. Ordinary, warm and rainy days. Turning and moving what stands there, and turning the view. Turning the sun, following, album, riding along in 3D, on the coaster, in the train, in those two, in the swing boat and on the chair swing. The elephant. Three regular guests. Three themes. Six small secrets, and a soft return after a pause. Dutch and English | It runs smoothly on a real iPad, and a child plays the first day without an explanation |
| **2. Beach and forest** | First what the child makes itself: parties, rides of one's own, a park that grows, tours, hide and seek ([lasting.md](lasting.md)). Then rides of beach and forest, octopus and giraffe. Courage, school trips, families, the lost cuddly toy, the green face. Twelve regular guests | Every kind of day played in twenty parks |
| **3. Rocks and mountain** | Islands with a question. Six rides, turtle and goat, terraces, a cricket with a violin, a parade. All 24 guests. 16 languages | Everything finished, then to `main` |
| Later | More themes, another landscape, making ice creams, riding along in wheel and giants | Only when children ask for it |

## 13. What is not proven

No child has played this. One old iPad has been measured, with the park of the sketch and not the game ([progress/M0.md](progress/M0.md)). That a wish holds a child longer than a balloon is an expectation. In the child test we look at five things: does a child see that the sun can go back and that an animal then does something else? Does it help somebody by itself, or would it rather build? Does it follow an animal, and go back to a photo? Are two rides a day too few? What does it want to return to on day three?

**What was dropped,** and why: stalls that move at noon (at most 1 in 100 visitors happier), money, prices and paying staff (sums, little joy at 7), things that break, thieves, pushing in (not Pip). Turning the view was dropped too, for its memory; it can be done after all ([view.md](view.md)).
