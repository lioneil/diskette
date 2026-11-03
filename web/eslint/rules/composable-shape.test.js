import { describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import rule from './composable-shape.js';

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

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' },
  });

  tsTester.run('composable-shape (TypeScript)', rule, {
    valid: [
      { filename: at('useSidebar.ts'), code: 'export function useSidebar(): object { return {}; }' },
      { filename: at('useSidebar.ts'), code: 'export const useSidebar = (n: number): number => n;' },
      // A type export does not count as a second export.
      {
        filename: at('useSidebar.ts'),
        code: 'export type UseSidebar = { shown: boolean };\nexport const useSidebar = (): UseSidebar => ({ shown: true });',
      },
      {
        filename: at('useSidebar.ts'),
        code: 'export interface UseSidebar { shown: boolean }\nexport const useSidebar = (): UseSidebar => ({ shown: true });',
      },
      {
        filename: at('useSidebar.ts'),
        code: 'type Shape = { shown: boolean };\nconst useSidebar = (): Shape => ({ shown: true });\nexport { useSidebar, type Shape };',
      },
    ],
    invalid: [
      { filename: at('sidebar.ts'), code: 'export const sidebar = () => {};', errors: [{ messageId: 'name' }] },
      { filename: at('useA.tsx'), code: 'export const useA = () => {};', errors: [{ messageId: 'name' }] },
      {
        filename: at('useA.ts'),
        code: 'export type UseA = number;\nexport const useA = (): UseA => 1;\nexport const isMac = true;',
        errors: [{ messageId: 'exports' }],
      },
      { filename: at('useA.ts'), code: 'export type UseA = number;', errors: [{ messageId: 'exports' }] },
      { filename: at('useA.ts'), code: 'export default function useA(): void {}', errors: [{ messageId: 'exports' }] },
      { filename: at('useA.ts'), code: 'export const useB = (): void => {};', errors: [{ messageId: 'exports' }] },
    ],
  });
}
