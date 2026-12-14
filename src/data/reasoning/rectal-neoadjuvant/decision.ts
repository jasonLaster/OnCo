import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { ADJUVANT, AFTER_CRT, COMPLETE, DMMR, EARLY, LOCAL, PRODIGE, PROSPECT, RAPIDO, RECTUM } from "./situations";

const argument = (claim: string, summary: string) => ({ claim, summary });
// The offer uses the stage at surgery. Both options deliberately leave the clinical stage before treatment open.
const stageAtResection = { record: "nice-ng151-2021-12", branch: 0, dimension: "clinicalStage" as const, option: "any" as const, detected: ["III"] };
const strategies: DecisionOptionInput[] = [
  {
    id: "rectal-standard", label: "Preoperative radiation or chemoradiotherapy, then surgery if resectable", appliesTo: LOCAL,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }],
    // Concurrent drugs only for chemoradiotherapy. See the RAPIDO and PROSPECT comparators in bindings.ts.
    coAdministered: [["capecitabine"], ["fluorouracil"]],
    argumentsFor: [argument("rectal-preoperative-offer", "NICE describes the conventional local treatment options.")],
    argumentsAgainst: [argument("rectal-rapido-failure", "In MRI high-risk disease, the short-course sequence reduced the composite failure rate.")],
  },
  {
    id: "rectal-short-course", label: "Short-course radiation, then CAPOX or FOLFOX before surgery", appliesTo: RAPIDO,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }, "capox", "folfox"],
    argumentsFor: [argument("rectal-rapido-failure", "Fewer disease-related failures with this sequence in RAPIDO.")],
    argumentsAgainst: [
      argument("ossafe-rapido-regimen-os", "RAPIDO found no clear difference in overall survival between the two treatment sequences."),
      argument("rectal-rapido-safety", "Severe diarrhoea was more frequent before surgery."),
      argument("rectal-rapido-lrf", "Overall locoregional failure was numerically higher."),
      argument("rectal-rapido-recurrence", "Pelvic recurrence was more frequent in the restricted analysis."),
    ],
    uncertainties: ["rectal-no-rapido-vs-prodige"],
  },
  {
    id: "rectal-induction", label: "Induction mFOLFIRINOX, chemoradiotherapy, surgery and adjuvant chemotherapy", appliesTo: PRODIGE,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }, "folfirinox"],
    argumentsFor: [
      argument("rectal-prodige-dfs", "Disease-free survival favoured induction with shorter postoperative treatment."),
      argument("rectal-prodige-os", "The longer follow-up also favoured induction for overall survival."),
    ],
    argumentsAgainst: [argument("rectal-prodige-safety", "Serious adverse events were numerically more frequent across treatment.")],
    uncertainties: ["rectal-no-rapido-vs-prodige"],
  },
  {
    id: "rectal-opra-induction", label: "FOLFOX or CAPOX before chemoradiotherapy, then reassess", appliesTo: LOCAL,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }, "folfox", "capox"],
    argumentsFor: [argument("rectal-opra-dfs", "OPRA found similar disease-free survival estimates with either order.")],
    argumentsAgainst: [
      argument("rectal-opra-preservation", "Fewer patients avoided rectal excision than with consolidation."),
      argument("rectal-opra-safety", "Grade 3 or worse side effects affected 41% with induction and 34% with consolidation. OPRA did not establish a difference."),
    ],
  },
  {
    id: "rectal-consolidation", label: "Chemoradiotherapy, then consolidation FOLFOX or CAPOX and reassessment", appliesTo: LOCAL,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }, "folfox", "capox"],
    argumentsFor: [argument("rectal-opra-preservation", "More patients avoided total mesorectal excision in OPRA.")],
    argumentsAgainst: [
      argument("rectal-opra-dfs", "The preservation advantage did not establish a survival advantage."),
      argument("rectal-opra-safety", "Grade 3 or worse side effects affected 34% with consolidation and 41% with induction. OPRA did not establish a difference."),
    ],
  },
  {
    id: "rectal-selective", label: "FOLFOX with chemoradiotherapy for inadequate shrinkage or intolerance before surgery", appliesTo: PROSPECT,
    intervention: [{ kind: "radiotherapy", id: "pelvic-radiotherapy" }, "folfox"],
    argumentsFor: [argument("rectal-prospect-dfs", "The upper confidence limit met the noninferiority criterion in selected surgical candidates.")],
    argumentsAgainst: [argument("rectal-prospect-radiation", "Some patients still received chemoradiotherapy before or after surgery.")],
  },
  {
    id: "rectal-dostarlimab", label: "Dostarlimab for deficient mismatch repair, then reassessment", appliesTo: DMMR,
    intervention: ["dostarlimab"],
    argumentsFor: [
      argument("rectal-dmmr-response", "All rectal cohort completers had a clinical complete response and chose observation."),
      argument("rectal-dmmr-sustained", "The update documents responses lasting at least a year after treatment."),
    ],
    uncertainties: ["rectal-no-dostarlimab-vs-crt"],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "rectal-neoadjuvant-decision", title: "Rectal cancer treatment before surgery, organ preservation and postoperative choices",
  situation: RECTUM,
  options: [
    // Each strategy represents a complete initial pathway. Later restaging and adjuvant decisions are separate.
    ...strategies.map(option => ({ ...option, conflictsWith: strategies.filter(other => other !== option).map(other => other.id) })),
    {
      id: "rectal-surveillance", label: "Discuss watch and wait with close follow-up after complete clinical and radiological response",
      appliesTo: COMPLETE,
      argumentsFor: [argument("rectal-defer-surgery", "Discuss the option, trial participation and registry follow-up with the team.")],
      argumentsAgainst: [argument("rectal-opra-regrowth", "Regrowth occurred during observation in OPRA, which also included near-complete responses.")],
    },
    {
      id: "rectal-adjuvant", label: "Discuss CAPOX and alternatives after resection of stage III disease", appliesTo: ADJUVANT,
      intervention: ["capox"],
      argumentsFor: [{ claim: "rectal-adjuvant-offer", scopeNote: stageAtResection,
        summary: "NICE uses stage III on the surgical pathology report after short-course radiotherapy or no preoperative treatment. The stage before treatment alone cannot establish this." }],
    },
    {
      id: "rectal-after-crt", label: "Individual review of postoperative chemotherapy after long-course chemoradiotherapy", appliesTo: AFTER_CRT,
      // RAPIDO standard arm (PMID 33301740): cytotoxics in optional postoperative CAPOX or FOLFOX.
      // This is separate from the NICE offer after short-course radiation or no preoperative treatment.
      coAdministered: [["capecitabine", "oxaliplatin"], ["fluorouracil", "oxaliplatin"]],
      argumentsFor: [{ claim: "rectal-after-crt-boundary", scopeNote: stageAtResection,
        summary: "Even with stage III on the surgical pathology report, the NICE offer does not cover long-course chemoradiotherapy before surgery. Discuss the next step individually." }],
    },
    {
      id: "rectal-early", label: "Shared choice of local excision, endoscopic dissection or total mesorectal excision", appliesTo: EARLY,
      argumentsFor: [argument("rectal-early-options", "Discuss the implications of each procedure for early node-negative disease.")],
    },
  ],
}];
