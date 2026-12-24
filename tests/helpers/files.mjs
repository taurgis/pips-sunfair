import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Paths below `dir` (relative to the repository, with `/`) that end in one of `extensions`. */
export function filesIn(dir, extensions) {
  const out = [];
  const visit = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const next = join(path, entry.name);
      if (entry.isDirectory()) visit(next);
      else if (extensions.some((extension) => entry.name.endsWith(extension))) {
        out.push(relative(root, next).split('\\').join('/'));
      }
    }
  };
  // A folder whose package has not pushed yet has no files.
  if (existsSync(join(root, dir))) visit(join(root, dir));
  return out.sort();
}
