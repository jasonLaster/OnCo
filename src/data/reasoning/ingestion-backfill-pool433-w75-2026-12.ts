import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool433-w75-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";
import { RESIDUAL_WITHOUT_IO, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// Pool 433 (wave 2026-12-w75):
// - PMID 31919134 (Powles, Clin Cancer Res 2020, SWOG S0800 exomes): a biomarker study of stage II to III breast
//   cancer of mixed hormone-receptor status. It reports no triple-negative subgroup, so every result stays unbound.
// - PMID 36531080 (Toss, Front Oncol 2022): a single-centre retrospective cohort of triple-negative breast cancer
//   treated with neoadjuvant chemotherapy. The prognostic results are wired into tnbc-residual. Crude relapse
//   proportions and the overall pathological complete response rate stay unbound (no clock, mixed regimens).
// Source: NCBI PMC JATS for PMC7717064 and PMC9753128 through scripts/reasoning/fulltext-digest.ts.

const additions = {
  "tnbc-residual": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      {
        id: "p433-modena-tnbc-nact", n: 142,
        description: "Modena retrospective cohort of women with early or locally advanced triple-negative breast cancer treated with neoadjuvant chemotherapy, January 2008 to May 2020.",
      },
      {
        id: "p433-modena-tnbc-non-pcr", n: 79, containedIn: "p433-modena-tnbc-nact",
        description: "Modena cohort women with residual disease after neoadjuvant chemotherapy and known outcome, the population of the relapse analyses.",
      },
    ],
  },
};

const everyStage: Situation = { ...STAGE_II_III_TNBC, clinicalStage: ["I", "II", "III"] };
const residual: Situation = { ...RESIDUAL_WITHOUT_IO, clinicalStage: ["I", "II", "III"] };
const cohortRegimen = "Neoadjuvant chemotherapy, mostly anthracycline and taxane based, with some platinum-based regimens";

const designs = {
  response: {
    slice: "tnbc-residual", population: everyStage, intervention: [{ kind: "observation", id: "pathologic-complete-response" }],
    comparator: [{ kind: "observation", id: "residual-invasive-disease" }], comparatorKind: "observation",
    regimen: `Pathological complete response versus residual disease after ${cohortRegimen.toLowerCase()}`,
  },
  multifocal: {
    slice: "tnbc-residual", population: residual, intervention: [{ kind: "observation", id: "multifocal-disease" }],
    comparator: [{ kind: "observation", id: "unifocal-disease" }], comparatorKind: "observation",
    regimen: "Multifocal versus no multifocal disease before neoadjuvant chemotherapy, among women with residual disease",
  },
  rcb: {
    slice: "tnbc-residual", population: residual, intervention: [{ kind: "observation", id: "residual-cancer-burden-iii" }],
    comparator: [{ kind: "observation", id: "residual-cancer-burden-ii" }], comparatorKind: "observation",
    regimen: "Residual cancer burden class III versus class II at surgery after neoadjuvant chemotherapy",
  },
  germline: {
    slice: "tnbc-residual", population: residual, intervention: [{ kind: "observation", id: "germline-genetic-variant" }],
    comparator: [{ kind: "observation", id: "no-germline-genetic-variant" }], comparatorKind: "observation",
    regimen: "Any germline genetic variant versus none among women with residual disease",
  },
  her2low: {
    slice: "tnbc-residual", population: residual, intervention: [{ kind: "observation", id: "her2-low" }],
    comparator: [{ kind: "observation", id: "not-her2-low" }], comparatorKind: "observation",
    regimen: "HER2-low versus not HER2-low on the pre-treatment biopsy among women with residual disease",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  response:
    "This single-centre retrospective series grouped women by an outcome known only at surgery, while the survival clock started at diagnosis. Regimens and later treatment varied, so it cannot show that reaching a complete response caused longer survival.",
  multifocal:
    "This retrospective single-centre analysis had few relapses, so the interval is wide and few predictors could be fitted. Multifocality was judged on imaging before surgery and may travel with other features of the cancer, so it cannot show that multifocality itself causes relapse.",
  rcb:
    "This retrospective single-centre analysis had few relapses and compared only two residual cancer burden classes, so the interval is wide. The paper's own table prints inconsistent rows for this variable (recorded as a source conflict), and the figure here is the multivariable row that matches the text; the number of women in the class II versus III contrast is at most 73 and is not printed.",
  null:
    "This univariate comparison in a small retrospective series cannot rule out a real association. The interval allows both lower and higher risk, and it was not adjusted for other predictors.",
} as const;

const os: Endpoint = "overall-survival";
const efs: Endpoint = "event-free-survival";

export const pool433 = definePool({
  pool: 433, prefix: "p433-", results: batch, additions, designs, limits,
  readings: [
    [
      "modena-efs-5y", "response", efs, "response",
      "In the Toss retrospective Modena cohort of women with triple-negative breast cancer given neoadjuvant chemotherapy, estimated 5-year event-free survival was 90% for 62 women with a pathological complete response and 70% for 79 women without (p=0.008).",
    ],
    [
      "modena-os-5y", "response", os, "response",
      "In the Toss retrospective Modena cohort of women with triple-negative breast cancer given neoadjuvant chemotherapy, estimated 5-year overall survival was 95% for 62 women with a pathological complete response and 69% for 79 women without (p=0.003).",
    ],
    [
      "modena-multifocal-hr", "multifocal", efs, "multifocal",
      "Among women in the Toss retrospective Modena cohort who had residual disease after neoadjuvant chemotherapy for triple-negative breast cancer, multifocal disease carried a multivariable hazard ratio for relapse of 3.77 (95% CI 1.45 to 9.61) compared with no multifocal disease.",
    ],
    [
      "modena-rcb3-hr", "rcb", efs, "rcb",
      "Among women in the Toss retrospective Modena cohort who had residual disease after neoadjuvant chemotherapy for triple-negative breast cancer, residual cancer burden class III carried a multivariable hazard ratio for relapse of 3.04 (95% CI 1.09 to 9.9) compared with class II.",
    ],
    [
      "modena-germline-hr", "germline", efs, "null",
      "Among women in the Toss retrospective Modena cohort who had residual disease after neoadjuvant chemotherapy for triple-negative breast cancer, the univariate hazard ratio for relapse with any germline genetic mutation was 0.9 (95% CI 0.6 to 1.6), which crosses no effect.",
    ],
    [
      "modena-her2low-hr", "her2low", efs, "null",
      "Among women in the Toss retrospective Modena cohort who had residual disease after neoadjuvant chemotherapy for triple-negative breast cancer, the univariate hazard ratio for relapse with HER2-low tumours was 0.7 (95% CI 0.4 to 1.1), which crosses no effect.",
    ],
  ],
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = { confounded: limit };
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: () => "prognosis",
    inference: () => "prognostic-association",
  },
});
