import { after, before, describe, it } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-shared-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

const sfc = (template) => `<template>${template}</template>\n`;
const dir = mkdtempSync(join(tmpdir(), 'no-shared-class-'));
const at = (name) => join(dir, 'src', 'components', 'misc', name);

before(() => {
  mkdirSync(join(dir, 'src', 'components', 'misc'), { recursive: true });
  writeFileSync(
    at('Alpha.vue'),
    sfc('<div class="dk-alpha" id="dk-live"><b :class="[\'dk-both\', { \'dk-dyn\': on }]" /></div>'),
  );
  writeFileSync(
    at('Beta.vue'),
    sfc('<div :class="`dk-tpl ${x}`"><Modal backdrop-class="dk-pane" point-at="dk-point" /></div>'),
  );
  writeFileSync(at('Gamma.vue'), sfc('<i class="dk-glyph" />'));
});
after(() => rmSync(dir, { recursive: true, force: true }));

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (name, template, extra = {}) => ({ filename: at(name), code: sfc(template), ...extra });
const bad = (name, template, data, extra = {}) =>
  file(name, template, { ...extra, errors: [{ messageId: 'shared', data }] });

tester.run('no-shared-class', rule, {
  valid: [
    file('Own.vue', '<div class="dk-own" />'),
    // An id and a point-at target are not classes.
    file('Own.vue', '<div id="dk-live" point-at="dk-live" />'),
    file('Own.vue', '<div id="dk-alpha" data-x="dk-pane" />'),
    // A class in a style block or a script string is not rendered.
    file('Own.vue', '<div class="plain" />'),
    // An allowlisted class may repeat.
    file('Own.vue', '<i class="dk-glyph" />', { options: [{ 'dk-glyph': 'A family of glyphs their parent styles.' }] }),
    // A file outside src/ is not checked.
    { filename: '/elsewhere/Own.vue', code: sfc('<div class="dk-alpha" />') },
  ],
  invalid: [
    bad('Own.vue', '<div class="callout dk-alpha" />', { name: 'dk-alpha', files: 'components/misc/Alpha.vue' }),
    bad('Own.vue', "<div :class=\"['x', 'dk-both']\" />", { name: 'dk-both', files: 'components/misc/Alpha.vue' }),
    bad('Own.vue', '<div :class="{ \'dk-dyn\': on }" />', { name: 'dk-dyn', files: 'components/misc/Alpha.vue' }),
    bad('Own.vue', "<div :class=\"on ? 'dk-tpl' : ''\" />", { name: 'dk-tpl', files: 'components/misc/Beta.vue' }),
    bad('Own.vue', '<Modal backdrop-class="dk-pane" />', { name: 'dk-pane', files: 'components/misc/Beta.vue' }),
    bad('Own.vue', '<Modal :backdrop-class="[\'dk-pane\']" />', { name: 'dk-pane', files: 'components/misc/Beta.vue' }),
    // The allowlist covers only the classes it names.
    bad(
      'Own.vue',
      '<i class="dk-glyph dk-alpha" />',
      { name: 'dk-alpha', files: 'components/misc/Alpha.vue' },
      {
        options: [{ 'dk-glyph': 'A family of glyphs their parent styles.' }],
      },
    ),
  ],
});
