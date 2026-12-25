/** @file Riding through a looping and a corkscrew: the eyes go along with the car, without a jump, and calm eyes stay level. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTrack } from '../../../src/core/coaster/index.js';
import { createSeat } from '../../../src/render/along/seat.js';
import { makePark } from '../../../tools/coaster/parks.mjs';
import { withSigns } from '../../../tools/coaster/signs.mjs';

function seatOn(kind) {
  const park = makePark(1, 0, 0);
  assert.ok(park.ask({ do: 'track', line: withSigns(32, 46, 11, 7, [{ t: 0.5, kind }], { from: Math.PI * 0.75 }) }, 0).ok);
  return createSeat(readTrack(park.state.rides.find((one) => one.track).track));
}

const eyes = () => ({ x: 0, h: 0, y: 0, yaw: 0, pitch: 0, axes: /** @type {any} */ (null) });
/** Forward and up of what is seen. */
const axesOf = (eye) => eye.axes ?? {
  f: [Math.sin(eye.yaw) * Math.cos(eye.pitch), Math.sin(eye.pitch), Math.cos(eye.yaw) * Math.cos(eye.pitch)],
  u: [-Math.sin(eye.pitch) * Math.sin(eye.yaw), Math.cos(eye.pitch), -Math.sin(eye.pitch) * Math.cos(eye.yaw)],
};
const apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

/** The whole way, 60 pictures a second: the lowest the top of the head points, and the largest turn between two pictures. */
function ride(seat) {
  let low = 1;
  let turn = 0;
  let last = null;
  for (let sec = 0; sec <= seat.seconds; sec += 1 / 60) {
    const eye = seat.eye(sec, eyes(), 0, 1);
    assert.ok([eye.x, eye.h, eye.y].every(Number.isFinite));
    const now = axesOf(eye);
    low = Math.min(low, now.u[1]);
    if (last) turn = Math.max(turn, apart(last.f, now.f), apart(last.u, now.u));
    last = now;
  }
  return { low, turn };
}

test('through a looping and a corkscrew the eyes go upside down, and never jump', () => {
  for (const kind of /** @type {const} */ (['loop', 'eee'])) {
    const { low, turn } = ride(seatOn(kind));
    assert.ok(low < -0.6, `${kind}: the head is never lower than ${low.toFixed(2)}`);
    assert.ok(turn < 0.12, `${kind}: ${turn.toFixed(3)} radians between two pictures`);
  }
});

test('with calm motion one of the still views shows the looping level, from beside', () => {
  const seat = seatOn('loop');
  const stills = seat.stills(7);
  assert.equal(stills.length, 7);
  const beside = stills.filter((one) => one.round);
  assert.equal(beside.length, 1);
  const eye = seat.beside(beside[0].round, seat.eye(beside[0].sec, eyes()));
  assert.equal(eye.axes, null);
  assert.equal(eye.pitch, 0);
  assert.ok([eye.x, eye.h, eye.y, eye.yaw].every(Number.isFinite));
});

test('a track without pieces keeps its eyes level', () => {
  const park = makePark(1, 0, 0);
  park.ask({ do: 'track', line: withSigns(32, 46, 11, 7, [], { from: Math.PI * 0.75 }) }, 0);
  const seat = createSeat(readTrack(park.state.rides.find((one) => one.track).track));
  for (let sec = 0; sec <= seat.seconds; sec += 0.25) assert.equal(seat.eye(sec, eyes()).axes, null);
});
