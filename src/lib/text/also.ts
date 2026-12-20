/* The words for the spacecraft shown with the one on screen (CHANGES-FROM-LEGACY.md, L104): the dialog the picker opens, the names on the
 * globe. In the chunk of the dialog and the store; the picker's button is also-open.ts, the map's sentence is the map's (map.ts), and
 * the embed builder's field is the builder's (embed.ts). */
import { ALSO_MAX } from '../catalogue/also';

export const ALSO_HEAD = 'Spacecraft shown together';
export const ALSO_CLOSE = 'Close';
export const ALSO_DONE = 'Done';
export const alsoLead = (name: string): string =>
  name + ' is on screen: its passes, its readouts and its report. Up to ' + ALSO_MAX + ' others are drawn with it on the globe and the map, '
  + 'each in a colour of its own and from its newest element set. Press a name on the globe, or On screen here, to analyse that one instead: '
  + name + ' then takes its place in the list.';
export const ALSO_NONE_YET = 'None yet. Find a spacecraft below and tick it.';
export const ALSO_SHOWN = 'Shown with it';
export const ALSO_FIND = 'Find a spacecraft';
export const ALSO_FIND_HINT = 'By name or NORAD number, from the catalogue.';
export const ALSO_RESULTS = 'Spacecraft to show';
export const ALSO_NOTHING = 'Nothing in the catalogue matches that.';
export const alsoMore = (n: number): string => n.toLocaleString('en-US') + ' more match. Keep typing to narrow them.';
export const ALSO_FULL = 'The list is full: take one out to add another.';
export const ALSO_SCREEN = 'On screen';
export const alsoScreenTitle = (name: string, on: string): string => 'Analyse ' + name + ' instead; ' + on + ' takes its place in the list';
export const alsoRemove = (name: string): string => 'Take ' + name + ' off the globe and the map';
export const ALSO_CLEAR = 'Take them all off';
export const ALSO_HERE = 'on screen';
/** what is said when a spacecraft cannot be put on screen (SGP4 refuses it in the window) */
export const alsoRefused = (name: string): string => name + ' cannot be analysed in this window, so it stays in the list.';
/** an orbit of the reader's own on screen: the others are still drawn with it */
export const ALSO_CUSTOM_LEAD =
  'Your orbit is on screen. Up to ' + ALSO_MAX + ' catalogue spacecraft are drawn with it on the globe and the map, each in a colour of its own.';

/** the name on the globe: a press puts it on screen */
export const alsoLabelTitle = (name: string, on: string): string => name + '. Press to analyse it instead of ' + on + '.';