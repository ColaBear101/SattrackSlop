/* How the spacecraft's model flies in an embed (CHANGES-FROM-LEGACY.md, L102, after L77). The address says it (src/lib/embed/link.ts:
   point=, face=, turn=, spin=); the close-up reads it as the reader's setting for the model, from gt.attitude, as it reads it on the console
   (state/attitude.svelte.ts). The embed's storage is its own and in memory (./memory.ts, imported before this), so the record is written
   there before the close-up's chunk is ever fetched: the craft is put up flying it from the first frame, and nothing the reader set on the
   console is read or written over. A spacecraft with no model of the page's own has nothing to fly. */
import { flightAttitude, readFlight } from '../lib/embed/link';
import { builtInFor } from '../lib/models/registry';
import { ownAttitude, sameAttitude } from '../lib/models/attitude';
import { ATTITUDE_KEY, writeAttitudes } from '../lib/models/attitude-record';

const p = new URLSearchParams(location.search);
const flight = readFlight(p);
const model = flight ? builtInFor(p.get('sat') ?? '') : null;
if (flight && model) {
  const own = ownAttitude(model.spin ?? null), a = flightAttitude(flight, own);
  if (!sameAttitude(a, own)) {
    try { localStorage.setItem(ATTITUDE_KEY, writeAttitudes({ [model.id]: a })); } catch { /* no storage: the model flies its own */ }
  }
}
