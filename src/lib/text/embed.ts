/* The words of the embed (CHANGES-FROM-LEGACY.md, L102): the builder that the header's Embed button opens, and the embed page's own few.
 * The button's two words are in embed-open.ts, in the entry with the header; these travel with the builder's chunk and the embed page's
 * own build. */
import type { EmbedUi, EmbedTheme } from '../embed/link';
import type { Axis, Pointing } from '../models/attitude';

export const EMBED_HEAD = 'Embed this view';
export const embedLead = (name: string): string =>
  'Put ' + name + ' on the globe or the map in another page: choose what it shows, then copy the code into that page. '
  + 'It opens as you have it now, runs at real time and computes everything in the reader\'s browser, as this page does.';
export const EMBED_NONE = 'An orbit of your own has no catalogue number, so it cannot be embedded: load a catalogue spacecraft first.';
export const EMBED_DEVICE = 'This page\'s observer is this device\'s position, which is never put in a link: pick another place for the embed.';

export const EMBED_VIEW = 'Picture';
export const EMBED_VIEWS: [string, string][] = [['globe', 'Globe'], ['map', 'Map']];
export const EMBED_SHOW = 'Shown with it';
export const EMBED_READER = 'The reader can choose';
export const EMBED_UI_WORDS: Record<EmbedUi, string> = {
  name: 'The spacecraft\'s name',
  clock: 'The clock (UTC and local)',
  key: 'The key',
  readouts: 'Position and look from the observer',
  logos: 'The logos of KMUTNB and INSTED, its makers',
  views: 'The view: Free, Satellite, Observer, Close-up, Onboard, POV',
  card: 'The close-up\'s card: spin rates, how it flies, reset',
  layers: 'The layers: surface, what is drawn, the trail',
  tabs: 'The picture: Globe or Map',
  full: 'The picture full screen, from a button',
  zoom: 'Zoom in and out, from + and \u2212 buttons'
};
export const EMBED_READER_NOTE =
  'With the view, the wheel zooms the globe and a satellite\u2019s dot can be pressed to load it. Without it the wheel scrolls the page around the embed, and the globe zooms with a pinch, with Ctrl held, or from the zoom buttons.';
export const EMBED_CLOSE_ONLY = 'close-up only';
export const EMBED_CARD_NOTE = 'Without the card, the close-up shows the model alone, flying as set under How it flies.';
/* A model whose licence asks for its credit beside it (lib/text/closeup-card.ts CREDITS: Tiangong's, CC BY 4.0): the embed shows no
   card's credit, so its foot carries this while the close-up is shown. The tests hold it to the card's. */
export const EMBED_CREDITS: Readonly<Record<string, { work: readonly [string, string]; by: string; licence: readonly [string, string] }>> = {
  css: {
    work: ['tianGong', 'https://sketchfab.com/3d-models/aca22b1dd6d242c1ae7b88de2f483b77'], by: 'w29572227',
    licence: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']
  }
};
export const EMBED_MODEL = 'Model:';
export const EMBED_LAYERS_HEAD = 'Drawn';
export const EMBED_LAYER_WORDS: Record<string, string> = {
  earth: 'Earth', catalogue: 'Other satellites', pin: 'Observer\'s pin and range', footprint: 'Access footprint',
  frame: 'ECI frame', elements: 'Orbital elements', constellations: 'Constellations', borders: 'Country borders'
};
export const EMBED_GLOBE_ONLY = 'globe only';
export const EMBED_TRAIL = 'Trail';
export const EMBED_TRAIL_WORDS: Record<string, string> = { off: 'Off', '30m': '30 m', orbit: '1 orbit', '6h': '6 h', '24h': '24 h' };
export const EMBED_CAM = 'Camera';
export const EMBED_CAM_WORDS: Record<string, string> = {
  sat: 'Satellite', free: 'Free', site: 'Observer', close: 'Close-up', onboard: 'Onboard', pov: 'POV'
};
/* how the model flies in the close-up and the onboard camera (lib/models/attitude.ts, L77), in the words the close-up's card and its
   "How it flies" panel use (lib/text/closeup-card.ts, lib/text/attitude.ts), which are the close-up's chunks' and not the builder's */
