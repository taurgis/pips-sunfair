/**
 * @file Angles with nothing but + - * / and Math.sqrt, so that every device gets the same last digit
 * (docs/architecture.md section 3). Math.sin and Math.atan2 may differ between browsers.
 */

export const PI = 3.141592653589793;
export const TAU = 2 * PI;

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const nearest = (x) => Math.floor(x + 0.5);
export const length = (x, y) => Math.sqrt(x * x + y * y);

export function sin(a) {
  let x = a - TAU * nearest(a / TAU);
  if (x > PI / 2) x = PI - x;
  else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156 * (1 - q / 210)))))));
}

export const cos = (a) => sin(a + PI / 2);

export function atan(v) {
  const big = Math.abs(v) > 1;
  let x = big ? 1 / v : v;
  for (let i = 0; i < 2; i++) x /= 1 + Math.sqrt(1 + x * x);
  const q = x * x;
  let a = 4 * x * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13))))));
  if (big) a = (v > 0 ? PI / 2 : -PI / 2) - a;
  return a;
}

export function atan2(y, x) {
  if (x > 0) return atan(y / x);
  if (x < 0) return atan(y / x) + (y < 0 ? -PI : PI);
  return y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0;
}

export const radians = (d) => d * PI / 180;

/** An angle brought back between 0 and a whole round. */
export const turnOf = (a) => a - TAU * Math.floor(a / TAU);

/** A piece of work in steps, done in one go. */
export function whole(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}
