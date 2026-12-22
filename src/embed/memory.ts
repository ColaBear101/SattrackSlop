/* The embed keeps nothing (CHANGES-FROM-LEGACY.md, L102). The console's stores read the reader's saved choices from localStorage as they
   start (the observer, the surface, the colouring, the tab, the theme, the element sets' cache) and write a choice back when one is made.
   An embed is somebody else's page showing what its author chose: it must open on that, not on what this reader saved on the console, and
   pressing something in it must not change what the console opens on next time (an embed on the console's own origin, the builder's
   preview among them, shares its storage). So, before any store is evaluated, the page's `localStorage` is a store of its own in memory,
   as new at every load and gone with the page. This module is imported first by src/embed/main.ts, and imports nothing, so it runs first. */

class MemoryStore implements Storage {
  private m = new Map<string, string>();
  get length(): number { return this.m.size; }
  key(i: number): string | null { return [...this.m.keys()][i] ?? null; }
  getItem(k: string): string | null { return this.m.has(String(k)) ? this.m.get(String(k))! : null; }
  setItem(k: string, v: string): void { this.m.set(String(k), String(v)); }
  removeItem(k: string): void { this.m.delete(String(k)); }
  clear(): void { this.m.clear(); }
}

export const memory = new MemoryStore();
/* The note that suggests a lighter surface (L98) counts as answered: the embed's author chose the surface, and an answer kept nowhere would
   have the note over the picture at every visit. */
memory.setItem('gt.realnote', '1');

try {
  Object.defineProperty(window, 'localStorage', { configurable: true, enumerable: true, get: () => memory });
} catch { /* a browser that will not let it be replaced: src/state/storage.ts still answers where the real one is refused */ }