export const EMBED_FLY = 'How it flies';
export const EMBED_FLY_ONLY = 'close-up and onboard';
export const EMBED_POINT_WORDS: Record<Pointing, string> = { track: 'Along the track', sun: 'Toward the Sun', stars: 'Fixed among the stars' };
export const EMBED_FACE_HEAD: Record<'track' | 'sun', string> = { track: 'Leading face', sun: 'Face to the Sun' };
export const EMBED_FACE_ORDER: readonly Axis[] = ['+Z', '-Z', '+Y', '-Y', '+X', '-X'];
export const EMBED_FACE_NAMES: Record<Axis, string> = {
  '+Z': 'Front', '-Z': 'Back', '+Y': 'Top', '-Y': 'Bottom', '+X': 'Left', '-X': 'Right'
};
export const EMBED_STARS_NOTE = 'Held as it was among the stars when the embed opens: the Earth turns past it.';
export const EMBED_TURN = 'Turned from there';
export const EMBED_TURN_LABELS = ['Yaw', 'Pitch', 'Roll'] as const;
export const EMBED_TURN_SIGNS = 'Degrees: yaw + turns the front to the right, pitch + raises it, roll + lowers the right side.';
export const EMBED_SPIN = 'Rotation speed';
export const EMBED_SPIN_LABELS = ['X \u00b0/s', 'Y \u00b0/s', 'Z \u00b0/s'] as const;
export const EMBED_SPIN_SIGNS = 'Degrees a second about the model\u2019s own axes (X side to side, Y top to bottom, Z front to back); + turns it anticlockwise seen from the axis\u2019s tip. It turns with the embed\u2019s clock, so a faster clock turns it faster.';
export const embedField = (label: string, unit: string): string => label + ', in ' + unit;
export const EMBED_SPIN_OWN = 'Its own spin';
export const EMBED_SPIN_STOP = 'No spin';
export const EMBED_FLY_RESET = 'As it flies of its own';
export const embedNoModel = (name: string): string => 'There is no 3D model of ' + name + ' yet, so its close-up has nothing to fly.';
export const EMBED_SURFACE = 'Surface';
/* the globe's own list, for a builder opened from the map before the globe was ever drawn */
export const EMBED_SURFACE_WORDS: [string, string][] = [
  ['real', 'Realistic'], ['vector', 'Coastlines'], ['night', 'Blue Marble & city lights'], ['clouds', 'Yesterday\u2019s clouds']
];
export const EMBED_COLOUR = 'Other satellites by';
export const EMBED_COLOUR_WORDS: [string, string][] = [['one', 'One colour'], ['orbit', 'Orbit'], ['type', 'Type'], ['purpose', 'Purpose']];
export const EMBED_THEME = 'Theme';
export const EMBED_THEME_WORDS: [EmbedTheme, string][] = [['auto', 'The reader\'s'], ['dark', 'Dark'], ['light', 'Light']];
export const EMBED_SPEED = 'Clock';
export const embedSpeed = (n: number): string => n === 1 ? 'Real time' : n + '\u00d7';
export const EMBED_SIZE = 'Size';
export const EMBED_SIZE_FIT = 'The page\'s width';
export const EMBED_SIZE_FIXED = 'Fixed';
export const EMBED_WIDTH = 'Width';
export const EMBED_HEIGHT = 'Height';
export const EMBED_RATIO = 'Shape';
export const EMBED_RATIOS: [string, string][] = [['16/9', '16:9'], ['4/3', '4:3'], ['1/1', 'Square'], ['2/1', '2:1, the map\'s']];
export const EMBED_PREVIEW = 'Preview';
export const EMBED_CODE = 'Code to paste';
export const EMBED_COPY = 'Copy code';
export const EMBED_COPY_LINK = 'Copy link';
export const EMBED_OPEN = 'Open in a new tab';
export const EMBED_COPIED = 'Copied.';
export const EMBED_COPY_FAILED = 'This browser would not copy it: select the code and copy it yourself.';
export const EMBED_CLOSE = 'Close';
export const embedTitle = (name: string, tab: 'globe' | 'map'): string =>
  name + (tab === 'map' ? ' on the map' : ' on the globe') + ', Ground Track Console';

