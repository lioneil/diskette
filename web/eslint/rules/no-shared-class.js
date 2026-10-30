import { relative } from 'node:path';
import { classesOfFile, renderedClasses, srcRoot, vueFiles } from '../classes.js';

// A dk-* class a component renders belongs to that component, so no other template under src/ writes it.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Make markup that two components both write by hand into one component' },
    schema: [{ type: 'object', additionalProperties: { type: 'string' } }],
    messages: {
      shared: '{{ name }} is also rendered in {{ files }}. Shared markup should become a component.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const root = srcRoot(context.filename);
        if (!root) return;
        const self = context.filename.replaceAll('\\', '/');
        const allowed = context.options[0] ?? {};
        const mine = renderedClasses(context.sourceCode.text);
        const others = vueFiles(root)
          .filter((file) => file.replaceAll('\\', '/') !== self)
          .map((file) => ({ file, classes: classesOfFile(file) }));
        for (const name of mine) {
          if (name in allowed) continue;
          const files = others.filter((o) => o.classes.has(name)).map((o) => relative(root, o.file));
          if (files.length) context.report({ node, messageId: 'shared', data: { name, files: files.join(', ') } });
        }
      },
    };
  },
};
