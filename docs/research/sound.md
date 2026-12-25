# Better sound from the same engine

Written on 2026-12-25. The game plays its music itself, without recordings, and that stays so. The question was: with the notes given, what makes them sound more like played instruments, at no cost a tablet feels? This builds on the research of the earlier games (written tunes, built notes, one room, a glue compressor); what that rejected stays rejected: AudioWorklet, recordings, HRTF, moving panners, a second echo.

**Nobody has listened to any of this. Everything below is read or measured.**

## A yardstick that was not there before
The twelve tracks behind the tunes are finished mixes of just this kind of music. So for each theme the long-term spectrum (thirds of an octave, 63 Hz to 16 kHz) and the width of our mix were laid beside those of its own track.

| | Tracks | Before | After |
| --- | --- | --- | --- |
| 63 to 126 Hz | | 6 to 9 dB too little | 6 to 8 dB too little |
| Around 250 Hz | | 5 dB too much (muddy) | 2 dB too much |
| 1.6 to 2.5 kHz | | 3 to 5 dB too little | within 2 dB |
| 5 to 8 kHz | | 3 to 6 dB too much (hiss of the shaker) | from 2 dB too much to 4 too little |
| Left and right alike (correlation, middle) | 0.76 | 0.46 | 0.70 |

The figures are the middle of eleven themes against their tracks. One theme can lie further off, because it has other instruments than its track. The bass stays light: a tablet cannot play it, and it would only cost room. As one figure for the whole curve the distance went from 5.4 to 4.8 dB, so this is a mix nearer to the tracks and not the same mix.

## What was done, and why
| Change | Source | Cost while playing |
| --- | --- | --- |
| **A body round every string.** A string's overtones pass the resonances of a violin, a small bass, a box or a piano's board, which stay put while the pitch moves. So no two notes have the same colour | The idea of commuted synthesis: put the body in the note once, beforehand ([Smith, CCRMA](https://ccrma.stanford.edu/~jos/cs/)) | None: it is in the built note |
| **Two-stage decay** for plucked strings: a quick part and one that stays behind | Known from the piano: [coupled strings](https://ccrma.stanford.edu/~jos/CoupledStrings/Coupled_Piano_Strings.html), Smith, CCRMA | None |
| **Softer is also duller.** The tune, the lines, the chords and the bells pass one of three lowpasses, 3.4 to 8.6 kHz, by how hard a note is played, moved a little by chance, so a repeated note seldom sounds the same twice (what samplers do with takes in turn, without their memory) | [Round robin](https://www.musicradar.com/tuition/tech/what-is-round-robin-sampling-617087) | Three filters for each seat, shared. One for each note was tried first: it made all the music 45% dearer to compute |
| **Playing rules:** louder towards tense chords and tense notes, a breath of at most 75 ms before a leap and between equal notes, long notes lean a little | [Friberg, Bresin and Sundberg 2006](https://www.ac-psych.org/en/download-pdf/volume/2/issue/2/id/17), KTH; listeners liked small amounts better than an even performance | None |
| **Wandering timing:** each layer drifts a few thousandths of a second round the beat instead of jumping by chance for each note | [Hennig and others 2011](https://doi.org/10.1371/journal.pone.0026457) | None |
| **A wide pad from one buffer:** the same loop left and right, a sixth of a wave apart, so that one speaker loses nothing | Our own; measured in `tests/audio/express.test.js` | One source more for each note of the pad |
| **The room** is half alike in both ears, a little softer, and gets no bass | The tracks: ours was much wetter and wider | One filter |
| **Mix:** -4 dB at 250 Hz, +5 dB under 120 Hz, open to 12 kHz, seats nearer to the middle, a darker and softer shaker | The tracks | One filter |

## Looked at and left
- **A room of velvet noise** ([Välimäki and others 2017](https://doi.org/10.3390/app7050483)): sounds smoother than ordinary noise when it is sparse, and is cheaper for engines without a fast convolver. Ours has one and is dense, so there is nothing to win.
- **More takes of every note:** 0.5 MB for each lead, for what the three tones largely do as well.
- **Soft saturation:** without oversampling it folds high notes back, with it it costs too much for an old tablet.
- **Dither, 24 bit:** below what a tablet can play.

## What it costs
Memory for the built notes went down, not up, because dull instruments (soft piano, bass, pad) are now built at 16 kHz: see `docs/progress/MU2.md` for the figures.

## Not known
How it sounds: to an ear, on an iPad Air 2, on a cheap Android tablet, on one small speaker. The sources are about real instruments and grown listeners.
