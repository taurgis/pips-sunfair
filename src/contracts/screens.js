/**
 * @file Types of the screens, the sound and the save (docs/architecture.md sections 2 and 6).
 */

/** @typedef {import('../contracts.js').Tick} Tick */
/** @typedef {import('../contracts.js').Balloon} Balloon */
/** @typedef {import('../contracts.js').DayKind} DayKind */
/** @typedef {{ key: string, vars?: Record<string, string|number> }} Line  A message key, never a loose text */

/** The play screen (ui/play/). It shows, and tells what a finger wants; app/game.js decides. */
/**
 * @typedef {{
 *   root: HTMLElement,
 *   sun(t: Tick, marks: { tick: Tick, need: string }[], night: boolean): void,
 *   balloons(list: { balloon: Balloon, at: [number, number], edge: boolean }[]): void,
 *   strip(tab: Tab|null, items: StripItem[], chosen: string|null): void, bench(free: number, all: number): void,
 *   say(line: Line|null, options?: { point?: string, stay?: boolean }): void, buttons(shown: string[]): void, running(on: boolean): void,
 *   evening(card: EveningCard|null): void,
 *   guest(card: { n: number, name?: string, book: string[], done: number, now: Line }|null): void, dispose(): void,
 * }} PlayUi
 */
/** `next`: the area under the thinnest cloud, and how many hearts are left. `opens`: the one that opens tonight. */
/**
 * @typedef {{
 *   happy: number, visitors: number, hearts: number, next: { area: string, left: number }|null, opens: string|null,
 *   letters: DayKind[],
 * }} EveningCard
 */
/** @typedef {'rides'|'stalls'|'green'|'path'|'track'} Tab */
/** `left`: how many there are; without it there is no end to them. `picture`: a data URL made from the baked model. */
/** @typedef {{ kind: string, name: string, picture: string, left?: number, ready: boolean }} StripItem */
/**
 * @typedef {{
 *   onSun(t: Tick, phase: 'start'|'move'|'end'): void, onRun(on: boolean): void, onBalloon(balloon: Balloon): void,
 *   onTab(tab: Tab|null): void, onItem(kind: string): void, onUndo(): void, onHelp(): void, onLetter(kind: DayKind): void, onOpen(area: string): void,
 *   onFollow(n: number|null): void, onPhoto(): void, onAlong(): void, onAlbum(): void, onHome(): void, onSettings(): void,
 * }} PlayCallbacks
 */

/**
 * Fingers and keys on the park (input/). One finger pushes the view or, with something chosen, puts it down; two fingers
 * zoom. `draw`: a line for a path or a track. The keyboard moves a marker over the tiles.
 * @typedef {{ mode(m: 'look'|'place'|'draw'): void, setEnabled(on: boolean): void, dispose(): void }} Fingers
 */
/**
 * @typedef {{
 *   onTap(sx: number, sy: number): void, onHover(sx: number, sy: number): void, onPlace(sx: number, sy: number): void,
 *   onPan(dx: number, dy: number): void, onZoom(factor: number, sx: number, sy: number): void, onGlide(vx: number, vy: number): void,
 *   onLine(points: [number, number][], done: boolean): void, onCancel(): void,
 * }} FingerCallbacks
 */

/**
 * @typedef {{
 *   sfx(name: string, options?: { count?: number, animal?: string, at?: number }): void, scene(name: string|null): void,
 *   around(voices: { kind: string, near: number, side: number, playing: boolean }[]): void, day(t: number, kind: DayKind): void,
 *   along(speed: number|null): void, setMix(mix: Record<string, number>): void, setMuted(on: boolean): void, unlock(): void, dispose(): void,
 * }} Audio
 * `around`: which rides are heard at the place the child looks at; each plays its own voice of the tune.
 */

/* ------------------------------------------------------------------------ the save */

/** A photo leads back to the moment: the day, and the park as it was then. Its picture lies in IndexedDB. */
/** @typedef {{ id: string, day: number, t: Tick, visitor?: number, guest?: string, camera: import('./picture.js').Camera, park: string }} Snapshot */

/**
 * localStorage, key `pip-sunfair.v1` (docs/architecture.md section 6). A park is packed as a short text.
 * `islands`: three, for brothers and sisters. `free`: the free island that goes with each. `yesterday`: this morning's park.
 * @typedef {{
 *   version: 1, islands: (IslandSave|null)[], last: number,
 *   muted: boolean, soundChosen: boolean, mix: Record<string, number>, locale: string, localeChosen: boolean, quality: string, calm: boolean|null,
 *   readAloud: boolean, leftHanded: boolean, parental: object, playToday: object, crashReports: boolean, crashPromptDismissed: boolean,
 * }} Save
 */
/**
 * @typedef {{
 *   park: string, yesterday: string|null, free: string|null, album: Snapshot[], help: Record<string, number>,
 *   guests: Record<string, number>, face: number,
 * }} IslandSave
 */

export {};
