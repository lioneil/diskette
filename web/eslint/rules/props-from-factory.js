import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { srcRoot } from '../classes.js';

// A component takes every prop a props factory declares from that factory, so defineProps never writes such a key by hand.
const GUIDE = 'docs/wiki/coding/vue/structure.md';
const FACTORY = /^(make[A-Z][A-Za-z0-9]*Props)\.[jt]s$/;
const SKIPPED = new Set(['parent', 'loc', 'range', 'tokens', 'comments']);

// The keys each factory file declares, by file path, kept while the file's modification time is unchanged.
const cache = new Map();

// The name of an object property's key, or null when it is computed or not a name or a literal.
const keyName = (p) =>
  p.key.type === 'Identifier' && !p.computed ? p.key.name : p.key.type === 'Literal' ? String(p.key.value) : null;

// Calls `visit` with every node under `node`.
const walk = (node, visit) => {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (SKIPPED.has(key)) continue;
    for (const child of Array.isArray(value) ? value : [value]) walk(child, visit);
  }
};

const isCall = (node, test) =>
  node?.type === 'CallExpression' && node.callee.type === 'Identifier' && test(node.callee.name);

// The keys a factory file declares itself: the properties of each object that reaches `applyDefaults` as its first
// argument or is spread into an object the factory returns, written inline or as a top-level `const x = { ... }`.
// A spread of another `make*Props` call is skipped, since that file declares its own keys.
const declaredKeys = (ast) => {
  const constants = new Map();
  for (const statement of ast.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (declaration?.type !== 'VariableDeclaration') continue;
    for (const { id, init } of declaration.declarations) {
      if (id.type === 'Identifier' && init?.type === 'ObjectExpression') constants.set(id.name, init);
    }
  }
  const resolve = (node) => (node?.type === 'Identifier' ? constants.get(node.name) : node);
  const objects = [];
  walk(ast, (node) => {
    if (isCall(node, (name) => name === 'applyDefaults')) objects.push(resolve(node.arguments[0]));
    if (node.type !== 'ObjectExpression') return;
    for (const property of node.properties) {
      if (property.type !== 'SpreadElement') continue;
      if (isCall(property.argument, () => true)) continue;
      objects.push(resolve(property.argument));
    }
  });
  return objects
    .filter((object) => object?.type === 'ObjectExpression')
    .flatMap((object) => object.properties.filter((p) => p.type === 'Property').map(keyName))
    .filter(Boolean);
};

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Take every prop a props factory declares from that factory' },
    schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }],
    messages: {
      handWritten:
        '{{ key }} is declared by {{ factory }}. Spread {{ factory }}() and pass a default it changes by name, or give a prop with another meaning another name ({{ guide }}).',
    },
  },
  create: (context) => {
    const { guide = GUIDE } = context.options[0] ?? {};
    let owners;
    const load = () => {
      const map = new Map();
      const root = srcRoot(context.filename);
      if (!root) return map;
      const dir = join(root, 'props');
      let names;
      try {
        names = readdirSync(dir).sort();
      } catch {
        return map;
      }
      const { parser, parserOptions } = context.languageOptions;
      for (const name of names) {
        const match = FACTORY.exec(name);
        if (!match) continue;
        const file = join(dir, name);
        const { mtimeMs } = statSync(file);
        let hit = cache.get(file);
        if (hit?.mtimeMs !== mtimeMs) {
          const { ast } = parser.parseForESLint(readFileSync(file, 'utf8'), {
            ...parserOptions,
            ecmaVersion: 'latest',
            sourceType: 'module',
            filePath: file,
          });
          hit = { mtimeMs, keys: declaredKeys(ast) };
          cache.set(file, hit);
        }
        const { keys } = hit;
        for (const key of keys) if (!map.has(key)) map.set(key, match[1]);
      }
      return map;
    };
    return {
      CallExpression: (node) => {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'defineProps') return;
        const [argument] = node.arguments;
        if (argument?.type !== 'ObjectExpression') return;
        owners ??= load();
        for (const property of argument.properties) {
          if (property.type !== 'Property') continue;
          const key = keyName(property);
          const factory = key && owners.get(key);
          if (factory) context.report({ node: property, messageId: 'handWritten', data: { key, factory, guide } });
        }
      },
    };
  },
};
