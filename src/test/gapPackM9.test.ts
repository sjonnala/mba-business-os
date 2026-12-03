import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import rawGym from '../data/case-gym-drills.json';
import rawGymM8 from '../data/case-gym-drills-m8.json';
import rawGymM9 from '../data/case-gym-drills-m9.json';
import { DRILLS } from '../data/caseGym';
import { CONCEPTS, INTEGRITY, conceptById } from '../data/graph';
import { INFLECTION_DRILLS } from '../data/inflectionDrills';
import { BROWSE_TREE, MAP_THREADS } from '../data/mapLayout';

/** The two ACCTG 500 forensic concepts added in Wave M9 (M-701) for Inflection's Forensic Bench. */
const FORENSIC_PACK = ['a500-16-forensic-distress-manipulation-scores', 'a500-17-earnings-management-incentive-kink'] as const;
const PACK_IDS = new Set<string>(FORENSIC_PACK);

/** The resolving threads the M-701 spec asks each concept to carry. */
const REQUIRED_THREADS: Record<(typeof FORENSIC_PACK)[number], readonly string[]> = {
  'a500-16-forensic-distress-manipulation-scores': [
    'a500-12-ratios-dupont',
    'a500-11-earnings-quality',
    'a500-04-balance-sheet-working-capital',
    'a500-09-debt-leases-leverage',
  ],
  'a500-17-earnings-management-incentive-kink': [
    'a500-11-earnings-quality',
    'm504-02-incentives-ethical-breakdowns',
    'm504-03-psychology-ethical-decisions-ai-bias',
    'a500-02-accrual-revenue-recognition',
  ],
};

/** Same algorithm as gapPackM8.test.ts and sjonnala/inflection governance.test.ts. */
function conceptSetHash(concepts: readonly { id: string; pillarId: string; courseCode: string }[]): string {
  const lines = concepts.map((c) => `${c.id}|${c.pillarId}|${c.courseCode}\n`).sort();
  return `sha256:${createHash('sha256').update(lines.join(''), 'utf8').digest('hex')}`;
}
const HASH_104_WAVE_M8 = 'sha256:5a2c7b0da3ef664f566888c75ab27e8c90fa4271ec271842f04db590eb458b47';
const HASH_106_WAVE_M9 = 'sha256:7009691036c5da76a356ecdfad7b53ce173c3bc73bbcb51f87543f56a7259904';

