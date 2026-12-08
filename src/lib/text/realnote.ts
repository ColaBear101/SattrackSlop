/* The note that suggests a lighter surface (CHANGES-FROM-LEGACY.md, L98): the globe opens on the Realistic surface, and where the
   device does not look able to draw it well, a note over the globe says why and offers "Blue Marble & city lights" in one press.
   The page never switches by itself. These words travel in the note's own chunk (components/stage/RealNote.svelte), which is fetched
   only when the test in scene/afford.ts fails. */

/** What the test found, by the reason scene/afford.ts gives. */
export type AffordReason = 'webgl1' | 'texture' | 'memory' | 'software' | 'slow';

export const NOTE_LABEL = 'A lighter surface';

/** The sentence that says why, from what was measured. */
export function noteWhy(r: AffordReason, n: number): string {
  switch (r) {
    case 'webgl1': return 'This browser offers the globe WebGL 1 only, and the Realistic surface may draw slowly here.';
    case 'texture': return `This graphics chip takes pictures no wider than ${n} px, and the Realistic surface may draw slowly here.`;
    case 'memory': return `This device reports ${n} GB of memory, and the Realistic surface’s maps may crowd it.`;
    case 'software': return 'This browser is drawing without a graphics chip, and the Realistic surface may draw slowly here.';
    case 'slow': return `The Realistic surface is drawing about ${n} frames a second here.`;
  }
}

export const NOTE_OFFER = 'Blue Marble & city lights is lighter, and looks much the same from afar.';
export const NOTE_SWITCH = 'Use Blue Marble & city lights';
export const NOTE_KEEP = 'Keep Realistic';
