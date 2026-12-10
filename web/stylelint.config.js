export default {
  extends: ['stylelint-config-html/vue'],
  ignoreFiles: [
    'dist/**',
    'src/styles/imago-tokens.css',
    'src/styles/imago-components.css',
    'src/styles/retro-tokens.css',
  ],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
  },
};
