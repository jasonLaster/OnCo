import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ae, arms, brain, orr, os, pfs, stop } from "./bindings";
import { regulatoryClaims } from "./claims-regulatory";
import { absenceClaims } from "./claims-absence";
import { basket, consolidation, first, historicalPci, maintenance, mriPci, later, sclc, second, secondFit, thoracic } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Context = [arm: keyof typeof arms, situation: Situation];
const line = (id: string, applicability: Record<string, string> = {}, overlapNote?: string,
  inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "sclc-" + id, direction: "supports", inference, applicability, overlapNote });

const interim = { immature: "This is a planned interim analysis." };
const earlier = { superseded: "The later follow-up updates this estimate in the same comparator arms." };
const imprecise = { imprecise: "The confidence interval includes no survival difference." };
const median = "The medians give the absolute times from the same survival curves.";
const landmark = "The landmark gives an absolute survival probability in the same participants.";
const previous = "The earlier analysis records the prespecified test in the same trial participants.";
const sameCut = "This is an earlier analysis of the same trial participants.";
const adr: Context = ["adriatic", consolidation];
const convert: Context = ["convert", thoracic];
const impower: Context = ["impower", first];
const caspian: Context = ["caspian", first];
const treme: Context = ["caspianTreme", first];
const imforte: Context = ["imforte", maintenance];
const takahashi: Context = ["takahashi", mriPci];
const slotman: Context = ["slotman", historicalPci];
const tarlatamabEarly: Context = ["dellphi301", later];
const tarlatamab: Context = ["dellphi304", secondFit];
const tarlatamabSafety: Context = ["dellphi304Safety", secondFit];
const lurbinectedin: Context = ["basket", basket];
const atlantis: Context = ["atlantis", second];

function claim(id: string, kind: "effect" | "safety" | "rate", [arm, situation]: Context, endpoint: Endpoint,
  statement: string, evidence: Line[]): ClaimInput {
  return { id: "sclc-" + id, kind, situation, ...arms[arm], outcome: { endpoint }, statement, evidence };
}

function safety(id: string, context: Context, statement: string, endpoint: Endpoint = ae, inference: Line["inference"] = "rate-description") {
  return claim(id, "safety", context, endpoint, statement, [line(id, {}, undefined, inference)]);
}

