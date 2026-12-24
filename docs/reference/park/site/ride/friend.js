// Pip beside you in the front car. He is the friend who shares the ride: he looks at what comes by, throws his paws up at the top, his ears blow
// back in the drop, and after a wild bit he looks round at you. No DOM, no drawing: it only says where his parts are.
const S = 0.7, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const AT = { hips: [0, 0.1, -0.02], neck: [0, 0.46, 0.01], earL: [0.096, 0.69, 0], earR: [-0.096, 0.69, 0], armL: [0.076, 0.36, 0.04], armR: [-0.076, 0.36, 0.04], lids: [0, 0.7, 0.155] };
for (const k of Object.keys(AT)) AT[k] = AT[k].map((x) => x * S);
export const PARTS = 8; const DROP = -0.24, HEADTURN = 1.45;
// ---- matrices of three rows of four ----
const mul = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o; };
const turn = (yaw, pitch, roll) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); return [a * e + b * d * f, -a * f + b * d * e, b * c, 0, c * f, c * e, -d, 0, -b * e + a * d * f, b * f + a * d * e, a * c, 0]; };
/** Turns about a joint. grow: how large the part is. */
const joint = (at, yaw, pitch, roll, grow = [1, 1, 1], shift = [0, 0, 0]) => { const m = turn(yaw, pitch, roll); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 4 + c] *= grow[c]; for (let r = 0; r < 3; r++) m[r * 4 + 3] = at[r] + shift[r] - (m[r * 4] * at[0] + m[r * 4 + 1] * at[1] + m[r * 4 + 2] * at[2]); return m; };
/** path: of seatPath. sights: [{ x, y, z, w }], what is worth looking at. calm: he sits still and only looks. */
export function createFriend(path, sights, calm = false) {
  const live = new Float32Array(PARTS * 12); const s = { twist: 0, yaw: 0, nod: 0, ears: 0, arms: 0, lean: 0, wave: 0, smile: 0, crouch: 0 }; let aim = null, held = 0, dropped = 0, glance = 0, rest = 0, first = true, blink = 2, age = 0; const log = { glances: 0, looks: 0, up: 0 };
  const near = (k, to, dt, rate) => { s[k] += (to - s[k]) * (1 - Math.exp(-dt * rate)); };
  /** One picture. sec: how far in the ride, dt: seconds since the last one, ready: false while the camera is still on its way. */
  function step(sec, dt, ready = true) { const T = path.total, c = path.car(clamp(sec, 0, T)), soon = path.car(clamp(sec + 0.7, 0, T)), was = path.car(clamp(sec - 0.2, 0, T)), next = path.car(clamp(sec + 0.2, 0, T)); age += dt;
    const speed = Math.hypot(next.x - was.x, next.y - was.y, next.z - was.z) / 0.4, bend = clamp(wrap(next.yaw - was.yaw) / 0.4, -1.4, 1.4); const down = !calm && c.pitch < DROP, comes = !calm && !down && soon.pitch < DROP && c.y > 1.2;
    held -= dt; rest -= dt; glance -= dt; if (down) dropped += dt; else if (dropped > 0) { if (dropped > 0.5 && c.pitch > -0.12) { if (ready && rest <= 0) { glance = 1.9; rest = 7; log.glances++; } dropped = 0; } }
    if (first && ready && !calm && sec > 1) { first = false; glance = 1.9; rest = 6; log.glances++; }
    if (down || comes) glance = 0; const back = glance > 0.25;
    if (held <= 0) { let best = null, top = 0.12; if (!aim) for (const q of sights) { const d = Math.hypot(q.x - c.x, q.z - c.z), a = wrap(Math.atan2(q.x - c.x, q.z - c.z) - c.yaw); if (d < 1.5 || d > 15 || Math.abs(a) > 1.5 || Math.abs(a) < 0.2) continue; const v = q.w / (3 + d); if (v > top) { top = v; best = q; } } aim = best; held = best ? 2.6 : 1.3; if (best) log.looks++; }
    let yaw = clamp(bend * 0.35, -0.5, 0.5), nod = c.pitch > 0 ? c.pitch * 0.55 : c.pitch * 0.3; if (aim && !down) { yaw = clamp(wrap(Math.atan2(aim.x - c.x, aim.z - c.z) - c.yaw), -1.5, 1.5); nod += clamp((c.y + 0.5 - aim.y) * 0.09, -0.3, 0.3); }
    if (back) { yaw = -2.35; nod = -0.56 + Math.sin(age * 7) * 0.05; } if (down) nod = -0.22;
    const rate = calm ? 2 : 5; near('twist', clamp(yaw * 0.38, -0.85, 0.85), dt, rate); near('yaw', clamp(yaw - clamp(yaw * 0.38, -0.85, 0.85), -HEADTURN, HEADTURN), dt, rate); near('nod', nod, dt, rate); near('lean', calm ? 0 : bend * 0.16, dt, 4);
    near('arms', down || comes ? 1 : 0, dt, down || comes ? 7 : 4); near('wave', back ? 1 : 0, dt, 7); near('smile', back || down ? 1 : 0, dt, 8); near('ears', down ? clamp(speed / 3.4, 0.4, 1) : clamp((speed - 2) * 0.18, 0, 0.3), dt, 6); near('crouch', calm ? 0 : clamp(c.pitch, 0, 0.55), dt, 3); /* going up he leans forward and stays upright */ if (down && s.arms > 0.8) log.up += dt;
    blink -= dt; if (blink < -0.14) blink = 1.6 + ((age * 37) % 1) * 2.6; const shut = !calm && blink < 0 ? 1 : 0;
    // where every part is
    const flap = s.ears * (0.10 * Math.sin(age * 19) + 0.05 * Math.sin(age * 31)), breath = calm ? 0 : Math.sin(age * 2.1) * 0.012; const body = joint(AT.hips, s.twist, s.crouch * 0.95 - s.ears * 0.10 + breath, s.lean, [1, 1, 1], [0, Math.max(s.wave * 0.13, s.crouch * 0.42 * (1 - s.wave * 0.6)), s.wave * 0.07]); /* he kneels on the seat to see over the front, or to look at you */ const head = mul(body, joint(AT.neck, s.yaw, s.nod - s.crouch * 0.45, s.lean * 0.5 + s.wave * 0.12));
    const arm = (at, side) => { const w = side < 0 ? s.wave : 0, up = s.arms; const shake = up * 0.10 * Math.sin(age * 13 + side), hello = w * 0.34 * Math.sin(age * 9); return mul(body, joint(at, 0, -0.98 - up * 1.85 - w * 1.7 + shake, side * (-0.10 + up * 1.0 + w * 1.15) + hello, [1, 1 + up * 0.15, 1])); };
    const put = (i, m) => live.set(m, i * 12); put(0, body); put(1, head); put(2, mul(head, joint(AT.earL, 0, -s.ears * 1.0 - flap, -s.ears * 0.25))); put(3, mul(head, joint(AT.earR, 0, -s.ears * 1.0 + flap, s.ears * 0.25))); put(4, arm(AT.armL, 1)); put(5, arm(AT.armR, -1)); put(6, mul(head, joint([0, 0.55 * S, 0.19 * S], 0, 0, 0, s.smile < 0.05 ? [0.01, 0.01, 0.01] : [0.9, 0.75 * s.smile, 1]))); put(7, mul(head, joint(AT.lids, 0, 0, 0, shut ? [1, 1, 1] : [0.01, 0.01, 0.01], [0, 0, shut ? 0 : -0.1])));
    return live; }
  return { step, live, log, get mood() { return { ...s, aim, glance }; } };
}
