import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import rawGymM8 from '../data/case-gym-drills-m8.json';
import { DRILLS } from '../data/caseGym';
import { CONCEPTS, INTEGRITY, conceptById } from '../data/graph';
import { INFLECTION_DRILLS } from '../data/inflectionDrills';
import { BROWSE_TREE, MAP_THREADS } from '../data/mapLayout';

/** The five KB GAP concepts raised by Inflection and added in Wave M8 (M-601), with their course. */
const GAP_PACK: ReadonlyArray<readonly [string, string]> = [
  ['m502-08-corporate-venturing-resource-allocation', 'MGMT 502'],
  ['m510-03-managing-up-executive-sponsorship', 'MGMT 510 / B CMU 501'],
  ['mk554-06-product-portfolio-kill-criteria', 'MKTG 554'],
  ['e510-05-platform-cold-start-developer-ecosystems', 'ENTRE 510'],
  ['qm501-02-decision-quality-vs-outcome', 'QMETH 501'],
];
const GAP_IDS = new Set(GAP_PACK.map(([id]) => id));
/** Wave M9 (M-701) concepts, added after this pack; excluded where a check pins the 104-concept Wave M8 set. */
const M9_IDS = new Set(['a500-16-forensic-distress-manipulation-scores', 'a500-17-earnings-management-incentive-kink']);
const M8_SET = CONCEPTS.filter((c) => !M9_IDS.has(c.id));

/**
 * Inflection's concept-set hash: sha256 over ASCII-sorted "id|pillarId|courseCode\n" lines, the same algorithm as
 * src/test/governance.test.ts in sjonnala/inflection. Inflection re-pins to this value when it adopts the 104-concept tree.
 */
function conceptSetHash(concepts: readonly { id: string; pillarId: string; courseCode: string }[]): string {
  const lines = concepts.map((c) => `${c.id}|${c.pillarId}|${c.courseCode}\n`).sort();
  return `sha256:${createHash('sha256').update(lines.join(''), 'utf8').digest('hex')}`;
}
const HASH_99_AT_E34ABD5 = 'sha256:32c0b82ac5da7443b879ff167bd4bf05d7404d2b21398e1e39a401b7053ec3b3';
const HASH_104_WAVE_M8 = 'sha256:5a2c7b0da3ef664f566888c75ab27e8c90fa4271ec271842f04db590eb458b47';

describe('Wave M8 gap pack (M-601)', () => {
  it('adds all 5 KB GAP concepts on the expected courses, for 104 in the Wave M8 set (106 after Wave M9), with a clean graph', () => {
    for (const [id, course] of GAP_PACK) expect(conceptById(id)?.courseCode, id).toBe(course);
    expect(M8_SET).toHaveLength(104);
    expect(CONCEPTS).toHaveLength(106);
    expect(INTEGRITY.errors).toEqual([]);
  });

  it('pins the 104-concept set hash and keeps the 99-concept hash for the original set', () => {
    expect(conceptSetHash(M8_SET)).toBe(HASH_104_WAVE_M8);
    expect(conceptSetHash(M8_SET.filter((c) => !GAP_IDS.has(c.id)))).toBe(HASH_99_AT_E34ABD5);
  });

  it('fills all 8 lenses, carries a formula and keeps Personal connection concrete', () => {
    for (const [id] of GAP_PACK) {
      const c = conceptById(id);
      expect(Object.values(c?.lenses ?? {}).filter((v) => v !== null), id).toHaveLength(8);
      expect(c?.pareto20_80.formulas.length ?? 0, id).toBeGreaterThanOrEqual(1);
      expect(c?.lenses.personalConnection ?? '', id).toMatch(/Cisco|NVIDIA|hyperscaler|enterprise|PranaScan/);
    }
  });

  it('threads each new concept to at least 2 earlier concepts and draws those threads on the map', () => {
    for (const [id] of GAP_PACK) {
      const c = conceptById(id);
      const earlier = c?.threadsToPull.filter((t) => !GAP_IDS.has(t.targetId) && conceptById(t.targetId) !== undefined) ?? [];
      expect(earlier.length, id).toBeGreaterThanOrEqual(2);
      expect(MAP_THREADS.some((t) => t.sourceId === id), id).toBe(true);
    }
  });

  it('cites at least 3 tagged sources each, at least one from a Foster course, and marks public-record claims', () => {
    for (const [id] of GAP_PACK) {
      const sources = conceptById(id)?.sources ?? [];
      expect(sources.length, id).toBeGreaterThanOrEqual(3);
      expect(sources.some((s) => s.startsWith('[Foster: ')), id).toBe(true);
      for (const s of sources.filter((x) => x.startsWith('[Real 10-K / Case]'))) expect(s, id).toMatch(/verify before reuse/);
    }
  });

  it('gives each new concept exactly one 3-minute drill on its own course, with an m601- slug', () => {
    expect((rawGymM8 as { drillCount: number }).drillCount).toBe(GAP_PACK.length);
    for (const [id, course] of GAP_PACK) {
      const drills = DRILLS.filter((d) => d.relatedConceptId === id);
      expect(drills, id).toHaveLength(1);
      expect(drills[0]?.courseCode, id).toBe(course);
      expect(drills[0]?.sourceConceptSlug.startsWith('m601-'), id).toBe(true);
    }
    expect(DRILLS).toHaveLength(66);
    expect(DRILLS.length + INFLECTION_DRILLS.length).toBe(68);
  });

  it('lists all 5 new concepts in the browse sidebar', () => {
    const listed = BROWSE_TREE.flatMap((p) => p.courses.flatMap((c) => c.concepts.map((k) => k.id)));
    expect(listed).toHaveLength(106);
    for (const [id] of GAP_PACK) expect(listed, id).toContain(id);
  });

  it('capitalizes the two Inflection starter-drill questions', () => {
    const questions = INFLECTION_DRILLS.map((d) => d.question);
    expect(questions.some((q) => q.startsWith('Facing App Store opens'))).toBe(true);
    expect(questions.some((q) => q.startsWith('Facing H1 2002'))).toBe(true);
    for (const q of questions) expect(q, q).not.toMatch(/^Facing [a-z]/);
  });
});
