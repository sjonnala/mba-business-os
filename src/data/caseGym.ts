import rawGym from './case-gym-drills.json';
import rawGymM8 from './case-gym-drills-m8.json';
import { parseDrills, type Drill } from '../lib/caseGym';

/**
 * The 64 Case Gym drills, validated at load time: the original 59-drill bank
 * (kept byte-for-byte) plus the 5 Wave M8 gap-pack drills (M-601).
 */
export const DRILLS: readonly Drill[] = [...parseDrills(rawGym), ...parseDrills(rawGymM8)];
