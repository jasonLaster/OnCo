import type { Situation } from "@/lib/reasoning/situation";

export const cll: Situation = { cancer: "cll" };
export const first: Situation = { ...cll, cllLine: ["first-line"] };
export const relapsed: Situation = { ...cll, cllLine: ["relapsed-refractory"] };

// CLL14 enrolled people with coexisting conditions (a high Cumulative Illness Rating Scale score or reduced creatinine
// clearance), and its patients included those with TP53 deletion or mutation and unmutated IGHV. ELEVATE-TN enrolled
// people aged 65 or older, or younger with the same two criteria, and included del(17p).
export const olderFirst: Situation = { ...first, cllFitness: ["older-or-comorbid"] };
export const olderTp53First: Situation = { ...olderFirst, cllTp53Status: ["del17p-or-tp53-mutated"] };
export const olderUnmutatedFirst: Situation = { ...olderFirst, cllIghvStatus: ["unmutated"] };

// GLOW and SEQUOIA's randomised groups excluded deletion 17p and, in GLOW, TP53 mutation.
export const olderIntactFirst: Situation = { ...olderFirst, cllTp53Status: ["intact"] };
export const olderIntactMutatedFirst: Situation = { ...olderIntactFirst, cllIghvStatus: ["mutated"] };
export const olderIntactUnmutatedFirst: Situation = { ...olderIntactFirst, cllIghvStatus: ["unmutated"] };

// CLL13 enrolled fit patients and excluded TP53 aberrations. FLAIR enrolled fit patients; its abstract states no TP53
// criterion, so that dimension stays open here and a defeater records the gap.
export const fitIntactFirst: Situation = { ...first, cllFitness: ["fit-for-chemoimmunotherapy"], cllTp53Status: ["intact"] };
export const fitFirst: Situation = { ...first, cllFitness: ["fit-for-chemoimmunotherapy"] };

// CLL17 enrolled previously untreated patients; the registry text shows no TP53 or fitness exclusion.
export const anyFirst: Situation = first;

// SEQUOIA's separate group of people with deletion 17p, and the pooled TP53 analysis across SEQUOIA and ALPINE.
export const olderTp53FirstSequoia: Situation = olderTp53First;

// ALPINE and ELEVATE-RR excluded a prior BTK inhibitor. A prior venetoclax course was not an exclusion in ALPINE.
export const relapsedBtkNaive: Situation = { ...relapsed, cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"] };
export const relapsedBtkNaiveTp53: Situation = { ...relapsedBtkNaive, cllTp53Status: ["del17p-or-tp53-mutated"] };
// ELEVATE-RR enrolled only central del(17p) or del(11q), so its TP53 group is narrower than any one dimension here;
// a scope defeater records it.
export const relapsedBtkNaiveElevate: Situation = relapsedBtkNaive;

// MURANO and BRUIN CLL-322 excluded prior venetoclax. MURANO's registry text does not exclude a prior BTK inhibitor.
export const relapsedVenetoclaxNaive: Situation = { ...relapsed, cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed"] };
export const relapsedVenetoclaxNaiveTp53: Situation = { ...relapsedVenetoclaxNaive, cllTp53Status: ["del17p-or-tp53-mutated"] };

// Decision situations, written for the situation a person is in rather than a trial.
export const postBtk: Situation = { ...relapsed, cllPriorTargeted: ["btk-inhibitor-exposed"] };
export const postVenetoclax: Situation = { ...relapsed, cllPriorTargeted: ["venetoclax-exposed"] };
export const relapsedNaive: Situation = { ...relapsed, cllPriorTargeted: ["targeted-therapy-naive"] };
