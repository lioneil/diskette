import { readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const dist = fileURLToPath(new URL('./dist', import.meta.url));

// The diskette server the dev server sends API and file requests to. `make dev` sets it, so the dev server never
// reaches a board already served on the default port.
const api = process.env.DISKETTE_API ?? 'http://127.0.0.1:7700';

// Empties dist/ except .gitkeep, so the embedded directory never goes missing
// and `go build` keeps compiling after a build.
function cleanDist() {
  return {
    name: 'clean-dist',
    apply: 'build',
    buildStart() {
      for (const name of readdirSync(dist)) {
        if (name !== '.gitkeep') rmSync(join(dist, name), { recursive: true, force: true });
      }
    },
  };
}

// Mermaid has no build option for dropping its optional engines, so the packages it imports for them resolve to a
// module that throws. That keeps about 2.2 MB of source out of the embedded build and disables:
//   elkjs                    the ELK layout (a flowchart or state diagram that asks for `layout: elk`)
//   cytoscape and its cose-bilkent and fcose layouts   mindmap and architecture diagrams
//   katex                    math in diagram labels
// Every other diagram type renders as usual.
const unavailable = fileURLToPath(new URL('./stubs/mermaid-unavailable.js', import.meta.url));
const src = fileURLToPath(new URL('./src/', import.meta.url));
const leftOut = ['elkjs/lib/elk.bundled.js', 'cytoscape-cose-bilkent', 'cytoscape-fcose', 'cytoscape', 'katex'];

export default defineConfig({
  plugins: [vue(), cleanDist()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: src },
      ...leftOut.map((find) => ({ find: new RegExp(`^${find.replace(/[./]/g, '\\$&')}$`), replacement: unavailable })),
    ],
  },
  build: {
    sourcemap: false,
    emptyOutDir: false,
    assetsDir: 'assets',
    // The editor group cuts the lazily loaded TipTap editor into pieces well under Vite's chunk warning. Its maxSize
    // counts source bytes before minification: 1 MB of editor source minifies to about 340 kB. The limit sits at 650 kB
    // because Mermaid's diagram parser arrives as one prebuilt module of about 630 kB that no split can cut: the large
    // `chunk-<hash>.mjs` in `@mermaid-js/parser/dist/chunks/mermaid-parser.core/`, with Chevrotain and Langium inlined,
    // emitted as `chunk-<hash>-<hash>.js`. The warning returns when that module or any other chunk grows past 650 kB.
    // The first load has its own budget in `scripts/compress.mjs`.
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // One chunk for what the first load needs. Left to split it by who shares each module, the build makes many
            // small files of it, which compress worse, and more of them with each part that loads on first use.
            { name: 'initial', tags: ['$initial'] },
            { name: 'editor', test: /[\\/]node_modules[\\/](@tiptap|prosemirror-[^\\/]+)[\\/]/, maxSize: 1000000 },
          ],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup/clock.js'],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: api, changeOrigin: true },
      '/files': { target: api, changeOrigin: true },
    },
  },
});
