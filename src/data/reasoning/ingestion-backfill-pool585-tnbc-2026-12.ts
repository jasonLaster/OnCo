import batch from "../paper-results-fulltext-pool585-tnbc-2026-12.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const slice = "tnbc-residual";
const additions = {
  [slice]: {
    cohorts: [
      { id: "p585-santonja", description: "Santonja pooled response cohort", n: 125 },
      { id: "p585-typed", description: "Santonja tumours with adequate RNA", n: 119, containedIn: "p585-santonja" },
      { id: "p585-mdacc", description: "Masuda MD Anderson response cohort", n: 130 },
      { id: "p585-survival", description: "Masuda survival analysis excluding prior other cancers", containedIn: "p585-mdacc" },
      { id: "p585-paired", description: "Pan-Pacific residual disease with paired specimens", n: 64 },
    ],
    claims: [], bindings: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const response = "pathologic-complete-response";
const design = {
  slice, population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] },
  intervention: [{ kind: "strategy", id: "chemotherapy" }], comparator: [], comparatorKind: "none",
} as const;
const santonja = "Santonja’s triple-negative breast cancer cohort received chemotherapy before surgery.";
const masuda = "In Masuda’s MD Anderson cohort treated with neoadjuvant chemotherapy for triple-negative breast cancer,";
const strata = [
  ["bl1", "BL1", 11, 21], ["bl2", "BL2", 0, 8],
  ["m", "mesenchymal", 8, 26], ["im", "immunomodulatory", 8, 27],
  ["msl", "mesenchymal stem-like", 3, 13], ["lar", "luminal androgen receptor", 2, 20],
  ["uns", "unstable", 5, 15],
] as const;

// Changes in molecular classification and the exact distant metastasis-free survival
// endpoint have no matching outcome in this slice.
export const pool585 = definePool({
  pool: 585, results: batch, additions, designs: { chemo: design },
  limits: {
    spain: "The retrospective analysis pooled different regimens and small subtype groups. The overall subtype test found no clear association.",
    regimen: "The reported rates do not reconcile with the treatment totals. The pooled comparison cannot establish a benefit from adding carboplatin.",
    texas: "Some subtypes were small. The survival analysis found no clear association with subtype.",
  },
  rules: {
    kind: () => "rate",
    inference: r => r.groupBasis === "received-treatment" ? "observational-comparison" :
      r.kind === "comparison-test" ? "prognostic-association" : "observational-rate",
    uncontrolled: { when: () => true, note: "These are observational data." },
  },
  readings: [
    ["29899867-all", "chemo", response, "spain", `${santonja} At surgery, 46 of 125 patients had a pathological complete response.`],
    ["29899867-subtypes", "chemo", response, "spain", `${santonja} Pathological complete response ranged from 2 of 14 in the luminal androgen receptor group to 8 of 17 in the BL1 group (overall P = 0.5714).`],
    ["29899867-exclude-msl", "chemo", response, "spain", `${santonja} Excluding mesenchymal stem-like tumours, the test of subtype and pathological complete response gave P = 0.4539.`],
    ["29899867-lar", "chemo", response, "spain", `${santonja} Pathological complete response was 14.3% in the luminal androgen receptor group and 41.9% in other subtypes (P = 0.077).`],
    ["29899867-lar-no-msl", "chemo", response, "spain", `${santonja} Excluding mesenchymal stem-like tumours, pathological complete response was 14.3% in the luminal androgen receptor group and 42.7% in other subtypes (P = 0.046).`],
    ["29899867-regimen", "chemo", response, "regimen", `${santonja} The authors reported pathological complete response in 40.9% with carboplatin and 32.3% without it (P = 0.521), but the rates do not reconcile with the group sizes.`],
    ["29899867-standard", "chemo", response, "spain", `${santonja} Without carboplatin, the test of subtype and pathological complete response gave P = 0.556.`],
    ["29899867-platinum", "chemo", response, "spain", `${santonja} Among carboplatin recipients, pathological complete response was 80% for BL1 tumours and 23% for other subtypes (P = 0.027).`],
    ["23948975-all", "chemo", response, "texas", `${masuda} 37 of 130 patients had a pathological complete response.`],
    ...strata.map(([id, label, count, n]) => [`23948975-${id}`, "chemo", response, "texas", `${masuda} ${count} of ${n} patients in the ${label} group had a pathological complete response.`] as const),
    ["23948975-fisher", "chemo", response, "texas", `${masuda} Fisher’s test of subtype and pathological complete response gave P = 0.04379.`],
    ["23948975-adjusted", "chemo", response, "texas", `${masuda} the adjusted likelihood ratio test for subtype and pathological complete response gave P = 0.022.`],
    ["23948975-os", "chemo", "overall-survival", "texas", `${masuda} the test of association between subtype and overall survival from diagnosis gave P = 0.287.`],
  ],
});
