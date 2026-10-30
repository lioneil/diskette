import { after, before, describe, it } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './no-global-component-class.js';

RuleTester.describe = describe;
RuleTester.it = it;

const css = `
@font-face { font-family: X; src: url(x.woff2); }
body.dk-resizing { cursor: col-resize; }
@keyframes dk-spin { from { opacity: 0; } to { opacity: 1; } }
.dk-hint { color: red; }
.dk-banner { margin: 0; }
@media (prefers-reduced-motion: reduce) {
  .dk-menu, .dk-live.pulse { animation: none !important; }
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
    file('<div class="dk-own" />'),
    // A class the stylesheet names for runtime HTML, a body class or keyframes is not rendered here.
    file('<div class="dk-spin" />'),
    // The reduced-motion block names component classes on purpose.
    file('<div class="dk-menu" />'),
    file("<div :class=\"['dk-live', 'pulse']\" />"),
    // An id is not a class.
    file('<div id="dk-banner" />'),
    { filename: '/elsewhere/Own.vue', code: sfc('<div class="dk-banner" />') },
  ],
  invalid: [
    bad('<div class="callout dk-banner" />', 'dk-banner'),
    bad('<div :class="[\'dk-banner\']" />', 'dk-banner'),
    bad('<Modal backdrop-class="dk-banner" />', 'dk-banner'),
  ],
});
