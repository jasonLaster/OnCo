import type { ClaimInput } from "@/lib/reasoning/argument";
import { HIGH, INTERMEDIATE } from "./situations";

// Trial-specific searches. Each returned PubMed abstract was read via Europe PMC.
// The studies use NCCN and Decipher risk groups, which cannot be assigned from CPG alone.
const on = "2026-12-11";
const searches = (protocol: string, nct: string, question: string, found: number, reading: string) => {
  const query = `"${protocol}" OR ${nct}`;
  return [
    { registry: "clinicaltrials.gov" as const, query: protocol, on, found: 1,
      url: `https://clinicaltrials.gov/api/v2/studies?query.term=${protocol}&countTotal=true`,
      reading: `${nct} is active, no longer recruiting and has no posted results. ${question}`, ongoingTrials: [nct] },
    { registry: "pubmed" as const, query, on, found, reading,
      url: `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}` },
  ];
};

export const absenceClaims: ClaimInput[] = [
  {
    id: "prostate-guidance-pending", kind: "absence", situation: INTERMEDIATE,
    statement: "The GUIDANCE searches found no distant metastasis result for omitting androgen deprivation with radiation in genomically lower-risk, unfavourable intermediate-risk disease.",
    searches: searches("NRG-GU010", "NCT05050084",
      "The de-intensification comparison tests radiation alone against radiation with 6 months of androgen deprivation for Decipher scores below 0.40.",
      1, "The only report evaluated contour quality assurance in the trial. It did not compare distant metastases."),
  },
  {
    id: "prostate-predict-rt-pending", kind: "absence", situation: HIGH,
    statement: "The PREDICT-RT searches found no metastasis-free survival result for shortening androgen deprivation from 24 to 12 months with radiation in clinically high-risk disease with a lower genomic score.",
    searches: searches("NRG-GU009", "NCT04513717",
      "The de-intensification comparison tests 12 versus 24 months in high-risk disease with Decipher scores at or below 0.85.",
      2, "PubMed matched the protocol name only. The hits concern brachytherapy planning and an observational cardiovascular comparison of systemic agents. Neither reports the randomised comparison."),
  },
  {
    id: "prostate-guidance-bridge", kind: "translation", situation: INTERMEDIATE,
    statement: "Applying the general short-course recommendation to a genomically favourable subgroup assumes the distant spread benefit persists there.",
    premises: ["prostate-adt", "prostate-short-adt-spread", "prostate-guidance-pending"],
    assumptions: [{
      id: "effect-carries-to-guidance-subgroup", kind: "effect-homogeneity",
      statement: "The effect in RTOG 0815 carries over to the subgroup selected by GUIDANCE despite different clinical and genomic entry criteria.",
      from: ["prostate-adt", "prostate-short-adt-spread"],
      bridges: ["prostateCpg"], carries: "relative-effect", failsTo: "no-effect",
      untestedPer: "prostate-guidance-pending",
    }],
  },
  {
    id: "prostate-duration-bridge", kind: "translation", situation: HIGH,
    statement: "The case for discussing longer suppression in high-risk disease draws on a trial of locally advanced disease with a different duration comparison from PREDICT-RT.",
    premises: ["prostate-extension", "prostate-long-adt", "prostate-predict-rt-pending"],
    assumptions: [{
      id: "duration-direction-extends-to-high-risk", kind: "effect-homogeneity",
      statement: "The direction of the duration effect extends to high-risk localised disease. The size of the effect and the shortest effective course remain uncertain.",
      from: ["prostate-long-adt"],
      bridges: ["prostateCpg"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "prostate-predict-rt-pending",
    }],
  },
];
