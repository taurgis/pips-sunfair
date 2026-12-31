/**
 * @file Types of the screens, the sound and the save (docs/architecture.md sections 2 and 6).
 */

/** @typedef {import('../contracts.js').Tick} Tick */
/** @typedef {import('../contracts.js').Balloon} Balloon */
/** @typedef {import('../contracts.js').DayKind} DayKind */
/** @typedef {import('../contracts.js').AreaName} AreaName */
/** @typedef {{ key: string, vars?: Record<string, string|number> }} Line  A message key, never a loose text */

/**
 * The play screen (ui/play/). It shows, and tells what a finger wants; app/game.js decides. `folded`: something in the park
 * is chosen, and on a phone the row of the open tab makes way for it; one tap on the tab opens it again. `undoLit`:
 * something was just taken away, and Undo lights up until the next thing is done. 'redo' is in `buttons` only after an
 * undo; 'undo' without it then stands dimmed, so that a finger that goes on tapping lands on nothing else.
 */
/**
 * @typedef {{
 *   root: HTMLElement,
 *   sun(t: Tick, night: boolean, shower?: [Tick, Tick]|null): void,
 *   balloons(list: { balloon: Balloon, at: [number, number], edge: boolean, look?: 'glad'|'here'|'wanted' }[]): void,
 *   hearts?(list: { x: number, y: number, size: number, seen: number }[]): void, nudge?(): void,
 *   strip(tab: Tab|null, items: StripItem[], chosen: string|null, folded?: boolean): void, bench(free: number, all: number): void,
 *   undoLit?(on: boolean): void, cart?(count: number|null): void, stepped?(): void,
 *   say(line: Line|null, options?: { point?: string, stay?: boolean, offer?: { kind: string, onYes(): void } }): void,
 *   buttons(shown: string[]): void, running(on: boolean): void, speed?(times: number): void, turnedBack?(): void,
 *   evening(card: EveningCard|null): void,
 *   guest(card: {
 *     n: number, name?: string, animal?: import('../contracts.js').Animal, wears?: Line, book: string[], done: number, now: Line,
 *   } & GuestMore|null): void, about?(card: AboutCard|null, moved?: () => void): void, dispose(): void,
 *   side?(side: number, quarters?: number): void,
 * }} PlayUi
 */
/**
 * `speed`: how many times as fast as by itself the day now goes, for the button beside run (`onSpeed` takes the next one).
 * `turnedBack`: in calm motion the sun did not roll back, so its bar says for a moment that it went back.
 */
/**
 * `side`: which side of the park is seen, 0 (the gate in front) to 3, for the button that turns it (`onSide`, docs/view.md).
 * `quarters`: how far it is turned in this frame, between two sides too and not brought back to 0 to 3: the button turns along.
 */
/**
 * A visitor's card may also say (FO): `look` and `paint`, for its face and what it wears; `to`, the picture of what it is
 * on its way to (a kind, or 'gate'); `mood`, what it misses now; `sits`, whether it sits in a ride that can be ridden along.
 * @typedef {{ look?: number, paint?: number, to?: string|null, mood?: string|null, sits?: boolean }} GuestMore
 */
/**
 * The card of a chosen ride or stall (docs/research/ride-info.md), of the day so far. `guests`: how many different ones came;
 * `glad` and `needs`: how they left the last time; `faces`: the last ones, the newest first, with what they missed then or null;
 * `line`: who stands in line now; `most`: the animal that comes most, when there is one. `onAbout`: the card is closed;
 * `moved`: it was opened further, or folded.
 * @typedef {{
 *   id: number, kind: string, guests: number, glad: number, needs: { need: string, count: number }[], line: number,
 *   faces: { n: number, animal: import('../contracts.js').Animal, look: number, paint: number, mood: string|null }[],
 *   most: import('../contracts.js').Animal|null,
 * }} AboutCard
 */
