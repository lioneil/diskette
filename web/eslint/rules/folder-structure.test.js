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
    file('ticketText.js'),
    file('api/tickets.js'),
    file('composables/useSidebar.js'),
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
  ],
});
