// Project-specific lint rules for Pip's Sunfair (oxlint JS plugin, ESLint-style API).
// Each rule is small on purpose: read `create(context)` top-down to see what it reports.

// Safari/iOS 15 does not ship these. Use a helper from src/polyfills.js or an older idiom.
const TOO_NEW_GLOBALS = new Set(['structuredClone']);
const TOO_NEW_METHODS = new Set([
  'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with', 'groupBy', 'hasOwn',
]);
// `with` and `hasOwn` would be noisy as plain method names; only flag the unambiguous call shapes.
const METHODS_NEEDING_OBJECT = { hasOwn: 'Object', groupBy: 'Object' };

const noModernApis = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow APIs that do not exist on Safari/iOS 15 (our minimum browser).' },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type === 'Identifier' && TOO_NEW_GLOBALS.has(callee.name)) {
          context.report({ node, message: `${callee.name}() is not available on Safari/iOS 15. Use a polyfill from src/polyfills.js.` });
          return;
        }
        if (callee.type !== 'MemberExpression' || callee.computed || callee.property.type !== 'Identifier') return;
        const name = callee.property.name;
        if (name === 'with') return; // too ambiguous (e.g. other APIs named "with")
        if (!TOO_NEW_METHODS.has(name)) return;
        const needed = METHODS_NEEDING_OBJECT[name];
        if (needed && !(callee.object.type === 'Identifier' && callee.object.name === needed)) return;
        context.report({ node, message: `.${name}() is not available on Safari/iOS 15. Use an older equivalent or add a polyfill.` });
      },
    };
  },
};

/** Which file may touch which browser storage. The other Pip games share the origin. */
const OWNERS = new Map(Object.entries({
  localStorage: /(^|[\\/])src[\\/]platform[\\/]store\.js$/,
  sessionStorage: /(^|[\\/])src[\\/]platform[\\/]store\.js$/,
  indexedDB: /(^|[\\/])src[\\/]platform[\\/]pictures\.js$/,
}));

const storageOnlyInStore = {
  meta: {
    type: 'problem',
    docs: { description: 'localStorage only in src/platform/store.js, IndexedDB only in src/platform/pictures.js.' },
    schema: [],
  },
  create(context) {
    const file = context.filename ?? context.getFilename?.() ?? '';
    return {
      Identifier(node) {
        const owner = OWNERS.get(node.name);
        if (!owner || owner.test(file)) return;
        const parent = node.parent;
        // Ignore `obj.localStorage` property names and `{ localStorage: x }` keys.
        const isOwnerGlobal = parent && parent.type === 'MemberExpression' && parent.object && ['window', 'globalThis', 'self'].includes(parent.object.name);
        if (parent && parent.type === 'MemberExpression' && parent.property === node && !parent.computed && !isOwnerGlobal) return;
        if (parent && parent.type === 'Property' && parent.key === node && !parent.computed) return;
        context.report({ node, message: `Do not use ${node.name} here. Go through src/platform/ so saves stay checked and recoverable.` });
      },
    };
  },
};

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
  meta: { name: 'pip' },
  rules: { 'no-modern-apis': noModernApis, 'storage-only-in-store': storageOnlyInStore, 'no-device-math': noDeviceMath },
};
