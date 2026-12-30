/**
 * @file What waits beside a drawn track and stirs as its train comes by: the ride's show says so (render/rides/),
 * and the track draws it (render/track/).
 */
/** @type {WeakMap<object, Record<string, boolean>>} track of a ride → what stirs beside it just now */
export const stirring = new WeakMap();
