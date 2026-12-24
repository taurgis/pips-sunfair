/** The lint rule for src/core/: nothing that may give another last digit on another device. */
import test from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../../tools/lint-rules/pip-rules.mjs';

function reported(type, node) {
  let count = 0;
  plugin.rules['no-device-math'].create({ report: () => (count += 1) })[type](node);
  return count;
}

const math = (name) => ({ object: { type: 'Identifier', name: 'Math' }, property: { type: 'Identifier', name }, computed: false });

test('the rule refuses functions that differ, and chance, and lets the exact ones be', () => {
  for (const name of ['sin', 'cos', 'pow', 'exp', 'hypot', 'atan2', 'random']) assert.equal(reported('MemberExpression', math(name)), 1, name);
  for (const name of ['floor', 'sqrt', 'abs', 'min', 'max', 'PI']) assert.equal(reported('MemberExpression', math(name)), 0, name);
  assert.equal(reported('BinaryExpression', { operator: '**' }), 1);
  assert.equal(reported('AssignmentExpression', { operator: '**=' }), 1);
});
