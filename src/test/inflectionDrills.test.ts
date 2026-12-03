import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import rawInflection from '../data/inflection-drills.json';
import { CaseGym } from '../components/CaseGym';
import { DRILLS } from '../data/caseGym';
import { conceptById } from '../data/graph';
import { INFLECTION_DRILLS } from '../data/inflectionDrills';
import { drillsForSource, intervalLabel, isInflectionDrill, previewIntervals } from '../lib/caseGym';

const DATA = join(process.cwd(), 'src', 'data');
const sha256 = (file: string) => createHash('sha256').update(readFileSync(join(DATA, file))).digest('hex');

describe('Handoff Request 1: Inflection starter drills', () => {
  const file = rawInflection as { schemaVersion: number; source: string; title: string; drillCount: number; minutesPerDrill: number; notes: string[] };

  it('uses the shared drill-file wrapper with the Inflection source', () => {
    expect(file.source).toBe('Inflection (Executive Backtesting Simulator)');
    expect(file.schemaVersion).toBe(1);
    expect(file.title.trim()).not.toBe('');
    expect(file.minutesPerDrill).toBeGreaterThan(0);
    expect(file.notes.length).toBeGreaterThan(0);
    expect(file.drillCount).toBe(INFLECTION_DRILLS.length);
  });

  it('seeds exactly the two verified starter drills', () => {
    expect(INFLECTION_DRILLS.map((d) => d.id)).toEqual(['gym-gs-reader-01', 'gym-gs-amazon-01']);
  });

  it('has unique gym-gs- ids that never collide with the 59-drill bank', () => {
    const ids = INFLECTION_DRILLS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^gym-gs-[a-z0-9]+-\d{2}$/);
    const bank = new Set(DRILLS.map((d) => d.id));
    for (const id of ids) expect(bank.has(id), id).toBe(false);
    expect(DRILLS.every((d) => !isInflectionDrill(d))).toBe(true);
    expect(INFLECTION_DRILLS.every((d) => isInflectionDrill(d))).toBe(true);
  });

  it('resolves every relatedConceptId to a real concept on the same pillar and course', () => {
    for (const d of INFLECTION_DRILLS) {
      const c = conceptById(d.relatedConceptId);
      expect(c, d.id).toBeDefined();
      expect(c?.pillarId, d.id).toBe(d.pillarId);
      expect(c?.courseCode, d.id).toBe(d.courseCode);
    }
    expect(INFLECTION_DRILLS.map((d) => [d.relatedConceptId, d.pillarId, d.courseCode])).toEqual([
      ['a501-07-transfer-pricing', 'P1', 'ACCTG 501'],
      ['a500-04-balance-sheet-working-capital', 'P1', 'ACCTG 500'],
    ]);
  });

  it('has no empty fields', () => {
    for (const d of INFLECTION_DRILLS) {
      for (const [k, v] of Object.entries(d)) expect(typeof v === 'string' && v.trim() !== '', `${d.id}.${k}`).toBe(true);
    }
  });
});

describe('Pinned data stays untouched (M-501 guard)', () => {
  it('keeps the 59-drill bank byte-identical to main at e34abd5', () => {
    // Waves M8 and M9 add their drills in case-gym-drills-m8.json and case-gym-drills-m9.json, so the original bank file never changes.
    expect(DRILLS.filter((d) => !/^m[67]01-/.test(d.sourceConceptSlug))).toHaveLength(59);
    expect(sha256('case-gym-drills.json')).toBe('4481cc3775a9a31323be9542381ffd916f6cb54a9c89ae6500f5d90b0274063c');
  });

  it('keeps all six pillar files byte-identical to main at e34abd5', () => {
    expect({
      p1a: sha256('pillar-1a-acctg500-financial.json'),
      p1b: sha256('pillar-1b-acctg501-managerial.json'),
      p2: sha256('pillar-2-fin502-entre557-entre542.json'),
      p3: sha256('pillar-3-econ-mgmt502-ops-qmeth.json'),
      p4: sha256('pillar-4-entre-pm-mikesell.json'),
      p5: sha256('pillar-5-mktg-leadership-governance.json'),
    }).toEqual({
      p1a: 'bd245c56aba3895f37da6c4b80b25c1f324717145dded3a6c506b40f561fbe7c',
      p1b: '3746f5b2dbff9f5eff5cdf4f4d028ac447b62a170cc00e4123a821ab95ad93bd',
      p2: '70f071c31c149fc1d7b65fc9bd82aad3ddc5d87b1ff3a2e709cd1e6f1db8f934',
      p3: '774a543c875a1b708cf0d344c62d3cb36b39943bb17aaa98d93eb98af22fe80b',
      p4: '3e8768d6192d43c881a5eee039a702ce322673b3ff39b12ad740e3739a6527a5',
      p5: '8e9e0ce6caa4a8cd36e0f9d6c24b977fc3c4f167ffcef582bae7a5a4be2a1e19',
    });
  });
});

describe('Case Gym source filter', () => {
  it('splits All, MBA Drill Bank and Inflection', () => {
    expect(drillsForSource(DRILLS, INFLECTION_DRILLS, 'all')).toHaveLength(68);
    expect(drillsForSource(DRILLS, INFLECTION_DRILLS, 'bank')).toHaveLength(66);
    expect(drillsForSource(DRILLS, INFLECTION_DRILLS, 'inflection').map((d) => d.id)).toEqual(['gym-gs-reader-01', 'gym-gs-amazon-01']);
  });

  it('renders the three source buttons with their counts', () => {
    const html = renderToString(createElement(CaseGym, { drills: DRILLS, inflectionDrills: INFLECTION_DRILLS, progress: {}, onGrade: () => {}, onOpenConcept: () => {}, now: 0 }));
    expect(html).toContain('aria-label="Drill source"');
    for (const [src, label, n] of [['all', 'All', 68], ['bank', 'MBA Drill Bank', 66], ['inflection', 'Inflection', 2]] as const) {
      expect(html).toMatch(new RegExp(`data-source="${src}"[^>]*>${label}<span class="seg-count">${n}</span>`));
    }
    expect(html).toContain('role="progressbar"');
  });

  it('previews the next SM-2 interval for each grade', () => {
    expect(previewIntervals(undefined, 0)).toEqual({ again: 1, good: 1, easy: 2 });
    expect(intervalLabel(6)).toBe('6d');
    expect(intervalLabel(90)).toBe('3mo');
    expect(intervalLabel(730)).toBe('2.0y');
  });
});
