// The lint rules of the Pip games (pips-engine, tools/check/lint-rules.mjs), and one of
// Sunfair's own. .oxlintrc.json gives IndexedDB its own file, src/platform/pictures.js.
import shared from 'pips-engine/check/lint-rules.mjs';

// These may give another last digit in another browser, and then the same park gives another day
// (docs/architecture.md section 3). Math.random() is not allowed in the rules at all.
const SAFE_MATH = new Set(['floor', 'ceil', 'round', 'trunc', 'sqrt', 'abs', 'min', 'max', 'sign', 'imul', 'fround', 'clz32']);

const noDeviceMath = {
  meta: {
    type: 'problem',
    docs: { description: 'No function that differs between devices, and no chance, in src/core/.' },
    schema: [],
  },
  create(context) {
    const message = (what) => `${what} may differ between devices. Use + - * /, comparisons and ${[...SAFE_MATH].slice(0, 7).join(', ')}.`;
    return {
      MemberExpression(node) {
        if (node.object.type !== 'Identifier' || node.object.name !== 'Math') return;
        const name = node.computed ? node.property.value : node.property.name;
        if (typeof name === 'string' && (SAFE_MATH.has(name) || /^[A-Z0-9_]+$/.test(name))) return;
        context.report({ node, message: message(`Math.${name ?? '[...]'}`) });
      },
      BinaryExpression(node) {
        if (node.operator === '**') context.report({ node, message: message('**') });
      },
      AssignmentExpression(node) {
        if (node.operator === '**=') context.report({ node, message: message('**=') });
      },
    };
  },
};

export default {
  meta: shared.meta,
  rules: { ...shared.rules, 'no-device-math': noDeviceMath },
};
