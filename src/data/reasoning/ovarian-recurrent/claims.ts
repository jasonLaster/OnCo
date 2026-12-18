import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ae, arms, orr, os, pfs, received, recurrenceRegimen, stop } from "./bindings";
import { absenceClaims } from "./claims-absence";
import {
  afterBev, brcaRelapse, frHigh, frHighAfterBev, germlineBrca, her2Expressing, her2High, noGermlineBrca, parpNaive,
  parpNaiveBrca, parpNaiveHrd, rechallengeBrca, rechallengeNonBrca, resistant, sensitive,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Context = [arm: keyof typeof arms, situation: Situation];
const line = (id: string, applicability: Record<string, string> = {}, overlapNote?: string,
  inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "ovrec-" + id, direction: "supports", inference, applicability, overlapNote });

const imprecise = { imprecise: "The confidence interval includes no survival difference." };
const exploratory = {
  subgroup: "The paper does not state that the subgroup was prespecified.",
  analysis: "The paper labels the subgroup analysis exploratory.",
};
const median = "The medians give the absolute times from the same survival curves.";
const sameCurves = "This estimate comes from the same participants and survival curves.";
const subgroup = "The subgroup is part of the whole trial population.";

// Figures the slice's own result rows do not hold are quoted word for word from where they were read on 2026-12-11.
const quoted = (label: string, url: string, text: string, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ direction: "supports", inference, quote: { label, url, text, checkedOn: "2026-12-11" } });
const pubmed = (pmid: string) => "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/";
const soc1 = (text: string) => quoted("SOC-1, Shi and colleagues, Lancet Oncology 2021, abstract", pubmed("33705695"), text);

const mirasol: Context = ["mirasol", frHigh];
const mirasolBev: Context = ["mirasol", frHighAfterBev];
const soraya: Context = ["soraya", frHighAfterBev];
const aurelia: Context = ["aurelia", resistant];
const rosella: Context = ["rosella", afterBev];
const oceans: Context = ["oceans", sensitive];
const gogBev: Context = ["gog213Bev", sensitive];
const surgery: Context = ["surgery", sensitive];
const solo2: Context = ["olaparib", germlineBrca];
const ariel3: Context = ["rucaparibMaintenance", parpNaive];
const ariel3Brca: Context = ["rucaparibMaintenance", parpNaiveBrca];
const ariel3Hrd: Context = ["rucaparibMaintenance", parpNaiveHrd];
const novaG: Context = ["niraparib", germlineBrca];
const novaN: Context = ["niraparib", noGermlineBrca];
const oreoB: Context = ["olaparib", rechallengeBrca];
const oreoN: Context = ["olaparib", rechallengeNonBrca];
const ariel4: Context = ["ariel4", brcaRelapse];
const dpt02: Context = ["trastuzumabDeruxtecan", her2Expressing];
const dpt02High: Context = ["trastuzumabDeruxtecan", her2High];

function claim(id: string, kind: "effect" | "safety" | "rate", [arm, situation]: Context, endpoint: Endpoint,
  statement: string, evidence: Line[]): ClaimInput {
  return { id: "ovrec-" + id, kind, situation, ...arms[arm], outcome: { endpoint }, statement, evidence };
}

function safety(id: string, context: Context, statement: string, endpoint: Endpoint = ae, inference: Line["inference"] = "rate-description") {
  return claim(id, "safety", context, endpoint, statement, [line(id, {}, undefined, inference)]);
}

