import { basename } from 'node:path';

// components/icons/IconX.vue is one decorative <svg> that paints with currentColor.
const attr = (el, name) => el.startTag.attributes.find((a) => !a.directive && a.key.name === name)?.value?.value;
const elements = (el) => el.children.filter((c) => c.type === 'VElement');
const paintsCurrentColor = (el) =>
  attr(el, 'fill') === 'currentColor' || attr(el, 'stroke') === 'currentColor' || elements(el).some(paintsCurrentColor);

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Icons are one decorative svg each, tinted by currentColor' },
    schema: [],
    messages: {
      name: 'An icon file is named Icon<Name>.vue.',
      root: 'An icon template is a single <svg>.',
      hidden: 'An icon <svg> carries aria-hidden="true"; the control around it carries the label.',
      color: 'An icon paints with currentColor on its stroke or fill, so it takes the text color.',
    },
  },
  create(context) {
    return {
      Program(node) {
        if (!/^Icon[A-Z][A-Za-z0-9]*\.vue$/.test(basename(context.filename)))
          context.report({ node, messageId: 'name' });
        const template = context.sourceCode.ast.templateBody;
        const roots = template ? elements(template) : [];
        if (roots.length !== 1 || roots[0].name !== 'svg') {
          context.report({ node, messageId: 'root' });
          return;
        }
        const svg = roots[0];
        if (attr(svg, 'aria-hidden') !== 'true') context.report({ node: svg, messageId: 'hidden' });
        if (!paintsCurrentColor(svg)) context.report({ node: svg, messageId: 'color' });
      },
    };
  },
};
