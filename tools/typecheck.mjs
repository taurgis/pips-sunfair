/**
 * Type check (`npm run typecheck`) of the contracts and every file that names one,
 * shared with the other games (pips-engine, tools/check/typecheck.mjs).
 */
import ts from 'typescript';
import { typecheckCli } from 'pips-engine/check/typecheck.mjs';

typecheckCli({ root: new URL('..', import.meta.url), ts });
