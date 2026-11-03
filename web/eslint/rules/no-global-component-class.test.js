import { after, before, describe, it } from 'node:test';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-global-component-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

// The TypeScript cases run only where @typescript-eslint/parser is installed.
const tsParser = (() => {
  try {
    return createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    return null;
  }
})();
const css = `
@font-face { font-family: X; src: url(x.woff2); }
body.app-resizing { cursor: col-resize; }
@keyframes spin { from { opacity: 0; } to { opacity: 1; } }
.hint { color: red; }
.banner { margin: 0; }
a[href$=".pdf"] .badge { color: red; }
@media (prefers-reduced-motion: reduce) {
  .fade-transition-enter-active, .live.pulse { animation: none !important; }
}
`;
const dir = mkdtempSync(join(tmpdir(), 'no-global-component-class-'));
const sfc = (template) => `<template>${template}</template>\n`;

before(() => {
  mkdirSync(join(dir, 'src', 'styles'), { recursive: true });
  writeFileSync(join(dir, 'src', 'styles', 'app.css'), css);
});
after(() => rmSync(dir, { recursive: true, force: true }));

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const file = (template) => ({ filename: join(dir, 'src', 'components', 'misc', 'Own.vue'), code: sfc(template) });
const bad = (template, name) => ({ ...file(template), errors: [{ messageId: 'global', data: { name } }] });

tester.run('no-global-component-class', rule, {
  valid: [
    file('<div class="settings-modal" />'),
    // A keyframes name is not a class, and an attribute value is not a selector class.
    file('<div class="spin pdf" />'),
    // The reduced-motion block names component classes on purpose.
    file('<div class="fade-transition-enter-active" />'),
    file("<div :class=\"['live', 'pulse']\" />"),
    // An id is not a class.
    file('<div id="banner" />'),
    { filename: '/elsewhere/Own.vue', code: sfc('<div class="banner" />') },
  ],
  invalid: [
    bad('<div class="callout banner" />', 'banner'),
    bad('<div :class="[\'banner\']" />', 'banner'),
    bad('<Modal backdrop-class="banner" />', 'banner'),
    // An object key is a class, so a key that app.css styles is reported.
    bad('<div :class="{ banner: isOn }" />', 'banner'),
    // A body class that app.css styles is reported when a component renders it.
    bad('<div class="app-resizing" />', 'app-resizing'),
    // A class in the last compound of a selector is a class too.
    bad('<div class="badge" />', 'badge'),
  ],
});

if (tsParser) {
  const tsTester = new RuleTester({
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser },
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  });
  const tsFile = (script, template) => ({
    filename: join(dir, 'src', 'components', 'misc', 'Own.vue'),
    code: `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`,
  });

  tsTester.run('no-global-component-class (TypeScript)', rule, {
    valid: [tsFile('const n = 1 as number;', '<div class="settings-modal" />')],
    invalid: [
      {
        ...tsFile('const n: number = 1;\ndefineProps<{ title: string }>();', '<div class="banner" />'),
        errors: [{ messageId: 'global', data: { name: 'banner' } }],
      },
    ],
  });
}
