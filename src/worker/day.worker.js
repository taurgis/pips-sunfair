/** @file The worker in which a day is worked out, so that the page goes on drawing. */
import { serveDays } from './serve.js';

/* A message to itself: the next slice comes after what has arrived, without the wait of a timer. */
const channel = new MessageChannel();
let next = () => {};
channel.port1.onmessage = () => next();

const worker = /** @type {any} */ (globalThis);
const answer = serveDays((message, give) => worker.postMessage(message, give ?? []), (slice) => {
  next = slice;
  channel.port2.postMessage(0);
});
worker.onmessage = (event) => answer(event.data);
