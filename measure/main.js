/** The measuring page: one button, every section after the other, and one text to copy. */
import '../src/polyfills.js';
import { language, translator } from './messages.js';
import { forget, keep, readKept } from './keep.js';
import { chosen, finished, fresh, recover, textOf } from './report.js';
import { wait } from './frames.js';
import { device } from './device.js';
import { daySection } from './day.js';
import { openSketch } from './sketch.js';
import { parkSection } from './park.js';
import { stepsSection } from './steps.js';
import { turningSection } from './turning.js';
import { formatSection } from './format.js';
import { rideSection } from './ride.js';
import { musicSection } from './music.js';
import { memorySection } from './memory.js';
import { aboardSection, fullSection, newDaySection, quietSection, startSection, tap } from './game.js';

const RUN = {
  device, day: daySection, park: parkSection, steps: stepsSection, turning: turningSection, format: formatSection, ride: rideSection,
  music: musicSection, memory: memorySection, start: startSection, quiet: quietSection, full: fullSection, newday: newDaySection, aboard: aboardSection,
};
/** `?kort` runs through everything in a few pictures: for the test, not for measuring. */
const short = new URLSearchParams(location.search).has('kort');
const only = new URLSearchParams(location.search).get('only');
const sections = chosen(only);
const lang = language(navigator.languages ?? [navigator.language]);
const t = translator(lang);
const $ = (id) => document.getElementById(id);
const stage = $('stage');
let state = null, opened = null, interrupted = false, running = false;

const sketch = () => (opened ??= openSketch(stage));
const closeSketch = async () => {
  if (opened) (await opened.catch(() => null))?.close();
  opened = null;
};

function show(message) {
  const text = textOf(state);
  $('result').textContent = text;
  $('result').hidden = !Object.keys(state.done).length;
  $('status').textContent = message;
  $('intro').hidden = finished(state);
  $('copy').hidden = $('result').hidden;
  $('again').hidden = $('result').hidden;
  $('go').hidden = finished(state);
  $('go').textContent = Object.keys(state.done).length ? t('resume') : t('go');
}

/** label is shown once it has been written down that the section runs: what the screen says is then what is kept. */
async function section(name, label) {
  for (let attempt = 0; attempt < 2; attempt++) {
    state.running = name;
    state.hidden = false;
    state.partial[name] = [];
    interrupted = false;
    await keep(state);
    $('status').textContent = label;
    const note = async (line) => {
      state.partial[name].push(line);
      await keep(state);
    };
    // The memory test comes after everything else: it wants the park gone.
    if (name === 'memory') await closeSketch();
    try {
      const lines = await RUN[name]({ sketch, stage, short, note });
      for (const line of lines ?? []) state.partial[name].push(line);
    } catch (error) {
      console.warn(error);
      state.partial[name].push(`ERROR: ${error.message}`);
    }
    // A page in the background draws nothing, so what was measured then does not count: once more.
    if (!interrupted) break;
    await wait(1000);
  }
  if (interrupted) state.partial[name].push('(the page went to the background while measuring this)');
  state.done[name] = state.partial[name];
  delete state.partial[name];
  state.running = null;
  await keep(state);
}

async function measure() {
  if (running) return;
  running = true;
  document.body.classList.add('busy');
  for (const [i, name] of state.sections.entries()) {
    if (state.done[name]) continue;
    await section(name, t('running', { name: t(name), n: i + 1, total: state.sections.length }));
  }
  await closeSketch();
  running = false;
  document.body.classList.remove('busy');
  window.scrollTo(0, 0);
  show(t('done'));
}

async function copy() {
  const text = textOf(state);
  try {
    await navigator.clipboard.writeText(text);
    $('status').textContent = t('copied');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('result'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('status').textContent = document.execCommand('copy') ? t('copied') : t('select');
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !running) return;
  interrupted = true;
  state.hidden = true;
  keep(state);
});

async function start() {
  document.documentElement.lang = lang;
  $('title').textContent = t('title');
  $('intro').textContent = t(only === 'game' ? 'introGame' : sections.length > 2 ? 'intro' : 'introOne');
  document.body.classList.toggle('game', only === 'game');
  $('copy').textContent = t('copy');
  $('again').textContent = t('again');
  state = (await readKept()) ?? fresh(__BUILD__, sections);
  state.sections = sections; // what was kept by an older page goes on with the sections that are new
  const closed = recover(state);
  if (closed) await keep(state);
  show(finished(state) ? t('done') : closed ? t('closed') : '');
  $('go').addEventListener('click', () => {
    // The game starts its music in the first tap, and only a tap may start sound.
    if (only === 'game' && !running && !state.done.start) tap();
    measure();
  });
  $('copy').addEventListener('click', copy);
  $('again').addEventListener('click', async () => {
    await forget();
    state = fresh(__BUILD__, sections);
    show('');
  });
}

start();
