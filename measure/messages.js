/** The words of the measuring page. The measured lines themselves are data, not text. */
const messages = {
  nl: {
    checkTitle: 'Pip’s Sunfair: kijk dit toestel na',
    checkIntro: 'Wacht tot er Klaar staat. Zie je hieronder een weide met bomen? Tik dan op Kopieer de tekst '
      + 'en stuur die door. Er wordt niets vanzelf verstuurd.',
    checkRunning: 'Bezig…',
    checkDone: 'Klaar.',
    title: 'Pip’s Sunfair: meet dit toestel',
    intro: 'Zet eerst de energiebesparingsmodus uit. Tik dan op de knop en blijf op deze pagina: het duurt zo’n drie minuten. '
      + 'Tik af en toe even op het scherm, zodat het niet uitgaat. Daarna kopieer je de tekst. Er wordt niets vanzelf verstuurd.',
    introOne: 'Zet eerst de energiebesparingsmodus uit. Tik dan op de knop en blijf op deze pagina: '
      + 'het duurt minder dan een minuut. Daarna kopieer je de tekst. '
      + 'Er wordt niets vanzelf verstuurd.',
    introGame: 'Zet de energiebesparingsmodus uit en het geluid aan, want je hoort de muziek van het spel. Tik dan op de knop en blijf op '
      + 'deze pagina: het duurt ongeveer twee minuten. Tik daarna op Kopieer de tekst en stuur die door. Er wordt niets vanzelf verstuurd.',
    go: 'Meet dit toestel',
    resume: 'Ga verder',
    again: 'Opnieuw meten',
    copy: 'Kopieer de tekst',
    copied: 'Gekopieerd',
    select: 'Houd de tekst ingedrukt en kies Kopieer.',
    running: 'Bezig met {name} ({n} van {total}). Laat het scherm aan.',
    done: 'Klaar. Kopieer de tekst en stuur hem door.',
    closed: 'De pagina is tussendoor gesloten. Wat al gemeten is, staat hieronder. Tik op Ga verder, of stuur de tekst zo door.',
    device: 'het toestel', day: 'de dag', park: 'het park', steps: 'de stappen', turning: 'de draaiende attracties',
    format: 'de plaatjes', ride: 'de rit', music: 'de muziek',
    memory: 'het geheugen', start: 'het starten', quiet: 'het rustige park', full: 'het volle eiland', newday: 'een nieuwe dag',
    aboard: 'de rit op de achtbaan',
  },
  en: {
    checkTitle: 'Pip’s Sunfair: check this device',
    checkIntro: 'Wait until it says Done. Do you see a meadow with trees below? Then tap Copy the text '
      + 'and send it on. Nothing is sent by itself.',
    checkRunning: 'Working…',
    checkDone: 'Done.',
    title: 'Pip’s Sunfair: measure this device',
    intro: 'Turn Low Power Mode off first. Then tap the button and stay on this page: it takes about three minutes. '
      + 'Touch the screen now and then, so it does not switch off. After that, copy the text. Nothing is sent by itself.',
    introOne: 'Turn Low Power Mode off first. Then tap the button and stay on this page: '
      + 'it takes less than a minute. After that, copy the text. Nothing is sent by itself.',
    introGame: 'Turn Low Power Mode off and the sound on: you will hear the music of the game. Then tap the button and stay on this page: '
      + 'it takes about two minutes. After that, tap Copy the text and send it on. Nothing is sent by itself.',
    go: 'Measure this device',
    resume: 'Go on',
    again: 'Measure again',
    copy: 'Copy the text',
    copied: 'Copied',
    select: 'Press and hold the text and choose Copy.',
    running: 'Measuring {name} ({n} of {total}). Keep the screen on.',
    done: 'Done. Copy the text and send it on.',
    closed: 'The page was closed on the way. What was measured is below. Tap Go on, or send the text as it is.',
    device: 'the device', day: 'the day', park: 'the park', steps: 'the steps', turning: 'the turning rides',
    format: 'the pictures', ride: 'the ride', music: 'the music',
    memory: 'the memory', start: 'the start', quiet: 'the quiet park', full: 'the full island', newday: 'a new day', aboard: 'the ride on the coaster',
  },
};

export const language = (tags) => (String(tags?.[0] ?? '').toLowerCase().startsWith('nl') ? 'nl' : 'en');

export function translator(lang) {
  return (key, values = {}) => (messages[lang][key] ?? key).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
}
