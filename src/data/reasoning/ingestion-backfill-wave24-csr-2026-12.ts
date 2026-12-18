import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as acc } from "./adrenocortical-carcinoma/bindings";
import { lowRisk } from "./adrenocortical-carcinoma/situations";
import { arms as bone } from "./bone-sarcoma/bindings";
import { add, mgmtAssays, replace } from "./glioblastoma-mgmt/bindings";
import { CM548, U } from "./glioblastoma-mgmt/situations";
import { arms as glioma } from "./idh-mutant-glioma/bindings";
import { grade3 } from "./idh-mutant-glioma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;

function report(slice: SliceAddition, prefix: string, population: Situation, arms: Contrast) {
  return (key: string, endpoint: Endpoint, statement: string, inference: Line["inference"] = "rate-description",
    applicability: Line["applicability"] = {}) => {
    const result = prefix + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ ...arms, population, result, endpoint });
    slice.claims.push({
      id: result, situation: population, statement, outcome: { endpoint },
      kind: safety ? "safety" : inference === "rate-description" ? "rate" : "effect",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen, assay: arms.assay,
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
  };
}

function limit(slice: SliceAddition, claim: string, statement: string, result = claim) {
  slice.defeaters.push({
    id: claim + "-fulltext-limit", kind: "undercutting", status: "residual",
    target: { claim }, basis: { result }, statement,
  });
}

const gbm: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "gbm-cm498-treated", n: 553, description: "Received study treatment, 278 on nivolumab and 275 on temozolomide", trial: "checkmate-498", containedIn: "gbm-cm498" },
    { id: "gbm-cm548-treated", n: 709, description: "Received study treatment, 355 on nivolumab and 354 on placebo", trial: "checkmate-548", containedIn: "gbm-cm548" },
  ],
};
const substitution = report(gbm, "gbm-cm498-", U, { ...replace, assay: mgmtAssays["cm498-os"] });
substitution("resection", "overall-survival",
  "In CheckMate 498 for newly diagnosed unmethylated-MGMT glioblastoma, overall survival comparing nivolumab plus radiotherapy with temozolomide plus radiotherapy was described as consistent across complete and partial resection subgroups, with no printed subgroup estimates or interaction P value in the text.", "randomized-subgroup");
substitution("severe", "adverse-event",
  "With radiotherapy, the safety table reports grade 3 or 4 treatment-related side effects in 21.9% on nivolumab and 25.1% on temozolomide.");
substitution("stop", "treatment-discontinuation",
  "Treatment-related side effects led 24 of 278 patients on nivolumab and 16 of 275 on temozolomide to stop treatment.");
substitution("fatal", "adverse-event",
  "In CheckMate 498 (278 treated on nivolumab plus radiotherapy and 275 on temozolomide plus radiotherapy), 3 treatment-related deaths occurred in the nivolumab arm and none in the temozolomide arm.");
limit(gbm, "gbm-cm498-severe", "These grades leave out deaths attributed to treatment.", "gbm-cm498-fatal");

gbm.defeaters.push({
  id: "gbm-cm498-safety-discrepancy", kind: "undermining", status: "residual",
  target: { claim: "gbm-cm498-severe" }, basis: { result: "gbm-cm498-severe" },
  statement: "The safety paragraph gives a slightly different rate for nivolumab from the table and abstract.",
});

const addition = report(gbm, "gbm-cm548-", CM548, { ...add, assay: mgmtAssays["cm548-os"] });
addition("two-year", "overall-survival",
  "Two years after randomisation, estimated survival was 55.9% with nivolumab and 63.3% with placebo. Both groups also received radiotherapy and temozolomide.");
addition("pdl1", "overall-survival",
  "The authors described consistent results across subgroups. They reported survival estimates by PD-L1 expression without an interaction P value.", "randomized-subgroup");
addition("severe", "adverse-event",
  "With radiotherapy and temozolomide, grade 3 or 4 treatment-related side effects affected 52.4% on nivolumab and 33.6% on placebo.");
addition("stop", "treatment-discontinuation",
  "Treatment-related side effects led 81 of 355 patients on nivolumab and 32 of 354 on placebo to stop treatment.");
addition("fatal", "adverse-event",
  "Investigators attributed four deaths to treatment in the nivolumab group and no deaths to treatment in the placebo group.");
limit(gbm, "gbm-cm548-two-year", "Some participants had less potential follow-up than the time covered by this survival estimate.");

// EURAMOS-1 included metastatic disease. The pooled results cannot estimate the
// effect for localised disease alone. Interferon toxicity was assessed only in starters.
const sarcoma: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "bone-sarcoma-ifn-started", n: 271, description: "Started maintenance interferon", trial: "euramos-1", containedIn: "bone-sarcoma-good" },
    { id: "bone-sarcoma-ifn-assessed", n: 268, description: "Toxicity assessed during interferon treatment", trial: "euramos-1", containedIn: "bone-sarcoma-ifn-started" },
  ],
};
const good: Situation = { cancer: "osteosarcoma", osteosarcomaResponse: ["under-10-percent-viable"] };
const maintenance = report(sarcoma, "bone-sarcoma-ifn-", good, bone.good);
const early = { immature: "Follow-up continued because the planned number of deaths had not been reached." };
maintenance("efs-three", "event-free-survival",
  "After a good response to initial chemotherapy, estimated three-year event-free survival was 77% with assignment to maintenance interferon and 74% with MAP alone.");
