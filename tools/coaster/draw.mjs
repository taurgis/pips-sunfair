/**
 * `node tools/coaster/draw.mjs <folder> [seed ...]`: writes each coaster as a picture, from above and from the
 * side. Grey dashes: the line that was drawn. Red rails: a slope close to its limit of 40 degrees. Without
 * seeds it takes one stroke of every kind, one on a half full park and one with the first hill pulled up.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { makeField, supportsOf, trackOf } from '../../src/core/coaster/index.js';
import { siteOf } from '../../src/core/coaster/site.js';
import { N } from '../../src/shared/iso.js';
import { makePark, openTiles } from './parks.mjs';
import { KINDS, stroke } from './strokes.mjs';

const CLOSE = 35; // degrees: this near the limit is shown in red
const S = 10; // pixels a tile
const FROM = { x: 4, y: 12, w: 56, h: 52 }; // the part of the island that is open
const UP = 22; // pixels a tile of height

const at = (v) => v.toFixed(1);
const line = (points) => points.map(([x, y]) => `${at(x)},${at(y)}`).join(' ');

function ground(site) {
  const out = [];
  for (let y = FROM.y; y < FROM.y + FROM.h; y++) {
    for (let x = FROM.x; x < FROM.x + FROM.w; x++) {
      if (x >= N || y >= N) continue;
      const fill = !site.open(x, y) ? '#b9c9d6' : site.walk(x, y) ? '#e8d9b0' : '#bfe0a0';
      out.push(`<rect x="${(x - FROM.x) * S}" y="${(y - FROM.y) * S}" width="${S}" height="${S}" fill="${fill}"/>`);
    }
  }
  for (const box of site.solid) {
    out.push(`<rect x="${(box.x - box.w - FROM.x) * S}" y="${(box.y - box.h - FROM.y) * S}" width="${2 * box.w * S}" height="${2 * box.h * S}" `
      + 'fill="#8a7560" fill-opacity="0.75"/>');
  }
  return out.join('');
}

const steep = (track, i) => {
  const j = (i + 1) % track.n;
  const flat = Math.hypot(track.x[j] - track.x[i], track.y[j] - track.y[i]) || 1;
  return Math.abs(Math.atan((track.h[j] - track.h[i]) / flat)) * 180 / Math.PI >= CLOSE;
};

function above(answer, site, drawn, posts) {
  const { track } = answer;
  const px = (x, y) => [(x - FROM.x) * S, (y - FROM.y) * S];
  const rails = [];
  for (let i = 0; i < track.n; i++) {
    const j = (i + 1) % track.n;
    const [x0, y0] = px(track.x[i], track.y[i]);
    const [x1, y1] = px(track.x[j], track.y[j]);
    const colour = steep(track, i) ? '#e0201c' : i * track.step < track.lift.to ? '#7a3fb0' : '#1f5fa8';
    const wide = 2 + track.h[i] * 0.6;
    rails.push(`<line x1="${at(x0)}" y1="${at(y0)}" x2="${at(x1)}" y2="${at(y1)}" stroke="${colour}" stroke-width="${at(wide)}" stroke-linecap="round"/>`);
  }
  const feet = posts.flatMap((post) => post.feet).map(([u, v]) => {
    const [x, y] = px(u, v);
    return `<circle cx="${at(x)}" cy="${at(y)}" r="2" fill="#333"/>`;
  });
  const { x, y, dir } = answer.station;
  const [sx, sy] = px(x, y);
  const [ax, ay] = px(dir > 0 ? x + 3.4 : x + 0.6, y + 1);
  return `${ground(site)}<polyline points="${line(drawn.map(([u, v]) => px(u, v)))}" fill="none" stroke="#555" stroke-width="1.5" stroke-dasharray="4 4"/>`
    + `<rect x="${sx}" y="${sy}" width="${4 * S}" height="${3 * S}" fill="none" stroke="#000" stroke-width="2"/>`
    + `${rails.join('')}${feet.join('')}<circle cx="${at(ax)}" cy="${at(ay)}" r="4" fill="#fff" stroke="#000"/>`;
}

function side(track) {
  const wide = FROM.w * S;
  const k = wide / track.length;
  const base = 10 * UP;
  const out = [];
  for (let h = 0; h <= 8; h += 2) {
    out.push(`<line x1="0" x2="${wide}" y1="${base - h * UP}" y2="${base - h * UP}" stroke="#ddd"/>`
      + `<text x="2" y="${base - h * UP - 2}" font-size="10" fill="#777">${h}</text>`);
  }
  for (let i = 0; i < track.n - 1; i++) {
    const s = i * track.step;
    out.push(`<line x1="${at(s * k)}" y1="${at(base - track.h[i] * UP)}" x2="${at((s + track.step) * k)}" y2="${at(base - track.h[i + 1] * UP)}" `
      + `stroke="${steep(track, i) ? '#e0201c' : s < track.lift.to ? '#7a3fb0' : '#1f5fa8'}" stroke-width="3" stroke-linecap="round"/>`);
  }
  return out.join('');
}

function cases(seeds) {
  const empty = makePark(1);
  const half = makePark(2, 6, 30);
  const tiles = openTiles(empty);
  if (seeds.length) return seeds.map((seed) => ({ name: `seed-${seed}`, park: empty, drawn: stroke(seed, tiles) }));
  const all = KINDS.map((kind, i) => ({ name: kind, park: empty, drawn: stroke(i + 3, tiles, kind) }));
  all.push({ name: 'half-full-park', park: half, drawn: stroke(102, openTiles(half), 'blob') });
  all.push({ name: 'hill-pulled-up', park: empty, drawn: stroke(3, tiles, 'oval'), high: [1.5] });
  return all;
}

const [folder, ...seeds] = process.argv.slice(2);
if (!folder) throw new Error('say which folder the pictures go in');
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: FROM.w * S, height: FROM.h * S + 11 * UP + 24 }, deviceScaleFactor: 2 });
for (const { name, park, drawn, high } of cases(seeds.map(Number))) {
  const answer = trackOf(drawn, park, high);
  if (answer.ok === false) {
    console.log(`${name}: ${answer.why}`);
    continue;
  }
  const site = siteOf(park);
  const posts = supportsOf(answer.track, makeField(site));
  const { track } = answer;
  const title = `${name}: ${track.length.toFixed(0)} tiles long, ${track.top.toFixed(1)} high, ${track.seconds.toFixed(0)} s`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${FROM.w * S}" height="${FROM.h * S + 11 * UP + 24}" font-family="sans-serif">`
    + `<rect width="100%" height="100%" fill="#fff"/><text x="6" y="16" font-size="14">${title}</text>`
    // a nested picture, so that what reaches beyond the island part is cut off
    + `<svg y="24" width="${FROM.w * S}" height="${FROM.h * S}">${above(answer, site, drawn, posts)}</svg>`
    + `<g transform="translate(0 ${24 + FROM.h * S + UP / 2})">${side(track)}</g></svg>`;
  await page.setContent(`<style>body{margin:0}</style>${svg}`);
  await page.screenshot({ path: join(folder, `${name}.png`) });
  writeFileSync(join(folder, `${name}.svg`), svg);
  console.log(`${name}: ${title}`);
}
await browser.close();
