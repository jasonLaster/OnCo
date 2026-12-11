import type { Defeater } from "@/lib/reasoning/argument";
import { limitedCpg3, riskBands } from "./claims-practice";

export const defeaters: Defeater[] = [
  {
    id: "prostate-risk-band-shortcut", target: { claim: "prostate-risk" }, kind: "undercutting", status: "open",
    statement: "The aid maps the older intermediate risk band to CPG 2 or 3. NICE says some people in that band now fall in CPG 1. Only the team-assigned group should drive the choice.",
    basis: { quote: riskBands },
  },
  {
    id: "prostate-box-population", target: { claim: "prostate-box" }, kind: "undercutting", status: "residual",
    statement: "NICE cautions that few participants had CPG 3. The group-specific balance of harms and benefits may differ from the pooled figures.",
    basis: { quote: limitedCpg3 },
  },
  {
    id: "prostate-high-risk-measured", target: { claim: "prostate-high" }, kind: "rebutting", status: "open",
    statement: "The aid says these outcomes were never measured in men like those with CPG 4 or 5. The later Cambridge classification identified high-risk participants. Their inclusion does not make the pooled estimates specific to high risk.",
    basis: { quote: { label: "Hamdy et al., NEJM 2023, Results, baseline characteristics", checkedOn: "2026-12-11", url: "https://doi.org/10.1056/NEJMoa2214122",
      text: "Contemporary risk-stratification tools revealed that 369 men (24.1%) had intermediate disease and 147 (9.6%) had high-risk disease, according to the D’Amico criteria; the corresponding values were 428 (26.4%) and 40 (2.5%), respectively, according to the CAPRA criteria, and 337 (20.5%) and 144 (8.8%), respectively, according to the Cambridge Prognostic Group criteria (Table S1 in the Supplementary Appendix)." } },
  },
  {
    id: "prostate-radiation-exposure", target: { claim: "prostate-erections" }, kind: "undercutting", status: "residual",
    statement: "The earlier ProtecT corpus summary describes a fixed six months of hormone therapy. The trial allowed three to six months. The radiotherapy arm cannot isolate radiation effects from those of hormone treatment.",
    basis: { quote: { label: "Hamdy et al., NEJM 2023, Methods", checkedOn: "2026-12-11", url: "https://doi.org/10.1056/NEJMoa2214122",
      text: "Radiotherapy was delivered along with neoadjuvant androgen-deprivation therapy for 3 to 6 months with three-dimensional conformal radiotherapy at 74 Gy in 37 fractions." } },
  },
  {
    id: "prostate-cpg1-unsuitable", target: { claim: "prostate-cpg1" }, kind: "undercutting", status: "open",
    statement: "The headline limits radical treatment to people who prefer it. The recommendation also allows it when surveillance is unsuitable.",
    basis: { quote: { label: "NICE NG131, 1.3.8", checkedOn: "2026-12-11", url: "https://www.nice.org.uk/guidance/ng131/chapter/Recommendations",
      text: "consider radical prostatectomy or radical radiotherapy if active surveillance is not suitable or acceptable to the person." } },
  },
  {
    id: "prostate-monitoring-protocol", target: { claim: "prostate-protect-spread" }, kind: "undercutting", status: "residual",
    statement: "The active monitoring strategy in ProtecT cannot supply a precise metastasis rate for today's MRI-based surveillance protocol.",
    basis: { claim: "prostate-surveillance" },
  },
  {
    id: "prostate-no-equivalence", target: { claim: "prostate-protect-deaths" }, kind: "undercutting", status: "residual",
    statement: "The earlier corpus summary calls mortality equal. A non-significant test with few deaths cannot establish equivalence or rule out individual benefit.",
    basis: { result: "protect-pc-deaths-15y" },
  },
  {
    id: "prostate-sexual-ranking", target: { claim: "prostate-box-sexual" }, kind: "undercutting", status: "open",
    statement: "The card ranks radiotherapy worse than monitoring without a time limit. At six years the reported proportions with moderate or severe problems go in the opposite direction. The ability to have intercourse is a separate outcome.",
    basis: { claim: "prostate-box-sexual" },
  },
  {
    id: "prostate-bowel-trajectory", target: { claim: "prostate-box-bowel" }, kind: "undercutting", status: "open",
    statement: "The card infers steady worsening from early impact on quality of life and late leakage. These are different measures and the six-year quality of life figures show less impact with radiation than at six months.",
    basis: { claim: "prostate-leakage" },
  },
  {
    id: "prostate-timetable-strength", target: { claim: "prostate-surveillance" }, kind: "undercutting", status: "open",
    statement: "The card presents a fixed timetable and omits qualifications from the quoted table. NICE says to consider the protocol and specifies reassessment for concerning changes.",
    basis: { quote: { label: "NICE NG131, 1.3.14", checkedOn: "2026-12-11", url: "https://www.nice.org.uk/guidance/ng131/chapter/Recommendations",
      text: "Consider using the protocol in table 2 for people who have chosen active surveillance." } },
  },
  {
    id: "prostate-docetaxel-routing", target: { claim: "prostate-docetaxel" }, kind: "undercutting", status: "open",
    statement: "Routing by CPG alone includes people classified on PSA above 20 alone who may fall short of the PSA threshold above 40 for this discussion. Starting long-term hormone therapy and other illnesses also matter.",
    basis: { claim: "prostate-risk" },
  },
  {
    id: "prostate-pivot-denominator", target: { result: "pivot-os-2020" }, kind: "undermining", status: "open",
    statement: "The extended abstract prints 346 assigned to surgery versus 364 in the earlier report. The indexed corrigendum has no abstract. The analysis retains the printed hazard ratio without inferring arm sizes.",
    basis: { result: "pivot-os-2017" },
  },
  {
    id: "prostate-detection-inference", target: { claim: "prostate-spcg4" }, kind: "undercutting", status: "residual",
    statement: "The roadmap attributes the contrasting trial results to detection and aggressiveness. Detection was not randomised across trials, and watchful waiting, observation and active monitoring differ.",
    basis: { claim: "prostate-pivot-specific" },
  },
];
