# More room for the park: the play screen

Design of 25 December 2026. It is built in steps (section 11). **Built:** steps 1 to 5: the free part of the park is measured (`src/ui/play/free.js`), the slim sun, Build with its tray and the hand (`src/ui/play/dock.js`), the backpack (`src/ui/play/pack.js`), Pip's words as his balloon, the plate, the two cards, riding along on the ride, stepping back (`stepback.js`) and the park that slides under a finger at the edge (`src/input/edge.js`).

## 1. What was wrong

At rest 13 buttons stood round the park on day 9 and took 18% of an iPad on its side. With a row open it was 31%, in the evening 28%. What took most: two rows of cards at the bottom, a sun bar of 640 x 84 px that was mostly empty, and five buttons that are seldom used.

## 2. The idea

**The screen shows what the child does now, and nothing else.** Watching, choosing, holding something, walking along and the evening each have their own few buttons. The same places on every screen, also on a phone on its side.

| Moment | Top left | Top middle | Top right | Bottom left | Bottom right |
|---|---|---|---|---|---|
| Watching | Home | Run, faster, sun | Camera, backpack | Pip | **Build** |
| Choosing a kind | same | same | same | Pip (not on an upright phone) | Tray with the kinds, and a cross |
| Choosing a thing | same | same | same | same | Tray with the things, and a cross |
| Something in the hand | same | same | same | Pip | What is held, with a cross; Undo beside it |
| Following | Home | Run, sun | | | The visitor's card, in the middle |
| A ride or stall chosen with a tap (RI) | Home | Run, sun | | | Its card, in the middle |
| Riding along, from the tap on | The cross | | | | |
| Evening | | Sun | | | The evening card, in the middle |

## 3. The parts

**Build.** One yellow button with a hammer and the word. The largest on the screen: 100 x 80 on a tablet, 84 x 72 on a phone. The number on it says how many rides are on the cart; without rides, no number. For a left hand it changes places with Pip.

