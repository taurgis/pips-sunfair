/** Nothing of the game this one was copied from is left in what is shipped. */
import { oldNameRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

const OLD = /\bburrows?\b|pips?-burrow|pip[’']s (burrow|penguins|starfish)|pips-(penguins|starfish)|molshoop/i;
/** The credit for the code, and the comment in a contract that says where types come from. */
const CREDIT = /Pip[’']s (Burrow|Penguins|Starfish)|pips-(burrow|penguins|starfish)/;

oldNameRules({
  repo,
  old: (line) => OLD.test(line),
  credit: CREDIT,
  credited: (file) => file.startsWith('src/contracts') || file.endsWith('THIRD_PARTY_NOTICES.txt'),
  found: ['Pip’s Burrow', 'pips-burrow', 'the key pip-burrow.v1', 'a burrow'],
  clean: ['a mole and a hill', 'a tunnel on the coaster', 'a penguin'],
});
