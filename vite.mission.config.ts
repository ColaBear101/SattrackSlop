import path from 'node:path';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pkg from './package.json';

/* The mission planner (mission.html): a build of its own, run after the console's (npm run build:site). It is never an input
   of vite.config.ts: a second input there would make the bundler share the Svelte runtime, satellite.js and three between the
   two pages and so re-cut the console's own chunks, and the console's bundle has to stay what it is, byte for byte.

   It writes dist/mission.html and dist/mission/assets/ beside the console's dist/index.html and dist/assets/, and touches
   nothing else in dist/: emptyOutDir and copyPublicDir are off (the console's build emptied dist/ and copied public/), and the
   plugin below clears only this build's own files first. `/api` is proxied as the console's config does, for `vite -c` alone;
   `npm run dev` serves /mission.html with the console's config already. */
const api = { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: false } };

function cleanMission(): Plugin {
  let out = '';
  return {
    name: 'mission-clean', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    buildStart() {
      rmSync(path.join(out, 'mission'), { recursive: true, force: true });
      rmSync(path.join(out, 'mission.html'), { force: true });
    }
  };
}

export default defineConfig({
  plugins: [svelte(), cleanMission()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy: api },
  preview: { host: '127.0.0.1', port: 4174, strictPort: true, proxy: api },
  worker: { format: 'es' },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    assetsDir: 'mission/assets',
    rolldownOptions: { input: { mission: fileURLToPath(new URL('./mission.html', import.meta.url)) } }
  }
});
