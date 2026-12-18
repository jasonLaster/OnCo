import batch from "../paper-results-fulltext-pool449-w80-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 449 (wave 2026-12-w80), two open-access PubMed Central full texts read from JATS XML:
// - PMID 35849877 (PMC9463385; Ramarao-Milne et al., ESMO Open 2022): whole-genome sequencing of 726 tumours in ten
//   datasets, filtered by computer to imitate whole-exome and panel sequencing. The article has no tables, so every
//   row quotes prose. It compares what each sequencing method detects and tests no treatment, so all rows stay unbound
//   at paper level. The per-platform percentages sit in figures and supplementary spreadsheets and are not extracted.
// - PMID 39747503 (PMC11696119; Lee et al., Scientific Reports 2025): retrospective single-centre series of 60 women
//   (66 procedures) having Da Vinci SP single-port robot-assisted nipple-sparing mastectomy with immediate
//   reconstruction. It has no comparison group. Complications and recurrence are bound to the mastectomy-type slice as
//   single-arm rates under a robotic procedure of their own, so they do not read as evidence about conventional
//   nipple-sparing mastectomy. Operating times, hospital stay, conversion, margins and the adverse event table stay
//   unbound at paper level: no endpoint in the slice vocabulary matches them. The article mixes patient (60) and
//   procedure (66) denominators; rows whose printed percentage matches the other denominator carry a sourceConflict.
//   The p-values in Supplementary Table S1 come without effect sizes or event counts and are not extracted.

const population = { cancer: "breast-cancer", mastectomyType: ["nipple-sparing"] } as const satisfies Situation;
const procedure = (id: string) => ({ kind: "procedure" as const, id });

const designs = {
  robot: {
    slice: "mastectomy-type",
    population,
    intervention: [procedure("robotic-nipple-sparing-mastectomy"), procedure("immediate-reconstruction")],
    comparator: [],
    comparatorKind: "none",
    regimen: "Da Vinci SP single-port robot-assisted nipple-sparing mastectomy with immediate implant or autologous reconstruction",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "mastectomy-type": {
    cohorts: [
      {
        id: "p449-sp-nsm",
        n: 60,
        description:
          "Lee series: women with breast cancer who had Da Vinci SP single-port robot-assisted nipple-sparing mastectomy with immediate reconstruction at Asan Medical Center, Republic of Korea, between October 2020 and August 2021. Six had bilateral surgery. Women whose cancer directly invaded the nipple or skin were not eligible.",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const series = "In Lee and colleagues' single-centre series of women with breast cancer who had single-port robot-assisted nipple-sparing mastectomy with immediate reconstruction";

export const pool449 = definePool({
  pool: 449,
  results: batch,
  prefix: "p449-",
  additions,
  designs,
  limits: {
    harms: "The series is small and comes from one centre with experienced robotic surgeons, so it could miss uncommon harms and may not reflect results elsewhere. Complications were collected from medical records after the fact.",
    counting: "The article counts some results by patient and others by procedure, and its Discussion gives a different percentage and a different number of adverse events from its table. The series is small and comes from one centre with experienced robotic surgeons.",
    grading: "The article does not make clear whether this percentage counts patients or procedures, and two sentences in its Discussion disagree on how many needed surgical intervention. The series is small and comes from one centre.",
    recurrence: "The series is small, so a single recurrence gives a very imprecise rate. Women whose cancer directly invaded the nipple or skin were not eligible, and follow-up may be too short to see later recurrences.",
  },
  rules: {
    applicability: () => ({}),
    inference: () => "single-arm",
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    uncontrolled: {
      when: () => true,
      note: "This series had no comparison group, so it cannot show how robotic surgery compares with conventional nipple-sparing mastectomy. ",
    },
  },
  readings: [
    ["sp-intraoperative-ae", "robot", "adverse-event", "harms", `${series}, 0 of 60 patients (0%) had an intraoperative adverse event.`],
    ["sp-ae-1m", "robot", "adverse-event", "counting", `${series}, 12 of 60 patients had a postoperative adverse event within 1 month of surgery.`],
    ["sp-nac-necrosis", "robot", "adverse-event", "harms", `${series}, 5 of 60 patients had necrosis of the nipple-areolar complex within 1 month of surgery.`],
    ["sp-reoperation-1m", "robot", "adverse-event", "harms", `${series}, 3 of 60 patients (5.0%) had an unplanned reoperation within 1 month, for wound debridement (n = 1) or bleeding (n = 2).`],
    ["sp-grade3-ae", "robot", "adverse-event", "grading", `${series}, 7.6% had an adverse event of Clavien–Dindo grade III or higher.`],
    ["sp-recurrence", "robot", "local-recurrence", "recurrence", `${series}, 1 of 60 patients (1.7%) had a recurrence during the 36-month follow-up. It was a microinvasive carcinoma with Paget’s disease of the nipple, found 12 months after surgery.`],
  ],
});
