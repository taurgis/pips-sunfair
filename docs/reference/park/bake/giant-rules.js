// Sketch 2, "living rides". Big animals come to the meadow of their own will. What one gives, a neighbour needs.
export const GIVE = { elephant: ['water'], tree: ['leaf'], cow: ['ice', 'paper'], goat: ['clean'], turtle: [], octopus: [], giraffe: [] };
export const WANT = { elephant: ['leaf'], tree: [], cow: ['clean'], goat: ['paper'], turtle: ['water'], octopus: ['water'], giraffe: ['leaf'] };
export const SHY = { cow: 'elephant', turtle: 'goat' }; // rather not beside
/** places as [x, z] with the neighbours of each. */
export const LEVELS = [
  { name: 'De schildpad wil nat zijn', line: 'Wat de een geeft, heeft de ander nodig. Zet ze naast elkaar.', at: [[-3, 1.2], [0, 1.9], [3, 1.2]], near: [[1], [0, 2], [1]], who: ['turtle', 'elephant', 'tree'] },
  { name: 'Papier is lekker', line: 'De koe geeft ijs. Maar wie ruimt de papiertjes op?', at: [[-3, -1.6], [0, -2.4], [3, -1.6], [-3, 1.8], [0, 2.4], [3, 1.8]], near: [[1, 3], [0, 2, 4], [1, 5], [0, 4], [1, 3, 5], [2, 4]], who: ['turtle', 'elephant', 'tree', 'cow', 'goat', 'giraffe'] },
  { name: 'Een volle wei', line: 'Zeven op de wei, en iedereen heeft een wens.', at: [[-3.2, -2], [0, -2.6], [3.2, -2], [0, 0.1], [-3.2, 2], [0, 2.8], [3.2, 2]], near: [[1, 3, 4], [0, 2, 3], [1, 3, 6], [0, 1, 2, 4, 5, 6], [0, 3, 5], [4, 3, 6], [2, 3, 5]], who: ['turtle', 'elephant', 'tree', 'cow', 'goat', 'giraffe', 'octopus'] },
  { name: 'Jouw wei', line: 'Een lege wei. Wie wil je uitnodigen?', own: true, at: [[-3.2, -2], [0, -2.6], [3.2, -2], [0, 0.1], [-3.2, 2], [0, 2.8], [3.2, 2]], near: [[1, 3, 4], [0, 2, 3], [1, 3, 6], [0, 1, 2, 4, 5, 6], [0, 3, 5], [4, 3, 6], [2, 3, 5]], who: ['turtle', 'giraffe', 'octopus', 'elephant', 'cow', 'goat', 'tree'] },
];
/** seats[i] = who stands on place i. Gives for each place what is missing and who is too near. */
export function look(level, seats) { return seats.map((w, i) => { if (!w) return null; const by = level.near[i].map((n) => seats[n]).filter(Boolean); return { lacks: WANT[w].filter((x) => !by.some((b) => GIVE[b].includes(x))), shy: by.includes(SHY[w]) }; }); }
export const solved = (level, seats) => look(level, seats).every((r) => (r || level.own) && !r?.lacks?.length && !r?.shy) && (!level.own || seats.filter(Boolean).length > 4);
export function* orders(a) { if (a.length < 2) { yield a; return; } for (let i = 0; i < a.length; i++) for (const r of orders([...a.slice(0, i), ...a.slice(i + 1)])) yield [a[i], ...r]; }
