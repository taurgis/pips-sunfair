// One drawing for every wish and thing: used on the page as SVG and in the park as a balloon above somebody.
const I = {
  bin: '<path d="M13 17h22l-2.6 24H15.600z" fill="#5fb07a"/><path d="M10 12h28v6H10z" fill="#8bd3a0"/><path d="M20 8h8v4h-8z" fill="#8bd3a0"/><path d="M20 23v12M28 23v12"/>',
  litter: '<path d="M11 27l5-12 11-4 10 7 1 12-9 9-13-2z" fill="#fff"/><path d="M18 20l7 5-5 8M30 17l-3 8 7 4"/>',
  tree: '<path d="M21 28h6v14h-6z" fill="#a8744d"/><circle cx="24" cy="18" r="13" fill="#6cc35a"/><path d="M17 19c1-4 4-6 7-6"/>',
  tent: '<path d="M5 26C7 13 15 7 24 7s17 6 19 19z" fill="#5fb7e8"/><path d="M17 26C17 16 20 9 24 7c4 2 7 9 7 19z" fill="#fff"/><path d="M24 26v15"/>',
  ice: '<path d="M15 23l9 20 9-20z" fill="#f0b566"/><circle cx="18" cy="17" r="7" fill="#ff9dbb"/><circle cx="30" cy="17" r="7" fill="#fff3c9"/><circle cx="24" cy="11" r="7" fill="#fff"/>',
  fries: '<path d="M14 7l3 16M21 5l1 18M28 5l-1 18M35 8l-3 15" stroke="#ffc928" stroke-width="6"/><path d="M11 20h26l-3 22H14z" fill="#ff6a55"/>',
  drink: '<path d="M13 16h22l-3 26H16z" fill="#5fc4ee"/><path d="M11 12h26v5H11z" fill="#fff"/><path d="M25 12l4-9h5"/>',
  drop: '<path d="M24 5c8 11 13 17 13 24a13 13 0 0 1-26 0c0-7 5-13 13-24z" fill="#5fc4ee"/><path d="M17 30c0 4 3 7 6 7"/>',
  wc: '<path d="M11 6h26v36H11z" fill="#f3d9a8"/><path d="M24 23c-3-5-9-2-7 3 1 3 5 5 7 7 2-2 6-4 7-7 2-5-4-8-7-3z" fill="#ff7d8f"/><path d="M24 12h0"/>',
  hot: '<circle cx="24" cy="24" r="10" fill="#ffd23e"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3"/>',
  wet: '<path d="M13 26a8 8 0 0 1 1-15 11 11 0 0 1 20 1 7 7 0 0 1 1 14z" fill="#c4d6e6"/><path d="M15 32l-3 8M24 32l-3 8M33 32l-3 8" stroke="#3d8bf2"/>',
  sick: '<circle cx="24" cy="24" r="18" fill="#b8e08a"/><path d="M24 24c2-3 6 0 4 4s-10 3-11-4 6-12 13-9 9 11 4 17"/>',
  tired: '<path d="M10 12h13L10 28h13M27 24h11L27 38h11" stroke-width="4"/>',
  coaster: '<path d="M4 38C12 4 20 6 24 22s12 14 20-6"/><path d="M14 40V22M34 40v-9"/><path d="M8 13l12-6 3 6-12 6z" fill="#ff6a55"/>',
  swan: '<path d="M8 28c4 12 26 12 33-2-8 2-12-4-20-2 0-7 5-9 3-14-2-4-8-4-10 0 4 0 5 2 3 6s-9 5-9 12z" fill="#fff"/><path d="M14 10l-5 2 5 1z" fill="#ff9c3a"/>',
  carousel: '<path d="M24 5L6 19h36z" fill="#ff8f7d"/><path d="M24 5l-5 14h10z" fill="#fff"/><path d="M24 19v20M12 19v14M36 19v14"/><path d="M7 37h34v5H7z" fill="#ffe9b8"/>',
  swing: '<path d="M24 7L9 42M24 7l15 35"/><path d="M24 8l4 18"/><path d="M14 24c5 6 15 5 22-3 1 9-4 14-11 14S14 31 14 24z" fill="#c08a55"/>',
  wheel: '<path d="M24 22L13 43M24 22l11 21"/><circle cx="24" cy="21" r="14"/><circle cx="24" cy="21" r="5" fill="#ffd23e"/><circle cx="24" cy="7" r="4" fill="#ff8f7d"/><circle cx="38" cy="21" r="4" fill="#5fc4ee"/><circle cx="10" cy="21" r="4" fill="#8bd3a0"/><circle cx="24" cy="35" r="4" fill="#c79bf0"/>',
  bench: '<path d="M7 15h34v6H7zM7 25h34v6H7z" fill="#c78d5c"/><path d="M12 31v9M36 31v9"/>',
  leaf: '<path d="M9 39C7 18 19 7 40 8c1 20-9 32-28 28z" fill="#6cc35a"/><path d="M9 39l20-20"/>',
  heart: '<path d="M24 40C6 28 6 10 16 10c5 0 7 3 8 6 1-3 3-6 8-6 10 0 10 18-8 30z" fill="#ff7d8f"/>',
  glad: '<circle cx="24" cy="24" r="17" fill="#ffd23e"/><path d="M15 26c2 9 16 9 18 0zM17 18v2M31 18v2" fill="#fff"/>',
};
Object.assign(I, { hungry: I.ice, thirsty: I.drop, water: I.drop, paper: I.litter, clean: I.bin });
export const icon = (k, s = 30) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="none" stroke="#173f45" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
export const balloon = (k) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" width="128" height="144" fill="none" stroke="#173f45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M32 70l-7-11A28 28 0 1 1 39 59z" fill="#fffaf0"/><g transform="translate(11 11) scale(.875)">${I[k]}</g></svg>`)}`;
export const WORD = { litter: 'papier op de grond', hungry: 'honger', thirsty: 'dorst', wc: 'moet naar het toilet', hot: 'te warm', wet: 'nat van de regen', sick: 'misselijk', tired: 'moe', water: 'water', leaf: 'blaadjes', clean: 'iemand die opruimt', paper: 'papier om te eten' };
