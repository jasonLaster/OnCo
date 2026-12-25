import { argumentGraph, decisionModels } from "@/data/reasoning";
import { COMPILED_TOOL_CONFIGS } from "@/data/compiled-tools";
import type { DecisionTool, ToolCard, ToolSource } from "@/lib/decision-tool-core";
import { compileDecisionModelToTool, toolInputs, type CompileConfig, type CompiledAnswer, type CompiledQuestion } from "@/lib/reasoning/decision-compiler";

/**
 * DECISION AIDS COMPILED FROM THE ARGUMENT GRAPH.
 *
 * Each entry below words the questions for one decision model in src/data/reasoning; everything else on the aid comes
 * from the model and the graph: the cards are the model's options, their quotes are the cited papers' own sentences,
 * and which cards show is the model's eligibility rule (src/lib/reasoning/decision-compiler.ts). When a slice adds an
 * option on a new dimension, compiling fails until a question here asks for it or names it as left to the team.
 *
 * Configs that replace a hand-written aid live in their own files under src/data/compiled-tools/ and are merged here
 * (`COMPILED_TOOL_CONFIGS`); the hand-written aid stays in src/data/decision-tools/ as the reference it was proved
 * equal to (src/data/decision-tools/gallbladder-polyp.test.ts).
 *
 * Server-only: this module reaches the graph. The interactive view gets the compiled tool as JSON.
 */

