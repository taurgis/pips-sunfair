/**
 * @file Which set holds which model, and what the bake knows of a model (its seats), for the park. The painter keeps the
 * pictures; the facts come from the same sheets.
 */

/** Without these there is no park at all: whoever asks for them hears that they did not come. */
const FIRST_SETS = ['common', 'land'];

/** @typedef {import('../../contracts/picture.js').BakedModel} BakedModel */

/** @param {import('../../contracts.js').Painter} painter @param {string} [base] */
export function createModels(painter, base = new URL('sheets/', document.baseURI).href) {
  /** model → its set */
  const sets = new Map();
  /** model → what the sheet says of it */
  const facts = new Map();
  let index = null;
  /** set → the promise of its models */
  const loaded = new Map();
  /** The sets that did not come the last time they were asked for. */
  const missed = new Set();

  const json = async (name) => {
    const answer = await fetch(`${base}${name}.json`);
    if (!answer.ok) throw new Error(`no ${name}: ${answer.status}`);
    return answer.json();
  };

  function readIndex() {
    index ??= json('index').then((all) => {
      for (const [set, entry] of Object.entries(all)) for (const model of entry.models) sets.set(model, set);
    }).catch((error) => {
      // It may be tried again.
      index = null;
      throw error;
    });
    return index;
  }

  function bring(set) {
    let waiting = loaded.get(set);
    if (waiting) return waiting;
    waiting = Promise.all([painter.load(set), json(set)]).then(([, sheet]) => {
      for (const [name, model] of Object.entries(sheet.models)) facts.set(name, model);
      missed.delete(set);
    });
    loaded.set(set, waiting);
    // It may be tried again.
    waiting.catch(() => {
      loaded.delete(set);
      missed.add(set);
    });
    return waiting;
  }

  return {
    /**
     * Brings the sets of these models. A model that no set holds yet is left out. A set may fail, without internet or
     * when another version of the game is on the server: then the answer is false, and it can be asked again.
     * @param {Iterable<string>} names
     */
    async need(names) {
      await readIndex();
      const wanted = new Set();
      for (const name of names) if (sets.has(name)) wanted.add(sets.get(name));
      let all = true;
      await Promise.all([...wanted].map((set) => bring(set).catch((error) => {
        if (FIRST_SETS.includes(set)) throw error;
        console.warn(`The set ${set} did not come`, error);
        all = false;
      })));
      return all;
    },
    /** @param {string} name @returns {BakedModel|undefined} */
    of: (name) => facts.get(name),
    /** Whether the set of a model was asked for and did not come. @param {string} name */
    missed: (name) => missed.has(sets.get(name)),
  };
}
