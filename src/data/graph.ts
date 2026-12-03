import rawA500 from './pillar-1a-acctg500-financial.json';
import rawA501 from './pillar-1b-acctg501-managerial.json';
import rawP2 from './pillar-2-fin502-entre557-entre542.json';
import rawP3 from './pillar-3-econ-mgmt502-ops-qmeth.json';
import rawP4 from './pillar-4-entre-pm-mikesell.json';
import rawP5 from './pillar-5-mktg-leadership-governance.json';
import rawM8 from './pillar-m8-gap-pack.json';
import rawM9 from './pillar-m9-forensic-pack.json';
import { COURSES, PILLARS } from './catalog';
import { checkGraphIntegrity, parseConcepts, type ConceptNode } from '../schema/knowledgeGraph';

/** All validated concept nodes. Parsing throws at load time if the JSON breaks a rule. */
export const CONCEPTS: readonly ConceptNode[] = [
  ...parseConcepts(rawA500),
  ...parseConcepts(rawA501),
  ...parseConcepts(rawP2),
  ...parseConcepts(rawP3),
  ...parseConcepts(rawP4),
  ...parseConcepts(rawP5),
  // Wave M8 gap pack (M-601): five concepts filling the KB GAPs raised by Inflection.
  ...parseConcepts(rawM8),
  // Wave M9 forensic accounting and ethics gap pack (M-701): two ACCTG 500 concepts for Inflection's Forensic Bench.
  ...parseConcepts(rawM9),
];

export const INTEGRITY = checkGraphIntegrity(CONCEPTS, COURSES, PILLARS);

export function conceptById(id: string): ConceptNode | undefined {
  return CONCEPTS.find((c) => c.id === id);
}

export function conceptsForCourse(courseCode: string): ConceptNode[] {
  return CONCEPTS.filter((c) => c.courseCode === courseCode);
}

export const ALL_TAGS: readonly string[] = Array.from(new Set(CONCEPTS.flatMap((c) => c.tags))).sort();
