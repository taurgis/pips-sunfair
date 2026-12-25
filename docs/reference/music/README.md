# Music for Pip's Sunfair: eight tunes and the voices of the rides

**The game has moved on:** since 2026-12-25 it plays other tunes, from tracks of the owner, with better sound ([MU2](../../progress/MU2.md)). `src/audio/music/` leads. What stands here is how the first eight tunes and the voices of the rides came to be.

Made on 2026-12-24. For the other Pip games the owner supplied tracks. **These tunes were written by an AI (Claude) for this game,** at the owner's request and based on the other games, and approved by the owner in advance. The owner may still replace them. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings.

All tests here are green in a copy of Pip's Burrow (develop 45b7f25). Everything below is measured, not heard.

## The idea

- Every ride plays its own voice of the same song. Five voices: `ground` (always there), `carousel`, `coaster`, `calm`, `stall`.
- All tunes grow from the same four notes, one-two-five-three: the sun climbs and is turned back a little. In the evening they come backwards.
- The six places share one tempo (98) and keys that differ by at most one sharp or flat between neighbours. The evening differs by at most one from every place.

| Theme | Place | Key | Beats | Tune | Coaster | Calm |
| --- | --- | --- | --- | --- | --- | --- |
| `menu` | start screen | F | 96, 4/4 | organ, thumb piano | none, plays the usual arrangement | |
| `meadow` | meadow | C | 98, 4/4 | organ | marimba | clarinet |
| `garden` | flower garden | F | 98, 3/4 | flute | thumb piano | soft piano |
| `beach` | beach | F | 98, 4/4 | marimba | thumb piano | clarinet |
| `wood` | wood | C, sounds A minor | 98, 4/4 | clarinet | thumb piano | soft piano |
| `rocks` | red rocks | B flat, sounds G minor | 98, 4/4 | thumb piano | marimba | clarinet |
| `mountain` | snowy mountain | F | 98, 4/4 | celesta | marimba | soft piano |
| `evening` | evening, everywhere | F | 80, 3/4 | celesta | thumb piano | clarinet |

## Which ride plays what (proposal)

| Voice | What it is | Rides |
| --- | --- | --- |
| `carousel` | the tune | what turns: merry-go-round, sunflower wheel, octopus ride, turtle ride |
| `coaster` | climbs and dives | what runs or drops: own coaster, caterpillar train, slides, frog tower, mine cart, sledge |
| `calm` | long notes | what floats, sways or is climbed: teacups, swan pond, swinging boat, climbing nets |
| `stall` | bells, shaker, wood block | stalls, and a giant when she is awake |
| `ground` | bass, chords, pad | the place itself, also when it is empty |

## What to do with it

1. Take `src/audio/` of Pip's Burrow (develop 45b7f25 or later). Its engine only plays written tunes, which is what this builds on.
2. Copy the `.js` files here over `src/audio/music/`. New files: `park.js`, `voices-park.js`. Replaced: `tunes.js`, `themes.js`. Changed a little: `song.js` (three functions exported, hands park themes to `park.js`), `engine.js` (`setVoices`, going on in the same bar), `bank.js` (keeps the notes of the whole park).
3. Take the tests from `tests/`; `park.test.js` is new. The helpers are Burrow's.
4. In the game:
   - `engine.setTheme(place)` for the place in the middle of the screen. It changes on the next bar line. Change only when the new place has been in the middle for about two seconds, or it flickers at a border.
   - `engine.setVoices({ carousel, coaster, calm, stall })`, each 0 to 1: how near the nearest ride of that kind is. It glides in about half a second, so it may be called often. A voice below 0.04 is not scheduled and costs nothing.
   - `src/audio/index.js` needs a door for `setVoices`; it is not written here.
   - Building time (`build()`) as in Burrow: only when nothing moves. A moving park is never quite still, so decide what "still" means (for instance: no finger on the screen).
5. README and `THIRD_PARTY_NOTICES.txt` name the origin, in the words above. The text of the other games (Google Flow Music) is not true here.

To correct a note, change it in `tunes.js` and run the song test. How loud a voice is: `mix` in `themes.js`.

## How the voices are written

- The tune is written by hand in `tunes.js`, and varied by `lines.js` as in every Pip game.
- `coaster` and `calm` are written anew for every phrase against the tune that plays then (`voices-park.js`): of all lines on a fixed rhythm the cheapest one, with rules for steps, chords, parallels and rubbing. So they never loop, and always fit.
- `park.js` puts everything together. No layer comes and goes by itself; the park does that.

## Checked

- Tests: 42 of 42 green (song 13, music 10, instruments 10, park 9). Among them, over 160 bars and several seeds: no tune, coaster, calm voice or chord is struck a semitone from another, the coaster and the calm voice never lose a note, the ground alone and each voice alone keep moving, at most 0.65 s without a new note with everybody on.
- Loudness, all voices, 24 s, 3 seeds, on Burrow's mix: start -21.8, meadow -23.1, garden -22.9, beach -23.2, wood -22.7, red rocks -23.4, mountain -22.9, evening -22.8 LUFS. Burrow, measured the same way: -20.9 to -22.9. Series target -21 to -25. The ground alone is about -28, the ground with one kind of ride -24 to -28, so an empty corner is softer than a busy one. Peaks stay at or under -10 dB.
- No dip of 14 dB longer than 0.05 s, for all voices, the ground alone, and each voice with the ground.
- Going from place to place and voices joining and leaving: no jump in the sound sharper than an ordinary pluck, and no drop in level (62 s and 2 x 44 s rendered).
- Not shrill: the centre of the sound lies at 450 to 920 Hz, Burrow's at 250 to 960.
- Memory: 7.7 MB for the notes of all seven park themes together, 4.4 for the start. The other games stay under 6 for one theme. On purpose: going to and fro would otherwise build up to 2.2 MB again each time. If memory is short, let `bank.js` keep only the notes of the theme that plays (3 to 4 MB).
- Work: 40 s of music with everybody on takes 4.4 to 6.4 s to compute in desktop Chromium, against 2.8 to 4.9 s for Burrow, measured the same way. So it is somewhat heavier; fewer voices cost less. Writing a phrase takes about 0.3 to 1 ms, at most 4.
- Likeness: compared with 42 tunes of the other Pip games and 23 well-known melodies (written down from memory, so a rough net). The longest shared run of steps is 7 notes, without the same rhythm; between the other games 95% share 6 or fewer. No search in a melody database was done.

## Not checked

By ear. Safari, a real iPhone or iPad, above all the oldest one with a full park on screen. Together with the effects of the game, which do not exist yet. Effects take their pitch from `harmonyTonic(theme)`.
