/**
 * @file `npm run beginnings`: plays each recipe by the park's rules and writes the text that the device reads
 * (src/app/beginnings/). A fault of a recipe stops it.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { newState, packPark } from '../../src/core/park/index.js';
import { build } from './build.mjs';
import fair from './fair.mjs';
import west from './west.mjs';
import wood from './wood.mjs';

export const RECIPES = { fair, wood, west };

/** The park of a recipe as `packPark` writes it. @param {keyof typeof RECIPES} name */
export function textOf(name) {
  const { park, faults } = build(RECIPES[name]());
  if (faults.length) throw new Error(`${name}: ${faults.join('; ')}`);
  // Only the rides of a first day are written down: the free island adds every other one when the park is opened.
  // So a ride that comes later leaves this text, and the park of a child who has not built in it yet, as it was.
  return packPark({ ...park.state, known: newState().known });
}

/** The file that holds it, in lines that can be read. @param {keyof typeof RECIPES} name */
export function fileOf(name) {
  const lines = textOf(name).match(/.{1,120}/g) ?? [];
  const quoted = lines.map((line) => `  '${line.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}',\n`).join('');
  return `/** @file Made by \`npm run beginnings\` from tools/beginnings/${name}.mjs: do not edit. */\nexport default [\n${quoted}].join('');\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of /** @type {(keyof typeof RECIPES)[]} */ (Object.keys(RECIPES))) {
    writeFileSync(new URL(`../../src/app/beginnings/${name}.js`, import.meta.url), fileOf(name));
    console.log(`${name}: ${textOf(name).length} characters`);
  }
}
