import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import { management, staging } from "@/data/reasoning/penile-cancer/claims";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };

export const penileCancerConfig: CompileConfig = {
  cancerId: "penile",
  entityIds: ["penile", "localised-penile-cancer", "node-positive-penile-cancer"],
  title: "Penile squamous cell cancer treatment evidence",
  short: "Treatment of the penis, groin lymph nodes or cancer that has spread",
  lede: "Choose the decision you are facing now. You can return to the questions to look at the tumour and the groin nodes separately. This educational aid helps you prepare for a conversation with your team.",
  icon: "layers",
  guideline: {
    label: "OnCo decision model for penile squamous cell cancer",
    url: "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning/penile-cancer/decision.ts",
  },
  questions: [
    { id: "histology", label: "What did the biopsy show?", icon: "shape", options: [
      { value: "squamous", label: "Squamous cell carcinoma, including in situ disease", set: { penileHistology: ["squamous"] } },
      { value: "other", label: "A different type of cancer", set: { penileHistology: ["other"] } },
      unknown,
    ] },
    { id: "setting", label: "Which decision are you discussing?", icon: "layers",
      hint: "Use the stage on your report. The glans is the head of the penis. The groin options assume no distant spread.",
      options: [
        { value: "superficial", label: "Tumour on the glans or foreskin (Tis, Ta or T1a)", set: { penileSetting: ["superficial"] } },
        { value: "glans", label: "Invasive tumour confined to the glans or foreskin (T1b or T2)", set: { penileSetting: ["invasive-glans"] } },
        { value: "extensive", label: "Tumour reaching the main erectile bodies or nearby structures, still operable (T3 or T4)", set: { penileSetting: ["extensive"] } },
        { value: "low", label: "Groins feel clear (cN0), low risk such as Tis, Ta or T1a grade 1", set: { penileSetting: ["cn0-low"] } },
        { value: "intermediate", label: "Groins feel clear (cN0), intermediate risk (T1a grade 2)", set: { penileSetting: ["cn0-intermediate"] } },
        { value: "high", label: "Groins feel clear (cN0), high risk (T1b or higher)", set: { penileSetting: ["cn0-high"] } },
        { value: "mobile", label: "Confirmed mobile groin nodes on one side, without bulky disease (cN1 or cN2)", set: { penileSetting: ["mobile"] } },
        { value: "bulky", label: "Bulky mobile or bilateral groin nodes (cN2)", set: { penileSetting: ["bulky-mobile"] } },
        { value: "fixed", label: "Fixed groin nodes or spread to pelvic nodes (cN3)", set: { penileSetting: ["fixed-or-pelvic"] } },
        { value: "advanced", label: "Locally advanced or returning cancer beyond curative local treatment", set: { penileSetting: ["unresectable"] } },
        { value: "spread", label: "Cancer that has spread to distant sites", set: { penileSetting: ["metastatic"] } },
        { value: "other", label: "Another situation", set: { penileSetting: ["other"] } },
        unknown,
      ] },
    { id: "prior", label: "For advanced cancer, what drug treatment have you had?", icon: "bag", options: [
      { value: "none", label: "No previous drug treatment", set: { penilePrior: ["none"] } },
      { value: "platinum", label: "Cancer grew on or after platinum chemotherapy, no previous checkpoint inhibitor", set: { penilePrior: ["platinum"] } },
      { value: "both", label: "Cancer grew after both platinum and a checkpoint inhibitor such as pembrolizumab", set: { penilePrior: ["platinum-and-checkpoint"] } },
      { value: "other", label: "A different treatment history", set: { penilePrior: ["other"] } },
      unknown,
    ] },
    { id: "marker", label: "After platinum, did tumour testing show any of these changes?", icon: "scan",
      hint: "If both apply, choose MSI-H. PD-L1 alone does not answer this question.",
      options: [
        { value: "msi", label: "High microsatellite instability (MSI-H) or deficient mismatch repair (dMMR)", set: { penileMarker: ["msi-high-or-dmmr"] } },
        { value: "tmb", label: "High tumour mutational burden by the US indication (at least 13 mutations per megabase)", set: { penileMarker: ["tmb-high"] } },
        { value: "neither", label: "Tested, neither found", set: { penileMarker: ["neither"] } },
        unknown,
      ] },
  ],
  unasked: [],
  toolQuestions: [
    "Can surgery clear the tumour while preserving sexual function and the way I pass urine?",
    "Should a specialist centre check my groin nodes even if they feel normal?",
    "How do my kidney function, hearing and any numbness or tingling affect the choice of cisplatin or other drugs?",
  ],
  notes: [
    "An inoperable tumour still needs specialist review for treatment that might make surgery possible or combine drugs with radiation.",
    "InPACT is studying the order of treatment for involved groin nodes. The registry lists it as active, closed to recruitment, with no results posted.",
    "The US pembrolizumab indications for these tumour markers require an FDA-authorised test, progression after prior treatment and no satisfactory alternative. Ask your team to check the current label and local access.",
    "The drug studies shown here cannot rank treatments. A research result does not mean the treatment is approved or the trial is open.",
  ],
  links: [{ label: "Penile cancer", href: "/cancers/penile/" }, { label: "InPACT", href: "/trials/inpact/" }],
  sources: [
    { label: "EAU–ASCO treatment guidance", url: management },
    { label: "EAU–ASCO staging guidance", url: staging },
    { label: "US pembrolizumab prescribing information", url: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514s191lblCorrected.pdf" },
    { label: "FDA update on the tumour mutational burden cutoff", url: "https://www.fda.gov/drugs/cancer-approvals/fda-grants-traditional-approval-pembrolizumab-or-pembrolizumab-and-berahyaluronidase-alfa-pmph" },
    { label: "InPACT registry", url: "https://clinicaltrials.gov/study/NCT02305654" },
  ],
  asOf: "2026-12-12",
};
