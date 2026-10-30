import composableShape from './rules/composable-shape.js';
import folderStructure from './rules/folder-structure.js';
import iconShape from './rules/icon-shape.js';
import noGlobalComponentClass from './rules/no-global-component-class.js';
import noLittering from './rules/no-littering.js';
import noSharedClass from './rules/no-shared-class.js';

export default {
  meta: { name: 'local' },
  rules: {
    'composable-shape': composableShape,
    'folder-structure': folderStructure,
    'icon-shape': iconShape,
    'no-global-component-class': noGlobalComponentClass,
    'no-littering': noLittering,
    'no-shared-class': noSharedClass,
  },
};
