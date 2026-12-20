import batch from "../paper-results-fulltext-pool609-breast-2026-12-20.json";
import { definePool } from "./ingestion-pool";

// The graph has no endpoint for RCB 0/I or receptor conversion. Keep those
// results on the papers so minimal residual disease never counts as pCR.
const slice = "breast-survivorship";
const incision = {
  slice, population: { cancer: "breast-cancer" },
  intervention: [{ kind: "observation", id: "periareolar-or-radial-incision" }],
  comparator: [{ kind: "observation", id: "inframammary-incision" }],
  comparatorKind: "observation",
} as const;
const limit = "Surgeons chose the incision partly by tumour location and breast shape. The study excluded patients who lost the nipple and areola to necrosis.";
export const pool609 = definePool({
  pool: 609, results: batch,
  additions: { [slice]: {
    cohorts: [
      { id: "p609-41075163", description: "TBCRC-030 paired biopsy scores", n: 121 },
      { id: "p609-39806741", description: "Kook nipple sensation cohort", n: 97 },
      { id: "p609-39912409", description: "Saint-Luc response cohort", n: 100 },
      { id: "p609-41590326", description: "Tianjin paired specimens with residual disease", n: 508 },
    ], bindings: [], claims: [], defeaters: [],
  } },
  designs: { incision },
  readings: [
    ["39806741-loss", "incision", "adverse-event", limit, "Two to four years after nipple-sparing mastectomy with immediate reconstruction, 62.5% of patients with a periareolar or radial incision and 36.9% with an incision under the breast had sensory loss on pin-prick testing."],
    ["39806741-incision", "incision", "adverse-event", limit, "After nipple-sparing mastectomy with immediate reconstruction, the adjusted odds ratio for sensory loss with a periareolar or radial incision versus an incision under the breast was 2.70 (95% confidence interval 1.03 to 7.09). The text gives an interval in the reverse direction."],
    ["39806741-complications", "incision", "adverse-event", limit, "After nipple-sparing mastectomy with immediate reconstruction, 9 of 32 patients with a radial or periareolar incision and 7 of 65 with an incision under the breast had a complication. The reported test does not match these counts."],
    ["39806741-infection", "incision", "adverse-event", limit, "After nipple-sparing mastectomy with immediate reconstruction, infection occurred in 3 of 32 patients with a radial or periareolar incision and 0 of 65 with an incision under the breast."],
    ["39806741-skin", "incision", "adverse-event", limit, "After nipple-sparing mastectomy with immediate reconstruction, skin necrosis occurred in 4 of 32 patients with a radial or periareolar incision and 0 of 65 with an incision under the breast."],
    ["39806741-nipple", "incision", "adverse-event", limit, "After nipple-sparing mastectomy with immediate reconstruction, nipple necrosis occurred in 2 of 32 patients with a radial or periareolar incision and 7 of 65 with an incision under the breast."],
  ],
  rules: {
    kind: () => "safety", inference: () => "observational-comparison",
    uncontrolled: { when: () => true, note: "The study did not randomly assign incisions." },
  },
});
