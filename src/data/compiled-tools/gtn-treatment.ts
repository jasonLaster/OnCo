import type { CompileConfig, CompiledAnswer } from "@/lib/reasoning/decision-compiler";
import { management, staging } from "@/data/reasoning/gtn-treatment/claims";
import { lowRiskStages } from "@/data/reasoning/gtn-treatment/situations";

const unknown: CompiledAnswer = { value: "unknown", label: "Not known yet or does not apply" };

export const gtnTreatmentConfig: CompileConfig = {
  cancerId: "gestational-trophoblastic",
  entityIds: ["gestational-trophoblastic", "low-risk-gtn", "high-risk-gtn", "placental-site-trophoblastic-tumour"],
  title: "Gestational trophoblastic neoplasia (GTN) treatment evidence",
  short: "GTN treatment by risk and response",
  lede: "Use the diagnosis and risk group from your specialist team. This aid helps you prepare questions about confirmed GTN. It does not diagnose GTN after a molar pregnancy or calculate a risk score.",
  icon: "layers",
  guideline: {
    label: "OnCo decision model for gestational trophoblastic neoplasia",
    url: "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning/gtn-treatment/decision.ts",
  },
  questions: [
    { id: "setting", label: "How did your team classify the disease at diagnosis?", icon: "layers",
      hint: "Use the separate stage choices for placental site (PSTT) or epithelioid (ETT) tumours. For other GTN, stage IV is high risk even with a low score. Liver, brain or extensive lung spread needs urgent review.",
      options: [
        { value: "low", label: "Low risk, stage I–III and FIGO score 0–4", set: { gtnSetting: ["low"], clinicalStage: [...lowRiskStages] } },
        { value: "upper", label: "Stage I–III and score 5–6, team considers single drugs suitable", set: { gtnSetting: ["upper-low"], clinicalStage: [...lowRiskStages] } },
        { value: "adverse", label: "Stage I–III and score 5–6, team has identified extra risk of resistance from the combination of hCG, tumour type and spread", set: { gtnSetting: ["adverse"], clinicalStage: [...lowRiskStages] } },
        { value: "discordant", label: "Stage IV and classified as low risk. Ask your specialist team to check the classification before using this aid.", set: { gtnSetting: ["low", "upper-low", "adverse"], clinicalStage: ["IV"] } },
        { value: "high", label: "High risk (stage IV or score 7–12) without the urgent review features below", set: { gtnSetting: ["high"] } },
        { value: "induction", label: "Urgent review for ultra-high risk (score 13 or more), liver or brain spread, or extensive disease such as bulky lung deposits", set: { gtnSetting: ["induction"] } },
        { value: "local", label: "PSTT or ETT confined to the uterus (stage I)", set: { gtnSetting: ["pstt-local"] } },
        { value: "spread", label: "PSTT or ETT beyond the uterus", set: { gtnSetting: ["pstt-spread"] } },
        { value: "other", label: "Another diagnosis or situation", set: { gtnSetting: ["other"] } },
        unknown,
      ] },
    { id: "course", label: "Which treatment decision are you facing now?", icon: "bag",
      hint: "hCG is the pregnancy hormone measured in blood. Choose a switch only if your team has confirmed resistance and says another single drug is suitable.",
      options: [
        { value: "first", label: "First treatment for GTN", set: { gtnCourse: ["untreated"] } },
        { value: "mtx", label: "Methotrexate initially worked, then hCG flattened or rose but is low enough to switch", set: { gtnCourse: ["switch-from-mtx"] } },
        { value: "act", label: "Dactinomycin stopped working and a switch is possible", set: { gtnCourse: ["switch-from-act"] } },
        { value: "primary", label: "Methotrexate failed from the start (primary resistance)", set: { gtnCourse: ["primary-mtx"] } },
        { value: "escalate", label: "hCG is too high for a switch or both single agents failed", set: { gtnCourse: ["escalate"] } },
        { value: "ema", label: "Resistance or relapse after EMA-CO, before platinum treatment for resistance", set: { gtnCourse: ["after-ema-co"] } },
        { value: "platinum", label: "Resistance after EP-EMA or TE/TP, before immunotherapy", set: { gtnCourse: ["after-platinum"] } },
        { value: "other", label: "Another treatment history", set: { gtnCourse: ["other"] } },
        unknown,
      ] },
    { id: "interval", label: "For PSTT or ETT, how long was it from the preceding pregnancy to treatment?", icon: "scan", options: [
      { value: "short", label: "Less than 48 months", set: { gtnInterval: ["short"] } },
      { value: "long", label: "48 months or more", set: { gtnInterval: ["long"] } },
      unknown,
    ] },
  ],
  unasked: [],
  toolQuestions: [
    "Which treatment schedule is being offered, and how often will you measure hCG?",
    "What would trigger a switch to another drug or to combination treatment?",
    "How will treatment affect fertility and follow-up?",
  ],
  notes: [
    "For a score of 5 or 6, ask how your starting hCG, tumour type and sites of spread affect the risk of resistance. The hCG level used later to consider a switch is a separate decision.",
    "Liver, brain or extensive lung involvement needs urgent specialist review. The team decides whether to use induction and how to adapt treatment.",
    "A normal hCG or complete response describes what happened during follow-up. A study result alone cannot establish lasting control, approval or access.",
  ],
  links: [{ label: "Gestational trophoblastic neoplasia", href: "/cancers/gestational-trophoblastic/" }, { label: "TROPHIMMUN", href: "/trials/trophimmun/" }],
  sources: [
    { label: "FIGO treatment update", url: management },
    { label: "FIGO staging and risk groups", url: staging },
    { label: "DGGG, OEGGG and SGGG guidance on EMA-CO in selected low-risk cases", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10070003/" },
    { label: "GOG-0174 registry", url: "https://clinicaltrials.gov/study/NCT00003702" },
    { label: "GOG-0275 registry", url: "https://clinicaltrials.gov/study/NCT01535053" },
    { label: "Eight-day methotrexate comparison", url: "https://clinicaltrials.gov/study/NCT04562558" },
    { label: "TROPHIMMUN registry", url: "https://clinicaltrials.gov/study/NCT03135769" },
  ],
  asOf: "2026-12-12",
};
