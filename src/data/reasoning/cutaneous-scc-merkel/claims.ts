import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { adjuvantGap, csccGap, merkelGap } from "./claims-absence";
import { csccm } from "./cohorts";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const interim = { immature: "This was an interim analysis." };

function claim(id: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Record<string, string>, ...companions: string[]): ClaimInput {
  const result = csccm(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing skin cancer binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
    : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  for (const companion of companions) evidence.push({ result: csccm(companion), direction: "supports", inference,
    applicability: Object.fromEntries(Object.entries(applicability ?? {}).filter(([key]) => key !== "imprecise")),
    overlapNote: "Both results describe the same patients, so together they count once." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const arm = (id: string, statement: string, ...companions: string[]) => claim(id, statement, "single-arm", undefined, ...companions);
const safety = (id: string, statement: string) => claim(id, statement, "rate-description");

export const claims: ClaimInput[] = [
  claim("cpost-dfs", "After surgery and radiotherapy for high-risk disease, adding cemiplimab improved disease-free survival compared with placebo; at 24 months the estimates were 87.1% and 64.1%.",
    "randomized-comparison", undefined, "cpost-dfs-24m"),
  claim("cpost-locoregional", "In C-POST (415 patients, 24 months median follow-up) for high-risk resected cutaneous squamous cell carcinoma after postoperative radiotherapy, adjuvant cemiplimab reduced locoregional recurrence versus placebo (9 versus 40 events; hazard ratio 0.20, 95% CI 0.09 to 0.40)."),
  claim("cpost-distant", "In C-POST (415 patients, 24 months median follow-up) for high-risk resected cutaneous squamous cell carcinoma after postoperative radiotherapy, adjuvant cemiplimab reduced distant recurrence versus placebo (10 versus 26 events; hazard ratio 0.35, 95% CI 0.17 to 0.72)."),
  safety("cpost-ae", "Adverse events of grade 3 or higher occurred in 23.9% of people on cemiplimab and 14.2% on placebo."),
  safety("cpost-stop", "More people stopped cemiplimab than placebo because of adverse events, 9.8% against 1.5%."),
  arm("emp-mets-orr", "In the EMPOWER-CSCC-1 metastatic cohort (7.9 months median follow-up), objective response to cemiplimab occurred in 47% (28 of 59 patients, 95% CI 34 to 61)."),
  arm("emp-la-orr", "In locally advanced disease, 34 of 78 people had a response to cemiplimab."),
  safety("emp-la-ae", "In the EMPOWER-CSCC-1 locally advanced cohort (Migden and colleagues), grade 3 or 4 treatment-emergent adverse events occurred in 44% (34 of 78 patients), with 1 treatment-related death after aspiration pneumonia."),
  arm("emp-final-orr", "In the pooled longer follow-up of metastatic and locally advanced disease, the response rate to cemiplimab was 47.2%."),
  safety("emp-final-sae", "In the EMPOWER-CSCC-1 final analysis (groups 1 to 3, 193 patients at 42.5 months), grade 3 or higher serious treatment-emergent adverse events occurred in 31.1%."),
  arm("kn629-la-orr", "In locally advanced disease, 50.0% of people responded to pembrolizumab."),
  arm("kn629-rm-orr", "With longer follow-up, 35.2% of people with recurrent or metastatic disease responded to pembrolizumab."),
  claim("kn629-rm-pfs", "At the first analysis, median progression-free survival on pembrolizumab in recurrent or metastatic disease was 6.9 months.",
    "single-arm", interim),
  safety("kn629-ae", "Treatment-related adverse events of grade 3 or higher occurred in 11.9% of people given pembrolizumab."),
  arm("neo-pcr", "In the single-arm phase 2 trial by Gross and colleagues for resectable cutaneous squamous cell carcinoma, neoadjuvant cemiplimab produced a pathological complete response in 51% (40 of 79 patients, 95% CI 39 to 62)."),
  arm("neo-mpr", "A further 10 of 79 people had very little living cancer left in the removed tissue."),
  arm("neo-orr", "Scans showed a response before surgery in 54 of 79 people."),
  safety("neo-ae", "In the single-arm phase 2 trial by Gross and colleagues (79 patients with resectable cutaneous squamous cell carcinoma), grade 3 or higher adverse events during the study period occurred in 18% (14 of 79) given neoadjuvant cemiplimab."),
  arm("neo-efs-54m", "In the final analysis by Gross and colleagues at 54 months median follow-up after neoadjuvant cemiplimab for resectable cutaneous squamous cell carcinoma, estimated 54-month event-free survival was 76.2%."),
  arm("neo-os-54m", "Estimated overall survival at 54 months was 79.4%."),
  safety("sot-rejection", "In the pooled individual patient data analysis by Saleem and colleagues (128 studies, 343 solid organ transplant recipients given immune checkpoint inhibitors), 1-year acute allograft rejection was 36.2% (95% CI 30.7% to 41.7%)."),
  safety("sot-graft-loss", "In the pooled individual patient data analysis by Saleem and colleagues (128 studies, 343 solid organ transplant recipients given immune checkpoint inhibitors), 1-year graft loss was 18.4% (95% CI 13.7% to 23.1%)."),
  arm("sot-cscc-orr", "Among pooled transplant recipients with skin squamous cell carcinoma, 61.0% had a response to a checkpoint inhibitor."),
  arm("ktr-orr", "With a changed immune-suppression plan, 5 of 11 kidney transplant recipients who could be assessed responded to cemiplimab."),
  safety("ktr-ae", "Treatment-related adverse events of grade 3 or higher occurred in 5 of 12 kidney transplant recipients."),
  arm("jav-a-orr", "After chemotherapy had stopped working, 28 of 88 people had a response to avelumab."),
  arm("jav-a-os", "Median survival after chemotherapy was 12.6 months on avelumab, and 26% were alive at five years.", "jav-a-os-5y"),
  safety("jav-a-ae", "Grade 3 treatment-related adverse events occurred in 4 of 88 people given avelumab after chemotherapy."),
  arm("jav-b-orr", "As first systemic treatment, avelumab shrank tumours in 39.7%, and 35 of 116 people had a durable response.", "jav-b-drr"),
  arm("jav-b-pfs", "Median progression-free survival with first-line avelumab was 4.1 months."),
  arm("jav-b-os", "In JAVELIN Merkel-200 Part B (D'Angelo and colleagues; 116 patients with untreated metastatic Merkel cell carcinoma, 54.3 months median follow-up), median overall survival with avelumab was 20.3 months (95% CI 12.4 to 42.0) and 4-year overall survival was 38% (95% CI 29% to 47%).", "jav-b-os-4y"),
  safety("jav-b-ae", "In JAVELIN Merkel-200 Part B (D'Angelo and colleagues; 116 patients with untreated metastatic Merkel cell carcinoma), grade 3 or 4 treatment-related adverse events occurred in 18.1% (21 of 116) on first-line avelumab."),
  arm("kn17-orr", "With longer follow-up, 58% of people had a response to first-line pembrolizumab."),
  arm("kn17-pfs", "Median progression-free survival with first-line pembrolizumab was 16.8 months."),
  arm("kn17-os-3y", "The three-year overall survival rate with first-line pembrolizumab was 59.4%."),
  safety("kn17-ae", "The earlier report recorded treatment-related adverse events of grade 3 or higher in 14 of 50 people given pembrolizumab, including one treatment-related death."),
  arm("pod-orr", "Retifanlimab produced a response in 55 of 101 people who had had no systemic treatment."),
  arm("pod-pfs", "Median progression-free survival with retifanlimab was 16.0 months."),
  arm("pod-os-3y", "In POD1UM-201 (101 patients with untreated advanced Merkel cell carcinoma), 3-year overall survival with retifanlimab was 63% (median not reached)."),
  safety("pod-ae", "In POD1UM-201 (101 patients with untreated advanced Merkel cell carcinoma), grade 3 immune-related adverse events occurred in 10.9% (11 of 101) of patients given retifanlimab."),
  claim("admec-dfs", "In the ADMEC-O interim analysis at 24.3 months median follow-up for completely resected Merkel cell carcinoma (118 nivolumab versus 61 observation), 24-month disease-free survival was 84% versus 73% (hazard ratio 0.58, 95% CI 0.30 to 1.12).",
    "randomized-comparison", { ...interim, imprecise: "The confidence interval includes no difference." }, "admec-dfs-24m"),
  safety("admec-ae", "In ADMEC-O for completely resected Merkel cell carcinoma, grade 3 or 4 adverse events occurred in 42% (48 of 115) with nivolumab versus 11% (7 of 61) with observation."),
  csccGap,
  merkelGap,
  adjuvantGap,
  {
    id: csccm("advanced-choice"), kind: "translation", situation: { cancer: "cutaneous-scc", csccSetting: ["recurrent-or-metastatic"] },
    premises: [csccm("emp-mets-orr"), csccm("kn629-rm-orr"), csccGap.id],
    statement: "Cemiplimab and pembrolizumab each have response data from single-group studies, and no trial compared them, so their separate figures do not rank them.",
    regimen: "cemiplimab-versus-pembrolizumab",
    assumptions: [{
      id: "single-group-studies-read-side-by-side", kind: "baseline-exchangeability",
      statement: "The cemiplimab and pembrolizumab response figures, each from a single-group study, are read side by side for one choice. The two studies enrolled different people and followed them for different lengths of time.",
      from: [csccm("emp-mets-orr"), csccm("kn629-rm-orr")],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: csccGap.id,
    }],
  },
  {
    id: csccm("merkel-choice"), kind: "translation", situation: { cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["none"] },
    premises: [csccm("jav-b-orr"), csccm("kn17-orr"), merkelGap.id],
    statement: "Avelumab and pembrolizumab each have response data from single-group studies, and no trial compared them, so their separate figures do not rank them.",
    assumptions: [
      {
        id: "kn17-mixed-setting-applies-to-metastatic",
        kind: "baseline-exchangeability",
        statement: "KEYNOTE-017's single-group response rate, measured across recurrent locally advanced and metastatic Merkel cell carcinoma, applies to metastatic disease alone despite different study populations and follow-up lengths.",
        from: [csccm("kn17-orr")],
        bridges: ["mccSetting"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: merkelGap.id,
      },
    ],
  },
];
