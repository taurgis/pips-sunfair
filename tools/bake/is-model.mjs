/** @file What counts as a model in a file under art/models. A `live` model has no `frames`, only `shapes`. */
export const isModel = (m) => !!m && typeof m.name === 'string' && typeof m.set === 'string' && !!(m.frames || m.live);
