/**
 * Type check (`npm run typecheck`): src/contracts.js and every file in src/ that
 * names it, with the JSDoc types of the contract. Other files are read for their
 * types, but their own mistakes are not reported, so code taken from the other
 * Pip games stays as it is until it uses a contract.
 */
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
const { options, fileNames, errors } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const program = ts.createProgram(fileNames, options);

const checked = fileNames.filter((file) => file.endsWith('/src/contracts.js')
  || readFileSync(file, 'utf8').includes('contracts.js'));
const found = [
  ...errors,
  ...program.getOptionsDiagnostics(),
  ...program.getGlobalDiagnostics(),
  ...checked.flatMap((file) => {
    const source = program.getSourceFile(file);
    return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
  }),
];

if (found.length) {
  console.error(ts.formatDiagnostics(found, {
    getCurrentDirectory: () => root,
    getCanonicalFileName: (file) => relative(root, file),
    getNewLine: () => '\n',
  }));
  process.exit(1);
}
console.log(`TYPE CHECK OK: ${checked.length} files that use src/contracts.js`);
