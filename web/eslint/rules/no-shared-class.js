import { existsSync } from 'node:fs';
import { basename, relative } from 'node:path';
import { elementClasses, kebab, srcRoot, styleClasses, vueFiles } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/styling.md';

// The component that draws a class: the longest kebab-case name that equals the class or starts it with a hyphen.
const ownerOf = (name, components) =>
  components
    .filter(({ kebab: own }) => name === own || name.startsWith(`${own}-`))
    .sort((a, b) => b.kebab.length - a.kebab.length)[0];

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Report a class that belongs to another component' },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'object', additionalProperties: { type: 'string' } }, guide: { type: 'string' } },
        additionalProperties: false,
      },
    ],
    messages: {
      owned:
        "{{ name }} belongs to {{ owner }}. Pass its content through that component's props or slots ({{ guide }}).",
    },
  },
  create(context) {
    return {
      Program(node) {
        const root = srcRoot(context.filename);
        if (!root) return;
        const self = context.filename.replaceAll('\\', '/');
        const { allow = {}, guide = GUIDE } = context.options[0] ?? {};
        const ownName = kebab(basename(self));
        const folder = `${root}/components`;
        const components = (existsSync(folder) ? vueFiles(folder) : [])
          .map((file) => file.replaceAll('\\', '/'))
          .map((file) => ({ file, kebab: kebab(basename(file)) }));
        const report = (name, loc) => {
          if (name in allow) return;
          const owner = ownerOf(name, components);
          if (!owner || owner.file === self || owner.kebab === ownName) return;
          context.report({
            node,
            loc,
            messageId: 'owned',
            data: { name, owner: relative(root, owner.file).replaceAll('\\', '/'), guide },
          });
        };
        const code = context.sourceCode.text;
        for (const { names, loc } of elementClasses(code)) for (const name of names) report(name, loc);
        for (const { name, loc } of styleClasses(code)) report(name, { start: { line: loc.line, column: loc.column } });
      },
    };
  },
};
