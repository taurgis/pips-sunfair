/**
 * @file Pictures of things that look another way than the baked one (docs/turning.md, `Painter.id` with a face). Who has
 * pictures for every way takes another of them; what is built is made from its shape (prints.js), and while that picture
 * is not there yet it is drawn live.
 */
import { turns } from '../../shared/catalog/facing.js';
import { HOW } from './sprite-shaders.js';

/** What is built and looks different from another side, besides the rides and stalls that the child can turn. */
const BUILT = new Set(['coaster', 'elephant', 'moonflower-booth', 'moonflower-fence', 'lamp', 'planter', 'shelter', 'signpost',
  'bandstand', 'birdhouse', 'castle', 'snowman', 'gate', 'arch', 'lighthouse', 'mountain', 'post', 'pennants', 'lights', 'train-stop']);

/** @param {string} model whether its other sides, seen or turned to, are pictures of their own, made from its shape */
export const isBuilt = (model) => BUILT.has(model) || turns(model) || model.endsWith('-asleep');

/** Built things that turn with their ride and are no ride or stall themselves. */
const WITH_A_RIDE = new Set(['moonflower-booth', 'moonflower-fence']);

/** Whether the child can have `model` turned: what the park puts down looking another way, and what goes with it. */
export const turnsByShape = (model) => turns(model) || WITH_A_RIDE.has(model);

/** A frame that is the shape `e` from another side: the giant's ride stands in the park without her and who rides. */
const AS_E = { elephant: 'stand' };

/** Frames of a friend that stand facing south only: turned, they are the friend standing that way. */
const SOUTH_ONLY = /^(serve|yawn|wave|look|sweep)\./;

/**
 * The frame that shows `frame` of a model turned `face` quarters, for those with pictures for every way: a friend's ways
 * are 0 east, 1 south, 2 west, 3 north; whoever is in the booth looks one of eight ways, two for a quarter.
 * @param {string} model @param {string|undefined} frame @param {number} face 1 to 3
 */
export function frameOfFace(model, frame, face) {
  if (!frame) return frame;
  if (model === 'booth-friend') return frame.replace(/^([dvw])([0-7])$/, (_, pose, n) => `${pose}${(Number(n) + 2 * face) % 8}`);
  if (!model.startsWith('friend-')) return frame;
  if (SOUTH_ONLY.test(frame)) return `stand.${(5 - face) % 4}`;
  return frame.replace(/^(stand|walk)\.([0-3])/, (_, kind, way) => `${kind}.${(Number(way) + 4 - face) % 4}`);
}

/**
 * @param {Object} given
 * @param {any} given.sheets from createSheets @param {any} given.live from createLive
 * @param {any} given.prints from createPrints @param {any} given.light from createTurnedLight
 */
export function createTurned({ sheets, live, prints, light }) {
  /** What `see` was told of in this frame, and what `want` was. */
  const list = [];
  const wanted = [];
  let count = 0;
  const part = [{ model: '', frame: 'e', x: 0, y: 0, height: 0, turn: 0, live: true }];

  /** The shape of a picture that is not there as one: drawn live. `turn`: how it lies in the park, in quarters. */
  function shape(info, x, height, y, how, paint, turn) {
    part[0].model = info.name;
    part[0].frame = info.frame ?? 'e';
    part[0].height = height;
    part[0].turn = turn / 4;
    live.add(x, y, how | HOW.unlit, paint, part, 1);
  }

  return {
    /** As `Painter.id`: 0 for a small picture that lies over a stall and has no shape yet. */
    id(model, frame, face = 0) {
      if (!face) return sheets.id(model, frame);
      if (!isBuilt(model)) return sheets.id(model, frameOfFace(model, frame, face));
      // The frame with all of it and the bare one under parts that move are one picture here; the lamps are another, and a
      // part that is put over it has a shape of its own.
      if (frame === 'lit') return sheets.printed(model, face)?.lit?.id ?? 0;
      return sheets.printed(model, face, frame === 'e' || frame === AS_E[model] ? undefined : frame)?.id ?? 0;
    },
    shape,
    /**
     * A picture made on the device that is in view in this frame. `turn`: how the thing lies in the park, in quarters;
     * the picture's `face` is how it is seen.
     */
    see(info, x, height, y, how, paint, turn) {
      const item = (list[count++] ??= { info, x, height, y, how, paint, turn });
      item.info = info;
      item.x = x;
      item.height = height;
      item.y = y;
      item.how = how;
      item.paint = paint;
      item.turn = turn;
    },
    /** A picture that will be seen soon, such as when the view stops turning. */
    want(info) {
      wanted.push(info);
    },
    /**
     * Makes some of the pictures that are missing, before anything is drawn. `lamps`: those of a picture as they lie in
     * the park. @param {number} level @param {(info: any) => number[][]|null} lamps
     */
    frame(level, lamps) {
      for (let i = 0; i < count; i++) if (!prints.has(list[i].info, level)) prints.want(list[i].info, level);
      for (const info of wanted) if (!prints.has(info, level)) prints.want(info, level);
      prints.step();
      for (let i = 0; i < count; i++) {
        const { info, x, height, y, how, paint, turn } = list[i];
        if (!prints.has(info, level)) {
          // A part that is put over it is left away for the moment: it would be the whole thing a second time.
          if (!info.over) shape(info, x, height, y, how, paint, turn);
        } else light.shine(lamps(info), x, height, y, how);
      }
    },
    /** The frame is drawn. */
    done() {
      count = 0;
      wanted.length = 0;
      light.clear();
    },
  };
}
