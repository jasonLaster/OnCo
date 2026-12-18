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
  for (const companion of companions) evidence.push({ result: csccm(companion), direction: "supports", inference, applicability,
    overlapNote: "Both results describe the same patients, so together they count once." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const arm = (id: string, statement: string, ...companions: string[]) => claim(id, statement, "single-arm", undefined, ...companions);
const safety = (id: string, statement: string) => claim(id, statement, "rate-description");

export const claims: ClaimInput[] = [
  claim("cpost-dfs", "After surgery and radiotherapy for high-risk disease, adding cemiplimab improved disease-free survival compared with placebo; at 24 months the estimates were 87.1% and 64.1%.",
    "randomized-comparison", undefined, "cpost-dfs-24m"),
  claim("cpost-locoregional", "Recurrence near the original site was less frequent with adjuvant cemiplimab than with placebo."),
  claim("cpost-distant", "Recurrence at distant sites was less frequent with adjuvant cemiplimab than with placebo."),
  safety("cpost-ae", "Adverse events of grade 3 or higher occurred in 23.9% of people on cemiplimab and 14.2% on placebo."),
  safety("cpost-stop", "More people stopped cemiplimab than placebo because of adverse events, 9.8% against 1.5%."),
  arm("emp-mets-orr", "In metastatic disease, 28 of 59 people had their cancer shrink on cemiplimab."),
  arm("emp-la-orr", "In locally advanced disease, 34 of 78 people had a response to cemiplimab."),
  safety("emp-la-ae", "In the locally advanced group, 34 of 78 people had a grade 3 or 4 adverse event during treatment. The study also reported one treatment-related death after aspiration pneumonia developed."),
  arm("emp-final-orr", "In the pooled longer follow-up of metastatic and locally advanced disease, the response rate to cemiplimab was 47.2%."),
  safety("emp-final-sae", "Serious adverse events of grade 3 or higher occurred in 31.1% of the pooled group."),
  arm("kn629-la-orr", "In locally advanced disease, 50.0% of people responded to pembrolizumab."),
  arm("kn629-rm-orr", "With longer follow-up, 35.2% of people with recurrent or metastatic disease responded to pembrolizumab."),
  claim("kn629-rm-pfs", "At the first analysis, median progression-free survival on pembrolizumab in recurrent or metastatic disease was 6.9 months.",
    "single-arm", interim),
  safety("kn629-ae", "Treatment-related adverse events of grade 3 or higher occurred in 11.9% of people given pembrolizumab."),
  arm("neo-pcr", "Given before surgery, cemiplimab left no living cancer in the removed tissue in 40 of 79 people."),
  arm("neo-mpr", "A further 10 of 79 people had very little living cancer left in the removed tissue."),
  arm("neo-orr", "Scans showed a response before surgery in 54 of 79 people."),
  safety("neo-ae", "Adverse events of grade 3 or higher occurred in 14 of 79 people given cemiplimab before surgery."),
  arm("neo-efs-54m", "At the final analysis, estimated event-free survival at 54 months was 76.2%."),
  arm("neo-os-54m", "Estimated overall survival at 54 months was 79.4%."),
  safety("sot-rejection", "Among organ transplant recipients given checkpoint inhibitors for any advanced cancer, 36.2% had acute rejection within a year."),
  safety("sot-graft-loss", "In the same pooled data, 18.4% of transplant recipients lost the transplanted organ within a year."),
  arm("sot-cscc-orr", "Among pooled transplant recipients with skin squamous cell carcinoma, 61.0% had a response to a checkpoint inhibitor."),
  arm("ktr-orr", "With a changed immune-suppression plan, 5 of 11 kidney transplant recipients who could be assessed responded to cemiplimab."),
  safety("ktr-ae", "Treatment-related adverse events of grade 3 or higher occurred in 5 of 12 kidney transplant recipients."),
  arm("jav-a-orr", "After chemotherapy had stopped working, 28 of 88 people had a response to avelumab."),
  arm("jav-a-os", "Median survival after chemotherapy was 12.6 months on avelumab, and 26% were alive at five years.", "jav-a-os-5y"),
  safety("jav-a-ae", "Grade 3 treatment-related adverse events occurred in 4 of 88 people given avelumab after chemotherapy."),
  arm("jav-b-orr", "As first systemic treatment, avelumab shrank tumours in 39.7%, and 35 of 116 people had a durable response.", "jav-b-drr"),
  arm("jav-b-pfs", "Median progression-free survival with first-line avelumab was 4.1 months."),
  arm("jav-b-os", "Median overall survival with first-line avelumab was 20.3 months, and 38% were alive at four years.", "jav-b-os-4y"),
  safety("jav-b-ae", "Grade 3 or 4 treatment-related adverse events occurred in 21 of 116 people given first-line avelumab."),
  arm("kn17-orr", "With longer follow-up, 58% of people had a response to first-line pembrolizumab."),
  arm("kn17-pfs", "Median progression-free survival with first-line pembrolizumab was 16.8 months."),
  arm("kn17-os-3y", "The three-year overall survival rate with first-line pembrolizumab was 59.4%."),
  safety("kn17-ae", "The earlier report recorded treatment-related adverse events of grade 3 or higher in 14 of 50 people given pembrolizumab, including one treatment-related death."),
  arm("pod-orr", "Retifanlimab produced a response in 55 of 101 people who had had no systemic treatment."),
  arm("pod-pfs", "Median progression-free survival with retifanlimab was 16.0 months."),
  arm("pod-os-3y", "With retifanlimab, 63% of people were alive at three years."),
  safety("pod-ae", "Grade 3 immune-related adverse events occurred in 11 of 101 people given retifanlimab."),
  claim("admec-dfs", "Disease-free survival at 24 months was 84% with adjuvant nivolumab and 73% with observation. The confidence interval for the hazard ratio was wide enough to include no difference.",
    "randomized-comparison", { ...interim, imprecise: "The confidence interval includes no difference." }, "admec-dfs-24m"),
  safety("admec-ae", "Grade 3 or 4 adverse events occurred in 48 of 115 people on nivolumab and 7 of 61 under observation."),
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
