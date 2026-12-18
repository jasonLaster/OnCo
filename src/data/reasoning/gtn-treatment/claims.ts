import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { gtn } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const management = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12411817/";
export const staging = "https://pmc.ncbi.nlm.nih.gov/articles/PMC13505264/";

function measured(id: string, statement: string, inference: EvidenceLine["inference"]): ClaimInput {
  const result = gtn(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing GTN binding for " + result);
  const { population, intervention, comparator, endpoint, regimen } = binding;
  return {
    id: result, kind: id === "interval" || id === "schmid" ? "prognosis" : "rate",
    situation: population, intervention, comparator, regimen, statement, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference }],
  };
}

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, text: string, url = management): ClaimInput {
  return {
    id: gtn(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label: url === staging ? "FIGO staging for GTN, 2026" : "FIGO treatment update, 2025", url, text, checkedOn } }],
  };
}

const single = "Low‐risk GTN patients should be treated with one of the single‐agent protocols for methotrexate or actinomycin‐D (Box 3).";
const change = "Chemotherapy should be changed to the alternative single agent if toxicity prevents adequate dosing or if the hCG level plateaus or rises during treatment, indicating resistance.";

export const claims: ClaimInput[] = [
  practice("mtx", s.standard, "folinic", "Methotrexate with folinic acid is a low-risk treatment schedule.",
    "MTX‐FA 8‐day regimen (50 mg MTX IM on days 1, 3, 5, and 7 with folinic acid 15 mg orally 24 h after MTX on days 2, 4, 6, 8); repeated every 2 weeks."),
  practice("act", s.standard, "act", "Dactinomycin is a single-drug option in low-risk disease.", single),
  measured("weekly", "In the GOG trial, complete response was 70% with pulsed dactinomycin and 53% with weekly intramuscular methotrexate.", "randomized-comparison"),
  measured("yarandi", "Yarandi and colleagues reported complete remission in 48.14% with weekly methotrexate and 90% with pulsed dactinomycin.", "randomized-comparison"),
  measured("multiday", "In the trial that closed early, complete response was 88% with multi-day methotrexate and 79% with pulsed dactinomycin.", "randomized-comparison"),
  measured("folinic", "In the randomised trial by Jiang and colleagues for low-risk gestational trophoblastic neoplasia, single-agent complete remission was 72.8% with biweekly pulsed dactinomycin versus 54.4% with eight-day methotrexate and folinic acid (P = 0.0038).", "randomized-comparison"),
  measured("review", "Across the schedules pooled by Cochrane, the risk ratio for first treatment failing was 3.55 for methotrexate compared with dactinomycin.", "systematic-review"),
  practice("act-harms", s.standard, "act", "Dactinomycin can cause hair thinning, nausea and vomiting.",
    "Actinomycin‐D may also be associated with a higher incidence of adverse effects, including some hair thinning, nausea, and vomiting."),
  measured("resistance", "In the multicentre cohort by Braga and colleagues for low-risk gestational trophoblastic neoplasia (FIGO score 5 or 6), 40% (141 of 351) developed resistance to single-agent therapy and required multiagent chemotherapy.", "single-arm"),
  practice("adverse", s.adverse, "emaCo", "Additional risk factors near the upper end of the low-risk range can favour starting with multiple drugs.",
    "Patients with scores of 5 or 6 combined with additional risk factors may benefit from multi‐agent chemotherapy as first‐line treatment.", staging),
  practice("adverse-factors", s.adverse, "emaCo", "The team weighs pretreatment hCG alongside tumour type and sites of spread.",
    "Post‐molar GTN without metastasis but with a pretreatment hCG level of 410 000 IU/L or above.\nEither post‐molar GTN with metastasis or choriocarcinoma without metastasis and a pretreatment hCG of 150 000 IU/L or above.\nChoriocarcinoma with metastasis, with any elevated hCG level.", staging),
  practice("switch-act", s.switchAct, "act", "After methotrexate stops working, dactinomycin may be an option if hCG is low.", change),
  practice("switch-mtx", s.switchMtx, "mtx", "After dactinomycin stops working, a switch to methotrexate may be possible.", change),
  practice("escalate", s.escalate, "emaCo", "When a further single agent is unlikely to work, discuss combination chemotherapy.",
    "The chance of curative treatment strongly depends on the hCG level when actinomycin‐D is initiated. Cutoff levels are regularly updated and physicians should consult local guidelines. Otherwise, multiple agents should be considered."),
  measured("primary", "After primary methotrexate resistance, sustained remission was recorded in 28.6% on dactinomycin and 91.3% on EMA-CO.", "observational-comparison"),
  measured("trophimmun", "In TROPHIMMUN cohort A, hCG returned to normal in 53.3% with avelumab.", "single-arm"),
  practice("avelumab-limit", s.afterMtx, "avelumab", "FIGO does not recommend avelumab as standard treatment after methotrexate failure in low-risk disease.",
    "The complete response rate for avelumab as second‐line treatment for methotrexate‐failed low‐risk patients is only 53%, disappointingly lower than second‐line actinomycin‐D, and is not recommended as standard salvage treatment in low‐risk cases."),
  practice("combination", s.combination, "emaCo", "EMA-CO is the most commonly used combination for high-risk GTN.",
    "High‐risk GTN requires multi‐agent chemotherapy, the most common of which is EMA‐CO (etoposide, methotrexate, actinomycin‐D, cyclophosphamide, vincristine) (Table 3), although the Cochrane Database review failed to conclude which combination was best."),
  measured("bower", "In the Bower and Newlands series, estimated overall survival at 5 years was 86.2% with EMA-CO.", "single-arm"),
  practice("induction", s.induction, "ep", "With very extensive disease, a gentler start aims to reduce the danger of severe bleeding as tumours break down.",
    "For those with massive disease, starting with standard chemotherapy may cause sudden tumor collapse with severe bleeding, metabolic acidosis, myelosuppression, septicemia, and multiple organ failure, any or all of which can result in early death. This is avoided by using initial gentle induction chemotherapy with etoposide 100 mg/m2 and cisplatin 20 mg/m2 on days 1 and 2, repeated weekly for 1–3 weeks before starting normal dose treatment."),
  measured("early", "Early deaths across the whole high-risk group were 0.7% in the era of selective induction and 7.2% in the earlier era.", "observational-comparison"),
  practice("intensive", s.induction, "epEma", "Liver spread or a very high score can change the full-dose combination considered after induction.",
    "For patients with liver metastases, with or without brain involvement, or a very high‐ risk score, EP (etoposide and platinum)/EMA or another more intensive chemotherapy regimen (Box 4), rather than EMA‐CO, may yield a better response and outcome."),
  practice("ep-ema", s.salvage, "epEma", "EP-EMA is a treatment used after resistance to EMA-CO.",
    "Patients with resistance to EMA‐CO are mostly salvaged with paclitaxel and etoposide alternating with paclitaxel and cisplatin (TE/TP) or with EP/EMA."),
  measured("salvage", "In a retrospective series after EMA-CO, 12 of 18 patients reached complete remission with EP-EMA.", "single-arm"),
  practice("checkpoint", s.resistant, "pembro", "Discuss checkpoint immunotherapy after further chemotherapy resistance with a specialist team.",
    "Consequently, the ESGO/GCIG/EOTTD/ISSTD guidelines recommend immunotherapy before HDC in the management pathway."),
  measured("pembro", "In an international review, 43 of 60 people with measurable drug-resistant disease had a complete response with pembrolizumab.", "single-arm"),
  practice("surgery", s.local, "surgery", "Placental site and epithelioid tumours are less sensitive to chemotherapy and hysterectomy is the main treatment.",
    "Both PSTT and ETT are less chemo‐sensitive. Hysterectomy is the primary mode of treatment and also plays an important role in metastatic disease, including solitary lung metastasis."),
  measured("schmid", "In the UK series of placental site tumours confined to the uterus, estimated overall survival at 10 years was 90%.", "single-arm"),
  practice("long", s.longInterval, "review", "A longer interval since pregnancy is an adverse prognostic factor for these tumours.",
    "Two factors in particular—stage IV and an antecedent pregnancy interval of 48 months or longer—are important prognostic factors.", staging),
  measured("interval", "In the UK cohort by Froeling and colleagues of placental site and epithelioid trophoblastic tumours, an interval of at least 48 months since antecedent pregnancy was associated with shorter overall survival (adjusted hazard ratio 14.57, 95% CI 4.17 to 50.96, P < 0.001).", "observational-comparison"),
  practice("advanced", s.spread, "epEma", "EP-EMA is among the combinations used for advanced placental site and epithelioid tumours.",
    "In advanced stages, EP‐EMA or TE/TP are recommended and immunotherapy may be considered."),
];
