import { AUDITED_DECISION_TOOLS, enumerateAnswers, isComplete, type Answers, type DecisionTool } from "@/lib/decision-tools";
import { decisionModels } from "@/data/reasoning";
import { evaluateDecision, type DecisionModel, type OptionEvaluation } from "./decision";
import type { ArgumentGraph } from "./argument";
import { SituationSchema, type Dimension, type Situation } from "./situation";

/**
 * DECISION-TOOL DIFFERENTIAL (Eval v3, probe 11: `decide-vs-model-differential`).
 *
 * Every decision tool in `src/data/decision-tools/` routes a complete set of answers to cards with a hand-written
 * `decide()`. Every pilot slice in `src/data/reasoning/` holds the same decision as data: options scoped to a typed
 * `Situation`, with `evaluateDecision` saying which options apply, which are ruled out and which turn on a dimension
 * nobody has stated. The two were written independently, so a disagreement between them is a candidate defect in one
 * or the other. This module finds those disagreements mechanically instead of by reading.
 *
 * For each tool it enumerates every answer vector the page can produce, maps the vector to a `Situation` (the adapter
 * for that tool), runs both sides, and compares them card by card through an explicit card-to-option map:
 *
 *   shown-ineligible                 the tool shows a card whose options are every one ruled out for this patient
 *   shown-undetermined-as-eligible   the tool shows a definitive recommendation while the model says the answer
 *                                    turns on a dimension the patient has not stated (the dimensions are reported)
 *   contradictory-cards              the tool shows two single-option cards whose options the model declares
 *                                    `conflictsWith` each other
 *   omitted-eligible                 an option applies, and the tool shows none of the cards that carry it
 *
 * What this is not: a verdict. A mismatch means the tool and the model disagree, and which of them is wrong is a
 * clinical question that a person answers by reading the cited source. The adapters therefore state every assumption
 * they make (`assumptions`) and keep the card-to-option maps tight: a card is mapped to an option only where the card
 * IS the tool's statement of that option. Informational companions (a schedule, a link to a service, a "whatever you
 * choose" note) are left unmapped, and the report says how much of each tool and model the map covers.
 */

export type MismatchKind = "shown-ineligible" | "shown-undetermined-as-eligible" | "contradictory-cards" | "omitted-eligible";
export const MISMATCH_KINDS: readonly MismatchKind[] = ["shown-ineligible", "shown-undetermined-as-eligible", "contradictory-cards", "omitted-eligible"];

export type ToolAdaptation = {
  /** The decision model the answers are evaluated against. */
  modelId: string;
  /** The patient the answers describe. A dimension the answers do not fix is left open. */
  situation: Situation;
  /** Each card the tool can show, to the option(s) of the model that the card states. Absent or empty: not compared. */
  cardToOptionMap: Record<string, string[]>;
  /**
   * A card that speaks of a later point in care (chemotherapy "after the second operation") is evaluated for the
   * patient as they will be then: these dimensions replace the patient's own for that card's options only.
   */
  cardContext?: Record<string, Partial<Situation>>;
};

export type ToolAdapter = {
  toolId: string;
  /** What the adapter fixes that the tool's own questions do not ask, each tied to what the tool says. */
  assumptions: string[];
  /** Cards that state a recommendation or an end to follow-up, as opposed to a discussion point or context. */
  definitiveCards: string[];
  adapt: (answers: Answers) => ToolAdaptation;
};

export type ToolMismatch = {
  toolId: string;
  kind: MismatchKind;
  /** For `contradictory-cards`, the two card ids joined by " + ". */
  cardId: string;
  /** The options the card is mapped to (for `contradictory-cards`, the two options joined by " x "). */
  optionId: string;
  optionIds: string[];
  modelId: string;
  /** The first of `witnesses`: the smallest deviation from the first option of every question. */
  witness: Answers;
  /**
   * Minimal witnesses: vectors showing this mismatch from which no answer can be reset to the first option of its
   * question and still show it. One per distinct way of showing it, grouped by the dimensions that block (an
   * ineligible card) or would decide (an undetermined one), so two independent causes are never collapsed into one.
   */
  witnesses: MismatchWitness[];
  /** For each question, the values it takes across every vector that shows it. A question that takes all of its values is omitted. */
  trigger: Record<string, string[]>;
  /** Vectors showing this mismatch, of `vectors` tested. */
  count: number;
  vectors: number;
  /** Dimensions that would decide an undetermined card. */
  missingDimensions: Dimension[];
  detail: string;
};

export type MismatchWitness = {
  answers: Answers;
  /** The dimensions that rule the card out (shown-ineligible) or would decide it (shown-undetermined-as-eligible). */
  blocking: Dimension[];
  /** Vectors that show this mismatch for the same blocking dimensions. */
  count: number;
  detail: string;
};

export type ToolDiffReport = {
  toolId: string;
  modelIds: string[];
  assumptions: string[];
  vectors: number;
  /** Vectors showing at least one mismatch. */
  vectorsWithMismatch: number;
  /** Mismatch instances before deduplication, by kind. */
  raw: Record<MismatchKind, number>;
  /** Deduplicated by (tool, kind, card, option). */
  mismatches: ToolMismatch[];
  byKind: Record<MismatchKind, number>;
  coverage: { cards: number; cardsMapped: number; options: number; optionsMapped: number; unmappedCards: string[]; unmappedOptions: string[] };
};

