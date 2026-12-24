/** A test picture with every number 0 to 255 in each of its three channels. The build writes it to files, the page reads it back. */
export const PATTERN = 256;
export const valueAt = (x, y, channel) => (channel === 0 ? x : channel === 1 ? y : (x * 7 + y * 13) % 256);
