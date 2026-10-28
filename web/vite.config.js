import { readdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const dist = fileURLToPath(new URL('./dist', import.meta.url))

// Empties dist/ except .gitkeep, so the embedded directory never goes missing
// and `go build` keeps compiling after a build.
function cleanDist() {
  return {
    name: 'clean-dist',
    apply: 'build',
    buildStart() {
      for (const name of readdirSync(dist)) {
        if (name !== '.gitkeep') rmSync(join(dist, name), { recursive: true, force: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [vue(), cleanDist()],
  build: {
    sourcemap: false,
    emptyOutDir: false,
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:7700', changeOrigin: true },
      '/files': { target: 'http://127.0.0.1:7700', changeOrigin: true },
    },
  },
  test: {
    environment: 'node',
  },
})
