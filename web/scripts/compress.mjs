import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const budgetKB = 150
const compressible = new Set(['.js', '.css', '.svg', '.html'])

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

for (const file of walk(dist)) {
  if (!compressible.has(extname(file))) continue
  const data = readFileSync(file)
  writeFileSync(`${file}.br`, zlib.brotliCompressSync(data, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
  }))
  writeFileSync(`${file}.gz`, zlib.gzipSync(data, { level: 9 }))
}

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const initial = new Set()
for (const tag of html.match(/<script\b[^>]*>/g) ?? []) {
  if (/type="module"/.test(tag)) {
    const src = /src="([^"]+)"/.exec(tag)
    if (src) initial.add(src[1])
  }
}
for (const tag of html.match(/<link\b[^>]*>/g) ?? []) {
  if (/rel="modulepreload"/.test(tag)) {
    const href = /href="([^"]+)"/.exec(tag)
    if (href) initial.add(href[1])
  }
}

let bytes = 0
for (const url of initial) {
  bytes += zlib.gzipSync(readFileSync(join(dist, url)), { level: 9 }).length
}
const kb = Math.round(bytes / 1024)
console.log(`initial JavaScript: ${kb} KB gzipped (budget ${budgetKB} KB)`)
if (kb > budgetKB) process.exit(1)
