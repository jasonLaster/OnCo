import batch from "../paper-results-fulltext-pool454-w81-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 454 (wave 2026-12-w81), two open-access PubMed Central full texts read from JATS XML:
// - PMID 40410638 (PMC12102034; Moon et al., Discover Oncology 2025): retrospective single-centre cohort of 1427 women
//   having nipple-sparing mastectomy with immediate reconstruction, 266 of them with the Da Vinci SP robot. Two
//   propensity-matched comparisons: tumour-to-nipple distance of 1 cm or less against more than 1 cm within robotic
//   surgery (Table 5), and robotic against conventional surgery among women with a distance of 1 cm or less (Table 6).
//   Overall and nipple-areolar complex complications are bound to the mastectomy-type slice as adverse events. The
//   women were not randomised, so every claim carries an open defeater. Subareolar margin results stay unbound at paper
//   level: the slice has a margin situation key but no margin endpoint. The "other complications" rows also stay
//   unbound; with no nipple-areolar complex complication in the robotic group they repeat the overall rows. Every
//   printed p-value was recomputed from the table counts and matches an uncorrected chi-square or a Fisher's exact test.
// - PMID 27495906 (PMC4975887; Li et al., Journal of Translational Medicine 2016): irreversible electroporation of the
//   breast in eight pigs and eight rabbits. It is an animal study, so nothing is bound to a human situation and all
//   rows stay at paper level. The article gives few counts; findings stated without a count ("no mass formation") are
//   recorded as qualitative observations, not as zero events.

const nippleSparing = { cancer: "breast-cancer", mastectomyType: ["nipple-sparing"] } as const satisfies Situation;
const close = { ...nippleSparing, tumourToNippleDistance: ["up-to-1cm"] } as const satisfies Situation;
const anyDistance = { ...nippleSparing, tumourToNippleDistance: ["up-to-1cm", "1-to-2cm", "over-2cm"] } as const satisfies Situation;
const procedure = (id: string) => ({ kind: "procedure" as const, id });
const robotic = [procedure("robotic-nipple-sparing-mastectomy"), procedure("immediate-reconstruction")];

