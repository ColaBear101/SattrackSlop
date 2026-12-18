import type { doppler as Console } from '../state/doppler.svelte';

/* The embed has no Doppler panel (CHANGES-FROM-LEGACY.md, L102). The console's store fetches the transmitter table (the transmitters chunk,
   120 kB, 21 kB gzipped) as the page opens, for the answer panel's tuning; the embed's build puts this in its place (vite.embed.config.ts,
   resolve.alias), so an embed never fetches it. The console's app store calls `ensure` and nothing else of it:
   tests/build/bundle.test.ts holds the store to that, and the embed's bundle to no transmitter table. */
export const doppler: Pick<typeof Console, 'ensure'> = { ensure: () => Promise.resolve() };
