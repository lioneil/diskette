import classNamePrefix from './rules/class-name-prefix.js';
import composableShape from './rules/composable-shape.js';
import folderStructure from './rules/folder-structure.js';
import iconShape from './rules/icon-shape.js';
import importDirection from './rules/import-direction.js';
import moleculeElements from './rules/molecule-elements.js';
import noGlobalComponentClass from './rules/no-global-component-class.js';
import noLittering from './rules/no-littering.js';
import noOwnSurface from './rules/no-own-surface.js';
import noSharedClass from './rules/no-shared-class.js';
import noUnstyledClass from './rules/no-unstyled-class.js';
import propsFromFactory from './rules/props-from-factory.js';
import propsShape from './rules/props-shape.js';

export default {
  meta: { name: 'local' },
  rules: {
    'class-name-prefix': classNamePrefix,
    'composable-shape': composableShape,
    'folder-structure': folderStructure,
    'icon-shape': iconShape,
    'import-direction': importDirection,
    'molecule-elements': moleculeElements,
    'no-global-component-class': noGlobalComponentClass,
    'no-littering': noLittering,
    'no-own-surface': noOwnSurface,
    'no-shared-class': noSharedClass,
    'no-unstyled-class': noUnstyledClass,
    'props-from-factory': propsFromFactory,
    'props-shape': propsShape,
  },
};