/**
 * `point`: the `data-key` of the button that Pip's hand points at. `offer`: a yes beside the words, with the picture of
 * `kind`, such as moving the friend of that stall. `buttons`: 'help', 'undo', 'redo', 'photo', 'album', 'along', 'round', and for the
 * tabs that come later 'tab-green', 'tab-path' and 'tab-track'. A visitor's card says `name`; without it the `animal` and
 * what it `wears`, as words such as "with the red cap".
 */
/**
 * `next`: the area under the thinnest cloud, how many hearts are left, and how far the way to it was filled this morning and
 * is now, 0 to 1. `opens`: the one that opens tonight. `faces`: some of those who had a good day.
 */
/**
 * @typedef {{
 *   happy: number, visitors: number, hearts: number, next: { area: string, left: number, from: number, to: number }|null,
 *   opens: string|null, letters: DayKind[], faces?: { animal: import('../contracts.js').Animal, look: number, paint: number }[],
 * }} EveningCard
 */
/** `feast`: dressing the park up (docs/themes.md); its items are the themes, not things to put down. */
/** @typedef {'rides'|'stalls'|'green'|'path'|'track'|'feast'} Tab */
/** `left`: how many there are; without it there is no end to them. `picture`: a data URL made from the baked model. */
/** `cart`: the number on the Build button, null without rides. `stepped`: something was just done, so Undo is there for a while. */
/** `group`: things of one group stand together, with a thin line to the next one. */
/** `gift`: one of a kind that costs nothing on the cart (`RideSpec.once`); it stands in front, with a bow. */
/** @typedef {{ kind: string, name: string, picture: string, left?: number, gift?: true, group?: string, ready: boolean }} StripItem */
/**
 * The sound as the read-aloud buttons need it. `canReadAloud`: sound on and a voice for this language. `readingSilenced`:
 * there is a voice, and only the sound is off. `muted`: the sound is off. `onSoundOn`: put it on, inside the tap.
 * `onChange`: whoever listens is told when one of these may be different.
 * @typedef {{
 *   canReadAloud(): boolean, readingSilenced(): boolean, muted(): boolean, onSoundOn(): void, onPipSay(text: string): void,
 *   onChange?(listener: () => void): void,
 * }} Speaker
 */
/**
 * @typedef {{
 *   onSun(t: Tick, phase: 'start'|'move'|'end'): void, onRun(on: boolean): void, onSpeed?(): void, onBalloon(balloon: Balloon): void,
 *   onTab(tab: Tab|null): void, onItem(kind: string): void, onStep(way: 'undo'|'redo'): void, onHelp(): void, onLetter(kind: DayKind): void,
 *   onOpen(area: string): void, onFollow(n: number|null): void, onAbout?(): void, onPhoto(): void, onAlong(): void, onSide?(): void, onAlbum(): void,
 *   onGuide?(): void, onHome(): void, onSettings(): void,
 *   onRead?(line: Line): void, speaker?: Speaker, reading?(): boolean,
 * }} PlayCallbacks
 * `onRead`: say these words aloud again, inside the tap. Without it the words have no button for that.
 * `speaker`: what that button does where reading cannot: with sound off it offers to put it on, without a voice Pip
 * chirps. Without it the button only calls `onRead`. `reading`: the voice of the device is reading, so the words stay.
 */

/**
 * Fingers and keys on the park (input/). One finger pushes the view or, with something chosen, puts it down; two fingers
 * zoom. `draw`: a line for a path or a track. The keyboard moves a marker over the tiles.
 * @typedef {{ mode(m: 'look'|'place'|'draw'): void, setEnabled(on: boolean): void, dispose(): void }} Fingers
 */
/**
 * `dragged`: the finger moved since it landed, so it was no tap. `onHold`: a long press. `onKey`: the keyboard on the park
 * (input/keys.js): 'left', 'right', 'up', 'down', 'enter', 'escape', 'remove' or 'turn'. `onGrab`: whether
 * a finger that lands here lands on what is chosen or held; when it then moves, `onCarry` comes (not for what is held: that is
 * in the hand already) and what it does further is carrying. Any other finger that slides pushes the park, also with something
 * in the hand, unless it lay still for a long press first.
 * `onTwist`: two fingers turn round each other about (sx, sy): the angle on the ground since the last time, in radians, and
 * null when they let go. `seen`: how far the fingers have turned on the screen since they landed, in radians.
 */