maintenance("os-hr", "overall-survival",
  "After 84 deaths, the hazard ratio for death with maintenance interferon versus MAP alone was 0.77 (95% confidence interval 0.50 to 1.19). The early analysis showed no clear difference.",
  "randomized-comparison", { ...early, imprecise: "The interval allows benefit or harm." });
maintenance("os-five", "overall-survival",
  "Early estimates of five-year survival were 84% with assignment to maintenance interferon and 81% with MAP alone.", "rate-description", early);
maintenance("heterogeneity", "event-free-survival",
  "Exploratory analyses found no clear evidence that the effect on event-free survival varied across subgroups, including by sex. The figure does not give an interaction P value.",
  "randomized-subgroup", { analysis: "The investigators defined the subgroups after the fact." });
const postoperative = report(sarcoma, "bone-sarcoma-ifn-", good, { intervention: bone.good.comparator, comparatorKind: "none" });
postoperative("map-fatal", "adverse-event",
  "Across both groups, one patient died of cardiomyopathy during postoperative MAP.");
const interferon = report(sarcoma, "bone-sarcoma-ifn-", good, { intervention: bone.good.intervention, comparatorKind: "none" });
interferon("grade4", "adverse-event",
  "During interferon treatment, the worst side effect was grade 4 for 32 of 268 patients with safety data.");
interferon("grade3", "adverse-event",
  "During interferon treatment, the worst side effect was grade 3 for 101 of 268 patients with safety data.");
limit(sarcoma, "bone-sarcoma-ifn-os-hr", "The trial included people with and without metastases. The early estimate does not isolate the effect in localised disease.");
limit(sarcoma, "bone-sarcoma-ifn-grade4", "Some people assigned to interferon never started it. This count covers only those who started and had safety data.");

const adrenal: SliceAddition = { bindings: [], claims: [], defeaters: [], cohorts: [] };
const adjuvant = report(adrenal, "acc-adiuvo-", lowRisk, acc.adjuvant);
adjuvant("os-hr", "overall-survival",
  "After complete surgery, the hazard ratio for death with mitotane versus surveillance was 0.46 (95% confidence interval 0.08 to 1.92). Only seven people died in the randomised trial.",
  "randomized-comparison", { imprecise: "With so few deaths, the interval includes substantial benefit and harm." });
adjuvant("recurrence-stage", "time-to-recurrence",
  "The authors found no clear evidence that the effect of mitotane on recurrence differed by stage. The figure gives estimates by stage without an interaction P value.",
  "randomized-subgroup", { analysis: "The authors describe these comparisons as exploratory and post hoc." });
const treated = report(adrenal, "acc-adiuvo-", lowRisk, acc.mitotaneAlone);
treated("ggt", "adverse-event", "Of 42 people taking mitotane, 12 had a grade 3 rise in the liver enzyme gamma-glutamyl transferase.");
treated("fatigue", "adverse-event", "Of 42 people taking mitotane, three had grade 3 weakness or fatigue.");
treated("diarrhoea", "adverse-event", "Of 42 people taking mitotane, two had grade 3 diarrhoea.");
limit(adrenal, "acc-adiuvo-os-hr", "Median survival had not been reached. The trial cannot establish how much mitotane changes survival.");
limit(adrenal, "acc-adiuvo-ggt", "The table covers people who took mitotane and gives no corresponding count for surveillance.");

// The IDH tests contrast both marker groups. The clinical question in this slice
// concerns the IDH-mutant group. Keep the two factorial comparisons separate.
const astro: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "idhg-catnon-profiled", n: 660, description: "Non-codeleted tumours with known IDH status, including wild type", trial: "catnon", containedIn: "idhg-catnon-itt" },
  ],
};
const setting = grade3("idh-mutant-astrocytoma");
const after = report(astro, "idhg-catnon-adj-", setting, glioma.catnonAdjuvant);
const during = report(astro, "idhg-catnon-concurrent-", setting, glioma.catnonConcurrent);
const interim = { immature: "The second interim analysis preceded the planned final death count." };
const molecular = { analysis: "The exploratory test compared IDH-mutant and wild-type tumours with available molecular results." };
after("five", "overall-survival",
  "Across non-codeleted gliomas, estimated five-year survival was 58.5% with temozolomide after radiotherapy and 44.3% without it.", "rate-description", interim);
during("five", "overall-survival",
  "Across non-codeleted gliomas, estimated five-year survival was 52.7% with temozolomide during radiotherapy and 50.2% without it.", "rate-description", interim);
after("idh", "overall-survival",
  "The survival benefit of temozolomide after radiotherapy differed by IDH mutation status in the exploratory analysis (interaction P = 0.001).", "randomized-subgroup", molecular);
during("idh", "overall-survival",
  "The exploratory analysis did not establish that the survival effect of temozolomide during radiotherapy differed by IDH mutation status (interaction P = 0.29).", "randomized-subgroup", molecular);
limit(astro, "idhg-catnon-adj-idh", "The interaction test asks whether the effects differ. It does not estimate the size of the benefit in IDH-mutant tumours alone.");
limit(astro, "idhg-catnon-concurrent-idh", "An inconclusive interaction test cannot establish that the treatment effect is the same in both groups.");

export const wave24CsrBackfill: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": gbm,
  "bone-sarcoma": sarcoma,
  "adrenocortical-carcinoma": adrenal,
  "idh-mutant-glioma": astro,
};
