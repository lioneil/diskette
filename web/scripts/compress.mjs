import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const budgetKB = 150;
const compressible = new Set(['.js', '.css', '.svg', '.html']);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

// Only the compressed copies are embedded in the binary. index.html stays raw as well: it is small, and the server
// looks for it to tell a missing build from a real one.
for (const file of walk(dist)) {
  if (!compressible.has(extname(file))) continue;
  const data = readFileSync(file);
  const gz = zlib.gzipSync(data, { level: 9 });
  writeFileSync(
    `${file}.br`,
    zlib.brotliCompressSync(data, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
    }),
  );
  writeFileSync(`${file}.gz`, gz);
  if (file !== join(dist, 'index.html')) rmSync(file);
}

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const initial = new Set();
for (const tag of html.match(/<script\b[^>]*>/g) ?? []) {
  if (/type="module"/.test(tag)) {
    const src = /src="([^"]+)"/.exec(tag);
    if (src) initial.add(src[1]);
  }
}
for (const tag of html.match(/<link\b[^>]*>/g) ?? []) {
  if (/rel="modulepreload"/.test(tag)) {
    const href = /href="([^"]+)"/.exec(tag);
    if (href) initial.add(href[1]);
  }
}

let bytes = 0;
for (const url of initial) {
  bytes += statSync(join(dist, `${url}.gz`)).size;
}
console.log(`initial JavaScript: ${Math.round(bytes / 1024)} KB gzipped (budget ${budgetKB} KB)`);
if (bytes > budgetKB * 1024) process.exit(1);
