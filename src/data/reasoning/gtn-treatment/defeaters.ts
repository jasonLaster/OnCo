import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, claims } from "./claims";
import { gtn } from "./cohorts";

function open(claim: string, issue: string, statement: string, basis: Defeater["basis"] = { result: claim }): Defeater {
  return { id: claim + "-" + issue, target: { claim }, status: "open",
    kind: issue === "no-control" ? "undermining" : "undercutting", statement, basis };
}

const limitations: Record<string, string> = {
  "gtn-resistance": "The centres excluded people who started combination treatment. There was no randomised control.",
  "gtn-primary": "No randomised control. Starting hCG was higher in the combination group. The groups were small and differed before treatment.",
  "gtn-bower": "There was no randomised control. The series combined first treatment and previously treated disease and cannot rank regimens.",
  "gtn-early": "There was no concurrent control. Diagnosis and other care could also have changed over time.",
  "gtn-salvage": "There was no control group. The small series pooled people who relapsed with those whose disease resisted treatment.",
  "gtn-trophimmun": "There was no control group. Everyone had received methotrexate and risk scores varied. This result cannot be transferred to resistance after combination treatment.",
  "gtn-pembro": "There was no control group. Centres submitted cases and the response analysis included only people with measurable disease.",
  "gtn-schmid": "There was no randomised control. This estimate includes only placental site tumours and cannot establish the effect of surgery alone.",
  "gtn-interval": "There was no randomised control. The interval indicates risk but cannot establish the benefit of adding chemotherapy.",
};

const responseLimits: Record<string, string> = {
  "gtn-weekly": "The GOG trial measured the initial response. Some participants did not complete follow-up.",
  "gtn-yarandi": "Remission after a first drug does not capture what happens after a switch.",
  "gtn-review": "Failure of the first drug does not mean that later treatment will fail.",
  "gtn-multiday": "Complete response does not tell us whether disease will come back.",
  "gtn-trophimmun": "A normal hCG during the study cannot rule out a later relapse.",
};

export const defeaters: Defeater[] = [
  ...Object.entries(limitations).map(([id, text]) => open(id, "no-control", text)),
  ...claims.filter(c => ["complete-response", "hcg-normalisation", "disease-related-treatment-failure"].includes(c.outcome?.endpoint ?? ""))
    .map(c => open(c.id, "surrogate", responseLimits[c.id] ?? "This response measure alone cannot establish lasting disease control.")),
  open(gtn("early"), "denominator", "The early death rates describe entire high-risk cohorts. They cannot tell us the rate among the selected people who started with low-dose EP."),
  open(gtn("interval"), "stage", "The study includes different stages and both tumour types. The pooled estimate cannot give the outlook for a particular stage and type."),
  open(gtn("weekly"), "schedule", "The comparison used weekly methotrexate. It cannot settle the choice for multi-day schedules."),
  open(gtn("review"), "heterogeneity", "The review combines different schedules and includes the weekly trials shown here. It is not independent confirmation."),
  open(gtn("folinic"), "population", "The trial excluded the upper end of the low-risk range.", { quote: {
    label: "Jiang and colleagues, eligibility", url: "https://pubmed.ncbi.nlm.nih.gov/40543844/", checkedOn,
    text: "This multicenter, randomized, controlled trial enrolled patients with International Federation of Gynecology and Obstetrics (FIGO) stage I-III, low-risk GTN (FIGO 2000 prognostic scores 0-4) across eight centers in China (ClinicalTrials.gov identifier: NCT04562558).",
  } }),
  open(gtn("multiday"), "accrual", "The study closed early. The reported rates cannot establish equivalence or superiority.", { quote: {
    label: "Schink and colleagues, recruitment", url: "https://pubmed.ncbi.nlm.nih.gov/32460997/", checkedOn,
    text: "The study was closed for low accrual rate (target 384, actual accrual 57), precluding statistical analysis of the primary objective.",
  } }),
];