const ASOF = "2026-12-11";
const REPO = "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning";
const model = (slice: string, id: string): ToolSource => {
  const source = decisionModels.find(m => m.id === id);
  if (!source) throw new Error(`No decision model ${id}`);
  return { label: `OnCo decision model — ${source.title}`, url: `${REPO}/${slice}/decision.ts` };
};
const NOT_KNOWN: CompiledAnswer = { value: "unknown", label: "Not known yet", hint: "Options that turn on this answer show as depending on it." };
const NOT_APPLICABLE: CompiledAnswer = { value: "unknown", label: "Does not apply or not known" };
const ECOG: CompiledQuestion = {
  id: "ecog", label: "ECOG performance status", hint: "Your team's score for how much the illness limits your daily activities.", icon: "watch",
  options: [
    { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
    { value: "2", label: "2", set: { performanceStatus: ["2"] } },
    { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
    NOT_KNOWN,
  ],
};
const NSCLC_MARKERS: CompiledQuestion[] = [
  { id: "driver", label: "EGFR or ALK result", hint: "EGFR here means exon 19 deletion or L858R. Other drivers such as ROS1 or KRAS are not asked.", icon: "flag", options: [
    { value: "egfr", label: "EGFR exon 19 deletion or L858R", set: { driverAlteration: ["egfr-sensitizing"] } },
    { value: "alk", label: "ALK rearrangement", set: { driverAlteration: ["alk-rearranged"] } },
    { value: "neither", label: "Tested, neither found", set: { driverAlteration: ["no-egfr-alk"] } },
    { value: "unknown", label: "Not tested or not known" },
  ] },
  { id: "pdl1", label: "PD-L1 tumour proportion score", icon: "scan", options: [
    { value: "high", label: "50% or more", set: { pdl1TumourCells: ["50-or-more"] } },
    { value: "mid", label: "1% to 49%", set: { pdl1TumourCells: ["1-to-49"] } },
    { value: "negative", label: "Below 1%", set: { pdl1TumourCells: ["below-1"] } },
    NOT_KNOWN,
  ] },
];
const LEDE_END = "Educational aid to prepare for a conversation with your team, not advice.";

const INLINE_CONFIGS: Record<string, CompileConfig> = {
  "hr-positive-cdk46-adjuvant-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "breast-hr-positive"],
    title: "Adding a CDK4/6 inhibitor after surgery for HR-positive, HER2-negative early breast cancer",
    short: "CDK4/6 inhibitor after surgery",
    lede: `For hormone receptor-positive, HER2-negative breast cancer after surgery: which trial populations for abemaciclib, ribociclib and palbociclib your report falls in, each option with the trial results quoted from the papers and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("hr-positive-cdk46", "hr-positive-cdk46-adjuvant-decision"),
    questions: [
      { id: "path", label: "Treatment before the operation", icon: "clock", options: [
        { value: "surgery-first", label: "Operation first", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "residual", label: "Chemotherapy first, cancer left at the operation", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"] } },
        { value: "pcr", label: "Chemotherapy first, no cancer left at the operation", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["pcr"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "Stage", hint: "The stage group on your report (I, II or III).", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        NOT_KNOWN,
      ] },
      { id: "nodes", label: "Lymph nodes with cancer at the operation", icon: "vessel", options: [
        { value: "none", label: "None", set: { axillaryNodes: ["none"] } },
        { value: "1-3", label: "One to three", set: { axillaryNodes: ["1-3"] } },
        { value: "4plus", label: "Four or more", set: { axillaryNodes: ["4-or-more"] } },
        NOT_KNOWN,
      ] },
      { id: "grade", label: "Grade of the tumour", icon: "shape", options: [
        { value: "1", label: "Grade 1", set: { histologicGrade: ["1"] } },
        { value: "2", label: "Grade 2", set: { histologicGrade: ["2"] } },
        { value: "3", label: "Grade 3", set: { histologicGrade: ["3"] } },
        NOT_KNOWN,
      ] },
      { id: "ki67", label: "Ki-67", hint: "How many cancer cells were dividing, as a percentage.", icon: "trend", options: [
        { value: "low", label: "Below 20%", set: { ki67: ["below-20-percent"] } },
        { value: "high", label: "20% or more", set: { ki67: ["20-percent-or-more"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which of these trial populations does my report place me in, and which risk features decide it?",
      "What side effects would I be watching for on each option, and how often are blood tests needed?",
      "How long would I take it, and what happens if I need to stop early?",
    ],
    notes: [
      "The options are trial populations, not prescribing criteria; licensing and funding differ by country.",
      "Tumour size and genomic risk scores are not asked, so some routes into a trial cannot be matched here.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Abemaciclib", href: "/drugs/abemaciclib/" },
      { label: "Ribociclib", href: "/drugs/ribociclib/" },
    ],
    asOf: ASOF,
  },

  "ovarian-maintenance-decision": {
    cancerId: "ovarian",
    entityIds: ["ovarian", "high-grade-serous-ovarian-cancer"],
    title: "Maintenance after first-line platinum chemotherapy for advanced high-grade ovarian cancer",
    short: "Ovarian cancer maintenance",
    lede: `For stage III or IV high-grade ovarian cancer that responded to platinum chemotherapy: which maintenance options the trials studied for your BRCA and HRD results, each with the trial results quoted from the papers and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("ovarian-maintenance", "ovarian-maintenance-decision"),
    questions: [
      { id: "brca", label: "BRCA result", hint: "A tumour test can find inherited or acquired variants; only a blood or saliva test shows whether a variant is inherited.", icon: "flag", options: [
        { value: "germline-and-tumour", label: "Inherited variant, also found in the tumour", set: { germlineBrca: ["pathogenic-variant"], tumourBrca: ["mutated"] } },
        { value: "germline", label: "Inherited variant, tumour not tested", set: { germlineBrca: ["pathogenic-variant"] } },
        { value: "tumour", label: "Found in the tumour, inherited status not known", set: { tumourBrca: ["mutated"] } },
        { value: "none", label: "No BRCA variant found", set: { germlineBrca: ["no-variant"], tumourBrca: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "hrd", label: "HRD test", hint: "Homologous recombination deficiency, from a tumour test.", icon: "scan", options: [
        { value: "positive", label: "HRD-positive", set: { hrdStatus: ["hrd-positive"] } },
        { value: "negative", label: "HRD-negative", set: { hrdStatus: ["hrd-negative"] } },
        NOT_KNOWN,
      ] },
      { id: "bev", label: "Bevacizumab with the first-line chemotherapy", icon: "vessel", options: [
        { value: "given", label: "Given", set: { firstLineBevacizumab: ["given"] }, drugs: ["bevacizumab"] },
        { value: "not-given", label: "Not given", set: { firstLineBevacizumab: ["not-given"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "stage", label: "FIGO stage", icon: "layers", options: [
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
      ] },
      { id: "surgery", label: "Surgery", icon: "scalpel", options: [
        { value: "complete", label: "Operation first, no visible cancer left", set: { ovarianSurgery: ["upfront-complete"] } },
        { value: "residual", label: "Operation first, some cancer left", set: { ovarianSurgery: ["upfront-residual"] } },
        { value: "interval", label: "Operation after some chemotherapy", set: { ovarianSurgery: ["interval"] } },
        { value: "inoperable", label: "No operation possible", set: { ovarianSurgery: ["inoperable"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Do my BRCA and HRD results come from a tumour test, a blood test or both?",
      "How long would maintenance last, and what blood monitoring does it need?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "Response to platinum and high-grade disease are assumed, as in the trials; the aid does not cover low-grade or platinum-resistant cancer.",
      "No trial has compared these options head to head; the cards show what each trial compared.",
    ],
    links: [
      { label: "Ovarian cancer", href: "/cancers/ovarian/" },
      { label: "Ovarian cancer decisions", href: "/cancers/ovarian/decisions/" },
      { label: "Olaparib", href: "/drugs/olaparib/" },
      { label: "Niraparib", href: "/drugs/niraparib/" },
    ],
    asOf: ASOF,
  },

  "rectal-neoadjuvant-decision": {
    cancerId: "rectal-cancer",
    entityIds: ["rectal-cancer"],
    title: "Rectal cancer: treatment before surgery, organ preservation and chemotherapy after the operation",
    short: "Rectal cancer treatment pathway",
    lede: `For rectal cancer: the treatment pathways the trials compared before surgery, when watch and wait is discussed, and what NICE says after the operation, each with its source quoted and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("rectal-neoadjuvant", "rectal-neoadjuvant-decision"),
    questions: [
      { id: "point", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before", label: "Before any treatment", set: { phase: ["neoadjuvant"] } },
        { value: "after-preop", label: "After treatment given before surgery", set: { phase: ["post-neoadjuvant"] } },
        { value: "after-primary-surgery", label: "After an operation that was the first treatment", set: { phase: ["adjuvant-after-primary-surgery"] } },
      ] },
      { id: "stage", label: "Stage before treatment", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        NOT_KNOWN,
      ] },
      { id: "mmr", label: "Mismatch repair (MMR) result", icon: "flag", options: [
        { value: "deficient", label: "Deficient (dMMR or MSI-high)", set: { mismatchRepair: ["deficient"] } },
        { value: "proficient", label: "Proficient (pMMR)", set: { mismatchRepair: ["proficient"] } },
        NOT_KNOWN,
      ] },
      { id: "response", label: "Response at restaging after treatment", icon: "scan", options: [
        { value: "complete", label: "Complete response", set: { rectalResponse: ["complete"] } },
        { value: "near-complete", label: "Near-complete response", set: { rectalResponse: ["near-complete"] } },
        { value: "incomplete", label: "Incomplete response", set: { rectalResponse: ["incomplete"] } },
        { value: "unknown", label: "Not restaged yet, or not known" },
      ] },
      { id: "stage3", label: "If the operation found stage III cancer, treatment before it", icon: "margin", options: [
        { value: "none", label: "Stage III, no treatment before", set: { rectalStageIIIPreop: ["none"] } },
        { value: "short-course", label: "Stage III, after short-course radiotherapy alone", set: { rectalStageIIIPreop: ["short-course-rt-alone"] } },
        { value: "crt", label: "Stage III, after long-course chemoradiotherapy", set: { rectalStageIIIPreop: ["long-course-crt"] } },
        { value: "tnt", label: "Stage III, after total neoadjuvant therapy", set: { rectalStageIIIPreop: ["tnt"] } },
        { value: "unknown", label: "Not stage III, no operation yet, or not known" },
      ] },
    ],
    unasked: [
      { dimension: "rectalRapidoRisk", label: "the MRI high-risk features RAPIDO required", reason: "Read from the MRI by the team: tumour depth, vessel invasion, node count, the mesorectal fascia and the side-wall nodes." },
      { dimension: "rectalProdige23", label: "the PRODIGE 23 entry criteria", reason: "Tumour extent and position below the peritoneal reflection, judged on MRI and examination by the team." },
      { dimension: "rectalProspect", label: "the PROSPECT entry criteria", reason: "Tumour stage, distance from the radial margin and pelvic node size, judged by the team, with a plan to preserve the sphincter." },
      { dimension: "performanceStatus", label: "your performance status", reason: "Scored by the team on the WHO/ECOG scale." },
      { dimension: "treatmentFitness", label: "fitness for intensive chemotherapy", reason: "A clinical judgement the team makes." },
    ],
    toolQuestions: [
      "Which of these pathways am I eligible for, and which MRI findings decide it?",
      "Is watch and wait an option for me if the tumour responds completely?",
      "How would each pathway affect bowel function and the chance of keeping the rectum?",
    ],
    notes: [
      "Trial entry criteria for RAPIDO, PRODIGE 23 and PROSPECT need the MRI and a clinical review; the aid shows those pathways as depending on them.",
      "Each pathway is an alternative starting plan; restaging and treatment after the operation are separate decisions.",
    ],
    links: [
      { label: "Rectal cancer", href: "/cancers/rectal-cancer/" },
      { label: "Rectal cancer decisions", href: "/cancers/rectal-cancer/decisions/" },
      { label: "Dostarlimab", href: "/drugs/dostarlimab/" },
    ],
    asOf: ASOF,
  },

  "metastatic-tnbc-sequencing-decision": {
    cancerId: "tnbc",
    entityIds: ["tnbc"],
    title: "Systemic treatment by line for metastatic triple-negative breast cancer",
    short: "Metastatic TNBC by line",
    lede: `For metastatic triple-negative breast cancer: the treatments trials studied at first line and after, by PD-L1, BRCA and HER2-low status and the antibody-drug conjugates already given, each with the trial results quoted and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("metastatic-tnbc", "metastatic-tnbc-sequencing-decision"),
    questions: [
      { id: "line", label: "Line of treatment for metastatic disease", icon: "clock", options: [
        { value: "first", label: "First treatment", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "After earlier treatment", set: { phase: ["metastatic-later-line"] } },
        NOT_KNOWN,
      ] },
      { id: "cps", label: "PD-L1 combined positive score (CPS)", icon: "scan", options: [
        { value: "high", label: "10 or more", set: { pdl1Cps: ["10-or-more"] } },
        { value: "low", label: "Below 10", set: { pdl1Cps: ["below-10"] } },
        NOT_KNOWN,
      ] },
      { id: "checkpoint", label: "Can you have an immunotherapy drug such as pembrolizumab?", hint: "Earlier treatment or another condition can rule it out.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { checkpointEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { checkpointEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
      { id: "brca", label: "Inherited BRCA variant", icon: "flag", options: [
        { value: "variant", label: "Yes", set: { germlineBrca: ["pathogenic-variant"] } },
        { value: "none", label: "No", set: { germlineBrca: ["no-variant"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "her2", label: "HER2 result", icon: "shape", options: [
        { value: "low", label: "HER2-low (IHC 1+, or 2+ with negative ISH)", set: { her2Expression: ["low"] } },
        { value: "zero", label: "HER2 0", set: { her2Expression: ["zero"] } },
        NOT_KNOWN,
      ] },
      { id: "adc", label: "Antibody-drug conjugate already given", icon: "layers", options: [
        { value: "none", label: "None" },
        { value: "sg", label: "Sacituzumab govitecan", drugs: ["sacituzumab-govitecan"] },
        { value: "tdxd", label: "Trastuzumab deruxtecan", drugs: ["trastuzumab-deruxtecan"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which tests (PD-L1, BRCA, HER2-low) have been done on my cancer, and on which sample?",
      "Which options have been compared directly with each other, and which only against chemotherapy?",
      "What would the next treatment be if this one stops working?",
    ],
    notes: [
      "Options at the same line are alternatives the trials compared against chemotherapy, not ranked against each other unless a card says so.",
      "Brain metastases, earlier treatment in the early-stage setting and fitness can change eligibility; the aid does not ask them.",
    ],
    links: [
      { label: "Triple-negative breast cancer", href: "/cancers/tnbc/" },
      { label: "TNBC decisions", href: "/cancers/tnbc/decisions/" },
      { label: "Sacituzumab govitecan", href: "/drugs/sacituzumab-govitecan/" },
      { label: "Trastuzumab deruxtecan", href: "/drugs/trastuzumab-deruxtecan/" },
    ],
    asOf: ASOF,
  },

  "metastatic-hrpos-sequencing-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "breast-hr-positive", "her2-low-metastatic-breast-cancer"],
    title: "Treatment by line for HR-positive, HER2-negative metastatic breast cancer",
    short: "Metastatic HR+ breast cancer by line",
    lede: `For hormone receptor-positive, HER2-negative metastatic breast cancer: the treatments trials studied first, after a CDK4/6 inhibitor by ESR1 and PIK3CA results, and the antibody-drug conjugates by HER2-low status, each with the results quoted and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("metastatic-hrpos", "metastatic-hrpos-sequencing-decision"),
    questions: [
      { id: "line", label: "Line of treatment for metastatic disease", icon: "clock", options: [
        { value: "first", label: "First treatment", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "After earlier treatment", set: { phase: ["metastatic-later-line"] } },
        NOT_KNOWN,
      ] },
      { id: "cdk", label: "Hormone therapy already given for metastatic disease", hint: "The model uses letrozole as its example aromatase inhibitor.", icon: "layers", options: [
        { value: "none", label: "None yet" },
        { value: "ribociclib", label: "Ribociclib with an aromatase inhibitor such as letrozole", drugs: ["ribociclib", "letrozole"] },
        { value: "abemaciclib", label: "Abemaciclib with an aromatase inhibitor such as letrozole", drugs: ["abemaciclib", "letrozole"] },
        { value: "palbociclib", label: "Palbociclib with an aromatase inhibitor such as letrozole", drugs: ["palbociclib", "letrozole"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "chemo", label: "Chemotherapy already given for metastatic disease", icon: "clock", options: [
        { value: "none", label: "None" },
        { value: "paclitaxel", label: "Paclitaxel", drugs: ["paclitaxel"] },
        { value: "paclitaxel-capecitabine", label: "Paclitaxel and capecitabine", drugs: ["paclitaxel", "capecitabine"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "esr1", label: "ESR1 result", icon: "scan", options: [
        { value: "mutated", label: "ESR1 mutation found", set: { esr1Mutation: ["mutated"] } },
        { value: "wild-type", label: "No ESR1 mutation", set: { esr1Mutation: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "pathway", label: "PIK3CA, AKT1 or PTEN result", hint: "PIK3CA counts first when more than one is altered.", icon: "flag", options: [
        { value: "pik3ca", label: "PIK3CA mutation", set: { pi3kAktPten: ["pik3ca-mutated"] } },
        { value: "akt-pten", label: "AKT1 or PTEN alteration, no PIK3CA", set: { pi3kAktPten: ["akt1-or-pten-without-pik3ca"] } },
        { value: "unaltered", label: "None of these", set: { pi3kAktPten: ["unaltered"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "her2", label: "HER2 result", icon: "shape", options: [
        { value: "low", label: "HER2-low", set: { her2LowStatus: ["her2-low"] } },
        { value: "ultralow", label: "HER2-ultralow", set: { her2LowStatus: ["her2-ultralow"] } },
        { value: "zero", label: "HER2 0 with no staining", set: { her2LowStatus: ["her2-zero"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my cancer been tested for ESR1, PIK3CA, AKT1 and PTEN, and on a blood or tissue sample?",
      "How long did the last treatment control the cancer, and does that change what comes next?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "Treatment histories here are examples drawn from the trials; how quickly the cancer progressed and the number of earlier regimens also decide eligibility.",
      "Options at the same point are alternatives the trials studied separately, not a ranking.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Trastuzumab deruxtecan", href: "/drugs/trastuzumab-deruxtecan/" },
    ],
    asOf: ASOF,
  },

  "metastatic-nsclc-1l-decision": {
    cancerId: "nsclc",
    entityIds: ["nsclc", "egfr-mutant-nsclc", "alk-positive-nsclc", "pdl1-high-nsclc"],
    title: "Stage IV non-small-cell lung cancer at first treatment and after progression on lorlatinib",
    short: "Stage IV NSCLC treatment",
    lede: `First-line options depend on EGFR or ALK results, PD-L1 and histology. For later treatment, this aid covers only ALK-positive non-squamous disease that has grown on lorlatinib. ${LEDE_END}`,
    icon: "compass",
    guideline: model("metastatic-nsclc", "metastatic-nsclc-1l-decision"),
    questions: [
      { id: "setting", label: "Treatment for stage IV disease", icon: "layers", options: [
        { value: "first", label: "Choosing the first treatment", set: { phase: ["metastatic-first-line"] } },
        { value: "after-lorlatinib", label: "The cancer grew on lorlatinib", set: { phase: ["metastatic-later-line"], lorlatinibProgression: ["progressed"] }, drugs: ["lorlatinib"] },
        { value: "other", label: "Later treatment without progression on lorlatinib", set: { phase: ["metastatic-later-line"], lorlatinibProgression: ["no-progression"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      ...NSCLC_MARKERS,
      { id: "histology", label: "Histology", icon: "shape", options: [
        { value: "non-squamous", label: "Non-squamous (such as adenocarcinoma)", set: { nsclcHistology: ["non-squamous"] } },
        { value: "squamous", label: "Squamous", set: { nsclcHistology: ["squamous"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my cancer been tested for every driver alteration with a licensed treatment, not only EGFR and ALK?",
      "Which of these options have been compared directly with each other?",
      "What are the most common serious side effects of each option, and how are they managed?",
    ],
    notes: [
      "A matching card shows trial evidence or guideline advice for this setting. Your team can check licensing, funding and whether you can tolerate the regimen.",
      "First-line options for EGFR and ALK were each compared with an older drug, so their survival figures cannot be ranked against each other.",
    ],
    links: [
      { label: "Non-small-cell lung cancer", href: "/cancers/nsclc/" },
      { label: "NSCLC decisions", href: "/cancers/nsclc/decisions/" },
      { label: "Osimertinib", href: "/drugs/osimertinib/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
    ],
    asOf: "2026-12-12",
  },

  "breast-axilla-nodal-rt-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "sentinel-lymph-node-biopsy", "targeted-axillary-dissection", "axillary-surgery-de-escalation", "post-mastectomy-radiotherapy"],
    title: "Breast cancer: surgery to the armpit nodes, and radiotherapy to the nodes and chest wall",
    short: "Armpit nodes and nodal radiotherapy",
    lede: `For early breast cancer: what the trials studied for the armpit lymph nodes after chemotherapy given before the operation, and for radiotherapy to the nodes and chest wall, by how the nodes looked before and after chemotherapy and what the operation found. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "vessel",
    guideline: model("breast-axilla-nodal-rt", "breast-axilla-nodal-rt-decision"),
    questions: [
      { id: "path", label: "Treatment order, and the lymph nodes at the operation", hint: "The nodes as the pathology report describes them.", icon: "clock", options: [
        { value: "neoadjuvant-before-surgery", label: "Chemotherapy first, operation not done yet", set: { phase: ["post-neoadjuvant"] } },
        { value: "ypn0", label: "Chemotherapy first, no cancer in the nodes removed", set: { phase: ["post-neoadjuvant"], postNeoadjuvantPathNodes: ["ypN0"], residualNodes: ["ypn0"] } },
        { value: "ypn-itc", label: "Chemotherapy first, isolated tumour cells only", set: { phase: ["post-neoadjuvant"], postNeoadjuvantPathNodes: ["ypN-itc"] } },
        { value: "ypn-micro", label: "Chemotherapy first, micrometastases (0.2 to 2 mm)", set: { phase: ["post-neoadjuvant"], postNeoadjuvantPathNodes: ["ypN-micro"], residualNodes: ["ypn-positive"] } },
        { value: "ypn-macro", label: "Chemotherapy first, macrometastases (more than 2 mm)", set: { phase: ["post-neoadjuvant"], postNeoadjuvantPathNodes: ["ypN-macro"], residualNodes: ["ypn-positive"] } },
        { value: "primary-none", label: "Operation first, no nodes with cancer", set: { phase: ["adjuvant-after-primary-surgery"], axillaryNodes: ["none"] } },
        { value: "primary-1-3", label: "Operation first, one to three nodes with cancer", set: { phase: ["adjuvant-after-primary-surgery"], axillaryNodes: ["1-3"] } },
        { value: "primary-4plus", label: "Operation first, four or more nodes with cancer", set: { phase: ["adjuvant-after-primary-surgery"], axillaryNodes: ["4-or-more"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "Stage at diagnosis", hint: "The stage group before any treatment (I, II or III).", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        NOT_KNOWN,
      ] },
      { id: "nodes", label: "Lymph nodes on examination and scans, before and after chemotherapy", hint: "Only for chemotherapy before the operation. cN is before chemotherapy, ycN after it.", icon: "scan", options: [
        { value: "cn0", label: "Clear before chemotherapy (cN0) and after", set: { baselineNodalStatus: ["cN0"], postNeoadjuvantClinicalNodes: ["ycN0"] } },
        { value: "cn1-ycn0", label: "Involved before (cN1), clear after (ycN0)", set: { baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN0"] } },
        { value: "cn1-ycn-pos", label: "Involved before (cN1), still felt or seen after", set: { baselineNodalStatus: ["cN1"], postNeoadjuvantClinicalNodes: ["ycN-positive"] } },
        { value: "cn23-ycn0", label: "Extensive before (cN2 or cN3), clear after", set: { baselineNodalStatus: ["cN2-3"], postNeoadjuvantClinicalNodes: ["ycN0"] } },
        { value: "cn23-ycn-pos", label: "Extensive before (cN2 or cN3), still felt or seen after", set: { baselineNodalStatus: ["cN2-3"], postNeoadjuvantClinicalNodes: ["ycN-positive"] } },
        { value: "cn0-ycn-pos", label: "Clear before, felt or seen after", set: { baselineNodalStatus: ["cN0"], postNeoadjuvantClinicalNodes: ["ycN-positive"] } },
        { ...NOT_KNOWN, label: "Not known, or the operation came first" },
      ] },
      { id: "staging", label: "How the armpit nodes were checked at the operation", icon: "scalpel", options: [
        { value: "slnb", label: "Sentinel node biopsy", set: { axillaryStagingMethod: ["slnb-standard"] } },
        { value: "slnb-3plus", label: "Sentinel node biopsy with two tracers, three or more nodes removed", set: { axillaryStagingMethod: ["slnb-3plus-dual-tracer"] } },
        { value: "tad", label: "Targeted axillary dissection (the marked node retrieved)", set: { axillaryStagingMethod: ["targeted-axillary-dissection"] } },
        { value: "alnd", label: "Axillary dissection", set: { axillaryStagingMethod: ["alnd"] } },
        { ...NOT_KNOWN, label: "Not known, or no operation yet" },
      ] },
      { id: "breast", label: "Operation on the breast", icon: "scalpel", options: [
        { value: "planning", label: "Not done yet, being planned", set: { breastProcedure: ["planning"] } },
        { value: "conservation", label: "Breast-conserving surgery", set: { breastProcedure: ["conservation"] } },
        { value: "mastectomy", label: "Mastectomy", set: { breastProcedure: ["mastectomy"] } },
      ] },
    ],
    unasked: [
      { dimension: "breastB51Criteria", label: "the NSABP B-51 entry criteria", reason: "Whether you meet the B-51 trial's entry criteria is checked by the team against the trial's protocol and your full reports." },
      { dimension: "breastSupremoRisk", label: "the SUPREMO intermediate-risk definition", reason: "Whether the pathology after a mastectomy falls in the SUPREMO trial's intermediate-risk group is read from the full report by the team." },
    ],
    toolQuestions: [
      "Were my lymph nodes involved before chemotherapy, and was the involved node marked so it could be found at the operation?",
      "Would removing more nodes, or radiotherapy to the nodes instead, change my risk of the cancer coming back in the armpit?",
      "What is my risk of lymphoedema with each option, and how is it watched for?",
    ],
    notes: [
      "The options are trial populations; your team reads the full pathology report and the trial criteria before recommending one.",
      "Some options here are investigational or rest on trials still reporting; the cards say so where the graph does.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Sentinel lymph node biopsy", href: "/terms/sentinel-lymph-node-biopsy/" },
      { label: "Targeted axillary dissection", href: "/terms/targeted-axillary-dissection/" },
      { label: "Radiotherapy after mastectomy", href: "/terms/post-mastectomy-radiotherapy/" },
    ],
    asOf: ASOF,
  },

  "mastectomy-type-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "mastectomy", "breast-reconstruction", "breast-conserving-surgery-versus-mastectomy"],
    title: "Breast cancer in one breast: breast-conserving surgery, the type of mastectomy, and the other breast",
    short: "Type of breast surgery",
    lede: `For stage I to III breast cancer in one breast: when breast-conserving surgery with radiotherapy, a nipple-sparing or a skin-sparing mastectomy were studied, and when removing the other breast to lower risk is discussed. Each option quotes the studies and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "scalpel",
    guideline: model("mastectomy-type", "mastectomy-type-decision"),
    questions: [
      { id: "conservation", label: "Can the cancer be removed with breast-conserving surgery followed by radiotherapy?", hint: "Your surgeon judges this from the size and position of the tumour and the size of the breast.", icon: "scalpel", options: [
        { value: "feasible", label: "Yes", set: { conservationWithRt: ["feasible"] } },
        { value: "unsuitable", label: "No", set: { conservationWithRt: ["unsuitable"] } },
        NOT_KNOWN,
      ] },
      { id: "distance", label: "Distance from the tumour to the nipple", hint: "Measured on the scans.", icon: "ruler", options: [
        { value: "up-to-1cm", label: "1 cm or less", set: { tumourToNippleDistance: ["up-to-1cm"] } },
        { value: "1-to-2cm", label: "More than 1 cm, up to 2 cm", set: { tumourToNippleDistance: ["1-to-2cm"] } },
        { value: "over-2cm", label: "More than 2 cm", set: { tumourToNippleDistance: ["over-2cm"] } },
        { value: "involved", label: "The nipple is involved", set: { tumourToNippleDistance: ["nipple-involved"] } },
        NOT_KNOWN,
      ] },
      { id: "nipple-margin", label: "Tissue under the nipple, tested during the operation", icon: "margin", options: [
        { value: "negative", label: "No cancer found", set: { nippleMargin: ["negative"] } },
        { value: "positive", label: "Cancer found", set: { nippleMargin: ["positive"] } },
        { value: "not-assessed", label: "Not tested", set: { nippleMargin: ["not-assessed"] } },
        { ...NOT_KNOWN, label: "Not known yet" },
      ] },
      { id: "risk", label: "Risk of cancer in the other breast", icon: "flag", options: [
        { value: "brca", label: "Inherited BRCA variant", set: { germlineBrca: ["pathogenic-variant"], contralateralRisk: ["germline-brca-or-high-risk"] } },
        { value: "high", label: "Other high risk, such as another inherited variant or a strong family history", set: { contralateralRisk: ["germline-brca-or-high-risk"] } },
        { value: "average", label: "No raised risk, no BRCA variant", set: { germlineBrca: ["no-variant"], contralateralRisk: ["average"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Is breast-conserving surgery with radiotherapy possible for me, and if not, why not?",
      "If I have a mastectomy, can the skin or the nipple be kept, and how would the tissue under the nipple be checked?",
      "Does my inherited or family risk change what is offered for the other breast?",
    ],
    notes: [
      "The options are alternatives for the same breast, except the card on the other breast, which can go with any of them.",
      "Reconstruction, and radiotherapy after the operation, are separate decisions with their own aids.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Mastectomy", href: "/terms/mastectomy/" },
      { label: "Breast reconstruction", href: "/terms/breast-reconstruction/" },
    ],
    asOf: ASOF,
  },

  "breast-radiotherapy-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "radiotherapy", "hypofractionation", "radiotherapy-omission-early-breast-cancer", "post-mastectomy-radiotherapy"],
    title: "Radiotherapy after breast cancer surgery: the number of treatments, a boost, leaving it out, and drugs given alongside",
    short: "Radiotherapy after breast surgery",
    lede: `For stage I to III breast cancer after the operation: what the trials studied for 5 or 15 whole-breast treatments, nodal and chest-wall radiotherapy, a tumour-bed boost, leaving radiotherapy out, and drugs given at the same time. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "scan",
    guideline: model("breast-radiotherapy", "breast-radiotherapy-decision"),
    questions: [
      { id: "operation", label: "Operation on the breast", icon: "scalpel", options: [
        { value: "conservation", label: "Breast-conserving surgery", set: { breastProcedure: ["conservation"] } },
        { value: "mastectomy", label: "Mastectomy, no reconstruction", set: { breastProcedure: ["mastectomy"], breastReconstruction: ["none"] } },
        { value: "implant", label: "Mastectomy with an implant reconstruction", set: { breastProcedure: ["mastectomy"], breastReconstruction: ["implant"] } },
        { value: "autologous", label: "Mastectomy with a reconstruction from your own tissue", set: { breastProcedure: ["mastectomy"], breastReconstruction: ["autologous"] } },
      ] },
      { id: "plan", label: "Radiotherapy being discussed", hint: "The area treated and the number of treatments.", icon: "scan", options: [
        { value: "wb-5", label: "Whole breast, 5 treatments", set: { breastRtField: ["whole-breast"], breastRtSchedule: ["ultra-hypofractionated-5f"] } },
        { value: "wb-15", label: "Whole breast, 15 treatments", set: { breastRtField: ["whole-breast"], breastRtSchedule: ["moderate-hypofractionated-15f"] } },
        { value: "wb-25", label: "Whole breast, 25 treatments", set: { breastRtField: ["whole-breast"], breastRtSchedule: ["conventional-25f"] } },
        { value: "nodal-15", label: "Breast or chest wall and the lymph nodes, 15 treatments", set: { breastRtField: ["regional-nodal"], breastRtSchedule: ["moderate-hypofractionated-15f"] } },
        { value: "chest-wall-15", label: "Chest wall after mastectomy, 15 treatments", set: { breastRtField: ["chest-wall-pmrt"], breastRtSchedule: ["moderate-hypofractionated-15f"] } },
        { value: "unknown", label: "Not decided yet, or not known" },
      ] },
      { id: "before", label: "Treatment before the operation", icon: "clock", options: [
        { value: "surgery-first", label: "None, the operation came first", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "pcr", label: "Chemotherapy, no cancer left at the operation", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["pcr"] } },
        { value: "io-residual", label: "Chemotherapy with pembrolizumab, cancer left at the operation", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], neoadjuvantImmunotherapy: ["given"] } },
        { value: "io-pcr", label: "Chemotherapy with pembrolizumab, no cancer left", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["pcr"], neoadjuvantImmunotherapy: ["given"] } },
        { value: "residual", label: "Chemotherapy without immunotherapy, cancer left at the operation", set: { phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], neoadjuvantImmunotherapy: ["not-given"] } },
      ] },
      { id: "type", label: "Breast cancer type", icon: "shape", options: [
        { value: "tnbc", label: "Triple-negative", set: { receptorStatus: ["triple-negative"] } },
        { value: "hr-pos", label: "Hormone receptor-positive, HER2-negative", set: { receptorStatus: ["hr-positive-her2-negative"] } },
        { value: "her2-pos", label: "HER2-positive", set: { receptorStatus: ["her2-positive"] } },
      ] },
      { id: "stage", label: "Stage", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
      ] },
      { id: "alongside", label: "Drug treatment planned at the same time as radiotherapy", icon: "layers", options: [
        { value: "none", label: "None", set: { concurrentSystemicRt: ["none"] } },
        { value: "capecitabine", label: "Capecitabine", set: { concurrentSystemicRt: ["capecitabine"] } },
        { value: "olaparib", label: "Olaparib, for an inherited BRCA variant", set: { concurrentSystemicRt: ["olaparib"], germlineBrca: ["pathogenic-variant"] } },
        { value: "pembrolizumab", label: "Pembrolizumab", set: { concurrentSystemicRt: ["pembrolizumab"] } },
      ] },
    ],
    unasked: [
      { dimension: "axillaryNodes", label: "the number of lymph nodes with cancer", reason: "The option of leaving radiotherapy out in this model is for no cancer in the lymph nodes; the team reads the count from the pathology report." },
      { dimension: "histologicGrade", label: "the grade of the tumour", reason: "The option of leaving radiotherapy out in this model is for grade 1 or 2 tumours; the grade is on the pathology report and the team checks it." },
      { dimension: "breastRtOmission", label: "the NICE NG101 criteria for leaving radiotherapy out", reason: "NICE NG101 sets several criteria together, including age and the plan for hormone therapy, which the team checks." },
      { dimension: "postMastectomyRisk", label: "the risk features after mastectomy", reason: "Lymph node deposits, an involved margin or a T3 or T4 tumour are read from the full pathology report by the team." },
    ],
    toolQuestions: [
      "Which area would be treated, and how many treatments would I have?",
      "Is a boost to the tumour bed planned, and what would it add for me?",
      "If I am having another treatment at the same time, has it been studied alongside radiotherapy?",
    ],
    notes: [
      "The schedules are what the trials compared; the plan your team offers depends on the whole pathology report.",
      "Options for drugs given alongside radiotherapy describe what was studied about timing, not a recommendation to give them together.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Radiotherapy", href: "/terms/radiotherapy/" },
      { label: "Hypofractionation", href: "/terms/hypofractionation/" },
    ],
    asOf: ASOF,
  },

  "breast-survivorship-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "breast-hr-positive", "ovarian-function-suppression", "fertility-preservation", "cancer-in-pregnancy"],
    title: "After early breast cancer: protecting the ovaries, fertility, pregnancy and follow-up scans",
    short: "Fertility, pregnancy and follow-up",
    lede: `For stage I to III breast cancer: what the trials studied for protecting the ovaries during chemotherapy, freezing eggs or embryos, pausing hormone therapy to try for a pregnancy, ovarian suppression, and follow-up scans. Each option quotes the studies and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("breast-survivorship", "breast-survivorship-decision"),
    questions: [
      { id: "type", label: "Breast cancer type", icon: "shape", options: [
        { value: "tnbc", label: "Triple-negative", set: { receptorStatus: ["triple-negative"] } },
        { value: "hr-pos", label: "Hormone receptor-positive, HER2-negative", set: { receptorStatus: ["hr-positive-her2-negative"] } },
        { value: "her2-hr-pos", label: "HER2-positive, hormone receptor-positive", set: { receptorStatus: ["her2-positive"], hormoneReceptor: ["positive"] } },
        { value: "her2-hr-neg", label: "HER2-positive, hormone receptor-negative", set: { receptorStatus: ["her2-positive"], hormoneReceptor: ["negative"] } },
        NOT_KNOWN,
      ] },
      { id: "point", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before-chemo", label: "Chemotherapy planned before the operation", set: { phase: ["neoadjuvant"] } },
        { value: "after-surgery", label: "Operation first, treatment after it planned or under way", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "after-chemo-surgery", label: "Chemotherapy and then the operation done", set: { phase: ["post-neoadjuvant"] } },
        NOT_KNOWN,
      ] },
      { id: "menopause", label: "Menopausal status", icon: "age", options: [
        { value: "pre", label: "Before the menopause", set: { menopausalStatus: ["premenopausal"] } },
        { value: "post", label: "After the menopause", set: { menopausalStatus: ["postmenopausal"] } },
        NOT_KNOWN,
      ] },
      { id: "goal", label: "What matters to you about fertility", icon: "flag", options: [
        { value: "pregnancy", label: "A pregnancy in the future", set: { fertilityGoal: ["future-pregnancy"] } },
        { value: "protection", label: "Protecting the ovaries, without a pregnancy planned", set: { fertilityGoal: ["ovarian-protection"] } },
        { value: "not-applicable", label: "Not a concern for me", set: { fertilityGoal: ["not-applicable"] } },
        NOT_KNOWN,
      ] },
      { id: "brca", label: "Inherited BRCA variant", icon: "flag", options: [
        { value: "variant", label: "Yes", set: { germlineBrca: ["pathogenic-variant"] } },
        { value: "none", label: "No", set: { germlineBrca: ["no-variant"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "follow-up", label: "Follow-up after treatment", icon: "watch", options: [
        { value: "routine", label: "Routine follow-up, no new symptoms", set: { surveillanceContext: ["asymptomatic-curative-follow-up"] } },
        { value: "symptoms", label: "A new symptom or concern", set: { surveillanceContext: ["new-symptoms-or-suspicion"] } },
        { value: "unknown", label: "Not at follow-up yet, or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Will my treatment affect my fertility, and can I see a fertility specialist before it starts?",
      "If I want a pregnancy later, when could I safely pause hormone therapy?",
      "What follow-up will I have, and which symptoms should I report between appointments?",
    ],
    notes: [
      "Freezing eggs or embryos is discussed before treatment starts, as its card says; ask about a referral early.",
      "A new symptom is checked when it appears; the follow-up cards are about scans without symptoms.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "Breast cancer decisions", href: "/cancers/breast-cancer/decisions/" },
      { label: "Ovarian function suppression", href: "/terms/ovarian-function-suppression/" },
      { label: "Fertility preservation", href: "/technologies/fertility-preservation/" },
    ],
    asOf: ASOF,
  },

  "dlbcl-treatment-decision": {
    cancerId: "dlbcl",
    entityIds: ["dlbcl"],
    title: "Diffuse large B-cell lymphoma: first treatment, CAR T-cell therapy and bispecific antibodies by line",
    short: "DLBCL by line of treatment",
    lede: `For diffuse large B-cell lymphoma: what the trials studied at first treatment by IPI score, at first relapse by timing and transplant eligibility, and after two or more lines, including after CAR T-cell therapy. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("dlbcl-treatment", "dlbcl-treatment-decision"),
    questions: [
      { id: "line", label: "Line of treatment", icon: "clock", options: [
        { value: "first", label: "First treatment", set: { dlbclLine: ["first-line"] } },
        { value: "second", label: "First relapse, or the lymphoma did not respond", set: { dlbclLine: ["second-line"] } },
        { value: "third", label: "After two or more lines of treatment", set: { dlbclLine: ["third-line-or-later"] } },
        NOT_KNOWN,
      ] },
      { id: "ipi", label: "IPI score at diagnosis", hint: "The International Prognostic Index, from 0 to 5.", icon: "trend", options: [
        { value: "0-1", label: "0 or 1", set: { dlbclIpi: ["0-1"] } },
        { value: "2", label: "2", set: { dlbclIpi: ["2"] } },
        { value: "3-5", label: "3 to 5", set: { dlbclIpi: ["3-5"] } },
        NOT_KNOWN,
      ] },
      { id: "timing", label: "When the lymphoma came back", hint: "Only after first treatment.", icon: "watch", options: [
        { value: "refractory", label: "It did not respond to first treatment", set: { dlbclRelapseTiming: ["primary-refractory"] } },
        { value: "within-12", label: "Within 12 months of finishing it", set: { dlbclRelapseTiming: ["relapse-within-12-months"] } },
        { value: "after-12", label: "More than 12 months after", set: { dlbclRelapseTiming: ["relapse-after-12-months"] } },
        { ...NOT_KNOWN, label: "Not known, or not relapsed" },
      ] },
      { id: "transplant", label: "Could you have a stem cell transplant?", hint: "The team decides from fitness and other illnesses.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { transplantEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { transplantEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
      { id: "car-t", label: "CAR T-cell therapy already given", icon: "layers", options: [
        { value: "given", label: "Yes", set: { priorCarT: ["given"] } },
        { value: "not-given", label: "No", set: { priorCarT: ["not-given"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which line of treatment am I at, and what would come next if this one does not work?",
      "Am I a candidate for CAR T-cell therapy or a stem cell transplant, and what decides it?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "A matching card means a trial studied people like you; it does not establish licensing, funding or whether you can travel to a treatment centre.",
      "Where two options shown together have not been compared head to head, the aid says so under the cards.",
    ],
    links: [
      { label: "Diffuse large B-cell lymphoma", href: "/cancers/dlbcl/" },
      { label: "DLBCL decisions", href: "/cancers/dlbcl/decisions/" },
      { label: "Polatuzumab vedotin", href: "/drugs/polatuzumab-vedotin/" },
      { label: "Axicabtagene ciloleucel", href: "/drugs/axicabtagene-ciloleucel/" },
      { label: "Glofitamab", href: "/drugs/glofitamab/" },
    ],
    asOf: ASOF,
  },

  "urothelial-treatment-decision": {
    cancerId: "urothelial",
    entityIds: ["urothelial", "muscle-invasive-bladder-cancer"],
    title: "Bladder and urothelial cancer: treatment around cystectomy, first treatment for advanced disease and maintenance",
    short: "Urothelial cancer treatment",
    lede: `For urothelial cancer: what the trials studied around cystectomy for muscle-invasive bladder cancer, as first treatment for advanced or metastatic disease, and as maintenance after chemotherapy. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("urothelial-treatment", "urothelial-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before-cystectomy", label: "Muscle-invasive bladder cancer, before cystectomy", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["neoadjuvant"] } },
        { value: "after-cisplatin", label: "After cystectomy, cisplatin-based chemotherapy before it", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["post-neoadjuvant"], urothelialNac: ["cisplatin-based"], neoadjuvantImmunotherapy: ["not-given"] } },
        { value: "after-other-platinum", label: "After cystectomy, other platinum chemotherapy before it", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["post-neoadjuvant"], urothelialNac: ["other-platinum"], neoadjuvantImmunotherapy: ["not-given"] } },
        { value: "after-non-platinum", label: "After cystectomy, chemotherapy without platinum before it", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["post-neoadjuvant"], urothelialNac: ["non-platinum"], neoadjuvantImmunotherapy: ["not-given"] } },
        { value: "after-immunotherapy", label: "After cystectomy, immunotherapy given before it", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"] } },
        { value: "after-no-treatment", label: "After cystectomy, no treatment before it", cancer: "muscle-invasive-bladder-cancer", set: { phase: ["adjuvant-after-primary-surgery"], urothelialNac: ["none"], neoadjuvantImmunotherapy: ["not-given"] } },
        { value: "advanced-first", label: "Advanced or metastatic, before any treatment for it", set: { phase: ["metastatic-first-line"] } },
        { value: "advanced-gem-platinum-shrank", label: "Advanced, after first-line gemcitabine with platinum: the cancer shrank", set: { phase: ["metastatic-maintenance"], urothelialFirstLine: ["gemcitabine-platinum-alone"], platinumResponse: ["complete-or-partial"] }, drugs: ["gemcitabine"] },
        { value: "advanced-gem-platinum-stable", label: "Advanced, after first-line gemcitabine with platinum: it stayed the same", set: { phase: ["metastatic-maintenance"], urothelialFirstLine: ["gemcitabine-platinum-alone"], platinumResponse: ["stable"] }, drugs: ["gemcitabine"] },
        { value: "advanced-gem-platinum-grew", label: "Advanced, after first-line gemcitabine with platinum: it grew", set: { phase: ["metastatic-maintenance"], urothelialFirstLine: ["gemcitabine-platinum-alone"], platinumResponse: ["progressed"] }, drugs: ["gemcitabine"] },
      ] },
      { id: "pathology", label: "Pathology at cystectomy", hint: "Only after cystectomy.", icon: "margin", options: [
        { value: "t2-clear", label: "T2, no nodes, clear margins", set: { urothelialPathology: ["t2-n0"], urothelialMargins: ["negative"] } },
        { value: "t3-clear", label: "T3 to T4a or nodes involved, clear margins", set: { urothelialPathology: ["t3-4a-or-node-positive"], urothelialMargins: ["negative"] } },
        { value: "t2-margin", label: "T2, no nodes, cancer at the margin", set: { urothelialPathology: ["t2-n0"], urothelialMargins: ["microscopic-positive"] } },
        { value: "t3-margin", label: "T3 to T4a or nodes involved, cancer at the margin", set: { urothelialPathology: ["t3-4a-or-node-positive"], urothelialMargins: ["microscopic-positive"] } },
        { value: "other", label: "Another result", set: { urothelialPathology: ["other"] } },
        { ...NOT_KNOWN, label: "Not known, or no cystectomy" },
      ] },
      { id: "ctdna", label: "Tumour DNA in the blood after cystectomy (ctDNA)", icon: "scan", options: [
        { value: "detected", label: "Detected", set: { ctdna: ["detected"] } },
        { value: "not-detected", label: "Not detected", set: { ctdna: ["not-detected"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "adjuvant-cisplatin", label: "Cisplatin chemotherapy after cystectomy", icon: "layers", options: [
        { value: "ineligible", label: "Not possible, or declined", set: { adjuvantCisplatin: ["ineligible-or-declined"] } },
        { value: "omitted", label: "Not given, by the team's decision", set: { adjuvantCisplatin: ["omitted-by-clinician"] } },
        { value: "planned", label: "Planned", set: { adjuvantCisplatin: ["planned"] } },
        { ...NOT_KNOWN, label: "Not known, or no cystectomy" },
      ] },
      { id: "fitness", label: "Which chemotherapy you could have", hint: "The team judges this from kidney function, hearing, nerve damage, the heart and general fitness.", icon: "flag", options: [
        { value: "cisplatin", label: "Cisplatin", set: { platinumFitness: ["cisplatin"] } },
        { value: "carboplatin", label: "Carboplatin, not cisplatin", set: { platinumFitness: ["carboplatin-only"] } },
        { value: "neither", label: "Neither", set: { platinumFitness: ["neither"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which of these treatments am I eligible for, and which results on my reports decide it?",
      "Can I have cisplatin, and if not, what changes?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The aid covers the trials in the decision model, not every treatment for urothelial cancer.",
      "Options at the same point are alternatives the trials studied separately, not a ranking, unless a card says so.",
    ],
    links: [
      { label: "Urothelial cancer", href: "/cancers/urothelial/" },
      { label: "Muscle-invasive bladder cancer", href: "/cancers/muscle-invasive-bladder-cancer/" },
      { label: "Enfortumab vedotin", href: "/drugs/enfortumab-vedotin/" },
      { label: "Durvalumab", href: "/drugs/durvalumab/" },
      { label: "Avelumab", href: "/drugs/avelumab/" },
    ],
    asOf: ASOF,
  },

  "myeloma-treatment-decision": {
    cancerId: "multiple-myeloma",
    entityIds: ["multiple-myeloma", "myeloma-transplant-eligible", "myeloma-transplant-ineligible", "myeloma-relapsed-refractory"],
    title: "Multiple myeloma: first treatment with four-drug or three-drug regimens, and BCMA-directed treatment at relapse",
    short: "Myeloma first treatment and relapse",
    lede: `For multiple myeloma: what the trials studied as first treatment with or without a stem cell transplant, by age and fitness, and the CAR T-cell therapies and bispecific antibodies studied at relapse, by earlier treatment. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("myeloma-treatment", "myeloma-treatment-decision"),
    questions: [
      { id: "point", label: "Where you are in treatment", icon: "clock", options: [
        { value: "new-transplant-70", label: "Newly diagnosed, transplant planned, age 70 or under", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["eligible"], myelomaAge: ["18-70"] } },
        { value: "new-transplant-over-70", label: "Newly diagnosed, transplant planned, over 70", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["eligible"], myelomaAge: ["71-79", "80", "over-80"] } },
        { value: "new-no-transplant-70", label: "Newly diagnosed, no transplant, age 70 or under", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["18-70"] } },
        { value: "new-no-transplant-71-79", label: "Newly diagnosed, no transplant, age 71 to 79", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["71-79"] } },
        { value: "new-no-transplant-80", label: "Newly diagnosed, no transplant, age 80", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["80"] } },
        { value: "new-no-transplant-over-80", label: "Newly diagnosed, no transplant, over 80", set: { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["over-80"] } },
        { value: "relapse-1", label: "Relapsed after one line of treatment", set: { myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["one"] } },
        { value: "relapse-2", label: "Relapsed after two lines", set: { myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["two"] } },
        { value: "relapse-3", label: "Relapsed after three lines", set: { myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["three"] } },
        { value: "relapse-4", label: "Relapsed after four lines", set: { myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["four"] } },
        { value: "relapse-5plus", label: "Relapsed after five or more lines", set: { myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["five-or-more"] } },
        NOT_KNOWN,
      ] },
      { id: "frailty", label: "Frailty score", hint: "For newly diagnosed myeloma without a transplant: the team scores age, daily activities and other illnesses.", icon: "age", options: [
        { value: "fit", label: "Fit or intermediate", set: { myelomaFrailty: ["fit-or-intermediate"] } },
        { value: "frail", label: "Frail", set: { myelomaFrailty: ["frail"] } },
        { ...NOT_KNOWN, label: "Not known, or not scored" },
      ] },
      { id: "exposure", label: "Drug classes already given", hint: "For relapsed myeloma. The three classes are a proteasome inhibitor (such as bortezomib), an immunomodulatory drug (such as lenalidomide) and an anti-CD38 antibody (such as daratumumab).", icon: "layers", options: [
        { value: "pi-imid", label: "A proteasome inhibitor and an immunomodulatory drug, no anti-CD38 antibody", set: { myelomaExposure: ["pi-imid-only"] } },
        { value: "triple", label: "All three classes, including daratumumab", set: { myelomaExposure: ["triple-class"] }, drugs: ["daratumumab"] },
        { value: "triple-refractory", label: "All three classes including daratumumab, and none of them still works", set: { myelomaExposure: ["triple-class-refractory"] }, drugs: ["daratumumab"] },
        { value: "other", label: "Another combination", set: { myelomaExposure: ["other"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "lenalidomide", label: "Did the myeloma stop responding to lenalidomide?", icon: "flag", options: [
        { value: "yes", label: "Yes", set: { lenalidomideRefractory: ["yes"] }, drugs: ["lenalidomide"] },
        { value: "no", label: "No", set: { lenalidomideRefractory: ["no"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "bcma", label: "BCMA-directed treatment already given", icon: "layers", options: [
        { value: "none", label: "None", set: { priorBcma: ["none"] } },
        { value: "car-t-or-adc", label: "BCMA CAR T-cell therapy or an antibody-drug conjugate, or both", set: { priorBcma: ["car-t", "adc", "car-t-and-adc"] } },
        { value: "other", label: "A bispecific antibody or another BCMA treatment", set: { priorBcma: ["bispecific-or-other"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [
      { dimension: "performanceStatus", label: "your performance status", reason: "Scored by the team on the ECOG scale; some options in this model are for a score of 0 or 1." },
      { dimension: "lastRegimenRefractory", label: "whether the myeloma stopped responding to the last treatment", reason: "The ide-cel option in this model is for myeloma that stopped responding to the last regimen; the team reads this from the treatment record." },
    ],
    toolQuestions: [
      "Am I a candidate for a stem cell transplant, and what decides it?",
      "Which drug classes have I had, and has the myeloma stopped responding to any of them?",
      "If CAR T-cell therapy is an option, how long would manufacturing take, and what treatment would I have meanwhile?",
    ],
    notes: [
      "Trial entry depended on more than these answers; the team checks the full criteria.",
      "Options at the same point were compared with standard treatment in separate trials, not with each other, unless a card says so.",
    ],
    links: [
      { label: "Multiple myeloma", href: "/cancers/multiple-myeloma/" },
      { label: "Myeloma decisions", href: "/cancers/multiple-myeloma/decisions/" },
      { label: "Daratumumab", href: "/drugs/daratumumab/" },
      { label: "Ciltacabtagene autoleucel", href: "/drugs/ciltacabtagene-autoleucel/" },
      { label: "Teclistamab", href: "/drugs/teclistamab/" },
    ],
    asOf: ASOF,
  },

  "rcc-treatment-decision": {
    cancerId: "rcc",
    entityIds: ["rcc", "clear-cell-rcc"],
    title: "Clear-cell kidney cancer: immunotherapy after nephrectomy, and first treatment for advanced disease",
    short: "Kidney cancer immunotherapy",
    lede: `For clear-cell renal cell carcinoma: what the trials studied as immunotherapy after the kidney operation, and the immunotherapy combinations studied as first treatment for advanced or metastatic disease. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("rcc-treatment", "rcc-treatment-decision"),
    questions: [
      { id: "point", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before-surgery", label: "Before the kidney operation", set: { phase: ["neoadjuvant"] } },
        { value: "after-nephrectomy", label: "After the kidney operation, no cancer left to see", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "advanced-first", label: "Advanced or metastatic, before any treatment for it", set: { phase: ["metastatic-first-line"] } },
        { value: "advanced-later", label: "Advanced or metastatic, after earlier treatment for it", set: { phase: ["metastatic-later-line"] } },
        NOT_KNOWN,
      ] },
      { id: "histology", label: "Type of kidney cancer on the pathology report", icon: "shape", options: [
        { value: "clear-cell", label: "Clear-cell renal cell carcinoma", set: { rccHistology: ["clear-cell"] } },
        { value: "non-clear-cell", label: "Another type (such as papillary or chromophobe)", set: { rccHistology: ["non-clear-cell"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Does my risk of the cancer coming back after the operation make treatment after it worth discussing?",
      "Which of these combinations have been compared directly with each other?",
      "What side effects would I be watching for, and how long would treatment last?",
    ],
    notes: [
      "The trials after nephrectomy had their own entry criteria, read from the pathology report; your team checks whether they apply to you.",
      "Where two options shown together have not been compared head to head, the aid says so under the cards.",
    ],
    links: [
      { label: "Renal cell carcinoma", href: "/cancers/rcc/" },
      { label: "Clear-cell renal cell carcinoma", href: "/cancers/clear-cell-rcc/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Cabozantinib", href: "/drugs/cabozantinib/" },
    ],
    asOf: ASOF,
  },

  "melanoma-io-decision": {
    cancerId: "melanoma",
    entityIds: ["melanoma", "stage-ii-melanoma", "advanced-melanoma", "braf-v600-melanoma"],
    title: "Melanoma treatment after surgery for stage IIB or IIC and for advanced disease",
    short: "Melanoma after surgery or at an advanced stage",
    lede: `Explore immunotherapy after surgery for stage IIB or IIC skin melanoma. For melanoma that cannot be removed or has spread to distant sites, see how the BRAF result affects the choice and order of treatments. ${LEDE_END}`,
    icon: "trend",
    guideline: model("melanoma-io", "melanoma-io-decision"),
    questions: [
      { id: "stage", label: "Stage of melanoma", hint: "For stage II, check that your report says IIB or IIC. This aid does not cover stage IIA.", icon: "layers", options: [
        { value: "ii", label: "Stage IIB or IIC, completely removed by surgery", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III that cannot be removed by surgery", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
        NOT_KNOWN,
      ] },
      { id: "line", label: "Where you are in treatment", icon: "clock", options: [
        { value: "adjuvant", label: "After surgery to remove all the melanoma", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "first", label: "First treatment for advanced melanoma", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "After the first treatment stopped working", set: { phase: ["metastatic-later-line"] } },
        NOT_KNOWN,
      ] },
      { id: "braf", label: "BRAF V600 result", icon: "scan", options: [
        { value: "mutant", label: "BRAF V600 mutation found", set: { brafV600: ["mutant"] } },
        { value: "wild-type", label: "No BRAF V600 mutation", set: { brafV600: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "primary", label: "Where the melanoma started", icon: "shape", options: [
        { value: "cutaneous", label: "Skin", set: { melanomaPrimary: ["cutaneous"] } },
        { value: "unknown-primary", label: "Not found (unknown primary)", set: { melanomaPrimary: ["unknown-primary"] } },
        { value: "mucosal", label: "A mucous membrane (such as the mouth, nose or genital area)", set: { melanomaPrimary: ["mucosal"] } },
        { value: "uveal", label: "The eye (uveal melanoma)", set: { melanomaPrimary: ["uveal"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Treatment already given for advanced melanoma", icon: "layers", options: [
        { value: "none", label: "None" },
        { value: "nivo-ipi", label: "Nivolumab with ipilimumab", drugs: ["nivolumab", "ipilimumab"] },
        { value: "dab-tram", label: "Dabrafenib with trametinib", drugs: ["dabrafenib", "trametinib"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "After surgery, how likely is my melanoma to come back with and without treatment? Which side effects could last?",
      "Has my melanoma been tested for a BRAF V600 mutation?",
      "Which first treatment would you suggest for me, and what would come second if it stops working?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The stage IIB and IIC trials compared each drug with placebo. They did not compare the drugs with each other.",
      "For advanced melanoma, this aid covers melanoma of the skin or of unknown origin. Ask your team how your general health and any spread to the brain affect your options.",
    ],
    links: [
      { label: "Melanoma", href: "/cancers/melanoma/" },
      { label: "Melanoma decisions", href: "/cancers/melanoma/decisions/" },
      { label: "KEYNOTE-716 for stage IIB or IIC after surgery", href: "/trials/keynote-716/" },
      { label: "CheckMate 76K for stage IIB or IIC after surgery", href: "/trials/nct04099251/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
      { label: "Ipilimumab", href: "/drugs/ipilimumab/" },
      { label: "Dabrafenib", href: "/drugs/dabrafenib/" },
    ],
    asOf: "2026-12-12",
  },

  "metastatic-prostate-decision": {
    cancerId: "prostate",
    entityIds: ["prostate", "prostate-mhspc", "prostate-mcrpc"],
    title: "Metastatic prostate cancer: adding to hormone therapy, and what to give once it stops working",
    short: "Metastatic prostate cancer",
    lede: `For metastatic prostate cancer: the drugs trials added to hormone therapy (ADT) while the cancer still responds to it, by volume and how it presented, and the options studied once it is castration-resistant, by earlier treatment, PSMA PET and gene results. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("metastatic-prostate", "metastatic-prostate-decision"),
    questions: [
      { id: "state", label: "Does the cancer still respond to hormone therapy?", icon: "clock", options: [
        { value: "mhspc", label: "Yes, hormone-sensitive (mHSPC)", set: { prostateDiseaseState: ["mhspc"] } },
        { value: "mcrpc", label: "No, castration-resistant (mCRPC)", set: { prostateDiseaseState: ["mcrpc"] } },
        NOT_KNOWN,
      ] },
      { id: "spread", label: "When the cancer spread, and how much", hint: "Volume is read from the scans by the team, by the trial definitions.", icon: "scan", options: [
        { value: "de-novo-high", label: "Spread found at diagnosis, high volume", set: { mhspcPresentation: ["de-novo"], metastaticVolume: ["high"] } },
        { value: "de-novo-low", label: "Spread found at diagnosis, low volume", set: { mhspcPresentation: ["de-novo"], metastaticVolume: ["low"] } },
        { value: "metachronous-high", label: "Spread after earlier treatment, high volume", set: { mhspcPresentation: ["metachronous"], metastaticVolume: ["high"] } },
        { value: "metachronous-low", label: "Spread after earlier treatment, low volume", set: { mhspcPresentation: ["metachronous"], metastaticVolume: ["low"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Treatment already given for metastatic prostate cancer", hint: "A hormone-pathway drug is abiraterone, enzalutamide, apalutamide or darolutamide.", icon: "layers", options: [
        { value: "arpi-docetaxel", label: "A hormone-pathway drug and docetaxel", set: { priorArpi: ["given"], priorTaxane: ["given"] }, drugs: ["docetaxel"] },
        { value: "arpi", label: "A hormone-pathway drug, no docetaxel", set: { priorArpi: ["given"], priorTaxane: ["not-given"] } },
        { value: "docetaxel", label: "Docetaxel, no hormone-pathway drug", set: { priorArpi: ["not-given"], priorTaxane: ["given"] }, drugs: ["docetaxel"] },
        { value: "neither", label: "Neither", set: { priorArpi: ["not-given"], priorTaxane: ["not-given"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "progression", label: "How soon the cancer grew on the hormone-pathway drug", icon: "watch", options: [
        { value: "within-12", label: "Within 12 months", set: { arpiProgression: ["within-12-months"] } },
        { value: "after-12", label: "After more than 12 months", set: { arpiProgression: ["after-12-months"] } },
        { ...NOT_KNOWN, label: "Not known, or not given" },
      ] },
      { id: "psma", label: "PSMA PET scan", icon: "scan", options: [
        { value: "positive", label: "PSMA-positive", set: { psmaPet: ["positive"] } },
        { value: "negative", label: "PSMA-negative", set: { psmaPet: ["negative"] } },
        { value: "unknown", label: "Not done or not known" },
      ] },
      { id: "hrr", label: "Gene test for DNA repair alterations", icon: "flag", options: [
        { value: "brca-atm", label: "BRCA1, BRCA2 or ATM alteration", set: { hrrAlteration: ["brca1-brca2-atm"] } },
        { value: "other-hrr", label: "Another repair gene altered", set: { hrrAlteration: ["other-hrr"] } },
        { value: "none", label: "None found", set: { hrrAlteration: ["none-detected"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Is my cancer high or low volume, and does that change what is added to hormone therapy?",
      "Has my cancer been tested for BRCA1, BRCA2 and ATM alterations, and would a PSMA PET scan help?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The options at each point are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "Fitness for chemotherapy and other illnesses change which options are suitable; the team weighs them.",
    ],
    links: [
      { label: "Prostate cancer", href: "/cancers/prostate/" },
      { label: "Hormone-sensitive metastatic prostate cancer", href: "/cancers/prostate-mhspc/" },
      { label: "Castration-resistant prostate cancer", href: "/cancers/prostate-mcrpc/" },
      { label: "Docetaxel", href: "/drugs/docetaxel/" },
      { label: "Darolutamide", href: "/drugs/darolutamide/" },
    ],
    asOf: ASOF,
  },

  "her2-residual-adjuvant-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "breast-her2-positive"],
    title: "HER2-positive early breast cancer with cancer left after treatment before the operation: what to give after it",
    short: "HER2-positive cancer left after chemotherapy",
    lede: `For HER2-positive breast cancer that was treated before the operation and had invasive cancer left at it: the HER2 treatments trials studied for the year after the operation, and the extended treatment studied once that year is over. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("her2-residual", "her2-residual-adjuvant-decision"),
    questions: [
      { id: "when", label: "Where you are in treatment", icon: "clock", options: [
        { value: "after-surgery", label: "After the operation, choosing HER2 treatment for the next year", set: { phase: ["post-neoadjuvant"] } },
        { value: "after-year", label: "The year of HER2 treatment after the operation is finished", set: { phase: ["extended-adjuvant"] } },
      ] },
      { id: "stage", label: "Stage before treatment began", hint: "The stage group your team gave before the treatment given before the operation.", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        NOT_KNOWN,
      ] },
      { id: "nodes", label: "Lymph nodes with cancer left at the operation", icon: "vessel", options: [
        { value: "none", label: "None", set: { residualNodes: ["ypn0"] } },
        { value: "some", label: "One or more", set: { residualNodes: ["ypn-positive"] } },
        NOT_KNOWN,
      ] },
      { id: "hr", label: "Hormone receptors (oestrogen or progesterone)", icon: "flag", options: [
        { value: "positive", label: "Positive", set: { hormoneReceptor: ["positive"] } },
        { value: "negative", label: "Negative", set: { hormoneReceptor: ["negative"] } },
        NOT_KNOWN,
      ] },
      { id: "adjuvant", label: "HER2 treatment given in the year after the operation", hint: "Only once that year is finished.", icon: "layers", options: [
        { value: "trastuzumab", label: "Trastuzumab", set: { adjuvantHer2Therapy: ["trastuzumab"] }, drugs: ["trastuzumab"] },
        { value: "trastuzumab-pertuzumab", label: "Trastuzumab and pertuzumab", set: { adjuvantHer2Therapy: ["trastuzumab-pertuzumab"] }, drugs: ["trastuzumab", "pertuzumab"] },
        { value: "tdm1", label: "Trastuzumab emtansine (T-DM1)", set: { adjuvantHer2Therapy: ["trastuzumab-emtansine"] }, drugs: ["trastuzumab-emtansine"] },
        { value: "tdxd", label: "Trastuzumab deruxtecan (T-DXd)", set: { adjuvantHer2Therapy: ["trastuzumab-deruxtecan"] }, drugs: ["trastuzumab-deruxtecan"] },
        { ...NOT_KNOWN, label: "Not finished yet, or not known", priorUnknown: true },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Does the cancer left at my operation, and my stage before treatment, put me in the trial population for each of these options?",
      "What side effects would I be watching for on each option, especially for the lungs and the nerves?",
      "Once the year of HER2 treatment is over, would anything more be worth discussing for me?",
    ],
    notes: [
      "The options are trial populations, not prescribing criteria; licensing and funding differ by country.",
      "The aid assumes HER2-directed treatment was given before the operation and invasive cancer was left at it, as in the trials.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "HER2-positive breast cancer", href: "/cancers/breast-her2-positive/" },
      { label: "Trastuzumab emtansine", href: "/drugs/trastuzumab-emtansine/" },
      { label: "Trastuzumab deruxtecan", href: "/drugs/trastuzumab-deruxtecan/" },
      { label: "Neratinib", href: "/drugs/neratinib/" },
    ],
    asOf: ASOF,
  },

  "metastatic-her2-decision": {
    cancerId: "breast-cancer",
    entityIds: ["breast-cancer", "breast-her2-positive"],
    title: "HER2-positive metastatic breast cancer: treatment by what was given before and by brain metastases",
    short: "HER2-positive metastatic breast cancer",
    lede: `For HER2-positive breast cancer that has spread: the first treatments trials studied, and the treatments studied later by which HER2 drugs and chemotherapy were given before and whether there are brain metastases. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("metastatic-her2", "metastatic-her2-decision"),
    questions: [
      { id: "line", label: "Treatment so far for breast cancer that has spread", icon: "clock", options: [
        { value: "first", label: "None yet: choosing the first treatment", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "At least one treatment given", set: { phase: ["metastatic-later-line"] } },
      ] },
      { id: "prior", label: "HER2 drugs and chemotherapy already given", hint: "Before the operation, after it, or for the cancer that has spread.", icon: "layers", options: [
        { value: "none", label: "None" },
        { value: "thp", label: "Trastuzumab and pertuzumab with docetaxel", drugs: ["trastuzumab", "pertuzumab", "docetaxel"] },
        { value: "hp-paclitaxel", label: "Trastuzumab and pertuzumab with paclitaxel", drugs: ["trastuzumab", "pertuzumab", "paclitaxel"] },
        { value: "tdm1", label: "Trastuzumab and pertuzumab, then T-DM1 (trastuzumab emtansine)", drugs: ["trastuzumab", "pertuzumab", "trastuzumab-emtansine"] },
        { value: "tdxd", label: "T-DXd (trastuzumab deruxtecan)", drugs: ["trastuzumab-deruxtecan"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "brain", label: "Brain metastases", icon: "scan", options: [
        { value: "none", label: "None", set: { cnsMetastasisStatus: ["none"] } },
        { value: "stable", label: "Treated and stable", set: { cnsMetastasisStatus: ["stable-treated"] } },
        { value: "untreated", label: "Not yet treated, with no need for treatment to the brain straight away", set: { cnsMetastasisStatus: ["active-untreated"] } },
        { value: "progressing", label: "Grown after treatment to the brain, with no need to treat it again straight away", set: { cnsMetastasisStatus: ["active-progressing"] } },
        { value: "unknown", label: "Not checked or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which of these options fit what I have already had, and which would you suggest next?",
      "Should my brain be scanned before choosing, and does what it shows change the options?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The options at each point are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "The aid reads the drugs given before only as the trials' entry rules; it does not ask how long each worked.",
    ],
    links: [
      { label: "Breast cancer", href: "/cancers/breast-cancer/" },
      { label: "HER2-positive breast cancer", href: "/cancers/breast-her2-positive/" },
      { label: "Trastuzumab deruxtecan", href: "/drugs/trastuzumab-deruxtecan/" },
      { label: "Tucatinib", href: "/drugs/tucatinib/" },
    ],
    asOf: ASOF,
  },

  "melanoma-stage-iii-perioperative-decision": {
    cancerId: "melanoma",
    entityIds: ["melanoma"],
    title: "Stage III melanoma that can be removed: treatment before and after the operation",
    short: "Stage III melanoma around surgery",
    lede: `For stage III melanoma that can be removed by an operation: the immunotherapy trials studied before and after it, and the targeted treatment studied after it for a BRAF V600 mutation. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "scalpel",
    guideline: model("melanoma-io", "melanoma-stage-iii-perioperative-decision"),
    questions: [
      { id: "timing", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before", label: "Before the operation", set: { phase: ["neoadjuvant"] } },
        { value: "after", label: "After the operation", set: { phase: ["adjuvant-after-primary-surgery"] } },
      ] },
      { id: "nodes", label: "How the spread to lymph nodes was found", icon: "vessel", options: [
        { value: "clinical", label: "Felt, or seen on a scan, and confirmed by a biopsy", set: { melanomaNodalPresentation: ["clinically-detected"] } },
        { value: "sentinel", label: "Only in a sentinel lymph node biopsy", set: { melanomaNodalPresentation: ["sentinel-node-only"] } },
        NOT_KNOWN,
      ] },
      { id: "primary", label: "Where the melanoma started", icon: "compass", options: [
        { value: "cutaneous", label: "Skin, including the palms, soles or nails", set: { melanomaPrimary: ["cutaneous"] } },
        { value: "unknown-primary", label: "No starting point found", set: { melanomaPrimary: ["unknown-primary"] } },
        { value: "mucosal", label: "A mucous membrane", set: { melanomaPrimary: ["mucosal"] } },
        { value: "uveal", label: "The eye", set: { melanomaPrimary: ["uveal"] } },
        NOT_KNOWN,
      ] },
      { id: "braf", label: "BRAF V600 result", icon: "scan", options: [
        { value: "mutant", label: "BRAF V600 mutation found", set: { brafV600: ["mutant"] } },
        { value: "wild-type", label: "No BRAF V600 mutation", set: { brafV600: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Would treatment before the operation be possible for me, and what would change after it?",
      "Has my melanoma been tested for a BRAF V600 mutation?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The options are trial populations, not prescribing criteria; licensing and funding differ by country.",
      "The trials studied melanoma of the skin or of unknown primary; melanoma of the eye or of a mucous membrane is outside them.",
    ],
    links: [
      { label: "Melanoma", href: "/cancers/melanoma/" },
      { label: "Melanoma decisions", href: "/cancers/melanoma/decisions/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
      { label: "Dabrafenib", href: "/drugs/dabrafenib/" },
    ],
    asOf: ASOF,
  },

  "gyn-endometrial-decision": {
    cancerId: "endometrial",
    entityIds: ["endometrial", "advanced-recurrent-endometrial-cancer"],
    title: "Advanced or recurrent endometrial cancer: immunotherapy with chemotherapy first, and treatment after platinum",
    short: "Advanced endometrial cancer",
    lede: `For endometrial cancer that is advanced or has come back: the first treatments trials studied, adding an immunotherapy to carboplatin and paclitaxel, by mismatch repair result and when chemotherapy was last given, and the treatment studied after platinum chemotherapy. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("gynae-endometrial-cervical", "gyn-endometrial-decision"),
    questions: [
      { id: "history", label: "Treatment so far", hint: "Chemotherapy after surgery for the first cancer counts as given before.", icon: "clock", options: [
        { value: "untreated", label: "Advanced or recurrent, no chemotherapy before", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-first-line"], endometrialHistory: ["untreated"] } },
        { value: "adjuvant-under-6m", label: "Came back less than six months after chemotherapy following surgery", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-first-line"], endometrialHistory: ["adjuvant-under-6m"] } },
        { value: "adjuvant-6-12m", label: "Came back six to twelve months after chemotherapy following surgery", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-first-line"], endometrialHistory: ["adjuvant-6-to-under-12m"] } },
        { value: "adjuvant-12m-plus", label: "Came back twelve months or more after chemotherapy following surgery", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-first-line"], endometrialHistory: ["adjuvant-at-least-12m"] } },
        { value: "after-platinum", label: "Grew after platinum chemotherapy, no immunotherapy or VEGF drug before", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-later-line"], endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"] } },
        { value: "prior-io", label: "Immunotherapy or a VEGF drug already given", cancer: "advanced-recurrent-endometrial-cancer", set: { phase: ["metastatic-later-line"], endometrialHistory: ["prior-pd-or-vegf"] } },
      ] },
      { id: "mmr", label: "Mismatch repair (MMR) result", hint: "Deficient is sometimes reported as MSI-high; proficient as microsatellite stable.", icon: "scan", options: [
        { value: "deficient", label: "Deficient (dMMR)", set: { mismatchRepair: ["deficient"] } },
        { value: "proficient", label: "Proficient (pMMR)", set: { mismatchRepair: ["proficient"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Is my cancer mismatch repair deficient or proficient, and how was it tested?",
      "How long after my last chemotherapy did the cancer come back, and does that change which trials apply?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The first-line options are alternatives the trials studied separately against chemotherapy, not a ranking.",
      "The aid covers the trials in the decision model, not every treatment for endometrial cancer.",
    ],
    links: [
      { label: "Endometrial cancer", href: "/cancers/endometrial/" },
      { label: "Advanced or recurrent endometrial cancer", href: "/cancers/advanced-recurrent-endometrial-cancer/" },
      { label: "Dostarlimab", href: "/drugs/dostarlimab/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Lenvatinib", href: "/drugs/lenvatinib/" },
    ],
    asOf: ASOF,
  },

  "gyn-cervical-decision": {
    cancerId: "cervical",
    entityIds: ["cervical", "locally-advanced-cervical-cancer", "recurrent-metastatic-cervical-cancer"],
    title: "Cervical cancer: adding to chemoradiotherapy, and first treatment once cure is no longer possible",
    short: "Cervical cancer treatment",
    lede: `For cervical cancer: what trials added to cisplatin chemoradiotherapy for locally advanced cancer, by FIGO stage, and the first treatment studied for cancer that has come back or spread, by PD-L1 result. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("gynae-endometrial-cervical", "gyn-cervical-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "locally-advanced", label: "Newly diagnosed, locally advanced, chemoradiotherapy planned", cancer: "locally-advanced-cervical-cancer" },
        { value: "recurrent-first", label: "Come back or spread, no treatment for it yet", cancer: "recurrent-metastatic-cervical-cancer", set: { phase: ["metastatic-first-line"] } },
        { value: "recurrent-later", label: "Come back or spread, after treatment for it", cancer: "recurrent-metastatic-cervical-cancer", set: { phase: ["metastatic-later-line"] } },
      ] },
      { id: "cps", label: "PD-L1 combined positive score (CPS)", hint: "From a test on the tumour.", icon: "scan", options: [
        { value: "below-1", label: "Below 1", set: { cervicalCps: ["below-1"] } },
        { value: "1-plus", label: "1 or more", set: { cervicalCps: ["1-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "figo2014", label: "FIGO stage, 2014 edition", hint: "Answer only if your report uses this edition; stages are not translated between editions.", icon: "layers", options: [
        { value: "ib2-iib-node-positive", label: "IB2 to IIB, with lymph nodes involved", set: { cervicalFigo2014: ["ib2-iib-node-positive"] } },
        { value: "iii-iva", label: "III to IVA", set: { cervicalFigo2014: ["iii-iva"] } },
        { value: "other", label: "Another stage", set: { cervicalFigo2014: ["other"] } },
        { value: "unknown", label: "Not known, or another edition" },
      ] },
      { id: "figo2008", label: "FIGO stage, 2008 edition", hint: "Answer only if your report uses this edition; stages are not translated between editions.", icon: "layers", options: [
        { value: "ib1-node-positive", label: "IB1, with lymph nodes involved", set: { cervicalFigo2008: ["ib1-node-positive"] } },
        { value: "ib2-iib", label: "IB2 to IIB", set: { cervicalFigo2008: ["ib2-iib"] } },
        { value: "iiib", label: "IIIB", set: { cervicalFigo2008: ["iiib"] } },
        { value: "iva", label: "IVA", set: { cervicalFigo2008: ["iva"] } },
        { value: "other", label: "Another stage", set: { cervicalFigo2008: ["other"] } },
        { value: "unknown", label: "Not known, or another edition" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which FIGO edition does my report use, and which stage does it give?",
      "Has my tumour been tested for PD-L1, and what was the combined positive score?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The chemoradiotherapy trials staged cancer by different FIGO editions, so the aid asks each edition separately rather than translating one into the other.",
      "The aid covers the trials in the decision model, not every treatment for cervical cancer.",
    ],
    links: [
      { label: "Cervical cancer", href: "/cancers/cervical/" },
      { label: "Locally advanced cervical cancer", href: "/cancers/locally-advanced-cervical-cancer/" },
      { label: "Recurrent or metastatic cervical cancer", href: "/cancers/recurrent-metastatic-cervical-cancer/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
    ],
    asOf: ASOF,
  },

  "biliary-tract-treatment-decision": {
    cancerId: "biliary-tract-cancer",
    entityIds: ["biliary-tract-cancer", "cholangiocarcinoma", "gallbladder"],
    title: "Biliary tract cancer that cannot be removed: first treatment, and targeted treatment after it",
    short: "Advanced biliary tract cancer",
    lede: `For bile duct or gallbladder cancer that cannot be removed or has spread: the chemotherapy and immunotherapy trials studied first, and the chemotherapy and targeted treatments studied after it, by IDH1, FGFR2 and HER2 results. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "liver",
    guideline: model("biliary-tract-treatment", "biliary-tract-treatment-decision"),
    questions: [
      { id: "site", label: "Where the cancer started", icon: "liver", options: [
        { value: "cholangiocarcinoma", label: "The bile ducts (cholangiocarcinoma)", cancer: "cholangiocarcinoma" },
        { value: "gallbladder", label: "The gallbladder", cancer: "gallbladder" },
        { value: "unknown", label: "Another site, or not known" },
      ] },
      { id: "extent", label: "Can it be removed by an operation?", icon: "scalpel", options: [
        { value: "resectable", label: "Yes, or perhaps", set: { resectability: ["resectable", "borderline"] } },
        { value: "locally-advanced", label: "No, but it has not spread to other organs", set: { resectability: ["locally-advanced"] } },
        { value: "metastatic", label: "No, it has spread to other organs", set: { resectability: ["metastatic"] } },
      ] },
      { id: "line", label: "Treatment so far for the advanced cancer", icon: "clock", options: [
        { value: "first", label: "None yet: choosing the first treatment", set: { phase: ["metastatic-first-line"], biliaryProgression: ["none"] } },
        { value: "gemcis", label: "Grew after gemcitabine and cisplatin alone", set: { phase: ["metastatic-later-line"], biliaryProgression: ["gemcis-alone"] }, drugs: ["gemcitabine", "cisplatin"] },
        { value: "gemcis-io", label: "Grew after gemcitabine and cisplatin with an immunotherapy", set: { phase: ["metastatic-later-line"], biliaryProgression: ["other-gemcitabine"] }, drugs: ["gemcitabine", "cisplatin"] },
        { value: "other-gem", label: "Grew after another treatment with gemcitabine", set: { phase: ["metastatic-later-line"], biliaryProgression: ["other-gemcitabine"] }, drugs: ["gemcitabine"] },
        { value: "fluorouracil", label: "Grew after fluorouracil-based treatment without gemcitabine", set: { phase: ["metastatic-later-line"], biliaryProgression: ["fluorouracil-without-gemcitabine"] } },
        { value: "other", label: "Grew after another treatment", set: { phase: ["metastatic-later-line"], biliaryProgression: ["other"] } },
      ] },
      { id: "lines", label: "How many treatments for the advanced cancer so far", icon: "layers", options: [
        { value: "one", label: "One", set: { priorBiliaryLines: ["one"] } },
        { value: "two", label: "Two", set: { priorBiliaryLines: ["two"] } },
        { value: "three-plus", label: "Three or more", set: { priorBiliaryLines: ["three-or-more"] } },
        { ...NOT_KNOWN, label: "None yet, or not known" },
      ] },
      { id: "ecog", label: "Performance status (ECOG)", hint: "How much the illness limits daily activity: 0 is not at all, 4 is in bed all day.", icon: "watch", options: [
        { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "2", set: { performanceStatus: ["2"] } },
        { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
        NOT_KNOWN,
      ] },
      { id: "platinum", label: "Which chemotherapy you could have", hint: "The team judges this from kidney function, hearing, nerve damage, the heart and general fitness.", icon: "flag", options: [
        { value: "cisplatin", label: "Cisplatin", set: { platinumFitness: ["cisplatin"] } },
        { value: "carboplatin", label: "Carboplatin, not cisplatin", set: { platinumFitness: ["carboplatin-only"] } },
        { value: "neither", label: "Neither", set: { platinumFitness: ["neither"] } },
        NOT_KNOWN,
      ] },
      { id: "checkpoint", label: "Could you have an immunotherapy?", hint: "Some autoimmune conditions or earlier treatments rule it out.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { checkpointEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { checkpointEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
      { id: "idh1", label: "IDH1 result", icon: "scan", options: [
        { value: "mutant", label: "IDH1 mutation found", set: { idh1Mutation: ["mutant"] } },
        { value: "wild-type", label: "No IDH1 mutation", set: { idh1Mutation: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "fgfr2", label: "FGFR2 result", icon: "scan", options: [
        { value: "fusion", label: "FGFR2 fusion or rearrangement", set: { fgfr2Alteration: ["fusion-or-rearrangement"] } },
        { value: "other", label: "Another FGFR2 change", set: { fgfr2Alteration: ["other"] } },
        { value: "none", label: "No FGFR2 change", set: { fgfr2Alteration: ["none"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "her2", label: "HER2 result", icon: "scan", options: [
        { value: "amp-3", label: "Amplified, and 3+ on staining", set: { biliaryHer2: ["amplified-ihc-3-plus"] } },
        { value: "amp-2", label: "Amplified, and 2+ on staining", set: { biliaryHer2: ["amplified-ihc-2-plus"] } },
        { value: "other", label: "Another result", set: { biliaryHer2: ["other"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "targeted", label: "Targeted drugs already given", icon: "layers", options: [
        { value: "none", label: "None", set: { priorIdhInhibitor: ["none"], priorSelectiveFgfrInhibitor: ["none"], priorHer2Targeted: ["none"] } },
        { value: "idh", label: "An IDH inhibitor only", set: { priorIdhInhibitor: ["given"], priorSelectiveFgfrInhibitor: ["none"], priorHer2Targeted: ["none"] } },
        { value: "fgfr", label: "An FGFR inhibitor only", set: { priorIdhInhibitor: ["none"], priorSelectiveFgfrInhibitor: ["given"], priorHer2Targeted: ["none"] } },
        { value: "her2", label: "A HER2-targeted drug only", set: { priorIdhInhibitor: ["none"], priorSelectiveFgfrInhibitor: ["none"], priorHer2Targeted: ["given"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my cancer been tested for IDH1, FGFR2 and HER2, and on which sample?",
      "Could I have cisplatin and an immunotherapy, and if not, what changes?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The targeted options are for cancers with the change each trial required; a gene test on the tumour decides which, if any, apply.",
      "The aid covers the trials in the decision model, not every treatment for biliary tract cancer.",
    ],
    links: [
      { label: "Biliary tract cancer", href: "/cancers/biliary-tract-cancer/" },
      { label: "Cholangiocarcinoma", href: "/cancers/cholangiocarcinoma/" },
      { label: "Durvalumab", href: "/drugs/durvalumab/" },
      { label: "Ivosidenib", href: "/drugs/ivosidenib/" },
      { label: "Pemigatinib", href: "/drugs/pemigatinib/" },
      { label: "Zanidatamab", href: "/drugs/zanidatamab/" },
    ],
    asOf: ASOF,
  },

  "hcc-treatment-decision": {
    cancerId: "hcc",
    entityIds: ["hcc", "hcc-advanced", "hcc-intermediate"],
    title: "Liver cancer (hepatocellular carcinoma): after removal or ablation, with chemoembolisation, and first systemic treatment",
    short: "Liver cancer (HCC) treatment",
    lede: `For hepatocellular carcinoma: what trials studied after an operation or ablation, alongside chemoembolisation, and as first systemic treatment when it cannot be removed, by liver function, varices and bleeding. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "liver",
    guideline: model("hcc-treatment", "hcc-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "first-systemic", label: "Cannot be removed or treated locally: choosing a first drug treatment", set: { hccSetting: ["unresectable-first-line"] } },
        { value: "after-resection", label: "After an operation to remove it, at high risk of coming back", set: { hccSetting: ["high-risk-after-resection"] } },
        { value: "after-ablation", label: "After ablation, at high risk of coming back", set: { hccSetting: ["high-risk-after-ablation"] } },
        { value: "tace", label: "Chemoembolisation (TACE) planned", set: { hccSetting: ["tace-eligible"] } },
        { value: "other", label: "Something else", set: { hccSetting: ["other"] } },
      ] },
      { id: "child-pugh", label: "Liver function (Child-Pugh score)", icon: "liver", options: [
        { value: "a", label: "A", set: { childPugh: ["a"] } },
        { value: "b7", label: "B7", set: { childPugh: ["b7"] } },
        { value: "b8-9", label: "B8 or B9", set: { childPugh: ["b8-9"] } },
        { value: "c", label: "C", set: { childPugh: ["c"] } },
        NOT_KNOWN,
      ] },
      { id: "ecog", label: "Performance status (ECOG)", hint: "How much the illness limits daily activity: 0 is not at all, 4 is in bed all day.", icon: "watch", options: [
        { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "2", set: { performanceStatus: ["2"] } },
        { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
        NOT_KNOWN,
      ] },
      { id: "varices", label: "Varices (swollen veins in the gullet or stomach)", hint: "Found by an endoscopy, a camera test.", icon: "vessel", options: [
        { value: "managed", label: "Checked by endoscopy, and treated if needed", set: { hccVarices: ["screened-and-managed"] } },
        { value: "unscreened", label: "Not checked", set: { hccVarices: ["unscreened"] } },
        { value: "untreated", label: "Found at high risk of bleeding, not treated", set: { hccVarices: ["untreated-high-risk"] } },
        { value: "bled", label: "Bled recently", set: { hccVarices: ["recent-variceal-bleed"] } },
        NOT_KNOWN,
      ] },
      { id: "bleeding", label: "Last bleed from the stomach or bowel", hint: "Any bleed, not only from varices.", icon: "watch", options: [
        { value: "within-28-days", label: "Within the last 28 days", set: { hccGiBleeding: ["within-28-days"] } },
        { value: "28-days-to-6-months", label: "Between 28 days and six months ago", set: { hccGiBleeding: ["over-28-days-to-six-months"] } },
        { value: "6-to-12-months", label: "Between six and twelve months ago", set: { hccGiBleeding: ["over-six-to-twelve-months"] } },
        { value: "none", label: "None in the last year", set: { hccGiBleeding: ["none-within-year"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What is my Child-Pugh score, and does it change which treatments I could have?",
      "Do I need an endoscopy to check for varices before starting treatment?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The first-line options are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "Some cards report trials whose result was negative; each card says what was found.",
    ],
    links: [
      { label: "Hepatocellular carcinoma", href: "/cancers/hcc/" },
      { label: "Advanced hepatocellular carcinoma", href: "/cancers/hcc-advanced/" },
      { label: "Atezolizumab", href: "/drugs/atezolizumab/" },
      { label: "Durvalumab", href: "/drugs/durvalumab/" },
      { label: "Lenvatinib", href: "/drugs/lenvatinib/" },
    ],
    asOf: ASOF,
  },

  "gastric-gej-treatment-decision": {
    cancerId: "gastric",
    entityIds: ["gastric", "gastric-her2-positive", "gastric-cldn18-2-positive"],
    title: "Stomach and gastro-oesophageal junction cancer: treatment around surgery, and first treatment when it cannot be removed",
    short: "Stomach and junction cancer treatment",
    lede: `For adenocarcinoma of the stomach or gastro-oesophageal junction: the chemotherapy and immunotherapy trials studied around an operation, and the first treatments studied when it cannot be removed, by HER2, PD-L1 and CLDN18.2 results. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("gastric-gej-treatment", "gastric-gej-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "resectable", label: "Can be removed, treatment before the operation planned", set: { phase: ["neoadjuvant"], resectability: ["resectable"] } },
        { value: "locally-advanced", label: "Cannot be removed, has not spread to other organs: no treatment for it yet", set: { phase: ["metastatic-first-line"], resectability: ["locally-advanced"] } },
        { value: "metastatic", label: "Has spread to other organs: no treatment for it yet", set: { phase: ["metastatic-first-line"], resectability: ["metastatic"] } },
      ] },
      { id: "stage", label: "Stage", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
        NOT_KNOWN,
      ] },
      { id: "her2", label: "HER2 result", icon: "scan", options: [
        { value: "negative", label: "Negative", set: { gastricHer2: ["negative"] } },
        { value: "ihc-3", label: "3+ on staining", set: { gastricHer2: ["ihc-3"] } },
        { value: "ihc-2-ish", label: "2+ on staining, with a positive ISH test", set: { gastricHer2: ["ihc-2-ish-positive"] } },
        { value: "ihc-0-1-fish", label: "0 or 1+ on staining, with a positive FISH test", set: { gastricHer2: ["ihc-0-1-fish-positive"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "cps", label: "PD-L1 combined positive score (CPS)", icon: "scan", options: [
        { value: "below-1", label: "Below 1", set: { gastricCps: ["below-1"] } },
        { value: "1-4", label: "1 to 4", set: { gastricCps: ["1-to-4"] } },
        { value: "5-9", label: "5 to 9", set: { gastricCps: ["5-to-9"] } },
        { value: "10-plus", label: "10 or more", set: { gastricCps: ["10-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "cldn", label: "CLDN18.2 result", icon: "scan", options: [
        { value: "positive", label: "Positive", set: { cldn182: ["positive"] } },
        { value: "negative", label: "Negative", set: { cldn182: ["negative"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "checkpoint", label: "Could you have an immunotherapy?", hint: "Some autoimmune conditions or earlier treatments rule it out.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { checkpointEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { checkpointEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my cancer been tested for HER2, PD-L1 and CLDN18.2, and what were the results?",
      "Would treatment before an operation be possible for me?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The first-line options are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "The aid covers the trials in the decision model, not every treatment for stomach or junction cancer.",
    ],
    links: [
      { label: "Stomach cancer", href: "/cancers/gastric/" },
      { label: "HER2-positive stomach cancer", href: "/cancers/gastric-her2-positive/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
      { label: "Zolbetuximab", href: "/drugs/zolbetuximab/" },
      { label: "Trastuzumab", href: "/drugs/trastuzumab/" },
    ],
    asOf: ASOF,
  },

  "hnscc-treatment-decision": {
    cancerId: "head-and-neck",
    entityIds: ["head-and-neck", "recurrent-metastatic-hnscc", "hpv-positive-oropharyngeal-cancer"],
    title: "Head and neck squamous cell cancer: immunotherapy, chemotherapy and cetuximab",
    short: "Head and neck cancer treatment",
    lede: `For squamous cell cancer of the head and neck: the immunotherapy studied around an operation, radiotherapy with cisplatin or cetuximab for HPV-positive cancer of the oropharynx, and the first and later treatments studied once it has come back or spread, by PD-L1 result. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("hnscc-treatment", "hnscc-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "surgery", label: "Newly diagnosed, locally advanced, operation planned", set: { phase: ["neoadjuvant"], hnsccPathway: ["surgery-based"] } },
        { value: "hpv-oropharynx-rt", label: "Newly diagnosed HPV-positive cancer of the oropharynx, radiotherapy planned without an operation", cancer: "hpv-positive-oropharyngeal-cancer", set: { hnsccPathway: ["definitive-radiotherapy"] } },
        { value: "other-rt", label: "Newly diagnosed, another kind, radiotherapy planned without an operation", set: { hnsccPathway: ["definitive-radiotherapy"] } },
        { value: "recurrent-first", label: "Come back or spread, no treatment for it yet, and not growing within six months of platinum", cancer: "recurrent-metastatic-hnscc", set: { phase: ["metastatic-first-line"], hnsccPlatinumStatus: ["not-refractory"] } },
        { value: "recurrent-refractory", label: "Come back or spread, growing within six months of platinum chemotherapy", cancer: "recurrent-metastatic-hnscc", set: { phase: ["metastatic-later-line"], hnsccPlatinumStatus: ["refractory"] } },
      ] },
      { id: "cps", label: "PD-L1 combined positive score (CPS)", icon: "scan", options: [
        { value: "below-1", label: "Below 1", set: { hnsccCps: ["below-1"] } },
        { value: "1-9", label: "1 to 9", set: { hnsccCps: ["1-to-9"] } },
        { value: "10-19", label: "10 to 19", set: { hnsccCps: ["10-to-19"] } },
        { value: "20-plus", label: "20 or more", set: { hnsccCps: ["20-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "cisplatin", label: "Could you have cisplatin with radiotherapy?", hint: "The team judges this from kidney function, hearing, nerve damage and general fitness.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { hnsccCisplatinFitness: ["eligible"] } },
        { value: "ineligible", label: "No", set: { hnsccCisplatinFitness: ["ineligible"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my tumour been tested for PD-L1, and what was the combined positive score?",
      "If my cancer is HPV-positive, does that change the treatment you would suggest?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The options are trial populations, not prescribing criteria; licensing and funding differ by country.",
      "Some cards report trials in which a gentler treatment did worse; each card says what was found.",
    ],
    links: [
      { label: "Head and neck cancer", href: "/cancers/head-and-neck/" },
      { label: "Recurrent or metastatic head and neck cancer", href: "/cancers/recurrent-metastatic-hnscc/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Cetuximab", href: "/drugs/cetuximab/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
    ],
    asOf: ASOF,
  },

  "oesophageal-treatment-decision": {
    cancerId: "esophageal",
    entityIds: ["esophageal"],
    title: "Oesophageal and junction cancer: treatment around surgery, and first treatment for advanced squamous cancer",
    short: "Oesophageal cancer treatment",
    lede: `For cancer of the oesophagus or the gastro-oesophageal junction: chemotherapy or chemoradiation before an operation, nivolumab after it when cancer remains, and the first treatments studied for squamous cancer that cannot be removed or has spread, by PD-L1 results. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("oesophageal-treatment", "oesophageal-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "resectable", label: "Can be removed, treatment before the operation planned", set: { phase: ["neoadjuvant"], resectability: ["resectable"] } },
        { value: "after-operation", label: "Treatment before the operation and the operation are done", set: { phase: ["post-neoadjuvant"] } },
        { value: "locally-advanced", label: "Cannot be removed, has not spread to other organs: no treatment for it yet", set: { phase: ["metastatic-first-line"], resectability: ["locally-advanced"] } },
        { value: "metastatic", label: "Has spread to other organs: no treatment for it yet", set: { phase: ["metastatic-first-line"], resectability: ["metastatic"] } },
      ] },
      { id: "histology", label: "Type of cancer on the pathology report", icon: "shape", options: [
        { value: "adenocarcinoma", label: "Adenocarcinoma", set: { oesophagealHistology: ["adenocarcinoma"] } },
        { value: "squamous", label: "Squamous cell carcinoma", set: { oesophagealHistology: ["squamous"] } },
        { value: "other", label: "Another type", set: { oesophagealHistology: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "Stage before treatment", hint: "The stage group your team gave before any treatment.", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
        NOT_KNOWN,
      ] },
      { id: "operation", label: "Treatment before the operation, and what the pathology found", hint: "Only once the operation is done.", icon: "margin", options: [
        { value: "chemoradiation-residual", label: "Chemoradiation before it; cancer remained in what was removed, with clear margins", set: { oesophagealPretreatment: ["chemoradiation"], oesophagealMargins: ["r0"], oesophagealPathology: ["residual"] } },
        { value: "chemoradiation-complete", label: "Chemoradiation before it; no cancer remained in what was removed", set: { oesophagealPretreatment: ["chemoradiation"], oesophagealPathology: ["complete-response"] } },
        { value: "involved-margin", label: "Cancer reached the edge of what was removed (margins not clear)", set: { oesophagealMargins: ["involved"] } },
        { value: "chemotherapy", label: "Chemotherapy alone before it", set: { oesophagealPretreatment: ["chemotherapy"] } },
        { value: "none", label: "No treatment before it", set: { oesophagealPretreatment: ["none"] } },
        NOT_KNOWN,
      ] },
      { id: "cps", label: "PD-L1 combined positive score (CPS)", hint: "Counts tumour and immune cells. From a test on the tumour.", icon: "scan", options: [
        { value: "below-1", label: "Below 1", set: { oesophagealCps: ["below-1"] } },
        { value: "1-9", label: "1 to 9", set: { oesophagealCps: ["1-to-9"] } },
        { value: "10-plus", label: "10 or more", set: { oesophagealCps: ["10-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "tumour-cells", label: "PD-L1 on tumour cells", hint: "A separate scale that counts tumour cells only.", icon: "scan", options: [
        { value: "below-1", label: "Below 1%", set: { pdl1TumourCells: ["below-1"] } },
        { value: "1-49", label: "1% to 49%", set: { pdl1TumourCells: ["1-to-49"] } },
        { value: "50-plus", label: "50% or more", set: { pdl1TumourCells: ["50-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "tap", label: "PD-L1 tumour area positivity (TAP)", hint: "Another PD-L1 test, the one used in the tislelizumab trial.", icon: "scan", options: [
        { value: "below-5", label: "Below 5%", set: { oesophagealTap: ["below-5"] } },
        { value: "5-plus", label: "5% or more", set: { oesophagealTap: ["5-or-more"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "checkpoint", label: "Could you have an immunotherapy?", hint: "Some autoimmune conditions or earlier treatments rule it out.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { checkpointEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { checkpointEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Is my cancer an adenocarcinoma or a squamous cell carcinoma, and how does that change the options?",
      "Which PD-L1 tests have been done on my tumour, and on which scale is each result?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The first-line options are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "The combined positive score, staining on tumour cells and tumour area positivity are different PD-L1 tests; a result on one is not a result on another.",
      "The aid covers the trials in the decision model, not every treatment for oesophageal cancer.",
    ],
    links: [
      { label: "Oesophageal cancer", href: "/cancers/esophageal/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Tislelizumab", href: "/drugs/tislelizumab/" },
    ],
    asOf: ASOF,
  },

  "cll-treatment-decision": {
    cancerId: "cll",
    entityIds: ["cll"],
    title: "Chronic lymphocytic leukaemia: first treatment, and treatment after it comes back",
    short: "CLL treatment",
    lede: `For chronic lymphocytic leukaemia that needs treatment: the targeted drugs and chemoimmunotherapy studied as first treatment, by fitness and TP53 result, and the drugs studied when it comes back, by which targeted drug came before. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("cll-treatment", "cll-treatment-decision"),
    questions: [
      { id: "line", label: "Where you are in treatment", icon: "clock", options: [
        { value: "first", label: "First treatment", set: { cllLine: ["first-line"] } },
        { value: "relapsed", label: "Came back after treatment, or stopped responding to it", set: { cllLine: ["relapsed-refractory"] } },
      ] },
      { id: "fitness", label: "Fitness for chemoimmunotherapy", hint: "For first treatment. The team judges this from age, other illnesses and kidney function.", icon: "age", options: [
        { value: "fit", label: "Fit enough for fludarabine, cyclophosphamide and rituximab", set: { cllFitness: ["fit-for-chemoimmunotherapy"] } },
        { value: "older-or-comorbid", label: "Older, or with other illnesses or reduced kidney function", set: { cllFitness: ["older-or-comorbid"] } },
        NOT_KNOWN,
      ] },
      { id: "tp53", label: "Deletion 17p or TP53 mutation", hint: "From a test on the leukaemia cells.", icon: "flag", options: [
        { value: "intact", label: "Neither found", set: { cllTp53Status: ["intact"] } },
        { value: "aberrant", label: "Deletion 17p or a TP53 mutation found", set: { cllTp53Status: ["del17p-or-tp53-mutated"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "prior", label: "Targeted drugs already given", hint: "For leukaemia that came back. A BTK inhibitor is ibrutinib, acalabrutinib, zanubrutinib or pirtobrutinib.", icon: "layers", options: [
        { value: "neither", label: "Neither a BTK inhibitor nor venetoclax", set: { cllPriorTargeted: ["targeted-therapy-naive"] } },
        { value: "btk", label: "A BTK inhibitor, not venetoclax", set: { cllPriorTargeted: ["btk-inhibitor-exposed"] } },
        { value: "venetoclax", label: "Venetoclax, not a BTK inhibitor", set: { cllPriorTargeted: ["venetoclax-exposed"] } },
        { value: "both", label: "Both a BTK inhibitor and venetoclax", set: { cllPriorTargeted: ["btk-inhibitor-and-venetoclax-exposed"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my leukaemia been tested for deletion 17p, TP53 mutation and IGHV status, and what were the results?",
      "Would you suggest a fixed course of treatment or one continued until the leukaemia grows, and why?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "The options are alternatives the trials studied separately, not a ranking, unless a card says so.",
      "Not everyone with chronic lymphocytic leukaemia needs treatment straight away; this aid is for when your team has said treatment is needed.",
      "The aid covers the trials in the decision model, not every treatment for chronic lymphocytic leukaemia.",
    ],
    links: [
      { label: "Chronic lymphocytic leukaemia", href: "/cancers/cll/" },
      { label: "Venetoclax", href: "/drugs/venetoclax/" },
      { label: "Ibrutinib", href: "/drugs/ibrutinib/" },
      { label: "Acalabrutinib", href: "/drugs/acalabrutinib/" },
      { label: "Zanubrutinib", href: "/drugs/zanubrutinib/" },
      { label: "Obinutuzumab", href: "/drugs/obinutuzumab/" },
    ],
    asOf: ASOF,
  },

  "glioblastoma-1l-decision": {
    cancerId: "glioblastoma",
    entityIds: ["glioblastoma", "mgmt"],
    title: "Newly diagnosed IDH-wildtype glioblastoma: initial radiation and chemotherapy, and maintenance after chemoradiation",
    short: "Glioblastoma initial treatment",
    lede: `For newly diagnosed IDH-wildtype glioblastoma: the radiation and temozolomide schedules guidelines and trials studied at first treatment, by MGMT promoter methylation, age, fitness and performance status, and tumour treating fields during maintenance after chemoradiation. Each option quotes its source and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "scan",
    guideline: model("glioblastoma-mgmt", "glioblastoma-1l-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "initial", label: "Newly diagnosed, choosing initial treatment after surgery or biopsy", set: { gbmSetting: ["initial"] } },
        { value: "maintenance-chemoradiation", label: "Finished radiation with temozolomide, no growth on scan: choosing maintenance", set: { gbmSetting: ["maintenance-without-progression"] }, drugs: ["temozolomide"] },
        { value: "maintenance-without-tmz", label: "Finished initial treatment without temozolomide, no growth on scan", set: { gbmSetting: ["maintenance-without-progression"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "mgmt", label: "MGMT promoter methylation result", hint: "From a test on the tumour tissue removed at surgery or biopsy.", icon: "scan", options: [
        { value: "methylated", label: "Methylated", set: { mgmtMethylation: ["methylated"] } },
        { value: "unmethylated", label: "Unmethylated", set: { mgmtMethylation: ["unmethylated"] } },
        { value: "indeterminate", label: "Indeterminate", set: { mgmtMethylation: ["indeterminate"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "age", label: "Age", hint: "The short-course chemoradiation trial (CE.6) used 65 as its age cut.", icon: "age", options: [
        { value: "under-65", label: "Under 65", set: { gbmAgeGroup: ["under-65"] } },
        { value: "65-or-older", label: "65 or older", set: { gbmAgeGroup: ["65-or-older"] } },
        NOT_KNOWN,
      ] },
      { id: "fitness", label: "Fitness for full six-week radiation with temozolomide", hint: "Judged by the team from daily function, recovery after surgery and other illnesses, separately from age.", icon: "flag", options: [
        { value: "fit", label: "Fit for full six-week chemoradiation", set: { treatmentFitness: ["fit"] } },
        { value: "less-fit", label: "Full six-week chemoradiation unsuitable or too burdensome, able to have a gentler treatment", set: { treatmentFitness: ["less-fit"] } },
        { value: "not-fit", label: "Not well enough for radiation or chemotherapy", set: { treatmentFitness: ["not-fit"] } },
        NOT_KNOWN,
      ] },
      { id: "ecog", label: "Performance status (ECOG)", hint: "How much the illness limits daily activity: 0 is not at all, 4 is in bed all day.", icon: "watch", options: [
        { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "2", set: { performanceStatus: ["2"] } },
        { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my tumour been tested for IDH status and MGMT promoter methylation, and what were the results?",
      "Which radiation schedule and chemotherapy plan fit my recovery and daily function, and why?",
      "If I finish chemoradiation without progression, is maintenance temozolomide with tumour treating fields an option for me?",
    ],
    notes: [
      "Some cards show why routine addition of bevacizumab or nivolumab is not supported by the trials; read each card's title and quoted results together.",
      "Several older trials enrolled glioblastoma by histology before IDH-wildtype disease was defined separately; the guideline applies their results to current IDH-wildtype glioblastoma.",
      "The aid covers the trials and guideline statements in the decision model, not every treatment or clinical trial for glioblastoma.",
    ],
    links: [
      { label: "Glioma and glioblastoma", href: "/cancers/glioblastoma/" },
      { label: "Glioblastoma decisions", href: "/cancers/glioblastoma/decisions/" },
      { label: "MGMT promoter methylation", href: "/terms/mgmt/" },
      { label: "Temozolomide", href: "/drugs/temozolomide/" },
      { label: "Lomustine", href: "/drugs/lomustine/" },
    ],
    asOf: ASOF,
  },

  "tnbc-neoadjuvant-backbone-decision": {
    cancerId: "tnbc",
    entityIds: ["tnbc", "breast-cancer", "pcr"],
    title: "Stage II or III triple-negative breast cancer before surgery: chemotherapy backbones with pembrolizumab",
    short: "TNBC chemotherapy before surgery",
    lede: `For stage II or III triple-negative breast cancer before the operation: the four-drug chemotherapy backbone with pembrolizumab studied in KEYNOTE-522 alongside the carboplatin trials, and the single-arm anthracycline-sparing docetaxel and carboplatin schedule studied with pembrolizumab in NeoPACT. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("tnbc-residual", "tnbc-neoadjuvant-backbone-decision"),
    questions: [
      { id: "point", label: "Where you are in treatment", icon: "clock", options: [
        { value: "before-surgery", label: "Before the operation, choosing treatment before surgery", set: { phase: ["neoadjuvant"] } },
        { value: "after-surgery", label: "The operation has already been done", set: { phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"] } },
        { value: "metastatic", label: "The cancer has spread to other organs", set: { phase: ["metastatic-first-line", "metastatic-later-line"] } },
        { value: "unknown", label: "Not known yet", hint: NOT_KNOWN.hint, set: { phase: ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery"] } },
      ] },
      { id: "stage", label: "Stage before treatment", hint: "The stage group on your report (I, II, III or IV).", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
        { value: "unknown", label: "Not known yet", hint: NOT_KNOWN.hint, set: { clinicalStage: ["I", "II", "III", "IV"] } },
      ] },
      { id: "type", label: "Breast cancer type", icon: "shape", options: [
        { value: "tnbc", label: "Triple-negative", set: { receptorStatus: ["triple-negative"] } },
        { value: "hr-pos", label: "Hormone receptor-positive, HER2-negative", set: { receptorStatus: ["hr-positive-her2-negative"] } },
        { value: "her2-pos", label: "HER2-positive", set: { receptorStatus: ["her2-positive"] } },
        { value: "unknown", label: "Not tested or not known", hint: NOT_KNOWN.hint, set: { receptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"] } },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Does my heart function or medical history affect whether an anthracycline is suitable for me?",
      "Have these two chemotherapy backbones with pembrolizumab been compared directly in a completed randomised trial?",
      "What blood tests and heart checks would I need during treatment before the operation?",
    ],
    notes: [
      "No completed randomised trial has compared the anthracycline-sparing NeoPACT regimen directly with the KEYNOTE-522 regimen; SCARLET is recruiting to test that question.",
      "Decisions after the operation, once the pathology report shows whether any invasive cancer remained, are covered in the after-chemotherapy aid linked below.",
    ],
    links: [
      { label: "Triple-negative breast cancer", href: "/cancers/tnbc/" },
      { label: "TNBC decisions", href: "/cancers/tnbc/decisions/" },
      { label: "After chemotherapy aid", href: "/tools/tnbc-after-chemotherapy/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Carboplatin", href: "/drugs/carboplatin/" },
    ],
    asOf: ASOF,
  },

  "metastatic-colorectal-decision": {
    cancerId: "colorectal",
    entityIds: ["colorectal", "colon-cancer", "msi-high-colorectal", "braf-v600e-colorectal", "her2-amplified-colorectal", "kras-g12c-colorectal"],
    title: "Metastatic colorectal cancer: first and later treatment by MMR, RAS, BRAF, HER2 and tumour side",
    short: "Metastatic colorectal cancer",
    lede: `For metastatic colorectal cancer: the immunotherapy, antibody and chemotherapy options trials studied first, by mismatch repair, RAS and BRAF results and whether the primary tumour started on the left or right side of the bowel, and the targeted and later-line options studied after earlier treatment. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("metastatic-colorectal", "metastatic-colorectal-decision"),
    questions: [
      { id: "line", label: "Where you are in treatment for metastatic disease", icon: "clock", options: [
        { value: "first", label: "First treatment (none given yet for metastatic disease)", set: { phase: ["metastatic-first-line"] } },
        { value: "after-one", label: "After one line of treatment", set: { phase: ["metastatic-later-line"], priorCrcLines: ["one"] } },
        { value: "after-two", label: "After two lines of treatment", set: { phase: ["metastatic-later-line"], priorCrcLines: ["two"] } },
        { value: "after-three-plus", label: "After three or more lines of treatment", set: { phase: ["metastatic-later-line"], priorCrcLines: ["three-or-more"] } },
        NOT_KNOWN,
      ] },
      { id: "side", label: "Side of the bowel where the primary tumour started", hint: "Left is from the splenic flexure down to the rectum; right is from the caecum across the transverse colon.", icon: "compass", options: [
        { value: "left", label: "Left side (descending colon, sigmoid or rectum)", set: { primarySide: ["left"] } },
        { value: "right", label: "Right side (caecum, ascending or transverse colon)", set: { primarySide: ["right"] } },
        NOT_KNOWN,
      ] },
      { id: "mmr", label: "Mismatch repair (MMR) or microsatellite instability (MSI) result", icon: "scan", options: [
        { value: "deficient", label: "Deficient (dMMR or MSI-high)", set: { mismatchRepair: ["deficient"] } },
        { value: "proficient", label: "Proficient (pMMR or microsatellite stable)", set: { mismatchRepair: ["proficient"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "checkpoint", label: "Could you have an immunotherapy?", hint: "Some autoimmune conditions or earlier treatments rule it out.", icon: "flag", options: [
        { value: "eligible", label: "Yes", set: { checkpointEligibility: ["eligible"] } },
        { value: "ineligible", label: "No", set: { checkpointEligibility: ["ineligible"] } },
        NOT_KNOWN,
      ] },
      { id: "ras", label: "RAS (KRAS and NRAS) result", icon: "scan", options: [
        { value: "wild-type", label: "No RAS mutation (RAS wild-type)", set: { rasStatus: ["wild-type"] } },
        { value: "kras-g12c", label: "KRAS G12C mutation", set: { rasStatus: ["kras-g12c"] } },
        { value: "other-mutant", label: "Another KRAS or NRAS mutation", set: { rasStatus: ["other-mutant"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "braf", label: "BRAF result", icon: "scan", options: [
        { value: "wild-type", label: "No BRAF mutation (BRAF wild-type)", set: { brafStatus: ["wild-type"] } },
        { value: "v600e", label: "BRAF V600E mutation", set: { brafStatus: ["v600e"] } },
        { value: "other-mutant", label: "Another BRAF mutation (not V600E)", set: { brafStatus: ["other-mutant"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "her2", label: "HER2 amplification result", icon: "scan", options: [
        { value: "amplified", label: "HER2-amplified (HER2-positive)", set: { her2Status: ["amplified"] } },
        { value: "not-amplified", label: "Not HER2-amplified", set: { her2Status: ["not-amplified"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "chemo", label: "Standard chemotherapies and later tablets already tried", hint: "Standard chemotherapies here are a fluoropyrimidine, oxaliplatin and irinotecan.", icon: "layers", options: [
        { value: "not-refractory", label: "Has not yet grown through all three standard chemotherapies", set: { crcChemoRefractory: ["no"], crcSalvage: ["neither"] } },
        { value: "refractory-no-salvage", label: "Grew after or could not tolerate all three; neither trifluridine-tipiracil nor regorafenib yet", set: { crcChemoRefractory: ["yes"], crcSalvage: ["neither"] } },
        { value: "after-tas102", label: "Grew after or could not tolerate all three, and trifluridine-tipiracil", set: { crcChemoRefractory: ["yes"], crcSalvage: ["after-trifluridine-tipiracil"] } },
        { value: "after-rego", label: "Grew after or could not tolerate all three, and regorafenib", set: { crcChemoRefractory: ["yes"], crcSalvage: ["after-regorafenib"] } },
        { value: "after-both", label: "Grew after or could not tolerate all three, and both trifluridine-tipiracil and regorafenib", set: { crcChemoRefractory: ["yes"], crcSalvage: ["after-both"] } },
        NOT_KNOWN,
      ] },
      { id: "targeted", label: "Targeted drugs already given", icon: "layers", options: [
        { value: "none", label: "None of these", set: { priorRafMekEgfr: ["none"], priorKrasG12c: ["none"], priorHer2Targeted: ["none"] } },
        { value: "raf-mek-egfr", label: "A BRAF, MEK or EGFR inhibitor", set: { priorRafMekEgfr: ["given"], priorKrasG12c: ["none"], priorHer2Targeted: ["none"] } },
        { value: "kras-g12c", label: "A KRAS G12C inhibitor", set: { priorRafMekEgfr: ["none"], priorKrasG12c: ["given"], priorHer2Targeted: ["none"] } },
        { value: "her2", label: "A HER2-targeted drug", set: { priorRafMekEgfr: ["none"], priorKrasG12c: ["none"], priorHer2Targeted: ["given"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [
      { dimension: "crcTripletFitness", label: "fitness and entry criteria for three-drug FOLFOXIRI (TRIBE2)", reason: "TRIBE2 required age and performance-status limits and organ function for upfront three-drug chemotherapy, judged by the team." },
      { dimension: "crcRaiseProgression", label: "the RAISE progression criterion", reason: "RAISE enrolled people whose cancer grew during or within six months of first-line bevacizumab, oxaliplatin and a fluoropyrimidine, checked by the team against the treatment dates." },
      { dimension: "crcMountaineerPrior", label: "the MOUNTAINEER earlier-treatment criteria", reason: "MOUNTAINEER required earlier anti-VEGF treatment and, for dMMR tumours, an immunotherapy unless contraindicated, checked from the treatment record by the team." },
    ],
    toolQuestions: [
      "Has my tumour been tested for mismatch repair (or MSI), extended RAS (including KRAS G12C), BRAF V600E and HER2 amplification?",
      "Did my primary tumour start on the left or right side of the bowel, and how does that affect antibody choice?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "Options shown at the same line are alternatives from separate trials unless a card quotes a direct comparison between them.",
      "Specific trial criteria for TRIBE2, RAISE and MOUNTAINEER need the full treatment record and clinical review, so those cards show as depending on them.",
    ],
    links: [
      { label: "Colorectal cancer", href: "/cancers/colorectal/" },
      { label: "Colorectal cancer decisions", href: "/cancers/colorectal/decisions/" },
      { label: "Panitumumab", href: "/drugs/panitumumab/" },
      { label: "Encorafenib", href: "/drugs/encorafenib/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
      { label: "Fruquintinib", href: "/drugs/fruquintinib/" },
    ],
    asOf: ASOF,
  },

  "aml-mds-treatment-decision": {
    cancerId: "aml",
    entityIds: ["aml", "aml-flt3", "aml-idh", "aml-npm1-kmt2a", "aml-older-unfit", "aml-secondary"],
    title: "Acute myeloid leukaemia: first treatment by fitness and gene results, maintenance in remission, and treatment at relapse",
    short: "Acute myeloid leukaemia treatment",
    lede: `For acute myeloid leukaemia: the targeted drugs and chemotherapy regimens trials studied at diagnosis by fitness for intensive chemotherapy, how the leukaemia arose and FLT3 or IDH1 results, oral azacitidine maintenance in first remission, and targeted drugs at relapse by FLT3, KMT2A and NPM1 results. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("aml-mds-treatment", "aml-mds-treatment-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "newly-diagnosed", label: "Newly diagnosed, choosing first treatment", set: { amlSetting: ["newly-diagnosed"] } },
        { value: "first-remission", label: "In first remission after intensive chemotherapy", set: { amlSetting: ["first-remission"] } },
        { value: "relapsed", label: "Came back after remission, or did not respond to treatment", set: { amlSetting: ["relapsed-refractory"] } },
        NOT_KNOWN,
      ] },
      { id: "fitness", label: "Fitness for intensive induction chemotherapy", hint: "For newly diagnosed leukaemia. The team judges this from age, heart, kidney and liver function, and other illnesses.", icon: "age", options: [
        { value: "fit", label: "Fit for intensive induction chemotherapy", set: { treatmentFitness: ["fit"] } },
        { value: "unfit", label: "Intensive induction chemotherapy not suitable", set: { treatmentFitness: ["less-fit", "not-fit"] } },
        NOT_KNOWN,
      ] },
      { id: "origin", label: "How the leukaemia arose", hint: "Secondary or therapy-related leukaemia includes AML after an earlier blood disorder such as myelodysplastic syndrome, or after earlier chemotherapy or radiotherapy.", icon: "layers", options: [
        { value: "de-novo", label: "De novo (arose without an earlier blood disorder or cytotoxic treatment)", set: { amlOrigin: ["de-novo"] } },
        { value: "secondary", label: "Secondary, therapy-related, or with myelodysplasia-related chromosome changes", set: { amlOrigin: ["high-risk-or-secondary"] } },
        NOT_KNOWN,
      ] },
      { id: "flt3", label: "FLT3 mutation result", hint: "From a test on the bone marrow or blood leukaemia cells.", icon: "scan", options: [
        { value: "itd", label: "FLT3-ITD mutation", set: { flt3Status: ["itd-positive"] } },
        { value: "tkd", label: "FLT3-TKD mutation only (no ITD)", set: { flt3Status: ["tkd-only"] } },
        { value: "wild-type", label: "No FLT3 mutation", set: { flt3Status: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "idh1", label: "IDH1 mutation result", icon: "scan", options: [
        { value: "mutant", label: "IDH1 mutation found", set: { idh1Mutation: ["mutant"] } },
        { value: "wild-type", label: "No IDH1 mutation", set: { idh1Mutation: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "kmt2a-npm1", label: "KMT2A rearrangement or NPM1 mutation", hint: "Used here for leukaemia that came back or did not respond.", icon: "scan", options: [
        { value: "kmt2a", label: "KMT2A rearrangement", set: { kmt2aNpm1Status: ["kmt2a-rearranged"] } },
        { value: "npm1", label: "NPM1 mutation", set: { kmt2aNpm1Status: ["npm1-mutated"] } },
        { value: "neither", label: "Neither found", set: { kmt2aNpm1Status: ["neither"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "transplant", label: "Allogeneic stem-cell transplant plan in first remission", hint: "For people in first remission after intensive chemotherapy.", icon: "flag", options: [
        { value: "candidate", label: "Transplant planned or possible", set: { amlTransplantCandidate: ["candidate"] } },
        { value: "not-candidate", label: "Transplant not planned or not suitable", set: { amlTransplantCandidate: ["not-candidate"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my leukaemia been tested for FLT3 (ITD and TKD), IDH1, NPM1 and KMT2A changes, and what were the results?",
      "Am I suitable for intensive induction chemotherapy and for a stem-cell transplant, and what decides each?",
      "Which of these options have been compared directly with each other?",
    ],
    notes: [
      "Options at the same point are alternatives the trials studied against their own controls, not ranked against each other, unless a card says so.",
      "No trial in this decision model studied high-risk myelodysplastic syndrome as its own population; every option here comes from acute myeloid leukaemia trials.",
      "The aid covers the trials in the decision model, not every treatment or gene-defined subgroup in acute myeloid leukaemia.",
    ],
    links: [
      { label: "Acute myeloid leukaemia", href: "/cancers/aml/" },
      { label: "AML decisions", href: "/cancers/aml/decisions/" },
      { label: "Venetoclax", href: "/drugs/venetoclax/" },
      { label: "Azacitidine", href: "/drugs/azacitidine/" },
      { label: "Midostaurin", href: "/drugs/midostaurin/" },
      { label: "Gilteritinib", href: "/drugs/gilteritinib/" },
    ],
    asOf: ASOF,
  },

  "ovarian-recurrent-decision": {
    cancerId: "ovarian",
    entityIds: ["ovarian", "platinum-resistant-ovarian-cancer", "platinum-sensitive-ovarian-cancer", "high-grade-serous-ovarian-cancer"],
    title: "Recurrent ovarian cancer: platinum-sensitive and platinum-resistant treatment, maintenance and targeted options",
    short: "Recurrent ovarian cancer",
    lede: `For ovarian cancer that has come back after treatment: the chemotherapy combinations, bevacizumab, secondary surgery and PARP inhibitor maintenance or retreatment studied in platinum-sensitive relapse, the options studied in platinum-resistant disease by folate receptor alpha staining and earlier bevacizumab, and the trials in BRCA-mutated or HER2-expressing tumours. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("ovarian-recurrent", "ovarian-recurrent-decision"),
    questions: [
      { id: "platinum", label: "How long after the last platinum chemotherapy the cancer came back", hint: "Six months or more is called platinum-sensitive in the trials; under six months is platinum-resistant.", icon: "clock", options: [
        { value: "sensitive", label: "Six months or more after the last platinum dose (platinum-sensitive)", cancer: "platinum-sensitive-ovarian-cancer" },
        { value: "resistant", label: "Less than six months after the last platinum dose, or during it (platinum-resistant)", cancer: "platinum-resistant-ovarian-cancer" },
        NOT_KNOWN,
      ] },
      { id: "response", label: "Response to platinum chemotherapy", hint: "Used for PARP inhibitor maintenance after platinum-sensitive relapse.", icon: "trend", options: [
        { value: "response", label: "Complete or partial response", set: { platinumResponse: ["complete-or-partial"] } },
        { value: "clear", label: "No evidence of disease", set: { platinumResponse: ["no-evidence-of-disease"] } },
        { value: "stable", label: "Stable disease", set: { platinumResponse: ["stable"] } },
        { value: "progressed", label: "The cancer grew or came back", set: { platinumResponse: ["progressed"] } },
        { value: "unknown", label: "Not treated yet or result unknown" },
      ] },
      { id: "grade", label: "Grade of the ovarian cancer", hint: "MIRASOL enrolled high-grade serous disease.", icon: "shape", options: [
        { value: "high-grade", label: "High-grade", set: { ovarianGrade: ["high-grade"] } },
        { value: "low-grade", label: "Low-grade", set: { ovarianGrade: ["low-grade"] } },
        NOT_KNOWN,
      ] },
      { id: "folr1", label: "Folate receptor alpha (FOLR1) staining", hint: "High in the trials meant 2+ or stronger staining on at least 75% of viable tumour cells.", icon: "scan", options: [
        { value: "high", label: "High", set: { folateReceptorAlpha: ["high"] } },
        { value: "not-high", label: "Below the high threshold", set: { folateReceptorAlpha: ["not-high"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "bev", label: "Bevacizumab given at an earlier point", icon: "vessel", options: [
        { value: "given", label: "Given before", set: { priorBevacizumab: ["given"] }, drugs: ["bevacizumab"] },
        { value: "not-given", label: "Not given before", set: { priorBevacizumab: ["not-given"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "parp", label: "PARP inhibitor given at an earlier point", hint: "PARP inhibitors include olaparib, niraparib and rucaparib.", icon: "layers", options: [
        { value: "naive", label: "No PARP inhibitor before", set: { priorParpInhibitor: ["naive"] } },
        { value: "exposed", label: "Had a PARP inhibitor before", set: { priorParpInhibitor: ["exposed"] } },
        NOT_KNOWN,
      ] },
      { id: "brca", label: "BRCA1 or BRCA2 mutation in the tumour", icon: "flag", options: [
        { value: "mutated", label: "BRCA1 or BRCA2 mutation found", set: { tumourBrca: ["mutated"] } },
        { value: "wild-type", label: "No BRCA1 or BRCA2 mutation", set: { tumourBrca: ["wild-type"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "her2", label: "HER2 immunohistochemistry (IHC) on the tumour", hint: "DESTINY-PanTumor02 studied HER2-expressing tumours and reported IHC 3+ separately.", icon: "scan", options: [
        { value: "ihc-3-plus", label: "IHC 3+", set: { ovarianHer2: ["ihc-3-plus"] } },
        { value: "ihc-2-plus", label: "IHC 2+", set: { ovarianHer2: ["ihc-2-plus"] } },
        { value: "low-or-zero", label: "IHC 1+ or 0", set: { ovarianHer2: ["ihc-1-plus-or-0"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my tumour been tested for folate receptor alpha (FOLR1), BRCA status and HER2 staining, and what were the scores?",
      "If my relapse is platinum-sensitive, do I meet the criteria where secondary surgery or maintenance was studied?",
      "Which of these options have been compared directly with each other, and which only against chemotherapy or placebo?",
    ],
    notes: [
      "Options shown together are from separate trials unless a card quotes a direct comparison between them.",
      "Maintenance options in platinum-sensitive relapse presuppose a response to platinum chemotherapy, and the two randomised trials of secondary cytoreductive surgery selected patients differently and reached opposite survival results.",
      "The aid covers the trials in the decision model, not every treatment or clinical trial for recurrent ovarian cancer.",
    ],
    links: [
      { label: "Ovarian cancer", href: "/cancers/ovarian/" },
      { label: "Platinum-resistant ovarian cancer", href: "/cancers/platinum-resistant-ovarian-cancer/" },
      { label: "Platinum-sensitive ovarian cancer", href: "/cancers/platinum-sensitive-ovarian-cancer/" },
      { label: "Mirvetuximab soravtansine", href: "/drugs/mirvetuximab-soravtansine/" },
      { label: "Bevacizumab", href: "/drugs/bevacizumab/" },
      { label: "Olaparib", href: "/drugs/olaparib/" },
      { label: "Rucaparib", href: "/drugs/rucaparib/" },
    ],
    asOf: ASOF,
  },

  "follicular-lymphoma-decision": {
    cancerId: "follicular-lymphoma",
    entityIds: ["follicular-lymphoma"],
    title: "Follicular lymphoma: first systemic treatment, lenalidomide at relapse, and CAR T-cell or bispecific antibody therapy",
    short: "Follicular lymphoma treatment",
    lede: `For follicular lymphoma that needs systemic treatment: the antibody-chemotherapy regimens and lenalidomide with rituximab studied as first treatment, lenalidomide with rituximab versus rituximab alone at relapse, and CAR T-cell therapies and mosunetuzumab studied after two or more earlier lines. Each option quotes the trial results and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "layers",
    guideline: model("indolent-mantle-lymphoma", "follicular-lymphoma-decision"),
    questions: [
      { id: "setting", label: "Where you are in treatment", icon: "clock", options: [
        { value: "advanced-untreated", label: "Untreated advanced follicular lymphoma that needs treatment now", set: { flSetting: ["advanced-untreated-needing-treatment"] } },
        { value: "untreated-other", label: "Untreated, early stage or under active observation without needing treatment now", set: { flSetting: ["untreated-other"] } },
        { value: "relapsed-one", label: "Came back or did not respond after one earlier line of treatment", set: { flSetting: ["relapsed-after-one-line"] } },
        { value: "relapsed-two-plus", label: "Came back or did not respond after two or more earlier lines of treatment", set: { flSetting: ["relapsed-after-two-or-more-lines"] } },
        NOT_KNOWN,
      ] },
      { id: "rituximab", label: "Earlier rituximab and how the lymphoma responded", hint: "Used at relapse: AUGMENT enrolled people treated before who were not refractory to rituximab.", icon: "layers", options: [
        { value: "not-refractory", label: "Had rituximab before, and the lymphoma was not refractory to it", set: { flRituximab: ["previously-treated-not-refractory"] } },
        { value: "refractory", label: "Lymphoma was refractory to rituximab", set: { flRituximab: ["refractory"] } },
        { value: "not-given", label: "No rituximab given before", set: { flRituximab: ["not-given"] } },
        NOT_KNOWN,
      ] },
      { id: "prior-chemo", label: "Earlier anti-CD20 antibody and alkylating chemotherapy", hint: "For third-line or later treatment. Alkylating drugs include bendamustine, cyclophosphamide and chlorambucil.", icon: "layers", options: [
        { value: "both", label: "Had both an anti-CD20 antibody and an alkylating agent", set: { flPriorChemoimmunotherapy: ["anti-cd20-and-alkylator"] } },
        { value: "other", label: "Other earlier treatment, or no treatment yet", set: { flPriorChemoimmunotherapy: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "ecog", label: "Performance status (ECOG)", hint: "How much the illness limits daily activity: 0 is not at all, 4 is in bed all day.", icon: "watch", options: [
        { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "2", set: { performanceStatus: ["2"] } },
        { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Does my follicular lymphoma need treatment now, or is active observation an option?",
      "If my lymphoma has come back, does how long the last rituximab regimen worked change which combinations apply?",
      "Which of these options have been compared directly with each other, and what hospital monitoring does each need?",
    ],
    notes: [
      "Not everyone with follicular lymphoma needs treatment at diagnosis; the first-line trials here enrolled advanced disease meeting criteria to start treatment.",
      "Options shown together after two or more lines come from separate single-arm studies, with no randomised trial comparing CAR T-cell therapy directly against a bispecific antibody.",
      "The aid covers the trials in the decision model, not every treatment for follicular lymphoma.",
    ],
    links: [
      { label: "Follicular lymphoma", href: "/cancers/follicular-lymphoma/" },
      { label: "Follicular lymphoma decisions", href: "/cancers/follicular-lymphoma/decisions/" },
      { label: "Obinutuzumab", href: "/drugs/obinutuzumab/" },
      { label: "Rituximab", href: "/drugs/rituximab/" },
      { label: "Lenalidomide", href: "/drugs/lenalidomide/" },
      { label: "Mosunetuzumab", href: "/drugs/mosunetuzumab/" },
    ],
    asOf: ASOF,
  },

  "mantle-cell-lymphoma-decision": {
    cancerId: "mantle-cell-lymphoma",
    entityIds: ["mantle-cell-lymphoma"],
    title: "Mantle cell lymphoma: first treatment by transplant fitness and age, and treatment at relapse by earlier BTK exposure",
    short: "Mantle cell lymphoma treatment",
    lede: `For mantle cell lymphoma: the intensive immunochemotherapy regimens with or without ibrutinib and autologous stem-cell transplant studied in younger transplant-fit adults, bendamustine and rituximab with or without a BTK inhibitor in older adults without a planned transplant, and the targeted and CAR T-cell options studied at relapse before or after a covalent BTK inhibitor. Each option quotes its sources and says how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "trend",
    guideline: model("indolent-mantle-lymphoma", "mantle-cell-lymphoma-decision"),
    questions: [
      { id: "line", label: "Where you are in treatment", icon: "clock", options: [
        { value: "first", label: "First treatment (newly diagnosed)", set: { mclLine: ["first-line"] } },
        { value: "relapsed", label: "Came back after treatment, or did not respond to it", set: { mclLine: ["relapsed-refractory"] } },
        NOT_KNOWN,
      ] },
      { id: "frontline", label: "Age and autologous transplant group at first treatment", hint: "TRIANGLE enrolled adults aged 18 to 65 suitable for transplant; ECHO and SHINE enrolled adults aged 65 or older without a planned transplant.", icon: "age", options: [
        { value: "younger-fit", label: "Aged 18 to 65 and fit for intensive therapy and autologous stem-cell transplant", set: { mclFrontlineGroup: ["age-18-to-65-transplant-fit"] } },
        { value: "older-no-transplant", label: "Aged 65 or older, without a planned autologous transplant", set: { mclFrontlineGroup: ["age-65-or-older-without-planned-transplant"] } },
        { value: "other", label: "Outside both frontline trial groups", set: { mclFrontlineGroup: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "Stage at diagnosis", hint: "TRIANGLE enrolled Ann Arbor stages II to IV.", icon: "layers", options: [
        { value: "i", label: "Stage I", set: { clinicalStage: ["I"] } },
        { value: "ii", label: "Stage II", set: { clinicalStage: ["II"] } },
        { value: "iii", label: "Stage III", set: { clinicalStage: ["III"] } },
        { value: "iv", label: "Stage IV", set: { clinicalStage: ["IV"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Targeted drugs already given", hint: "For relapsed or refractory lymphoma. Covalent BTK inhibitors include ibrutinib, acalabrutinib and zanubrutinib; venetoclax is a BCL2 inhibitor.", icon: "layers", options: [
        { value: "none", label: "Neither a BTK inhibitor nor a BCL2 inhibitor", set: { mclPriorTargeted: ["no-btk-or-bcl2-inhibitor"] } },
        { value: "covalent-btk", label: "A covalent BTK inhibitor, without a BCL2 inhibitor", set: { mclPriorTargeted: ["covalent-btk-inhibitor"] } },
        { value: "covalent-and-bcl2", label: "Both a covalent BTK inhibitor and a BCL2 inhibitor", set: { mclPriorTargeted: ["covalent-btk-and-bcl2-inhibitors"] } },
        { value: "bcl2-only", label: "A BCL2 inhibitor only, without a BTK inhibitor", set: { mclPriorTargeted: ["bcl2-inhibitor-only"] } },
        { value: "other-btk", label: "A non-covalent BTK inhibitor without an earlier covalent BTK inhibitor", set: { mclPriorTargeted: ["other-btk-inhibitor"] } },
        NOT_KNOWN,
      ] },
      { id: "ecog", label: "Performance status (ECOG)", hint: "How much the illness limits daily activity: 0 is not at all, 4 is in bed all day.", icon: "watch", options: [
        { value: "0-1", label: "0 or 1", set: { performanceStatus: ["0-1"] } },
        { value: "2", label: "2", set: { performanceStatus: ["2"] } },
        { value: "3-4", label: "3 or 4", set: { performanceStatus: ["3-4"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my lymphoma been tested for TP53 status, Ki-67 and blastoid features, and how do those affect the plan?",
      "Which covalent BTK inhibitors are licensed and funded in my country for first-line or relapsed mantle cell lymphoma?",
      "If my lymphoma grew on a covalent BTK inhibitor, how would we weigh CAR T-cell therapy against pirtobrutinib?",
    ],
    notes: [
      "Several trials in this model studied ibrutinib, whose US accelerated approval for mantle cell lymphoma was later withdrawn; each ibrutinib card notes that regulatory status alongside the trial results.",
      "After a covalent BTK inhibitor, brexucabtagene autoleucel and pirtobrutinib come from separate single-arm cohorts with no randomised trial comparing their order.",
      "The aid covers the trials in the decision model, not every treatment for mantle cell lymphoma.",
    ],
    links: [
      { label: "Mantle cell lymphoma", href: "/cancers/mantle-cell-lymphoma/" },
      { label: "Mantle cell lymphoma decisions", href: "/cancers/mantle-cell-lymphoma/decisions/" },
      { label: "Acalabrutinib", href: "/drugs/acalabrutinib/" },
      { label: "Ibrutinib", href: "/drugs/ibrutinib/" },
      { label: "Brexucabtagene autoleucel", href: "/drugs/brexucabtagene-autoleucel/" },
      { label: "Pirtobrutinib", href: "/drugs/pirtobrutinib/" },
    ],
    asOf: ASOF,
  },

  "sclc-treatment-decision": {
    cancerId: "sclc",
    entityIds: ["sclc", "limited-stage-sclc", "extensive-stage-sclc"],
    title: "Small-cell lung cancer treatment by stage and response to chemotherapy",
    short: "Small-cell lung cancer treatment",
    lede: `See which trials studied treatment for limited or extensive-stage small-cell lung cancer, follow-up with brain scans and treatment if the cancer grows again. Each option quotes its sources and explains how certain the evidence is. ${LEDE_END}`,
    icon: "layers",
    guideline: model("sclc-treatment", "sclc-treatment-decision"),
    questions: [
      { id: "setting", label: "Which treatment decision are you facing?", icon: "clock", options: [
        { value: "local", label: "Limited stage, planning chemotherapy and chest radiotherapy together", cancer: "limited-stage-sclc", set: { sclcTreatmentPoint: ["initial-local-treatment"] } },
        { value: "consolidation", label: "Limited stage, after chemotherapy and chest radiotherapy given together", cancer: "limited-stage-sclc", set: { sclcTreatmentPoint: ["after-concurrent-chemoradiotherapy"] } },
        { value: "first", label: "Extensive stage, choosing the first treatment", cancer: "extensive-stage-sclc", set: { phase: ["metastatic-first-line"] } },
        { value: "maintenance", label: "Extensive stage, after atezolizumab with carboplatin and etoposide", cancer: "extensive-stage-sclc", set: { phase: ["metastatic-maintenance"], sclcTreatmentPoint: ["after-atezolizumab-induction"] }, drugs: ["atezolizumab", "carboplatin", "etoposide"] },
        { value: "other-maintenance", label: "Extensive stage, considering maintenance after a different first treatment", cancer: "extensive-stage-sclc", set: { phase: ["metastatic-maintenance"] } },
        { value: "second", label: "Cancer grew after one course of treatment with platinum chemotherapy", set: { phase: ["metastatic-later-line"], sclcPriorLines: ["one"] } },
        { value: "later", label: "Cancer grew after two or more treatments, including platinum chemotherapy", set: { phase: ["metastatic-later-line"], sclcPriorLines: ["two-or-more"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "response", label: "Response to platinum chemotherapy", hint: "Use the assessment from your team after treatment with cisplatin or carboplatin.", icon: "trend", options: [
        { value: "response", label: "Complete or partial response", set: { platinumResponse: ["complete-or-partial"] } },
        { value: "clear", label: "No evidence of disease", set: { platinumResponse: ["no-evidence-of-disease"] } },
        { value: "stable", label: "Stable disease", set: { platinumResponse: ["stable"] } },
        { value: "progressed", label: "The cancer grew or came back", set: { platinumResponse: ["progressed"] } },
        { value: "unknown", label: "Not treated yet or result unknown" },
      ] },
      { id: "brain", label: "Spread to the brain", icon: "scan", options: [
        { value: "none", label: "None seen on scans", set: { cnsMetastasisStatus: ["none"] } },
        { value: "treated", label: "Treated and stable", set: { cnsMetastasisStatus: ["stable-treated"] } },
        { value: "active", label: "Untreated or growing", set: { cnsMetastasisStatus: ["active-untreated", "active-progressing"] } },
        NOT_KNOWN,
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "Which stage and treatment group best match my situation?",
      "What did my latest scans show, and how does that affect the next step?",
      "What are the benefits and risks of preventive radiation to the brain compared with regular MRI scans alone?",
    ],
    notes: [
      "Count different treatment plans, even if each plan included several cycles of the same drugs.",
      "The aid separates trials of the first treatment from trials of maintenance treatment and treatment after the cancer grew.",
    ],
    links: [
      { label: "Small-cell lung cancer", href: "/cancers/sclc/" },
      { label: "Limited-stage disease", href: "/cancers/limited-stage-sclc/" },
      { label: "Extensive-stage disease", href: "/cancers/extensive-stage-sclc/" },
    ],
    asOf: ASOF,
  },

  "hodgkin-lymphoma-decision": {
    cancerId: "hodgkin-lymphoma",
    entityIds: ["hodgkin-lymphoma"],
    title: "Classical Hodgkin lymphoma treatment by stage, PET scan result and earlier treatment",
    short: "Classical Hodgkin lymphoma treatment",
    lede: `Explore trials of chemotherapy with or without radiotherapy, treatment after a PET scan and options after a stem cell transplant or if the lymphoma comes back. Each card shows what the trial found and how certain the evidence is. ${LEDE_END}`,
    icon: "scan",
    guideline: model("hodgkin-lymphoma", "hodgkin-lymphoma-decision"),
    questions: [
      { id: "setting", label: "Treatment setting and risk group", hint: "GHSG and EORTC are study groups that use different definitions of early-stage risk. Ask your team which applies. An autologous transplant uses your own stem cells.", icon: "clock", options: [
        { value: "ghsg", label: "Early stage, favourable by GHSG criteria", set: { chlSetting: ["ghsg-favourable"] } },
        { value: "eortc-f", label: "Early stage, favourable by EORTC criteria", set: { chlSetting: ["eortc-favourable"] } },
        { value: "eortc-u", label: "Early stage, unfavourable by EORTC criteria", set: { chlSetting: ["eortc-unfavourable"] } },
        { value: "first", label: "Advanced stage, before the first treatment", set: { chlSetting: ["advanced-untreated"] } },
        { value: "abvd", label: "Advanced stage, after starting ABVD chemotherapy", set: { chlSetting: ["advanced-after-abvd"] } },
        { value: "high-risk", label: "High risk of relapse after an autologous transplant", set: { chlSetting: ["high-risk-post-asct"] } },
        { value: "relapse", label: "Lymphoma came back after an autologous transplant", set: { chlSetting: ["relapse-after-asct"] } },
        { value: "ineligible", label: "Lymphoma came back or did not respond, and an autologous transplant is unsuitable", set: { chlSetting: ["relapsed-asct-ineligible"] } },
        { value: "other", label: "Another setting", set: { chlSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "Stage at diagnosis", icon: "layers", options: [
        { value: "early", label: "Stage I or II", set: { clinicalStage: ["I", "II"] } },
        { value: "advanced", label: "Stage III or IV", set: { clinicalStage: ["III", "IV"] } },
        NOT_KNOWN,
      ] },
      { id: "age", label: "Age in years at this treatment decision", icon: "age", options: [
        { value: "under-12", label: "Under 12", set: { chlAge: ["under-12"] } },
        { value: "12-14", label: "12 to 14", set: { chlAge: ["12-14"] } },
        { value: "15", label: "15", set: { chlAge: ["15"] } },
        { value: "16-17", label: "16 or 17", set: { chlAge: ["16-17"] } },
        { value: "18-60", label: "18 to 60", set: { chlAge: ["18-60"] } },
        { value: "61-70", label: "61 to 70", set: { chlAge: ["61-70"] } },
        { value: "71-75", label: "71 to 75", set: { chlAge: ["71-75"] } },
        { value: "over-75", label: "Over 75", set: { chlAge: ["over-75"] } },
        NOT_KNOWN,
      ] },
      { id: "pet", label: "PET scan after two cycles of ABVD", hint: "Use your team's interpretation of the scan for the treatment plan you are following.", icon: "scan", options: [
        { value: "negative", label: "Negative", set: { chlPetAfterAbvd: ["negative"] } },
        { value: "positive", label: "Positive", set: { chlPetAfterAbvd: ["positive"] } },
        { value: "none", label: "No scan at that point", set: { chlPetAfterAbvd: ["not-assessed"] } },
        NOT_KNOWN,
      ] },
      { id: "bv", label: "Earlier treatment with brentuximab vedotin", icon: "bag", options: [
        { value: "none", label: "Never given", set: { chlPriorBv: ["none"] } },
        { value: "response", label: "Given and the lymphoma responded", set: { chlPriorBv: ["responded"] } },
        { value: "no-response", label: "Given and the lymphoma did not respond", set: { chlPriorBv: ["did-not-respond"] } },
        NOT_KNOWN,
      ] },
      { id: "checkpoint", label: "Earlier treatment with a checkpoint inhibitor, such as nivolumab or pembrolizumab", icon: "bag", options: [
        { value: "none", label: "Never given", set: { chlPriorCheckpoint: ["none"] } },
        { value: "given", label: "Given before", set: { chlPriorCheckpoint: ["exposed"] } },
        NOT_KNOWN,
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "Which risk group did my team use to plan treatment?",
      "How would the PET result change the rest of my treatment?",
      "Which side effects could affect me years later, and how can we reduce those risks?",
    ],
    notes: [
      "The age groups reflect which trials enrolled people of that age.",
      "For lymphoma that came back, the aid asks about earlier drugs because the trials differed in which previous treatments they allowed.",
    ],
    links: [
      { label: "Hodgkin lymphoma", href: "/cancers/hodgkin-lymphoma/" },
      { label: "Hodgkin lymphoma decisions", href: "/cancers/hodgkin-lymphoma/decisions/" },
    ],
    asOf: ASOF,
  },

  "thyroid-treatment-decision": {
    cancerId: "thyroid",
    entityIds: ["thyroid", "papillary-thyroid-cancer", "follicular-thyroid-cancer", "medullary-thyroid-cancer"],
    title: "Thyroid cancer treatment after surgery or when the cancer grows",
    short: "Thyroid cancer treatment",
    lede: `Explore the evidence for radioactive iodine after surgery and targeted drugs for papillary, follicular or medullary thyroid cancer. The aid uses the cancer type on your pathology report to show which trials may fit. ${LEDE_END}`,
    icon: "shape",
    guideline: model("thyroid-treatment", "thyroid-treatment-decision"),
    questions: [
      { id: "type", label: "Type of thyroid cancer on the pathology report", icon: "shape", options: [
        { value: "papillary", label: "Papillary", cancer: "papillary-thyroid-cancer" },
        { value: "follicular", label: "Follicular", cancer: "follicular-thyroid-cancer" },
        { value: "medullary", label: "Medullary", cancer: "medullary-thyroid-cancer" },
        { value: "anaplastic", label: "Anaplastic (outside this aid)", cancer: "anaplastic-thyroid-cancer" },
        NOT_KNOWN,
      ] },
      { id: "phase", label: "Which decision are you facing?", icon: "clock", options: [
        { value: "after", label: "Whether to have radioactive iodine after the first operation", set: { phase: ["adjuvant-after-primary-surgery"] } },
        { value: "first", label: "First drug treatment for cancer that has spread to distant sites", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "Further drug treatment for cancer that has spread to distant sites", set: { phase: ["metastatic-later-line"] } },
        { value: "unknown", label: "Another situation or unsure" },
      ] },
      { id: "surgery", label: "How much of the thyroid was removed?", icon: "scalpel", options: [
        { value: "total", label: "All of it (total thyroidectomy)", set: { thyroidSurgery: ["total-thyroidectomy"] } },
        { value: "lobe", label: "One lobe (lobectomy)", set: { thyroidSurgery: ["lobectomy"] } },
        { value: "unknown", label: "No operation or unsure" },
      ] },
      { id: "tumour", label: "Tumour category (pT) on the pathology report", hint: "For papillary or follicular cancer after surgery.", icon: "ruler", options: [
        { value: "t1a", label: "pT1a, one tumour", set: { dtcPathT: ["t1a-unifocal"] } },
        { value: "t1am", label: "pT1a, more than one tumour", set: { dtcPathT: ["t1a-multifocal"] } },
        { value: "t1b", label: "pT1b", set: { dtcPathT: ["t1b"] } },
        { value: "t2", label: "pT2", set: { dtcPathT: ["t2"] } },
        { value: "t3", label: "pT3", set: { dtcPathT: ["t3"] } },
        { value: "t4", label: "pT4", set: { dtcPathT: ["t4"] } },
        NOT_KNOWN,
      ] },
      { id: "nodes", label: "Lymph node category (N) on the report", icon: "layers", options: [
        { value: "n0-nx", label: "N0 or NX", set: { dtcNodes: ["n0-or-nx"] } },
        { value: "n1a", label: "N1a", set: { dtcNodes: ["n1a"] } },
        { value: "n1b", label: "N1b", set: { dtcNodes: ["n1b"] } },
        NOT_KNOWN,
      ] },
      { id: "course", label: "How the cancer is behaving now", icon: "trend", options: [
        { value: "progressive", label: "Growing or causing symptoms", set: { thyroidDiseaseCourse: ["progressive-or-symptomatic"] } },
        { value: "stable", label: "Stable and causing no symptoms", set: { thyroidDiseaseCourse: ["stable-and-asymptomatic"] } },
        NOT_KNOWN,
      ] },
      { id: "iodine", label: "Has your team said the cancer is resistant to radioactive iodine?", hint: "The report may say radioiodine-refractory. This question is for papillary or follicular cancer.", icon: "scan", options: [
        { value: "yes", label: "Yes, resistant", set: { raiRefractory: ["refractory"] } },
        { value: "no", label: "No, still sensitive", set: { raiRefractory: ["not-refractory"] } },
        { value: "unknown", label: "Not assessed or unsure" },
      ] },
      { id: "prior", label: "Previous treatment with a tyrosine kinase inhibitor", hint: "For example, lenvatinib or sorafenib.", icon: "bag", options: [
        { value: "none", label: "Never given", set: { thyroidPriorTki: ["none"] } },
        { value: "given", label: "Given before", set: { thyroidPriorTki: ["given"] } },
        NOT_KNOWN,
      ] },
      { id: "ret", label: "RET test result for medullary thyroid cancer", icon: "scan", options: [
        { value: "mutant", label: "RET mutation found", set: { mtcRetStatus: ["ret-mutant"] } },
        { value: "negative", label: "No RET mutation found", set: { mtcRetStatus: ["no-ret-mutation"] } },
        { value: "unknown", label: "Not tested, unsure or another cancer type" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which features of my pathology report affect the decision about radioactive iodine?",
      "What do my scans show about whether the cancer is growing?",
      "Which test results or previous treatments affect my drug options?",
    ],
    notes: [
      "For papillary or follicular cancer, the surgery and pathology questions help match the trials of radioactive iodine.",
      "For medullary cancer, the drug comparisons depend on symptoms or growth and the RET result. You can leave the other test results as unknown.",
    ],
    links: [
      { label: "Thyroid cancer", href: "/cancers/thyroid/" },
      { label: "Papillary thyroid cancer", href: "/cancers/papillary-thyroid-cancer/" },
      { label: "Follicular thyroid cancer", href: "/cancers/follicular-thyroid-cancer/" },
      { label: "Medullary thyroid cancer", href: "/cancers/medullary-thyroid-cancer/" },
    ],
    asOf: ASOF,
  },

  "neuroendocrine-treatment-decision": {
    cancerId: "neuroendocrine",
    entityIds: ["neuroendocrine"],
    title: "Treatment for advanced neuroendocrine tumours by site, grade and scan results",
    short: "Neuroendocrine tumour treatment",
    lede: `Compare the trials of first treatment and treatment after a neuroendocrine tumour grows. The options depend on where the tumour started, its grade, what receptor scans show and which treatments you have had. ${LEDE_END}`,
    icon: "scan",
    guideline: model("neuroendocrine-treatment", "neuroendocrine-treatment-decision"),
    questions: [
      { id: "setting", label: "Spread and treatment so far", hint: "Metastatic means the tumour has spread to distant sites.", icon: "clock", options: [
        { value: "local-first", label: "Cannot be removed by surgery, choosing the first treatment", set: { netSetting: ["unresectable-first-line"] } },
        { value: "metastatic-first", label: "Metastatic, choosing the first treatment", set: { netSetting: ["metastatic-first-line"] } },
        { value: "local-growth", label: "Cannot be removed by surgery and is growing", set: { netSetting: ["unresectable-progressive"] } },
        { value: "metastatic-growth", label: "Metastatic and growing", set: { netSetting: ["metastatic-progressive"] } },
        { value: "other", label: "Another setting", set: { netSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "site", label: "Where the tumour started", hint: "Use the original site, even if the tumour has spread elsewhere.", icon: "compass", options: [
        { value: "pancreas", label: "Pancreas", set: { netPrimary: ["pancreas"] } },
        { value: "midgut", label: "Midgut", set: { netPrimary: ["midgut"] } },
        { value: "hindgut", label: "Hindgut", set: { netPrimary: ["hindgut"] } },
        { value: "gi", label: "Another part of the digestive tract", set: { netPrimary: ["other-gastrointestinal"] } },
        { value: "lung", label: "Lung", set: { netPrimary: ["lung"] } },
        { value: "other", label: "Another site outside the pancreas", set: { netPrimary: ["other-extrapancreatic"] } },
        { value: "unidentified", label: "The team could not find the original site", set: { netPrimary: ["unknown-primary"] } },
        NOT_KNOWN,
      ] },
      { id: "grade", label: "Tumour type and grade on the pathology report", icon: "shape", options: [
        { value: "g1", label: "Well differentiated, grade 1", set: { netGrade: ["grade-1"] } },
        { value: "g2", label: "Well differentiated, grade 2", set: { netGrade: ["grade-2"] } },
        { value: "g3", label: "Well differentiated, grade 3", set: { netGrade: ["grade-3"] } },
        { value: "carcinoid", label: "Lung carcinoid", set: { netGrade: ["lung-carcinoid"] } },
        { value: "poor", label: "Poorly differentiated carcinoma", set: { netGrade: ["poorly-differentiated"] } },
        NOT_KNOWN,
      ] },
      { id: "ki67", label: "Ki-67 percentage on the pathology report", icon: "ruler", options: [
        { value: "low", label: "Below 10%", set: { netKi67: ["below-10"] } },
        { value: "middle", label: "10% to 20%", set: { netKi67: ["10-through-20"] } },
        { value: "higher", label: "Above 20% and up to 55%", set: { netKi67: ["above-20-through-55"] } },
        { value: "high", label: "Above 55%", set: { netKi67: ["above-55"] } },
        NOT_KNOWN,
      ] },
      { id: "receptors", label: "Somatostatin receptor scan", icon: "scan", options: [
        { value: "positive", label: "Positive in all the tumours being measured", set: { netSstr: ["positive"] } },
        { value: "mixed", label: "Mixed or negative results", set: { netSstr: ["mixed-or-negative"] } },
        { value: "unknown", label: "No scan, unclear result or unsure" },
      ] },
      { id: "hormones", label: "Does the tumour cause symptoms by releasing hormones?", icon: "watch", options: [
        { value: "yes", label: "Yes (functioning)", set: { netFunctional: ["functioning"] } },
        { value: "no", label: "No (nonfunctioning)", set: { netFunctional: ["nonfunctioning"] } },
        NOT_KNOWN,
      ] },
      { id: "octreotide", label: "Did the tumour grow while you were taking a fixed dose of octreotide?", icon: "trend", options: [
        { value: "progressed", label: "Yes", set: { netPriorOctreotide: ["progressed-on-fixed-dose-octreotide"] } },
        { value: "other", label: "No, or I have never taken it", set: { netPriorOctreotide: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "prrt", label: "Previous peptide receptor radionuclide therapy (PRRT)", hint: "PRRT includes lutetium dotatate. Systemic treatment means treatment that travels through the body.", icon: "bag", options: [
        { value: "treated", label: "Other systemic treatment, but no PRRT", set: { netPriorPrrt: ["no-prrt-after-systemic-treatment"] } },
        { value: "untreated", label: "No systemic treatment or PRRT", set: { netPriorPrrt: ["no-prrt-no-systemic-treatment"] } },
        { value: "prrt", label: "Already had PRRT", set: { netPriorPrrt: ["prior-prrt"] } },
        NOT_KNOWN,
      ] },
      ECOG,
    ],
    unasked: [
      { dimension: "netCabinetPrior", label: "whether earlier treatment meets the CABINET trial criteria", reason: "Your team can check which drugs count for the site where your tumour started and whether the tumour grew or side effects led you to stop treatment." },
    ],
    toolQuestions: [
      "Which grade and Ki-67 result should we use for this decision?",
      "Did all the tumours being measured show somatostatin receptors on the scan?",
      "Does my earlier treatment match the CABINET trial criteria for my tumour site?",
    ],
    notes: [
      "The aid leaves the CABINET treatment history check to your team. The drugs that count depend on where the tumour started.",
      "Some cards describe the comparison group in a trial. Ask your team how each group relates to the options available to you.",
    ],
    links: [
      { label: "Neuroendocrine tumours", href: "/cancers/neuroendocrine/" },
      { label: "Neuroendocrine tumour decisions", href: "/cancers/neuroendocrine/decisions/" },
    ],
    asOf: ASOF,
  },

  "nsclc-stage3-decision": {
    cancerId: "nsclc",
    entityIds: ["nsclc", "egfr-mutant-nsclc", "alk-positive-nsclc"],
    title: "Chemotherapy and radiotherapy for stage III non-small-cell lung cancer and what comes next",
    short: "Stage III lung cancer and chemoradiotherapy",
    lede: `For stage III non-small-cell lung cancer, see what your team may need to check before treatment and which treatments were studied after chemotherapy and radiotherapy. ${LEDE_END}`,
    icon: "compass",
    guideline: model("nsclc-stage3", "nsclc-stage3-decision"),
    questions: [
      { id: "surgery", label: "Can surgery remove the cancer?", icon: "layers", options: [
        { value: "no", label: "No, the team says it is locally advanced and cannot be removed", set: { resectability: ["locally-advanced"] } },
        { value: "yes", label: "Yes, it can be removed", set: { resectability: ["resectable"] } },
        NOT_KNOWN,
      ] },
      { id: "treatment", label: "Where are you with chemotherapy and radiotherapy?", icon: "clock",
        hint: "For the options after treatment, check with your team that chemotherapy included a platinum drug and the scans showed no growth or spread.",
        options: [
          { value: "planning", label: "Planning to have them together", set: { nsclcCrt: ["planning-concurrent"] } },
          { value: "together", label: "Finished both together, with no growth or spread", set: { nsclcCrt: ["after-concurrent-stable"] } },
          { value: "separate", label: "Finished one after the other, with no growth or spread", set: { nsclcCrt: ["after-sequential-stable"] } },
          { value: "progressed", label: "The cancer grew or spread", set: { nsclcCrt: ["progressed"] } },
          NOT_KNOWN,
        ] },
      ...NSCLC_MARKERS,
    ],
    unasked: [],
    toolQuestions: [
      "Can surgery remove my cancer? Who has reviewed my scans?",
      "How do my EGFR, ALK and PD-L1 results affect treatment after radiotherapy?",
      "What symptoms of lung inflammation should I report, and whom should I call?",
    ],
    notes: [
      "A card asking your team to review a treatment can appear even if surgery is possible or the cancer has grown. It lists checks to make before considering that treatment.",
      "Some cards describe treatments still being studied. Ask which are available where you live.",
    ],
    links: [
      { label: "Non-small-cell lung cancer", href: "/cancers/nsclc/" },
      { label: "Lung cancer decisions", href: "/cancers/nsclc/decisions/" },
      { label: "Durvalumab", href: "/drugs/durvalumab/" },
      { label: "Osimertinib", href: "/drugs/osimertinib/" },
    ],
    asOf: ASOF,
  },

  "pleural-mesothelioma-decision": {
    cancerId: "pleural-mesothelioma",
    entityIds: ["pleural-mesothelioma", "mesothelioma"],
    title: "Treatment for pleural mesothelioma by cell type and stage of care",
    short: "Pleural mesothelioma treatment",
    lede: `For mesothelioma in the lining around the lungs, explore the evidence for first treatment, surgery after chemotherapy or treatment when the cancer grows again. ${LEDE_END}`,
    icon: "layers",
    guideline: model("pleural-mesothelioma", "pleural-mesothelioma-decision"),
    questions: [
      { id: "setting", label: "Which decision are you facing?", icon: "clock", options: [
        { value: "first", label: "First treatment when surgery cannot remove the cancer", set: { mesoSetting: ["unresectable-first-line"] } },
        { value: "surgery", label: "Whether to have surgery after initial chemotherapy for cancer that can be removed", set: { mesoSetting: ["resectable-after-induction"] } },
        { value: "progression", label: "Treatment after the cancer grew despite platinum chemotherapy", set: { mesoSetting: ["progressing-after-platinum"] } },
        { value: "other", label: "Another situation", set: { mesoSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "type", label: "Cell type on the biopsy report", icon: "shape", options: [
        { value: "epithelioid", label: "Epithelioid", set: { mesoHistology: ["epithelioid"] } },
        { value: "non-epithelioid", label: "Sarcomatoid or biphasic (mixed)", set: { mesoHistology: ["non-epithelioid"] } },
        NOT_KNOWN,
      ] },
      ECOG,
      { id: "bevacizumab", label: "Does your team think bevacizumab is suitable for you?", icon: "flag", options: [
        { value: "yes", label: "Yes", set: { mesoBevacizumab: ["eligible"] } },
        { value: "no", label: "No", set: { mesoBevacizumab: ["unsuitable"] } },
        NOT_KNOWN,
      ] },
      { id: "fitness", label: "Does your surgical team think you are well enough for the operation?", icon: "flag", options: [
        { value: "fit", label: "Yes", set: { mesoSurgicalFitness: ["fit"] } },
        { value: "unfit", label: "No", set: { mesoSurgicalFitness: ["unfit"] } },
        NOT_KNOWN,
      ] },
      { id: "checkpoint", label: "Have you had checkpoint immunotherapy before?", hint: "Examples include nivolumab, ipilimumab and pembrolizumab.", icon: "layers", options: [
        { value: "none", label: "No", set: { mesoCheckpointHistory: ["naive"] } },
        { value: "prior", label: "Yes", set: { mesoCheckpointHistory: ["previously-treated"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "How certain are the results for my cell type?",
      "What did the surgery trial find about survival, complications and quality of life?",
      "How does the treatment I have already had affect my options now?",
    ],
    notes: [
      "A trial can find a benefit overall while the result for one cell type remains uncertain.",
      "Being fit enough for an operation does not tell you whether it will help. The surgery cards show both groups in the comparison.",
    ],
    links: [
      { label: "Pleural mesothelioma", href: "/cancers/pleural-mesothelioma/" },
      { label: "Mesothelioma", href: "/cancers/mesothelioma/" },
      { label: "Nivolumab", href: "/drugs/nivolumab/" },
    ],
    asOf: ASOF,
  },

  "all-treatment-decision": {
    cancerId: "all-leukemia",
    entityIds: ["all-leukemia"],
    title: "Treatment for acute lymphoblastic leukaemia (ALL) by age, cell type and test results",
    short: "Acute lymphoblastic leukaemia treatment",
    lede: `Explore treatments studied when ALL is first diagnosed, during treatment to keep it in remission or if it returns or does not respond. The questions use the age and test results of the person with ALL. ${LEDE_END}`,
    icon: "compass",
    guideline: model("all-treatment", "all-treatment-decision"),
    questions: [
      { id: "setting", label: "Where are you in treatment?", icon: "clock", options: [
        { value: "new", label: "Newly diagnosed, before first treatment", set: { allSetting: ["newly-diagnosed"] } },
        { value: "consolidation", label: "In remission, choosing treatment to keep it that way (consolidation)", set: { allSetting: ["consolidation"] } },
        { value: "relapse", label: "The leukaemia came back or did not respond to treatment", set: { allSetting: ["relapsed-refractory"] } },
        NOT_KNOWN,
      ] },
      { id: "age", label: "Age in years", hint: "The age groups follow the different age limits in the trials.", icon: "watch", options: [
        { value: "infant", label: "Under 1", set: { allAge: ["under-1"] } },
        { value: "1-2", label: "1 to 2", set: { allAge: ["1-to-2"] } },
        { value: "3-17", label: "3 to 17", set: { allAge: ["3-to-17"] } },
        { value: "18-24", label: "18 to 24", set: { allAge: ["18-to-24"] } },
        { value: "25", label: "25", set: { allAge: ["25"] } },
        { value: "26-29", label: "26 to 29", set: { allAge: ["26-to-29"] } },
        { value: "30-31", label: "30 to 31", set: { allAge: ["30-to-31"] } },
        { value: "32-65", label: "32 to 65", set: { allAge: ["32-to-65"] } },
        { value: "66-70", label: "66 to 70", set: { allAge: ["66-to-70"] } },
        { value: "over-70", label: "Over 70", set: { allAge: ["over-70"] } },
        NOT_KNOWN,
      ] },
      { id: "lineage", label: "Which cells did the leukaemia start in?", icon: "shape", options: [
        { value: "b", label: "B cells (B-ALL)", set: { allLineage: ["b-cell"] } },
        { value: "t", label: "T cells (T-ALL)", set: { allLineage: ["t-cell"] } },
        NOT_KNOWN,
      ] },
      { id: "ph", label: "Philadelphia chromosome or BCR::ABL1 test result", icon: "scan", options: [
        { value: "positive", label: "Found (Ph-positive)", set: { allPhStatus: ["ph-positive"] } },
        { value: "negative", label: "Tested and not found (Ph-negative)", set: { allPhStatus: ["ph-negative"] } },
        NOT_KNOWN,
      ] },
      { id: "mrd", label: "Measurable residual disease (MRD) before consolidation", hint: "This test looks for small amounts of leukaemia after initial treatment.", icon: "scan", options: [
        { value: "negative", label: "Tested and none detected", set: { allMrd: ["negative"] } },
        { value: "positive", label: "Detected", set: { allMrd: ["positive"] } },
        { value: "unknown", label: "Not tested, not known or not at this step" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which trials included people my age with this type of ALL?",
      "What does my MRD result mean for the next step?",
      "How might these options affect plans for a stem cell transplant?",
    ],
    notes: [
      "Age ranges can overlap. Two trials may have included people the same age but used different treatment plans.",
      "Some cards describe a comparison group. Ask your team which treatments fit your situation and what side effects to watch for.",
    ],
    links: [
      { label: "Acute lymphoblastic leukaemia", href: "/cancers/all-leukemia/" },
      { label: "Blinatumomab", href: "/drugs/blinatumomab/" },
      { label: "Ponatinib", href: "/drugs/ponatinib/" },
    ],
    asOf: ASOF,
  },
  "gist-treatment-decision": {
    cancerId: "gist",
    entityIds: ["gist"],
    title: "Treatment for a gastrointestinal stromal tumour (GIST) after surgery or when it is advanced",
    short: "GIST treatment by mutation and previous medicines",
    lede: `Use your tumour test report and the names of medicines you have already taken to explore what the trials found. Here, advanced means the tumour cannot be removed by surgery or has spread. ${LEDE_END}`,
    icon: "compass",
    guideline: model("gist-treatment", "gist-treatment-decision"),
    questions: [
      { id: "setting", label: "Which treatment decision are you facing?", hint: "For advanced GIST, choose the row that lists the medicines you have already had for advanced disease.", icon: "clock", options: [
        { value: "after-surgery", label: "Starting treatment after surgery for a GIST at high risk of coming back", set: { gistSetting: ["resected-high-risk"] } },
        { value: "extend", label: "After surgery, whether to continue imatinib beyond three years", set: { gistSetting: ["after-three-adjuvant-years"] } },
        { value: "first", label: "First medicine for advanced GIST", set: { gistSetting: ["advanced-first-line"] } },
        { value: "second", label: "Advanced GIST after imatinib", set: { gistSetting: ["after-imatinib"] }, drugs: ["imatinib"] },
        { value: "third", label: "Advanced GIST after imatinib and sunitinib", set: { gistSetting: ["after-imatinib-sunitinib"] }, drugs: ["imatinib", "sunitinib"] },
        { value: "fourth", label: "Advanced GIST after imatinib, sunitinib and regorafenib", set: { gistSetting: ["after-imatinib-sunitinib-regorafenib"] }, drugs: ["imatinib", "sunitinib", "regorafenib"] },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "mutation", label: "What did the first genetic test on the tumour find?", hint: "Look for KIT or PDGFRA in the report. An exon is a numbered part of a gene.", icon: "scan", options: [
        { value: "exon-11", label: "KIT exon 11 mutation", set: { gistGenotype: ["kit-exon-11"] } },
        { value: "exon-9", label: "KIT exon 9 mutation", set: { gistGenotype: ["kit-exon-9"] } },
        { value: "d842v", label: "PDGFRA D842V mutation", set: { gistGenotype: ["pdgfra-d842v"] } },
        { value: "wild-type", label: "Tested and no mutation found in either gene (wild type)", set: { gistGenotype: ["kit-pdgfra-wild-type"] } },
        { value: "unknown", label: "Not tested or result not known" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What does my mutation tell us about which medicines might work?",
      "How will we know whether treatment is helping?",
      "Which side effects should I report straight away?",
    ],
    notes: [
      "If your report names a different mutation or you have had a different sequence of medicines, ask your team which evidence fits.",
      "Some cards describe a treatment used for comparison in a trial. Check with your team before changing a medicine or its dose.",
    ],
    links: [
      { label: "Gastrointestinal stromal tumour", href: "/cancers/gist/" },
      { label: "Imatinib", href: "/drugs/imatinib/" },
    ],
    asOf: "2026-12-12",
  },
  "mpn-treatment-decision": {
    cancerId: "myeloproliferative-neoplasms",
    entityIds: ["myeloproliferative-neoplasms", "primary-myelofibrosis", "polycythaemia-vera"],
    title: "Treatment for myelofibrosis or polycythaemia vera (PV)",
    short: "Myelofibrosis and polycythaemia vera treatment",
    lede: `Explore how blood counts and previous treatment affect which studies fit your situation. Choose your current diagnosis, then select “Does not apply” for questions about the other condition. ${LEDE_END}`,
    icon: "compass",
    guideline: model("mpn-treatment", "mpn-treatment-decision"),
    questions: [
      { id: "diagnosis", label: "Which condition are you discussing with your team?", icon: "layers", options: [
        { value: "mf", label: "Myelofibrosis, including myelofibrosis that developed after PV or essential thrombocythaemia", cancer: "primary-myelofibrosis" },
        { value: "pv", label: "Polycythaemia vera (PV)", cancer: "polycythaemia-vera" },
        NOT_KNOWN,
      ] },
      { id: "risk", label: "Which risk group did your team give for myelofibrosis?", hint: "Your report may call this the IPSS or DIPSS risk group.", icon: "flag", options: [
        { value: "low", label: "Low", set: { mfRisk: ["low"] } },
        { value: "intermediate-1", label: "Intermediate 1", set: { mfRisk: ["intermediate-1"] } },
        { value: "intermediate-2", label: "Intermediate 2", set: { mfRisk: ["intermediate-2"] } },
        { value: "high", label: "High", set: { mfRisk: ["high"] } },
        NOT_APPLICABLE,
      ] },
      { id: "platelets", label: "For myelofibrosis, what is your platelet count?", hint: "Use the number in billions per litre (× 10⁹/L). Ask your team if the units differ.", icon: "scan", options: [
        { value: "below-50", label: "Below 50", set: { mfPlatelets: ["below-50"] } },
        { value: "50-99", label: "50 to under 100", set: { mfPlatelets: ["50-to-99"] } },
        { value: "100-plus", label: "100 or more", set: { mfPlatelets: ["100-or-more"] } },
        NOT_APPLICABLE,
      ] },
      { id: "anaemia", label: "For myelofibrosis, has your team said you have anaemia (low haemoglobin)?", icon: "question", options: [
        { value: "yes", label: "Yes", set: { mfAnaemia: ["anaemic"] } },
        { value: "no", label: "No", set: { mfAnaemia: ["not-anaemic"] } },
        NOT_APPLICABLE,
      ] },
      { id: "jak", label: "Have you taken a JAK inhibitor such as ruxolitinib for myelofibrosis?", icon: "clock", options: [
        { value: "no", label: "No", set: { mfPriorJak: ["naive"] } },
        { value: "yes", label: "Yes", set: { mfPriorJak: ["exposed"] } },
        NOT_APPLICABLE,
      ] },
      { id: "hydroxyurea", label: "For PV, how has treatment with hydroxyurea gone?", icon: "clock", options: [
        { value: "none", label: "I have not taken it", set: { pvHydroxyurea: ["naive"] } },
        { value: "working", label: "It is working and I can tolerate it", set: { pvHydroxyurea: ["responding"] } },
        { value: "failed", label: "It has not worked well enough or I could not tolerate it", set: { pvHydroxyurea: ["resistant-or-intolerant"] } },
        NOT_APPLICABLE,
      ] },
      { id: "phlebotomy", label: "For PV, do you still need regular blood removal (phlebotomy)?", hint: "This keeps down the proportion of your blood made up of red cells, called the haematocrit.", icon: "question", options: [
        { value: "yes", label: "Yes", set: { pvPhlebotomy: ["dependent"] } },
        { value: "no", label: "No", set: { pvPhlebotomy: ["not-dependent"] } },
        NOT_APPLICABLE,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which studies included people with blood counts like mine?",
      "What change in my symptoms or blood counts would tell us treatment is helping?",
      "Which treatments are available to me and which are still being studied?",
    ],
    notes: [
      "The cards include treatments and blood count targets used for comparison in trials. Ask your team which goal fits you.",
      "A trial can include people outside the group a medicine is approved for. For example, the US approval for pacritinib in myelofibrosis specifies a platelet count below 50 × 10⁹/L.",
    ],
    links: [
      { label: "Myeloproliferative neoplasms", href: "/cancers/myeloproliferative-neoplasms/" },
      { label: "Primary myelofibrosis", href: "/cancers/primary-myelofibrosis/" },
      { label: "Polycythaemia vera", href: "/cancers/polycythaemia-vera/" },
    ],
    asOf: "2026-12-12",
  },
  "soft-tissue-sarcoma-decision": {
    cancerId: "sarcoma",
    entityIds: ["sarcoma", "leiomyosarcoma", "liposarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma",
      "malignant-peripheral-nerve-sheath-tumour", "retroperitoneal-sarcoma", "extremity-soft-tissue-sarcoma"],
    title: "Treatment for adults with soft-tissue sarcoma",
    short: "Soft-tissue sarcoma by type and previous treatment",
    lede: `Use the type on your pathology report and your treatment history to find studies of surgery, radiotherapy and medicines. Advanced here means the sarcoma has spread or cannot be removed by surgery. ${LEDE_END}`,
    icon: "compass",
    guideline: model("soft-tissue-sarcoma", "soft-tissue-sarcoma-decision"),
    questions: [
      { id: "type", label: "Which type of sarcoma is on your report?", icon: "shape", options: [
        { value: "lms", label: "Leiomyosarcoma", cancer: "leiomyosarcoma", set: { stsHistology: ["leiomyosarcoma"] } },
        { value: "myxoid", label: "High-grade myxoid liposarcoma", cancer: "liposarcoma", set: { stsHistology: ["high-grade-myxoid-liposarcoma"] } },
        { value: "lipo", label: "Other liposarcoma", cancer: "liposarcoma", set: { stsHistology: ["liposarcoma"] } },
        { value: "synovial", label: "Synovial sarcoma", cancer: "synovial-sarcoma", set: { stsHistology: ["synovial-sarcoma"] } },
        { value: "ups", label: "Undifferentiated pleomorphic sarcoma", cancer: "undifferentiated-pleomorphic-sarcoma", set: { stsHistology: ["undifferentiated-pleomorphic-sarcoma"] } },
        { value: "mpnst", label: "Malignant peripheral nerve sheath tumour", cancer: "malignant-peripheral-nerve-sheath-tumour", set: { stsHistology: ["malignant-peripheral-nerve-sheath-tumour"] } },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Which treatment decision are you facing?", hint: "For advanced sarcoma, count different treatment plans, not individual cycles. Doxorubicin is an anthracycline.", icon: "clock", options: [
        { value: "local", label: "Before surgery for a deep, high-grade tumour at least 5 cm across in a limb or the trunk wall", set: { stsSetting: ["high-risk-limb-trunk"] } },
        { value: "retro", label: "Before surgery for a new tumour at the back of the abdomen (retroperitoneum)", set: { stsSetting: ["resectable-retroperitoneal"] } },
        { value: "first", label: "First medicine for advanced sarcoma", set: { stsSetting: ["advanced-first-line"] } },
        { value: "after", label: "After chemotherapy, but before having both an anthracycline and another regimen for advanced sarcoma", set: { stsSetting: ["advanced-after-chemotherapy"] } },
        { value: "later", label: "After an anthracycline and at least one other treatment regimen for advanced sarcoma", set: { stsSetting: ["advanced-after-anthracycline-and-another"] } },
        NOT_KNOWN,
      ] },
      { id: "angiogenesis", label: "Have you had a medicine that blocks new blood vessel growth?", hint: "This matters for the pazopanib study after chemotherapy.", icon: "vessel", options: [
        { value: "no", label: "No", set: { stsAngiogenesisInhibitor: ["naive"] } },
        { value: "yes", label: "Yes", set: { stsAngiogenesisInhibitor: ["exposed"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "For synovial sarcoma, did your chemotherapy include an anthracycline or ifosfamide?", icon: "clock", options: [
        { value: "yes", label: "Yes, one or both", set: { stsPriorBackbone: ["anthracycline-or-ifosfamide"] } },
        { value: "no", label: "Neither", set: { stsPriorBackbone: ["neither"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "hla", label: "For synovial sarcoma, has your team confirmed a suitable HLA type for afami-cel?", hint: "HLA-A*02 alone does not tell you the exact type. Ask your team to check the full result.", icon: "scan", options: [
        { value: "yes", label: "Confirmed suitable", set: { stsHla: ["eligible-a02"] } },
        { value: "no", label: "Tested and unsuitable", set: { stsHla: ["ineligible"] } },
        { value: "unknown", label: "Not tested, not known or does not apply" },
      ] },
      { id: "mage", label: "For synovial sarcoma, did the tumour test positive for MAGE-A4?", icon: "scan", options: [
        { value: "positive", label: "Yes", set: { stsMageA4: ["positive"] } },
        { value: "negative", label: "Tested and negative", set: { stsMageA4: ["negative"] } },
        { value: "unknown", label: "Not tested, not known or does not apply" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has a sarcoma specialist confirmed my tumour type and grade?",
      "What would shrinking the tumour mean for my symptoms or the operation?",
      "Which treatments have been compared directly for my type of sarcoma?",
    ],
    notes: [
      "This aid covers the soft-tissue types listed above. If your report names a different type, ask your team which studies fit.",
      "The later treatment studies in liposarcoma included specific types. Ask your team to check the exact subtype and previous treatments before using those results.",
    ],
    links: [
      { label: "Sarcoma", href: "/cancers/sarcoma/" },
      { label: "Leiomyosarcoma", href: "/cancers/leiomyosarcoma/" },
      { label: "Liposarcoma", href: "/cancers/liposarcoma/" },
      { label: "Synovial sarcoma", href: "/cancers/synovial-sarcoma/" },
    ],
    asOf: "2026-12-12",
  },
  "cutaneous-scc-decision": {
    cancerId: "cutaneous-scc",
    entityIds: ["cutaneous-scc"],
    title: "Immunotherapy for cutaneous squamous cell carcinoma (cSCC)",
    short: "Immunotherapy for squamous cell cancer of the skin",
    lede: `Explore the evidence for immunotherapy before surgery, after surgery and radiotherapy, or when surgery and radiotherapy cannot cure the cancer. ${LEDE_END}`,
    icon: "compass",
    guideline: model("cutaneous-scc-merkel", "cutaneous-scc-decision"),
    questions: [
      { id: "setting", label: "Where are you in treatment for this skin cancer?", icon: "clock", options: [
        { value: "before", label: "Before planned surgery to remove the cancer" },
        { value: "after", label: "After surgery to remove the cancer and radiotherapy" },
        { value: "local", label: "It has grown locally and surgery or radiotherapy cannot cure it" },
        { value: "spread", label: "It has come back or spread and surgery or radiotherapy cannot cure it" },
        { value: "other", label: "Another situation, including surgery without radiotherapy" },
        NOT_KNOWN,
      ] },
      { id: "risk", label: "After surgery and radiotherapy, did your team confirm a high risk of recurrence under the C-POST trial criteria?", hint: "Recurrence means the cancer coming back. Choose the last answer if you are at a different stage of treatment.", icon: "flag", options: [
        { value: "high", label: "Yes, the high-risk criteria are met" },
        { value: "no", label: "No, the criteria are not met" },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
    ],
    // The model has one setting for C-POST. Unknown risk after radiotherapy leaves only that card open.
    derived: [{
      id: "stage", label: "Stage of treatment and risk of recurrence after surgery and radiotherapy", from: ["setting", "risk"],
      answers: [
        { value: "before", set: { csccSetting: ["resectable-before-surgery"] } },
        { value: "high", set: { csccSetting: ["high-risk-resected-irradiated"] } },
        { value: "unconfirmed", set: { csccSetting: ["high-risk-resected-irradiated", "other"] } },
        { value: "local", set: { csccSetting: ["locally-advanced-not-curable"] } },
        { value: "spread", set: { csccSetting: ["recurrent-or-metastatic"] } },
        { value: "other", set: { csccSetting: ["other"] } },
        { value: "unknown", set: {} },
      ],
      derive: ({ setting, risk }) => {
        if (setting !== "after") return setting;
        return risk === "high" ? "high" : risk === "no" ? "other" : "unconfirmed";
      },
    }],
    unasked: [],
    toolQuestions: [
      "Which features on my report affect the risk of the cancer coming back?",
      "Could surgery or radiotherapy still treat all of the cancer?",
      "How could immunotherapy affect my immune system or a transplanted organ?",
    ],
    notes: [
      "The studies before and after surgery asked different questions. Ask your team which results apply at this point in your care.",
      "If you have had an organ transplant, discuss the risk of rejection with your transplant and cancer teams.",
    ],
    links: [
      { label: "Cutaneous squamous cell carcinoma", href: "/cancers/cutaneous-scc/" },
      { label: "Cemiplimab", href: "/drugs/cemiplimab/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
    ],
    asOf: "2026-12-12",
  },
  "merkel-cell-decision": {
    cancerId: "merkel-cell-carcinoma",
    entityIds: ["merkel-cell-carcinoma"],
    title: "Immunotherapy for Merkel cell carcinoma",
    short: "Merkel cell carcinoma after surgery or when advanced",
    lede: `Explore what studies found after complete removal of the cancer, when it came back nearby or when it spread to distant sites. ${LEDE_END}`,
    icon: "compass",
    guideline: model("cutaneous-scc-merkel", "merkel-cell-decision"),
    questions: [
      { id: "setting", label: "Which situation are you discussing with your team?", icon: "layers", options: [
        { value: "resected", label: "Surgery removed all of the cancer", set: { mccSetting: ["completely-resected"] } },
        { value: "local", label: "The cancer came back and is locally advanced", set: { mccSetting: ["recurrent-locally-advanced"] } },
        { value: "metastatic", label: "The cancer has spread to distant sites", set: { mccSetting: ["metastatic"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Have you had treatment that reaches the whole body for advanced Merkel cell carcinoma?", icon: "clock", options: [
        { value: "none", label: "No, this would be the first such treatment", set: { mccPriorSystemic: ["none"] } },
        { value: "chemo", label: "Yes, chemotherapy that has stopped working", set: { mccPriorSystemic: ["chemotherapy"] } },
        { value: "unknown", label: "Not known or deciding about treatment after surgery" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What is known about the risk of the cancer coming back after surgery?",
      "Which studies included people who had the same treatment as me?",
      "What side effects should I report straight away?",
    ],
    notes: [
      "The first treatment studies looked at different groups of people. Their response rates cannot tell us which medicine works best.",
      "If you have already had immunotherapy for advanced disease, ask your team about next steps. This aid does not cover that sequence.",
    ],
    links: [
      { label: "Merkel cell carcinoma", href: "/cancers/merkel-cell-carcinoma/" },
      { label: "Avelumab", href: "/drugs/avelumab/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
    ],
    asOf: "2026-12-12",
  },
  "cml-treatment-decision": {
    cancerId: "cml-chronic-phase",
    entityIds: ["cml", "cml-chronic-phase"],
    title: "Treatment for chronic myeloid leukaemia (CML) in chronic phase",
    short: "Starting, changing or stopping treatment for CML",
    lede: `Explore the studies behind a first treatment, a change of medicine or a monitored attempt to stay in remission without treatment. ${LEDE_END}`,
    icon: "compass",
    guideline: model("cml-treatment", "cml-treatment-decision"),
    questions: [
      { id: "setting", label: "What are you discussing with your team?", hint: "The medicines here are called tyrosine kinase inhibitors (TKIs).", icon: "layers", options: [
        { value: "first", label: "Choosing a first TKI after diagnosis", set: { cmlSetting: ["newly-diagnosed"] } },
        { value: "second", label: "Changing treatment after one TKI did not work or caused intolerable side effects", set: { cmlSetting: ["resistant-or-intolerant-after-one"] } },
        { value: "later", label: "Changing treatment after two or more TKIs did not work or caused intolerable side effects", set: { cmlSetting: ["resistant-or-intolerant-after-multiple"] } },
        { value: "stop", label: "Considering stopping treatment in remission", set: { cmlSetting: ["considering-discontinuation"] } },
        NOT_KNOWN,
      ] },
      { id: "mutation", label: "Has a BCR::ABL1 mutation test found either of these changes?", hint: "This matters when changing treatment.", icon: "flag", options: [
        { value: "t315i", label: "T315I", set: { cmlMutation: ["t315i"] } },
        { value: "v299l", label: "V299L", set: { cmlMutation: ["v299l"] } },
        { value: "neither", label: "Tested and neither was found", set: { cmlMutation: ["neither"] } },
        { value: "unknown", label: "Not tested, not known or does not apply" },
      ] },
      { id: "response", label: "If considering stopping, which history has your team confirmed?", icon: "clock",
        hint: "EURO-SKI required at least three years on a TKI without treatment failure and at least one year of confirmed deep molecular response.",
        options: [
          { value: "stim", label: "I meet those criteria and CML was undetectable for at least two years on imatinib", set: { cmlTfrHistory: ["euro-ski-and-stim1"] } },
          { value: "euro", label: "I meet the EURO-SKI criteria alone", set: { cmlTfrHistory: ["euro-ski"] } },
          { value: "insufficient", label: "I do not meet the EURO-SKI criteria", set: { cmlTfrHistory: ["insufficient"] } },
          { value: "unknown", label: "Not known or not considering stopping" },
        ] },
      { id: "monitoring", label: "Could you have regular BCR::ABL1 blood tests after stopping?", icon: "watch", options: [
        { value: "yes", label: "Yes, monitoring is available", set: { cmlMonitoring: ["available"] } },
        { value: "no", label: "No, monitoring is unavailable", set: { cmlMonitoring: ["unavailable"] } },
        { value: "unknown", label: "Not known or not considering stopping" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "How do my other health conditions affect the choice of TKI?",
      "What do my BCR::ABL1 results tell us about how well treatment is working?",
      "If we stop treatment, how often will I have blood tests and what result would mean restarting?",
    ],
    notes: [
      "The studies in people with T315I did not compare ponatinib and asciminib directly.",
      "The stopping studies followed people closely. Discuss monitoring and when to restart with your team before making any change.",
    ],
    links: [
      { label: "Chronic myeloid leukaemia in chronic phase", href: "/cancers/cml-chronic-phase/" },
      { label: "EURO-SKI", href: "/trials/cml-euro-ski/" },
      { label: "STIM1", href: "/trials/cml-stim1/" },
    ],
    asOf: "2026-12-12",
  },
  "nasopharyngeal-carcinoma-decision": {
    cancerId: "nasopharyngeal",
    entityIds: ["nasopharyngeal"],
    title: "Treatment for nasopharyngeal carcinoma",
    short: "Nasopharyngeal cancer by stage of care",
    lede: `See which studies match your stage and previous treatment, including studies for cancer that has come back or spread. ${LEDE_END}`,
    icon: "compass",
    guideline: model("nasopharyngeal-carcinoma", "nasopharyngeal-carcinoma-decision"),
    questions: [
      { id: "setting", label: "Where are you in treatment?", icon: "layers", options: [
        { value: "local", label: "Locally or regionally advanced cancer, before any treatment", set: { npcSetting: ["locoregionally-advanced-untreated"] } },
        { value: "after", label: "Finished gemcitabine and cisplatin followed by radiotherapy with cisplatin", set: { npcSetting: ["after-induction-chemoradiotherapy"] }, drugs: ["gemcitabine", "cisplatin"] },
        { value: "after-unknown", label: "Finished chemotherapy followed by chemoradiotherapy, medicines unknown", set: { npcSetting: ["after-induction-chemoradiotherapy"] }, priorUnknown: true },
        { value: "spread", label: "The cancer has come back or spread to distant sites", set: { npcSetting: ["recurrent-or-metastatic"] } },
        { value: "other", label: "I completed a different course of treatment, or none of these applies", set: { npcSetting: ["other"] } },
        { ...NOT_KNOWN, priorUnknown: true },
      ] },
      { id: "stage", label: "What were the T and N stages before treatment?", hint: "T describes the tumour and N describes nearby lymph nodes. Check the stage with your team.", icon: "scan", options: [
        { value: "high", label: "N2 or N3, or T4 with N1", set: { npcRiskGroup: ["n2-3-or-t4n1"] } },
        { value: "t3n1", label: "T3 with N1", set: { npcRiskGroup: ["t3n1"] } },
        { value: "other", label: "Another combination", set: { npcRiskGroup: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Have you had drug treatment for cancer that came back or spread?", hint: "Count only medicines given for the recurrence or spread.", icon: "clock", options: [
        { value: "none", label: "No, this would be the first treatment for it", set: { npcPriorSystemic: ["none"] } },
        { value: "platinum", label: "Yes, the cancer grew after platinum chemotherapy", set: { npcPriorSystemic: ["platinum"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "checkpoint", label: "Have you had a PD-1 or PD-L1 immunotherapy at any stage?", icon: "flag", options: [
        { value: "none", label: "No", set: { npcPriorPd1: ["none"] } },
        { value: "given", label: "Yes", set: { npcPriorPd1: ["given"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Which studies included people with my tumour and lymph node stage?",
      "How do the medicines I have already had affect my options now?",
      "Which side effects would I need to report straight away?",
    ],
    notes: [
      "Starting immunotherapy before radiotherapy and starting it after chemoradiotherapy were studied separately.",
      "The studies adding immunotherapy to first treatment for cancer that came back or spread did not compare the immunotherapies directly.",
    ],
    links: [
      { label: "Nasopharyngeal carcinoma", href: "/cancers/nasopharyngeal/" },
      { label: "DIPPER", href: "/trials/dipper/" },
      { label: "JUPITER-02", href: "/trials/jupiter-02/" },
    ],
    asOf: "2026-12-12",
  },
  "anal-scc-decision": {
    cancerId: "anal",
    entityIds: ["anal", "anal-hsil-precursor", "localised-anal-cancer", "metastatic-anal-cancer"],
    title: "Anal squamous cell cancer and high-grade precancerous changes (HSIL)",
    short: "Anal HSIL and treatment for anal cancer",
    lede: `Start with the diagnosis on your report. See the evidence for treating precancerous changes, for radiotherapy with or without chemotherapy, or for medicines if cancer returns or spreads. ${LEDE_END}`,
    icon: "layers",
    guideline: model("anal-scc", "anal-scc-decision"),
    questions: [
      { id: "setting", label: "What has your team diagnosed?", hint: "HSIL means high-grade squamous intraepithelial lesion. Choose it only if there is no invasive cancer.", icon: "layers", options: [
        { value: "hsil", label: "Anal HSIL without invasive cancer", cancer: "anal-hsil-precursor" },
        { value: "local", label: "Anal squamous cell cancer, stage I, II or III, before treatment", cancer: "localised-anal-cancer", set: { clinicalStage: ["I", "II", "III"] } },
        { value: "operable", label: "Cancer that came back locally and can be removed by surgery", cancer: "metastatic-anal-cancer", set: { analExtent: ["operable-local-recurrence"] } },
        { value: "recurrent", label: "Cancer that came back locally and cannot be removed by surgery", cancer: "metastatic-anal-cancer", set: { analExtent: ["inoperable-local-recurrence"] } },
        { value: "metastatic", label: "Cancer that has spread to distant organs", cancer: "metastatic-anal-cancer", set: { analExtent: ["metastatic"] } },
      ] },
      { id: "anchor", label: "For HSIL, do you match the ANCHOR study group?", hint: "The study included people living with HIV aged 35 or older with anal HSIL confirmed by biopsy.", icon: "flag", options: [
        { value: "yes", label: "Yes, all of these apply", set: { analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed"] } },
        { value: "no", label: "No, I fall outside that group", set: { analHsilPopulation: ["outside-anchor"] } },
        { value: "unknown", label: "Not known or I have invasive cancer" },
      ] },
      { id: "line", label: "Treatment for cancer that has come back or spread", icon: "clock", options: [
        { value: "first", label: "Choosing the first medicines for this stage", set: { phase: ["metastatic-first-line"] } },
        { value: "later", label: "The cancer grew despite previous treatment for this stage", set: { phase: ["metastatic-later-line"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "checkpoint", label: "Have you had a PD-1 immunotherapy such as retifanlimab?", icon: "bag", options: [
        { value: "none", label: "No", set: { analPriorPd1: ["none"] } },
        { value: "given", label: "Yes", set: { analPriorPd1: ["given"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "Which of these studies included people with my diagnosis?",
      "What could treatment mean for bowel control?",
      "How will we check whether treatment has worked?",
    ],
    notes: [
      "ANCHOR studied prevention in people with anal HSIL. Its results do not describe treatment of invasive cancer.",
      "The later immunotherapy studies do not tell us whether switching to another PD-1 medicine helps after retifanlimab.",
    ],
    links: [
      { label: "Anal cancer", href: "/cancers/anal/" },
      { label: "ANCHOR", href: "/trials/anchor/" },
      { label: "InterAACT", href: "/trials/interaact/" },
    ],
    asOf: "2026-12-12",
  },
  "testicular-gct-decision": {
    cancerId: "testicular",
    entityIds: ["testicular", "seminoma", "non-seminoma", "germ-cell-neoplasia-in-situ"],
    title: "Treatment for testicular germ cell tumours",
    short: "Seminoma and non-seminoma by stage and risk group",
    lede: `Use the pathology report and the stage your team gave you to see which studies fit. For cancer that has spread, ask your team for your IGCCCG risk group. ${LEDE_END}`,
    icon: "layers",
    guideline: model("testicular-gct", "testicular-gct-decision"),
    questions: [
      { id: "type", label: "What does the pathology report say?", icon: "layers", options: [
        { value: "seminoma", label: "Seminoma", cancer: "seminoma" },
        { value: "non-seminoma", label: "Non-seminoma", cancer: "non-seminoma" },
        { value: "gcnis", label: "Germ cell neoplasia in situ (GCNIS) alone", cancer: "germ-cell-neoplasia-in-situ" },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Where are you in treatment?", icon: "clock", options: [
        { value: "one", label: "Stage I after removal of the testicle", set: { tgctSetting: ["stage-i"] } },
        { value: "two", label: "Stage IIA or IIB with cancer in abdominal lymph nodes", set: { tgctSetting: ["stage-iia-iib"] } },
        { value: "metastatic", label: "First treatment for metastatic disease", set: { tgctSetting: ["metastatic-first-line"] } },
        { value: "relapse", label: "First relapse after all signs of cancer disappeared with treatment", set: { tgctSetting: ["relapsed"], tgctFirstLineResponse: ["complete-response"] } },
        { value: "incomplete", label: "Cancer came back or grew without a complete response to first treatment", set: { tgctSetting: ["relapsed"], tgctFirstLineResponse: ["other"] } },
        { value: "response-unknown", label: "First relapse, response to first treatment unknown", set: { tgctSetting: ["relapsed"] } },
        { value: "other", label: "Another situation, including GCNIS alone", set: { tgctSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "invasion", label: "For stage I non-seminoma, were cancer cells seen in blood or lymph vessels?", icon: "vessel", options: [
        { value: "yes", label: "Yes, the report mentions lymphovascular invasion", set: { tgctLvi: ["present"] } },
        { value: "no", label: "No", set: { tgctLvi: ["absent"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "nodes", label: "For stage IIA or IIB seminoma, how large are the affected abdominal lymph nodes?", icon: "ruler", options: [
        { value: "small", label: "Between 1 and 3 cm", set: { tgctNodeSize: ["1-to-3cm"] } },
        { value: "larger", label: "Larger than 3 cm", set: { tgctNodeSize: ["larger"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "risk", label: "For metastatic disease, which IGCCCG group did your team give you?", icon: "flag", options: [
        { value: "good", label: "Good prognosis", set: { tgctIgcccg: ["good"] } },
        { value: "intermediate", label: "Intermediate prognosis", set: { tgctIgcccg: ["intermediate"] } },
        { value: "poor", label: "Poor prognosis (non-seminoma only)", set: { tgctIgcccg: ["poor"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "bleomycin", label: "Does your team think you can have bleomycin?", hint: "BEP combines bleomycin, etoposide and cisplatin. EP leaves out bleomycin.", icon: "bag", options: [
        { value: "yes", label: "Yes", set: { tgctBleomycin: ["suitable"] } },
        { value: "no", label: "No", set: { tgctBleomycin: ["unsuitable"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "markers", label: "For poor-risk non-seminoma, how did tumour markers change after the first cycle of BEP?", icon: "trend", options: [
        { value: "slow", label: "My team said they fell too slowly", set: { tgctMarkerDecline: ["unfavourable"] } },
        { value: "expected", label: "My team said they fell as expected", set: { tgctMarkerDecline: ["favourable"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "How do my pathology report and blood tests affect the options we can discuss?",
      "What would surveillance involve and what would happen if the cancer came back?",
      "What should we discuss about fertility before treatment?",
    ],
    notes: [
      "These studies concern invasive seminoma or non-seminoma. They do not cover GCNIS alone.",
      "The studies of surgery and combined treatment for stage II seminoma followed separate groups. They cannot tell us which approach works better.",
    ],
    links: [
      { label: "Seminoma", href: "/cancers/seminoma/" },
      { label: "Non-seminoma", href: "/cancers/non-seminoma/" },
      { label: "GETUG 13", href: "/trials/getug-13/" },
    ],
    asOf: "2026-12-12",
  },
  "bone-sarcoma-decision": {
    cancerId: "sarcoma",
    entityIds: ["sarcoma", "osteosarcoma", "ewing-sarcoma"],
    title: "Osteosarcoma and Ewing sarcoma: chemotherapy, and treatment after the cancer grows",
    short: "Bone sarcoma by diagnosis and stage of treatment",
    lede: `For osteosarcoma and Ewing sarcoma: the trials of chemotherapy after surgery, of chemotherapy schedules and high-dose treatment, and of medicines studied when the cancer grew after chemotherapy. Start with the diagnosis on the pathology report. ${LEDE_END}`,
    icon: "layers",
    guideline: model("bone-sarcoma", "bone-sarcoma-decision"),
    questions: [
      { id: "type", label: "What does the pathology report say?", icon: "shape", options: [
        { value: "osteosarcoma", label: "Osteosarcoma", cancer: "osteosarcoma" },
        { value: "ewing", label: "Ewing sarcoma", cancer: "ewing-sarcoma" },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Where are you in treatment?", hint: "MAP is methotrexate, doxorubicin and cisplatin. VIDE is vincristine, ifosfamide, doxorubicin and etoposide. VAI is vincristine, dactinomycin and ifosfamide.", icon: "clock", options: [
        { value: "new-local", label: "Newly diagnosed, with no spread found", set: { boneSarcomaSetting: ["localised-at-diagnosis"] } },
        { value: "new-metastatic", label: "Newly diagnosed, with spread to other parts of the body", set: { boneSarcomaSetting: ["metastatic-at-diagnosis"] } },
        { value: "after-surgery", label: "Osteosarcoma without known spread, removed by surgery after MAP chemotherapy", set: { boneSarcomaSetting: ["localised-after-map-and-surgery"] } },
        { value: "high-risk", label: "Ewing sarcoma without spread, after VIDE, which your team calls high risk", set: { boneSarcomaSetting: ["high-risk-localised-after-vide"] } },
        { value: "lung-only", label: "Ewing sarcoma that had spread only to the lungs or the lining around them, after VIDE and VAI", set: { boneSarcomaSetting: ["lung-or-pleura-only-after-vide-vai"] } },
        { value: "progressive", label: "Cancer that has spread and grew after chemotherapy", set: { boneSarcomaSetting: ["progressive-metastatic-after-chemotherapy"] } },
        { value: "other", label: "Another situation", set: { boneSarcomaSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "response", label: "After surgery for osteosarcoma, how much living tumour did the report find?", hint: "Your team may call this the response to chemotherapy.", icon: "scan", options: [
        { value: "good", label: "Less than 10% (a good response)", set: { osteosarcomaResponse: ["under-10-percent-viable"] } },
        { value: "poor", label: "10% or more (a poor response)", set: { osteosarcomaResponse: ["at-least-10-percent-viable"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "mifamurtide", label: "For mifamurtide: were you aged 2 to 30 at diagnosis, with all the tumour removed?", icon: "flag", options: [
        { value: "yes", label: "Yes, both", set: { osteosarcomaMtpGroup: ["age-2-to-30-complete-resection"] } },
        { value: "no", label: "No", set: { osteosarcomaMtpGroup: ["outside-group"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "age", label: "Age now", icon: "age", options: [
        { value: "under-12", label: "Under 12", set: { boneSarcomaAge: ["under-12"] } },
        { value: "12-to-17", label: "12 to 17", set: { boneSarcomaAge: ["12-to-17"] } },
        { value: "adult", label: "Adult", set: { boneSarcomaAge: ["adult"] } },
        NOT_KNOWN,
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "Has a specialist bone sarcoma team confirmed the diagnosis and the treatment plan?",
      "What does the response to chemotherapy on my surgery report mean for the next step?",
      "Which side effects of these medicines would need urgent attention?",
    ],
    notes: [
      "Each card is a trial population. The trials had their own entry rules, which your team can check against your situation.",
      "CABONE gave cabozantinib to everyone in each group, with no comparison group, so its results cannot show whether it works better than other treatment.",
    ],
    links: [
      { label: "Osteosarcoma", href: "/cancers/osteosarcoma/" },
      { label: "Ewing sarcoma", href: "/cancers/ewing-sarcoma/" },
      { label: "Sarcoma", href: "/cancers/sarcoma/" },
      { label: "EURAMOS-1", href: "/trials/euramos-1/" },
      { label: "AEWS0031", href: "/trials/aews0031/" },
    ],
    asOf: "2026-12-12",
  },
  "idh-mutant-glioma-decision": {
    cancerId: "glioblastoma",
    entityIds: ["glioblastoma", "idh-mutant-astrocytoma", "oligodendroglioma"],
    title: "IDH-mutant astrocytoma and oligodendroglioma: when to treat, and with what",
    short: "IDH-mutant glioma by tumour type and grade",
    lede: `For IDH-mutant astrocytoma and oligodendroglioma: the trial of vorasidenib when radiotherapy and chemotherapy can wait, and the trials of radiotherapy with or without chemotherapy when treatment is needed, by tumour type and grade. ${LEDE_END}`,
    icon: "scan",
    guideline: model("idh-mutant-glioma", "idh-mutant-glioma-decision"),
    questions: [
      { id: "type", label: "Which tumour type is on your pathology report?", hint: "Both are IDH-mutant. An oligodendroglioma also has the 1p/19q codeletion.", icon: "shape", options: [
        { value: "astrocytoma", label: "IDH-mutant astrocytoma", cancer: "idh-mutant-astrocytoma" },
        { value: "oligodendroglioma", label: "Oligodendroglioma (IDH-mutant, 1p/19q codeleted)", cancer: "oligodendroglioma" },
        NOT_KNOWN,
      ] },
      { id: "grade", label: "WHO grade", icon: "layers", options: [
        { value: "2", label: "Grade 2", set: { idhgGrade: ["2"] } },
        { value: "3", label: "Grade 3", set: { idhgGrade: ["3"] } },
        { value: "4", label: "Grade 4", set: { idhgGrade: ["4"] } },
        NOT_KNOWN,
      ] },
      { id: "prior", label: "Treatment since diagnosis", icon: "clock", options: [
        { value: "surgery", label: "Surgery or biopsy only", set: { idhgPriorTherapy: ["surgery-only"] } },
        { value: "treated", label: "Radiotherapy or chemotherapy as well", set: { idhgPriorTherapy: ["radiotherapy-or-chemotherapy"] } },
        NOT_KNOWN,
      ] },
      { id: "remaining", label: "After surgery, is tumour still visible on scans, or has it come back?", icon: "scan", options: [
        { value: "yes", label: "Yes, tumour remains or has come back", set: { idhgTumourRemaining: ["residual-or-recurrent"] } },
        { value: "no", label: "No tumour is visible", set: { idhgTumourRemaining: ["none-visible"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "need", label: "Has your team said radiotherapy or chemotherapy can wait?", icon: "watch", options: [
        { value: "wait", label: "Yes, it can wait for now", set: { idhgTreatmentNeed: ["can-wait"] } },
        { value: "now", label: "No, treatment is needed now", set: { idhgTreatmentNeed: ["needed-now"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
      { id: "risk", label: "For grade 2 needing treatment now: are you in the RTOG 9802 high-risk group?", hint: "That trial counted as high risk anyone aged 40 or over, and anyone under 40 whose tumour was not completely removed.", icon: "flag", options: [
        { value: "high", label: "Yes", set: { idhgRisk: ["high-risk"] } },
        { value: "lower", label: "No", set: { idhgRisk: ["lower-risk"] } },
        { value: "unknown", label: "Not known or does not apply" },
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "Has my tumour been tested for IDH mutation and the 1p/19q codeletion, and what were the results?",
      "Can radiotherapy and chemotherapy safely wait for now, and how would we watch the tumour?",
      "What would each treatment mean for my memory, work and daily life?",
    ],
    notes: [
      "INDIGO enrolled people with grade 2 tumours after surgery alone, with tumour remaining or back and no need yet for radiotherapy or chemotherapy. It included both tumour types together.",
      "The RTOG 9802 results for each tumour type come from a later molecular analysis of stored tumour tissue.",
      "No trial here enrolled grade 4 IDH-mutant astrocytoma.",
    ],
    links: [
      { label: "IDH-mutant astrocytoma", href: "/cancers/idh-mutant-astrocytoma/" },
      { label: "Oligodendroglioma", href: "/cancers/oligodendroglioma/" },
      { label: "Glioma and glioblastoma", href: "/cancers/glioblastoma/" },
      { label: "Vorasidenib", href: "/drugs/vorasidenib/" },
      { label: "INDIGO", href: "/trials/indigo/" },
    ],
    asOf: "2026-12-12",
  },
  "waldenstrom-treatment-decision": {
    cancerId: "waldenstrom",
    entityIds: ["waldenstrom"],
    title: "Waldenström macroglobulinaemia, from monitoring to treatment after relapse",
    short: "Waldenström macroglobulinaemia by symptoms and previous treatment",
    lede: `Find the studies that fit your stage of treatment and MYD88 test result. If you have no symptoms, ask your team whether monitoring is suitable. ${LEDE_END}`,
    icon: "watch",
    guideline: model("waldenstrom-treatment", "waldenstrom-treatment-decision"),
    questions: [
      { id: "setting", label: "Where are you in your care?", hint: "Ibrutinib and zanubrutinib are examples of covalent BTK inhibitors.", icon: "clock", options: [
        { value: "monitoring", label: "No symptoms and my team recommends monitoring", set: { wmSetting: ["asymptomatic-observation"] } },
        { value: "first", label: "Symptoms and considering first treatment", set: { wmSetting: ["symptomatic-first-line"] } },
        { value: "before-btk", label: "The disease has come back and I have never taken a covalent BTK inhibitor", set: { wmSetting: ["relapsed-before-covalent-btk"] } },
        { value: "after-btk", label: "The disease has come back after a covalent BTK inhibitor", set: { wmSetting: ["relapsed-after-covalent-btk"] } },
        NOT_KNOWN,
      ] },
      { id: "myd88", label: "What did the MYD88 test show?", icon: "scan", options: [
        { value: "l265p", label: "The L265P mutation", set: { wmMyd88: ["l265p"] } },
        { value: "wild", label: "No mutation found (wild type)", set: { wmMyd88: ["wild-type"] } },
        { value: "other", label: "A different MYD88 mutation", set: { wmMyd88: ["other-mutation"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "What changes in my symptoms, blood counts or IgM level would prompt treatment?",
      "How does my MYD88 result affect the choice of medicine?",
      "Which treatments have a planned end date?",
    ],
    notes: [
      "The monitoring advice assumes the bone marrow is making enough blood cells and IgM is not critically high.",
      "ASPEN compared the two BTK inhibitors in people with the L265P mutation. The separate wild-type group received zanubrutinib without a comparison group.",
    ],
    links: [{ label: "Waldenström macroglobulinaemia", href: "/cancers/waldenstrom/" }],
    asOf: "2026-12-12",
  },
  "uveal-melanoma-decision": {
    cancerId: "uveal-melanoma",
    entityIds: ["uveal-melanoma"],
    title: "Uveal melanoma in the eye or after it has spread",
    short: "Uveal melanoma by tumour size, HLA type and sites of spread",
    lede: `For a tumour confined to the eye, start with its size. If the melanoma has spread, your HLA test and scans help identify which treatment studies fit. ${LEDE_END}`,
    icon: "scan",
    guideline: model("uveal-melanoma", "uveal-melanoma-decision"),
    questions: [
      { id: "setting", label: "Has the melanoma spread to other parts of the body?", icon: "globe", options: [
        { value: "local", label: "No, it is confined to the eye", set: { umSetting: ["primary-localised"] } },
        { value: "spread", label: "Yes, it has spread", set: { umSetting: ["metastatic"] } },
        NOT_KNOWN,
      ] },
      { id: "size", label: "For a tumour confined to the eye, what size did your eye specialist report?", hint: "Ask about the size group used in the COMS study.", icon: "ruler", options: [
        { value: "small", label: "Small", set: { umTumourSize: ["small"] } },
        { value: "medium", label: "Medium", set: { umTumourSize: ["medium"] } },
        { value: "large", label: "Large", set: { umTumourSize: ["large"] } },
        NOT_APPLICABLE,
      ] },
      { id: "prior", label: "Have you had treatment for melanoma that has spread?", hint: "Leave out treatment for the original eye tumour.", icon: "clock", options: [
        { value: "first", label: "No", set: { umPriorTherapy: ["untreated"] } },
        { value: "treated", label: "Yes", set: { umPriorTherapy: ["previously-treated"] } },
        NOT_APPLICABLE,
      ] },
      { id: "hla", label: "What was your HLA-A*02:01 tissue typing result?", icon: "flag", options: [
        { value: "positive", label: "Positive", set: { umHlaA0201: ["positive"] } },
        { value: "negative", label: "Negative", set: { umHlaA0201: ["negative"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "spread", label: "Where do scans show spread?", icon: "scan", options: [
        { value: "liver", label: "Only in the liver", set: { umLiverSpread: ["liver-only"] } },
        { value: "mainly", label: "Mainly in the liver, with limited spread elsewhere", set: { umLiverSpread: ["liver-predominant"] } },
        { value: "outside", label: "Widespread disease outside the liver", set: { umLiverSpread: ["widespread-outside-liver"] } },
        NOT_APPLICABLE,
      ] },
      { id: "amount", label: "How much of the liver does the melanoma involve?", icon: "liver", options: [
        { value: "half", label: "Half or less", set: { umLiverInvolvement: ["half-or-less"] } },
        { value: "more", label: "More than half", set: { umLiverInvolvement: ["more-than-half"] } },
        NOT_APPLICABLE,
      ] },
      ECOG,
    ],
    unasked: [],
    toolQuestions: [
      "What could each treatment for the eye mean for my vision?",
      "Does my HLA type match the group studied with tebentafusp?",
      "Could treatment aimed at the liver help given where my scans show disease?",
    ],
    notes: [
      "The comparison of a radioactive plaque with removal of the eye was for medium-sized tumours in the choroid, a layer of the eye.",
      "The randomised tebentafusp trial studied people who had no previous treatment for spread. Its results are less certain after earlier treatment.",
    ],
    links: [{ label: "Uveal melanoma", href: "/cancers/uveal-melanoma/" }],
    asOf: "2026-12-12",
  },
  "t-cell-lymphoma-decision": {
    cancerId: "peripheral-t-cell-lymphoma",
    entityIds: ["peripheral-t-cell-lymphoma", "cutaneous-t-cell-lymphoma", "mycosis-fungoides", "sezary-syndrome", "primary-cutaneous-anaplastic-large-cell-lymphoma"],
    title: "Treatment studies for peripheral T-cell lymphoma and skin T-cell lymphoma",
    short: "T-cell lymphoma by subtype and earlier treatment",
    lede: `Start with the exact diagnosis on your pathology report. The studies cover initial treatment, stem cell transplant and relapse in systemic disease, and previously treated skin lymphomas. ${LEDE_END}`,
    icon: "layers",
    guideline: model("t-cell-lymphoma", "t-cell-lymphoma-decision"),
    citeAs: {
      "https://www.nice.org.uk/guidance/ng52/chapter/Recommendations": {
        label: "NICE NG52 recommendations on non-Hodgkin lymphoma",
        url: "https://www.nice.org.uk/guidance/ng52/chapter/Recommendations",
      },
    },
    questions: [
      { id: "type", label: "Which T-cell lymphoma is on the report?", hint: "ALCL stands for anaplastic large cell lymphoma. Check whether it began in the skin or is systemic.", icon: "shape", options: [
        { value: "nos", label: "Peripheral T-cell lymphoma, not otherwise specified", set: { tclHistology: ["ptcl-nos"] } },
        { value: "tfh", label: "Follicular helper T-cell lymphoma, including angioimmunoblastic lymphoma", set: { tclHistology: ["tfh"] } },
        { value: "alk-negative", label: "Systemic ALCL, ALK negative", set: { tclHistology: ["alk-negative-alcl"] } },
        { value: "alk-positive", label: "Systemic ALCL, ALK positive", set: { tclHistology: ["alk-positive-alcl"] } },
        { value: "other", label: "Another systemic peripheral T-cell lymphoma", set: { tclHistology: ["other"] } },
        { value: "mf", label: "Mycosis fungoides", cancer: "mycosis-fungoides" },
        { value: "sezary", label: "Sézary syndrome", cancer: "sezary-syndrome" },
        { value: "skin-alcl", label: "Primary cutaneous ALCL", cancer: "primary-cutaneous-anaplastic-large-cell-lymphoma" },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Which treatment step are you discussing?", hint: "Systemic treatment reaches the whole body. Count it separately from radiation to the skin.", icon: "clock", options: [
        { value: "first", label: "First treatment for systemic lymphoma" },
        { value: "consolidation", label: "Further treatment to keep systemic lymphoma under control after initial treatment" },
        { value: "relapse", label: "Systemic lymphoma that came back or did not respond" },
        { value: "radiation", label: "Skin lymphoma after radiotherapy alone" },
        { value: "one", label: "Skin lymphoma after one systemic treatment" },
        { value: "multiple", label: "Skin lymphoma after two or more systemic treatments" },
        NOT_KNOWN,
      ] },
      { id: "age", label: "Age now", icon: "age", options: [
        { value: "under-18", label: "Under 18", set: { tclAge: ["under-18"] } },
        { value: "18-60", label: "18 to 60", set: { tclAge: ["18-60"] } },
        { value: "61-67", label: "61 to 67", set: { tclAge: ["61-67"] } },
        { value: "68-80", label: "68 to 80", set: { tclAge: ["68-80"] } },
        { value: "older", label: "Over 80", set: { tclAge: ["over-80"] } },
        NOT_KNOWN,
      ] },
      { id: "cd30", label: "What did the CD30 test show?", icon: "flag", options: [
        { value: "positive", label: "Positive", set: { tclCd30: ["positive"] } },
        { value: "negative", label: "Negative", set: { tclCd30: ["negative"] } },
        { value: "unknown", label: "Not tested or not known" },
      ] },
      { id: "transplant", label: "Has your team said a stem cell transplant is an option?", icon: "talk", options: [
        { value: "yes", label: "Yes", set: { tclTransplant: ["eligible"] } },
        { value: "no", label: "No", set: { tclTransplant: ["ineligible"] } },
        NOT_APPLICABLE,
      ] },
      { id: "stage", label: "For skin lymphoma, what stage did your team give?", icon: "layers", options: [
        { value: "ia", label: "Stage IA", set: { tclSkinStage: ["ia"] } },
        { value: "ib-iva", label: "Stage IB to IVA", set: { tclSkinStage: ["ib-iva"] } },
        { value: "ivb", label: "Stage IVB", set: { tclSkinStage: ["ivb"] } },
        NOT_APPLICABLE,
      ] },
      { id: "bexarotene", label: "For skin lymphoma, have you taken bexarotene?", icon: "bag", options: [
        { value: "yes", label: "Yes", set: { tclBexarotene: ["received"] } },
        { value: "intolerant", label: "I could not tolerate it", set: { tclBexarotene: ["intolerant"] } },
        { value: "no", label: "No", set: { tclBexarotene: ["neither"] } },
        NOT_APPLICABLE,
      ] },
      ECOG,
    ],
    // A known systemic subtype with an unknown treatment step still rules out the skin studies.
    // The parent cancer alone cannot do that because it also contains cutaneous lymphomas.
    derived: [{
      id: "course", label: "Lymphoma type and treatment step", from: ["type", "setting"],
      answers: [
        { value: "first", set: { tclSetting: ["untreated-ptcl"] } },
        { value: "consolidation", set: { tclSetting: ["first-consolidation"] } },
        { value: "relapse", set: { tclSetting: ["relapsed-refractory-ptcl"] } },
        { value: "radiation", set: { tclSetting: ["ctcl-after-radiation-only"] } },
        { value: "one", set: { tclSetting: ["ctcl-after-one-systemic"] } },
        { value: "multiple", set: { tclSetting: ["ctcl-after-multiple-systemic"] } },
        { value: "systemic", set: { tclSetting: ["untreated-ptcl", "first-consolidation", "relapsed-refractory-ptcl"] } },
        { value: "unknown", set: {} },
      ],
      derive: ({ type, setting }) => {
        const systemic = ["nos", "tfh", "alk-negative", "alk-positive", "other"].includes(type);
        if (systemic && !["first", "consolidation", "relapse"].includes(setting)) return "systemic";
        return setting;
      },
    }],
    unasked: [],
    toolQuestions: [
      "Which study included people with my exact lymphoma subtype?",
      "Does my CD30 result affect the choice of treatment?",
      "Would a transplant be an option for me, and whose stem cells would it use?",
    ],
    notes: [
      "Some cards describe older studies or treatments that showed no clear benefit. Ask which treatments are available for your subtype now.",
      "In the ALCANZA study, earlier radiation alone counted for primary cutaneous ALCL. People with mycosis fungoides needed earlier systemic treatment.",
    ],
    links: [
      { label: "Peripheral T-cell lymphoma", href: "/cancers/peripheral-t-cell-lymphoma/" },
      { label: "Cutaneous T-cell lymphoma", href: "/cancers/cutaneous-t-cell-lymphoma/" },
    ],
    asOf: "2026-12-12",
  },
  "adrenocortical-carcinoma-decision": {
    cancerId: "adrenocortical",
    entityIds: ["adrenocortical"],
    title: "Adrenocortical carcinoma after surgery or when the cancer is advanced",
    short: "Adrenal cortex cancer by surgery results and previous treatment",
    lede: `After surgery, use the pathology report to explore studies of monitoring and mitotane. For advanced cancer, start with the medicines you have already had. ${LEDE_END}`,
    icon: "scalpel",
    guideline: model("adrenocortical-carcinoma", "adrenocortical-carcinoma-decision"),
    questions: [
      { id: "setting", label: "What are you discussing with your team?", icon: "clock", options: [
        { value: "surgery", label: "Care after removal of the tumour", set: { accSetting: ["resected"] } },
        { value: "first", label: "First treatment with medicines for advanced cancer", set: { accSetting: ["advanced-first-line"] } },
        { value: "later", label: "Further treatment for advanced cancer after earlier medicines", set: { accSetting: ["previously-treated"] } },
        NOT_KNOWN,
      ] },
      { id: "margin", label: "What did the pathology report say about the edges of the tissue removed?", icon: "margin", options: [
        { value: "clear", label: "Clear margins (R0)", set: { accResectionMargin: ["r0"] } },
        { value: "positive", label: "Cancer cells at the edge under the microscope (R1)", set: { accResectionMargin: ["r1"] } },
        { value: "rx", label: "The report says the margins could not be assessed (RX)", set: { accResectionMargin: ["rx"] } },
        NOT_APPLICABLE,
      ] },
      { id: "ki67", label: "What was the Ki-67 percentage in the removed tumour?", icon: "scan", options: [
        { value: "low", label: "10% or less", set: { accKi67: ["10-or-less"] } },
        { value: "high", label: "More than 10%", set: { accKi67: ["over-10"] } },
        NOT_APPLICABLE,
      ] },
      { id: "stage", label: "What was the ENSAT stage at surgery?", icon: "layers", options: [
        { value: "i-ii", label: "Stage I or II", set: { accStage: ["i-ii"] } },
        { value: "iii", label: "Stage III", set: { accStage: ["iii"] } },
        NOT_APPLICABLE,
      ] },
      { id: "platinum", label: "Have you had platinum chemotherapy such as cisplatin?", icon: "bag", options: [
        { value: "yes", label: "Yes", set: { accPriorPlatinum: ["given"] } },
        { value: "no", label: "No", set: { accPriorPlatinum: ["not-given"] } },
        NOT_APPLICABLE,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What do the margins, stage and Ki-67 tell us about the risk of the cancer coming back?",
      "If I take mitotane, how would we monitor its level and manage steroid replacement?",
      "Which studies compared treatments directly in people who had already had chemotherapy?",
    ],
    notes: [
      "The ADIUVO trial and the European guideline used different risk criteria. A stage III tumour with clear margins and Ki-67 of 10% or less can fit both groups.",
    ],
    links: [{ label: "Adrenocortical carcinoma", href: "/cancers/adrenocortical/" }],
    asOf: "2026-12-12",
  },
  "pcnsl-treatment-decision": {
    cancerId: "primary-cns-lymphoma",
    entityIds: ["primary-cns-lymphoma"],
    title: "Primary central nervous system lymphoma, from first treatment to relapse",
    short: "Primary CNS lymphoma by treatment step and response",
    lede: `Find studies of the first course of treatment (induction), the next step to keep the lymphoma under control (consolidation), or treatment if it comes back. For consolidation, have the names of your first medicines and your scan result handy. ${LEDE_END}`,
    icon: "scan",
    guideline: model("pcnsl-treatment", "pcnsl-treatment-decision"),
    questions: [
      { id: "setting", label: "Which step are you discussing?", icon: "clock", options: [
        { value: "first", label: "First treatment", set: { pcnslSetting: ["untreated"] } },
        { value: "consolidation", label: "Consolidation after induction", set: { pcnslSetting: ["consolidation"] } },
        { value: "relapse", label: "Treatment for lymphoma that came back or did not respond", set: { pcnslSetting: ["relapsed-refractory"] } },
        NOT_KNOWN,
      ] },
      { id: "age", label: "Age now", hint: "The studies used different age limits.", icon: "age", options: [
        { value: "under-18", label: "Under 18", set: { pcnslAge: ["under-18"] } },
        { value: "18-59", label: "18 to 59", set: { pcnslAge: ["18-59"] } },
        { value: "60", label: "60", set: { pcnslAge: ["60"] } },
        { value: "61-64", label: "61 to 64", set: { pcnslAge: ["61-64"] } },
        { value: "65", label: "65", set: { pcnslAge: ["65"] } },
        { value: "66-70", label: "66 to 70", set: { pcnslAge: ["66-70"] } },
        { value: "71-75", label: "71 to 75", set: { pcnslAge: ["71-75"] } },
        { value: "older", label: "Over 75", set: { pcnslAge: ["over-75"] } },
        NOT_KNOWN,
      ] },
      { id: "fitness", label: "What has your team said you are well enough for?", icon: "talk", options: [
        { value: "transplant", label: "Intensive treatment with a stem cell transplant", set: { pcnslFitness: ["transplant-fit"] } },
        { value: "methotrexate", label: "High-dose methotrexate without a transplant", set: { pcnslFitness: ["methotrexate-without-transplant"] } },
        { value: "neither", label: "High-dose methotrexate is unsuitable", set: { pcnslFitness: ["unfit-for-methotrexate"] } },
        NOT_KNOWN,
      ] },
      ECOG,
      { id: "induction", label: "For consolidation, which induction treatment did you have?", hint: "Look for these names on your treatment plan. Ask your team if the combination is unclear.", icon: "bag", options: [
        { value: "matrix", label: "MATRix (methotrexate, cytarabine, thiotepa and rituximab)", set: { pcnslInduction: ["matrix"] } },
        { value: "doublet", label: "Methotrexate and cytarabine", set: { pcnslInduction: ["mtx-ara-c"] } },
        { value: "triplet", label: "Rituximab, methotrexate and cytarabine", set: { pcnslInduction: ["r-mtx-ara-c"] } },
        { value: "r-mbvp", label: "R-MBVP followed by rituximab and cytarabine", set: { pcnslInduction: ["r-mbvp-r-ara-c"] } },
        { value: "mtr", label: "MTR followed by cytarabine", set: { pcnslInduction: ["mtr-ara-c"] } },
        { value: "r-mpv", label: "R-MPV", set: { pcnslInduction: ["r-mpv"] } },
        { value: "mtx", label: "Methotrexate alone or with ifosfamide", set: { pcnslInduction: ["mtx-with-or-without-ifosfamide"] } },
        NOT_APPLICABLE,
      ] },
      { id: "response", label: "What did your team say after induction?", icon: "scan", options: [
        { value: "response", label: "Partial or complete response", set: { pcnslResponse: ["partial-or-complete"] } },
        { value: "stable", label: "The lymphoma stayed stable", set: { pcnslResponse: ["stable"] } },
        { value: "progression", label: "The lymphoma grew", set: { pcnslResponse: ["progression"] } },
        NOT_APPLICABLE,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "How will we decide whether a transplant is suitable for me?",
      "Which consolidation studies used the same induction medicines I had?",
      "What could each option mean for my memory and concentration?",
    ],
    notes: [
      "The transplant studies here used the person's own stem cells. Your team assesses fitness for intensive treatment separately from age.",
      "The study of ibrutinib after relapse had no comparison group. It cannot tell us whether another treatment would work better.",
    ],
    links: [{ label: "Primary CNS lymphoma", href: "/cancers/primary-cns-lymphoma/" }],
    asOf: "2026-12-12",
  },
  "kaposi-sarcoma-decision": {
    cancerId: "kaposi-sarcoma",
    entityIds: ["kaposi-sarcoma"],
    title: "Kaposi sarcoma treatment by type and extent of disease",
    short: "Kaposi sarcoma with HIV, after a transplant or in other settings",
    lede: `Start with the type of Kaposi sarcoma your team diagnosed. The questions about HIV treatment, organ transplant and extent of disease apply to different groups. ${LEDE_END}`,
    icon: "layers",
    guideline: model("kaposi-sarcoma-treatment", "kaposi-sarcoma-decision"),
    questions: [
      { id: "type", label: "Which type of Kaposi sarcoma did your team diagnose?", icon: "shape", options: [
        { value: "hiv", label: "Associated with HIV", set: { ksType: ["hiv-associated"] } },
        { value: "transplant", label: "Related to an organ transplant", set: { ksType: ["transplant-related"] } },
        { value: "classic", label: "Classic", set: { ksType: ["classic"] } },
        { value: "endemic", label: "Endemic", set: { ksType: ["endemic"] } },
        { value: "other", label: "Related to medicines that suppress immunity for another reason", set: { ksType: ["other-iatrogenic"] } },
        NOT_KNOWN,
      ] },
      { id: "stage", label: "For HIV-associated disease, what tumour stage did your team give?", icon: "layers", options: [
        { value: "t0", label: "Limited (T0)", set: { ksStage: ["t0"] } },
        { value: "t1", label: "Advanced (T1)", set: { ksStage: ["t1"] } },
        NOT_APPLICABLE,
      ] },
      { id: "art", label: "Where are you with HIV treatment?", icon: "clock", options: [
        { value: "starting", label: "Starting antiretroviral therapy", set: { ksArt: ["starting"] } },
        { value: "persistent", label: "The sarcoma persists or has grown despite HIV treatment", set: { ksArt: ["persisting-or-progressing"] } },
        NOT_APPLICABLE,
      ] },
      { id: "graft", label: "After an organ transplant, which organ did you receive?", icon: "shape", options: [
        { value: "kidney", label: "Kidney", set: { ksGraft: ["kidney"] } },
        { value: "liver", label: "Liver", set: { ksGraft: ["liver"] } },
        { value: "lung", label: "Lung", set: { ksGraft: ["lung"] } },
        { value: "other", label: "Another organ", set: { ksGraft: ["other-organ"] } },
        NOT_APPLICABLE,
      ] },
      { id: "extent", label: "For classic or endemic disease, how widespread is it?", icon: "globe", options: [
        { value: "local", label: "Limited to a small area", set: { ksExtent: ["localised"] } },
        { value: "extensive", label: "Extensive", set: { ksExtent: ["extensive"] } },
        NOT_APPLICABLE,
      ] },
      { id: "prior", label: "Have you had treatment for the sarcoma that reaches the whole body?", icon: "bag", options: [
        { value: "yes", label: "Yes", set: { ksPriorSystemic: ["given"] } },
        { value: "no", label: "No", set: { ksPriorSystemic: ["none"] } },
        NOT_APPLICABLE,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What type of Kaposi sarcoma do I have, and how far has it spread?",
      "How does my current treatment affect the options for the sarcoma?",
      "Which specialists should be involved before changing my medicines?",
    ],
    notes: [
      "After a transplant, the transplant team needs to guide any changes to anti-rejection medicines. The study of switching to sirolimus here involved kidney transplant recipients.",
      "For HIV-associated disease, the studies distinguish starting HIV treatment from sarcoma that persists or grows despite it.",
    ],
    links: [{ label: "Kaposi sarcoma", href: "/cancers/kaposi-sarcoma/" }],
    asOf: "2026-12-12",
  },
  "thymic-tumours-decision": {
    cancerId: "thymic-epithelial",
    entityIds: ["thymic-epithelial", "thymoma", "thymic-carcinoma"],
    title: "Thymoma and thymic carcinoma treatment evidence",
    short: "Thymic tumours after surgery or with advanced disease",
    lede: `Start with the diagnosis on the pathology report. Pembrolizumab can cause severe immune reactions, especially in thymoma. The drug studies here had no control group, so their response rates cannot rank treatments. ${LEDE_END}`,
    icon: "layers",
    guideline: model("thymic-tumours", "thymic-tumours-decision"),
    questions: [
      { id: "histology", label: "Which diagnosis did the pathology team confirm?", icon: "shape", options: [
        { value: "thymoma", label: "Thymoma, including type B3", set: { thymicHistology: ["thymoma"] } },
        { value: "carcinoma", label: "Thymic carcinoma", set: { thymicHistology: ["thymic-carcinoma"] } },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Which situation fits now?", icon: "clock", options: [
        { value: "resected", label: "Completely removed stage II or III tumour (Masaoka or Masaoka-Koga)", set: { thymicSetting: ["resected-ii-iii"] } },
        { value: "first", label: "Advanced disease that surgery cannot remove, before first chemotherapy", set: { thymicSetting: ["advanced-first-line"] } },
        { value: "cisplatin", label: "Growth after chemotherapy that included cisplatin", set: { thymicSetting: ["after-cisplatin"] } },
        { value: "other-platinum", label: "Growth after another platinum drug, without cisplatin", set: { thymicSetting: ["after-other-platinum"] } },
        { value: "other", label: "Another setting", set: { thymicSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "scan", label: "For thymoma, did the tumour show up on an octreotide scan?", icon: "shape", options: [
        { value: "yes", label: "Yes", set: { thymicOctreotideScan: ["positive"] } },
        { value: "no", label: "No", set: { thymicOctreotideScan: ["negative"] } },
        NOT_APPLICABLE,
      ] },
      { id: "immune", label: "Have you had autoimmune disease, including myasthenia gravis, or an organ transplant?", icon: "bag", options: [
        { value: "none", label: "Neither", set: { thymicCheckpointHistory: ["neither"] } },
        { value: "autoimmune", label: "Autoimmune disease, now or in the past", set: { thymicCheckpointHistory: ["autoimmune-history"] } },
        { value: "transplant", label: "Organ transplant", set: { thymicCheckpointHistory: ["transplant"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "How does the pathology report affect which study results apply to me?",
      "If surgery removed the tumour, what is the risk of it coming back and how might radiotherapy change that?",
      "How would my team check for immune reactions affecting my heart, muscles or breathing?",
    ],
    notes: [
      "The radiotherapy study covered only completely removed stage II or III thymoma. People who received radiotherapy differed from those who had surgery alone.",
      "The pembrolizumab study in carcinoma excluded people with a history of autoimmune disease. Bring any history of myasthenia gravis to the team's attention.",
    ],
    links: [{ label: "Thymoma", href: "/cancers/thymoma/" }, { label: "Thymic carcinoma", href: "/cancers/thymic-carcinoma/" }],
    asOf: "2026-12-12",
  },
  "vulvar-cancer-decision": {
    cancerId: "vulvar",
    entityIds: ["vulvar", "hpv-associated-vulvar-cancer", "hpv-independent-vulvar-cancer"],
    title: "Vulvar squamous cell cancer treatment evidence",
    short: "Squamous cell cancer of the vulva, from groin staging to advanced disease",
    lede: `Start with the cell type on the pathology report and where things stand now. Several of these studies had no control group, so their response rates cannot rank treatments. ${LEDE_END}`,
    icon: "layers",
    guideline: model("vulvar-cancer", "vulvar-cancer-decision"),
    questions: [
      { id: "histology", label: "What cell type did the pathology team find?", icon: "shape", options: [
        { value: "squamous", label: "Squamous cell carcinoma", set: { vulvarHistology: ["squamous"] } },
        { value: "other", label: "Something else, such as melanoma or a gland cancer", set: { vulvarHistology: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "setting", label: "Which situation fits now?", icon: "clock", options: [
        { value: "early", label: "Early cancer, planning how to check the groin lymph nodes", set: { vulvarSetting: ["early-groin-staging"] } },
        { value: "nodes", label: "Groin lymph nodes held cancer after they were removed", set: { vulvarSetting: ["node-positive-after-groin-surgery"] } },
        { value: "advanced", label: "A tumour too advanced to remove without major surgery", set: { vulvarSetting: ["locally-advanced-unresectable"] } },
        { value: "spread", label: "Cancer that has come back or spread", set: { vulvarSetting: ["recurrent-or-metastatic"] } },
        { value: "other", label: "Another situation", set: { vulvarSetting: ["other"] } },
        NOT_KNOWN,
      ] },
      { id: "early-tumour", label: "For early cancer: is there one tumour under 4 cm, with no suspicious groin nodes on examination or scans?", icon: "shape", options: [
        { value: "yes", label: "Yes, both", set: { vulvarEarlyTumour: ["unifocal-under-4cm-nodes-clear"] } },
        { value: "no", label: "No", set: { vulvarEarlyTumour: ["other"] } },
        NOT_APPLICABLE,
      ] },
      { id: "sentinel", label: "What did a sentinel node biopsy show, if one was done?", icon: "layers", options: [
        { value: "not-done", label: "Not done yet", set: { vulvarSentinelNode: ["not-done"] } },
        { value: "negative", label: "No cancer in the sentinel node", set: { vulvarSentinelNode: ["negative"] } },
        { value: "micro", label: "A deposit of 2 mm or less", set: { vulvarSentinelNode: ["micrometastasis"] } },
        { value: "macro", label: "A deposit over 2 mm", set: { vulvarSentinelNode: ["macrometastasis"] } },
        NOT_APPLICABLE,
      ] },
      { id: "prior", label: "Have you already had drug treatment for this cancer?", icon: "bag", options: [
        { value: "yes", label: "Yes", set: { vulvarPriorDrugTreatment: ["previous-drug-treatment"] } },
        { value: "no", label: "No", set: { vulvarPriorDrugTreatment: ["none"] } },
        NOT_KNOWN,
      ] },
    ],
    unasked: [],
    toolQuestions: [
      "What type of vulvar cancer do I have, and what stage is it?",
      "Is a sentinel node biopsy suitable for me, and what would each result mean for my groin treatment?",
      "How might radiotherapy and drug treatment affect my skin, bowel, bladder, sex life and leg swelling?",
    ],
    notes: [
      "This aid covers squamous cell carcinoma of the vulva. It does not cover vaginal cancer, vulvar melanoma or Bartholin gland tumours.",
      "The randomised radiotherapy trial compared radiotherapy with removal of the pelvic nodes, not with no further treatment.",
      "Several drug and chemoradiation studies were small or had no comparison group.",
    ],
    links: [{ label: "Vulvar cancer", href: "/cancers/vulvar/" }],
    asOf: "2026-12-12",
  },
};

const CONFIGS: Record<string, CompileConfig> = { ...INLINE_CONFIGS, ...COMPILED_TOOL_CONFIGS };
for (const id of Object.keys(COMPILED_TOOL_CONFIGS)) if (INLINE_CONFIGS[id]) throw new Error(`${id} is configured twice`);

// Both the index and the compiled page read this introduction. Preserve each
// aid's scope and make the educational purpose explicit on both surfaces.
for (const [id, config] of Object.entries(CONFIGS)) {
  if (/not advice/i.test(config.lede)) continue;
  const notice = /educational aid/i.test(config.lede) ? "It is not advice." : LEDE_END;
  CONFIGS[id] = { ...config, lede: `${config.lede} ${notice}` };
}

/** The model ids compiled into aids, in the order the tools index lists them. */
export const COMPILED_MODEL_IDS = Object.keys(CONFIGS);

/** The config each compiled aid was built from, for tests: by decision-model id, or by the tool id it is served under. */
export const compiledToolConfig = (id: string): CompileConfig | undefined => CONFIGS[id] ?? Object.values(CONFIGS).find(c => c.toolId === id);

function compile(id: string): DecisionTool {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`No decision model ${id}`);
  const config = CONFIGS[id];
  // An aid that reads several models (`config.models`) finds them among the slices' models.
  const t = compileDecisionModelToTool(argumentGraph(), m, config, decisionModels);
  // A card quotes full source sentences (>20 characters, src/lib/decision-tools.test.ts), not a short registry bullet
  // cited only to anchor an eligibility threshold when full-sentence trial quotes already stand on the card. A card
  // spec that names its quotes is exempt: it quotes a guideline's list line by line ("Asian ethnicity" is one of the
  // four risk factors), and dropping a line would drop a criterion.
  const specQuoted = new Set((config.cards ?? []).filter(s => s.quotes).map(s => s.id));
  const cards = t.cards.map(c => {
    if (specQuoted.has(c.id)) return c;
    const full = c.quotes.filter(q => q.text.trim().length > 20);
    return full.length && full.length !== c.quotes.length ? { ...c, quotes: full } : c;
  });
  const sources = new Map<string, ToolSource>([[t.guideline.url, t.guideline]]);
  for (const s of config.sources ?? []) if (!sources.has(s.url)) sources.set(s.url, s);
  for (const c of cards) for (const q of c.quotes) if (!sources.has(q.source.url)) sources.set(q.source.url, q.source);
  return { ...t, cards, sources: [...sources.values()] };
}

/**
 * The compiled aids. Fields that do not need the graph are read from the config; `cards`, `sources`, `decide` and
 * `compiled` compile the model on first use, so a page that only lists or links the aids never builds the graph.
 * Those fields are exactly what the compiled tool holds: its id is the config's `toolId` when it replaces a
 * hand-written aid (so /tools/<id>/ keeps its address), and its inputs carry each question's "not known" answer and
 * each high-risk answer (`toolInputs`), which the safety audit reads.
 */
export const COMPILED_DECISION_TOOLS: DecisionTool[] = COMPILED_MODEL_IDS.map((id) => {
  const c = CONFIGS[id];
  let built: DecisionTool | undefined;
  const get = () => (built ??= compile(id));
  const tool = {
    id: c.toolId ?? id, cancerId: c.cancerId, entityIds: c.entityIds, title: c.title, short: c.short, lede: c.lede, icon: c.icon, guideline: c.guideline,
    inputs: toolInputs(c.questions),
    questions: c.toolQuestions, notes: c.notes, links: c.links, asOf: c.asOf,
    decide: (a: Record<string, string>) => get().decide(a),
  } as DecisionTool;
  Object.defineProperties(tool, {
    cards: { enumerable: true, get: (): ToolCard[] => get().cards },
    sources: { enumerable: true, get: (): ToolSource[] => get().sources },
    compiled: { enumerable: true, get: () => get().compiled },
  });
  return tool;
});
