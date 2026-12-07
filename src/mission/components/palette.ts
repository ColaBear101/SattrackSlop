/* The map view's colours that the panel shows too: the handles in KSP's colours (prograde yellow-green, normal violet, radial
   cyan), so the legend and the typed fields wear the colour of the handle they set. The view is dark in both themes, so these are
   one set. */
export const HANDLE_COLORS = { p: '#C8D83A', n: '#C36BEA', r: '#5FD6E8' } as const;
export const NODE_COLOR = '#F0A040';
/** mode B's orbit wanted, its handles and the transfer to it: a colour none of the paths or handles wears */
export const TARGET_COLOR = '#7EE0B0';
/** the porkchop's shading, one hue (the data-viz palette's sequential blue, its steps 100 to 700): a cell's cheapness, the cheapest
 *  cell the strongest step and a cell at or past the scale's cap the faintest, which recedes into the panel (the lightest steps on
 *  the light panel, the darkest on the dark one, so the ramp runs the other way there) */
export const CHOP_RAMP = ['#cde2fb', '#b7d3f6', '#9ec5f4', '#86b6ef', '#6da7ec', '#5598e7', '#3987e5', '#2a78d6', '#256abf', '#1c5cab', '#184f95', '#104281', '#0d366b'] as const;
