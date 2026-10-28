/* Crafts to start from when the real one's mass and engine are not known (an element set carries no mass: where GCAT has a
   catalogue spacecraft's, known.ts fills them in). Typical figures of each class, not any one vehicle's: a cold-gas thruster gives about 65 s of specific
   impulse, hydrazine about 220 s, a storable bipropellant about 315 s, a Hall-effect thruster on xenon about 1,500 s at a few
   hundredths of a newton. The Apollo service module's engine (91 kN, 314 s; 11.9 t dry and 18.4 t of propellant) stands for a
   crewed lunar spacecraft. */
import type { Craft } from './rocket';

export type PresetId = 'cubesat' | 'smallsat' | 'probe' | 'apollo' | 'electric';

export const PRESETS: Readonly<Record<PresetId, Craft>> = {
  cubesat: { dry: 4, fuel: 0.3, engine: { isp: 65, thrust: 0.1 } },
  smallsat: { dry: 150, fuel: 30, engine: { isp: 220, thrust: 22 } },
  probe: { dry: 600, fuel: 900, engine: { isp: 315, thrust: 440 } },
  apollo: { dry: 11900, fuel: 18410, engine: { isp: 314, thrust: 91000 } },
  electric: { dry: 100, fuel: 10, engine: { isp: 1500, thrust: 0.05 } }
};

export const PRESET_ORDER: readonly PresetId[] = ['cubesat', 'smallsat', 'probe', 'apollo', 'electric'];