export const claims: ClaimInput[] = [
  claim("mirasol-os", "effect", mirasol, os,
    "For platinum-resistant high-grade serous ovarian cancer with high folate receptor alpha expression after one to three earlier regimens, mirvetuximab soravtansine prolonged overall survival compared with investigator-choice chemotherapy. Median survival was 16.46 versus 12.75 months.",
    [line("mirasol-os-hr"), line("mirasol-os-median", {}, median)]),
  claim("mirasol-pfs", "effect", mirasol, pfs,
    "Median progression-free survival assessed by the investigators was 5.62 months with mirvetuximab soravtansine and 3.98 months with chemotherapy, a hazard ratio for progression or death of 0.65. The journal abstract states no hazard ratio for this endpoint, and the posted trial registry analysis gives 0.63.",
    [line("mirasol-pfs-median"), line("mirasol-pfs-test", {}, "The prespecified test reports the same comparison in the same participants."),
      quoted("Systematic review of mirvetuximab soravtansine, International Journal of Molecular Sciences 2026, abstract", pubmed("42450158"),
        "Notably, the phase III MIRASOL trial demonstrated improved survival outcomes with MIRV over standard chemotherapy, extending median overall survival (16.46 vs. 12.75 months; HR 0.67) and progression-free survival (5.62 vs. 3.98 months; HR 0.65), with an objective response rate (ORR) of 42.3% versus 15.9%."),
      quoted("MIRASOL, ClinicalTrials.gov posted results, progression-free survival", "https://clinicaltrials.gov/api/v2/studies/NCT04209855",
        '"paramType":"Cox Proportional Hazard","paramValue":"0.63","ciPctValue":"95","ciNumSides":"TWO_SIDED","ciLowerLimit":"0.513","ciUpperLimit":"0.785"')]),
  claim("mirasol-orr", "effect", mirasol, orr,
    "Objective responses occurred in 42.3% with mirvetuximab soravtansine and 15.9% with chemotherapy.",
    [line("mirasol-orr")]),
  claim("mirasol-prior-bev-os", "effect", mirasolBev, os,
    "In the exploratory subgroup with earlier bevacizumab exposure, the hazard ratio for overall survival was 0.74 in favour of mirvetuximab soravtansine.",
    [line("mirasol-prior-bev-os", { ...imprecise, ...exploratory }, undefined, "randomized-subgroup")]),
  claim("mirasol-prior-bev-pfs", "effect", mirasolBev, pfs,
    "In the exploratory subgroup with earlier bevacizumab exposure, the hazard ratio for investigator-assessed progression-free survival was 0.64 in favour of mirvetuximab soravtansine.",
    [line("mirasol-prior-bev-pfs", exploratory, undefined, "randomized-subgroup")]),
  safety("mirasol-grade3", mirasol,
    "Adverse events of grade 3 or higher occurred in 41.7% with mirvetuximab soravtansine and 54.1% with investigator-choice chemotherapy."),
  safety("mirasol-ocular", mirasol,
    "Ocular adverse events of any grade occurred in 122 participants (56.0%) given mirvetuximab soravtansine."),
  safety("mirasol-ocular-stop", mirasol,
    "Ocular adverse events led 4 participants (1.8%) to stop mirvetuximab soravtansine.", stop),
  claim("soraya-orr", "rate", soraya, orr,
    "In a single-arm cohort given mirvetuximab soravtansine after earlier bevacizumab, the investigator-assessed confirmed response rate was 32.4%.",
    [line("soraya-orr", {}, undefined, "single-arm")]),
  safety("soraya-ocular", soraya,
    "Blurred vision or keratopathy of any grade occurred in 55 of 106 participants (52%) in the single-arm cohort.", ae, "single-arm"),
  safety("soraya-stop", soraya,
    "Treatment-related adverse events led 9% of the single-arm cohort to stop treatment.", stop, "single-arm"),
  claim("aurelia-pfs", "effect", aurelia, pfs,
    "Adding bevacizumab to single-agent chemotherapy lengthened median progression-free survival from 3.4 to 6.7 months in platinum-resistant ovarian cancer.",
    [line("aurelia-pfs-hr"), line("aurelia-pfs-median", {}, median)]),
  claim("aurelia-os", "effect", aurelia, os,
    "Median overall survival was 16.6 months with bevacizumab plus chemotherapy and 13.3 months with chemotherapy alone, a difference that did not reach statistical significance.",
    [line("aurelia-os-hr", imprecise), line("aurelia-os-median", {}, median)]),
  claim("aurelia-orr", "effect", aurelia, orr,
    "Objective response by RECIST occurred in 27.3% with bevacizumab plus chemotherapy and 11.8% with chemotherapy alone.",
    [line("aurelia-orr")]),
  safety("aurelia-gi-perforation", aurelia,
    "In AURELIA, gastrointestinal perforation occurred in 2.2% of participants given bevacizumab plus chemotherapy."),
  claim("rosella-pfs", "effect", rosella, pfs,
    "In ROSELLA (GOG-3073) for platinum-resistant ovarian cancer after bevacizumab, blinded independent central review progression-free survival was longer with relacorilant plus nab-paclitaxel than nab-paclitaxel alone (median 6.54 versus 5.52 months; hazard ratio 0.70, 95% CI 0.54 to 0.91, P = 0.0076).",
    [line("rosella-pfs-hr"), line("rosella-pfs-median", {}, median)]),
  claim("rosella-os", "effect", rosella, os,
    "In the final ROSELLA (GOG-3073) analysis of platinum-resistant ovarian cancer after bevacizumab, relacorilant plus nab-paclitaxel prolonged overall survival over nab-paclitaxel alone (median 16.0 versus 11.9 months; 18-month survival 46% versus 27%; hazard ratio 0.65, 95% CI 0.51 to 0.83, P = 0.0004).",
    [line("rosella-os-final-hr"), line("rosella-os-final-median", {}, median),
      line("rosella-os-final-18m", {}, "The landmark gives an absolute survival probability in the same participants.")]),
  safety("rosella-neutropenia", ["rosella", afterBev],
    "In ROSELLA (GOG-3073), any-grade neutropenia occurred in 64% (121 participants) given relacorilant plus nab-paclitaxel."),
  claim("oceans-pfs", "effect", oceans, pfs,
    "In OCEANS (Aghajanian et al.) for platinum-sensitive recurrent ovarian cancer, adding bevacizumab to gemcitabine and carboplatin lengthened median progression-free survival from 8.4 to 12.4 months (hazard ratio 0.484, 95% CI 0.388 to 0.605, P < 0.0001).",
    [line("oceans-pfs-hr"), line("oceans-pfs-median", {}, median)]),
  claim("oceans-os", "effect", oceans, os,
    "Adding bevacizumab to gemcitabine and carboplatin did not show a survival difference. Median overall survival was 33.6 months with bevacizumab and 32.9 months with placebo.",
    [line("oceans-os-hr"), line("oceans-os-median", {}, median)]),
  claim("oceans-orr", "effect", oceans, orr,
    "Objective response occurred in 78.5% with bevacizumab plus gemcitabine and carboplatin and 57.4% with chemotherapy and placebo.",
    [line("oceans-orr")]),
  claim("gog213-bev-os", "effect", gogBev, os,
    "Adding bevacizumab to platinum-based chemotherapy did not clearly extend overall survival in the primary analysis, with a hazard ratio of 0.829. Median survival was 42.2 versus 37.3 months.",
    [line("gog213-bev-os-hr", imprecise), line("gog213-bev-os-median", {}, median),
      line("gog213-bev-os-audited", {}, "The audited analysis re-estimates the same comparison in the same participants.")]),
  safety("gog213-bev-hypertension", ["gog213Bev", sensitive],
    "Hypertension of grade 3 or worse occurred in 12% with bevacizumab plus chemotherapy and 1% with chemotherapy alone."),
  claim("gog213-surgery-os", "effect", surgery, os,
    "In a trial of secondary cytoreductive surgery before chemotherapy, median overall survival was 50.6 months with surgery and 64.7 months with chemotherapy alone, a hazard ratio of 1.29 that did not show a survival benefit from surgery.",
    [line("gog213-surgery-os-hr", imprecise), line("gog213-surgery-os-median", {}, median)]),
  claim("desktop3-os", "effect", surgery, os,
    "In first platinum-sensitive relapse with a positive AGO score, secondary cytoreductive surgery before chemotherapy prolonged overall survival. Median survival was 53.7 versus 46.0 months.",
    [line("desktop3-os-hr"), line("desktop3-os-median", {}, median)]),
  claim("solo2-pfs", "effect", solo2, pfs,
    "Olaparib maintenance lengthened median progression-free survival from 5.5 to 19.1 months in platinum-sensitive relapsed ovarian cancer with a germline BRCA mutation.",
    [line("solo2-pfs-hr"), line("solo2-pfs-median", {}, median)]),
  claim("solo2-os", "effect", solo2, os,
    "Median overall survival was 51.7 months with olaparib and 38.8 months with placebo, a difference that did not reach statistical significance.",
    [line("solo2-os-hr"), line("solo2-os-median", {}, median)]),
  claim("solo2-subsequent-parp", "rate", solo2, received,
    "In the placebo group, 38% later received a PARP inhibitor.",
    [line("solo2-subsequent-parp", {}, undefined, "rate-description")]),
  safety("solo2-anaemia", ["olaparib", germlineBrca], "Anaemia of grade 3 or worse occurred in 21% with olaparib and 2% with placebo."),
  safety("solo2-fatal-mds-aml", ["olaparib", germlineBrca],
    "Treatment-emergent adverse events with a fatal outcome occurred in 4% of olaparib recipients, and some were attributed to myelodysplastic syndrome or acute myeloid leukaemia."),
  claim("ariel3-pfs", "effect", ariel3, pfs,
    "In ARIEL3 (Coleman et al.) for platinum-sensitive ovarian cancer responding to platinum without earlier PARP inhibitor treatment, rucaparib maintenance lengthened median progression-free survival from 5.4 to 10.8 months in the intention-to-treat population (hazard ratio 0.36, 95% CI 0.30 to 0.45, P < 0.0001).",
    [line("ariel3-pfs-itt-hr"), line("ariel3-pfs-itt-median", {}, median)]),
  claim("ariel3-pfs-brca", "effect", ariel3Brca, pfs,
    "In the BRCA-mutant group, rucaparib maintenance lengthened median progression-free survival from 5.4 to 16.6 months.",
    [line("ariel3-pfs-brca-hr"), line("ariel3-pfs-brca-median", {}, median)]),
  claim("ariel3-pfs-hrd", "effect", ariel3Hrd, pfs,
    "In the homologous recombination deficient group, which includes the BRCA-mutant group, the hazard ratio for progression or death with rucaparib was 0.32.",
    [line("ariel3-pfs-hrd-hr")]),
  safety("ariel3-grade3", ariel3,
    "Treatment-emergent adverse events of grade 3 or higher occurred in 56% with rucaparib and 15% with placebo."),
  claim("nova-pfs-gbrca", "effect", novaG, pfs,
    "In the germline BRCA mutation cohort, niraparib maintenance reduced the hazard of progression or death, with a hazard ratio of 0.27.",
    [line("nova-pfs-gbrca-hr")]),
  claim("nova-pfs-nongbrca", "effect", novaN, pfs,
    "In the cohort without a germline BRCA mutation, niraparib maintenance reduced the hazard of progression or death, with a hazard ratio of 0.45.",
    [line("nova-pfs-nongbrca-hr")]),
  { ...claim("nova-os-gbrca", "effect", novaG, os,
    "In the germline BRCA mutation cohort, the overall survival hazard ratio was 0.85 and did not show a survival difference.",
    [line("nova-os-gbrca-hr", imprecise)]), regimen: recurrenceRegimen },
  { ...claim("nova-os-nongbrca", "effect", novaN, os,
    "In the cohort without a germline BRCA mutation, the overall survival hazard ratio was 1.06. Median survival was 31.0 months with niraparib and 34.8 months with placebo.",
    [line("nova-os-nongbrca-hr", imprecise), line("nova-os-nongbrca-median", {}, median)]), regimen: recurrenceRegimen },
  claim("oreo-pfs-brca", "effect", oreoB, pfs,
    "After an earlier PARP inhibitor, olaparib retreatment lengthened median progression-free survival from 2.8 to 4.3 months in the BRCA-mutated cohort.",
    [line("oreo-pfs-brca-hr"), line("oreo-pfs-brca-median", {}, median)]),
  claim("oreo-pfs-nonbrca", "effect", oreoN, pfs,
    "After an earlier PARP inhibitor, olaparib retreatment lengthened median progression-free survival from 2.8 to 5.3 months in the non-BRCA-mutated cohort.",
    [line("oreo-pfs-nonbrca-hr"), line("oreo-pfs-nonbrca-median", {}, median)]),
  claim("ariel4-pfs", "effect", ariel4, pfs,
    "In relapsed BRCA-mutated ovarian carcinoma after at least two chemotherapy regimens, rucaparib lengthened median progression-free survival from 5.7 to 7.4 months compared with chemotherapy.",
    [line("ariel4-pfs-hr"), line("ariel4-pfs-median", {}, median)]),
  claim("ariel4-os", "effect", ariel4, os,
    "Median overall survival was 19.4 months with rucaparib and 25.4 months with chemotherapy, a hazard ratio of 1.3 that did not favour rucaparib.",
    [line("ariel4-os-hr"), line("ariel4-os-median", {}, median)]),
  claim("ariel4-crossover", "rate", ariel4, received,
    "In the chemotherapy group, 80 of 116 patients (69%) crossed over to receive rucaparib.",
    [line("ariel4-crossover", {}, undefined, "rate-description")]),
  claim("dpt02-ovarian-orr", "rate", dpt02, orr,
    "In the ovarian cancer cohort of a single-arm trial of trastuzumab deruxtecan in HER2-expressing tumours, 45.0% (18 of 40) had an investigator-assessed confirmed objective response.",
    [line("dpt02-ovarian-orr", {}, undefined, "single-arm")]),
  claim("dpt02-ovarian-ihc3-orr", "rate", dpt02High, orr,
    "In DESTINY-PanTumor02 (Lee et al.), investigator-assessed confirmed objective response occurred in 63.6% (7 of 11, 95% CI 30.8% to 89.1%) of ovarian tumours with central HER2 IHC 3+ expression.",
    [line("dpt02-ovarian-ihc3-orr", {}, undefined, "single-arm")]),
  safety("dpt02-ild", dpt02, "Adjudicated drug-related interstitial lung disease occurred in 10.5% across all tumour types in the single-arm trial.", ae, "single-arm"),
  safety("dpt02-gyn-ild", dpt02, "In DESTINY-PanTumor02 (Lee et al.), adjudicated interstitial lung disease or pneumonitis occurred in 13 patients (10.8%) across the endometrial, cervical and ovarian cohorts, including one grade 5 fatal event.", ae, "single-arm"),
  {
    id: "ovrec-soc1-pfs", kind: "effect", situation: sensitive, ...arms.surgery, outcome: { endpoint: pfs },
    statement: "In a randomised trial in China of secondary cytoreductive surgery before chemotherapy, median progression-free survival was 17.4 months with surgery and 11.9 months with chemotherapy alone, a hazard ratio of 0.58.",
    evidence: [soc1("Median progression-free survival was 17·4 months (95% CI 15·0-19·8) in the surgery group and 11·9 months (10·0-13·8) in the no surgery group (hazard ratio [HR] 0·58; 95% CI 0·45-0·74; p<0·0001).")],
  },
  {
    id: "ovrec-soc1-os", kind: "effect", situation: sensitive, ...arms.surgery, outcome: { endpoint: os },
    statement: "At its interim analysis, the same trial did not show a difference in overall survival. Median survival was 58.1 months with surgery and 53.9 months without, a hazard ratio of 0.82.",
    evidence: [soc1("At the interim overall survival analysis, median overall survival was 58·1 months (95% CI not estimable to not estimable) in the surgery group and 53·9 months (42·2-65·5) in the no surgery group (HR 0·82, 95% CI 0·57-1·19).")],
  },
  {
    id: "ovrec-indirect-resistant-folate", kind: "translation", situation: frHighAfterBev,
    statement: "Both mirvetuximab soravtansine and relacorilant with nab-paclitaxel prolonged survival against chemotherapy in platinum-resistant disease. The trials do not establish which is better for a person who could receive either.",
    premises: ["ovrec-mirasol-os", "ovrec-rosella-os", "ovrec-no-mirv-vs-relacorilant"],
    assumptions: [{
      id: "trial-estimates-comparable", kind: "effect-homogeneity",
      statement: "The trials differed in the chemotherapy control, the folate receptor alpha requirement and earlier treatment, so their estimates are not directly comparable.",
      from: ["ovrec-mirasol-os", "ovrec-rosella-os"],
      bridges: ["priorBevacizumab", "ovarianGrade", "folateReceptorAlpha"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "ovrec-no-mirv-vs-relacorilant",
    }],
  },
  {
    id: "ovrec-surgery-conflict", kind: "translation", situation: sensitive,
    statement: "Randomised trials of secondary cytoreductive surgery disagree on survival. One found longer survival, one did not, and a third found longer time without progression while its interim survival analysis did not show a difference. The trials do not settle which people with platinum-sensitive relapse benefit.",
    premises: ["ovrec-desktop3-os", "ovrec-gog213-surgery-os", "ovrec-soc1-pfs", "ovrec-soc1-os"],
    outcome: { endpoint: "overall-survival" },
    assumptions: [{
      id: "progression-result-read-beside-survival", kind: "endpoint-equivalence",
      statement: "One trial's longer time without progression is read beside the survival results as part of one question about survival. The trials selected patients differently: a positive AGO score, the surgeon's judgement of resectability, and a prediction score combined with PET-CT imaging.",
      from: ["ovrec-soc1-pfs"],
      bridges: ["endpoint"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
  {
    id: "ovrec-parp-progression-vs-survival", kind: "translation", situation: sensitive,
    statement: "Maintenance PARP inhibitors lengthened progression-free survival by large margins, while survival gains were smaller or were not shown. The survival value of maintenance is less certain than its progression-free benefit.",
    premises: ["ovrec-solo2-pfs", "ovrec-solo2-os", "ovrec-nova-os-nongbrca"],
    outcome: { endpoint: "overall-survival" },
    assumptions: [{
      id: "progression-gain-read-against-survival", kind: "endpoint-equivalence",
      statement: "The progression-free survival gain is read against overall survival. Later PARP inhibitor use in the control group and the cohorts' different BRCA status limit what the survival results can show.",
      from: ["ovrec-solo2-pfs"],
      bridges: ["endpoint"], carries: "direction-only", failsTo: "smaller-effect",
    }],
  },
  ...absenceClaims,
];
