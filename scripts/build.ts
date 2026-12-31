// Builds each theme into its own complete package in dist/<id>/.
import { resolve } from 'node:path'
import { build } from 'vite'
import { ids, root } from './themes.ts'

for (const id of ids) {
  await build({
    configFile: resolve(root, 'vite.config.ts'),
    root: resolve(root, 'themes', id),
    logLevel: 'warn',
    build: { outDir: resolve(root, 'dist', id), emptyOutDir: true },
  })
  console.log(`built ${id}`)
}
