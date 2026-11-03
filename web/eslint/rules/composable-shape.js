import { basename } from 'node:path';

// composables/useX.js (or useX.ts) exports one named function, useX, and nothing else. Type exports do not count.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'One composable per file, exported by name' },
    schema: [],
    messages: {
      name: 'A composable file is named useX.js or useX.ts.',
      exports: 'A composable file exports one named function, {{ name }}, and nothing else.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const file = basename(context.filename);
        if (!/^use[A-Z][A-Za-z0-9]*\.[jt]s$/.test(file)) {
          context.report({ node, messageId: 'name' });
          return;
        }
        const name = file.slice(0, -3);
        const exported = [];
        for (const s of node.body) {
          if (s.type === 'ExportDefaultDeclaration') exported.push('default');
          if (s.type === 'ExportAllDeclaration') exported.push('*');
          if (s.type !== 'ExportNamedDeclaration' || s.exportKind === 'type') continue;
          if (s.declaration?.type === 'FunctionDeclaration' || s.declaration?.type === 'ClassDeclaration')
            exported.push(s.declaration.id.name);
          if (s.declaration?.type === 'VariableDeclaration')
            exported.push(...s.declaration.declarations.map((d) => d.id.name ?? '(pattern)'));
          for (const spec of s.specifiers) if (spec.exportKind !== 'type') exported.push(spec.exported.name);
        }
        if (exported.length !== 1 || exported[0] !== name)
          context.report({ node, messageId: 'exports', data: { name } });
      },
    };
  },
};
