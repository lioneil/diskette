// Every file under src/ is in one of the folders the style guide allows, named the way that folder names files.
const ALLOWED = [
  /^(main\.[jt]s|App\.vue|router\.[jt]s|preferences\.[jt]s)$/,
  /^api\/[a-z][A-Za-z0-9]*\.[jt]s$/,
  /^composables\/use[A-Z][A-Za-z0-9]*\.[jt]s$/,
  /^props\/make[A-Z][A-Za-z0-9]*Props\.[jt]s$/,
  /^directives\/[a-z][A-Za-z0-9]*\.[jt]s$/,
  /^pages\/([a-z0-9-]+\/)*([a-z0-9-]+|\[[a-z][A-Za-z0-9]*\])\.vue$/,
  /^layouts\/[a-z0-9-]+\.vue$/,
  /^components\/[a-z][a-z0-9-]*\/[A-Z][A-Za-z0-9]*\.vue$/,
];

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Keep src/ to the folders the style guide allows' },
    schema: [],
    messages: { place: '{{ path }} is outside the folders and names the style guide allows (Project Structure).' },
  },
  create(context) {
    return {
      Program(node) {
        const path = context.filename.replaceAll('\\', '/');
        const at = path.lastIndexOf('/src/');
        if (at < 0) return;
        const rel = path.slice(at + 5);
        if (!ALLOWED.some((re) => re.test(rel)))
          context.report({ node, messageId: 'place', data: { path: `src/${rel}` } });
      },
    };
  },
};
