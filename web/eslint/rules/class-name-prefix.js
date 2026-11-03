import { basename } from 'node:path';
import { elementClasses, kebab, styleClasses } from '../classes.js';

const MODIFIERS = ['active', 'checked', 'disabled', 'invalid', 'loading', 'open', 'selected'];
const GUIDE = 'docs/wiki/coding/vue/styling.md';

// A class a component writes is the component's name, or the name followed by a hyphen and a part.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Start every class a component writes with the name of the component' },
    schema: [
      {
        type: 'object',
        properties: {
          modifiers: { type: 'array', items: { type: 'string' } },
          allow: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } },
          guide: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      prefix:
        '{{ name }} does not start with {{ prefix }}. Name it {{ prefix }}-<part>, or move the markup into the component that draws it ({{ guide }}).',
    },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        const at = path.lastIndexOf('/src/components/');
        if (at < 0 || !path.endsWith('.vue')) return;
        const { modifiers = MODIFIERS, allow = {}, guide = GUIDE } = context.options[0] ?? {};
        const own = allow[path.slice(at + '/src/components/'.length)] ?? [];
        const prefix = kebab(basename(path));
        const starts = (name) => name === prefix || name.startsWith(`${prefix}-`);
        const report = (name, loc) => context.report({ node, loc, messageId: 'prefix', data: { name, prefix, guide } });
        const code = context.sourceCode.text;
        for (const { names, loc } of elementClasses(code)) {
          // A bare modifier is valid only on the element that has the root class.
          const isRoot = names.includes(prefix);
          for (const name of names) {
            if (starts(name) || own.includes(name) || (isRoot && modifiers.includes(name))) continue;
            report(name, loc);
          }
        }
        for (const { name, loc, compound } of styleClasses(code)) {
          // A bare modifier is valid in a selector only in the compound that names the root class.
          if (starts(name) || own.includes(name) || (compound.includes(prefix) && modifiers.includes(name))) continue;
          report(name, { start: { line: loc.line, column: loc.column } });
        }
      },
    };
  },
};
