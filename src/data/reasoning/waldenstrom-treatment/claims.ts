import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, monitoring } from "./bindings";
import { bruin, first, mutated, observation, venetoclax, wild } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
function source(pmid: string, label: string, text: string, inference: Line["inference"] = "guideline"): Line {
  return { direction: "supports", inference, quote: { label, text, checkedOn: "2026-12-12", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` } };
}
function line(result: string, inference: Line["inference"], applicability?: Record<string, string>, overlapNote?: string): Line {
  return { result, inference, direction: "supports", applicability, overlapNote };
}
function claim(id: string, arm: keyof typeof arms, situation: Situation, endpoint: Endpoint, statement: string,
  applicability?: Record<string, string>, more: Line[] = []): ClaimInput {
  const { intervention, comparator, comparatorKind } = arms[arm];
  const single = comparatorKind === "none";
  const safety = endpoint === "adverse-event";
  return {
    id, situation, statement, intervention, comparator, outcome: { endpoint },
    kind: safety ? "safety" : single ? "rate" : "effect",
    evidence: [line(id, single ? "single-arm" : safety ? "rate-description" : "randomized-comparison", applicability), ...more],
  };
}

const innovate = { wmSetting: "The trial pooled first treatment and recurrence. Previous rituximab required at least a minor response to the last rituximab regimen." };
const ven = { wmSetting: "The estimate includes patients with and without previous BTK inhibition. It is not specific to treatment after a covalent inhibitor." };

export const claims: ClaimInput[] = [
  claim("wm-aspen-primary", "aspen", mutated, "objective-response",
    "In ASPEN, complete or very good partial responses occurred in 28% with zanubrutinib and 19% with ibrutinib. The primary difference was not statistically significant. At later follow-up the rates were 36.3% and 25.3%.", undefined,
    [line("wm-aspen-updated", "randomized-comparison", undefined, "Longer follow-up of the same randomised patients describes response depth after the primary analysis.")]),
  claim("wm-aspen-af", "aspen", mutated, "adverse-event",
    "In ASPEN cohort 1 for symptomatic MYD88 L265P Waldenström macroglobulinaemia, any-grade atrial fibrillation or flutter occurred in 7.9% with zanubrutinib versus 23.5% with ibrutinib."),
  claim("wm-aspen-neutropenia", "aspen", mutated, "adverse-event",
    "In ASPEN cohort 1 for symptomatic MYD88 L265P Waldenström macroglobulinaemia, any-grade neutropenia occurred in 34.7% with zanubrutinib versus 20.4% with ibrutinib."),
  {
    id: "wm-aspen-bleeding", kind: "safety", situation: mutated, outcome: { endpoint: "adverse-event" },
    intervention: arms.aspen.intervention, comparator: arms.aspen.comparator,
    statement: "The primary ASPEN report found less bleeding with zanubrutinib than with ibrutinib.",
    evidence: [source("32731259", "ASPEN primary safety report",
      "Atrial fibrillation, contusion, diarrhea, peripheral edema, hemorrhage, muscle spasms, and pneumonia, as well as adverse events leading to treatment discontinuation, were less common among zanubrutinib recipients.", "rate-description")],
  },
  claim("wm-aspen-wild-deep", "wild", wild, "objective-response",
    "With zanubrutinib alone, 30.8% of evaluable patients with wild-type disease had a complete or very good partial response at final analysis. The earlier report recorded a major response in 50%.", undefined,
    [line("wm-aspen-wild-major", "single-arm", undefined, "The earlier report gives a different threshold for the same group, counting partial responses too.")]),
  {
    id: "wm-aspen-wild-bleeding", kind: "safety", situation: wild, outcome: { endpoint: "adverse-event" },
    intervention: arms.wild.intervention,
    statement: "Major bleeding occurred in the separate zanubrutinib cohort, which included people with unknown mutation status.",
    evidence: [source("33284944", "ASPEN cohort 2 safety report",
      "Treatment-emergent hypertension, atrial fibrillation, and major hemorrhages were reported in 3, 1 and 2 patients (including 1 concurrent with enoxaparin therapy), respectively.", "single-arm")],
  },
  claim("wm-innovate-pfs", "innovate", first, "progression-free-survival",
    "Adding ibrutinib to rituximab delayed progression or death compared with placebo and rituximab. At 30 months, 82% versus 28% were alive without progression. The final hazard ratio was 0.25.", innovate,
    [line("wm-innovate-landmark", "randomized-comparison", innovate, "The first report gives absolute rates at a fixed time in the same randomised population.")]),
  claim("wm-innovate-af", "innovate", first, "adverse-event",
    "Grade 3 or higher atrial fibrillation occurred in 12% with ibrutinib plus rituximab and 1% with placebo plus rituximab.", innovate),
  claim("wm-innovate-bleeding", "innovate", first, "adverse-event",
    "Major bleeding occurred in 4% of each group in the primary iNNOVATE report.", innovate),
  claim("wm-innovate-flare", "innovate", first, "adverse-event",
    "In iNNOVATE, IgM flare of any grade occurred in 8% with ibrutinib plus rituximab and 47% with placebo plus rituximab.", innovate),
  claim("wm-stil-pfs", "stil", first, "progression-free-survival",
    "In the pooled StiL NHL1 per-protocol population (45 months median follow-up), bendamustine plus rituximab prolonged progression-free survival over R-CHOP (median 69.5 versus 31.2 months; hazard ratio 0.58, 95% CI 0.44 to 0.74, P < 0.0001); the abstract gives no separate Waldenström estimate.", {
      cancer: "The per-protocol comparison pools advanced indolent and mantle cell lymphomas.",
      wmSetting: "The whole trial was first-line. The estimate includes other lymphoma types with different treatment indications.",
    }),
  claim("wm-drc-response", "drc", first, "objective-response",
    "With dexamethasone, rituximab and cyclophosphamide, 83% responded, including minor responses."),
  claim("wm-drc-neutropenia", "drc", first, "adverse-event",
    "In the single-arm DRC trial by Dimopoulos and colleagues for previously untreated Waldenström macroglobulinaemia, grade 3 or 4 neutropenia occurred in 9% of patients."),
  claim("wm-bruin-response", "bruin", bruin, "objective-response",
    "In BRUIN, the response rate with pirtobrutinib was 81% among people previously treated with a covalent BTK inhibitor."),
  claim("wm-bruin-toxicity", "bruin", bruin, "adverse-event",
    "In BRUIN for relapsed or refractory Waldenström macroglobulinaemia, grade 3 or higher treatment-emergent adverse events occurred in 71% (57 patients) on pirtobrutinib, with 5 deaths (6%) during treatment including 1 treatment-related death from necrotising pneumonia.",
    { wmSetting: "Safety was reported across both prior covalent inhibitor exposure groups." }),
  claim("wm-venetoclax-response", "venetoclax", venetoclax, "objective-response",
    "The overall response rate with venetoclax was 84% across patients with and without prior BTK inhibition.", ven),
  claim("wm-venetoclax-neutropenia", "venetoclax", venetoclax, "adverse-event",
    "In the single-arm phase 2 trial by Castillo and colleagues for previously treated MYD88 L265P Waldenström macroglobulinaemia, grade 3 or higher treatment-related neutropenia occurred in 45% (14 patients) on venetoclax.", ven),
  {
    id: "wm-observation", kind: "practice", situation: observation, intervention: monitoring,
    statement: "The consensus panel favours watchful waiting for people without symptoms whose blood cell production is preserved and whose IgM is not critically high.",
    evidence: [source("37099027", "IWWM consensus on observation",
      "The panel reiterated that watchful waiting remains the gold standard for asymptomatic patients without critically elevated IgM or compromised hematopoietic function.")],
  },
  {
    id: "wm-br-practice", kind: "practice", situation: first, intervention: arms.stil.intervention,
    statement: "The consensus panel lists bendamustine and rituximab as a fixed-duration first treatment for symptomatic Waldenström macroglobulinaemia.",
    evidence: [source("37099027", "IWWM consensus on first treatment",
      "For first-line treatment, chemoimmunotherapy (CIT) regimens such as dexamethasone, cyclophosphamide, rituximab (DRC), or bendamustine, rituximab (Benda-R) continue to play a central role in managing WM, as they are effective, of fixed duration, generally well-tolerated, and affordable.")],
  },
];
