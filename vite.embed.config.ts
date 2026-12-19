import path from 'node:path';
import { existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import pkg from './package.json';

/* The embed page (embed.html, CHANGES-FROM-LEGACY.md, L102): a build of its own, run after the console's and the mission planner's
   (npm run build:site). It is never an input of vite.config.ts, for the mission planner's reason (vite.mission.config.ts): a second input
   there would make the bundler share the Svelte runtime, the stores and three between the two pages and re-cut the console's own chunks,
   and the console's bundle has to stay what it is, byte for byte.

   It writes dist/embed.html and dist/embed/assets/ and touches nothing else in dist/. Its scripts are its own, but its pictures, fonts and
   data are the console's: an asset the console's build already wrote (same name, and so the same bytes: the name carries a hash of them)
   is addressed at the console's /assets/ and not written again, so the embed adds no copy of the globe's maps to the site and a reader who
   has seen the console has them cached. `/api` is proxied as the console's config does, for `vite -c` alone; `npm run dev` serves
   /embed.html with the console's config already. */
const api = { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: false } };
const ASSETS = 'embed/assets';

let out = '';
/* only what is not code: a script of the console's own name is the same file, but the embed's chunks import one another by relative paths,
   which no address here can turn, so each script is the embed's (a preload of the console's copy would be a second, unused fetch) */
const consoleHas = (file: string): boolean =>
  !!out && !/\.(?:js|mjs|css)$/.test(file) && existsSync(path.join(out, 'assets', path.posix.basename(file)));

function embedOwn(): Plugin {
  return {
    name: 'embed-own', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    buildStart() {
      rmSync(path.join(out, 'embed'), { recursive: true, force: true });
      rmSync(path.join(out, 'embed.html'), { force: true });
    },
    /* the console's assets are not written twice (their addresses were turned to /assets/ by renderBuiltUrl below) */
    generateBundle(_, bundle) {
      for (const [name, f] of Object.entries(bundle)) if (f.type === 'asset' && name.startsWith(ASSETS + '/') && consoleHas(name)) delete bundle[name];
    }
  };
}

export default defineConfig({
  plugins: [svelte(), embedOwn()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { host: '127.0.0.1', port: 5175, strictPort: true, proxy: api },
  preview: { host: '127.0.0.1', port: 4175, strictPort: true, proxy: api },
  worker: { format: 'es' },
  /* the Doppler panel's store, whose transmitter table the console fetches as it opens, is the embed's own stub: no panel, no table */
  resolve: { alias: [{ find: /^\.\/doppler\.svelte$/, replacement: fileURLToPath(new URL('./src/embed/doppler-none.ts', import.meta.url)) }] },
  experimental: {
    renderBuiltUrl(file, { type }) {
      return type === 'asset' && consoleHas(file) ? '/assets/' + path.posix.basename(file) : { relative: false };
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    assetsDir: ASSETS,
    rolldownOptions: { input: { embed: fileURLToPath(new URL('./embed.html', import.meta.url)) } }
  }
});
