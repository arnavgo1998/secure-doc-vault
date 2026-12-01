import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The Road Hole plate: a separate single-file page.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'es2020', outDir: 'dist-plate', assetsInlineLimit: 100_000_000, rollupOptions: { input: 'plate.html' } },
});
