# Third-party licenses

Diskette is licensed GPL-3.0-only. It accepts third-party code under MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0, 0BSD, MPL-2.0, CC0-1.0, Unlicense, BlueOak-1.0.0, Python-2.0 and OFL-1.1, or under a dual license that offers one of them. A license outside that list is a conflict to settle before a dependency is added; the ones in the tree today are settled under Licenses outside the list.

This page lists every Go module in `go list -m all` (49), every package in `web/package-lock.json` (626), three packages that no lockfile entry covers because `mermaid` and `@mermaid-js/parser` inline their code, the bundled font and the icons. Ships reads `yes` for a Go module with a package in the binary's build (`go list -deps ./cmd/diskette` on Linux, macOS and Windows) and `test only` for the rest of the module graph. For an npm package it reads `yes` for the 98 packages in the web bundle (`web/scripts/npm-licenses.mjs` lists them, among them nine whose code a bundled `mermaid` or `@mermaid-js/parser` file inlines and whose source map names them), `not bundled` for the rest of the production tree of the lockfile (183 packages, such as the ones `leftOut` in `web/vite.config.js` replaces with a stub), and `build only` for an entry the lockfile marks as `dev` (348). The font files are embedded in the built web board.

## Summary

| License | Count |
| --- | --- |
| MIT | 512 |
| ISC | 49 |
| BSD-3-Clause | 43 |
| Apache-2.0 | 28 |
| BSD-2-Clause | 19 |
| MPL-2.0 | 13 |
| MIT-0 | 3 |
| BlueOak-1.0.0 | 2 |
| CC0-1.0 | 2 |
| OFL-1.1 | 2 |
| (MPL-2.0 OR Apache-2.0) | 1 |
| CC BY-SA 4.0 | 1 |
| CC-BY-3.0 | 1 |
| EPL-2.0 OR GPL-3.0-or-later | 1 |
| Python-2.0 | 1 |
| Unlicense | 1 |
| WTFPL | 1 |

## Licenses outside the list

- `elkjs` 0.12.1 is left out of the bundle: `leftOut` in `web/vite.config.js` replaces it with a stub, so its license does not apply to the binary. It is dual-licensed EPL-2.0 OR GPL-3.0-or-later, and a build that bundles it would take it under GPL-3.0-or-later, which a GPL-3.0-only work may include.
- MIT-0 (three `@csstools` packages) is the MIT license without its notice condition. The packages are build only.
- WTFPL (`@cspell/dict-django`) is a permissive license. The package is build only.
- CC BY-SA 4.0 (`@cspell/dict-en-common-misspellings`) and CC-BY-3.0 (`spdx-exceptions`) cover data that the spell checker and the lint tools read during the build. Neither is in the built web board or the binary.

## Go modules

| Name | Version | License | Ships |
| --- | --- | --- | --- |
| cloud.google.com/go/compute/metadata | v0.3.0 | Apache-2.0 | test only |
| github.com/cpuguy83/go-md2man/v2 | v2.0.6 | MIT | test only |
| github.com/dustin/go-humanize | v1.1.0 | MIT | yes |
| github.com/gofrs/flock | v0.13.2 | BSD-3-Clause | yes |
| github.com/golang-jwt/jwt/v5 | v5.3.1 | MIT | test only |
| github.com/google/go-cmp | v0.7.0 | BSD-3-Clause | test only |
| github.com/google/jsonschema-go | v0.4.3 | MIT | yes |
| github.com/google/pprof | v0.0.0-20261016150608-1facf8f91b50 | Apache-2.0 | test only |
| github.com/google/uuid | v1.6.0 | BSD-3-Clause | yes |
| github.com/hashicorp/golang-lru/v2 | v2.0.7 | MPL-2.0 | test only |
| github.com/inconshreveable/mousetrap | v1.1.0 | Apache-2.0 | yes |
| github.com/mattn/go-isatty | v0.0.24 | MIT | yes |
| github.com/modelcontextprotocol/go-sdk | v1.9.0 | Apache-2.0 | yes |
| github.com/ncruces/go-strftime | v1.1.0 | MIT | yes |
| github.com/remyoudompheng/bigfft | v0.0.0-20230129092748-24d4a6f8daec | BSD-3-Clause | yes |
| github.com/rogpeppe/go-internal | v1.16.0 | BSD-3-Clause | test only |
| github.com/russross/blackfriday/v2 | v2.1.0 | BSD-2-Clause | test only |
| github.com/segmentio/asm | v1.1.3 | MIT | yes |
| github.com/segmentio/encoding | v0.5.4 | MIT | yes |
| github.com/spf13/cobra | v1.10.2 | Apache-2.0 | yes |
| github.com/spf13/pflag | v1.0.9 | BSD-3-Clause | yes |
| github.com/stretchr/testify | v1.12.1 | MIT | test only |
| github.com/yosida95/uritemplate/v3 | v3.0.2 | BSD-3-Clause | yes |
| github.com/yuin/goldmark | v1.4.13 | MIT | test only |
| go.yaml.in/yaml/v3 | v3.0.6 | Apache-2.0 | yes |
| golang.org/x/mod | v0.42.0 | BSD-3-Clause | test only |
| golang.org/x/net | v0.61.0 | BSD-3-Clause | test only |
| golang.org/x/oauth2 | v0.35.0 | BSD-3-Clause | yes |
| golang.org/x/sync | v0.24.0 | BSD-3-Clause | yes |
| golang.org/x/sys | v0.50.0 | BSD-3-Clause | yes |
| golang.org/x/telemetry | v0.0.0-20261009151841-97e8ea77aa2a | BSD-3-Clause | test only |
| golang.org/x/term | v0.48.0 | BSD-3-Clause | yes |
| golang.org/x/time | v0.15.0 | BSD-3-Clause | yes |
| golang.org/x/tools | v0.52.0 | BSD-3-Clause | test only |
| gopkg.in/check.v1 | v0.0.0-20161208181325-20d25e280405 | BSD-2-Clause | test only |
| modernc.org/cc/v4 | v4.30.6-0.20261101114202-1b9d1a076f6b | BSD-3-Clause | test only |
| modernc.org/ccgo/v4 | v4.38.1 | BSD-3-Clause | test only |
| modernc.org/fileutil | v1.4.0 | BSD-3-Clause | test only |
| modernc.org/gc/v2 | v2.6.5 | BSD-3-Clause | test only |
| modernc.org/gc/v3 | v3.2.0 | BSD-3-Clause | test only |
| modernc.org/goabi0 | v0.2.0 | BSD-3-Clause | test only |
| modernc.org/libc | v1.80.1 | BSD-3-Clause | yes |
| modernc.org/mathutil | v1.7.1 | BSD-3-Clause | yes |
| modernc.org/memory | v1.12.1 | BSD-3-Clause | yes |
| modernc.org/opt | v0.2.0 | BSD-3-Clause | test only |
| modernc.org/sortutil | v1.2.1 | BSD-3-Clause | test only |
| modernc.org/sqlite | v1.64.0 | BSD-3-Clause | yes |
| modernc.org/strutil | v1.2.1 | BSD-3-Clause | test only |
| modernc.org/token | v1.1.0 | BSD-3-Clause | test only |

