/* The words of the picker's "Paste a TLE or OMM, or a NORAD number" (CHANGES-FROM-LEGACY.md, L97): the button that opens it, its
 * field and button, what it says while it looks a number up, and every way it can refuse. The picker's own few words are in
 * addset-open.ts, in the entry with it; these travel with the panel's chunk. */
import type { AddWhy } from '../catalogue/addset';

export const ADD_LABEL = 'A TLE (two or three lines), an OMM (JSON), or a NORAD number';
export const ADD_PLACEHOLDER = 'ISS (ZARYA)\n1 25544U 98067A   …\n2 25544  51.6305 …\n\nor 25544';
export const ADD_SHOW = 'Show it';
export const ADD_FETCH = 'Look it up';
export const ADD_BUSY = 'Looking it up…';
export const ADD_HOW = 'A number is looked up as an OMM first — from Space-Track, through this site\'s server when it has an account, '
  + 'then from CelesTrak — and as a TLE after that. What you paste is shown as it is, for this visit, and checked against a source in three hours.';

export function addRefusal(why: AddWhy): string {
  switch (why) {
    case 'empty': return 'Paste an element set or type a NORAD number first.';
    case 'too-long': return 'That is more than one element set; paste one at a time.';
    case 'omm': return 'That JSON is not an OMM this page can run: it needs EPOCH, MEAN_MOTION, ECCENTRICITY, INCLINATION, RA_OF_ASC_NODE, '
      + 'ARG_OF_PERICENTER, MEAN_ANOMALY, BSTAR and NORAD_CAT_ID, with SGP4\'s ephemeris type 0.';
    case 'no-lines': return 'No TLE found: it needs a line starting "1 " followed by one starting "2 ".';
    case 'checksum-1': return 'Line 1\'s checksum (its last digit) does not match: the line may have been changed or cut.';
    case 'checksum-2': return 'Line 2\'s checksum (its last digit) does not match: the line may have been changed or cut.';
    case 'numbers': return 'The two lines carry different catalogue numbers, or one a TLE cannot hold.';
  }
}

export const addGone = (n: string, src: string): string => src + ' has no current elements for NORAD ' + n + ' — it may have re-entered.';
export const addNothing = (n: string): string => 'No source had an element set for NORAD ' + n
  + ' just now. Space-Track is asked only through this site\'s server; without it, CelesTrak is.';
export const addSnapshot = 'The assignment snapshot (?tle=embedded) shows only the embedded catalogue.';
export const addSgp4 = (name: string, why: string): string => 'SGP4 cannot run ' + name + '\'s element set in this window (' + why + ').';
export const addShown = (name: string, src: string): string => name + ' is on screen, from ' + src + '.';
