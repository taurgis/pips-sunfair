/** @file Wiring only: build every module and connect the screens. */
import './polyfills.js';
import './ui/base/index.css';
import { createAudio } from './audio/index.js';
import { createReader } from './audio/read-aloud.js';
import { createBackNavigation } from 'pips-engine/platform/back-navigation.js';
import { createInstall } from 'pips-engine/platform/shell.js';
import { registerPwa } from './platform/pwa.js';
import { watchReplaced } from './platform/replaced.js';
import { getLocale } from './i18n/index.js';
import { createPainter } from './render/gl/index.js';
import { createParkView } from './render/park/index.js';
import { createThemes } from './render/themes/index.js';
import { createDayMaker } from './worker/index.js';
import { onSystemCalm } from './ui/base/calm.js';
import { isDialogOpen } from './ui/base/dialog.js';
import { guardGhostTaps } from './ui/base/ghost-taps.js';
import { countSlidTaps } from './ui/base/slid-taps.js';
import { guardZoom } from 'pips-engine/ui/base/zoom.js';
import { watchButtons } from './app/button-sound.js';
import { createGame } from './app/game.js';
import { LOOK_AT, lookPark } from './app/look.js';
import { guard } from 'pips-engine/app/guard.js';
import { createLoop } from './app/loop.js';
import { watchTurn } from './ui/base/turn.js';
import { createMenus } from './app/menus.js';
import { createParkPictures } from './app/park-picture.js';
import { createPlayTime } from 'pips-engine/app/play-time.js';
import { dayLimits } from './platform/play-limits.js';
import { watchContext } from './app/recovery.js';
import { showStartupError } from './app/startup-error.js';
import { createState } from './app/state.js';
import { attachTestHook } from 'pips-engine/app/test-hook.js';
import { createVoice } from './app/voice.js';
import { warmUp } from './app/warm-up.js';

function boot() {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const root = document.getElementById('ui-root');
  // Before anything else that hears taps.
  guardGhostTaps();
  countSlidTaps();
  // First: the browser offers to install early, and only once.
  const install = createInstall();
  let pwa = null;
  let state = null;

  const audio = createAudio();
  const reader = createReader({
    getLocale,
    isEnabled: () => state.save.readAloud,
    isMuted: () => state.save.muted,
  });
  // For the speaker button beside Pip's words, which also works when reading aloud is off.
  const asked = createReader({ getLocale, isEnabled: () => true, isMuted: () => state.save.muted });
  // That button is never dead: with sound off it offers to put it on (ui/play/speaker.js).
  const speaker = createVoice({ reader: asked, state: () => state, audio });
  // Themes stand between the park and the painter: they dress what it draws (docs/themes.md).
  const themes = createThemes(createPainter(canvas));
  const painter = themes.painter;
  const view = themes.view(createParkView(painter, { sound: (name) => audio.sfx(name) }));
  const back = createBackNavigation();
  const playTime = createPlayTime(() => state, dayLimits);
  const pictures = createParkPictures();
  let leavePark = () => {};

  const game = createGame({
    root, canvas, painter, view, audio, playTime,
    dayMaker: createDayMaker(),
    state: () => state,
    onLayer: back.push,
    onReadAloud: (line) => reader.speak(line),
    onReadAsked: (line) => asked.speak(line),
    speaker,
    onHome: () => goHome(),
    onParkLeft: pictures.left,
    pause: () => new Promise((done) => setTimeout(done)),
    onSettings: () => menus.openSettings('settings'),
  });

  const loop = createLoop({
    board: (dt) => guard(() => game.draw(dt)),
    always: (dt) => guard(() => game.update(dt)),
    onHidden: () => {
      audio.suspend?.();
      guard(() => game.stow());
      playTime.store();
    },
    onVisible: () => audio.resume?.(),
  });

  // A reload would lose the hour of the day, or what a grown-up is typing in a dialog. A park of which something did not
  // come is better off with a new version, and the sun is kept when it is hidden.
  const canApply = () => (!game.isOpen || Boolean(view.missing?.())) && !isDialogOpen();
  const replaced = watchReplaced({ canReload: () => !game.isOpen && !isDialogOpen() });

  const menus = createMenus({
    root, back, reader, install, pictures,
    state: () => state,
    playing: () => game.isOpen,
    onForget: () => game.reload(),
    // The tap is seen first. The start screen stays in front until the land of the park is there.
    onPlay: (island, free, beginning) => new Promise((done) => {
      // A park of this version would get the files of the new one. The page goes, so nothing waits for the answer.
      if (replaced.reload()) return;
      window.requestAnimationFrame(() => setTimeout(() => {
        let shown;
        guard(() => {
          loop.cover('home', false);
          leavePark = back.push('park', () => goHome());
          shown = game.open(island, free, beginning);
        });
        done(shown);
      }));
    }),
    onUpdate: () => pwa?.applyUpdate(),
    sfx: (name) => audio.sfx(name, { keep: true }),
  });
  // Kept while the sound wakes: the tap that asks for it is often the one that wakes it.
  watchButtons(document, () => audio.sfx('button', { keep: true }));

  /** A park to look at, at the address with `#look`: for films and pictures on the developer's machine only. */
  function showLook() {
    loop.cover('home', false);
    leavePark = back.push('park', () => goHome());
    game.look(lookPark(), LOOK_AT);
  }

  function showHome() {
    loop.cover('home', true);
    audio.scene('menu');
    menus.showHome();
  }

  /** From a park to the start screen, by a button or the device's back. */
  function goHome() {
    leavePark();
    playTime.store();
    game.close();
    showHome();
  }

  const applied = () => {
    menus.applied();
    speaker.changed();
  };
  state = createState({ audio, painter }, { onApplied: applied, onCrash: menus.crashed, onTakenOver: game.reload });
  // Safari on iOS zooms some pinches all the same; a page that is zoomed already may be pinched back (ui/base/zoom.css).
  guardZoom();
  watchContext(canvas, {
    onLost: () => loop.cover('lost', true),
    onRestored: () => loop.cover('lost', false),
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  onSystemCalm(() => state.apply());

  state.apply();
  if (import.meta.env.DEV && window.location.hash === '#look') showLook();
  else showHome();
  loop.start();
  // On a phone on its side the game waits.
  watchTurn({ hold: loop.hold, reader });
  // It fades away, except with calm motion (index.html, ui/base/base.css).
  document.getElementById('loading')?.classList.add('is-done');
  warmUp({ painter });
  attachTestHook(game.peek);

  registerPwa({ canApply, onUpdateReady: menus.updateReady })
    .then((registered) => {
      pwa = registered;
    })
    .catch((error) => console.warn('No offline support this time', error));
}

// The engine's unsupported.js, which the build puts in front of the game, sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}
