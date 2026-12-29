/** @file The screens around a park: the start screen, the settings and the cards over them. */

import { dayLimits } from '../platform/play-limits.js';
import { BEGINNINGS } from '../shared/beginnings.js';
import { crashReportsAvailable } from '../platform/crash-reports.js';
import { exportSave, importSave, newerSave, resetProgress, storageWorks } from '../platform/store.js';
import { limitReached } from '../shared/play-time.js';
import { openLayer } from '../ui/base/layer.js';
import { createBeginnings } from '../ui/beginnings/index.js';
import { createHome } from '../ui/home/index.js';
import { createPrompts } from '../ui/prompts/index.js';
import { createSettings } from '../ui/settings/index.js';
import { createIslands, freeOpen } from './islands.js';

/** The screens as they are; a test passes its own, so that it needs no page. */
const SCREENS = { createHome, createPrompts, createSettings, createBeginnings };

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {{ push(kind: string, onBack: () => void): () => void }} deps.back
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {ReturnType<typeof import('pips-engine/platform/shell.js').createInstall>} deps.install
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {(island: number, free: boolean, beginning?: import('../contracts.js').Beginning|null) => void|Promise<void>} deps.onPlay
 *   a promise when the park goes up a moment later: the screen stays until then
 * @param {() => boolean} deps.playing a park is on the screen
 * @param {() => void} deps.onUpdate
 * @param {() => void} deps.onForget progress was reset or restored
 * @param {(name: string) => void} deps.sfx
 * @param {ReturnType<typeof import('./park-picture.js').createParkPictures>} [deps.pictures] the parks as they were left
 * @param {typeof SCREENS} [deps.screens]
 */
