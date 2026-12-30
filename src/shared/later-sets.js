/**
 * @file The sets of rides that are not part of the first download (docs/architecture.md section 8). The game fetches
 * one when its ride comes near, the service worker keeps it for offline, and until it is here the park shows its lot
 * with a bandstand in it, never a hole. One set per ride, named as the ride.
 */
export const LATER_RIDE_SETS = Object.freeze(['chair-swing', 'lily-boats', 'moon-ferry', 'story-corner', 'swing-boat']);