**The tray.** One row, never two. First the kinds (Rides, Stalls, Green, Path, Coaster, Party), each with its word. A tap on a kind puts its things in the same place. In front stands the kind in yellow with a small arrow: back to the kinds.
- On an upright phone the kinds stand in two rows of three, so that each is about 97 x 66 with a readable word.
- Build opens at the kind that was used last. In [a review of a city builder](https://www.imore.com/pocket-city-review), starting at the beginning each time was the complaint.
- The tray closes with the cross, with a tap on empty grass, or when something is chosen. It stays open while the park is pushed. While the first cart of day one is being emptied, a tap on the grass does not close it: a first tap is often just a look.
- No cart or bench chip any more. The cart is the number on Build and on Rides; free friends are a number on Stalls.
- Path has nothing to choose before water comes (day 9): a tap goes straight to the hand. From then on its row is Path, Water, Grass, like the rails with coaster and train.
- A row that goes on shows half a card at its end. **On an upright phone** (30 December) the tray is as wide as the screen. Cards that all fit when they stand a little closer are all shown, in letters of 14 px, a long name over two lines. Else the row fills the tray and is cut at its edge; where that would fall between two cards, they grow until it goes through one. Cards with room to spare share it.
- Pip's hand on an upright phone comes from the side to a button low on the screen, so that its picture and word stay in sight.
- **Below 375 px wide** the cross stands over the end of the tray, so that the three rides of day one fit. Undo and Redo stand to its left, and while one of them is there Pip's words go to the top, so that what was just put down stays in sight.
- Green: first what answers a balloon of today (bin, bench, parasol, shelter and the like; not the trees), with what is asked for now in front. Then the last four that were planted, trees, flowers, and other things, with a thin line between the groups. The order is made as the row opens and stays while it is open, so that no card moves under a finger.

**In the hand.** The tray goes away, and the thing is shown in the place of Build, in yellow, with a small cross. A tap on it opens the tray at that kind; a tap on the cross lets go. The cross answers over at least 44 x 44. After a ride or stall has been put down: back to watching. While the first cart is being emptied (day one), the tray comes back by itself as long as rides are left on it.

**Undo** stands beside the hand and beside Build, and only while the last step was less than about 20 seconds ago or something is in the hand. It still lights up and hops after Take away. The keyboard has it always.

**Redo** is there after an Undo, for whoever tapped it by mistake, until the child changes something ([research/undo.md](research/undo.md)). It is yellow and gives one hop when it comes. It stays when another tool is chosen, the tray closes or the game goes to the background; like Undo it does not live through a reload or a way home.
- **Undo never moves.** Redo has its place between Undo and Build also while it is not there, so a finger that taps Undo again and again stays on Undo. While there is something to put forward, Undo stays too: dimmed when there is nothing left to take back.
- **Something put down after undoing too much loses nothing.** Redo is gone then, but the steps that were taken back stay among the steps back: one Undo takes the new thing away, the next one gives the park as it was before the first Undo.

**The sun (built).** A slim bar with only the sun, the moon at its end and the shower on a rainy day: no marks of what was missed. It is 38 px high on a tablet and 34 on a phone, at most 400 wide on a tablet, with a sun of 46 or 40 that stands out over it. **The area that answers is 64 px high,** from the edge of the screen down, over the whole length. Run stands at its left end, away from the evening.
- The evening comes only by dragging, or by a tap on the little moon at the end of the bar. A tap elsewhere stops at 19:30. A finger nearer to the sun than to the moon takes the sun.

**Faster (built, EX1).** A round button with arrows beside run: 1, 3 or 6 times, then 1 again. At 3 and 6 it is yellow and pressed in, with three arrows at 6, so the speed is told apart in grey. From 600 px wide and high it stands between run and the sun's bar; on a phone under run. On a phone on its side it stands beside run. For a left hand it goes along with run, and where run is away, so is this. When the day goes back to 1 by itself: [explaining.md](explaining.md), section 3. A sun that is turned back by a balloon or by Pip rolls there in sight; in calm motion the park fades, and an arrow back stands on the bar for a second.

**The backpack** ("Pip's backpack") holds the album, the book "Zo werkt het" ([explaining.md](explaining.md), section 5), turning the view and the settings, with words; on a small screen two by two. It opens under the finger and closes after a choice or a tap beside it. After a photo the picture flies into it, so that a child sees where photos go. While the view is turned, the button that turns it also stands under the backpack: the way back has to be in sight.

**Riding along** is a button on the ride itself (`src/app/ride-here.js`): a round one above the station until the child has ridden once, and above the little train that was tapped. A chosen coaster, Moonflower or Sun Clock has it beside Turn, Move and Take away. It stays on the card of a visitor. From the tap on, all of the play screen goes, the button, Pip's hand and his words too: only the round cross is left, top left, where Home was. It breathes while the ride is made ready.

**Pip's words** come out of Pip: a balloon beside him, as wide as the words, with the speaker in it. The picture, the words and the speaker stand in one row, however short the words are. They go away by themselves after 5 seconds plus 0.3 for each word, and when the child does what they say. What must be answered (an offer) stays. After that a small dot on Pip says that a tap brings them back. On an upright phone with the tray open the words stand right above it, and over Undo and Redo while one of them is there (below 375 px wide: at the top). Words at the top of an upright phone stand under both rows of buttons, as wide as the screen: no line of the first days takes more than four rows there, down to 320 px (`zones.e2e.mjs`). Nothing important is said only in words, so nothing is lost. The letters are 16 px on a phone, 15 below 340 wide and 19 on a tablet; on day one 18, 16 and 22, with a picture 44 px high. Words stay as long as they are read aloud.

**The speaker is never dead.** With sound on it reads the line, or Pip chirps it where the device has no voice for the language. With sound off it is struck through: a tap then puts a yellow "Sound on" under the line, and the next one puts the sound on and reads. With sound off and no voice there is no speaker. The speaker on the evening card and the picture of where a visitor is going do the same (`ui/play/speaker.js`).

**Turn, Move, Take away** become one plate, with a line before Take away. They keep clear of Pip's words, of balloons, of a guest's thought and of the thing itself. A guest's thought steps back while something is chosen. What was only just put down keeps its plate for five seconds, or until the child pushes the park or takes the sun.

**The card of a ride or stall (RI)** comes when a child taps one: its picture and name, how many guests it had today, and the faces of the last five with a heart or what they miss. A tap anywhere on it opens the rest as tiles ([research/ride-info.md](research/ride-info.md)). Build, Pip and Undo are away meanwhile, as with a visitor's card.

**The visitor's card** is one row, at most 430 wide on a tablet. The cross is at least 52 x 52 with 8 px beside the camera. When who is followed has gone home, the card says goodbye for a moment and closes by itself, and the view goes back to where the child was looking.

**Wishes** hang in small balloons (48 px, the button 52 wide), so that they cover less of the park than the buttons. One hangs for a place: where two are within 6.5 tiles, the larger group shows and the other comes after it. A balloon that would hang in front of a ride stands beside it, at most 150 px from its place (`src/app/hanging.js`). The one that a hand points at is larger. It has a picture and no number. A balloon that was helped is pink with a small heart at its corner, and hangs over what helped it; a tap on it lets the sun go on. While something is in the hand, the balloons it is for sway.

**Hearts** (`src/ui/play/hearts.js`) are only to look at: over who will get something at the new stall, over who got something, and when a balloon bursts. At most eight visitors at once have one, and nothing answers a finger there.

**The evening card** has the question in it instead of in a second box, with the speaker beside it. On a wide screen it is one row. It says how many visitors were happy, under some of their faces, and a bar of hearts fills up to the cloud that is next: no fraction and no sum. Home is gone, because Stop does the same. A finger counts on its buttons after 0.6 seconds and a pause of half a second in the taps, at the latest after 2 seconds; a key counts at once. The cards of the choice of a beginning wait 0.6 seconds (`pips-engine/ui/play/settle.js`). Where the list of beginnings or the album goes on below, its last row fades out under an arrow.

**Stepping back.** While a finger pushes the park, draws or drags something, everything but the tray fades to a quarter in 0.2 s and lets the finger through. Once the finger is lifted it answers again, and half a second later it is back in full. After 10 seconds without a touch, Home, camera and backpack fade to half. **Nothing disappears by itself, and a faded button at rest still answers.** With the keyboard nothing fades. In calm motion it changes without a transition.

**The first view** of day one on an upright phone is nearer to the gate than on a tablet, so that the gate and Pip are in sight ([onboarding.md](onboarding.md)). A tall phone (860 px and up) opens closer too: it would see the head of a sleeping giant sticking in at the edge. Once a ride stands, and on a tablet, a park opens where it did.

## 4. Sizes

What is drawn may be small; what answers may not. Give each button an unseen edge (`::after`) up to the edge of the screen and to half the space between two buttons, so that there is no dead strip.

| | Tablet: drawn, answers | Phone: drawn, answers |
|---|---|---|
| Build, hand | 100 x 80, 112 x 92 | 84 x 72, 92 x 80 |
| Kind in the tray | 92 x 86 | 97 x 66 |
| Thing in the tray | from 90 x 86 | from 76 x 76 |
| Home, camera, backpack | 56, 64 or more | 48, 60 or more |
| Run | 48, 56 x 64 | 44, 52 x 58 |
| Faster | 48, 56 x 64 | 44, 52 x 57, under run |
| Sun | bar 38, answers 64 high | bar 34, answers 64 high |
| Pip | 72, 84 | 60, 68 |

Words in the tray at least 16 px on a tablet and 14 on a phone; when a language needs more room the card grows, and under 13 the word goes over two lines.

## 5. The free part of the park is measured (built)

`src/ui/play/free.js` gives the boxes of the buttons that are there now and the largest part of the park that none of them covers. It measures only when something on the play screen changed. Balloons, the thoughts of guests, the bells and the offer of the train, the bin and the buttons of what is chosen, and the first view of a park use it instead of fixed numbers. A balloon whose place lies under a button stands beside it and points to the place with its hand. That hand never lies over the sun's bar, run or faster.

## 6. What the first days need

- **Day one starts with the tray open at Rides:** the three rides are in sight and the carousel wiggles. So Build is learnt by closing and opening it, not by finding it.
- **Pip's hand must be able to point at something that is folded away.** When its button is in a closed tray, it points at Build, then at the kind, then at the thing. One function does this for `coach-lessons.js`, `help.js` and `say(line, { point })`.
- Something new in the tray wiggles on Build first.
- Keep the `data-key` names (`tab-rides`, `item-carousel`, `sun`, `undo`, `help`): the browser tests, Pip's hand and the children that the computer plays use them. New: `build`, `tray-close`, `hand`, `bag`.

## 7. Pushing with something in the hand

**A tap puts it down, a finger that slides pushes the park (built, 26 December).** The first choice was that one finger carries what is in the hand, with a park that slides at the edge of the screen. The owner, planting bins all over the park, missed pushing it: with a thing that stays in the hand for the next one, going elsewhere is what a child does most. So now it is the same with full and with empty hands:

| The finger | does |
|---|---|
| taps, also when it slides up to 24 px or stays long | puts down what it lit |
| slides further than 24 px | pushes the park. What it lit goes dark, nothing is put down, and the thing stays in the hand |
| lies still for half a second and then goes on | carries what is lit, to look for the right place. A soft tick says so |
| lands on what is held with Move, and goes on | carries it at once, as it does with what is chosen |
| draws a path, water, a coaster or a train | draws. Two fingers push the park meanwhile |

With empty hands a tap may slide the same 24 px before the park is pushed. A mouse, and a finger that carries or draws, go at once. Two fingers push and zoom always, also slow ones that lay still first. **When a finger that carries or draws comes within 48 px of the edge, the park slides along,** after a moment and slowly at first. A finger still never has to aim: the place lights up as it lands. Undo and the cross stand right beside it for the bush too many. The child test looks at this.

**Green or red, on the tiles under the finger (built, 30 December).** Until then what did not fit went to the nearest place that did, up to five tiles away, and the owner could not follow it. Now nothing jumps: what is put down or carried follows the finger tile by tile, as in other building games. This holds for rides, stalls, benches, bins and all that is planted, also with the keys.

| It | looks | letting go |
|---|---|---|
| fits | its tiles filled green, a whole edge | puts it down |
| does not fit | its tiles filled bright red, a broken edge and a cross; where certain tiles are in the way, a cross on each of them, in fuller red, also just outside, as on the grass in front of a ride. Pip says why at once, in his bubble | does nothing but that Pip's words are read out, with read-aloud on. Something new stays there, red, and the finger that lands on it takes it on; something moved goes back to where it stood |

Red and green differ in shape too (broken edge, crosses). Where no tile is to blame, such as grass without a path beside it for a bin, one cross lies over all of it. The park still turns a stall or ride to the path by itself, at that place. Pip's own offers and hands still look for the nearest place.

**A coaster with no room where it was drawn (built, 1 January 2027).** Until then the planner looked further and further, and the coaster could turn up across the island. Now it comes at most five tiles from its line, or not at all. Then the round stays where it was drawn: station and rails, the rails red, crosses on what is in the way, and Pip says to carry it (`src/app/coaster-carry.js`, `src/core/park/here.js`). It is carried as anything else: a finger on it takes it along, a tap elsewhere brings it there, the arrow keys walk it. It is green where its round fits about there; the rails may then bend a little differently, and the station may go to another side of the round, where there is room for it. Where it is green, letting go or Enter lays it; on red it stays in the hand. The bin beside it gives the drawing up. The tray is folded meanwhile.

**What it reaches lights up on the paths (built, 26 December).** The owner could not see where a bin, a bench or a toilet has to go, as a city builder shows so clearly. So while a food, drink or toilet stall, a bin or a bench is in the hand, or is chosen in the park, the paths say it, without a word:

| On the path | means |
|---|---|
| light green, small white diamonds | one of these is near enough already |
| warm yellow, larger ringed diamonds, a dark and white edge | the one in the hand would add this |
| only the edge, over green | the one in the hand, or the chosen one, reaches this too |
| plain stone | nothing is near |
| a white bubble with the cup, the toilet bowl, the ice cream or the drop | here somebody missed it today. It becomes a tick when the one in the hand reaches there |

- After letting go the new part glows yellow for half a second and turns green. The colour is a veil: the stones shine through, and everybody walks over it.
- It tells the rules of the day and changes none (`src/core/day/reach.js`, tested tile by tile against the day): a bin 4 tiles as the crow flies, a stall 110 steps over the paths (27 tiles; on the first day 40 steps, 10 tiles), a bench 50 steps.
- Only what the child has seen of the day is told. A bubble in the green means that one is near and still too busy: another one helps.
- A tick says "reached", and never "happy": pink and hearts are for who was really helped. While it is lit, no other wishes hang over the heads.
- A bench shows no bubbles: it helps who finds nothing to choose, not who waits long. What only decorates shows nothing. A parasol and a shelter do not show their shade yet.

## 8. Small ones
- A fade at the bottom of the settings when there is more below.
- The left hand on a phone on its side comes by itself, because the places are the same everywhere.

## 9. How much it helps

Share of the screen under controls, day 9 (first number before, second in the drawing of the design):

| Screen | Nothing open | Rides | Stalls | Green |
|---|---|---|---|---|
| iPad on its side 1024x768 | 18, **5** | 24, **8** | 26, **10** | 34, **14** |
| The same in Safari 1024x698 | 20, **6** | 27, **9** | 29, **10** | 37, **15** |
| iPad upright 768x1024 | 16, **5** | 22, **8** | 24, **10** | 28, **11** |
| iPad Pro on its side | 10, **3** | 14, **5** | 15, **5** | 22, **10** |
| Phone 375x667 | 22, **10** | 35, **16** | 36, **17** | 36, **17** |
| Phone on its side 667x375 | 24, **12** | 36, **18** | 38, **20** | 39, **24** |

Other moments, before and in the drawing: something in the hand 32 to 6 (iPad on its side) and 35 to 11 (phone); following 16 to 7 and 28 to 14; evening 28 to 14 and 51 to 32; drawing a coaster 21 to 2 and 28 to 3. Buttons at rest on day 9: 13 to 7.

## 10. Done when

1. The table above, measured in the built game, is within 2 points of the drawing on every screen. A browser test holds it: at rest at most 7% on 1024x768 and 12% on 375x667, with the green row open at most 17 and 20.
2. Every button that answers is at least 52 px, with no dead strip to the edge, measured by `elementFromPoint`.
3. No balloon, bell, offer or tool lies under a button, in any state, on the screens of the checklist.
4. Day one still goes as in [onboarding.md](onboarding.md): the five children of `first-day.e2e.mjs` reach the evening, also the one with only a keyboard.
5. From watching to a planted tulip takes four taps the first time (Build, Green, Tulips, grass) and three when Green was used last.
6. Words fit in all languages that exist (`words.e2e.mjs`), at 320 px too.
7. A finger that drags the sun from its lower edge (64 px down) holds it. A tap at the right end does not make it evening.
8. Looked at in grey and with calm motion, and shown at 375x667 and 1024x768, before and after.

**Not proven:** no child and no real iPad has tried this. The risk is that a child does not find something that is folded away. In websites, hidden menus were found over 20% less often than visible ones ([Nielsen Norman Group](https://www.nngroup.com/articles/hamburger-menus/)). That is why Build is the largest button, in colour, with a word, and is open at the start. The child test asks: after closing the tray, does it find Build again by itself? Does it find its photos?

## 11. Order of the steps

1. `free.js`, and balloons, bells and tools on it. Works with the old layout too. **Built.**
2. The slim sun with its large area, the evening by dragging. **Built.**
3. Build, tray and hand, with Pip's hand and the first days. This is one push: half of it is worse than none. **Built.** For a left hand on a phone on its side the column of camera and settings changes sides too.
4. Backpack, words, plate, visitor's card, evening card. **Built,** and the smaller wishes with it.
5. Stepping back, and the park that slides at the edge. **Built.**

## 12. Where the ideas come from
- Apple, [Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls): show and hide controls with what the player does, let players touch things in the game instead of adding buttons, put seldom-used ones at the top and often-used ones near the thumb.
- City builders on tablets: [Pocket City](https://www.imore.com/pocket-city-review) has one Build button that opens the kinds. Its successor is [praised on iPad and iPhone](https://toucharcade.com/2023/04/18/pocket-city-2-review-mobile-iphone-ipad-premium-city-builder/), but "some things feel a bit too buried in menus": so at most two steps here.
- [Toca Builders](https://joanganzcooneycenter.org/?p=10255), for children: no menus full of small icons; what a tool does should be plain from its picture.
- Thumbs on a tablet: near the palm is most comfortable, the middle and top left least ([study with 16 adults](https://pmc.ncbi.nlm.nih.gov/articles/PMC7641204)). So Build stands in a lower corner.