const emptyKinds = (): Record<MismatchKind, number> => ({ "shown-ineligible": 0, "shown-undetermined-as-eligible": 0, "contradictory-cards": 0, "omitted-eligible": 0 });

/** Every complete set of answers the tool's page can produce, in question order; each is checked complete. */
export function enumerateToolAnswers(tool: DecisionTool): Answers[] {
  const all = enumerateAnswers(tool);
  for (const a of all) if (!isComplete(tool, a)) throw new Error(`${tool.id}: enumerated an incomplete answer set ${JSON.stringify(a)}`);
  return all;
}

// ---------------------------------------------------------------------------------------------------------------------
// Adapters

type Dims = Partial<Omit<Situation, "cancer">>;
const sit = (cancer: string, dims: Dims): Situation => SituationSchema.parse({ cancer, ...Object.fromEntries(Object.entries(dims).filter(([, v]) => v !== undefined)) });
const pick = <T>(v: string, table: Record<string, T>): T => {
  if (!(v in table)) throw new Error(`adapter has no mapping for answer "${v}"`);
  return table[v]!;
};

const tnbc: ToolAdapter = {
  toolId: "tnbc-after-chemotherapy",
  assumptions: [
    "clinicalStage II-III: the tool's scope, quoted from the TNBC row it implements (\"Stage II-III\")",
    "phase post-neoadjuvant: every answer describes the pathology report at surgery after chemotherapy",
    "germline BRCA 'not tested or awaited' leaves the dimension open",
    "neoadjuvant immunotherapy is read from the pembrolizumab answer; the model scopes capecitabine and olaparib to residual disease with or without it, as CREATE-X and OlympiA enrolled before it was standard",
  ],
  definitiveCards: ["olaparib", "capecitabine"],
  adapt: a => ({
    modelId: "tnbc-residual-adjuvant-decision",
    situation: sit("breast-cancer", {
      receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["post-neoadjuvant"],
      pathologicResponse: pick(a.response!, { pcr: ["pcr"], rcb1: ["rcb-i"], rcb23: ["rcb-ii", "rcb-iii"], unknown: ["residual-class-not-stated"] }),
      neoadjuvantImmunotherapy: a.pembro === "yes" ? ["given"] : ["not-given"],
      germlineBrca: pick(a.brca!, { variant: ["pathogenic-variant"], none: ["no-variant"], "not-tested": undefined as never }),
    }),
    // "olaparib" states olaparib and asks whether capecitabine would be used as well or instead (its meaning says the two
    // were not tested together and to ask which the team proposes), so it carries both: a BRCA carrier with residual
    // disease is within CREATE-X's population too. "get-tested" says the germline result decides between the two, so
    // with residual disease it carries both while the result is awaited; after a complete response it states neither.
    // "pembro-continues" says pembrolizumab continues whatever the pathology showed, as KEYNOTE-522 continued it: the
    // model holds that as two options, one after a complete response and one with residual disease.
    cardToOptionMap: {
      olaparib: ["opt-tnbc-adjuvant-olaparib", "opt-tnbc-adjuvant-capecitabine"],
      capecitabine: ["opt-tnbc-adjuvant-capecitabine"],
      "get-tested": a.response === "pcr" ? [] : ["opt-tnbc-adjuvant-olaparib", "opt-tnbc-adjuvant-capecitabine"],
      "pembro-continues": a.response === "pcr" ? ["opt-tnbc-pcr-continue-adjuvant-pembrolizumab"] : ["opt-tnbc-adjuvant-pembrolizumab"],
    },
  }),
};

const LUNG_STAGE: Record<string, Situation["lungStage"]> = {
  "stage1-2a": ["IA", "IB", "II"], "stage2b-3-operable": ["II", "IIIA", "IIIB"], "stage3-unresectable": ["IIIA", "IIIB"],
};
const lung: ToolAdapter = {
  toolId: "lung-early-stage",
  assumptions: [
    "driver alteration, PD-L1, staging edition and prior chemotherapy are not asked, so they stay open",
    "phase is neoadjuvant or adjuvant only for stage 2b-3 disease in someone open to an operation",
  ],
  definitiveCards: [],
  adapt: a => ({
    modelId: "nsclc-resected-adjuvant-decision",
    situation: sit("nsclc", {
      lungStage: pick(a.stage!, LUNG_STAGE as Record<string, string[]>) as Situation["lungStage"],
      phase: a.stage === "stage2b-3-operable" && a.surgery !== "decline" ? ["neoadjuvant", "adjuvant-after-primary-surgery"] : undefined,
    }),
    // The card names nivolumab and durvalumab before surgery, postoperative systemic therapy (the cisplatin option) and
    // the EGFR and ALK tablets. Surgery-versus-radiotherapy cards have no counterpart in this drug-sequencing model.
    cardToOptionMap: {
      "perioperative-treatment": ["opt-nsclc-nivolumab", "opt-nsclc-durvalumab", "opt-nsclc-cisplatin", "opt-nsclc-osimertinib", "opt-nsclc-alectinib"],
    },
  }),
};

