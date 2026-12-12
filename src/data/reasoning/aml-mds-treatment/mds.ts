import type { ClaimInput } from "@/lib/reasoning/argument";

// Transfusion independence is a supportive-care outcome, distinct from remission or survival.
// Preserve the two different endpoint definitions until the vocabulary has a specific endpoint for each.
export const mdsClaims: ClaimInput[] = [
  {
    id: "mds-aza-001-os", kind: "effect", situation: { cancer: "mds-higher-risk" },
    intervention: ["azacitidine"], comparator: [{ kind: "strategy", id: "preselected-conventional-care" }],
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    statement: "In higher-risk myelodysplastic syndromes, median survival was 24.5 months with azacitidine and 15.0 months with conventional care selected before randomisation. The hazard ratio for death was 0.58 (95% confidence interval 0.43 to 0.77).",
    evidence: [{ result: "mds-aza-001-os", direction: "supports", inference: "randomized-comparison" }],
  },
  {
    id: "mds-commands-transfusions", kind: "rate", situation: { cancer: "mds-lower-risk" },
    intervention: ["luspatercept"], comparator: ["epoetin-alfa"],
    statement: "In transfusion-dependent lower-risk disease without prior erythropoiesis-stimulating treatment, 60% with luspatercept and 35% with epoetin alfa went at least 12 weeks without red cell transfusions and met the haemoglobin rise threshold.",
    evidence: [
      { direction: "supports", inference: "rate-description", quote: { label: "COMMANDS, primary endpoint", checkedOn: "2026-12-11",
        url: "https://pubmed.ncbi.nlm.nih.gov/39038479/", text: "The primary endpoint was red blood cell transfusion independence lasting at least 12 weeks with a concurrent mean haemoglobin increase of at least 1·5 g/dL (weeks 1-24), evaluated in the intention-to-treat population." } },
      { direction: "supports", inference: "rate-description", quote: { label: "COMMANDS, primary analysis", checkedOn: "2026-12-11",
        url: "https://pubmed.ncbi.nlm.nih.gov/39038479/", text: "A significantly greater proportion of patients in the luspatercept group reached the primary endpoint (110 [60%] vs 63 [35%]; common risk difference on response rate 25·4% [95% CI 15·8-35·0]; p<0·0001)." } },
    ],
  },
  {
    id: "mds-medalist-transfusions", kind: "rate", situation: { cancer: "mds-lower-risk" },
    intervention: ["luspatercept"],
    statement: "In lower-risk disease with ring sideroblasts and regular transfusions, 38% with luspatercept and 13% with placebo went at least 8 weeks without transfusions.",
    evidence: [{ direction: "supports", inference: "rate-description", quote: { label: "MEDALIST, primary analysis", checkedOn: "2026-12-11",
      url: "https://pubmed.ncbi.nlm.nih.gov/31914241/", text: "Transfusion independence for 8 weeks or longer was observed in 38% of the patients in the luspatercept group, as compared with 13% of those in the placebo group (P<0.001)." } }],
  },
];
