import batch from "../paper-results-fulltext-pool208-breast-2026-12.json";
import { pause, pregnancy } from "./breast-survivorship/bindings";
import { positive } from "./breast-survivorship/situations";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";
import { nipple, skin } from "./mastectomy-type/bindings";
import { breast } from "./mastectomy-type/situations";

// SHA-256 of cached JATS before parsing.
// PMC13501236 cedb609f12d37d4d94bc09736f259fa7816ec747bb0d79b93cd090e353b38aa1
// PMC5868722 e7f6fb24f1c1d737636d366dc56eb4266f2c1c3e625d9bdf1d29dbaa45ff6628
// The existing wave 11 distant recurrence claim now cites the five-year update.
// The two analyses starting during follow-up name their landmarks in assessment.
const interruption: PoolDesign = {
  slice: "breast-survivorship", population: positive, intervention: pause.intervention, comparator: [], comparatorKind: "none",
};
const surgery: PoolDesign = {
  slice: "mastectomy-type", population: breast, intervention: nipple, comparator: skin, comparatorKind: "active",
};
const designs = {
  pause: interruption,
  negative: { ...interruption, population: { ...positive, receptorStatus: ["hr-positive-her2-negative"] } },
  pregnancy: {
    ...interruption, intervention: pregnancy.intervention, comparator: pregnancy.comparator, comparatorKind: "observation",
    regimen: "Pregnancy during the endocrine therapy pause, modelled as a time-varying exposure",
  },
  landmark: {
    ...interruption, intervention: pregnancy.intervention, comparator: pregnancy.comparator, comparatorKind: "observation",
    regimen: "Pregnancy status at the eighteen-month landmark",
  },
  freezing: {
    ...interruption, intervention: [{ kind: "procedure", id: "ovarian-stimulation-and-cryopreservation" }],
    comparator: [{ kind: "observation", id: "no-pretrial-cryopreservation" }], comparatorKind: "observation",
    regimen: "Ovarian stimulation and egg or embryo freezing before enrolment",
  },
  stimulation: {
    ...interruption, intervention: [{ kind: "procedure", id: "ovarian-stimulation" }],
    comparator: [{ kind: "observation", id: "no-ovarian-stimulation" }], comparatorKind: "observation",
    regimen: "Ovarian stimulation during the trial, assessed at the two-year landmark",
  },
  skin: surgery,
  radical: { ...surgery, comparator: [{ kind: "procedure", id: "modified-radical-mastectomy" }] },
  other: {
    ...surgery, comparator: [{ kind: "procedure", id: "other-mastectomy", qualifier: "skin-sparing or modified radical" }],
    regimen: "Nipple preservation versus the other operations pooled by the review",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  external: "The comparison used women from other trials. This sensitivity analysis cannot show that the association differs by tumour type.",
  pregnancy: "Women who became pregnant may have differed in health and recurrence risk. Even after adjustment, the interval allows both lower and higher risk.",
  landmark: "Only women who remained free of disease through the landmark could enter this comparison. Pregnancy was not randomly assigned.",
  freezing: "The comparison was unadjusted. Age, fertility and treatment history could influence both the choice to freeze eggs or embryos and later outcomes.",
  stimulation: "Only women alive and still in follow-up at the landmark were included. Few used stimulation, and the estimates are uncertain.",
  conception: "Participants wanted a pregnancy and had already received endocrine therapy. These findings may not apply to everyone with early breast cancer.",
  timing: "This estimate accounts for cancer events, restarting endocrine therapy and ending attempts to become pregnant. It describes this selected group.",
  restart: "The count includes only participants with at least two years free of disease. It cannot show how many completed their planned course.",
  restartTime: "The report does not specify the starting point for this estimate. Cancer events and death could prevent restarting.",
  declined: "The denominator includes only women who had not restarted. Others in this group were pregnant, trying to conceive or breastfeeding.",
  birth: "This percentage applies only to women who became pregnant during the trial.",
  pregnancies: "Some women had more than one pregnancy. Some outcomes were still pending or unknown.",
  babies: "The study counted babies, including twins. These data alone cannot show whether earlier treatment affected the risk.",
  survival: "The larger cohort did not adjust for differences between groups. The review could not establish that preserving the nipple was as safe for survival.",
  local: "Tumour characteristics influenced the choice of surgery. Differences between groups could explain the apparent advantage despite adjustment.",
  complications: "Neither study adjusted for differences between groups. Their estimates varied substantially, so the pooled result is very uncertain.",
  necrosis: "Results varied between studies. The wide interval allows both less and substantially more tissue loss.",
  infection: "Neither study adjusted for patient selection. The interval allows both fewer and more infections.",
  implant: "The review gives more cases than patients in the cohort. These counts cannot establish the risk per person.",
  boneti: "This was one observational study. Follow-up was shorter after nipple preservation, which could affect the comparison.",
  stanec: "The cohort included preventive surgery as well as operations for cancer. The groups could differ in the reconstruction they received.",
  shi: "One small study compared different operations without random assignment. The results may reflect who received each operation.",
  appearance: "The groups also differed in reconstruction. This study cannot isolate the effect of keeping the nipple.",
};

export const pool208 = definePool({
  pool: 208, prefix: "p208-", complete: true, results: batch, designs, limits,
  additions: {
    "breast-survivorship": { claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p208-her", n: 382, containedIn: "bsurv-positive", description: "POSITIVE participants with HER2-negative disease." },
      { id: "p208-land", n: 456, containedIn: "bsurv-positive-fertility", description: "Disease-free at the pregnancy landmark. The reported pregnancy groups do not account for everyone in this set." },
      { id: "p208-stim", n: 438, containedIn: "bsurv-positive-fertility", description: "Alive and in follow-up at the ovarian stimulation landmark." },
      { id: "p208-restart", n: 429, containedIn: "bsurv-positive-fertility", description: "Disease-free for at least two years after enrolment." },
      { id: "p208-not-restarted", n: 77, containedIn: "p208-restart", description: "Disease-free women who had not yet resumed endocrine therapy." },
      { id: "p208-pregnant", n: 377, containedIn: "bsurv-positive-fertility", description: "Women reporting at least one pregnancy on POSITIVE." },
      { id: "p208-pregnancies", n: 589, description: "Pregnancies among women in POSITIVE, including repeat pregnancies.", overlapsWith: ["p208-pregnant"] },
      { id: "p208-babies", n: 440, description: "Live offspring from POSITIVE pregnancies, including twins.", overlapsWith: ["p208-pregnancies"] },
    ] },
    "mastectomy-type": { claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p208-review", n: 6502, description: "Participants in the Cochrane review of nipple preservation for breast cancer." },
      { id: "p208-mrm", n: 1202, containedIn: "p208-review", description: "Adam and Sakurai cohorts contributing survival estimates." },
      { id: "p208-local", n: 1303, containedIn: "p208-review", overlapsWith: ["p208-mrm"], description: "Adam and Horiguchi cohorts contributing local recurrence estimates." },
      { id: "p208-overall", n: 1067, containedIn: "p208-review", overlapsWith: ["p208-mrm"], description: "Sakurai and Shi cohorts reporting overall complications." },
      { id: "p208-necrosis", n: 1948, containedIn: "p208-review", overlapsWith: ["mst-cochrane", "p208-mrm"], description: "Kim, Sakurai, Shi and Stanec cohorts reporting skin necrosis." },
      { id: "p208-infection", n: 496, containedIn: "p208-review", overlapsWith: ["p208-overall"], description: "Shi and Stanec cohorts reporting infection." },
      { id: "p208-shi", n: 135, containedIn: ["p208-infection", "p208-overall", "p208-necrosis"], description: "Shi comparison with modified radical mastectomy." },
      { id: "p208-stanec", n: 361, containedIn: ["p208-infection", "p208-necrosis"], description: "Stanec comparison with skin-sparing mastectomy." },
      { id: "p208-boneti", n: 293, containedIn: "p208-review", description: "Boneti cohort comparing nipple and skin preservation. The surgical denominators exceed the participant count. Bleeding was counted per breast." },
    ] },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" ? "rate" : "effect",
    inference: (r, { design }) => design.slice === "mastectomy-type" ? "systematic-review"
      : r.groupBasis === "single-group" ? "single-arm" : "observational-comparison",
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.endpointType === "safety") delete notes.imprecise;
      else if (r.groupBasis !== "single-group") notes.confounded = c.limit;
      return notes;
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "POSITIVE had no concurrent control group. ",
    },
  },
  readings: [
    ["her", "negative", "breast-cancer-free-interval", "external", "In the HER2-negative subgroup, the five-year risk of a breast cancer event was 14.1% in POSITIVE and 13.1% in external controls. The interval for the difference included zero."],
    ["herdr", "negative", "distant-metastasis", "external", "In the HER2-negative subgroup, the five-year risk of distant recurrence was 6.8% in POSITIVE and 7.9% in external controls. The interval for the difference included zero."],
    ["preg-hr", "pregnancy", "breast-cancer-free-interval", "pregnancy", "In POSITIVE, the adjusted hazard ratio for a breast cancer event with pregnancy was 0.65 (95% CI 0.37 to 1.14). Pregnancy status changed over time."],
    ["preg-land", "landmark", "breast-cancer-free-interval", "landmark", "Over the 42 months after the 18-month landmark, breast cancer events were estimated at 6.7% with a pregnancy by the landmark and 7.6% without one."],
    ["cryo", "freezing", "breast-cancer-free-interval", "freezing", "At five years, breast cancer events were estimated at 14.0% with ovarian stimulation and egg or embryo freezing before POSITIVE and 11.5% without it."],
    ["stim", "stimulation", "breast-cancer-free-interval", "stimulation", "Among women still in follow-up after two years in POSITIVE, the estimated risk of a breast cancer event over the next three years was 8.3% with ovarian stimulation on trial and 5.3% without it."],
    ["preg", "pause", "pregnancy-rate", "conception", "In POSITIVE, 377 of 497 women followed for pregnancy outcomes had at least one documented pregnancy."],
    ["resume", "pause", "treatment-received", "restart", "Of 429 POSITIVE participants who remained free of disease for at least two years, 352 (82.1%) restarted endocrine therapy during follow-up."],
    ["declined", "pause", "treatment-received", "declined", "Of 77 disease-free women in POSITIVE who had not yet restarted endocrine therapy, 26 said they had declined to restart."],
    ["preg-6", "pause", "pregnancy-rate", "timing", "By 6 months after joining POSITIVE, an estimated 28.8% had become pregnant."],
    ["preg-12", "pause", "pregnancy-rate", "timing", "By 12 months after joining POSITIVE, an estimated 53.4% had become pregnant."],
    ["preg-24", "pause", "pregnancy-rate", "timing", "By 24 months after joining POSITIVE, an estimated 70.3% had become pregnant."],
    ["preg-48", "pause", "pregnancy-rate", "timing", "By 48 months after joining POSITIVE, an estimated 76.0% had become pregnant."],
    ["resume-24", "pause", "treatment-received", "restartTime", "By 24 months in POSITIVE, an estimated 34.7% had restarted endocrine therapy."],
    ["resume-30", "pause", "treatment-received", "restartTime", "By 30 months in POSITIVE, an estimated 59.0% had restarted endocrine therapy."],
    ["resume-36", "pause", "treatment-received", "restartTime", "By 36 months in POSITIVE, an estimated 67.4% had restarted endocrine therapy."],
    ["resume-48", "pause", "treatment-received", "restartTime", "By 48 months in POSITIVE, an estimated 73.8% had restarted endocrine therapy."],
    ["birth-preg", "pause", "live-birth", "birth", "Among the 377 women who became pregnant in POSITIVE, 343 had at least one live birth."],
    ["term", "pause", "live-birth", "pregnancies", "Of 589 pregnancies in POSITIVE, 392 ended in a full-term live birth."],
    ["preterm", "pause", "live-birth", "pregnancies", "Of 589 pregnancies in POSITIVE, 30 ended in a preterm live birth."],
    ["loss", "pause", "adverse-event", "pregnancies", "Of 589 pregnancies in POSITIVE, 129 ended in miscarriage."],
    ["stillbirth", "pause", "adverse-event", "pregnancies", "Of 589 pregnancies in POSITIVE, 2 ended in stillbirth."],
    ["weight", "pause", "adverse-event", "babies", "Of 440 babies born alive in POSITIVE, 8.6% had low birth weight."],
    ["defects", "pause", "adverse-event", "babies", "Of 440 babies born alive in POSITIVE, 1.8% had birth defects."],
    ["mrm", "radical", "overall-survival", "survival", "For nipple-sparing versus modified radical mastectomy, the Cochrane review found uncertain evidence about survival (hazard ratio 0.72, 95% CI 0.46 to 1.13)."],
    ["local", "radical", "local-recurrence", "local", "The Cochrane review found fewer local recurrences after nipple-sparing than modified radical mastectomy (hazard ratio 0.28, 95% CI 0.12 to 0.68). Selection bias limits that comparison."],
    ["overall", "radical", "adverse-event", "complications", "The Cochrane review found fewer complications with nipple preservation than with modified radical mastectomy (risk ratio 0.10, 95% CI 0.01 to 0.82). The studies disagreed substantially."],
    ["necrosis", "other", "adverse-event", "necrosis", "The Cochrane review could not determine how nipple preservation affected the risk of skin tissue dying compared with other mastectomies (risk ratio 4.22, 95% CI 0.59 to 30.03)."],
    ["infection", "other", "adverse-event", "infection", "For local infection after nipple preservation versus other mastectomies, the Cochrane review found a risk ratio of 0.95 (95% CI 0.44 to 2.09)."],
    ["implant", "skin", "reconstruction-complication", "implant", "In the Boneti cohort, implant removal was reported in 2 of 281 cases after nipple preservation and 3 of 227 after skin preservation."],
    ["hematoma", "skin", "adverse-event", "stanec", "In the Stanec cohort, blood collected under the skin after surgery in 9 of 252 patients with nipple preservation and 3 of 109 with skin preservation."],
    ["bleeding", "skin", "adverse-event", "boneti", "In the Boneti cohort, bleeding required another operation in 2 of 281 breasts after nipple preservation and 1 of 227 after skin preservation."],
    ["seroma", "radical", "adverse-event", "shi", "In the Shi cohort, fluid collected after surgery in 2.9% after nipple preservation and 14% after modified radical mastectomy."],
    ["cosmetic", "skin", "cosmetic-outcome", "boneti", "In the Boneti cohort, patients rated appearance at an average of 9.2 out of 10 after nipple preservation and 8.3 after skin preservation."],
    ["satisfaction", "radical", "cosmetic-outcome", "appearance", "In the Shi cohort, 34 of 35 patients were satisfied with appearance after reconstruction with nipple preservation, compared with 20 of 100 after modified radical mastectomy."],
    ["confidence", "radical", "quality-of-life", "shi", "In the Shi cohort, 33 of 35 patients reported self-confidence after nipple preservation and 30 of 100 after modified radical mastectomy."],
    ["social", "radical", "quality-of-life", "shi", "In the Shi cohort, 35 of 35 patients reported social activity after nipple preservation and 60 of 100 after modified radical mastectomy."],
    ["sexual", "radical", "quality-of-life", "shi", "In the Shi cohort, 31 of 35 patients reported sexual activity after nipple preservation and 82 of 100 after modified radical mastectomy."],
  ],
});
