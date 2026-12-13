import batch from "../paper-results-fulltext-pool216-dipg-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC4654747 636056ac88697ed29757291c4f7ef15b92241c3bd8cfd1d378ff5fffac7105d1
// PMC9827115 ad20977a82345c6813a1f55525f4d1e38355068d852439e80b930df538dab490

const slice = "glioblastoma-mgmt";
const population = { cancer: "dipg-dmg" };
const designs = {
  histone: { slice, population, intervention: [] },
  imaging: { slice, population, intervention: [] },
  cells: { slice, population, intervention: ["scri-carb7h3"], comparatorKind: "none", regimen: "BrainChild-03 arm C, first dose regimen" },
} satisfies Record<string, PoolDesign>;

const limits = {
  histone: "This retrospective study grouped children by tumour mutation. It cannot show how much any treatment helped. The authors did not specify when they started the survival clock.",
  imaging: "Only children who had a scan near the end of life entered this analysis. The proportion may differ in the full biopsy cohort.",
  toxicity: "The preliminary report covers only the first three evaluable patients. The protocol allowed exceptions for some severe symptoms that resolved quickly.",
  symptoms: "The investigators counted symptoms they considered at least possibly related to infusion. This small early group cannot establish how often other patients would experience them.",
  monitoring: "The preliminary report covers only the first three evaluable patients. A complication could still occur in a larger group.",
  survival: "Follow-up differed and some patients entered after progression. This early observation cannot establish whether the infusions prolonged life.",
};

// Clinical improvement on stable or falling steroid doses is not an objective tumour response.
// The graph also lacks endpoints for symptoms of metastasis, tissue markers, successful
// manufacture (which does not imply infusion) and detection of cells in spinal fluid.
export const pool216 = definePool({
  pool: 216, results: batch, prefix: "p216-", designs, limits,
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        // Castel et al., Supplemental Figure S1 (401_2015_1478_MOESM1_ESM.pdf, page 1).
        { id: "p216-biopsy", n: 91, description: "Children with diffuse intrinsic pontine glioma biopsied at Necker Hospital" },
        { id: "p216-ihc", containedIn: "p216-biopsy", n: 62, description: "Diagnostic samples tested for H3K27 trimethylation" },
        { id: "p216-histone", containedIn: "p216-biopsy", n: 79, description: "Children with a mutation at lysine 27 of histone H3.1 or H3.3" },
        { id: "p216-os", containedIn: "p216-histone", n: 77, description: "Children with overall survival data by histone variant" },
        { id: "p216-rt", containedIn: "p216-histone", n: 67, description: "Children assessed for clinical response to radiotherapy" },
        { id: "p216-mri", containedIn: "p216-histone", n: 41, description: "Children with MRI in the last two months of life" },
        { id: "p216-relapse", containedIn: "p216-mri", n: 15, description: "Children with metastatic relapse in the late MRI group" },
        { id: "p216-cgh", containedIn: "p216-histone", n: 38, description: "Tumours with comparative genomic hybridisation data" },
        { id: "p216-atrx", containedIn: "p216-histone", description: "H3.3-mutated tumours assessed for ATRX expression" },
        // The later arm C report includes these patients. Its whole-arm estimates have different denominators.
        { id: "p216-bc", trial: "brainchild-03", containedIn: "p48-bc", n: 5, description: "Initial arm C enrollees with pontine glioma after radiation, assessed for cell manufacture" },
        { id: "p216-bc-eval", containedIn: ["p216-bc", "p48-bc-treated"], n: 3, description: "First evaluable patients on the initial arm C dose regimen, including two who enrolled after progression" },
      ],
    },
  },
  readings: [
    ["os", "histone", "overall-survival", "histone", "Among children with diffuse intrinsic pontine glioma, median survival was 15 months with an H3.1 mutation and 9.2 months with an H3.3 mutation."],
    ["relapse", "imaging", "distant-metastasis", "imaging", "Among 41 children with diffuse intrinsic pontine glioma who had an MRI in the last two months of life, 15 had a relapse with spread to other sites."],
    ["bc-dlt", "cells", "adverse-event", "toxicity", "None of the first three evaluable patients with pontine glioma had a dose-limiting toxicity after CAR T cell infusions."],
    ["bc-headache", "cells", "adverse-event", "symptoms", "All three evaluable patients with pontine glioma had headaches after CAR T cell infusions."],
    ["bc-nausea", "cells", "adverse-event", "symptoms", "All three evaluable patients with pontine glioma had nausea or vomiting after CAR T cell infusions."],
    ["bc-fever", "cells", "adverse-event", "symptoms", "All three evaluable patients with pontine glioma had fever after CAR T cell infusions."],
    ["bc-picu", "cells", "adverse-event", "monitoring", "None of the first three evaluable patients with pontine glioma needed paediatric intensive care during CAR T cell treatment."],
    ["bc-pressure", "cells", "adverse-event", "monitoring", "Scans showed no signs of raised pressure inside the skull in the first three evaluable patients with pontine glioma receiving CAR T cells."],
    ["bc-herniation", "cells", "adverse-event", "monitoring", "The team saw no clinical signs of brain herniation in the first three evaluable patients with pontine glioma receiving CAR T cells."],
    ["bc-surgery", "cells", "adverse-event", "monitoring", "None of the first three evaluable patients with pontine glioma needed emergency neurosurgery during CAR T cell treatment."],
    ["bc-alive", "cells", "overall-survival", "survival", "The first three evaluable patients with pontine glioma who received CAR T cells were alive at the early report, 20 to 36 months after diagnosis."],
  ],
  rules: {
    kind: (r, { design }) => design === designs.histone ? "prognosis" : r.endpointType === "safety" ? "safety" : "rate",
    inference: (r, { design }) => design === designs.histone ? "prognostic-association" : design === designs.imaging ? "observational-rate" : r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: (_, { design }) => design === designs.cells, note: "The trial had no control group. " },
  },
});
