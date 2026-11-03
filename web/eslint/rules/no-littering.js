// Keeps a component's <script setup> to wiring: imports, type declarations, macros, composable calls and reactive
// declarations. Behavior comes from a composable, a directive, a library or a renderless component.
const REACTIVE = new Set(['computed', 'ref', 'shallowRef', 'reactive', 'useTemplateRef']);

const nameOf = (node) => (node?.type === 'CallExpression' && node.callee.type === 'Identifier' ? node.callee.name : '');
const isMacro = (node) => /^define[A-Z]/.test(nameOf(node)) || nameOf(node) === 'withDefaults';
const isComposable = (node) => /^use[A-Z]/.test(nameOf(node));

// Inside an array or object literal: literals, names, property reads and nested literals. No calls, no functions.
function isMember(node) {
  switch (node?.type) {
    case 'Literal':
    case 'Identifier':
      return true;
    case 'MemberExpression':
      return isMember(node.object) && (!node.computed || isMember(node.property));
    case 'ChainExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return isMember(node.expression);
    case 'TemplateLiteral':
      return node.expressions.every(isMember);
    case 'UnaryExpression':
      return isMember(node.argument);
    case 'ArrayExpression':
      return node.elements.every((el) => el === null || isMember(el.type === 'SpreadElement' ? el.argument : el));
    case 'ObjectExpression':
      return node.properties.every((p) =>
        p.type === 'SpreadElement' ? isMember(p.argument) : !p.method && p.kind === 'init' && isMember(p.value),
      );
    default:
      return false;
  }
}

// A const initializer that is data: a literal, a template literal, a signed literal, or an array or object literal.
function isData(node) {
  switch (node?.type) {
    case 'Literal':
      return true;
    case 'TemplateLiteral':
      return node.expressions.every(isMember);
    case 'UnaryExpression':
      return node.argument.type === 'Literal';
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
      return isData(node.expression);
    case 'ArrayExpression':
    case 'ObjectExpression':
      return isMember(node);
    default:
      return false;
  }
}

const isWiring = (init) =>
  (init?.type === 'CallExpression' && (REACTIVE.has(nameOf(init)) || isMacro(init) || isComposable(init))) ||
  isData(init);

function checkStatement(context, node) {
  if (['ImportDeclaration', 'TSInterfaceDeclaration', 'TSTypeAliasDeclaration'].includes(node.type)) return;
  if (node.type === 'ExpressionStatement' && (isMacro(node.expression) || isComposable(node.expression))) return;
  if (node.type === 'VariableDeclaration' && node.kind === 'const' && node.declarations.every((d) => isWiring(d.init)))
    return;
  context.report({ node, messageId: node.type === 'FunctionDeclaration' ? 'function' : 'statement' });
}

// Prop default factories and validators sit inside defineProps() or withDefaults().
function insidePropsMacro(node) {
  for (let n = node.parent; n; n = n.parent) if (['defineProps', 'withDefaults'].includes(nameOf(n))) return true;
  return false;
}

function checkFunction(context, fn) {
  const call = fn.parent?.type === 'CallExpression' && fn.parent.arguments.includes(fn) ? fn.parent : null;
  const allowed = insidePropsMacro(fn) || (call && (nameOf(call) === 'computed' || isComposable(call)));
  if (!allowed) {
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
        if (context.filename.endsWith('.vue')) checkFunction(context, node);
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
        if (!node.key.argument) {
          context.report({ node: node.value ?? node, messageId: 'handler' });
          return;
        }
        if (expression?.type !== 'VOnExpression') return;
        const [first, ...rest] = expression.body;
        const call = first?.type === 'ExpressionStatement' ? first.expression : null;
        const isCall =
          call?.type === 'CallExpression' ||
          (call?.type === 'ChainExpression' && call.expression.type === 'CallExpression');
        if (!rest.length && isCall) return;
        context.report({ node: node.value, messageId: 'handler' });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