/**
 * @typedef {{
 *   onTap(sx: number, sy: number): void, onHover(sx: number, sy: number, dragged?: boolean): void,
 *   onPlace(sx: number, sy: number, dragged?: boolean): void,
 *   onPan(dx: number, dy: number): [number, number]|void, onZoom(factor: number, sx: number, sy: number): void, onGlide(vx: number, vy: number): void,
 *   onLine(points: [number, number][], done: boolean): void, onCancel(): void,
 *   onHold?(sx: number, sy: number): void, onKey?(name: string): void,
 *   onGrab?(sx: number, sy: number): boolean, onCarry?(): void, onTwist?(angle: number|null, sx?: number, sy?: number, seen?: number): void,
 * }} FingerCallbacks
 */

/**
 * @typedef {{
 *   sfx(name: string, options?: { count?: number, animal?: string, at?: number, keep?: boolean, then?: { text: string, mood?: string } }): void,
 *   scene(name: string|null): void,
 *   around(voices: { kind: string, near: number, side: number, playing: boolean, speed?: number, show?: number }[], place?: {
 *     animals?: Record<string, number>, sea?: number, water?: number, area?: AreaName, evening?: boolean, dragged?: boolean, feast?: string,
 *   }): void,
 *   day(t: number, kind: DayKind, weather?: { rain?: number }): void,
 *   along(speed: number|null, how?: { lift?: boolean, brake?: boolean }): void,
 *   setMix(mix: Record<string, number>): void, setMuted(on: boolean): void, unlock(): void, dispose(): void,
 *   pipSay?(text: string, mood?: string): void, suspend?(): void, resume?(): void,
 * }} Audio
 * `sfx`: the names are in audio/sounds/. `at`: the tick under the finger, for 'sun'. `keep`: the answer to a tap, kept while the sound wakes.
 * `around`: which rides are heard at the place the child looks at; each plays its own voice of the tune. `near` 0 to 1, `side` -1 (left)
 * to 1. `speed`: how fast it turns now, 0 to 1 of its full speed; left out means full speed. `show`: seconds into a show with a tune of
 * its own (audio/music/show-tune.js), only while it plays. `place`: how many animals of each kind are
 * near, and how near the sea is, 0 to 1; the area whose tune plays, the feast that dresses it (its voices play the tune),
 * whether it is evening, and whether the sun is being dragged, when the music goes soft. `day`: `rain` is how hard it rains now, 0 to 1.
 * `along`: null when not riding, else the speed from 0 (stands) to 1 (the fastest a coaster goes), on the lift or braking.
 */
/**
 * Reading Pip's words aloud with the voice of the device (audio/read-aloud.js). `speak` goes inside the tap.
 * @typedef {{
 *   speak(text: string): void, stop(): void, canSpeak(locale?: string): boolean, hasVoice(locale?: string): boolean,
 *   silenced(): boolean, onVoices(listener: () => void): void,
 * }} Reader
 */

/* ------------------------------------------------------- the screens around the park */

/** The device's own way to install the game (`pips-engine/platform/install.js`). */
/** @typedef {'prompt'|'ios'|'browser'|'installed'} InstallWay */
/**
 * What `ui/settings/` asks of `app/`. `getSave` is read on every redraw, `onChange` applies and
 * stores a patch at once. `onImport` answers 'ok', 'invalid' or 'storage_failed'. `newerSave`: a newer
 * version of the game saved on this device, so nothing is written over it. `privacyPage`
 * is the address of the privacy page, absent or '' while there is none: then no link is shown.
 * @typedef {{
 *   getSave(): Record<string, any>, onChange(patch: Record<string, any>): void, onReset(): void,
 *   onExport(): string, onImport(text: string): 'ok'|'invalid'|'storage_failed', storageWorks(): boolean,
 *   hasVoice(): boolean, onVoices(listener: () => void): void, onSfx(name: string): void,
 *   installWay(): InstallWay, offlineReady(): boolean, onInstall(): void, onInstallChange(listener: () => void): void,
 *   crashAvailable(): boolean, privacyPage?(): string, onExtraTime(): void, newerSave?(): boolean,
 *   onLayer(kind: string, onBack: () => void): () => void, onClose(): void,
 * }} SettingsCallbacks
 */