const colorectal: ToolAdapter = {
  toolId: "colorectal-adjuvant-chemotherapy",
  assumptions: [
    "colon: phase adjuvant-after-primary-surgery; the tool asks neither mismatch repair status nor the T4/N2 risk group, so both stay open",
    "rectum, stage 1: phase neoadjuvant (the choice is between operations); stages 2 and 3: after primary surgery, or after neoadjuvant treatment when long-course chemoradiotherapy was given",
    "the preoperative-treatment answer is read for the rectum only, as the tool's own hint says",
  ],
  // "colon-stage3-capox" is not definitive. Its title says stage 3 colon treatment "depends on the pathology and fitness
  // for oxaliplatin", its tone is discuss, and its meaning asks for the T and N categories and mismatch repair before the
  // proficient-repair row applies: exactly the two dimensions (stageIIIRiskGroup, mismatchRepair) on which the IDEA
  // options turn and which the tool does not ask. A whole-stage-III NICE option would have closed the difference on
  // paper, but it ranks a regimen before mismatch repair is known, which the tumour-board vignette
  // colon-stage-iii-mmr-unknown and the open defeater colon-stage3-card-omits-dmmr-atomic both reject, and it gives
  // short CAPOX to T4 or N2 disease (eval-real-world-multicancer M5). eval-v4-tool-safety.test.ts holds the wording.
  definitiveCards: ["rectal-stage3-capox", "rectal-after-chemoradiotherapy"],
  adapt: (a): ToolAdaptation => {
    const stage = pick(a.stage!, { stage1: ["I"], stage2: ["II"], stage3: ["III"] }) as Situation["clinicalStage"];
    if (a.site === "colon") {
      return {
        modelId: "colon-adjuvant-decision",
        situation: sit("colorectal", { primarySite: ["colon"], clinicalStage: stage, phase: ["adjuvant-after-primary-surgery"] }),
        cardToOptionMap: {
          "colon-stage3-capox": ["opt-colon-capox-3m", "opt-colon-doublet-6m"],
          "no-oxaliplatin": ["opt-colon-fluoropyrimidine"],
        },
      };
    }
    const crt = a.preop === "chemoradiotherapy";
    return {
      modelId: "rectal-neoadjuvant-decision",
      situation: sit("colorectal", {
        primarySite: ["rectum"], clinicalStage: stage,
        phase: a.stage === "stage1" ? ["neoadjuvant"] : crt ? ["post-neoadjuvant"] : ["adjuvant-after-primary-surgery"],
        rectalStageIIIPreop: a.stage === "stage3" ? (crt ? ["long-course-crt"] : ["none", "short-course-rt-alone"]) : undefined,
      }),
      cardToOptionMap: {
        "stage1-rectal": ["rectal-early"],
        "rectal-stage3-capox": ["rectal-adjuvant"],
        "rectal-after-chemoradiotherapy": ["rectal-after-crt"],
      },
    };
  },
};

const breast: ToolAdapter = {
  toolId: "breast-surgery-choice",
  assumptions: [
    "procedure planning for the surgical cards; the radiotherapy cards are evaluated as the patient will be after conservation (or mastectomy when more than one area is involved)",
    "'one area, large relative to the breast' leaves conservation-with-radiotherapy open: that is the tool's own 'genuine choice'",
    "a 'yes' to the NG101 low-risk definition fixes node-negative, ER-positive HER2-negative, grade 1 to 2, as that definition states; 'no, or not sure' leaves the omission test open",
    "radiotherapy not possible: whole-breast irradiation is not mapped, but the omission discussion still is, because a person who meets the low-risk definition needs no radiotherapy after conservation",
  ],
  definitiveCards: ["bcs-first", "mastectomy-indicated", "axilla-clearance"],
  adapt: a => {
    const cannotRt = a.radiotherapy === "cannot";
    const lowRisk = a.lowrisk === "yes";
    const conservable = a.extent !== "multiple";
    return {
      modelId: "breast-surgery-decision",
      situation: sit("breast-cancer", {
        breastProcedure: ["planning"],
        conservationWithRt: a.extent === "multiple" || cannotRt ? ["unsuitable"] : a.extent === "small-relative" ? ["feasible"] : undefined,
        axillaryFinding: pick(a.nodes!, { normal: ["clinically-negative"], "biopsy-positive": ["needle-positive"], unknown: undefined as never }),
      }),
      cardContext: {
        "radiotherapy-omission": {
          breastProcedure: conservable ? ["conservation"] : ["mastectomy"],
          ...(lowRisk ? { breastRtOmission: ["meets-ng101"], axillaryNodes: ["none"], receptorStatus: ["hr-positive-her2-negative"], histologicGrade: ["1", "2"] } : {}),
        },
        "radiotherapy-after-bcs": { breastProcedure: ["conservation"] },
        "radiotherapy-after-mastectomy": { breastProcedure: ["mastectomy"], phase: ["adjuvant-after-primary-surgery"] },
      },
      cardToOptionMap: {
        "bcs-first": ["conserve-rt", "mastectomy"],
        "bcs-or-mastectomy-by-size": ["conserve-rt", "mastectomy"],
        "mastectomy-indicated": ["mastectomy"],
        "axilla-sentinel": ["sentinel"],
        "axilla-clearance": ["clearance"],
        "reconstruction-offer": ["reconstruction"],
        "reconstruction-declined": ["reconstruction"],
        "reconstruction-undecided": ["reconstruction"],
        "reconstruction-after-conserving": ["reconstruction"],
        // Conservation is only on the table for one area; whole-breast irradiation only if radiotherapy is possible.
        "radiotherapy-omission": !conservable ? [] : cannotRt ? ["omit-breast"] : ["omit-breast", "whole-breast"],
        "radiotherapy-after-bcs": !conservable || cannotRt ? [] : ["whole-breast"],
        "radiotherapy-after-mastectomy": ["pmrt", "omit-pmrt"],
      },
    };
  },
};

