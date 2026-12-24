// The rides round the place you look at: the noise of the nearest few that turn, each from its side.

import { noiseOf } from '../noises/index.js';
import { stretch } from '../noises/pace.js';

/** Only so many rides make a noise at once; the others are only in the music. */
export const MOST_RIDES = 3;
/** A ride farther than this is not heard. */
const FAINT = 0.08;
const GLIDE_S = 0.2;

const clamp = (value, low, high) => Math.min(high, Math.max(low, Number(value) || 0));

/** A gain and, where the browser can, a place between left and right. */
export function createPlace(ctx, destination) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panner) {
    gain.connect(panner);
    panner.connect(destination);
  } else gain.connect(destination);
  return {
    input: gain,
    set(level, side = 0) {
      gain.gain.setTargetAtTime(level, ctx.currentTime, GLIDE_S);
      panner?.pan.setTargetAtTime(clamp(side, -1, 1) * 0.7, ctx.currentTime, GLIDE_S);
    },
  };
}

/** The nearest ride of each kind that turns, nearest first, at most `MOST_RIDES`. */
export function nearest(voices = []) {
  const best = new Map();
  for (const voice of voices) {
    if (!voice.playing || !noiseOf(voice.kind) || !(voice.near > FAINT)) continue;
    if (!best.has(voice.kind) || best.get(voice.kind).near < voice.near) best.set(voice.kind, voice);
  }
  return [...best.values()].sort((a, b) => b.near - a.near).slice(0, MOST_RIDES);
}

export function createRides(ctx, destination, queue, rng) {
  /** kind -> { place, next } */
  const channels = new Map();
  let heard = [];

  return {
    set(voices) {
      heard = nearest(voices);
    },
    tick(until) {
      const kinds = new Set(heard.map((voice) => voice.kind));
      for (const [kind, channel] of channels) {
        if (kinds.has(kind)) continue;
        channel.place.set(0);
        channel.next = null;
        queue.drop(kind);
      }
      for (const voice of heard) {
        let channel = channels.get(voice.kind);
        if (!channel) {
          channel = { place: createPlace(ctx, destination), next: null };
          channels.set(voice.kind, channel);
        }
        const near = clamp(voice.near, 0, 1);
        channel.place.set(near * near, voice.side);
        const noise = noiseOf(voice.kind);
        channel.next ??= ctx.currentTime + 0.05 + rng() * 0.3;
        if (channel.next < ctx.currentTime - 0.5) channel.next = ctx.currentTime + 0.05;
        while (channel.next < until) {
          queue.add(noise.plan(rng, voice.speed), channel.next, channel.place.input, noise.level ?? 1, voice.kind);
          channel.next += noise.paced ? noise.period * stretch(voice.speed) : noise.period;
        }
      }
    },
    stop() {
      for (const channel of channels.values()) channel.next = null;
    },
  };
}
