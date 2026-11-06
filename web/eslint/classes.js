import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import postcss from 'postcss';
import { parse } from 'vue-eslint-parser';

const cache = new Map();

// A class-bearing attribute is class, :class and any *-class prop such as backdrop-class.
const isClassName = (name) => name === 'class' || name.endsWith('-class');

// Collects the strings of a :class expression that are classes. A comparison, a call argument, a member access
// and the value of an object entry are conditions or data, so they are skipped.
function strings(node, out) {
  if (!node) return;
  switch (node.type) {
    case 'Literal':
      if (typeof node.value === 'string') out.push(node.value);
      break;
    case 'TemplateLiteral':
      // The text parts of the template; the ${} expressions are values.
      for (const part of node.quasis) out.push(part.value.cooked ?? '');
      break;
    case 'ArrayExpression':
      for (const element of node.elements) strings(element, out);
      break;
    case 'ConditionalExpression':
      strings(node.consequent, out);
      strings(node.alternate, out);
      break;
    case 'LogicalExpression':
      // In `a && 'x'` the left side is a condition; in `a || 'x'` and `a ?? 'x'` both sides can be classes.
      if (node.operator !== '&&') strings(node.left, out);
      strings(node.right, out);
      break;
    case 'ObjectExpression':
      // The key is the class, as the invalid in { invalid: isInvalid }, and the value is its condition.
      for (const prop of node.properties) {
        if (prop.type !== 'Property' || prop.computed) continue;
        if (prop.key.type === 'Identifier') out.push(prop.key.name);
        else strings(prop.key, out);
      }
      break;
  }
}

function walk(element, out) {
  const found = [];
  for (const attr of element.startTag?.attributes ?? []) {
    if (!attr.directive) {
      if (isClassName(attr.key.name) && attr.value) found.push(attr.value.value);
    } else if (attr.key.name.name === 'bind' && attr.key.argument?.name && isClassName(attr.key.argument.name)) {
      strings(attr.value?.expression, found);
    }
  }
  const names = found.flatMap((text) => text.split(/\s+/).filter(Boolean));
  if (names.length) out.push({ names, loc: element.startTag.loc });
  for (const child of element.children ?? []) if (child.type === 'VElement') walk(child, out);
}

// A TypeScript project installs @typescript-eslint/parser; a JavaScript project does not need it, so load it on first use.
let tsParser;
function typescriptParser() {
  if (tsParser) return tsParser;
  try {
    tsParser = createRequire(import.meta.url)('@typescript-eslint/parser');
  } catch {
    throw new Error(
      'A <script lang="ts"> block needs @typescript-eslint/parser. Install it with: npm i -D @typescript-eslint/parser',
    );
  }
  return tsParser;
}

const isTypeScript = (code) => /<script\b[^>]*\blang=["']tsx?["']/.test(code);

// The elements of a template that carry classes, each with its class names and the location of its start tag.
export function elementClasses(code) {
  const options = { ecmaVersion: 'latest', sourceType: 'module' };
  if (isTypeScript(code)) options.parser = typescriptParser();
  const body = parse(code, options).templateBody;
  const elements = [];
  if (body) walk(body, elements);
  return elements;
}

// The classes a template renders, read from its class-bearing attributes only.
export function renderedClasses(code) {
  const classes = new Set();
  for (const { names } of elementClasses(code)) for (const name of names) classes.add(name);
  return classes;
}

// A component file name in kebab case: RadioOption.vue becomes radio-option.
export const kebab = (fileName) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

// Splits a selector on the characters that match, ignoring those inside parentheses.
const splitOutside = (text, separator) => {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (depth === 0 && separator.test(char)) {
      if (parts.at(-1)) parts.push('');
    } else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
};

// The selectors of a rule with each & replaced by the selectors of the rule around it. A nested selector
// without & is a descendant of its parent.
export const resolved = (rule) => {
  const own = splitOutside(rule.selector, /,/);
  let parent = rule.parent;
  while (parent && parent.type !== 'rule') parent = parent.parent;
  if (!parent) return own;
  const outer = resolved(parent);
  return own.flatMap((selector) =>
    outer.map((up) => (selector.includes('&') ? selector.replaceAll('&', up) : `${up} ${selector}`)),
  );
};

// The root of a block of plain CSS, or null when the CSS does not parse.
export const parseCss = (css) => {
  try {
    return postcss.parse(css);
  } catch {
    return null;
  }
};

// Reads the <style scoped> blocks. It returns the classes their selectors name, each with its line and column in the
// file and the other classes of its compound selector (the classes joined to it with no combinator), and whether a
// scoped block was not read: a preprocessor language is not plain CSS, and CSS that does not parse has no selectors.
function readStyles(code) {
  const found = [];
  let unread = false;
  for (const block of code.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/g)) {
    if (!/\bscoped\b/.test(block[1])) continue;
    const lang = /\blang=["']?([\w-]+)/.exec(block[1])?.[1];
    const root = !lang || lang === 'css' ? parseCss(block[2]) : null;
    if (!root) {
      unread = true;
      continue;
    }
    const start = block.index + block[0].indexOf('>') + 1;
    const line = code.slice(0, start).split('\n').length;
    root.walkRules((rule) => {
      const loc = { line: line + rule.source.start.line - 1, column: rule.source.start.column - 1 };
      for (const full of resolved(rule)) {
        // Attribute selectors and strings can hold a dot that is not a class.
        const selector = full.replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, '');
        for (const compound of splitOutside(selector, /[\s>+~]/)) {
          const names = [...compound.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((match) => match[1]);
          for (const name of names) found.push({ name, loc, compound: names.filter((other) => other !== name) });
        }
      }
    });
  }
  return { found, unread };
}

// The classes named in the selectors of the <style scoped> blocks, each with its line and column in the file
// and the other classes of its compound selector (the classes joined to it with no combinator).
export function styleClasses(code) {
  return readStyles(code).found;
}

// True when a <style scoped> block cannot be read, so the classes the component styles are unknown.
export function hasUnreadScopedStyle(code) {
  return readStyles(code).unread;
}

// Reads a file through a cache keyed by its modification time.
export function cached(file, make) {
  const { mtimeMs } = statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.value;
  const value = make(readFileSync(file, 'utf8'));
  cache.set(file, { mtimeMs, value });
  return value;
}

// The src/ folder a linted file belongs to, or null.
export function srcRoot(filename) {
  const path = filename.replaceAll('\\', '/');
  const at = path.lastIndexOf('/src/');
  return at < 0 ? null : path.slice(0, at + 4);
}

export function vueFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...vueFiles(path));
    else if (entry.name.endsWith('.vue')) files.push(path);
  }
  return files;
}
