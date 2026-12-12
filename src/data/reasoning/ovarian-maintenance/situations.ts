import type { Situation } from "@/lib/reasoning/situation";

// Stage groups here follow FIGO. All trials include tubal and primary peritoneal cancers.
export const advanced: Situation = { cancer: "ovarian", clinicalStage: ["III", "IV"] };
export const response: Situation = { ...advanced, ovarianGrade: ["high-grade"], platinumResponse: ["complete-or-partial"] };
export const germline: Situation = { ...response, germlineBrca: ["pathogenic-variant"] };
export const mutated: Situation = { ...response, tumourBrca: ["mutated"] };

// SOLO1 (PMID 36082969) accepted germline OR somatic BRCA mutations and excluded bevacizumab.
export const solo: Situation[] = [germline, mutated].map(s => ({ ...s, firstLineBevacizumab: ["not-given"] }));
export const afterBev: Situation = { ...response, firstLineBevacizumab: ["given"] };
export const withHrd = (s: Situation): Situation => ({ ...s, hrdStatus: ["hrd-positive"] });
export const withoutHrd = (s: Situation): Situation => ({ ...s, hrdStatus: ["hrd-negative"] });
export const wildType = (s: Situation): Situation => ({ ...withHrd(s), tumourBrca: ["wild-type"] });
export const withMutation = (s: Situation): Situation => ({ ...s, tumourBrca: ["mutated"] });

// PAOLA-1's assay calls a tumour HRD-positive when it has a BRCA mutation or a genomic instability score of 42 or
// more, so its BRCA-mutated group is inside HRD-positive and its HRD-negative group has no BRCA mutation.
export const paolaMutation = (s: Situation): Situation => withMutation(withHrd(s));
export const paolaNegative = (s: Situation): Situation => ({ ...withoutHrd(s), tumourBrca: ["wild-type"] });

// NCT02655016 excluded completely resected stage III disease after primary surgery.
// The stage IV branch has no surgical restriction.
export const prima = (s: Situation): Situation[] => [
  { ...s, clinicalStage: ["III"], ovarianSurgery: ["upfront-residual", "interval", "inoperable"] },
  { ...s, clinicalStage: ["IV"] },
];
