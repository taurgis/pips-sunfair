# EX3: "Zo werkt het", the book in Pip's backpack

Status: done. 31 December 2026.

## Built
- A fourth choice in the backpack, "Zo werkt het". On a small screen the choices lie two by two.
- A tile for each topic of the day, with a dot on what came after the book had first been open, and a card: a small moving picture, the line, the speaker and "Laat zien" where it can be done now (`src/ui/guide/`, fetched when it is first opened).
- "Laat zien": Pip's hand shows it step by step in the child's own park (`src/app/guide.js`, `guide-show.js`). It puts nothing down. A tap elsewhere ends it, and does what it does.
- What is dragged goes along with the finger on the card: the sun, the park, and the line that grows for a path, a coaster, the train and a pond.
- While the book is open the sun stands still. While the book or its hand is out, the coach waits.
- A tap on Pip with nothing to help or suggest points at the backpack. The first visit to the free island says it once.

## "Done when"
- **The topics of the day and no others.** `tests/ui/guide.test.js` for every day; in the built game 10 tiles on day 1, 18 on day 9 and on the free island.
- **Words on tiles.** Bouwen, Pad, Achtbaan, Feest, Trein and Water stand on buttons or cards. The others are for what has no word on the screen: a round button with only a picture, a gesture, a balloon, the clouds. "Vriendjes" is not the tab's word ("Kraampjes"), because the card is about the friends.
- **"Show me" for every topic, on a phone and a tablet.** `tests/e2e/zz-guide.e2e.mjs`: 17 topics at 375x667 and 1024x768; `clouds` has no "Show me". The hand is there within a second, on something in sight, one hand at a time, and doing what it shows ends it.
- **Keyboard, names, calm, grey, without sound, focus.** Keyboard and focus back in the same test. Every button in the book has a name. Looked at in calm motion (two still pictures) and in grey (the dot is a ring), also a row of ten pictures of each drag picture. No line is only spoken.
- **64 px and letters of 16.** Measured in the same test.
- **320x568.** Nothing sticks out to the side; the tiles and the card scroll, with the arrow that says so.
- **Size.** The first download grows by about 1 kB as sent (2.4 kB unpacked). The book is 18 kB of script and 7 kB of style.
- **On film:** see the thread that reviews the films.

## Other than designed
- The tile is "Pad", the word of the button.
- The line of `feast` says to tap what to dress up: choosing a party alone dresses nothing.
- `bench` shows a tap, not a drag: in the game a friend moves over when Pip offers it, nobody drags one.
- `change`, `cart` and `bench` have two lines. `cart` and `clouds` have lines of their own on the free island.
- In the evening the card covers the backpack, as it did: the book is there after "Nog kijken".
- `src/app/menus.js` did not change. Changed beside the design's files: `contracts/screens.js` (`onGuide`), `game.js`, `coach.js` (one line: it waits while the book or its hand is out), `help-words.js`, `ui/play/messages.js`, `ui/play/pictures/screen.js`, `ui/play/coach-hand.js`.
- `coach-hand.js` now brings a card that lies past the end of its row into sight. That was so for the coach's hand too.

## Lessons met
- Nothing over the park takes a finger: the hand never does.
- Colour is never the only signal: the dot, the pressed button.
- A test counts ticks, not seconds of a busy machine.
- A short text and a picture before many words: tiles, then one card.
- The build's minifier made `animation: 4.5s linear infinite` into `animation: none`. Give the parts one by one, and look at the built game.

## Not checked
- No iPad, no phone, no Safari by hand, and no child.
- No sound was heard.
- The moving pictures were looked at in films and stills, not by a child who has to understand them.
- "Show me" was tried on one park of day 9 and on a computer, not on a full park.

## Changes needed in files of others
- None.

## For the other Pip games
A book in which the guide shows each thing again in the child's own game suits every game with more than one gesture.
