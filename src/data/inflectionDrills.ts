import rawInflection from './inflection-drills.json';
import { parseDrills, type Drill } from '../lib/caseGym';

/**
 * Handoff Contract Request 1: starter drills exported by the sister app Inflection (gym-gs- ids), validated with the same
 * parseDrills helper as the 59-drill bank. Kept in a separate file so case-gym-drills.json stays pinned at 59.
 */
export const INFLECTION_DRILLS: readonly Drill[] = parseDrills(rawInflection);
