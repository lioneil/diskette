import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import rule from './composable-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
const at = (name) => `/app/src/composables/${name}`;

tester.run('composable-shape', rule, {
  valid: [
    { filename: at('useSidebar.js'), code: 'export function useSidebar() { return {}; }' },
    { filename: at('useSidebar.js'), code: 'const shown = 1;\nexport const useSidebar = () => ({ shown });' },
  ],
  invalid: [
    { filename: at('sidebar.js'), code: 'export function sidebar() {}', errors: [{ messageId: 'name' }] },
    {
      filename: at('useShortcuts.js'),
      code: 'export const isMac = true;\nexport function useShortcuts() {}',
      errors: [{ messageId: 'exports' }],
    },
    { filename: at('useA.js'), code: 'export default function useA() {}', errors: [{ messageId: 'exports' }] },
    { filename: at('useA.js'), code: 'export function useB() {}', errors: [{ messageId: 'exports' }] },
    {
      filename: at('useA.js'),
      code: 'export function useA() {}\nexport class Helper {}',
      errors: [{ messageId: 'exports' }],
    },
  ],
});