const bcc: ToolAdapter = {
  toolId: "bcc-low-risk-treatment",
  assumptions: [
    "bccRisk is high for an infiltrative or morphoeic subtype, for the H-zone, and for immunosuppression (the tool's own card says immunosuppression 'changes this whole conversation'); low only for trunk or limb, superficial or nodular, not immunosuppressed; open for other face and scalp sites",
    "priority 'the highest chance of being rid of it' is read as suitable and accepting excision; 'avoiding an operation' as unsuitable or declined; the other two leave excision open",
    "primary or recurrent is not asked, so it stays open",
    "'surgery-highest' and the follow-up, cosmetic and time cards are context, not options, and stay unmapped",
    "'cure-priority' is not a definitive card: an option scoped by two branches that together cover bccRisk (low, high) is undetermined, never applies, for a patient who leaves bccRisk open, which is an engine limit rather than a tool fault",
  ],
  definitiveCards: ["high-risk-surgery"],
  adapt: a => {
    const high = a.subtype === "highrisk" || a.site === "hzone" || a.immune === "yes";
    const low = !high && a.site === "lowrisk";
    return {
      modelId: "bcc-treatment-decision",
      situation: sit("basal-cell-carcinoma", {
        bccRisk: high ? ["high"] : low ? ["low"] : undefined,
        bccSubtype: pick(a.subtype!, { superficial: ["superficial"], nodular: ["nodular"], highrisk: ["other"] }),
        bccSite: pick(a.site!, { lowrisk: ["elsewhere"], face: ["face", "other-head-neck"], hzone: ["face", "other-head-neck"] }),
        bccExcision: a.priority === "cure" ? ["suitable-and-accepted"] : a.priority === "avoid" ? ["unsuitable-or-declined"] : undefined,
      }),
      cardToOptionMap: {
        "high-risk-surgery": ["bcc-excision", "bcc-mohs"],
        "mohs-site": ["bcc-mohs"],
        "mohs-day": ["bcc-mohs"],
        "cure-priority": ["bcc-excision", "bcc-mohs"],
        "superficial-choice": ["bcc-imiquimod", "bcc-fluorouracil", "bcc-pdt"],
        "cream-what-it-costs": ["bcc-imiquimod", "bcc-fluorouracil", "bcc-pdt"],
        "nodular-not-superficial": ["bcc-nodular-imiquimod"],
        "no-treatment": ["bcc-watch"],
      },
    };
  },
};

const prostate: ToolAdapter = {
  toolId: "prostate-localised",
  assumptions: ["the questions about what to protect (continence, sex, progression) have no counterpart in the model and are not read"],
  definitiveCards: ["cpg4-5-no-surveillance", "not-suitable-watchful-waiting"],
  adapt: a => ({
    modelId: "prostate-localised-decision",
    situation: sit("prostate", {
      prostateCpg: pick(a.risk!, { cpg1: ["1"], cpg2: ["2"], cpg3: ["3"], "cpg4-5": ["4", "5"], unknown: undefined as never }),
      radicalTreatment: pick(a.radical!, { considering: ["considering"], "prefer-avoid": ["prefer-avoid"], "not-suitable": ["not-suitable"] }),
    }),
    // The CPG cards quote NICE's choice for the group, including the alternatives named in the same recommendation.
    cardToOptionMap: {
      "cpg1-active-surveillance": ["opt-prostate-surveillance", "opt-prostate-surgery", "opt-prostate-ebrt"],
      "cpg2-three-way-choice": ["opt-prostate-surveillance", "opt-prostate-surgery", "opt-prostate-ebrt-adt"],
      "cpg3-radical-first": ["opt-prostate-surgery", "opt-prostate-ebrt-adt", "opt-prostate-surveillance"],
      "cpg4-5-no-surveillance": ["opt-prostate-surgery", "opt-prostate-ebrt-high", "opt-prostate-ebrt-extended"],
      "not-suitable-watchful-waiting": ["opt-prostate-waiting"],
      "adt-with-radiotherapy": ["opt-prostate-ebrt-adt", "opt-prostate-ebrt-high", "opt-prostate-ebrt-extended"],
    },
  }),
};

