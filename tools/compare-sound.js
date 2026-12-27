// What Sunfair adds to the engine's script for comparing sound before and after (`npm run compare:sound` in
// pips-engine): the park, which the shared script does not know. Only what the game says to its sound.

const RIDES = ['carousel', 'coaster', 'teacups', 'swan-pond', 'giraffe-slide', 'sunflower-wheel', 'elephant', 'icecream'];
const near = (kinds, how = 1) => kinds.map((kind, i) => ({ kind, near: how - (i % 3) * 0.2, side: (i % 3) - 1, playing: true }));
const AREAS = ['meadow', 'garden', 'beach', 'forest', 'rocks', 'snow'];

/** @param {{ audio: any, then(seconds: number, run: () => void): void }} script */
export function more({ audio, then }) {
  const park = (voices, place) => () => audio.around(voices, place);
  then(2, () => audio.setMix({ master: 1, music: 1, sfx: 0.8 }));
  then(0.1, () => audio.scene('park'));
  then(0.1, () => audio.day(300, 'sun'));
  // Every place, and the garden long enough for both of its tunes.
  for (const area of AREAS) {
    then(0.1, park(near(RIDES), { area }));
    then(area === 'garden' ? 60 : 14, () => {});
  }
  then(0.1, park(near(RIDES), { area: 'meadow', evening: true }));
  // Voices that leave, one too far to be heard, and a finger that drags the sun.
  then(14, park(near(['carousel']), { area: 'meadow' }));
  then(8, park(near(['coaster'], 0.02), { area: 'meadow' }));
  then(8, park(near(RIDES), { area: 'meadow', dragged: true }));
  then(6, park(near(RIDES), { area: 'meadow' }));
  // The feasts.
  for (const [feast, area, evening, seconds] of [['christmas', 'meadow', false, 50], ['lunar', 'meadow', true, 25], ['halloween', 'forest', false, 25]]) {
    then(0.1, park(near(RIDES), { area, evening, feast }));
    then(seconds, () => {});
  }
  then(0.1, park(near(RIDES), { area: 'meadow' }));
  // A show with a tune of its own, which then stands still and goes.
  then(8, () => {});
  const flower = (show) => ({ kind: 'moonflower', show, near: 0.9, side: 0, playing: true });
  for (let at = 0; at < 30; at += 0.25) then(0.25, park([...near(['carousel'], 0.6), flower(at)], { area: 'garden' }));
  for (let i = 0; i < 8; i++) then(0.25, park([flower(30)], { area: 'garden' }));
  then(4, park([], { area: 'garden' }));
  // The park round you: day, weather, water, animals, and riding along.
  then(3, () => audio.day(0, 'sun'));
  then(8, () => audio.day(1200, 'sun'));
  then(8, () => audio.day(900, 'rain', { rain: 1 }));
  then(8, park(near(['train', 'train-bell', 'train-whistle']), { area: 'beach', sea: 1, water: 1, animals: { rabbit: 200, duck: 120, mouse: 100 } }));
  then(14, () => audio.along(1));
  then(8, () => audio.along(0.2, { lift: true }));
  then(8, () => audio.along(0.5, { brake: true }));
  then(6, () => audio.along(null));
  // Away and back: the start screen, silence, and the park again.
  then(4, () => audio.scene('menu'));
  then(8, () => audio.scene('park'));
  then(8, () => audio.setMuted(true));
  then(4, () => audio.setMuted(false));
  then(8, () => audio.suspend());
  then(4, () => audio.resume());
  then(8, () => {});
}
