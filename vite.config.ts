import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { emitDts } from 'svelte2tsx';

const require = createRequire(import.meta.url);

export default defineConfig({
  plugins: [
    svelte(),
    {
      name: 'svelte-emit-dts',
      async closeBundle() {
        await emitDts({
          libRoot: resolve(__dirname, 'src'),
          declarationDir: resolve(__dirname, 'dist'),
          svelteShimsPath: require.resolve('svelte2tsx/svelte-shims-v4.d.ts'),
          tsconfig: resolve(__dirname, 'tsconfig.build.json'),
        });
      },
    },
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ZonvoirTableSvelte',
      fileName: (format) =>
        format === 'es' ? 'zonvoir-table.js' : 'zonvoir-table.cjs',
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      external: ['svelte', 'svelte/internal', 'svelte/internal/client', 'svelte/internal/disclose-version', '@inertiajs/svelte', /^svelte\//],
      output: {
        globals: {
          svelte: 'Svelte',
          '@inertiajs/svelte': 'InertiaSvelte',
        },
      },
    },
  },
});
