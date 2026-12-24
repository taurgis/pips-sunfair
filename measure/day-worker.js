/** The day of the sketch in a thread of its own, built by Vite into one plain file without modules (Safari 15). */
import '../src/polyfills.js';
import { plan } from '../docs/reference/park/site/js/big-rules.js';

self.onmessage = ({ data }) => {
  const before = performance.now();
  const result = plan(data.input, data.options).end();
  const made = performance.now();
  self.postMessage({ ms: made - before, result });
};
