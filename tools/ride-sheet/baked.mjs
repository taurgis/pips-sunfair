/**
 * @file The baked shape of a live part (`<model>.shape.bin`) as shapes again, in one of its three sizes: 0 close
 * by, 1 at normal zoom, 2 far out. What the park draws live, so the page shows the ride as the game has it.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PALETTE } from '../../src/shared/palette.js';
import { ROOT } from '../bake/models.mjs';
import { readShape } from '../bake/shapes.mjs';
import { LAMP_SLOT } from '../../art/kit/colour.js';

const made = new Map();

/** @returns a new object with the shape `name` of a baked model */
export function bakedShape(model, name, size) {
  const key = `${model.name}/${name}/${size}`;
  let geometry = made.get(key);
  if (!geometry) made.set(key, (geometry = read(model, name, size)));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

function read(model, name, size) {
  const { head, data } = readShape(readFileSync(`${ROOT}art/baked/${model.set}/${model.name}.shape.bin`));
  const [points, , indices, used] = head.shapes[name].lods[size];
  const list = { position: [], normal: [], color: [], slot: [] };
  for (let i = 0; i < used; i++) {
    const at = points + data.readUInt16LE(indices + i * 2) * 12;
    for (let k = 0; k < 3; k++) {
      list.position.push(data.readInt16LE(at + k * 2) / 2000);
      list.normal.push(data.readInt8(at + 8 + k) / 127);
    }
    const number = data.readUInt8(at + 7);
    const colour = new THREE.Color(PALETTE[number]);
    list.color.push(colour.r, colour.g, colour.b);
    list.slot.push(data.readUInt8(at + 11) ? LAMP_SLOT : number);
  }
  const geometry = new THREE.BufferGeometry();
  for (const [key, values] of Object.entries(list)) geometry.setAttribute(key, new THREE.Float32BufferAttribute(values, key === 'slot' ? 1 : 3));
  return geometry;
}
