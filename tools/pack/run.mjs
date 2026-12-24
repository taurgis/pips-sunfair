#!/usr/bin/env node
/**
 * @file Packs the baked pictures of each set into sheets before a build (docs/architecture.md section 4):
 * public/sheets/<set>.json, its pages and its shapes, and index.json with the sizes.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bakedSets, bytesOf, sheetsOf } from './sheets.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FROM = `${ROOT}art/baked`;
const TO = `${ROOT}public/sheets`;

rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });

const index = {};
let total = 0;
let shapes = 0;
for (const [set, baked] of bakedSets(FROM)) {
  const { sheet, files } = sheetsOf(set, baked);
  for (const [file, bytes] of files) writeFileSync(`${TO}/${file}`, bytes);
  writeFileSync(`${TO}/${set}.json`, JSON.stringify(sheet));
  const inShapes = sheet.shapes ? files.find(([file]) => file === sheet.shapes.file)[1].length : 0;
  index[set] = { models: Object.keys(sheet.models), bytes: bytesOf(sheet), shapes: inShapes };
  total += index[set].bytes;
  shapes += inShapes;
}
writeFileSync(`${TO}/index.json`, JSON.stringify(index));
const mb = (bytes) => (bytes / 1048576).toFixed(1);
console.log(`pack: ${Object.keys(index).length} sets, ${mb(total)} MB of pictures on the graphics chip, ${mb(shapes)} MB of shapes`);