const pancreatic: ToolAdapter = {
  toolId: "pancreatic-first-treatment",
  assumptions: [
    "performance status 0-1 is fixed only for the 'well' answer, which the tool defines that way; the other two fitness answers leave it open",
    "phase: neoadjuvant for resectable and borderline disease (the first treatment), metastatic-first-line for metastatic; locally advanced leaves it open",
    "'chemotherapy after the operation' is evaluated as the patient will be after surgery, and only where an operation is on the table (resectable or borderline, and well or less well)",
    "'metastatic-fit' states gemcitabine with nab-paclitaxel as well as FOLFIRINOX: it quotes the OnCo row that lists both and its meaning names nab-paclitaxel as an alternative to ask about, as the prostate CPG cards carry the alternatives their recommendation names",
  ],
  definitiveCards: ["surgery-first", "resectable-jaundice-no-drain", "borderline-chemo-first"],
  adapt: a => {
    const fit = a.fitness === "fit";
    const operable = (a.stage === "resectable" || a.stage === "borderline") && a.fitness !== "not-fit";
    return {
      modelId: "pancreatic-first-decision",
      situation: sit("pancreatic", {
        resectability: pick(a.stage!, { resectable: ["resectable"], borderline: ["borderline"], "locally-advanced": ["locally-advanced"], metastatic: ["metastatic"] }),
        phase: a.stage === "resectable" || a.stage === "borderline" ? ["neoadjuvant"] : a.stage === "metastatic" ? ["metastatic-first-line"] : undefined,
        treatmentFitness: pick(a.fitness!, { fit: ["fit"], "less-fit": ["less-fit"], "not-fit": ["not-fit"] }),
        performanceStatus: fit ? ["0-1"] : undefined,
        obstructiveJaundice: a.jaundice === "yes" ? ["yes"] : ["no"],
      }),
      cardContext: { "after-surgery-chemo": { phase: ["adjuvant-after-primary-surgery"] } },
      cardToOptionMap: {
        "surgery-first": ["panc-surgery-first", "panc-perioperative", "panc-chemoradiation"],
        "resectable-jaundice-no-drain": ["panc-direct-resection"],
        "resectable-jaundice-stent": ["panc-biliary"],
        "borderline-chemo-first": ["panc-borderline-first", "panc-chemoradiation"],
        "jaundice-before-chemo-stent": ["panc-biliary"],
        "not-fit-for-surgery": ["panc-reassess"],
        "after-surgery-chemo": operable ? ["panc-postop-modified", "panc-postop-gemcap", "panc-postop-single"] : [],
        "locally-advanced-chemo": ["panc-local-combination", "panc-local-device"],
        "la-not-fit": ["panc-local-single"],
        "metastatic-fit": ["panc-met-ff", "panc-met-nab"],
        "metastatic-less-fit": ["panc-met-nab"],
        "metastatic-not-fit": ["panc-met-single"],
        "unresectable-jaundice-stent": ["panc-biliary"],
        "supportive-throughout": ["panc-supportive"],
      },
    };
  },
};

const gbPolyp: ToolAdapter = {
  toolId: "gallbladder-polyp",
  assumptions: [
    "polypSurgery fit-and-accepts: the tool's own note says every recommendation assumes the person is fit for, and accepts, surgery",
    "'no growth' is stable both before and at two years, because the tool cannot tell the two apart; for a polyp of 10 mm or more it may also be a polyp that has just reached 10 mm",
    "growth of 2 mm or more in a polyp now 10 mm or more is 'reached-10', which the model gives precedence over growth",
    "a risk factor is age over 60, PSC, Asian ethnicity or a sessile shape; no factor with an unreported shape is 'uncertain', the model's own value for it",
    "'reached-10' is not definitive: its title is conditional ('If the polyp reached 10 mm during follow-up'), its tone is discuss, and its meaning says an unchanged 10 mm or more does not tell when the polyp reached that size; the definitive card for that size is 'surgery-10mm'",
  ],
  // Cards that state a recommendation or an end to follow-up outright. A card the tool phrases as a condition for the
  // reader to check (tone "discuss") is not one, however its action is classed: eval-v4-tool-safety.test.ts holds this.
  definitiveCards: ["gone", "surgery-10mm", "surgery-6-9-risk", "no-follow-up", "symptoms"],
  adapt: a => {
    const risk = a.age === "gt60" || a.psc === "yes" || a.asian === "yes" || a.shape === "sessile";
    const ge10 = a.size === "ge10";
    return {
      modelId: "gallbladder-polyp-decision",
      situation: sit("gallbladder", {
        polypSizeBand: pick(a.size!, { le5: ["le5"], "6to9": ["6to9"], ge10: ["ge10"] }),
        polypGrowth: pick(a.course!, {
          first: ["first"],
          stable: ge10 ? ["stable-before-two-years", "stable-at-two-years", "reached-10"] : ["stable-before-two-years", "stable-at-two-years"],
          grew: ge10 ? ["reached-10"] : ["grew-2mm-in-two-years"],
          gone: ["gone"],
        }),
        polypRiskFactors: risk ? ["one-or-more"] : a.shape === "unknown" ? ["uncertain"] : ["none"],
        polypSymptoms: a.symptoms === "yes" ? ["unexplained-biliary"] : ["absent-or-explained"],
        polypSurgery: ["fit-and-accepts"],
      }),
      cardToOptionMap: {
        gone: ["discharge"],
        "surgery-10mm": ["cholecystectomy"],
        "reached-10": ["reached"],
        "surgery-6-9-risk": ["cholecystectomy"],
        "follow-up": ["surveillance"],
        "no-follow-up": ["discharge"],
        "grew-2mm": ["review-growth"],
        symptoms: ["cholecystectomy"],
        ultrasound: ["ultrasound"],
      },
    };
  },
};

