// A sound that goes on: filtered noise that loops, such as rain or the wind of a ride. It takes one
// voice while it is heard and none when it is not.

import { hashSeed, mulberry32 } from '../music/theory.js';

const SECONDS = 2;
/** How fast a bed follows a new level, as a time constant in seconds. */
const GLIDE_S = 0.25;
/** After this long at nothing it is stopped. */
const REST_S = 1.5;

const buffers = new WeakMap();

function noiseBuffer(ctx) {
  let buffer = buffers.get(ctx);
  if (!buffer) {
    const rng = mulberry32(hashSeed('bed'));
    buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * SECONDS), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rng() * 2 - 1;
    buffers.set(ctx, buffer);
  }
  return buffer;
}

/** @param {{ type: 'lowpass'|'bandpass', freq: number, q: number }} shape */
export function createBed(ctx, destination, budget, key, shape) {
  let nodes = null;
  let quietSince = null;

  function stop() {
    if (!nodes) return;
    nodes.source.stop();
    nodes.gain.disconnect();
    nodes = null;
    budget.release(key);
  }

  return {
    stop,
    get sounding() {
      return nodes !== null;
    },
    /** `level` 0 is silence; `freq` moves the filter. Call it often: it also puts a quiet bed to rest. */
    set(level, freq = shape.freq) {
      const at = ctx.currentTime;
      if (level <= 0) {
        if (!nodes) return;
        nodes.gain.gain.setTargetAtTime(0, at, GLIDE_S);
        quietSince ??= at;
        if (at - quietSince > REST_S) stop();
        return;
      }
      quietSince = null;
      if (!nodes) {
        if (!budget.hold(key)) return;
        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer(ctx);
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = shape.type;
        filter.Q.value = shape.q;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        source.start(at);
        nodes = { source, filter, gain };
      }
      nodes.filter.frequency.setTargetAtTime(freq, at, GLIDE_S);
      nodes.gain.gain.setTargetAtTime(level, at, GLIDE_S);
    },
  };
}
