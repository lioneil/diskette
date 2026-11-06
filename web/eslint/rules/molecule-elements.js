const LAYOUT = ['div', 'span', 'section', 'article', 'aside', 'nav', 'header', 'footer', 'main', 'form'];
const TABLE = ['table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'];
const LIST = ['ul', 'ol', 'li'];
const GROUP = ['fieldset', 'legend'];
const CONTROL = ['button', 'select', 'label'];

const MESSAGE_OF = new Map([
  ...LAYOUT.map((name) => [name, 'layout']),
  ...TABLE.map((name) => [name, 'table']),
  ...LIST.map((name) => [name, 'list']),
  ...GROUP.map((name) => [name, 'group']),
  ...CONTROL.map((name) => [name, 'control']),
  ['dialog', 'dialog'],
]);

// A component that imports another component is a molecule or an organism, and composes the primitives.
export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Report layout, grouping, table, list and control elements in a component that imports components',
    },
    schema: [],
    messages: {
      layout: 'Use Flex, Grid or Block from components/containers/, and pass the element as tag.',
      table: 'Use PlainTable and its parts, or DataTable, from components/display/.',
      list: 'Use List and ListItem from components/containers/.',
      group: 'Use ControlGroup from components/controls/.',
      control: 'Use a control from components/controls/.',
      dialog: 'Use Modal from components/containers/.',
    },
  },
  create(context) {
    if (!context.filename.endsWith('.vue')) return {};
    const services = context.sourceCode.parserServices;
    if (!services?.defineTemplateBodyVisitor) return {};
    let composes = false;
    const markComposing = (node) => {
      if (typeof node.source.value === 'string' && node.source.value.endsWith('.vue')) composes = true;
    };
    const script = { ImportDeclaration: markComposing, ImportExpression: markComposing };
    const template = {
      VElement(node) {
        if (!composes) return;
        const messageId = MESSAGE_OF.get(node.rawName);
        if (messageId) context.report({ node: node.startTag, messageId });
      },
    };
    return services.defineTemplateBodyVisitor(template, script);
  },
};
