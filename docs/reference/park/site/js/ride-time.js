// How far a train is on its round. It leaves softly and comes home softly, in the pixel park and from the seat alike.
const RAMP = 0.05, F = 1 / (2 * RAMP * (1 - RAMP));
/** x: 0 when it leaves, 1 when it is home. Gives the same, with a soft beginning and end. */
export const soft = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < RAMP ? x * x * F : x > 1 - RAMP ? 1 - (1 - x) * (1 - x) * F : (x - RAMP / 2) / (1 - RAMP));
export const WAIT = 3, HOME = 5; // ticks in the station before leaving and after coming home
/** ph: ticks since boarding began, cyc: ticks of one whole round, total: seconds of the track. */
export const rideSec = (ph, cyc, total) => soft((ph - WAIT) / (cyc - WAIT - HOME)) * total;