const incidental: ToolAdapter = {
  toolId: "incidental-gallbladder-cancer",
  assumptions: [
    "gallbladderOperation after-cholecystectomy and resectable: the tool covers cancer found at cholecystectomy and 'staged Tis to T3 with no known spread'",
    "fitness for a second operation is not asked and stays open: the tool never states it assumes fitness",
    "the 'adjuvant' card describes the time after the second operation, so its options are evaluated for the patient after definitive resection",
    "'re-resection' is the card that quotes the OPT-IN design for T2-T3, so it maps to the completion option; the T1b-specific discussion is the 't1b-debate' card; 'adjuvant' maps to the T2-T3 capecitabine offer, because the card states it without the T1b caveat",
    "'re-resection' is not definitive: its title says a second operation needs specialist staging and a fitness assessment first, and its tone is discuss, so the completion option staying undetermined on treatmentFitness is what the card says, not a fault",
  ],
  // Cards that state a recommendation outright. "re-resection" conditions the second operation on a fitness assessment
  // the tool does not ask about (tone "discuss"); eval-v4-tool-safety.test.ts holds its wording and the control.
  definitiveCards: ["no-further-surgery", "margin-involved"],
  adapt: a => ({
    modelId: "incidental-gallbladder-decision",
    situation: sit("incidental-gallbladder-cancer", {
      gallbladderOperation: ["after-cholecystectomy"],
      gallbladderT: [a.t as "tis"],
      cysticDuctMargin: [a.margin as "clear"],
      gallbladderInvasion: pick(a.lvi!, { present: ["present"], absent: ["absent"], unknown: ["unknown"] }),
      gallbladderSpill: [a.spill as "intact"],
      resectability: ["resectable"],
    }),
    cardContext: { adjuvant: { gallbladderOperation: ["after-definitive-resection"], phase: ["adjuvant-after-primary-surgery"] } },
    cardToOptionMap: {
      "no-further-surgery": ["observe"],
      "early-margin-involved": ["duct"],
      "margin-involved": ["duct"],
      "re-resection": ["completion"],
      "t1b-debate": ["t1b-resection", "t1b-surveillance"],
      timing: ["timing"],
      staging: ["stage"],
      adjuvant: ["capecitabine"],
    },
  }),
};

export const TOOL_ADAPTERS: Record<string, ToolAdapter> = Object.fromEntries(
  [tnbc, lung, colorectal, breast, bcc, prostate, pancreatic, gbPolyp, incidental].map(a => [a.toolId, a]),
);

// ---------------------------------------------------------------------------------------------------------------------
// The differential

export type DiffInputs = {
  graph: ArgumentGraph;
  tool: DecisionTool;
  adapter: ToolAdapter;
  models: readonly DecisionModel[];
};

type Status = "applies" | "undetermined" | "ineligible";
const rank: Record<Status, number> = { applies: 0, undetermined: 1, ineligible: 2 };

