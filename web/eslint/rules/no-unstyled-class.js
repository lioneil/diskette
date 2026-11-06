import { basename } from 'node:path';
import { elementClasses, hasUnreadScopedStyle, styleClasses } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/styling.md';

// A class a component writes is styled by that component's own scoped style.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: "Write a class outside the generic folders only for the component's own scoped style" },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } }, guide: { type: 'string' } },
        additionalProperties: false,
      },
    ],
    messages: {
      unstyled:
        '{{ name }} is not styled in this component. A class outside the generic folders is for the component\'s own styles; identify the component with data-component="{{ component }}" ({{ guide }}).',
    },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        if (!path.endsWith('.vue')) return;
        const { allow = [], guide = GUIDE } = context.options[0] ?? {};
        const component = basename(path, '.vue');
        const code = context.sourceCode.text;
        // Without the classes of a scoped style the rule cannot read, it cannot tell which classes are styled.
        if (hasUnreadScopedStyle(code)) return;
        const styled = new Set(styleClasses(code).map(({ name }) => name));
        for (const { names, loc } of elementClasses(code)) {
          for (const name of names) {
            if (styled.has(name) || allow.includes(name)) continue;
            context.report({ node, loc, messageId: 'unstyled', data: { name, component, guide } });
          }
        }
      },
    };
  },
};
