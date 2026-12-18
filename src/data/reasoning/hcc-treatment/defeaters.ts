import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "hcc-variceal-screen", target: { claim: "hcc-im150-os" }, kind: "undercutting", status: "residual",
    statement: "The study required upper endoscopy within six months before treatment and management of varices. The survival estimate may not apply when bleeding risk has yet to be assessed.",
    basis: { quote: { label: "IMbrave150 protocol, exclusion criteria", checkedOn: "2026-12-11",
      url: "https://cdn.clinicaltrials.gov/large-docs/79/NCT03434379/Prot_000.pdf",
      text: "Patients must undergo an esophagogastroduodenoscopy (EGD), and all size of varices (small to large) must be assessed and treated per local standard of care prior to enrollment. Patients who have undergone an EGD within 6 months of prior to initiation of study treatment do not need to repeat the procedure." } },
  },
  {
    id: "hcc-variceal-bleed", target: { claim: "hcc-im150-safety" }, kind: "undercutting", status: "residual",
    statement: "The trial excluded people who had bled from oesophageal or gastric varices in the previous six months.",
    basis: { quote: { label: "IMbrave150 exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT03434379",
      text: "A prior bleeding event due to esophageal and/or gastric varices within 6 months prior to initiation of study treatment." } },
  },
  {
    id: "hcc-stride-bleeding", target: { claim: "hcc-stride-os" }, kind: "undercutting", status: "residual",
    statement: "HIMALAYA excluded people with gastrointestinal bleeding in the previous year. Avoiding bevacizumab does not establish safety in this group.",
    basis: { quote: { label: "HIMALAYA exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT03298451",
      text: "Active or prior documented GI bleeding (eg, esophageal varices or ulcer bleeding) within 12 months" } },
  },
  {
    id: "hcc-crossing-curves", target: { claim: "hcc-cm9dw-os" }, kind: "rebutting", status: "residual",
    statement: "The overall hazard ratio hides higher early mortality with dual immunotherapy before the survival curves crossed.",
    basis: { result: "hcc-cm9dw-early" },
  },
  ...[["stride", "stride-os", "tremelimumab with durvalumab"], ["durva", "durva-os", "durvalumab alone"]].map(([id, claim, regimen]): Defeater => ({
    id: "hcc-himalaya-portal-" + id, target: { claim: "hcc-" + claim }, kind: "undercutting", status: "residual",
    statement: `HIMALAYA excluded main portal vein tumour thrombosis, as REFLECT excluded invasion of the main portal vein. The survival comparison for ${regimen} does not cover that group.`,
    basis: { quote: { label: "HIMALAYA exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT03298451",
      text: "Main portal vein tumor thrombosis" } },
  })),
  ...[["reflect", "lenvatinib"], ["durva", "durvalumab alone"]].map(([id, regimen]): Defeater => ({
    id: "hcc-" + id + "-anchor", target: { claim: "hcc-" + id + "-os" }, kind: "undercutting", status: "residual",
    statement: `The trial compared ${regimen} only with sorafenib and tested non-inferiority. It had no placebo or untreated arm, so the result does not show how much either drug extends life against no treatment.`,
    basis: { result: "hcc-" + id + "-os" },
  })),
  {
    id: "hcc-reflect-scope", target: { claim: "hcc-reflect-os" }, kind: "undercutting", status: "residual",
    statement: "REFLECT excluded invasion of the main portal vein. The survival comparison does not cover that group.",
    basis: { quote: { label: "REFLECT exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT01761266",
      text: "Portal vein invasion at the main portal branch (Vp4)." } },
  },
  {
    id: "hcc-leap-boundaries", target: { claim: "hcc-leap-os" }, kind: "undermining", status: "residual",
    statement: "Each primary endpoint had its own one-sided significance threshold. Neither comparison established superiority.",
    basis: { result: "hcc-leap-pfs" },
  },
  {
    id: "hcc-im050-reversal", target: { claim: "hcc-im050-rfs", result: "hcc-im050-rfs-interim" }, kind: "undermining", status: "residual",
    statement: "Longer observation of the same patients removed the clear difference in recurrence-free survival.",
    basis: { result: "hcc-im050-rfs" },
  },
  {
    id: "hcc-emerald-survival", target: { claim: "hcc-emerald-pfs" }, kind: "undercutting", status: "residual",
    statement: "The report deferred overall survival results. A delay in progression alone cannot establish longer life.",
    basis: { quote: { label: "EMERALD-1, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/39798579/",
      text: "Participants continue to be followed up for overall survival, and overall survival and patient-reported outcomes will be reported in a later publication." } },
  },
  {
    id: "hcc-no-ranking", target: { claim: "hcc-indirect-choice", assumption: "separate-trials-read-side-by-side" }, kind: "undercutting", status: "open",
    statement: "Even where trials used sorafenib as the control, they did not randomise patients between atezolizumab plus bevacizumab and STRIDE.",
    basis: { claim: "hcc-no-im150-vs-stride" },
  },
];