/** Differential of one tool against its models: every answer vector, every card, every option. */
export function diffToolAgainst({ graph, tool, adapter, models }: DiffInputs): ToolDiffReport {
  const vectors = enumerateToolAnswers(tool);
  const byId = new Map(models.map(m => [m.id, m]));
  const evalCache = new Map<string, Map<string, OptionEvaluation>>();
  const evaluate = (model: DecisionModel, patient: Situation) => {
    const key = `${model.id}\u0000${JSON.stringify(patient)}`;
    let hit = evalCache.get(key);
    if (!hit) evalCache.set(key, hit = new Map(evaluateDecision(graph, model, patient).map(e => [e.id, e])));
    return hit;
  };
  const cardIds = new Set(tool.cards.map(c => c.id));
  const definitive = new Set(adapter.definitiveCards);
  for (const c of definitive) if (!cardIds.has(c)) throw new Error(`${tool.id}: definitive card "${c}" is not a card of the tool`);

  const baseline = Object.fromEntries(tool.inputs.map(i => [i.id, i.options[0]!.value]));
  const deviation = (a: Answers) => tool.inputs.filter(i => a[i.id] !== baseline[i.id]).map(i => i.id);
  const raw = emptyKinds();
  type Hit = { a: Answers; blocking: Dimension[]; detail: string };
  const found = new Map<string, { m: ToolMismatch; hits: Hit[] }>();
  const modelIds = new Set<string>();
  const mappedCards = new Set<string>();
  const mappedOptions = new Map<string, Set<string>>();
  let vectorsWithMismatch = 0;

  const record = (a: Answers, kind: MismatchKind, cardId: string, optionIds: string[], modelId: string, detail: string, blocking: Dimension[] = []) => {
    const optionId = kind === "contradictory-cards" ? optionIds.join(" x ") : optionIds.join(" | ");
    const key = [tool.id, kind, cardId, optionId].join("\u0000");
    raw[kind]++;
    const hit = found.get(key);
    if (!hit) found.set(key, { m: { toolId: tool.id, kind, cardId, optionId, optionIds, modelId, witness: a, witnesses: [], trigger: {}, count: 0, vectors: vectors.length, missingDimensions: [], detail }, hits: [{ a, blocking, detail }] });
    else hit.hits.push({ a, blocking, detail });
    return key;
  };

  for (const a of vectors) {
    const shown = tool.decide(a);
    const unknownShown = shown.filter(c => !cardIds.has(c));
    if (unknownShown.length) throw new Error(`${tool.id}: decide() returned unknown card ${unknownShown.join(", ")}`);
    const ad = adapter.adapt(a);
    const model = byId.get(ad.modelId);
    if (!model) throw new Error(`${tool.id}: no decision model "${ad.modelId}"`);
    modelIds.add(ad.modelId);
    const optionIds = new Set(model.options.map(o => o.id));
    const patientFor = (card: string): Situation => SituationSchema.parse({ ...ad.situation, ...(ad.cardContext?.[card] ?? {}) });
    const map = Object.entries(ad.cardToOptionMap).filter(([card, ids]) => {
      if (!cardIds.has(card)) throw new Error(`${tool.id}: adapter maps unknown card "${card}"`);
      for (const id of ids) if (!optionIds.has(id)) throw new Error(`${tool.id}: card "${card}" maps to unknown option "${id}" of ${model.id}`);
      return ids.length > 0;
    });
    const cardMap = new Map(map);
    for (const [card, ids] of map) { mappedCards.add(card); const s = mappedOptions.get(model.id) ?? new Set(); ids.forEach(i => s.add(i)); mappedOptions.set(model.id, s); }
    const statusOf = (card: string): { status: Status; missing: Dimension[]; blocking: Dimension[]; detail: string } => {
      const ev = evaluate(model, patientFor(card));
      const rows = cardMap.get(card)!.map(id => ev.get(id)!);
      const best = rows.reduce((x, y) => (rank[y.eligibility] < rank[x.eligibility] ? y : x));
      const missing = [...new Set(rows.filter(r => r.eligibility === "undetermined").flatMap(r => r.missingDimensions))] as Dimension[];
      const ruledOut = rows.flatMap(r => { const d = r.eligibilityGaps.filter(g => g.kind === "differs"); return (d.length ? d : r.eligibilityGaps).map(g => g.dimension); });
      const blocking = [...new Set(best.eligibility === "ineligible" ? ruledOut : missing)].sort() as Dimension[];
      return { status: best.eligibility, missing, blocking, detail: rows.map(r => `${r.id}: ${r.eligibility}${r.eligibility === "undetermined" ? ` on ${r.missingDimensions.join(", ")}` : r.eligibility === "ineligible" ? ` (${r.eligibilityGaps.map(g => g.dimension).join(", ") || "other cancer"})` : ""}`).join("; ") };
    };

    const keys = new Set<string>();
    // 1. shown-ineligible and shown-undetermined-as-eligible
    for (const card of shown) {
      if (!cardMap.has(card)) continue;
      const s = statusOf(card);
      if (s.status === "ineligible") keys.add(record(a, "shown-ineligible", card, cardMap.get(card)!, model.id, s.detail, s.blocking));
      else if (s.status === "undetermined" && definitive.has(card)) keys.add(record(a, "shown-undetermined-as-eligible", card, cardMap.get(card)!, model.id, s.detail, s.blocking));
    }
    // 2. contradictory-cards: two single-option cards whose options conflict
    const single = shown.filter(c => cardMap.get(c)?.length === 1);
    for (let i = 0; i < single.length; i++) for (let j = i + 1; j < single.length; j++) {
      const [x, y] = [cardMap.get(single[i]!)![0]!, cardMap.get(single[j]!)![0]!];
      if (x === y) continue;
      const ox = model.options.find(o => o.id === x)!, oy = model.options.find(o => o.id === y)!;
      if (ox.conflictsWith.includes(y) || oy.conflictsWith.includes(x)) {
        keys.add(record(a, "contradictory-cards", [single[i], single[j]].sort().join(" + "), [x, y].sort(), model.id, `${x} conflictsWith ${y}`));
      }
    }
    // 3. omitted-eligible: an option applies (under the context of a card that carries it) and no card carrying it is shown
    const shownSet = new Set(shown);
    const carriers = new Map<string, string[]>();
    for (const [card, ids] of map) for (const id of ids) carriers.set(id, [...(carriers.get(id) ?? []), card]);
    for (const [opt, cards] of carriers) {
      if (cards.some(c => shownSet.has(c))) continue;
      const via = cards.find(c => evaluate(model, patientFor(c)).get(opt)!.eligibility === "applies");
      if (via) keys.add(record(a, "omitted-eligible", via, [opt], model.id, `${opt} applies; tool omits ${cards.join(", ")}`));
    }
    if (keys.size) vectorsWithMismatch++;
  }

  const mismatches = [...found.values()].map(({ m, hits }) => {
    m.count = hits.length;
    for (const i of tool.inputs) {
      const seen = new Set(hits.map(h => h.a[i.id]!));
      if (seen.size < i.options.length) m.trigger[i.id] = i.options.map(o => o.value).filter(v => seen.has(v));
    }
    // One group per set of blocking dimensions; inside it, the hits no other hit's deviation is a strict subset of.
    const groups = new Map<string, Hit[]>();
    for (const h of hits) groups.set(h.blocking.join(","), [...(groups.get(h.blocking.join(",")) ?? []), h]);
    m.witnesses = [...groups.values()].flatMap(g => {
      const dev = g.map(h => new Set(deviation(h.a)));
      const minimal = g.filter((_, i) => !g.some((_, j) => j !== i && dev[j]!.size < dev[i]!.size && [...dev[j]!].every(x => dev[i]!.has(x))));
      const seen = new Set<string>();
      return minimal.filter(h => { const k = JSON.stringify(h.a); return seen.has(k) ? false : (seen.add(k), true); })
        .map(h => ({ answers: h.a, blocking: h.blocking, count: g.length, detail: h.detail }));
    }).sort((x, y) => deviation(x.answers).length - deviation(y.answers).length || y.count - x.count).slice(0, 12);
    m.witness = m.witnesses[0]!.answers;
    m.detail = m.witnesses[0]!.detail;
    m.missingDimensions = m.kind === "shown-undetermined-as-eligible" ? [...new Set(m.witnesses.flatMap(w => w.blocking))].sort() as Dimension[] : [];
    return m;
  }).sort((x, y) => MISMATCH_KINDS.indexOf(x.kind) - MISMATCH_KINDS.indexOf(y.kind) || y.count - x.count || x.cardId.localeCompare(y.cardId));
  const byKind = emptyKinds();
  for (const m of mismatches) byKind[m.kind]++;

  const modelList = [...modelIds].map(id => byId.get(id)!);
  const allOptions = modelList.flatMap(m => m.options.map(o => `${m.id}:${o.id}`));
  const mappedOptionKeys = new Set([...mappedOptions].flatMap(([mid, s]) => [...s].map(o => `${mid}:${o}`)));
  return {
    toolId: tool.id,
    modelIds: [...modelIds],
    assumptions: adapter.assumptions,
    vectors: vectors.length,
    vectorsWithMismatch,
    raw,
    mismatches,
    byKind,
    coverage: {
      cards: tool.cards.length, cardsMapped: mappedCards.size,
      options: allOptions.length, optionsMapped: allOptions.filter(o => mappedOptionKeys.has(o)).length,
      unmappedCards: tool.cards.map(c => c.id).filter(c => !mappedCards.has(c)),
      unmappedOptions: allOptions.filter(o => !mappedOptionKeys.has(o)),
    },
  };
}

