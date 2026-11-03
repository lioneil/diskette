import { basename } from 'node:path';

// props/makeXProps.js (or .ts) exports one function, makeXProps(own), that returns a props object. It holds no state.
const NAME = /^make[A-Z][A-Za-z0-9]*Props\.[jt]s$/;
const isFunction = (n) => n?.type === 'ArrowFunctionExpression' || n?.type === 'FunctionExpression';
const isRuntimeVue = (s) =>
  s.type === 'ImportDeclaration' &&
  (s.source.value === 'vue' || s.source.value.startsWith('@vue/')) &&
  s.importKind !== 'type' &&
  !(s.specifiers.length > 0 && s.specifiers.every((spec) => spec.importKind === 'type'));

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'One props factory per file, with no state, taking the own props as its parameter' },
    schema: [],
    messages: {
      name: 'A props file is named make<Name>Props.js.',
      exports: '{{ file }} exports one function, {{ expected }}, and nothing else.',
      vue: 'A props factory holds no state, so it imports nothing from vue. Put behavior in a composable.',
      param: "{{ expected }} takes the component's own props as its parameter.",
      template: "Document the own parameter with @template, or vue-tsc drops the component's own props from its type.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const file = basename(context.filename);
        if (!NAME.test(file)) {
          context.report({ node, messageId: 'name' });
          return;
        }
        const expected = file.slice(0, -3);
        for (const s of node.body) if (isRuntimeVue(s)) context.report({ node: s, messageId: 'vue' });

        const exported = [];
        let factory = null;
        let factoryExport = null;
        for (const s of node.body) {
          if (s.type === 'ExportDefaultDeclaration') exported.push('default');
          if (s.type === 'ExportAllDeclaration') exported.push('*');
          if (s.type !== 'ExportNamedDeclaration' || s.exportKind === 'type') continue;
          const d = s.declaration;
          if (d?.type === 'FunctionDeclaration') {
            exported.push(d.id.name);
            if (d.id.name === expected) [factory, factoryExport] = [d, s];
          }
          if (d?.type === 'ClassDeclaration') exported.push(d.id.name);
          if (d?.type === 'VariableDeclaration') {
            for (const v of d.declarations) {
              exported.push(v.id.name ?? '(pattern)');
              if (v.id.name === expected && isFunction(v.init)) [factory, factoryExport] = [v.init, s];
            }
          }
          for (const spec of s.specifiers) if (spec.exportKind !== 'type') exported.push(spec.exported.name);
        }
        if (exported.length !== 1 || exported[0] !== expected || !factory) {
          context.report({ node, messageId: 'exports', data: { file, expected } });
          return;
        }
        if (factory.params.length === 0) context.report({ node: factory, messageId: 'param', data: { expected } });
        if (file.endsWith('.js')) {
          const docs = context.sourceCode
            .getCommentsBefore(factoryExport)
            .filter((c) => c.type === 'Block' && c.value.startsWith('*'));
          if (!docs.some((c) => /@template\b/.test(c.value))) context.report({ node: factory, messageId: 'template' });
        }
      },
    };
  },
};
