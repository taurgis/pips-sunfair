/** The very first visit: what the page had not loaded yet still comes without a network (pips-engine's test kit). */
import { workerTests } from 'pips-engine/testing/browser/worker.mjs';

workerTests({ port: 4191 });
