import { join } from 'node:path';
import postcss from 'postcss';
import { cached, renderedClasses, srcRoot } from '../classes.js';

const isReducedMotion = (rule) => rule.parent?.name === 'media' && /prefers-reduced-motion/.test(rule.parent.params);

// The dk-* classes the global stylesheet names in selectors. The reduced-motion block names component classes on purpose.
const globalClasses = (css) => {
  const classes = new Set();
  postcss.parse(css).walkRules((rule) => {
    if (isReducedMotion(rule)) return;
    for (const [, name] of rule.selector.matchAll(/\.(dk-[A-Za-z0-9_-]+)/g)) classes.add(name);
  });
  return classes;
};

// A class a component renders is styled in that component, not in the global stylesheet.
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep the styles of a component class out of src/styles/app.css' },
    schema: [],
    messages: {
      global:
        '{{ name }} is rendered by this component but styled in src/styles/app.css. Move the rule into the component.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const root = srcRoot(context.filename);
        if (!root) return;
        let styled;
        try {
          styled = cached(join(root, 'styles', 'app.css'), globalClasses);
        } catch {
          return;
        }
        for (const name of renderedClasses(context.sourceCode.text))
          if (styled.has(name)) context.report({ node, messageId: 'global', data: { name } });
      },
    };
  },
};
