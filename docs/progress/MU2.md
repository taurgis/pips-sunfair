# MU2: The owner's tunes, and better sound

Status: done. Nobody has listened to it before it went in; everything below is measured.

The owner made twelve tracks with Google Flow Music (AI) and approved them for the game in advance. Their tunes, chords, keys and tempos replace the eight tunes that Claude wrote (MU). No recordings: `src/audio/music/tunes.js` holds the notes. The Moonflower's waltz stayed until 2026-12-30, see below.

## The tunes
| Theme | Key in the game (track) | Tempo (track) | What was changed |
| --- | --- | --- | --- |
| start | F | 96 (96) | an octave lower |
| meadow | C | 99 (98) | an end for the question; the second part of the track as the answer, F for F sharp |
| garden | F | 99 (100) | one bar smoother. The track is in four, not in three as asked, so the garden is no waltz any more |
| garden, second tune | F | 99 (100) | takes turns with the first, every four phrases |
| beach | F | 99 (100) | an end that comes home |
| wood | C (A) | 99 (98) | up to C, to fit its neighbours |
| red rocks | A minor | 99 (99) | G for G sharp; an end that comes home |
| mountain | F | 99 (100) | the last bar |
| evening | F | 80 (80) | the answer an octave lower. Also in four |
| Christmas | F, C where the place is in C | that of the place (100) | an octave higher |
| Chinese New Year | F or C (G) | that of the place (100) | the last bar |
| Halloween | D or A minor | that of the place (99) | C for C sharp |

How much of each tune stands in its track, by length, at the place it was taken from (same note, at most a sixteenth off): 78 to 100%, against 19 to 47% for other bars of the same track. The meadow moved furthest.

- **Minor.** A tune may now come home to the sixth degree (`home` in `tunes.js`); its question stays open on the third. The tests ask the same of it as of the others.
- **Two tunes in turn** (`other`, `tunesOf` in `lines.js`): the garden's two, and in a dressed place the feast's and its own.
- **The Sun Clock** ticks at the new tempo and strikes six notes of the new tune of the meadow.

## The Moonflower's waltz (2026-12-30)
A thirteenth track replaced the waltz that Claude wrote, a fourth higher (C to F). It is at exactly 80 beats and really in three, so the light in her petals still beats with it. Its form is that of the show: the first part twice, the second part, the first part again. A bar of the track's quiet lead-in opens it, and the C from its last bars closes it.
- 95% of the notes, by length, stand in the track where they were taken from, against 26% for other bars of the track (at most 56%).
- As loud as the old waltz (-26.9 LUFS with the park's evening tune under it), and it fits in the 49 seconds.
- The track's second part has one chord outside the key, on the way to D minor. It stays: the park's tune is hardly heard under the show. The test allows its C sharp over that chord only.

## Tests that changed on purpose
All rules for a tune are as strict as before, and now also run over every feast in every place. Changed: the tunes of garden and evening are in four, so two tests count other bars; a feast has its own tune; where another tune begins, after a breath, it may lie up to two octaves off.

## Better sound
What was tried, why, and what was left: [research/sound.md](../research/sound.md). In short: bodies round the strings, softer is duller, playing rules, a wide pad, a drier room, and a mix set beside the tracks.

| | Before | After |
| --- | --- | --- |
| Notes in memory, whole park (limit 8.5 MB) | 8.1 MB | 7.8 MB |
| The same, dressed | 3.7 to 5.6 MB | 2.9 to 4.8 MB |
| Notes in memory, start (limit 6 MB) | 4.6 MB | 4.6 MB |
| Making all notes of the park, desktop | 145 ms | 130 ms, in slices of 5 ms |
| Computing 20 s of the busiest meadow, desktop Chromium | 1.4 to 1.6 s | 1.8 to 2.0 s |
| Six times slower: the first step, and steps over 16 ms in 40 s of the meadow | 55 to 77 ms, 2 or 3 | 64 to 72 ms, 2 or 3 |
| Loudness of the places and the start | -21.4 to -23.7 LUFS | -23.2 to -23.8 LUFS |

So playing costs a quarter to a third more than before, all voices together; a voice that is not heard still costs nothing. The download does not change in a way that counts: only code was added.

## How it was checked
`npm run verify` is green, and so are the browser tests of playing and of coming up (Chromium). `tools/sound-levels.mjs` measured the start, all places and the effects: all within their limits. The hearing range, rubbing, gaps and joins of all tunes, in every place, dressed and not: `tests/audio/`.

## Not checked
By ear, any of it. A real iPad Air 2, a Galaxy Tab A8, one small speaker. Safari only runs in the tests of the whole game. Nobody who celebrates Chinese New Year has listened.

## For the other Pip games
Everything in `partials.js`, `express.js`, the tones and the pad of `engine.js`, `reverb.js` and the mix of `mixer.js` fits them: they have the same engine. Their themes then need their loudness set again.