describe('Wave M9 forensic accounting and ethics gap pack (M-701)', () => {
  it('adds both concepts on ACCTG 500 (Pillar 1), for 106 in total, with a clean graph', () => {
    for (const id of FORENSIC_PACK) {
      expect(conceptById(id)?.courseCode, id).toBe('ACCTG 500');
      expect(conceptById(id)?.pillarId, id).toBe('P1');
    }
    expect(CONCEPTS).toHaveLength(106);
    expect(INTEGRITY.errors).toEqual([]);
  });

  it('pins the 106-concept set hash and keeps the 104-concept Wave M8 hash for the earlier set', () => {
    expect(conceptSetHash(CONCEPTS)).toBe(HASH_106_WAVE_M9);
    expect(conceptSetHash(CONCEPTS.filter((c) => !PACK_IDS.has(c.id)))).toBe(HASH_104_WAVE_M8);
  });

  it('fills all 8 lenses and keeps Personal connection concrete', () => {
    for (const id of FORENSIC_PACK) {
      const c = conceptById(id);
      expect(Object.values(c?.lenses ?? {}).filter((v) => v !== null), id).toHaveLength(8);
      expect(c?.lenses.personalConnection ?? '', id).toMatch(/Cisco|NVIDIA|hyperscaler|enterprise|PranaScan/);
    }
  });

  it('carries the explicit Altman Z, Piotroski F and Beneish M formulas, the -1.78 cutoff and scale invariance', () => {
    const c = conceptById('a500-16-forensic-distress-manipulation-scores');
    const formulas = (c?.pareto20_80.formulas ?? []).map((f) => `${f.name} ${f.expression}`).join('\n');
    expect(formulas).toMatch(/Altman Z/);
    expect(formulas).toMatch(/1\.2.*1\.4.*3\.3.*0\.6.*1\.0/);
    expect(formulas).toMatch(/Piotroski F/);
    expect(formulas).toMatch(/Beneish M/);
    expect(formulas).toMatch(/−1\.78/);
    expect(formulas).toMatch(/constant k/);
    expect(c?.realityCheck.join(' ') ?? '').toMatch(/never give mechanical answers/);
  });

  it('covers real versus accrual management, reversals, the 78% survey and the debated zero-threshold kink', () => {
    const c = conceptById('a500-17-earnings-management-incentive-kink');
    const text = [c?.pareto20_80.summary, ...(c?.pareto20_80.keyPoints ?? []), ...(c?.pareto20_80.formulas ?? []).map((f) => f.expression)].join('\n');
    for (const needle of [/real earnings management/i, /reverse/i, /78%/, /Graham, Harvey and Rajgopal/, /Burgstahler and Dichev/, /Dechow, Richardson and Tuna/, /Sarbanes-Oxley/]) {
      expect(text).toMatch(needle);
    }
  });

  it('carries every resolving thread the spec names and draws those threads on the map', () => {
    for (const id of FORENSIC_PACK) {
      const c = conceptById(id);
      const targets = c?.threadsToPull.map((t) => t.targetId) ?? [];
      for (const t of REQUIRED_THREADS[id]) {
        expect(targets, `${id} -> ${t}`).toContain(t);
        expect(conceptById(t), t).toBeDefined();
      }
      expect(targets.filter((t) => !PACK_IDS.has(t)).length, id).toBeGreaterThanOrEqual(3);
      expect(MAP_THREADS.some((t) => t.sourceId === id), id).toBe(true);
    }
  });

  it('cites at least 3 tagged sources each, at least one from Foster ACCTG 500, and marks unverified claims', () => {
    for (const id of FORENSIC_PACK) {
      const sources = conceptById(id)?.sources ?? [];
      expect(sources.length, id).toBeGreaterThanOrEqual(3);
      expect(sources.some((s) => s.startsWith('[Foster: ACCTG 500] ')), id).toBe(true);
      for (const s of sources.filter((x) => x.startsWith('[Real 10-K / Case]'))) expect(s, id).toMatch(/verify before reuse/);
    }
  });

  it('gives each new concept exactly one 3-minute ACCTG 500 drill with an m701- slug, for 66 MBA drills and 68 in all', () => {
    expect((rawGymM9 as { drillCount: number }).drillCount).toBe(FORENSIC_PACK.length);
    for (const id of FORENSIC_PACK) {
      const drills = DRILLS.filter((d) => d.relatedConceptId === id);
      expect(drills, id).toHaveLength(1);
      expect(drills[0]?.courseCode, id).toBe('ACCTG 500');
      expect(drills[0]?.sourceConceptSlug.startsWith('m701-'), id).toBe(true);
    }
    expect(DRILLS).toHaveLength(66);
    expect(DRILLS.length + INFLECTION_DRILLS.length).toBe(68);
  });

  it('keeps the earlier drill files and Inflection drills unchanged in count and order', () => {
    expect((rawGym as { drills: unknown[] }).drills).toHaveLength(59);
    expect((rawGymM8 as { drills: unknown[] }).drills).toHaveLength(5);
    expect(DRILLS.slice(0, 64).map((d) => d.id)).toEqual([
      ...(rawGym as { drills: { id: string }[] }).drills.map((d) => d.id),
      ...(rawGymM8 as { drills: { id: string }[] }).drills.map((d) => d.id),
    ]);
    expect(INFLECTION_DRILLS.map((d) => d.id)).toEqual(['gym-gs-reader-01', 'gym-gs-amazon-01']);
  });

  it('lists both new concepts in the browse sidebar under ACCTG 500', () => {
    const acctg = BROWSE_TREE.flatMap((p) => p.courses).find((c) => c.course.code === 'ACCTG 500');
    const ids = acctg?.concepts.map((k) => k.id) ?? [];
    expect(ids).toHaveLength(17);
    for (const id of FORENSIC_PACK) expect(ids, id).toContain(id);
  });
});
