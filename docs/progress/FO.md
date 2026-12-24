# FO Following and the album

Status: done.

A tap on somebody and the picture walks along all day, with a small card: the face with what it wears, the little book in
pictures, where it is going as a picture, and the camera. The album shows the photos, the newest first. "Back to that
moment" plays that day again, in the park as it was then, with one large button home to today.

`app/follow.js` and `follow-card.js` (walking along), `app/album.js`, `moment.js` and `past.js` (photos and the visit to
one), `ui/album/`, `ui/play/guest.js` with `follow.css` and `pictures/follow.js`.

## The "Done when" lines

- **From a photo in a park that has changed since, the picture is the same, weather and theme too, for 50 photos on
  random parks.** `tests/app/photos.test.js`: 50 parks thrown together, a photo at a random moment, then the weather, the
  theme and much of the park changed twice, and the photo read back from the save. The park, theme, kind of weather,
  shower, tick, view, who is followed and the place and doing of everybody and every friend are the same.
- **Coming back changes nothing of today.** The same file: after a visit, with pushing, zooming, tapping and placing in
  between, the save, the sun, the view and the buttons are as before. The park of today never leaves `desk.park` and is
  not saved while a child is away. `tests/e2e/follow.e2e.mjs` walks the same way through a real browser.
- **Following survives a change of the plan: the same animal, one step at most.** `tests/app/follow.test.js`: 25 parks,
  ten changes at once while somebody is followed; the card stays on the same animal with the same things on, at most one
  tile from where it was.

A photo keeps a short mark of where everybody was. When the rules of the day have changed and the day comes out with
another mark, the card there shows the old picture with "The day looked a little different then". Tried with a mark made wrong,
not with rules that really changed.

## Lessons

- *Words cut off at 320 px and on a phone on its side:* looked at at 320 × 568, 375 × 667, 667 × 375 and 1024 × 768, in
  Dutch. The card is two rows on a phone, so names and the book keep their room.

## What I did not check

- No real phone or iPad, so nothing about speed. Pictures were taken in a browser without a graphics chip.
- Not compared pixel by pixel: water and wind move by the clock of the screen, not by the hour of the park.
- The words only in Dutch and English. No child has played it.
- What stands in front makes way only for wild growth and for the child's stalls and things that give shade or keep dry.
  A ride can still hide whoever walks behind it for a moment.
- The album with 30 photos on a slow device.

- When this was pushed, one test of others failed on `develop` with and without these commits: the fullest free island
  in `tests/app/free-island.test.js` (FR) gets two trains where it asks three.

## Changes in files of others

Done here, small: `ui/play/pictures/index.js`, `cards.css`, `play.css`, `play/messages.js` (the words under `follow`) and
`tools/play-states.js` (U1); `render/park/index.js` (PK: making way, and where somebody in a train is); `app/game.js`;
`contracts.js` and `contracts/screens.js`.

- **GU:** a photo keeps the names of the guests of that day (`guests`), and the day of a photo is worked out with them.
- **TR:** `play.follow.*` in `ui/play/messages.js` and `ui/album/messages.js` need the other fourteen languages.
- **A2:** the camera plays `sfx('photo')`.

## For the other Pip games

A "back to then" that is a visit beside today's game, never the game itself turned back, cannot lose anything.
