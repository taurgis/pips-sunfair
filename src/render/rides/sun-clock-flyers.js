/**
 * @file The animals of the hours that fly, each as the real one does (art/models/rides/hours/ draws their parts round
 * the joints named here): a bee hums in small zigzags and waggles its dance, a butterfly bounces up with every slow
 * beat, a dragonfly beats fore and hind wings in turn and hovers, a swallow beats twice and glides on long wings, a
 * bat flutters with wings that fold on the way up, an owl comes in on slow deep beats, turns its head right round and
 * blinks. Wings sweep back to get through the doors. A wing's tip never goes further than 2 pixels in a sixtieth.
 */

const TAU = Math.PI * 2;
const wave = (x) => Math.sin(TAU * x);
const part = (x) => x - Math.floor(x);
const smooth = (a, b, x) => {
  const s = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
};

/** How much the wings are swept back to pass a door: 1 in the doorway, 0 out on the balcony. */
const tucked = (me) => 1 - smooth(0.7, 0.96, me.pose.front);
/** A wing beat `times` a second: -1 to 1, slower and smaller when calm. */
const flap = (me, times) => (me.calm ? 0.6 * wave(me.seconds * times * 0.6) : wave(me.seconds * times));

/** A pair of wings at [side, up, forward]: `lift` raises them, `sweep` folds them back. */
function wings(me, name, side, up, forward, lift, sweep, pitch = 0) {
  me.bone(`${name}L`, side, up, forward, pitch, lift, sweep);
  me.bone(`${name}R`, -side, up, forward, pitch, -lift, -sweep);
}

