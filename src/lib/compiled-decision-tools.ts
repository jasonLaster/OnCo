import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { DecisionTool, ToolCard, ToolSource } from "@/lib/decision-tool-core";
import { compileDecisionModelToTool, type CompileConfig, type CompiledAnswer } from "@/lib/reasoning/decision-compiler";

/**
 * DECISION AIDS COMPILED FROM THE ARGUMENT GRAPH.
 *
 * Each entry below words the questions for one decision model in src/data/reasoning; everything else on the aid comes
 * from the model and the graph: the cards are the model's options, their quotes are the cited papers' own sentences,
 * and which cards show is the model's eligibility rule (src/lib/reasoning/decision-compiler.ts). When a slice adds an
 * option on a new dimension, compiling fails until a question here asks for it or names it as left to the team.
 *
 * Server-only: this module reaches the graph. The interactive view gets the compiled tool as JSON.
 */

const ASOF = "2026-12-11";
const REPO = "https://github.com/judegomila/OnCo/blob/main/src/data/reasoning";
const model = (slice: string, id: string): ToolSource => ({ label: `OnCo decision model ${id}, compiled from the argument graph (src/data/reasoning/${slice}/decision.ts)`, url: `${REPO}/${slice}/decision.ts` });
const NOT_KNOWN: CompiledAnswer = { value: "unknown", label: "Not known yet", hint: "Options that turn on this answer show as depending on it." };
const LEDE_END = "Educational aid to prepare for a conversation with your team, not advice.";

const CONFIGS: Record<string, CompileConfig> = {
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
    title: "First-line treatment for stage IV non-small-cell lung cancer by EGFR, ALK, PD-L1 and histology",
    short: "Stage IV NSCLC first line",
    lede: `For stage IV non-small-cell lung cancer before any treatment: the first-line options trials studied by EGFR or ALK result, PD-L1 and histology, each with the trial results quoted and how certain the evidence is. Compiled from OnCo's argument graph. ${LEDE_END}`,
    icon: "compass",
    guideline: model("metastatic-nsclc", "metastatic-nsclc-1l-decision"),
    questions: [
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
      "A matching card means the trial studied people like you; it does not establish licensing, funding or whether you can tolerate the regimen.",
      "Options for EGFR and ALK were each compared with an older drug, so their survival figures cannot be ranked against each other.",
    ],
    links: [
      { label: "Non-small-cell lung cancer", href: "/cancers/nsclc/" },
      { label: "NSCLC decisions", href: "/cancers/nsclc/decisions/" },
      { label: "Osimertinib", href: "/drugs/osimertinib/" },
      { label: "Pembrolizumab", href: "/drugs/pembrolizumab/" },
    ],
    asOf: ASOF,
  },
};

/** The model ids compiled into aids, in the order the tools index lists them. */
export const COMPILED_MODEL_IDS = Object.keys(CONFIGS);

/** The config each compiled aid was built from, for tests. */
export const compiledToolConfig = (id: string): CompileConfig | undefined => CONFIGS[id];

function compile(id: string): DecisionTool {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`No decision model ${id}`);
  return compileDecisionModelToTool(argumentGraph(), m, CONFIGS[id]);
}

/**
 * The compiled aids. Fields that do not need the graph are read from the config; `cards`, `sources`, `decide` and
 * `compiled` compile the model on first use, so a page that only lists or links the aids never builds the graph.
 */
export const COMPILED_DECISION_TOOLS: DecisionTool[] = COMPILED_MODEL_IDS.map((id) => {
  const c = CONFIGS[id];
  let built: DecisionTool | undefined;
  const get = () => (built ??= compile(id));
  const tool = {
    id, cancerId: c.cancerId, entityIds: c.entityIds, title: c.title, short: c.short, lede: c.lede, icon: c.icon, guideline: c.guideline,
    inputs: c.questions.map((q) => ({ id: q.id, label: q.label, hint: q.hint, icon: q.icon, options: q.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint })) })),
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
