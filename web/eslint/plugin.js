import composableShape from './rules/composable-shape.js';
import folderStructure from './rules/folder-structure.js';
import iconShape from './rules/icon-shape.js';
import noLittering from './rules/no-littering.js';

export default {
  meta: { name: 'local' },
  rules: {
    'composable-shape': composableShape,
    'folder-structure': folderStructure,
    'icon-shape': iconShape,
    'no-littering': noLittering,
  },
};