/* the embed page's own */
export const EMBED_CONSOLE = 'Ground Track Console';
export const EMBED_CONSOLE_TITLE = 'Open this spacecraft in the whole Ground Track Console, in a new tab';
export const EMBED_LOADING = 'Loading the spacecraft\u2026';
export const EMBED_NIGHT = 'Night side';
export const EMBED_KEY = 'Key';
/** the position and the look from the observer, as the console's readouts under the map give them, in words short enough for a small
 *  frame: the observer is named once, in the list's name and the look's titles */
export const EMBED_READOUTS: [string, string][] = [
  ['lat', 'Latitude'], ['lon', 'Longitude'], ['alt', 'Altitude'], ['el', 'Elevation'], ['az', 'Azimuth'], ['rng', 'Range']
];
export const embedReadoutsLabel = (site: string): string => 'Where the spacecraft is, and how it looks from ' + site;
export const embedLookTitle = (site: string): string => 'Seen from ' + site;
export const EMBED_TABS = 'Picture';
/* the reader's zoom (ui=zoom): two buttons on the globe */
export const EMBED_ZOOM = 'Zoom';
export const EMBED_ZOOM_IN = 'Zoom in';
export const EMBED_ZOOM_OUT = 'Zoom out';
export const EMBED_OBSERVER = 'Observer';
/** the spacecraft shown with it on the page (L104), each kept in the embed or left out */
export const EMBED_ALSO = 'Other spacecraft';
export const EMBED_ALSO_NOTE = 'The ones drawn with it on this page, each in the colour the embed draws it in.';
export const EMBED_ALSO_NONE = 'None on this page. Add some with Show other spacecraft with it, in the picker, then open Embed again.';
export const embedObserver = (name: string, own: boolean): string =>
  own ? name + ', as on this page' : name + ', the page\'s own';
/* another place for the embed's observer: found by name (Open-Meteo, as the console's observer is), or a latitude and a longitude typed in */
export const EMBED_PLACE_OTHER = 'Another place';
export const EMBED_PLACE_FIND = 'Find a place';
export const EMBED_PLACE_HINT = 'A place\'s name, or its latitude and longitude in degrees, north and east positive: 13.7563, 100.5018.';
export const EMBED_PLACE_CREDIT = 'Place search by Open-Meteo. Pick one.';
export const embedPlaceNone = (text: string): string => 'No place matched \u201c' + text + '\u201d.';
/** text with a grid square's shape is never sent anywhere (L119), a four-character postcode district (BN11) with it */
export const embedPlaceGrid = (text: string): string =>
  text + ' has the shape of a Maidenhead grid square, so it is not sent to the place search. Type a town\'s name, or a latitude and a longitude.';
export const EMBED_PLACE_DOWN = 'Place search is unreachable. Type a latitude and a longitude instead.';
export const EMBED_PLACE_COORDS = 'These coordinates';
export const EMBED_PLACE_NAME = 'Name shown';
export const EMBED_PLACE_NAME_HINT = 'Up to 24 characters; with none, the embed calls it \u201cLinked site\u201d.';
/** 13.7563° N, 100.5018° E: to the four places the address keeps */
export const embedCoords = (lat: number, lon: number): string =>
  Math.abs(lat).toFixed(4) + '\u00b0 ' + (lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(lon).toFixed(4) + '\u00b0 ' + (lon >= 0 ? 'E' : 'W');
/** where the picked place is: the coordinates, and its zone, or the nearest hour that the console gives a linked place without one */
export const embedPlaceAt = (lat: number, lon: number, zone: string | null): string =>
  embedCoords(lat, lon) + ' \u00b7 ' + (zone ?? 'local time: the nearest hour from the longitude');
