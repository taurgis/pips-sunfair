/** @file Where the station lies in its lot. */
import { STATION } from './rules.js';

/** Where the rail of a station starts, and the way it goes. */
export const stationStart = ({ x, y, dir }) => ({ x: dir > 0 ? x : x + STATION, y: y + 1 });
