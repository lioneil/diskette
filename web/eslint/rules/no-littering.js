// Keeps a component's <script setup> to wiring: imports, macros, composable calls and reactive
// declarations. Behavior comes from a composable, a directive, a library or a renderless component.
const REACTIVE = new Set(['computed', 'ref', 'shallowRef', 'reactive', 'useTemplateRef']);

const nameOf = (node) =>
  node?.type === 'CallExpression' && node.callee.type === 'Identifier' ? node.callee.name : '';
const isMacro = (node) => /^define[A-Z]/.test(nameOf(node)) || nameOf(node) === 'withDefaults';
const isComposable = (node) => /^use[A-Z]/.test(nameOf(node));

// Plain data: literals, names, property reads, and arrays and objects of those. No calls, no functions.
function isData(node) {
  switch (node?.type) {
    case 'Literal':
    case 'Identifier':
      return true;
    case 'MemberExpression':
      return isData(node.object) && (!node.computed || isData(node.property));
    case 'TemplateLiteral':
      return node.expressions.every(isData);
    case 'UnaryExpression':
      return isData(node.argument);
    case 'ArrayExpression':
      return node.elements.every((el) => el === null || isData(el.type === 'SpreadElement' ? el.argument : el));
    case 'ObjectExpression':
      return node.properties.every((p) =>
        p.type === 'SpreadElement' ? isData(p.argument) : !p.method && p.kind === 'init' && isData(p.value),
      );
    default:
      return false;
  }
}

const isWiring = (init) =>
  (init?.type === 'CallExpression' && (REACTIVE.has(nameOf(init)) || isMacro(init) || isComposable(init))) ||
  isData(init);

function checkStatement(context, node) {
  if (node.type === 'ImportDeclaration') return;
  if (node.type === 'ExpressionStatement' && (isMacro(node.expression) || isComposable(node.expression))) return;
  if (node.type === 'VariableDeclaration' && node.kind === 'const' && node.declarations.every((d) => isWiring(d.init)))
    return;
  context.report({ node, messageId: node.type === 'FunctionDeclaration' ? 'function' : 'statement' });
}

function insideMacro(node) {
  for (let n = node.parent; n; n = n.parent) if (isMacro(n)) return true;
  return false;
}

function checkFunction(context, fn) {
  if (insideMacro(fn)) return;
  const call = fn.parent?.type === 'CallExpression' && fn.parent.arguments.includes(fn) ? fn.parent : null;
  if (!call || !(nameOf(call) === 'computed' || isComposable(call))) {
    context.report({ node: fn, messageId: 'function' });
    return;
  }
  if (fn.body.type === 'BlockStatement') context.report({ node: fn, messageId: 'body' });
}

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep component scripts to wiring; behavior belongs in composables and directives' },
    schema: [],
    messages: {
      statement:
        'Only imports, macros, composable calls and reactive declarations belong in <script setup>. Move this into a composable.',
      function: 'Functions belong in a composable, a directive or a renderless component, not in a component.',
      body: 'Keep this getter to one expression; move the logic into a composable.',
      templateFunction: 'Templates hold no function expressions; call a function from a composable.',
      handler: 'An event handler is a method reference, one call or $emit(); move the rest into a composable.',
    },
  },
  create(context) {
    const script = {
      Program(node) {
        if (!context.filename.endsWith('.vue')) return;
        for (const statement of node.body) checkStatement(context, statement);
      },
      'ArrowFunctionExpression, FunctionExpression'(node) {
        checkFunction(context, node);
      },
    };
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return script;
    const template = {
      'VExpressionContainer ArrowFunctionExpression, VExpressionContainer FunctionExpression'(node) {
        context.report({ node, messageId: 'templateFunction' });
      },
      "VAttribute[directive=true][key.name.name='on']"(node) {
        const expression = node.value?.expression;
        if (expression?.type !== 'VOnExpression') return;
        const [first, ...rest] = expression.body;
        if (!rest.length && first?.type === 'ExpressionStatement' && first.expression.type === 'CallExpression') return;
        context.report({ node: node.value, messageId: 'handler' });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