/** Made by `ui/settings/`: `createSettings(root, callbacks)`; `open('settings'|'grownups'|'language')`. */
/** @typedef {{ open(name: string, options?: { part?: string }): void, close(): void }} Screen */
/** What `ui/prompts/` asks of `app/`. */
/**
 * @typedef {{
 *   onLayer(kind: string, onBack: () => void): () => void,
 *   onReadAloud(text: string): void, canReadAloud(): boolean, privacyPage?(): string,
 * }} PromptCallbacks
 */
/**
 * Made by `ui/prompts/`: what lies over the start screen. `tired`: today's time is up; `onMoreTime` leads to
 * the sum. `added`: more time was given. `askGrownUp` runs `onPass` only after the right answer.
 * @typedef {{
 *   askGrownUp(onPass: () => void): void, tired(actions: { onMoreTime(): void }): void,
 *   added(actions: { onPlay(): void }): void, crash(answers?: { onGrownups(): void, onNo(): void }): void,
 * }} Prompts
 */

/* ------------------------------------------------------- the choice of a beginning (TP1) */

/** A ready-made park to begin with. The empty island has no name of its own: it is the free island as it was. */
/** @typedef {'fair'|'wood'|'west'} Beginning */
/**
 * One card. `name`: null for the empty island. `picture`: the child's own last picture of this card, or with `undo` of
 * the park that can come back, or null for the one that comes with the game. `changed`: the child built here, so the card
 * says "go on building" and offers to begin anew. `undo`: it was just begun anew and nothing was built since, so the
 * park that stood there can be brought back.
 * @typedef {{ name: Beginning|null, picture: Promise<Blob|null>|null, changed: boolean, undo: boolean }} BeginningCard
 */
/**
 * What `ui/beginnings/` asks of `app/`. `cards` is read on every redraw; `onAnew` and `onBack` change the save at once.
 * @typedef {{
 *   cards(): BeginningCard[], onPick(name: Beginning|null): void, onAnew(name: Beginning|null): void,
 *   onBack(name: Beginning|null): void, onClose(): void,
 * }} BeginningCallbacks
 */
/** Made by `ui/beginnings/`: `createBeginnings(root, callbacks)`. */
/** @typedef {{ open(): void, close(): void, refresh(): void }} BeginningsUi */

/* ------------------------------------------------------- start screen and album */

/**
 * `islands`: which of the three holds a park. `onPlay`: the island that was tapped, and whether its free island.
 * The free island opens the choice of a beginning (TP1); `app/` then plays the card that was picked.
 * `picture`: how the park of an island looked when it was left, for behind the start screen; without it, or with null,
 * the screen paints its own island. `free`: for each island whether its free island is offered ('new': not visited yet),
 * null or left out for not yet.
 */
/**
 * @typedef {{
 *   getState(): {
 *     islands: boolean[], last: number, muted: boolean, soundChosen: boolean, updateReady: boolean, free?: ('new'|'seen'|null)[],
 *   },
 *   onPlay(island: number, free: boolean): void, onSettings(): void, onLanguage(): void, onSound(muted: boolean): void,
 *   onUpdate(): void, onSfx(name: string): void, onLayer(kind: string, onBack: () => void): () => void,
 *   picture?(island: number): Promise<Blob|null>,
 * }} HomeCallbacks
 */
