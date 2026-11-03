import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import rule from './folder-structure.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });
const file = (path) => ({ filename: `/app/src/${path}`, code: 'export {};' });
const bad = (path) => ({ ...file(path), errors: [{ messageId: 'place' }] });

tester.run('folder-structure', rule, {
  valid: [
    file('main.js'),
    file('App.vue'),
    file('router.js'),
    file('preferences.js'),
    file('api/tickets.js'),
    file('composables/useSidebar.js'),
    file('main.ts'),
    file('router.ts'),
    file('preferences.ts'),
    file('api/tickets.ts'),
    file('composables/useSidebar.ts'),
    file('props/makeControlProps.js'),
    file('props/makeControlProps.ts'),
    file('directives/autofocus.ts'),
    file('directives/autofocus.js'),
    file('pages/board/[code].vue'),
    file('pages/not-found.vue'),
    file('layouts/default.vue'),
    file('components/controls/Button.vue'),
    file('components/icons/IconSearch.vue'),
  ],
  invalid: [
    bad('lib/dates.js'),
    bad('utils/format.js'),
    bad('api.js'),
    bad('components/Button.vue'),
    bad('components/controls/button.vue'),
    bad('components/Controls/Button.vue'),
    bad('pages/Board.vue'),
    bad('composables/sidebar.js'),
    bad('composables/sidebar.ts'),
    bad('lib/dates.ts'),
    bad('api.ts'),
    bad('main.tsx'),
    bad('api/Tickets.ts'),
    bad('composables/use-sidebar.ts'),
    bad('props/control.js'),
    bad('props/useControlProps.js'),
  ],
});
