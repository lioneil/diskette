import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import rule from './props-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const at = (name) => `/app/src/props/${name}`;

const factory = `const controlProps = {
  /** Visible text above the control. */
  label: { type: String, default: '' },
  /** Help text under the control, shown while the control has no errors. */
  hint: { type: String, default: '' },
  /** One message or a list of messages; any message marks the control invalid. */
  errorMessages: { type: /** @type {import('vue').PropType<string | string[]>} */ ([String, Array]), default: '' },
  /** Whether the control is disabled. */
  disabled: { type: Boolean, default: false },
};

/**
 * The props every form control declares. A component spreads this into defineProps and writes its own props after it.
 *
 * @returns {typeof controlProps} The options object to spread into defineProps.
 */
export const makeControlProps = () => ({ ...controlProps });
`;

tester.run('props-shape', rule, {
  valid: [
    { filename: at('makeControlProps.js'), code: factory },
    // A factory needs no JSDoc.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport const makeControlProps = () => ({ ...shared });",
    },
    // A factory takes the defaults a component sets, by prop name.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport const makeControlProps = (defaults) => applyDefaults(shared, defaults);",
    },
    // An import from composables/ is allowed, because a factory imports usePropDefaults there.
    {
      filename: at('makeControlProps.js'),
      code: "import { usePropDefaults } from '@/composables/usePropDefaults.js';\nconst { applyDefaults } = usePropDefaults();\nconst shared = { label: { type: String, default: '' } };\nexport const makeControlProps = (defaults) => applyDefaults(shared, defaults);",
    },
    // A function declaration is a factory too.
    {
      filename: at('makeControlProps.js'),
      code: "const shared = { label: { type: String, default: '' } };\nexport function makeControlProps() {\n  return { ...shared };\n}",
    },
  ],
  invalid: [
    { filename: at('useControlProps.js'), code: factory, errors: [{ messageId: 'name' }] },
    { filename: at('control.js'), code: factory, errors: [{ messageId: 'name' }] },
    {
      filename: at('makeControlProps.js'),
      code: `${factory}export const useControlSelection = () => {};`,
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export default () => ({ label: String });',
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export const makeOtherProps = () => ({ label: String });',
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: `import { computed } from 'vue';\n${factory}`,
      errors: [{ messageId: 'vue' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: `import { ref } from '@vue/reactivity';\n${factory}`,
      errors: [{ messageId: 'vue' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export const makeControlProps = (defaults, extra) => ({ label: String, ...defaults, ...extra });',
      errors: [{ messageId: 'param' }],
    },
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
  });
  const tsFactory = `export const makeControlProps = (): typeof controlProps => ({ ...controlProps });
`;

  tsTester.run('props-shape (TypeScript)', rule, {
    valid: [
      // The factory returns the shared props' own type.
      { filename: at('makeControlProps.ts'), code: tsFactory },
      // A type export is not a second export.
      {
        filename: at('makeControlProps.ts'),
        code: `export type ControlProps = { label: string };\n${tsFactory}`,
      },
      // A type-only import from vue is how a prop is annotated.
      {
        filename: at('makeControlProps.ts'),
        code: `import type { PropType } from 'vue';\nimport { type ExtractPropTypes } from 'vue';\n${tsFactory}`,
      },
    ],
    invalid: [
      { filename: at('useControlProps.ts'), code: tsFactory, errors: [{ messageId: 'name' }] },
      {
        filename: at('makeControlProps.ts'),
        code: `import { computed } from 'vue';\n${tsFactory}`,
        errors: [{ messageId: 'vue' }],
      },
      {
        filename: at('makeControlProps.ts'),
        code: 'export const makeControlProps = (defaults?: object, extra?: object) => ({ ...defaults, ...extra });',
        errors: [{ messageId: 'param' }],
      },
      {
        filename: at('makeControlProps.ts'),
        code: `${tsFactory}export const isMac = true;`,
        errors: [{ messageId: 'exports' }],
      },
    ],
  });
}