const designs = {
  approach: {
    slice: "mastectomy-type",
    population: close,
    intervention: robotic,
    comparator: [procedure("nipple-sparing-mastectomy"), procedure("immediate-reconstruction")],
    comparatorKind: "active",
    regimen: "Da Vinci SP robotic nipple-sparing mastectomy against conventional nipple-sparing mastectomy, each with immediate implant or autologous reconstruction",
  },
  distance: {
    slice: "mastectomy-type",
    population: anyDistance,
    intervention: robotic,
    comparator: [],
    comparatorKind: "none",
    regimen: "Da Vinci SP robotic nipple-sparing mastectomy with immediate implant or autologous reconstruction",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "mastectomy-type": {
    cohorts: [
      {
        id: "p454-moon-nsm",
        n: 1427,
        description:
          "Moon cohort: women who had nipple-sparing mastectomy with immediate reconstruction at Asan Medical Center, Republic of Korea, between October 2020 and October 2023, after excluding incomplete data and synchronous distant metastases. 266 had robotic and 1161 conventional surgery.",
      },
      {
        id: "p454-moon-robotic",
        n: 266,
        containedIn: "p454-moon-nsm",
        description:
          "Moon cohort, robotic nipple-sparing mastectomy: 60 women with a tumour-to-nipple distance of 1 cm or less and 206 with a distance of more than 1 cm on preoperative imaging.",
      },
      {
        id: "p454-moon-robotic-matched",
        n: 120,
        containedIn: "p454-moon-robotic",
        description:
          "Moon cohort, robotic surgery after 1:1 propensity score matching by tumour-to-nipple distance: 60 women with a distance of 1 cm or less and 60 with a distance of more than 1 cm.",
      },
      {
        id: "p454-moon-close",
        n: 324,
        containedIn: "p454-moon-nsm",
        description:
          "Moon cohort, tumour-to-nipple distance of 1 cm or less: 60 women who had robotic and 264 who had conventional nipple-sparing mastectomy.",
      },
      {
        id: "p454-moon-close-matched",
        n: 106,
        containedIn: "p454-moon-close",
        description:
          "Moon cohort, tumour-to-nipple distance of 1 cm or less after 1:1 propensity score matching by type of surgery: 53 women who had robotic and 53 who had conventional nipple-sparing mastectomy.",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const byApproach = "In Moon and colleagues' single-centre series of women with breast cancer whose tumour lay 1 cm or less from the nipple and who had nipple-sparing mastectomy with immediate reconstruction";
const byDistance = "In Moon and colleagues' single-centre series of women with breast cancer who had robotic nipple-sparing mastectomy with immediate reconstruction";

export const pool454 = definePool({
  pool: 454,
  results: batch,
  prefix: "p454-",
  additions,
  designs,
  limits: {
    unmatched: "Before matching, the robotic and conventional groups differed in age, body mass index, menopausal status, stage, incision and method of reconstruction, so this difference may not be caused by the type of surgery. Complications were collected from medical records after the fact, at one centre.",
    matched: "After matching, the two groups still differed in the incision used and in the method of reconstruction, and each group was small, so a real difference could be missed. Complications were collected from medical records after the fact, at one centre.",
    nipple: "Nipple complications were rare, so the comparison is very imprecise. Conventional surgery more often used an incision around the areola. If cancer was found under the nipple during surgery the nipple was removed, and the article does not say whether those women were still counted here.",
    closeNipple: "Nipple complications were rare, so the comparison is very imprecise. It compares women by how close the tumour was to the nipple on imaging, not by a treatment they were given. If cancer was found under the nipple during surgery the nipple was removed, and the article does not say whether those women were still counted here.",
    spacing: "This compares women by how close the tumour was to the nipple on imaging, not by a treatment they were given. Few women had a tumour close to the nipple, so a real difference could be missed. Complications were collected from medical records after the fact, at one centre.",
  },
  rules: {
    applicability: () => ({}),
    inference: (_, c) => c.design.comparatorKind === "none" ? "prognostic-association" : "observational-comparison",
    kind: () => "safety",
    uncontrolled: {
      when: () => true,
      note: "The women were not assigned to these groups at random, so the groups may differ in ways that matching did not remove. ",
    },
  },
  readings: [
    ["approach-ae-unadj", "approach", "adverse-event", "unmatched", `${byApproach}, before matching, 16 of 60 who had robotic surgery and 31 of 264 who had conventional surgery had a complication in the month after surgery (P = 0.003).`],
    ["approach-ae-matched", "approach", "adverse-event", "matched", `${byApproach}, after propensity score matching, 14 of 53 who had robotic surgery and 7 of 53 who had conventional surgery had a complication in the month after surgery (P = 0.088).`],
    ["approach-nac-unadj", "approach", "adverse-event", "nipple", `${byApproach}, before matching, 0 of 60 who had robotic surgery and 7 of 264 who had conventional surgery had a complication of the nipple-areolar complex in the month after surgery (P = 0.356).`],
    ["approach-nac-matched", "approach", "adverse-event", "nipple", `${byApproach}, after propensity score matching, 0 of 53 who had robotic surgery and 0 of 53 who had conventional surgery had a complication of the nipple-areolar complex in the month after surgery.`],
    ["tnd-ae-unadj", "distance", "adverse-event", "spacing", `${byDistance}, before matching, 16 of 60 whose tumour lay 1 cm or less from the nipple and 43 of 206 whose tumour lay further away had a complication in the month after surgery (P = 0.342).`],
    ["tnd-ae-matched", "distance", "adverse-event", "spacing", `${byDistance}, after propensity score matching, 16 of 60 whose tumour lay 1 cm or less from the nipple and 13 of 60 whose tumour lay further away had a complication in the month after surgery (P = 0.522).`],
    ["tnd-nac-unadj", "distance", "adverse-event", "closeNipple", `${byDistance}, before matching, 0 of 60 whose tumour lay 1 cm or less from the nipple and 4 of 206 whose tumour lay further away had a complication of the nipple-areolar complex in the month after surgery (P = 0.578).`],
    ["tnd-nac-matched", "distance", "adverse-event", "closeNipple", `${byDistance}, after propensity score matching, 0 of 60 whose tumour lay 1 cm or less from the nipple and 3 of 60 whose tumour lay further away had a complication of the nipple-areolar complex in the month after surgery (P = 0.244).`],
  ],
});