/** Made by `ui/home/`: `createHome(root, callbacks)`. `live(true)`: the park moves behind the screen, which lets it be seen. */
/** @typedef {{ open(): void, close(): void, refresh(): void, live?(on: boolean): void }} HomeUi */
/**
 * Made by `ui/album/`: `createAlbum(root, callbacks)`. `picture`: a data URL, '' while there is none. `lost`: its park
 * cannot be read, so it leads nowhere. `past`: the park of a photo is on the screen, with its day and hour and, when the
 * day comes out another way now (`changed`), the picture and a kind line; null when the child is home again (`onBack`).
 * `shot`: a photo was just taken.
 */
/**
 * @typedef {{
 *   onShow(id: string): void, onRemove(id: string): void, onBack?(): void,
 *   onLayer(kind: string, onBack: () => void): () => void, onClose(): void,
 * }} AlbumCallbacks
 */
/**
 * @typedef {{
 *   open(photos: { id: string, day: number, t: Tick, picture: string, lost?: boolean }[]): void, close(): void,
 *   past?(info: { day: number, t: Tick, changed: boolean, picture: string }|null): void, shot?(picture: string): void,
 * }} AlbumUi
 */

/* ------------------------------------------------------------------------ the save */

/**
 * A photo leads back to the moment: the day, and the park as it was then. Its picture lies in IndexedDB. `t` is a whole
 * tick and `part` what was past it. `mark` sums up where everybody was, so that a later version can tell when the day
 * comes out another way. `guests`: the regular guests who came that day. `visitor`: who was walked along with. `side`: how the view was turned, 1 to 3
 * quarters; left out from the front.
 */
/**
 * @typedef {{
 *   id: string, day: number, t: Tick, visitor?: number, guest?: string, camera: import('./picture.js').Camera, park: string,
 *   part?: number, mark?: string, guests?: string[], side?: number,
 * }} Snapshot
 */

/**
 * localStorage, key `pip-sunfair.v1` (docs/architecture.md section 6). A park is packed as a short text.
 * `islands`: three, for brothers and sisters. `free`: the free island that goes with each. `yesterday`: this morning's park.
 * `balloons`: visitors hang balloons on the island of the game (left out means yes); `freeBalloons`: on the free island too
 * (left out means no). A field that a version does not know is kept and written back (platform/save-shape.js).
 * `unread`, `freeUnread`: a park or free island that could not be read, kept until it can be and then put back. `spare`,
 * `freeSpare`: one that stood in such a place meanwhile. Nothing in these four is ever thrown away (app/islands.js).
 * Each beginning keeps its own four beside them (`fair`, `fairSun`, `fairUnread`, `fairSpare`), left out until it
 * was changed; flat fields, so that an older version writes them back (shared/beginnings.js).
 * `playLog`: the days before today, the last 28 with play, for "How it is going" (pips-engine `platform/play-log.js`).
 * @typedef {{
 *   version: 1, islands: (IslandSave|null)[], last: number,
 *   muted: boolean, soundChosen: boolean, mix: Record<string, number>, locale: string, localeChosen: boolean, quality: string, calm: boolean|null,
 *   readAloud: boolean, leftHanded: boolean, balloons?: boolean, freeBalloons?: boolean, parental: object, playToday: object,
 *   playLog: import('pips-engine/platform/play-log.js').PlayLog,
 *   crashReports: boolean, crashPromptDismissed: boolean,
 * }} Save
 */
/**
 * @typedef {{
 *   park: string, yesterday: string|null, free: string|null, album: Snapshot[], help: Record<string, number>,
 *   guests: Record<string, number>, face: number, sun?: Tick, freeSun?: Tick,
 *   unread?: string, spare?: string, freeUnread?: string, freeSpare?: string,
 *   fair?: string|null, fairSun?: Tick, fairUnread?: string|null, fairSpare?: string|null,
 *   wood?: string|null, woodSun?: Tick, woodUnread?: string|null, woodSpare?: string|null,
 *   west?: string|null, westSun?: Tick, westUnread?: string|null, westSpare?: string|null,
 * }} IslandSave
 */

export {};
