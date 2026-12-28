import { afterEach, describe, expect, it, vi } from 'vitest';
import { readView, writeUrl, writeView, type ViewLink } from '../../src/state/url';

/* writeUrl runs after every analysis, and the AR view keeps a history entry of its own while it is open: {ar: 1} in history.state, which Close
   goes back past (history.back()) only if it is still there. An address-bar update that replaced the state with null would leave that entry
   behind, and the Back button would then land on the view's page with the view shut. verification/suites/verify-ar.js checks the entry is gone
   after every way of closing, and rewrites the address under the open view once, in a browser: from an observer that is in the address bar,
   Use my location takes the site out of it. This is the same guard on the line itself, without one. */
describe('writeUrl', () => {
  afterEach(() => vi.unstubAllGlobals());

  const at = (search: string, state: unknown) => {
    const replaceState = vi.fn();
    vi.stubGlobal('location', { pathname: '/', search, hash: '' });
    vi.stubGlobal('history', { state, replaceState });
    return replaceState;
  };

  it('keeps the history entry\'s state when it rewrites the address', () => {
    const replaceState = at('', { ar: 1 });
    writeUrl({ sat: '67683', span: 72, site: { lat: 51.5, lon: -0.12 } }, { span: 24, atHome: false });
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState.mock.calls[0]![0]).toEqual({ ar: 1 });
    expect(replaceState.mock.calls[0]![2]).toBe('/?sat=67683&span=72&site=51.5000%2C-0.1200');
  });

  it('leaves the address and the entry alone when the address is already right', () => {
    const replaceState = at('?sat=67683', { ar: 1 });
    writeUrl({ sat: '67683', span: 24 }, { span: 24, atHome: true });
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('writes no site when there is none to write (a position the device gave is never written)', () => {
    const replaceState = at('?sat=67683&site=51.5000%2C-0.1200', null);
    writeUrl({ sat: '67683', span: 24, site: undefined }, { span: 24, atHome: false });
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState.mock.calls[0]![2]).toBe('/?sat=67683');
  });
});

/* The globe's view in the link (CHANGES-FROM-LEGACY.md, L96): the Layers panel, the trail, the surface, the colouring and the camera. */
describe('readView', () => {
  it('reads each part, and passes over what is not one of its values', () => {
    expect(readView('?layers=earth,catalogue,pin,bogus&trail=6h&cam=pov&surface=real&colour=type')).toEqual(
      { layers: ['earth', 'catalogue', 'pin'], trail: '6h', cam: 'pov', surface: 'real', colour: 'type' });
    expect(readView('?trail=7h&cam=moon&surface=Bad%20One&colour=red')).toEqual({});
  });

  it('keeps the page\'s order whatever the link\'s, and reads an empty list as every switch off', () => {
    expect(readView('?layers=footprint,earth').layers).toEqual(['earth', 'footprint']);
    expect(readView('?layers=borders,earth').layers).toEqual(['earth', 'borders']);        // the country borders (L114)
    expect(readView('?layers=').layers).toEqual([]);
    expect(readView('?sat=67683').layers).toBeUndefined();
  });
});

describe('writeView', () => {
  afterEach(() => vi.unstubAllGlobals());
  const OPEN: ViewLink = { layers: ['earth'], trail: 'off', cam: 'sat', surface: 'night', colour: 'one' };
  const at = (search: string) => {
    const replaceState = vi.fn();
    vi.stubGlobal('location', { pathname: '/', search, hash: '' });
    vi.stubGlobal('history', { state: { ar: 1 }, replaceState });
    return replaceState;
  };

  it('writes what differs from the page\'s opening view beside the spacecraft and the site, with the list\'s commas plain', () => {
    const replaceState = at('?sat=67683&site=51.5000%2C-0.1200');
    writeView({ layers: ['earth', 'catalogue', 'pin'], trail: '6h', cam: 'free', surface: 'real', colour: 'orbit' }, OPEN);
    expect(replaceState.mock.calls[0]![0]).toEqual({ ar: 1 });
    expect(replaceState.mock.calls[0]![2]).toBe('/?sat=67683&site=51.5000%2C-0.1200&layers=earth,catalogue,pin&trail=6h&cam=free&surface=real&colour=orbit');
  });

  it('takes a part out again when it is back to the opening value, and leaves a plain address plain', () => {
    const replaceState = at('?sat=67683&layers=earth,pin&trail=6h');
    writeView(OPEN, OPEN);
    expect(replaceState.mock.calls[0]![2]).toBe('/?sat=67683');
    const none = at('?sat=67683');
    writeView(OPEN, OPEN);
    expect(none).not.toHaveBeenCalled();
  });

  it('writes every switch off as an empty list, which reads back the same', () => {
    const replaceState = at('');
    writeView({ ...OPEN, layers: [] }, OPEN);
    expect(replaceState.mock.calls[0]![2]).toBe('/?layers=');
    expect(readView('?layers=').layers).toEqual([]);
  });
});
