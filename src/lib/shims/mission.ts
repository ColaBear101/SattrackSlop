/* Node bundle entry: the mission planner's maths for the node suites (verification/suites/verify-mission.js), as one
 * global, `Mission`. A bundle of its own (verification/.build/mission.cjs, built by `npm run build:shims`): nothing in it
 * shares an instance with the Earth console's earth.cjs, and the console's suites never load it.
 */
import * as vec from '../mission/vec';
import * as bodies from '../mission/bodies';
import * as uv from '../mission/uv';
import * as conic from '../mission/conic';
import * as lambert from '../mission/lambert';
import * as node from '../mission/node';
import * as rocket from '../mission/rocket';
import * as frames from '../mission/frames';
import * as ephem from '../mission/ephem';
import * as patched from '../mission/patched';
import * as target from '../mission/target';
import * as transfer from '../mission/transfer';
import * as porkchop from '../mission/porkchop';
import * as sources from '../mission/sources';
import * as known from '../mission/known';
import * as nodes from '../mission/nodes';
import * as wanted from '../mission/wanted';
import * as de440 from '../mission/de440';
import * as sky from '../mission/sky';
import * as solar from '../mission/solar';
import * as trip from '../mission/trip';
import * as moons from '../mission/moons';
import * as small from '../mission/small';
import * as dopri from '../mission/dopri';
import * as fullpull from '../mission/fullpull';
import * as freereturn from '../mission/freereturn';
import * as drawn from '../mission/drawn';
import * as lpoints from '../mission/lpoints';

const g = globalThis as unknown as Record<string, unknown>;
g.Mission = { vec, bodies, uv, conic, lambert, node, rocket, frames, ephem, patched, target, transfer, porkchop, sources, known, nodes, wanted, de440, sky, solar, trip, drawn, moons, small, dopri, fullpull, freereturn, lpoints };
