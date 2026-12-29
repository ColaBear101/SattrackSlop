/* The globe made bigger (CHANGES-FROM-LEGACY.md, L78): the globe's view full screen, from a button beside Layers, and the answer
   panel folded away on a wide screen, where it sits beside the stage, so the stage takes the width. In the entry, with the controls. */

export const FULL = 'Full screen';
export const FULL_EXIT = 'Exit full screen';
export const FULL_TITLE = 'The globe over the whole screen (Escape leaves it)';
export const RAIL_HIDE = 'Hide the answer panel, so the globe takes the width';
export const RAIL_SHOW = 'Show the answer panel';
/** The AR view on a desktop (L90): the sky over the observer drawn on the screen, looked round with the mouse, with no camera or sensors. */
export const AR_DESK_LABEL = 'AR: the sky over the observer, drawn on the screen; drag to look around';
export const AR_DESK_TITLE = 'the AR view’s sky over the observer, drawn on the screen: drag to look around, scroll to fit the lens';
/** The timeline bar folded away in full screen, and back (L85). */
export const TIME_HIDE = 'Hide the timeline';
export const TIME_SHOW = 'Show the timeline';
/** The Layers switch for the observer's pin on the globe and its 5-degree access circle (L79). */
export const SITE_LAYER = 'Observer pin & circle';
/** The Layers switch for the borders between countries, on the globe and the map (L114). */
export const BORDERS_LAYER = 'Country borders';
export const BORDERS_FAILED = 'The borders could not be loaded. Reload the page to try again.';
/** The globe's key, shorter (L94): each row a few words, the observer's name and the mask in the two rows that need them. The
 *  catalogue's row is the one "By type" and "By purpose" replace with the classes (L76). */
export const KEY_ORBIT = 'Orbit';
export const KEY_TRACK = 'Ground track';
export const keyView = (site: string): string => `Visible from ${site}`;
export const KEY_FOOT = 'Footprint';
export const keySite = (site: string): string => `${site}'s range`;
export const KEY_CAT = 'Other satellites';
/** Under the key: what the pointer does on the globe (L94). */
export const DRAG_HINT = 'Drag · zoom · tap a dot to select';
