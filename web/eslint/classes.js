import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'vue-eslint-parser';

const SKIP = new Set(['parent', 'loc', 'range', 'tokens', 'comments', 'errors']);
const cache = new Map();

// A class-bearing attribute is class, :class and any *-class prop such as backdrop-class.
const isClassName = (name) => name === 'class' || name.endsWith('-class');

function strings(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach((n) => strings(n, out));
  if (node.type === 'Literal' && typeof node.value === 'string') out.push(node.value);
  if (node.type === 'TemplateElement') out.push(node.value.cooked ?? '');
  for (const key of Object.keys(node)) if (!SKIP.has(key)) strings(node[key], out);
}

function walk(element, out) {
  for (const attr of element.startTag?.attributes ?? []) {
    if (!attr.directive) {
      if (isClassName(attr.key.name) && attr.value) out.push(attr.value.value);
    } else if (attr.key.name.name === 'bind' && attr.key.argument?.name && isClassName(attr.key.argument.name)) {
      strings(attr.value?.expression, out);
    }
  }
  for (const child of element.children ?? []) if (child.type === 'VElement') walk(child, out);
}

// The dk-* classes a template renders, read from its class-bearing attributes only.
export function renderedClasses(code) {
  const body = parse(code, { ecmaVersion: 'latest', sourceType: 'module' }).templateBody;
  const found = [];
  if (body) walk(body, found);
  const classes = new Set();
  for (const text of found) for (const token of text.split(/\s+/)) if (token.startsWith('dk-')) classes.add(token);
  return classes;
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

export const classesOfFile = (file) => cached(file, renderedClasses);