export const FLYERS = {
  bee(me) {
    const dance = me.pose.show;
    const s = me.seconds;
    const zig = me.calm ? 0 : 0.05 * wave(s * 0.9);
    // its dance: a figure of eight, waggling along the middle of it
    const loop = dance * (me.calm ? 0.05 : 0.11);
    const aside = zig * (1 - dance) + loop * wave(s / 2.2);
    const up = 0.3 + 0.03 * wave(s * 0.8) + 0.5 * loop * wave((s * 2) / 2.2);
    const waggle = me.calm ? 0 : 0.045 * dance * Math.max(0, Math.cos((TAU * s) / 2.2)) ** 2 * wave(s * 3);
    me.stand(up, 0.01 * wave(s * 0.8), 0.04 * wave(s * 0.9) * (1 - dance), waggle + 0.06 * dance * wave(s / 2.2 + 0.25), aside);
    me.bone('body', 0, 0, 0);
    wings(me, 'wing', 0.05, 0.08, 0.02, 0.05 + 0.1 * flap(me, 4), 0.07 + 0.1 * tucked(me));
  },

  butterfly(me) {
    const s = me.seconds;
    const rest = me.pose.show;
    const beatNow = flap(me, 1.8);
    // over the rail it rests and opens and shuts its wings slowly
    const lift = (1 - rest) * (0.07 + 0.115 * beatNow) + rest * (0.08 - 0.06 * wave(s * 0.45));
    const bounce = (1 - rest) * (me.calm ? 0.02 : 0.05) * -Math.cos(TAU * s * 1.8);
    const up = 0.3 - 0.13 * rest + bounce;
    // its wings are wide, so it puts them up further from the door than the others
    const fold = 1 - smooth(0.76, 1.02, me.pose.front);
    // and tips them up to the sun, and to the child
    me.stand(up, -0.05 * beatNow * (1 - rest) - 0.04 - 0.14 * rest, 0, 0, (me.calm ? 0 : 0.08 * wave(s * 0.6)) * (1 - rest) * (1 - fold));
    me.bone('body', 0, 0, 0);
    wings(me, 'wing', 0.022, 0.035, 0.01, lift * (1 - fold) + 0.23 * fold, 0.06 * fold);
  },

  dragonfly(me) {
    const s = me.seconds;
    const f = me.pose.f;
    const hover = me.pose.show;
    // small darts from side to side, none while it hovers and turns round
    const dart = me.calm ? 0 : 0.07 * wave(s * 0.55) ** 3 * (1 - hover) * (1 - tucked(me));
    me.stand(0.31 + 0.02 * wave(s * 1.3), 0, dart, smooth(0.39, 0.61, f), dart);
    me.bone('body', 0, 0, 0);
    const beatNow = flap(me, 3.6);
    const sweep = 0.02 + 0.2 * tucked(me);
    wings(me, 'fore', 0.025, 0.035, 0.045, 0.02 + 0.06 * beatNow, sweep);
    wings(me, 'hind', 0.025, 0.03, -0.015, 0.02 - 0.06 * beatNow, sweep + 0.02);
  },

  swallow(me) {
    const s = me.seconds;
    const u = part(s / 1.6);
    // two beats, then a glide that sinks and rises
    const beating = 1 - smooth(0.58, 0.66, u) * (1 - smooth(0.93, 1, u));
    const lift = me.calm ? 0.03 : 0.03 + 0.095 * beating * wave(u * 3);
    const glide = Math.sin(Math.PI * smooth(0.55, 1, u));
    const swoop = me.pose.show;
    // nose up it hangs its long tail down, so it is higher then
    const up = 0.4 - 0.07 * glide + swoop * (0.06 - 0.09 * Math.sin((TAU * s) / 3.2) ** 2);
    me.stand(up, 0.02 * swoop * wave(s / 1.6) - 0.02 * glide - 0.21 * swoop, 0.05 * wave(s / 3.2) * swoop);
    me.bone('body', 0, 0, 0);
    wings(me, 'wing', 0.045, 0.02, 0.02, lift, 0.04 + 0.19 * tucked(me));
    const fork = 0.015 + 0.085 * swoop;
    me.bone('fork', 0.022, 0, -0.14, 0, 0, fork);
    me.bone('fork', -0.022, 0, -0.14, 0, 0, -fork);
  },

  bat(me) {
    const s = me.seconds;
    const roost = me.pose.show;
    const beatNow = flap(me, 2.2);
    const fold = tucked(me);
    // it flutters unevenly, then hangs in the air and stretches both wings wide
    const up = (0.34 + (me.calm ? 0 : 0.05 * wave(s * 2.2 + 0.3) + 0.04 * wave(s * 0.73))) * (1 - roost) + 0.26 * roost;
    const aside = me.calm ? 0 : 0.07 * wave(s * 0.8) * (1 - roost) * (1 - fold);
    me.stand(up, 0.02 * (1 - roost) - 0.1 * roost, 0.04 * wave(s * 0.8) * (1 - roost), 0, aside);
    me.bone('body', 0, 0, 0);
    const open = Math.max(roost, fold);
    const stretch = me.calm ? 0.04 : 0.04 + 0.03 * wave(s * 0.6);
    const lift = (1 - open) * (0.03 + 0.11 * beatNow) + roost * stretch;
    const sweep = fold * 0.22;
    const elbow = 0.13;
    const reach = Math.cos(lift * TAU) * elbow;
    const high = Math.sin(lift * TAU) * elbow;
    wings(me, 'wing', 0.04, 0.02, 0.01, lift, sweep);
    for (const side of [1, -1]) {
      // the outer half folds in while the wing goes up
      const outer = lift - (1 - open) * 0.1 * (me.calm ? 0 : Math.cos(TAU * s * 2.2)) - roost * 0.02;
      me.bone(side > 0 ? 'tipL' : 'tipR', side * (0.04 + reach * Math.cos(sweep * TAU)), 0.02 + high, 0.01 - reach * Math.sin(sweep * TAU),
        0, side * outer, side * (sweep * 1.6 + 0.02));
    }
  },

  owl(me) {
    const f = me.pose.f;
    const down = me.pose.show;
    const fold = tucked(me);
    const beatNow = flap(me, 1.2);
    const up = 0.16 * (1 - down) + (1 - down) * (me.calm ? 0 : 0.035 * -beatNow);
    me.stand(up);
    me.bone('body', 0, 0.2, 0);
    // standing, it turns its head right round to look behind, and back, and blinks
    const turn = 0.6 * (smooth(0.43, 0.49, f) - smooth(0.52, 0.57, f));
    me.bone('head', 0, 0.36, 0.03, 0, 0, turn);
    const blink = Math.max(1 - Math.abs(f - 0.41) / 0.02, 1 - Math.abs(f - 0.59) / 0.02);
    if (blink > 0.5) me.bone('lids', 0, 0.36, 0.03, 0, 0, turn);
    const lift = (1 - down) * (0.02 + 0.11 * beatNow) * (1 - fold) - down * 0.22 - fold * 0.2 * (1 - down);
    wings(me, 'wing', 0.11, 0.27, 0, lift, 0.04 * fold);
    for (const side of [-1, 1]) me.bone('foot', side * 0.06, 0.05 + 0.05 * (1 - down), 0.03 - 0.05 * (1 - down));
  },
};
