// The park of ../park with the files of this folder over it, in out/site. The other tools import this first.
import fs from 'node:fs';
import path from 'node:path';

const here = path.join(import.meta.dirname, '..'), site = path.join(here, 'out/site');
fs.rmSync(site, { recursive: true, force: true });
fs.cpSync(path.join(here, '../park/site'), site, { recursive: true });
for (const d of ['js', 'img']) fs.cpSync(path.join(here, d), path.join(site, d), { recursive: true });
process.env.ROOT = site;
