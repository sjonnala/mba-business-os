import rawGym from './case-gym-drills.json';
import rawGymM8 from './case-gym-drills-m8.json';
import rawGymM9 from './case-gym-drills-m9.json';
import { parseDrills, type Drill } from '../lib/caseGym';

/**
 * The 66 Case Gym drills, validated at load time: the original 59-drill bank
 * (kept byte-for-byte), the 5 Wave M8 gap-pack drills (M-601) and the 2 Wave M9
 * forensic drills (M-701).
 */
export const DRILLS: readonly Drill[] = [...parseDrills(rawGym), ...parseDrills(rawGymM8), ...parseDrills(rawGymM9)];
