import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cached, srcRoot } from '../classes.js';

// A component takes every prop a props factory declares from that factory, so defineProps never writes such a key by hand.
const GUIDE = 'docs/wiki/coding/vue/structure.md';
const FACTORY = /^(make[A-Z][A-Za-z0-9]*Props)\.[jt]s$/;
const keyName = (p) =>
  p.key.type === 'Identifier' && !p.computed ? p.key.name : p.key.type === 'Literal' ? String(p.key.value) : null;

// The keys a factory file declares itself: the properties of each top-level `const x = { ... }` object.
const declaredKeys = (ast) =>
  ast.body
    .flatMap((s) =>
      s.type === 'VariableDeclaration'
        ? s.declarations
        : s.declaration?.type === 'VariableDeclaration'
          ? s.declaration.declarations
          : [],
    )
    .filter((d) => d.init?.type === 'ObjectExpression')
    .flatMap((d) => d.init.properties.filter((p) => p.type === 'Property').map(keyName))
    .filter(Boolean);

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Take every prop a props factory declares from that factory' },
    schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }],
    messages: {
      handWritten:
        '{{ key }} is declared by {{ factory }}. Spread {{ factory }}() and pass a default it changes by name ({{ guide }}).',
    },
  },
  create(context) {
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
        const keys = cached(file, (code) =>
          declaredKeys(
            parser.parseForESLint(code, {
              ...parserOptions,
              ecmaVersion: 'latest',
              sourceType: 'module',
              filePath: file,
            }).ast,
          ),
        );
        for (const key of keys) if (!map.has(key)) map.set(key, match[1]);
      }
      return map;
    };
    return {
      CallExpression(node) {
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