export function createMenus({
  root, back, reader, install, state, onPlay, playing, onUpdate, onForget, sfx, pictures, screens = SCREENS,
}) {
  let updateReady = false;
  /** A crash that no grown-up has been asked about yet. */
  let crashed = false;
  let leaveSettings = () => {};
  /** The island that is played, or was until the start screen came back. */
  let played = null;
  const islands = createIslands(state);

  const prompts = screens.createPrompts({
    onLayer: back.push,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
  });

  /** A choice in the settings. Switching the sound on is answered at once. */
  function choose(patch) {
    const wasMuted = state().save.muted;
    state().change(patch);
    if (wasMuted && patch.muted === false) sfx('button');
  }

  /** More play time today, stored at once. */
  function giveExtraTime() {
    state().keep({ playToday: dayLimits.more(state().save) });
    state().store();
  }

  /** The sum, and then more time. @param {() => void} granted runs after the right answer only */
  function moreTime(granted) {
    prompts.askGrownUp(() => {
      giveExtraTime();
      granted();
    });
  }

  /** @param {'settings'|'grownups'|'language'} name @param {{ part?: string }} [options] which part of the corner */
  function openSettings(name, options) {
    openLayer(back.push, 'settings', (leave) => {
      leaveSettings = leave;
      settings.open(name, options);
      return settings;
    });
  }

  function askAboutCrash() {
    const { crashReports, crashPromptDismissed } = state().save;
    // Never over an open park: the question waits for the start screen.
    if (!crashed || playing() || crashReports || crashPromptDismissed) return;
    crashed = false;
    prompts.crash({
      // The switch is in the corner, beside what is sent; it stays off until a grown-up turns it on.
      onGrownups: () => openSettings('grownups', { part: 'about' }),
      onNo: () => state().change({ crashPromptDismissed: true }),
    });
  }

  /** A card that says so, with the way to more time behind the sum. @param {() => void} then what was tapped */
  function tired(then) {
    prompts.tired({ onMoreTime: () => moreTime(() => prompts.added({ onPlay: then })) });
  }

  /** A park is on its way: a second tap on Play does nothing. */
  let going = false;
  /** Counts the ways out of the start screen and back: a park that comes after its child went back closes nothing. */
  let turn = 0;

  /** Today's time is used up: Play says so, and a grown-up can add some right there. */
  function play(island, free, beginning = null) {
    if (going) return;
    if (limitReached(state().save)) {
      tired(() => play(island, free, beginning));
      return;
    }
    played = { island, free };
    const leave = () => {
      closeCards();
      home.close();
    };
    const later = onPlay(island, free, beginning);
    if (!(later instanceof Promise)) {
      leave();
      return;
    }
    going = true;
    const mine = ++turn;
    later.finally(() => {
      if (mine !== turn) return;
      going = false;
      leave();
    });
  }

  /* ------------------------------------------------ the choice of a beginning, on the way to a free island */

  /** Which island's cards are on the screen; null while they are not. @type {number|null} */
  let cardsOf = null;
  let cards = null;
  let leaveCards = () => {};

  function closeCards() {
    if (cardsOf === null) return;
    cardsOf = null;
    leaveCards();
    cards.close();
  }

  /** Back to the start screen. */
  function backFromCards() {
    turn += 1;
    going = false;
    closeCards();
    home.open();
  }

  function openCards(island) {
    cards ??= screens.createBeginnings(root, {
      cards: () => [null, ...BEGINNINGS].map((name) => {
        const card = islands.card(cardsOf, name);
        // Begun anew, the picture is still the one of the park that can come back.
        return { name, ...card, picture: (card.changed || card.undo) && pictures ? pictures.of(cardsOf, name ?? 'free') : null };
      }),
      onPick: (name) => play(cardsOf, true, name),
      onAnew: (name) => islands.anew(cardsOf, name),
      onBack: (name) => islands.back(cardsOf, name),
      onClose: backFromCards,
    });
    cardsOf = island;
    leaveCards = back.push('beginnings', backFromCards);
    home.close();
    cards.open();
  }

  /** The free island asks first where to begin. */
  function choosePlace(island) {
    if (going) return;
    if (limitReached(state().save)) tired(() => choosePlace(island));
    else openCards(island);
  }

  const home = screens.createHome(root, {
    getState() {
      const { islands: all, last, muted, soundChosen } = state().save;
      return { islands: all.map(Boolean), free: all.map(freeOpen), last, muted, soundChosen, updateReady };
    },
    ...(pictures ? { picture: pictures.of } : {}),
    onPlay(island, free) {
      // Playing without answering is a no, as in the other games: the question comes once.
      if (!state().save.soundChosen) state().change({ muted: true, soundChosen: true });
      if (free) choosePlace(island);
      else play(island, free);
    },
    onSettings: () => openSettings('settings'),
    onLanguage: () => openSettings('language'),
    onSound: (muted) => state().change({ muted, soundChosen: true }),
    onUpdate,
    onSfx: sfx,
    onLayer: back.push,
  });

  /** The free island has a balloon switch of its own, off until it is turned on: it is the switch on that island. */
  const onFree = () => playing() && Boolean(played?.free);

  const settings = screens.createSettings(root, {
    getSave: () => (onFree() ? { ...state().save, balloons: state().save.freeBalloons === true } : state().save),
    onChange(patch) {
      if (!onFree() || !('balloons' in patch)) return choose(patch);
      const { balloons, ...rest } = patch;
      return choose({ ...rest, freeBalloons: balloons });
    },
    onReset() {
      state().replace(resetProgress(state().save));
      pictures?.forget();
      onForget();
    },
    onExport: exportSave,
    onImport(text) {
      const restored = importSave(text);
      if (restored.status === 'ok') {
        state().replace(restored.save);
        pictures?.forget();
        onForget();
      }
      return restored.status;
    },
    storageWorks,
    newerSave,
    hasVoice: () => reader.hasVoice(),
    onVoices: (listener) => reader.onVoices(listener),
    onSfx: sfx,
    installWay: () => install.way(),
    offlineReady: () => install.offlineReady(),
    onInstall: () => install.ask(),
    onInstallChange: (listener) => install.onChange(listener),
    onExtraTime: giveExtraTime,
    onLayer: back.push,
    crashAvailable: crashReportsAvailable,
    onClose() {
      leaveSettings();
      if (!playing()) home.refresh();
    },
  });

  return {
    moreTime,
    openSettings,
    showHome() {
      turn += 1;
      going = false;
      closeCards();
      home.open();
      // Back from a park with today's time used up, such as after the last day: say why it ended.
      const left = played;
      played = null;
      if (left && limitReached(state().save)) tired(left.free ? () => choosePlace(left.island) : () => play(left.island, false));
      else askAboutCrash();
    },
    /** A choice was applied, maybe one that the start screen shows. */
    applied() {
      if (playing()) return;
      if (cardsOf === null) home.refresh();
      else cards.refresh();
    },
    crashed() {
      crashed = true;
      askAboutCrash();
    },
    updateReady() {
      updateReady = true;
      if (!playing()) home.refresh();
    },
  };
}