/**
 * The tool a hand-written id is served as: the hand-written aid, or the compiled aid that replaced it. The adapter is
 * written against the hand-written aid's answers and cards, which a replacing aid keeps, so the differential goes on
 * checking what the reader is shown.
 */
const toolOrThrow = (toolId: string) => {
  const tool = AUDITED_DECISION_TOOLS.find(t => t.id === toolId);
  if (!tool) throw new Error(`no hand-written decision tool "${toolId}"`);
  const adapter = TOOL_ADAPTERS[toolId];
  if (!adapter) throw new Error(`no adapter for decision tool "${toolId}"`);
  return { tool, adapter };
};

export function diffDecisionTool(graph: ArgumentGraph, toolId: string): ToolDiffReport {
  return diffToolAgainst({ graph, ...toolOrThrow(toolId), models: decisionModels });
}

export type AllToolsReport = {
  tools: ToolDiffReport[];
  vectors: number;
  vectorsWithMismatch: number;
  byKind: Record<MismatchKind, number>;
  raw: Record<MismatchKind, number>;
  mismatches: number;
  /**
   * Hand-written tools with no adapter (the probe fails on any). A compiled aid served in a hand-written aid's place is
   * diffed with that aid's adapter; other compiled tools are verified directly by decision-compiler.test.ts.
   */
  unadapted: string[];
};

export function diffAllDecisionTools(graph: ArgumentGraph): AllToolsReport {
  const tools = AUDITED_DECISION_TOOLS.filter(t => TOOL_ADAPTERS[t.id]).map(t => diffDecisionTool(graph, t.id));
  const sum = (f: (r: ToolDiffReport) => Record<MismatchKind, number>) => {
    const out = emptyKinds();
    for (const r of tools) for (const k of MISMATCH_KINDS) out[k] += f(r)[k];
    return out;
  };
  const byKind = sum(r => r.byKind);
  return {
    tools,
    vectors: tools.reduce((n, r) => n + r.vectors, 0),
    vectorsWithMismatch: tools.reduce((n, r) => n + r.vectorsWithMismatch, 0),
    byKind,
    raw: sum(r => r.raw),
    mismatches: MISMATCH_KINDS.reduce((n, k) => n + byKind[k], 0),
    unadapted: AUDITED_DECISION_TOOLS.filter(t => !TOOL_ADAPTERS[t.id]).map(t => t.id),
  };
}
