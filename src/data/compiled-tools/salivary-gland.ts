import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import { asco, checkedOn, esmo } from "@/data/reasoning/salivary-gland/claims";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };

export const salivaryGlandConfig: CompileConfig = {
  cancerId: "salivary-gland",
  entityIds: ["salivary-gland", "adenoid-cystic-carcinoma", "salivary-duct-carcinoma", "mucoepidermoid-carcinoma"],
  title: "Salivary gland carcinoma treatment evidence",
  short: "Salivary gland cancer by type and test results",
  lede: "Start with the tumour type and treatment question your team has confirmed. For cancer that has returned or spread, the speed of growth and the exact test results can change the discussion.",
  icon: "layers",
  guideline: { label: "OnCo decision model for salivary gland carcinoma",
    url: "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning/salivary-gland/decision.ts" },
  questions: [
    { id: "setting", label: "Which situation fits now?", icon: "layers",
      hint: "ACC means adenoid cystic carcinoma. Use the postoperative ACC choice regardless of margins. The drug questions are for recurrent or metastatic disease when your team is considering systemic treatment.",
      options: [
        { value: "surgery", label: "Localised or locally advanced cancer that can be removed", set: { salivarySetting: ["resectable"] } },
        { value: "high", label: "After surgery, non-ACC with high grade, T3–4, positive margin, spread along nerves, lymphatic or blood vessel invasion, or involved nodes", set: { salivarySetting: ["high-risk"] } },
        { value: "close", label: "After surgery, non-ACC with only close margins or intermediate grade", set: { salivarySetting: ["close"] } },
        { value: "post-acc", label: "After surgery for ACC", set: { salivarySetting: ["resected-acc"] } },
        { value: "duct", label: "Recurrent or metastatic salivary duct carcinoma", set: { salivarySetting: ["duct"] } },
        { value: "secretory", label: "Recurrent or metastatic secretory carcinoma (MASC)", set: { salivarySetting: ["secretory"] } },
        { value: "other-type", label: "Another recurrent or metastatic non-ACC, including high-grade adenocarcinoma", set: { salivarySetting: ["other-non-acc"] } },
        { value: "lung", label: "ACC with small, stable or slowly growing lung deposits only, no symptoms and no local recurrence", set: { salivarySetting: ["acc-lung"] } },
        { value: "growth", label: "Recurrent or metastatic ACC with progression in the past 9 months requiring a drug discussion", set: { salivarySetting: ["acc-progressive"] } },
        { value: "symptoms", label: "Recurrent or metastatic ACC with worsening symptoms requiring a drug discussion, recent scan growth unclear", set: { salivarySetting: ["acc-symptoms"] } },
        { value: "other", label: "Another situation", set: { salivarySetting: ["other"] } }, unknown,
      ] },
    { id: "ar", label: "For non-ACC, did your team confirm a positive androgen receptor (AR) test?", icon: "scan", options: [
      { value: "yes", label: "AR positive", set: { salivaryAr: ["positive"] } },
      { value: "no", label: "AR negative", set: { salivaryAr: ["negative"] } }, unknown,
    ] },
    { id: "her2", label: "Which HER2 findings are confirmed?", icon: "scan",
      hint: "IHC measures protein staining. ISH looks for extra gene copies. If both are confirmed, choose both.", options: [
        { value: "ihc", label: "IHC 3+ alone confirmed", set: { salivaryHer2: ["ihc"] } },
        { value: "ish", label: "Amplified by ISH without confirmed IHC 3+", set: { salivaryHer2: ["amplified"] } },
        { value: "both", label: "Both IHC 3+ and amplification", set: { salivaryHer2: ["both"] } },
        { value: "no", label: "Neither finding", set: { salivaryHer2: ["negative"] } }, unknown,
      ] },
    { id: "ntrk", label: "Has testing confirmed an NTRK gene fusion?", icon: "scan", options: [
      { value: "yes", label: "Fusion confirmed", set: { salivaryNtrk: ["fusion"] } },
      { value: "no", label: "Fusion absent", set: { salivaryNtrk: ["absent"] } }, unknown,
    ] },
    { id: "prior", label: "For the US T-DXd discussion, are all of these conditions met?", icon: "bag",
      hint: "An adult with unresectable or metastatic disease, prior systemic treatment and no satisfactory alternative according to the treating team.", options: [
        { value: "yes", label: "All confirmed", set: { salivaryPrior: ["no-alternative"] } },
        { value: "no", label: "Conditions not met", set: { salivaryPrior: ["other"] } }, unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "What did the pathologist find at the edges of the tumour, along nerves and in the lymph nodes?",
    "Would additional testing for fusions or other changes affect my choices?",
    "What change on a scan or in my symptoms would make treatment worthwhile now?",
  ],
  notes: [
    "A close margin and a positive margin carry different implications. Ask your team to explain the wording in the report.",
    "If both AR and HER2 are positive, the studies here cannot tell you which to target first. Ask about the pace of growth, prior treatment, side effects and trial access.",
    "Ask whether testing for RET fusions, BRAF V600E, high tumour mutational burden or microsatellite instability is appropriate. This aid does not match treatments to those results.",
    "A study response means the tumour met a shrinkage criterion. It does not predict how long control will last for you. Confirm local approval and access separately.",
  ],
  links: [{ label: "Salivary gland cancers", href: "/cancers/salivary-gland/" }, { label: "RTOG 1008", href: "/trials/rtog-1008/" }],
  sources: [
    { label: "ASCO guideline", url: asco }, { label: "ESMO–EURACAN guideline", url: esmo },
    { label: "RTOG 1008 registry", url: "https://clinicaltrials.gov/study/NCT01220583" },
    { label: "EORTC 1206 registry", url: "https://clinicaltrials.gov/study/NCT01969578" },
    { label: "EORTC comparison with chemotherapy", url: "https://doi.org/10.1016/j.annonc.2024.08.2275" },
    { label: "Li basket trial", url: "https://doi.org/10.1200/JCO.2019.37.15_suppl.6001" },
    { label: "US Enhertu label, solid tumour eligibility in section 1.6", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761139s041s043lbl.pdf" },
    { label: "Axitinib versus observation", url: "https://pubmed.ncbi.nlm.nih.gov/34315722/" },
  ],
  asOf: checkedOn,
};