Some modules bundle further notices. `modernc.org/sqlite` is BSD-3-Clause and also includes SQLite itself (dedicated to the public domain in `LICENSE-SQLITE`) and sqlite-vec (MIT). `modernc.org/libc` is BSD-3-Clause and includes musl libc (MIT) and Go (BSD-3-Clause) notices in `LICENSE-3RD-PARTY.md`. `modernc.org/memory` is BSD-3-Clause and includes Go (BSD-3-Clause) and mmap-go (BSD-3-Clause) texts.

## npm packages

| Name | Version | License | Ships |
| --- | --- | --- | --- |
| @antfu/install-pkg | 2.1.0 | MIT | not bundled |
| @babel/code-frame | 7.29.7 | MIT | build only |
| @babel/helper-string-parser | 7.29.11 | MIT | not bundled |
| @babel/helper-string-parser | 8.0.8 | MIT | not bundled |
| @babel/helper-validator-identifier | 7.29.7 | MIT | not bundled |
| @babel/helper-validator-identifier | 8.0.6 | MIT | not bundled |
| @babel/parser | 7.29.11 | MIT | not bundled |
| @babel/parser | 8.1.0 | MIT | not bundled |
| @babel/types | 7.29.11 | MIT | not bundled |
| @babel/types | 8.1.0 | MIT | not bundled |
| @braintree/sanitize-url | 7.1.2 | MIT | yes |
| @cacheable/memory | 2.2.0 | MIT | build only |
| @cacheable/utils | 2.5.0 | MIT | build only |
| @chevrotain/cst-dts-gen | 13.2.0 | Apache-2.0 | not bundled |
| @chevrotain/gast | 13.2.0 | Apache-2.0 | yes |
| @chevrotain/regexp-to-ast | 13.2.0 | Apache-2.0 | yes |
| @chevrotain/types | 13.2.0 | Apache-2.0 | not bundled |
| @chevrotain/utils | 13.2.0 | Apache-2.0 | yes |
| @cspell/cspell-bundled-dicts | 10.5.2 | MIT | build only |
| @cspell/cspell-json-reporter | 10.5.2 | MIT | build only |
| @cspell/cspell-performance-monitor | 10.5.2 | MIT | build only |
| @cspell/cspell-pipe | 10.5.2 | MIT | build only |
| @cspell/cspell-resolver | 10.5.2 | MIT | build only |
| @cspell/cspell-service-bus | 10.5.2 | MIT | build only |
| @cspell/cspell-types | 10.5.2 | MIT | build only |
| @cspell/cspell-worker | 10.5.2 | MIT | build only |
| @cspell/dict-ada | 4.1.1 | MIT | build only |
| @cspell/dict-al | 1.1.1 | MIT | build only |
| @cspell/dict-aws | 4.0.17 | MIT | build only |
| @cspell/dict-bash | 4.2.3 | MIT | build only |
| @cspell/dict-companies | 3.2.14 | MIT | build only |
| @cspell/dict-cpp | 7.2.0 | MIT | build only |
| @cspell/dict-cryptocurrencies | 5.0.5 | MIT | build only |
| @cspell/dict-csharp | 4.0.8 | MIT | build only |
| @cspell/dict-css | 4.1.2 | MIT | build only |
| @cspell/dict-dart | 2.3.2 | MIT | build only |
| @cspell/dict-data-science | 2.0.17 | MIT | build only |
| @cspell/dict-django | 4.1.7 | WTFPL | build only |
| @cspell/dict-docker | 1.1.17 | MIT | build only |
| @cspell/dict-dotnet | 5.0.15 | MIT | build only |
| @cspell/dict-elixir | 4.0.8 | MIT | build only |
| @cspell/dict-en-common-misspellings | 2.2.6 | CC BY-SA 4.0 | build only |
| @cspell/dict-en-gb-mit | 3.1.32 | MIT | build only |
| @cspell/dict-en_us | 4.4.43 | MIT | build only |
| @cspell/dict-filetypes | 3.0.18 | MIT | build only |
| @cspell/dict-flutter | 1.1.1 | MIT | build only |
| @cspell/dict-fonts | 4.0.6 | MIT | build only |
| @cspell/dict-fsharp | 1.1.1 | MIT | build only |
| @cspell/dict-fullstack | 3.2.9 | MIT | build only |
| @cspell/dict-gaming-terms | 1.1.3 | MIT | build only |
| @cspell/dict-git | 3.1.1 | MIT | build only |
| @cspell/dict-golang | 6.0.29 | MIT | build only |
| @cspell/dict-google | 1.0.9 | MIT | build only |
| @cspell/dict-haskell | 4.0.6 | MIT | build only |
| @cspell/dict-html | 4.0.16 | MIT | build only |
| @cspell/dict-html-symbol-entities | 4.0.5 | MIT | build only |
| @cspell/dict-java | 5.0.12 | MIT | build only |
| @cspell/dict-julia | 1.1.1 | MIT | build only |
| @cspell/dict-k8s | 1.0.13 | MIT | build only |
| @cspell/dict-kotlin | 1.1.1 | MIT | build only |
| @cspell/dict-latex | 5.1.0 | MIT | build only |
| @cspell/dict-lorem-ipsum | 4.0.5 | MIT | build only |
| @cspell/dict-lua | 4.0.8 | MIT | build only |
| @cspell/dict-makefile | 1.0.5 | MIT | build only |
| @cspell/dict-markdown | 2.0.18 | MIT | build only |
| @cspell/dict-monkeyc | 1.1.2 | MIT | build only |
| @cspell/dict-node | 5.0.9 | MIT | build only |
| @cspell/dict-npm | 5.2.56 | MIT | build only |
| @cspell/dict-php | 4.1.3 | MIT | build only |
| @cspell/dict-powershell | 5.0.17 | MIT | build only |
| @cspell/dict-public-licenses | 2.0.17 | MIT | build only |
| @cspell/dict-python | 4.5.3 | MIT | build only |
| @cspell/dict-r | 2.1.1 | MIT | build only |
| @cspell/dict-ruby | 5.1.4 | MIT | build only |
| @cspell/dict-rust | 4.1.2 | MIT | build only |
| @cspell/dict-scala | 5.0.11 | MIT | build only |
| @cspell/dict-shell | 1.2.0 | MIT | build only |
| @cspell/dict-software-terms | 5.4.9 | MIT | build only |
| @cspell/dict-sql | 2.2.1 | MIT | build only |
| @cspell/dict-svelte | 1.0.7 | MIT | build only |
| @cspell/dict-swift | 2.0.6 | MIT | build only |
| @cspell/dict-terraform | 1.1.4 | MIT | build only |
| @cspell/dict-typescript | 3.2.3 | MIT | build only |
| @cspell/dict-vue | 3.0.5 | MIT | build only |
| @cspell/dict-zig | 1.0.0 | MIT | build only |
| @cspell/dynamic-import | 10.5.2 | MIT | build only |
| @cspell/filetypes | 10.5.2 | MIT | build only |
| @cspell/rpc | 10.5.2 | MIT | build only |
| @cspell/strong-weak-map | 10.5.2 | MIT | build only |
| @cspell/url | 10.5.2 | MIT | build only |
| @csstools/css-calc | 3.4.3 | MIT | build only |
| @csstools/css-parser-algorithms | 4.0.2 | MIT | build only |
| @csstools/css-syntax-patches-for-csstree | 1.1.15 | MIT-0 | build only |
| @csstools/css-tokenizer | 4.0.2 | MIT | build only |
| @csstools/media-query-list-parser | 5.0.2 | MIT | build only |
| @csstools/selector-resolve-nested | 4.0.2 | MIT-0 | build only |
| @csstools/selector-specificity | 6.0.1 | MIT-0 | build only |
| @es-joy/escodegen | 5.0.1 | BSD-2-Clause | build only |
| @es-joy/estraverse | 7.1.1 | BSD-2-Clause | build only |
| @es-joy/esutils | 3.0.0 | BSD-2-Clause | build only |
| @es-joy/jsdoccomment | 1.2.4 | MIT | build only |
| @es-joy/resolve.exports | 1.2.0 | MIT | build only |
| @eslint-community/eslint-utils | 4.10.1 | MIT | build only |
| @eslint-community/regexpp | 4.12.2 | MIT | build only |
| @eslint/config-array | 0.23.7 | Apache-2.0 | build only |
| @eslint/config-helpers | 0.7.0 | Apache-2.0 | build only |
| @eslint/core | 1.2.1 | Apache-2.0 | build only |
| @eslint/js | 10.0.1 | MIT | build only |
| @eslint/object-schema | 3.0.5 | Apache-2.0 | build only |
| @eslint/plugin-kit | 0.7.3 | Apache-2.0 | build only |
| @fontsource-variable/eb-garamond | 5.3.0 | OFL-1.1 | build only |
| @humanfs/core | 0.19.2 | Apache-2.0 | build only |
| @humanfs/node | 0.16.8 | Apache-2.0 | build only |
| @humanfs/types | 0.15.0 | Apache-2.0 | build only |
| @humanwhocodes/module-importer | 1.0.1 | Apache-2.0 | build only |
| @humanwhocodes/retry | 0.4.3 | Apache-2.0 | build only |
| @iconify/types | 2.0.0 | MIT | not bundled |
| @iconify/utils | 3.1.7 | MIT | yes |
| @isaacs/nonrecursive-glob-match | 1.1.0 | BlueOak-1.0.0 | build only |
| @jridgewell/gen-mapping | 0.3.13 | MIT | not bundled |
| @jridgewell/remapping | 2.3.5 | MIT | not bundled |
| @jridgewell/resolve-uri | 3.1.2 | MIT | not bundled |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT | not bundled |
| @jridgewell/trace-mapping | 0.3.31 | MIT | not bundled |
| @keyv/bigmap | 1.3.1 | MIT | build only |
| @keyv/serialize | 1.1.1 | MIT | build only |
| @mermaid-js/parser | 2.0.1 | MIT | yes |
| @nodelib/fs.scandir | 2.1.5 | MIT | build only |
| @nodelib/fs.stat | 2.0.5 | MIT | build only |
| @nodelib/fs.walk | 1.2.8 | MIT | build only |
| @oxc-project/types | 0.160.0 | MIT | not bundled |
| @rolldown/binding-android-arm-eabi | 1.3.4 | MIT | not bundled |
| @rolldown/binding-android-arm64 | 1.3.4 | MIT | not bundled |
| @rolldown/binding-darwin-arm64 | 1.3.4 | MIT | not bundled |
| @rolldown/binding-darwin-x64 | 1.3.4 | MIT | not bundled |
| @rolldown/binding-freebsd-x64 | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-arm-gnueabihf | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-arm64-gnu | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-arm64-musl | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-ppc64-gnu | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-s390x-gnu | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-x64-gnu | 1.3.4 | MIT | not bundled |
| @rolldown/binding-linux-x64-musl | 1.3.4 | MIT | not bundled |
| @rolldown/binding-openharmony-arm64 | 1.3.4 | MIT | not bundled |
| @rolldown/binding-wasm32-wasi | 1.3.4 | MIT | not bundled |
| @rolldown/binding-win32-arm64-msvc | 1.3.4 | MIT | not bundled |
| @rolldown/binding-win32-x64-msvc | 1.3.4 | MIT | not bundled |
| @rolldown/pluginutils | 1.0.1 | MIT | not bundled |
| @sindresorhus/base62 | 1.0.0 | MIT | build only |
| @sindresorhus/merge-streams | 4.0.0 | MIT | build only |
| @streetsidesoftware/unindent | 1.0.1 | MIT | build only |
| @tiptap/core | 3.35.1 | MIT | yes |
| @tiptap/extension-blockquote | 3.35.1 | MIT | yes |
| @tiptap/extension-bold | 3.35.1 | MIT | yes |
| @tiptap/extension-bullet-list | 3.35.1 | MIT | not bundled |
| @tiptap/extension-code | 3.35.1 | MIT | yes |
| @tiptap/extension-code-block | 3.35.1 | MIT | yes |
| @tiptap/extension-document | 3.35.1 | MIT | yes |
| @tiptap/extension-dropcursor | 3.35.1 | MIT | not bundled |
| @tiptap/extension-gapcursor | 3.35.1 | MIT | not bundled |
| @tiptap/extension-hard-break | 3.35.1 | MIT | yes |
| @tiptap/extension-heading | 3.35.1 | MIT | yes |
| @tiptap/extension-horizontal-rule | 3.35.1 | MIT | yes |
| @tiptap/extension-italic | 3.35.1 | MIT | yes |
| @tiptap/extension-link | 3.35.1 | MIT | yes |
| @tiptap/extension-list | 3.35.1 | MIT | yes |
| @tiptap/extension-list-item | 3.35.1 | MIT | not bundled |
| @tiptap/extension-list-keymap | 3.35.1 | MIT | not bundled |
| @tiptap/extension-ordered-list | 3.35.1 | MIT | not bundled |
| @tiptap/extension-paragraph | 3.35.1 | MIT | yes |
| @tiptap/extension-strike | 3.35.1 | MIT | yes |
| @tiptap/extension-table | 3.35.1 | MIT | yes |
| @tiptap/extension-text | 3.35.1 | MIT | yes |
| @tiptap/extension-underline | 3.35.1 | MIT | yes |
| @tiptap/extensions | 3.35.1 | MIT | yes |
| @tiptap/markdown | 3.35.1 | MIT | yes |
| @tiptap/pm | 3.35.1 | MIT | yes |
| @tiptap/starter-kit | 3.35.1 | MIT | yes |
| @types/chai | 5.2.3 | MIT | build only |
| @types/d3 | 7.4.3 | MIT | not bundled |
| @types/d3-array | 3.2.2 | MIT | not bundled |
| @types/d3-axis | 3.0.6 | MIT | not bundled |
| @types/d3-brush | 3.0.6 | MIT | not bundled |
| @types/d3-chord | 3.0.6 | MIT | not bundled |
| @types/d3-color | 3.1.3 | MIT | not bundled |
| @types/d3-contour | 3.0.6 | MIT | not bundled |
| @types/d3-delaunay | 6.0.4 | MIT | not bundled |
| @types/d3-dispatch | 3.0.7 | MIT | not bundled |
| @types/d3-drag | 3.0.7 | MIT | not bundled |
| @types/d3-dsv | 3.0.7 | MIT | not bundled |
| @types/d3-ease | 3.0.2 | MIT | not bundled |
| @types/d3-fetch | 3.0.7 | MIT | not bundled |
| @types/d3-force | 3.0.10 | MIT | not bundled |
| @types/d3-format | 3.0.4 | MIT | not bundled |
| @types/d3-geo | 3.1.1 | MIT | not bundled |
| @types/d3-hierarchy | 3.1.7 | MIT | not bundled |
| @types/d3-interpolate | 3.0.4 | MIT | not bundled |
| @types/d3-path | 3.1.1 | MIT | not bundled |
| @types/d3-polygon | 3.0.2 | MIT | not bundled |
| @types/d3-quadtree | 3.0.6 | MIT | not bundled |
| @types/d3-random | 3.0.4 | MIT | not bundled |
| @types/d3-scale | 4.0.9 | MIT | not bundled |
| @types/d3-scale-chromatic | 3.1.0 | MIT | not bundled |
| @types/d3-selection | 3.0.12 | MIT | not bundled |
| @types/d3-shape | 3.2.0 | MIT | not bundled |
| @types/d3-time | 3.0.4 | MIT | not bundled |
| @types/d3-time-format | 4.0.3 | MIT | not bundled |
| @types/d3-timer | 3.0.2 | MIT | not bundled |
| @types/d3-transition | 3.0.9 | MIT | not bundled |
| @types/d3-zoom | 3.0.9 | MIT | not bundled |
| @types/deep-eql | 4.0.2 | MIT | build only |
| @types/esrecurse | 4.3.1 | MIT | build only |
| @types/estree | 1.0.11 | MIT | not bundled |
| @types/geojson | 7946.0.16 | MIT | not bundled |
| @types/json-schema | 7.0.15 | MIT | build only |
| @types/node | 26.6.6 | MIT | not bundled |
| @types/trusted-types | 2.0.7 | MIT | not bundled |
| @types/whatwg-mimetype | 3.0.2 | MIT | build only |
| @types/ws | 8.18.2 | MIT | build only |
| @typescript-eslint/project-service | 8.74.0 | MIT | build only |
| @typescript-eslint/scope-manager | 8.74.0 | MIT | build only |
| @typescript-eslint/tsconfig-utils | 8.74.0 | MIT | build only |
| @typescript-eslint/types | 8.74.0 | MIT | build only |
| @typescript-eslint/typescript-estree | 8.74.0 | MIT | build only |
| @typescript-eslint/utils | 8.74.0 | MIT | build only |
| @typescript-eslint/visitor-keys | 8.74.0 | MIT | build only |
| @upsetjs/venn.js | 2.0.0 | MIT | yes |
| @vitejs/plugin-vue | 6.0.11 | MIT | build only |
| @vitest/mocker | 5.1.0 | MIT | build only |
| @vitest/spy | 5.1.0 | MIT | build only |
| @volar/language-core | 2.4.30 | MIT | build only |
| @volar/language-service | 2.4.30 | MIT | build only |
| @volar/source-map | 2.4.30 | MIT | build only |
| @volar/typescript | 2.4.30 | MIT | build only |
| @vue-macros/common | 3.1.4 | MIT | not bundled |
| @vue/compiler-core | 3.5.44 | MIT | not bundled |
| @vue/compiler-dom | 3.5.44 | MIT | not bundled |
| @vue/compiler-sfc | 3.5.44 | MIT | not bundled |
| @vue/compiler-ssr | 3.5.44 | MIT | not bundled |
| @vue/devtools-api | 8.2.1 | MIT | not bundled |
| @vue/devtools-kit | 8.2.1 | MIT | not bundled |
| @vue/devtools-shared | 8.2.1 | MIT | not bundled |
| @vue/language-core | 3.3.14 | MIT | build only |
| @vue/reactivity | 3.5.44 | MIT | yes |
| @vue/runtime-core | 3.5.44 | MIT | yes |
| @vue/runtime-dom | 3.5.44 | MIT | yes |
| @vue/server-renderer | 3.5.44 | MIT | not bundled |
| @vue/shared | 3.5.44 | MIT | yes |
| acorn | 8.19.0 | MIT | not bundled |
| acorn-jsx | 5.3.2 | MIT | build only |
| ajv | 6.15.0 | MIT | build only |
| ajv | 8.20.0 | MIT | build only |
| alien-signals | 3.2.1 | MIT | build only |
| ansi-regex | 6.6.0 | MIT | build only |
| ansi-regex | 5.0.1 | MIT | build only |
| ansi-styles | 4.3.0 | MIT | build only |
| are-docs-informative | 0.1.1 | MIT | build only |
| argparse | 2.0.1 | Python-2.0 | build only |
| array-timsort | 1.0.3 | MIT | build only |
| assertion-error | 2.0.1 | MIT | build only |
| ast-kit | 2.2.0 | MIT | not bundled |
| ast-kit | 3.0.1 | MIT | not bundled |
| ast-walker-scope | 0.10.0 | MIT | not bundled |
| astral-regex | 2.0.0 | MIT | build only |
| balanced-match | 4.0.4 | MIT | build only |
| birpc | 2.9.0 | MIT | not bundled |
| boolbase | 1.0.0 | ISC | build only |
| brace-expansion | 5.0.12 | MIT | build only |
| braces | 3.0.3 | MIT | build only |
| buffer-image-size | 0.6.4 | MIT | build only |
| cacheable | 2.5.0 | MIT | build only |
| callsites | 3.1.0 | MIT | build only |
| chai | 6.3.0 | MIT | build only |
| chalk | 6.0.1 | MIT | build only |
| chalk | 5.6.2 | MIT | build only |
| chalk-template | 1.1.3 | MIT | build only |
| chevrotain | 13.2.0 | Apache-2.0 | yes |
| chevrotain-allstar | 0.5.0 | MIT | yes |
| chokidar | 6.0.0 | MIT | not bundled |
| color-convert | 2.0.1 | MIT | build only |
| color-name | 1.1.4 | MIT | build only |
| colord | 2.10.0 | MIT | build only |
| commander | 7.2.0 | MIT | not bundled |
| commander | 15.1.0 | MIT | build only |
| commander | 15.0.0 | MIT | not bundled |
| comment-json | 5.0.0 | MIT | build only |
| comment-parser | 1.4.11 | MIT | build only |
| confbox | 0.3.2 | MIT | not bundled |
| confbox | 0.1.8 | MIT | not bundled |
| cose-base | 1.0.3 | MIT | not bundled |
| cose-base | 2.2.0 | MIT | not bundled |
| cosmiconfig | 9.0.2 | MIT | build only |
| cross-spawn | 7.1.2 | MIT | build only |
| cspell | 10.5.2 | MIT | build only |
| cspell-config-lib | 10.5.2 | MIT | build only |
| cspell-dictionary | 10.5.2 | MIT | build only |
| cspell-gitignore | 10.5.2 | MIT | build only |
| cspell-glob | 10.5.2 | MIT | build only |
| cspell-grammar | 10.5.2 | MIT | build only |
| cspell-io | 10.5.2 | MIT | build only |
| cspell-lib | 10.5.2 | MIT | build only |
| cspell-trie-lib | 10.5.2 | MIT | build only |
| css-functions-list | 3.3.3 | MIT | build only |
| css-tree | 3.2.1 | MIT | build only |
| cssesc | 3.0.0 | MIT | build only |
| csstype | 3.2.3 | MIT | not bundled |
| cytoscape | 3.34.4 | MIT | not bundled |
| cytoscape-cose-bilkent | 4.1.0 | MIT | not bundled |
| cytoscape-fcose | 2.2.0 | MIT | not bundled |
| d3 | 7.9.0 | ISC | yes |
| d3-array | 3.2.4 | ISC | yes |
| d3-array | 2.12.1 | BSD-3-Clause | yes |
| d3-axis | 3.0.0 | ISC | yes |
| d3-brush | 3.0.0 | ISC | yes |
| d3-chord | 3.0.1 | ISC | not bundled |
| d3-color | 3.1.0 | ISC | yes |
| d3-contour | 4.0.2 | ISC | not bundled |
| d3-delaunay | 6.0.4 | ISC | not bundled |
| d3-dispatch | 3.0.1 | ISC | yes |
| d3-drag | 3.0.0 | ISC | not bundled |
| d3-dsv | 3.0.1 | ISC | not bundled |
| d3-ease | 3.0.1 | BSD-3-Clause | yes |
| d3-fetch | 3.0.1 | ISC | not bundled |
| d3-force | 3.0.0 | ISC | not bundled |
| d3-format | 3.1.2 | ISC | yes |
| d3-geo | 3.1.1 | ISC | not bundled |
| d3-hierarchy | 3.1.2 | ISC | yes |
| d3-interpolate | 3.0.1 | ISC | yes |
| d3-path | 3.1.0 | ISC | yes |
| d3-path | 1.0.9 | BSD-3-Clause | yes |
| d3-polygon | 3.0.1 | ISC | not bundled |
| d3-quadtree | 3.0.1 | ISC | not bundled |
| d3-random | 3.0.1 | ISC | not bundled |
| d3-sankey | 0.12.3 | BSD-3-Clause | yes |
| d3-scale | 4.0.2 | ISC | yes |
| d3-scale-chromatic | 3.1.0 | ISC | yes |
| d3-selection | 3.0.0 | ISC | yes |
| d3-shape | 1.3.7 | BSD-3-Clause | yes |
| d3-shape | 3.2.0 | ISC | yes |
| d3-time | 3.1.0 | ISC | yes |
| d3-time-format | 4.1.0 | ISC | yes |
| d3-timer | 3.0.1 | ISC | yes |
| d3-transition | 3.0.1 | ISC | yes |
| d3-zoom | 3.0.0 | ISC | yes |
| dagre-d3-es | 7.0.14 | MIT | yes |
| dayjs | 1.11.23 | MIT | yes |
| debug | 4.4.3 | MIT | build only |
| deep-is | 0.1.4 | MIT | build only |
| delaunator | 5.1.0 | ISC | not bundled |
| detect-libc | 2.1.2 | Apache-2.0 | not bundled |
| dom-serializer | 2.0.0 | MIT | build only |
| domelementtype | 2.3.0 | BSD-2-Clause | build only |
| domhandler | 5.0.3 | BSD-2-Clause | build only |
| dompurify | 3.5.1 | (MPL-2.0 OR Apache-2.0) | yes |
| domutils | 3.2.2 | BSD-2-Clause | build only |
| elkjs | 0.12.1 | EPL-2.0 OR GPL-3.0-or-later | not bundled |
| emoji-regex | 8.0.0 | MIT | build only |
| entities | 4.5.0 | BSD-2-Clause | build only |
| entities | 7.0.1 | BSD-2-Clause | not bundled |
| entities | 4.5.0 | BSD-2-Clause | build only |
| env-paths | 2.2.1 | MIT | build only |
| env-paths | 4.0.0 | MIT | build only |
| error-ex | 1.3.4 | MIT | build only |
| es-module-lexer | 2.3.2 | MIT | build only |
| es-toolkit | 1.53.0 | MIT | yes |
| escape-string-regexp | 4.0.0 | MIT | build only |
| escape-string-regexp | 5.0.0 | MIT | build only |
| eslint | 10.16.0 | MIT | build only |
| eslint-config-prettier | 10.1.9 | MIT | build only |
| eslint-plugin-jsdoc | 65.6.3 | BSD-3-Clause | build only |
| eslint-plugin-vue | 10.13.0 | MIT | build only |
| eslint-scope | 9.1.2 | BSD-2-Clause | build only |
| eslint-visitor-keys | 3.4.3 | Apache-2.0 | build only |
| eslint-visitor-keys | 5.0.1 | Apache-2.0 | build only |
| espree | 11.2.0 | BSD-2-Clause | build only |
| esprima | 4.0.1 | BSD-2-Clause | build only |
| esquery | 1.7.0 | BSD-3-Clause | build only |
| esrecurse | 4.3.0 | BSD-2-Clause | build only |
| estraverse | 5.3.0 | BSD-2-Clause | build only |
| estree-walker | 3.0.3 | MIT | build only |
| estree-walker | 3.0.3 | MIT | not bundled |
| estree-walker | 2.0.2 | MIT | not bundled |
| esutils | 2.0.3 | BSD-2-Clause | build only |
| expect-type | 1.4.0 | Apache-2.0 | build only |
| exsolve | 1.2.0 | MIT | not bundled |
| fast-deep-equal | 3.1.3 | MIT | build only |
| fast-equals | 6.4.0 | MIT | build only |
| fast-glob | 3.3.3 | MIT | build only |
| fast-json-stable-stringify | 2.1.0 | MIT | build only |
| fast-levenshtein | 2.0.6 | MIT | build only |
| fast-uri | 3.1.9 | BSD-3-Clause | build only |
| fastdom | 1.0.12 | MIT | yes |
| fastest-levenshtein | 1.0.16 | MIT | build only |
| fastq | 1.20.3 | ISC | build only |
| fdir | 6.5.0 | MIT | not bundled |
| file-entry-cache | 11.1.5 | MIT | build only |
| fill-range | 7.1.1 | MIT | build only |
| find-up | 5.0.0 | MIT | build only |
| flat-cache | 6.1.23 | MIT | build only |
| flatted | 3.4.4 | ISC | build only |
| fsevents | 2.3.3 | MIT | not bundled |
| gensequence | 8.0.8 | MIT | build only |
| get-east-asian-width | 1.7.0 | MIT | build only |
| glob-parent | 5.1.2 | ISC | build only |
| glob-parent | 6.0.2 | ISC | build only |
| global-directory | 5.0.0 | MIT | build only |
| global-modules | 2.0.0 | MIT | build only |
| global-prefix | 3.0.0 | MIT | build only |
| globals | 17.14.0 | MIT | build only |
| globby | 16.2.4 | MIT | build only |
| globjoin | 0.1.4 | MIT | build only |
| hachure-fill | 0.5.2 | MIT | not bundled |
| happy-dom | 21.0.4 | MIT | build only |
| has-flag | 5.0.1 | MIT | build only |
| hashery | 1.5.1 | MIT | build only |
| hookable | 5.5.3 | MIT | not bundled |
| hookified | 1.15.1 | MIT | build only |
| hookified | 2.2.0 | MIT | build only |
| html-entities | 2.6.0 | MIT | build only |
| html-tags | 5.1.0 | MIT | build only |
| htmlparser2 | 9.1.0 | MIT | build only |
| iconv-lite | 0.6.3 | MIT | not bundled |
| ignore | 7.0.14 | MIT | build only |
| ignore | 5.3.2 | MIT | build only |
| ignore | 7.0.14 | MIT | build only |
| import-fresh | 3.3.1 | MIT | build only |
| import-fresh | 4.0.1 | MIT | build only |
| import-meta-resolve | 4.2.0 | MIT | not bundled |
| imurmurhash | 0.1.4 | MIT | build only |
| ini | 1.3.8 | ISC | build only |
| ini | 6.0.0 | ISC | build only |
| internmap | 1.0.1 | ISC | not bundled |
| internmap | 2.0.3 | ISC | yes |
| is-arrayish | 0.2.1 | MIT | build only |
| is-extglob | 2.1.1 | MIT | build only |
| is-fullwidth-code-point | 3.0.0 | MIT | build only |
| is-glob | 4.0.3 | MIT | build only |
| is-number | 7.0.0 | MIT | build only |
| is-path-inside | 4.0.0 | MIT | build only |
| is-safe-filename | 0.1.1 | MIT | build only |
| isexe | 2.0.0 | ISC | build only |
| js-tokens | 4.0.0 | MIT | build only |
| js-tokens | 9.0.1 | MIT | build only |
| js-yaml | 4.3.2 | MIT | yes |
| jsdoc-type-pratt-parser | 9.5.0 | MIT | build only |
| json-parse-even-better-errors | 2.3.1 | MIT | build only |
| json-schema-traverse | 0.4.1 | MIT | build only |
| json-schema-traverse | 1.0.0 | MIT | build only |
| json-stable-stringify-without-jsonify | 1.0.1 | MIT | build only |
| katex | 0.18.10 | MIT | not bundled |
| keyv | 5.6.0 | MIT | build only |
| khroma | 2.1.0 | MIT | yes |
| kind-of | 6.0.3 | MIT | build only |
| langium | 4.4.0 | MIT | yes |
| layout-base | 2.0.1 | MIT | not bundled |
| layout-base | 1.0.2 | MIT | not bundled |
| levn | 0.4.1 | MIT | build only |
| lightningcss | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-android-arm64 | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-darwin-arm64 | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-darwin-x64 | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-freebsd-x64 | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-linux-arm-gnueabihf | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-linux-arm64-gnu | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-linux-arm64-musl | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-linux-x64-gnu | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-linux-x64-musl | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-win32-arm64-msvc | 1.33.0 | MPL-2.0 | not bundled |
| lightningcss-win32-x64-msvc | 1.33.0 | MPL-2.0 | not bundled |
| lines-and-columns | 1.2.4 | MIT | build only |
| linkifyjs | 4.4.0 | MIT | yes |
| local-pkg | 1.2.1 | MIT | not bundled |
| local-pkg | 2.0.0 | MIT | not bundled |
| locate-path | 6.0.0 | MIT | build only |
| lodash-es | 4.18.1 | MIT | yes |
| lodash.truncate | 4.4.2 | MIT | build only |
| magic-string | 1.4.5 | MIT | build only |
| magic-string | 0.30.21 | MIT | not bundled |
| magic-string | 1.4.5 | MIT | build only |
| magic-string | 1.4.5 | MIT | not bundled |
| magic-string-ast | 1.0.3 | MIT | not bundled |
| marked | 17.0.6 | MIT | yes |
| marked | 18.4.0 | MIT | yes |
| marked | 16.4.2 | MIT | yes |
| mathml-tag-names | 4.0.0 | MIT | build only |
| mdn-data | 2.27.1 | CC0-1.0 | build only |
| meow | 14.1.0 | MIT | build only |
| merge2 | 1.4.1 | MIT | build only |
| mermaid | 12.3.0 | MIT | yes |
| micromatch | 4.0.8 | MIT | build only |
| minimatch | 11.0.10 | BlueOak-1.0.0 | build only |
| mlly | 1.8.2 | MIT | not bundled |
| ms | 2.1.3 | MIT | build only |
| muggle-string | 0.4.1 | MIT | build only |
| muggle-string | 1.0.6 | MIT | not bundled |
| nanoid | 3.3.20 | MIT | not bundled |
| napi-windows-process-start-time | 0.1.0 | MIT | not bundled |
| natural-compare | 1.4.0 | MIT | build only |
| normalize-path | 3.0.0 | MIT | build only |
| nostics | 1.3.0 | MIT | not bundled |
| nth-check | 2.1.1 | BSD-2-Clause | build only |
| object-deep-merge | 2.0.1 | MIT | build only |
| obug | 3.0.0 | MIT | build only |
| optionator | 0.9.4 | MIT | build only |
| orderedmap | 2.1.1 | MIT | yes |
| p-limit | 3.1.0 | MIT | build only |
| p-locate | 5.0.0 | MIT | build only |
| package-manager-detector | 1.9.0 | MIT | not bundled |
| parent-module | 1.0.1 | MIT | build only |
| parse-imports-exports | 0.2.4 | MIT | build only |
| parse-json | 5.2.0 | MIT | build only |
| parse-statements | 1.0.11 | MIT | build only |
| path-browserify | 1.0.1 | MIT | yes |
| path-data-parser | 0.1.0 | MIT | not bundled |
| path-exists | 4.0.0 | MIT | build only |
| path-key | 3.1.1 | MIT | build only |
| pathe | 2.0.3 | MIT | not bundled |
| perfect-debounce | 2.1.0 | MIT | not bundled |
| picocolors | 1.1.1 | ISC | not bundled |
| picomatch | 2.3.2 | MIT | build only |
| picomatch | 4.0.7 | MIT | not bundled |
| pkg-types | 1.3.1 | MIT | not bundled |
| pkg-types | 2.4.0 | MIT | not bundled |
| points-on-curve | 0.2.0 | MIT | not bundled |
| points-on-path | 0.2.1 | MIT | not bundled |
| postcss | 8.5.34 | MIT | not bundled |
| postcss-html | 2.0.1 | MIT | build only |
| postcss-safe-parser | 7.1.0 | MIT | build only |
| postcss-selector-parser | 7.1.7 | MIT | build only |
| postcss-value-parser | 4.2.0 | MIT | build only |
| prelude-ls | 1.2.1 | MIT | build only |
| prettier | 3.10.1 | MIT | build only |
| prosemirror-changeset | 2.4.4 | MIT | not bundled |
| prosemirror-commands | 1.7.2 | MIT | yes |
| prosemirror-dropcursor | 1.8.4 | MIT | yes |
| prosemirror-gapcursor | 1.4.1 | MIT | yes |
| prosemirror-history | 1.5.1 | MIT | yes |
| prosemirror-inputrules | 1.5.1 | MIT | not bundled |
| prosemirror-keymap | 1.2.3 | MIT | yes |
| prosemirror-model | 1.25.12 | MIT | yes |
| prosemirror-schema-list | 1.5.1 | MIT | yes |
| prosemirror-state | 1.4.4 | MIT | yes |
| prosemirror-tables | 1.8.5 | MIT | yes |
| prosemirror-transform | 1.12.4 | MIT | yes |
| prosemirror-view | 1.42.8 | MIT | yes |
| punycode | 2.3.1 | MIT | build only |
| qified | 0.10.1 | MIT | build only |
| quansync | 0.2.11 | MIT | not bundled |
| quansync | 1.0.0 | MIT | not bundled |
| queue-microtask | 1.2.3 | MIT | build only |
| readdirp | 5.1.1 | MIT | not bundled |
| require-from-string | 2.0.2 | MIT | build only |
| reserved-identifiers | 1.2.0 | MIT | build only |
| resolve-from | 4.0.0 | MIT | build only |
| resolve-from | 5.0.0 | MIT | build only |
| reusify | 1.1.0 | MIT | build only |
| robust-predicates | 3.0.3 | Unlicense | not bundled |
| rolldown | 1.3.4 | MIT | not bundled |
| rope-sequence | 1.3.4 | MIT | yes |
| roughjs | 4.6.6 | MIT | yes |
| run-parallel | 1.2.0 | MIT | build only |
| rw | 1.3.3 | BSD-3-Clause | not bundled |
| safer-buffer | 2.1.2 | MIT | not bundled |
| scule | 1.3.0 | MIT | not bundled |
| semver | 7.8.6 | ISC | build only |
| shebang-command | 2.0.0 | MIT | build only |
| shebang-regex | 3.0.0 | MIT | build only |
| signal-exit | 4.1.0 | ISC | build only |
| slash | 5.1.0 | MIT | build only |
| slice-ansi | 4.0.0 | MIT | build only |
| smol-toml | 1.9.1 | BSD-3-Clause | build only |
| sortablejs | 1.15.7 | MIT | yes |
| source-map | 0.8.0 | BSD-3-Clause | build only |
| source-map-js | 1.3.0 | BSD-3-Clause | not bundled |
| spdx-exceptions | 2.5.0 | CC-BY-3.0 | build only |
| spdx-expression-parse | 5.0.0 | MIT | build only |
| spdx-license-ids | 3.0.24 | CC0-1.0 | build only |
| std-env | 4.3.0 | MIT | build only |
| string-width | 8.3.0 | MIT | build only |
| string-width | 4.2.3 | MIT | build only |
| strip-ansi | 7.2.0 | MIT | build only |
| strip-ansi | 6.0.1 | MIT | build only |
| stylelint | 17.16.0 | MIT | build only |
| stylelint-config-html | 2.0.0 | MIT | build only |
| stylis | 4.4.0 | MIT | yes |
| supports-color | 10.2.2 | MIT | build only |
| supports-hyperlinks | 4.6.0 | MIT | build only |
| svg-tags | 1.0.0 | MIT | build only |
| table | 6.9.0 | BSD-3-Clause | build only |
| tinybench | 6.2.2 | MIT | build only |
| tinyexec | 1.3.1 | MIT | not bundled |
| tinyglobby | 0.2.17 | MIT | not bundled |
| to-regex-range | 5.0.1 | MIT | build only |
| to-valid-identifier | 1.0.0 | MIT | build only |
| ts-api-utils | 2.5.0 | MIT | build only |
| ts-dedent | 2.3.0 | MIT | yes |
| type-check | 0.4.0 | MIT | build only |
| typescript | 6.0.3 | Apache-2.0 | not bundled |
| ufo | 1.6.4 | MIT | not bundled |
| undici-types | 8.9.0 | MIT | not bundled |
| unicorn-magic | 0.4.1 | MIT | build only |
| unplugin | 3.7.0 | MIT | not bundled |
| unplugin-utils | 0.3.2 | MIT | not bundled |
| uri-js | 4.4.1 | BSD-2-Clause | build only |
| util-deprecate | 1.0.2 | MIT | build only |
| vite | 8.4.1 | MIT | not bundled |
| vitest | 5.1.0 | MIT | build only |
| vscode-jsonrpc | 10.0.0 | MIT | yes |
| vscode-languageserver-protocol | 3.18.5 | MIT | yes |
| vscode-languageserver-textdocument | 1.0.16 | MIT | yes |
| vscode-languageserver-types | 3.18.5 | MIT | yes |
| vscode-uri | 3.2.0 | MIT | build only |
| vue | 3.5.44 | MIT | yes |
| vue-eslint-parser | 10.5.1 | MIT | build only |
| vue-router | 5.6.1 | MIT | yes |
| vue-tsc | 3.3.14 | MIT | build only |
| w3c-keyname | 2.2.8 | MIT | yes |
| webpack-virtual-modules | 0.6.2 | MIT | not bundled |
| whatwg-mimetype | 3.0.0 | MIT | build only |
| which | 1.3.1 | ISC | build only |
| which | 2.0.2 | ISC | build only |
| why-is-node-running | 3.2.1 | MIT | build only |
| word-wrap | 1.2.5 | MIT | build only |
| write-file-atomic | 7.0.1 | ISC | build only |
| ws | 8.23.1 | MIT | build only |
| xdg-basedir | 5.1.0 | MIT | build only |
| xml-name-validator | 5.0.0 | Apache-2.0 | build only |
| yaml | 2.9.1 | ISC | not bundled |
| yocto-queue | 0.1.0 | MIT | build only |

## Font

| Name | Version | License | Ships |
| --- | --- | --- | --- |
| EB Garamond (@fontsource-variable/eb-garamond) | 5.3.0 | OFL-1.1 | yes |

## Icons

| Name | Version | License | Ships |
| --- | --- | --- | --- |
| Lucide icon components (79 files in web/src/components/icons, license text in web/src/components/icons/LICENSE) | n/a | ISC | yes |

Every icon component in `web/src/components/icons` names Lucide in its first line. No component comes from another icon set.
