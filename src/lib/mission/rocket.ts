/* What a burn costs: the rocket equation and the bookkeeping of a tank over a list of burns.

   Tsiolkovsky: Δv = Isp·g0·ln(m0/m1). An impulse of Δv leaves m1 = m0·exp(−Δv/(Isp·g0)) of a craft of mass m0; the
   difference is propellant. A burn of thrust F takes (m0 − m1)·Isp·g0/F seconds, since the engine burns F/(Isp·g0) of
   propellant each second. The planner's burns are impulses (the orbit changes at an instant); the duration is shown so a
   reader can see when that idealisation is a poor one (a burn that lasts a good part of an orbit). */
import { G0 } from './bodies';

export interface Engine {
  /** specific impulse, s */
  isp: number;
  /** thrust, N */
  thrust: number;
}

export interface Craft {
  /** kg, without propellant */
  dry: number;
  /** kg of propellant at the start */
  fuel: number;
  engine: Engine;
}

/** effective exhaust speed, m/s */
export const exhaust = (isp: number): number => isp * G0;

/** the Δv a full tank gives, m/s */
export const dvAvailable = (c: Craft): number => c.fuel > 0 && c.dry > 0 ? exhaust(c.engine.isp) * Math.log((c.dry + c.fuel) / c.dry) : 0;

/** mass after an impulse of dv (m/s) from mass m (kg) */
export const massAfter = (m: number, dv: number, isp: number): number => m * Math.exp(-dv / exhaust(isp));

/** seconds of burning to give dv from mass m */
export const burnSeconds = (m: number, dv: number, engine: Engine): number =>
  engine.thrust > 0 ? (m - massAfter(m, dv, engine.isp)) * exhaust(engine.isp) / engine.thrust : Infinity;

export interface BurnEntry {
  /** the impulse asked for, m/s */
  dv: number;
  massBefore: number;
  massAfter: number;
  fuelUsed: number;
  fuelLeft: number;
  /** Δv the tank still holds after this burn, m/s */
  dvLeft: number;
  /** seconds of burning */
  seconds: number;
  /** m/s of this burn the tank could not give (0 when it could) */
  short: number;
}

/** The tank over a sequence of burns: each takes its propellant from what the last left, and a burn the tank cannot
 *  finish takes what is left and says how much was missing. */
export function ledger(c: Craft, dvs: readonly number[]): BurnEntry[] {
  const out: BurnEntry[] = [];
  let m = c.dry + c.fuel;
  for (const dv of dvs) {
    const want = Math.max(0, dv);
    const can = m > c.dry ? exhaust(c.engine.isp) * Math.log(m / c.dry) : 0;
    const give = Math.min(want, can);
    const m1 = give === can ? c.dry : massAfter(m, give, c.engine.isp);
    const used = m - m1;
    out.push({
      dv: want, massBefore: m, massAfter: m1, fuelUsed: used, fuelLeft: m1 - c.dry,
      dvLeft: m1 > c.dry ? exhaust(c.engine.isp) * Math.log(m1 / c.dry) : 0,
      seconds: c.engine.thrust > 0 ? used * exhaust(c.engine.isp) / c.engine.thrust : Infinity,
      short: want - give
    });
    m = m1;
  }
  return out;
}
