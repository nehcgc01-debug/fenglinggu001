import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => mode === 'single'
  ? { plugins: [viteSingleFile()], build: { outDir: 'dist-single' } }
  : {})
