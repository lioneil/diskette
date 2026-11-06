const GUIDE = 'docs/wiki/coding/vue/structure.md';
const SHARED = [
  'controls',
  'icons',
  'animations',
  'illustrations',
  'renderless',
  'containers',
  'feedback',
  'display',
  'images',
  'selection',
];
const DIRECTIONS = {
  controls: SHARED,
  shells: SHARED,
  renderless: SHARED,
  containers: SHARED,
  feedback: SHARED,
  display: SHARED,
  images: SHARED,
  selection: SHARED,
  icons: [],
  illustrations: [],
  animations: ['animations'],
};

// A component folder may import only the folders its tier lists, and always its own.
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Keep component imports pointing from a tier toward the folders it may use' },
    schema: [
      {
        type: 'object',
        properties: {
          folders: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } } },
          guide: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      direction:
        'components/{{ from }}/ may import components only from {{ allowed }}. Take {{ target }} through a slot or a prop ({{ guide }}).',
    },
  },
  create(context) {
    const path = context.filename.replaceAll('\\', '/');
    const at = path.lastIndexOf('/src/components/');
    if (at < 0 || !/\.(vue|js|ts)$/.test(path)) return {};
    const parts = path.slice(at + '/src/components/'.length).split('/');
    if (parts.length < 2) return {};
    const from = parts[0];
    const { folders: directions = DIRECTIONS, guide = GUIDE } = context.options[0] ?? {};
    if (!Object.hasOwn(directions, from)) return {};
    const allowed = directions[from];
    const check = (node, target) => {
      if (typeof target !== 'string') return;
      const folder = /^@\/components\/([a-z][a-z0-9-]*)\//.exec(target)?.[1];
      if (!folder || folder === from || allowed.includes(folder)) return;
      context.report({
        node,
        messageId: 'direction',
        data: { from, allowed: allowed.length ? allowed.join(', ') : 'its own folder', target, guide },
      });
    };
    return {
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value);
      },
      ImportExpression(node) {
        check(node, node.source.value);
      },
    };
  },
};
