/* The realistic globe's words (CHANGES-FROM-LEGACY.md, L71): its name in the Layers panel's list of surfaces, the note under it,
   the source it credits, and what is said when it cannot be drawn. They travel in the scene's chunk, with the list itself
   (scene/globetex.ts), because the list is built before the realistic look is ever asked for. */

export const REAL_LABEL = 'Realistic: clouds & atmosphere';

/* CHANGED (L99): the note and the credit cut short, since they sit under the list in a narrow panel; every map's own source, with its
   date and who made it, is in docs/globe-and-page.md, "The realistic globe" (the imagery's credits). */
export const REAL_NOTE = 'Clouds, air and city lights on NASA’s Blue Marble, with the Milky Way, the stars, the Moon and the Sun. The clouds are a still picture, thinned over Thailand, not today’s weather.';

/* CHANGED (L100): and the HYG database, whose fainter stars a narrow lens draws (CC BY-SA 4.0, which asks for the credit) */
export const REAL_SOURCE = 'NASA (Blue Marble, Black Marble, GIBS, LRO, SVS), GEBCO, ESA/Gaia/DPAC and the HYG database (CC BY-SA)';

export const REAL_FAILED = 'the realistic look could not be loaded, so this is the plain Blue Marble';
