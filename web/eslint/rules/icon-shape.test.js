import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import vueParser from 'vue-eslint-parser';
import rule from './icon-shape.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parser: vueParser, ecmaVersion: 'latest', sourceType: 'module' },
});
const at = '/app/src/components/icons/IconX.vue';
const icon = (svg) => `<template>\n  ${svg}\n</template>\n`;

tester.run('icon-shape', rule, {
  valid: [
    {
      filename: at,
      code: icon(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M18 6 6 18" /></svg>',
      ),
    },
    {
      filename: at,
      code: icon('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 1h2" /></svg>'),
    },
  ],
  invalid: [
    {
      filename: '/app/src/components/icons/Close.vue',
      code: icon('<svg stroke="currentColor" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'name' }],
    },
    { filename: at, code: icon('<span><svg /></span>'), errors: [{ messageId: 'root' }] },
    {
      filename: at,
      code: icon('<svg stroke="currentColor"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'hidden' }],
    },
    {
      filename: at,
      code: icon('<svg stroke="#000" aria-hidden="true"><path d="M1 1" /></svg>'),
      errors: [{ messageId: 'color' }],
    },
  ],
});
