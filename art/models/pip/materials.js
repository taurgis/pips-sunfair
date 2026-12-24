/** @file Pip's material. The ink line round him is drawn by the bake. */
import { MeshStandardMaterial } from 'three';

export const INK = '#173f45';
export const plainMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
