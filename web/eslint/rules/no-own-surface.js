import { parseCss, resolved } from '../classes.js';

const GUIDE = 'docs/wiki/coding/vue/structure.md';

const NO_FILL = new Set(['transparent', 'none', 'inherit', 'initial', 'unset', 'currentcolor']);
const BORDER = /^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/;
const RADIUS = /^border(-(top|bottom)-(left|right)|-(start|end)-(start|end))?-radius$/;
const PSEUDO_ELEMENT = /::[\w-]+(\([^)]*\))?$|:(before|after|first-line|first-letter)$/i;
const ZERO = /^[+-]?0*\.?0+([a-z%]+)?$/;

const isFill = (decl) => /^background(-color)?$/.test(decl.prop) && !NO_FILL.has(decl.value.trim().toLowerCase());
const isBorder = (decl) => {
  if (!BORDER.test(decl.prop)) return false;
  const value = decl.value.trim().toLowerCase();
  return value !== 'none' && !ZERO.test(value.split(/\s+/)[0]);
};
const isRadius = (decl) =>
  RADIUS.test(decl.prop) &&
  !decl.value
    .trim()
    .split(/\s+/)
    .every((part) => ZERO.test(part));

// A mark drawn on an element by a pseudo-element is not a surface a component could compose.
const isPseudoElement = (selector) => PSEUDO_ELEMENT.test(selector.trim());

// A selector whose last compound sits inside :deep() styles content rendered outside the component's template.
function isDeep(selector) {
  const text = selector.trim();
  for (let at = text.indexOf(':deep('); at !== -1; at = text.indexOf(':deep(', at + 1)) {
    let depth = 0;
    let close = -1;
    for (let i = at + 5; i < text.length; i++) {
      if (text[i] === '(') depth++;
      else if (text[i] === ')' && --depth === 0) {
        close = i;
        break;
      }
    }
    if (close !== -1 && !/[\s>+~]/.test(text.slice(close + 1))) return true;
  }
  return false;
}

// The plain-CSS rules of the <style scoped> blocks, each with its selectors, its declarations and its line in the file.
function scopedRules(code) {
  const found = [];
  for (const block of code.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/g)) {
    if (!/\bscoped\b/.test(block[1])) continue;
    const lang = /\blang=["']?([\w-]+)/.exec(block[1])?.[1];
    const root = !lang || lang === 'css' ? parseCss(block[2]) : null;
    if (!root) continue;
    const start = block.index + block[0].indexOf('>') + 1;
    const line = code.slice(0, start).split('\n').length;
    root.walkRules((rule) => {
      const declarations = rule.nodes.filter((node) => node.type === 'decl');
      const loc = { line: line + rule.source.start.line - 1, column: rule.source.start.column - 1 };
      const selectors = resolved(rule).filter((selector) => !isPseudoElement(selector) && !isDeep(selector));
      if (selectors.length) found.push({ selector: selectors.join(', '), declarations, loc });
    });
  }
  return found;
}

// A component that imports another component composes Sheet for its surface; only an atom draws one on a native element.
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Report a component that imports components and draws its own surface instead of composing Sheet',
    },
    schema: [{ type: 'object', properties: { guide: { type: 'string' } }, additionalProperties: false }],
    messages: {
      surface:
        '{{ selector }} draws its own surface. Compose Sheet from components/containers/ for the background, border and radius ({{ guide }}).',
    },
  },
  create(context) {
    const path = context.filename.replaceAll('\\', '/');
    if (!path.endsWith('.vue') || path.endsWith('/containers/Sheet.vue')) return {};
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return {};
    const { guide = GUIDE } = context.options[0] ?? {};
    let composes = false;
    const markComposing = (node) => {
      if (typeof node.source.value === 'string' && node.source.value.endsWith('.vue')) composes = true;
    };
    const script = {
      ImportDeclaration: markComposing,
      ImportExpression: markComposing,
      'Program:exit'(node) {
        if (!composes) return;
        for (const { selector, declarations, loc } of scopedRules(context.sourceCode.text)) {
          if (declarations.some(isFill) && (declarations.some(isBorder) || declarations.some(isRadius))) {
            context.report({ node, loc, messageId: 'surface', data: { selector, guide } });
          }
        }
      },
    };
    return services.defineTemplateBodyVisitor({}, script);
  },
};
