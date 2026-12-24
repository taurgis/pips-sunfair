#!/usr/bin/env node
/**
 * @file Packs the baked pictures of each set into sheets before a build (docs/architecture.md section 4):
 * public/sheets/<set>.json and its pages, the shapes for the ride beside them, and index.json with the sizes.
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bakedSets, bytesOf, sheetsOf } from './sheets.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FROM = `${ROOT}art/baked`;
const TO = `${ROOT}public/sheets`;

rmSync(TO, { recursive: true, force: true });
mkdirSync(TO, { recursive: true });

const index = {};
let total = 0;
for (const [set, baked] of bakedSets(FROM)) {
  const { sheet, files } = sheetsOf(set, baked);
  for (const [file, bytes] of files) writeFileSync(`${TO}/${file}`, bytes);
  writeFileSync(`${TO}/${set}.json`, JSON.stringify(sheet));
  for (const shape of readdirSync(`${FROM}/${set}`).filter((f) => f.endsWith('.shape.bin'))) {
    copyFileSync(`${FROM}/${set}/${shape}`, `${TO}/${shape}`);
  }
  index[set] = { models: Object.keys(sheet.models), bytes: bytesOf(sheet) };
  total += index[set].bytes;
}
writeFileSync(`${TO}/index.json`, JSON.stringify(index));
console.log(`pack: ${Object.keys(index).length} sets, ${(total / 1048576).toFixed(1)} MB of pictures on the graphics chip`);
