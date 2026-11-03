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
 * The props every form control declares, followed by the component's own.
 *
 * @template {Record<string, unknown>} [T={}]
 * @param {T} [own] - The component's own props, merged after the shared ones.
 * @returns {typeof controlProps & T} The options object for \`defineProps\`.
 */
export const makeControlProps = (own) => ({ ...controlProps, .../** @type {T} */ (own) });
`;
const withoutTemplate = factory.replace(' * @template {Record<string, unknown>} [T={}]\n', '');

tester.run('props-shape', rule, {
  valid: [
    { filename: at('makeControlProps.js'), code: factory },
    // A module constant that is not exported is not a second export.
    {
      filename: at('makeControlProps.js'),
      code: 'const shared = { label: String };\n/** @template T */\nexport const makeControlProps = (own) => ({ ...shared, ...own });',
    },
    // A function declaration is a factory too.
    {
      filename: at('makeControlProps.js'),
      code: '/**\n * @template T\n * @param {T} [own]\n */\nexport function makeControlProps(own) {\n  return { ...own };\n}',
    },
  ],
  invalid: [
    { filename: at('makeControlProps.js'), code: withoutTemplate, errors: [{ messageId: 'template' }] },
    { filename: at('useControlProps.js'), code: factory, errors: [{ messageId: 'name' }] },
    { filename: at('control.js'), code: factory, errors: [{ messageId: 'name' }] },
    {
      filename: at('makeControlProps.js'),
      code: `${factory}export const useControlSelection = () => {};`,
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export default (own) => ({ ...own });',
      errors: [{ messageId: 'exports' }],
    },
    {
      filename: at('makeControlProps.js'),
      code: 'export const makeOtherProps = (own) => ({ ...own });',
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
      code: "/** @template T */\nexport const makeControlProps = () => ({ label: { type: String, default: '' } });",
      errors: [{ messageId: 'param' }],
    },
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
  });
  const tsFactory = `export const makeControlProps = <T extends object = object>(own?: T): typeof controlProps & T => ({
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  ...(own as T),
});
`;

  tsTester.run('props-shape (TypeScript)', rule, {
    valid: [
      // The generic parameter holds the type, so no @template is needed.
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
        code: 'export const makeControlProps = () => ({ label: String });',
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
