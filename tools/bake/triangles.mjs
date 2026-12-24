/**
 * @file Takes a posed model apart: its triangles in world places, with colours, normals and what kind of surface each
 * is, and its markers.
 */
import * as THREE from 'three';

export const FLOOR = 1;
export const LAMP = 2;

const srgb = new THREE.Color();
const v = new THREE.Vector3();
const n = new THREE.Vector3();
const normalMatrix = new THREE.Matrix3();

/** Under `floor` somewhere above it. */
function isFloor(object) {
  for (let o = object; o; o = o.parent) if (o.userData.floor) return true;
  return false;
}

/** The number of the part that it belongs to, in a shape for the ride: the nearest `userData.part`, or 0. */
function partOf(object) {
  for (let o = object; o; o = o.parent) if (o.userData.part !== undefined) return o.userData.part;
  return 0;
}

/** A place of a point; a skinned body is bent into its pose. */
function point(mesh, i, out) {
  if (mesh.isSkinnedMesh) mesh.getVertexPosition(i, out);
  else out.fromBufferAttribute(mesh.geometry.attributes.position, i);
  return out.applyMatrix4(mesh.matrixWorld);
}

/** The normals of a mesh in its pose. */
function normalsOf(mesh) {
  const g = mesh.geometry;
  if (!mesh.isSkinnedMesh) return g.attributes.normal;
  const bent = new THREE.BufferGeometry();
  const count = g.attributes.position.count;
  const places = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) mesh.getVertexPosition(i, v).toArray(places, i * 3);
  bent.setAttribute('position', new THREE.BufferAttribute(places, 3));
  bent.setIndex(g.index);
  bent.computeVertexNormals();
  return bent.attributes.normal;
}

const skipped = (mesh) => [mesh.material].flat()[0]?.side === THREE.BackSide;

function add(mesh, out) {
  const g = mesh.geometry;
  const normal = normalsOf(mesh);
  const colour = g.attributes.color;
  const slot = g.attributes.slot;
  const count = (g.index ?? g.attributes.position).count;
  const flip = mesh.matrixWorld.determinant() < 0;
  const floor = isFloor(mesh) ? FLOOR : 0;
  const part = partOf(mesh);
  normalMatrix.getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i + 2 < count; i += 3) {
    const corners = flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2];
    const s = Math.round(slot?.getX(g.index ? g.index.getX(i) : i) ?? 0);
    for (const c of corners) {
      const k = g.index ? g.index.getX(c) : c;
      point(mesh, k, v);
      out.position.push(v.x, v.y, v.z);
      n.fromBufferAttribute(normal, k).applyMatrix3(normalMatrix).normalize();
      out.normal.push(n.x, n.y, n.z);
      if (colour) srgb.setRGB(colour.getX(k), colour.getY(k), colour.getZ(k));
      else srgb.copy(mesh.material.color);
      srgb.convertLinearToSRGB();
      out.colour.push(srgb.r * 255, srgb.g * 255, srgb.b * 255);
    }
    out.part.push(part);
    out.slot.push(s === 255 ? 0 : s);
    out.flags.push(floor | (s === 255 ? LAMP : 0));
  }
}

function marker(object) {
  const p = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld);
  const ahead = new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld);
  const turn = (Math.atan2(ahead.x, ahead.z) / (Math.PI * 2) + 1) % 1;
  const row = object.parent?.userData.rim ? object.parent.id : undefined;
  return { ...object.userData.marker, row, x: p.x, height: p.y, y: p.z, turn };
}

/**
 * @param {THREE.Object3D} object what a frame of a model gave
 * @returns `position`, `normal`, `colour` (sRGB, 0 to 255): nine numbers for a triangle; `slot`, `flags`, `part`: one.
 */
export function takeApart(object) {
  const out = { position: [], normal: [], colour: [], slot: [], flags: [], part: [], markers: [] };
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (o.isSkinnedMesh) o.skeleton.update();
  });
  object.traverseVisible((o) => {
    if (o.userData.marker) out.markers.push(marker(o));
    else if (o.isMesh && !skipped(o)) add(o, out);
  });
  return {
    position: Float64Array.from(out.position),
    normal: Float32Array.from(out.normal),
    colour: Float32Array.from(out.colour),
    slot: Uint8Array.from(out.slot),
    flags: Uint8Array.from(out.flags),
    part: Uint8Array.from(out.part),
    markers: out.markers,
  };
}
