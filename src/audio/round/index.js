// Everything you hear of the park round the place you look at, and of a ride you are on. It only
// remembers what it was told until there is an audio context; then `tick` plans it, a moment ahead.

import { createQueue } from './queue.js';
import { createRides } from './rides.js';
import { createNature } from './nature.js';
import { createRide } from './along.js';

/** What was last said, so that a context that starts later knows it. */
export function createHeard() {
  return { voices: [], place: {}, t: 0, rain: 0, speed: null, along: {} };
}

export function createRound(ctx, destination, budget, rng, heard) {
  const bus = ctx.createGain();
  bus.connect(destination);
  const park = ctx.createGain();
  park.connect(bus);
  const queue = createQueue(ctx, budget);
  const rides = createRides(ctx, park, queue, rng);
  const nature = createNature(ctx, park, budget, queue, rng);
  const along = createRide(ctx, bus, budget, queue, rng);
  let riding = false;

  return {
    /** The bus, so that it can step back under a voice. */
    bus,
    tick(lookahead) {
      const until = ctx.currentTime + lookahead;
      rides.set(heard.voices);
      nature.setPlace(heard.place);
      nature.setDay(heard.t, heard.rain);
      along.set(heard.speed, heard.along);
      // In the car the park is farther away.
      if (along.riding !== riding) {
        riding = along.riding;
        park.gain.setTargetAtTime(riding ? 0.5 : 1, ctx.currentTime, 0.4);
      }
      rides.tick(until);
      nature.tick(until);
      along.tick(until);
      queue.flush(until);
    },
    stop() {
      queue.clear();
      rides.stop();
      nature.stop();
      along.stop();
    },
  };
}