export const claims: ClaimInput[] = [
  claim("adriatic-os", "effect", adr, os,
    "For limited-stage small-cell lung cancer without progression after concurrent chemoradiotherapy, durvalumab prolonged median overall survival to 55.9 months versus 33.4 months with placebo.",
    [line("adriatic-os", interim), line("adriatic-os-median", interim, median)]),
  claim("adriatic-pfs", "effect", adr, pfs,
    "After concurrent chemoradiotherapy, median progression-free survival was 16.6 months with durvalumab and 9.2 months with placebo.",
    [line("adriatic-pfs", interim), line("adriatic-pfs-median", interim, median)]),
  safety("adriatic-pneumonitis", adr,
    "Severe pneumonitis or radiation pneumonitis occurred in 3.1% with durvalumab and 2.6% with placebo."),
  safety("adriatic-severe-ae", adr,
    "Severe adverse events occurred in 24.4% with durvalumab and 24.2% with placebo."),
  safety("adriatic-stop", adr,
    "Adverse events led 16.4% on durvalumab and 10.6% on placebo to stop treatment.", stop),
  claim("convert-os", "effect", convert, os,
    "With concurrent cisplatin and etoposide in limited-stage disease, once-daily radiotherapy failed to show superior survival to twice-daily radiotherapy. Median survival was 25 and 30 months, respectively.",
    [line("convert-os", imprecise), line("convert-os-median", {}, median)]),
  claim("impower-os", "effect", impower, os,
    "Adding atezolizumab to carboplatin and etoposide improved survival versus placebo plus chemotherapy. At longer follow-up the hazard ratio for death was 0.76 (95% confidence interval 0.60 to 0.95). Median survival was 12.3 versus 10.3 months.",
    [line("impower-update-os"), line("impower-os-landmark", {}, landmark), line("impower-os-median", {}, median),
      line("impower-os", { ...earlier, ...interim }, previous)]),
  claim("impower-pfs", "effect", impower, pfs,
    "Median progression-free survival was 5.2 months with atezolizumab plus carboplatin and etoposide and 4.3 months with placebo plus chemotherapy.",
    [line("impower-pfs"), line("impower-pfs-median", {}, median)]),
  claim("caspian-os", "effect", caspian, os,
    "Durvalumab plus platinum and etoposide improved survival compared with chemotherapy alone. At 36 months, estimated survival was 17.6% versus 5.8%.",
    [line("caspian-update-os"), line("caspian-os-landmark", {}, landmark), line("caspian-os-median", {}, median),
      line("caspian-intermediate-os", earlier, sameCut), line("caspian-os", { ...earlier, ...interim }, previous)]),
  safety("caspian-severe-ae", caspian, "Severe adverse events occurred in 62% in both the durvalumab combination and chemotherapy groups."),
  claim("caspian-treme-os", "effect", treme, os,
    "At its prespecified analysis, durvalumab and tremelimumab with platinum and etoposide failed to demonstrate an overall survival benefit over chemotherapy alone.",
    [line("caspian-treme-os", earlier), line("caspian-treme-update-os", {}, "The later nominal test does not replace the prespecified efficacy decision.")]),
  {
    id: "sclc-indirect-first-line", kind: "translation", situation: first,
    statement: "Both checkpoint inhibitors improved survival against their own controls. The trials do not establish which regimen extends survival more.",
    premises: ["sclc-impower-os", "sclc-caspian-os", "sclc-no-head-to-head"],
    regimen: "atezolizumab-versus-durvalumab-with-platinum-and-etoposide",
    assumptions: [{
      id: "separate-trials-read-side-by-side", kind: "baseline-exchangeability",
      statement: "Each checkpoint inhibitor's survival result against its own control is read for one choice between the regimens. The trials differed in platinum choice, control-arm treatment, and follow-up.",
      from: ["sclc-impower-os", "sclc-caspian-os"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: "sclc-no-head-to-head",
    }],
  },
  claim("imforte-os", "effect", imforte, os,
    "In IMforte for extensive-stage small-cell lung cancer without progression after atezolizumab, carboplatin and etoposide induction, adding lurbinectedin to atezolizumab maintenance improved overall survival from maintenance randomisation (stratified hazard ratio 0.73, 0.57 to 0.95, P = 0.017).",
    [line("imforte-os", interim)]),
  claim("imforte-pfs", "effect", imforte, pfs,
    "In IMforte, adding lurbinectedin to atezolizumab maintenance prolonged independent-review progression-free survival compared with atezolizumab alone (stratified hazard ratio 0.54, 95% CI 0.43 to 0.67, P < 0.0001).",
    [line("imforte-pfs")]),
  safety("imforte-severe-ae", imforte, "In IMforte, grade 3 to 4 adverse events occurred in 38% (92 of 242) with lurbinectedin plus atezolizumab versus 22% (53 of 240) with atezolizumab alone."),
  claim("auperin-os", "effect", ["slotman", sclc], os,
    "In the Aupérin et al. meta-analysis of patients in complete remission, prophylactic cranial irradiation improved overall survival over no irradiation (relative risk of death 0.84, 95% CI 0.73 to 0.97, P = 0.01; 5.4% higher 3-year survival); this pooled comparison did not test scheduled MRI alone in limited-stage disease.",
    [line("auperin-os", {}, undefined, "systematic-review")]),
  claim("slotman-brain", "effect", slotman, brain,
    "In EORTC 08993 (Slotman et al.) with symptom-triggered imaging and no scheduled MRI surveillance, prophylactic cranial irradiation lowered symptomatic brain metastases versus no further treatment (hazard ratio 0.27, 95% CI 0.16 to 0.44, P < 0.001; 1-year risk 14.6% versus 40.4%).",
    [line("slotman-brain"), line("slotman-brain-1y", {}, "The one-year risks describe the same participants and outcome as the hazard ratio.")]),
  safety("slotman-cognition", slotman,
    "In the trial with symptom-triggered imaging, patient-reported cognitive functioning did not differ significantly between groups through 9 months (P=0.07). Only 46.3% completed the quality-of-life assessment at 9 months, so the study cannot rule out memory problems after irradiation.", ae, "randomized-comparison"),
  claim("slotman-os", "effect", slotman, os,
    "With symptom-triggered brain imaging, estimated survival at one year was 27.1% with prophylactic cranial irradiation and 13.3% with no further therapy.",
    [line("slotman-os")]),
  claim("takahashi-os", "effect", takahashi, os,
    "In the Takahashi et al. trial of extensive-stage small-cell lung cancer responding to platinum chemotherapy with negative baseline brain MRI and scheduled MRI surveillance, adding prophylactic cranial irradiation did not improve overall survival (median 11.6 versus 13.7 months; hazard ratio 1.27, 95% CI 0.96 to 1.68, P = 0.094).",
    [line("takahashi-os", imprecise), line("takahashi-os-median", {}, median)]),
  {
    id: "sclc-mri-context", kind: "translation", situation: mriPci,
    statement: "The survival benefit seen with symptom-triggered imaging did not recur when a negative baseline MRI and regular MRI follow-up were required.",
    premises: ["sclc-slotman-brain", "sclc-slotman-os", "sclc-takahashi-os"],
    assumptions: [
      {
        id: "symptom-triggered-imaging-as-context",
        kind: "effect-homogeneity",
        statement: "The results with symptom-triggered imaging can provide context for people whose initial brain MRI was negative. Different populations and imaging strategies limit what this comparison can say about why the survival results differed.",
        from: ["sclc-slotman-brain", "sclc-slotman-os"],
        bridges: ["cnsMetastasisStatus"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
  claim("dellphi301-response", "rate", tarlatamabEarly, orr,
    "In the lower-dose tarlatamab cohort after at least two prior lines, 40% had an objective response without a chemotherapy control.",
    [line("dellphi301-response", {}, undefined, "single-arm")]),
  safety("dellphi301-crs", tarlatamabEarly, "In DeLLphi-301 (Ahn et al.), cytokine release syndrome occurred in 51% of the 10-mg lower-dose tarlatamab safety cohort.", ae, "single-arm"),
  safety("dellphi301-severe-crs", tarlatamabEarly, "Severe cytokine release syndrome occurred in 1% of the lower-dose safety cohort.", ae, "single-arm"),
  claim("dellphi301-icans", "safety", tarlatamabEarly, ae,
    "In DeLLphi-301 (Sands et al. updated safety cut; Ahn et al. primary cut), immune effector cell-associated neurotoxicity syndrome or associated neurological events occurred in 10% of the lower-dose tarlatamab safety cohort (8%, 11 patients, at the primary cut).",
    [line("dellphi301-icans", {}, undefined, "single-arm"),
      line("dellphi301-icans-primary", { superseded: "The safety report updates the estimate in the same lower-dose group." },
        "The primary paper measured the same endpoint at an earlier cut.", "single-arm")]),
  claim("dellphi304-os", "effect", tarlatamab, os,
    "Tarlatamab prolonged overall survival compared with investigator-choice chemotherapy after progression during or after first-line platinum. With extended follow-up, median survival was 13.6 versus 8.4 months.",
    [line("dellphi304-os", interim), line("dellphi304-update-os-median", {}, median), line("dellphi304-os-landmark", {}, landmark),
      line("dellphi304-os-median", { ...interim, ...earlier }, sameCut)]),
  claim("dellphi304-pfs", "effect", tarlatamab, pfs,
    "Over the first 12 months, people assigned to tarlatamab averaged 5.3 months alive without progression compared with 4.3 months on chemotherapy.",
    [line("dellphi304-pfs")]),
  safety("dellphi304-crs", tarlatamabSafety, "In DeLLphi-304, cytokine release syndrome occurred in 56% (142 of 252 patients) in the tarlatamab arm.", ae, "single-arm"),
  safety("dellphi304-icans", tarlatamabSafety, "In DeLLphi-304, immune effector cell-associated neurotoxicity syndrome occurred in 6% (15 of 252 patients) in the tarlatamab arm, all grade 1 or 2 except one grade 5 fatal event.", ae, "single-arm"),
  safety("dellphi304-severe-ae", tarlatamab, "In DeLLphi-304 at the interim analysis, grade 3 or higher adverse events occurred less often with tarlatamab than with investigator-choice chemotherapy (54% versus 80%)."),
  safety("dellphi304-stop", tarlatamab, "Adverse events led 5% on tarlatamab and 12% on chemotherapy to stop treatment at the interim analysis.", stop),
  claim("basket-response", "rate", lurbinectedin, orr,
    "In the single-arm basket cohort without brain metastases after prior chemotherapy, 35.2% had an objective response to lurbinectedin.",
    [line("basket-response", {}, undefined, "single-arm")]),
  safety("basket-neutropenia", lurbinectedin, "In the Trigo et al. single-arm lurbinectedin basket cohort, grade 3 to 4 neutropenia occurred in 46% (48 patients).", ae, "single-arm"),
  claim("atlantis-os", "effect", atlantis, os,
    "The ATLANTIS trial failed to show a survival benefit for lurbinectedin plus doxorubicin over investigator-choice topotecan or CAV.",
    [line("atlantis-os", imprecise), line("atlantis-os-median", {}, median)]),
  safety("atlantis-fatal-ae", atlantis, "Treatment-related deaths occurred in both arms and were less frequent with lurbinectedin plus doxorubicin."),
  ...absenceClaims,
  ...regulatoryClaims,
];
