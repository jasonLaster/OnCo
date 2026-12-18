import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as mesoArms } from "./pleural-mesothelioma/bindings";
import { epi, first } from "./pleural-mesothelioma/situations";
import { spread } from "./vulvar-cancer/situations";

const empty = (): SliceAddition => ({ cohorts: [], bindings: [], claims: [], defeaters: [] });
const lung = empty(), meso = empty(), cervix = empty(), vulvar = empty();
const os = "overall-survival", pfs = "progression-free-survival", orr = "objective-response";
const ae = "adverse-event", stop = "treatment-discontinuation";
const prefix = "p12-tg-";
const imprecise = "The interval includes both benefit and harm.";
const surrogate = "This measures disease control. It cannot establish whether people live longer.";
const exploratory = "The authors describe this analysis as exploratory.";
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;

interface Study {
  slice: SliceAddition;
  situation: Situation;
  population?: ResultBindingInput["population"];
  arms: Arms;
  origin: "randomization" | "registration" | "start-of-treatment";
  notes?: Line["applicability"];
}

function add(study: Study, endpoint: Endpoint, keys: string[], statement: string, limit: string,
  notes: Line["applicability"] = {}, association = false) {
  const { slice, situation, population = situation, arms, origin } = study;
  const safety = endpoint === ae || endpoint === stop;
  const uncontrolled = arms.comparatorKind === "none";
  const inference = association ? "prognostic-association" : uncontrolled ? "single-arm"
    : safety ? "rate-description" : "randomized-comparison";
  const id = prefix + keys[0] + "-claim";
  const evidence: Line[] = keys.map((key, index) => {
    const result = prefix + key;
    slice.bindings.push({ result, population, endpoint, ...arms });
    const applicability = { ...study.notes, ...notes };
    if (index) delete applicability.imprecise;
    return {
      result, direction: "supports", inference,
      applicability,
      ...(index ? { overlapNote: "Another measure from the same study participants." } : {}),
    };
  });
  slice.claims.push({
    id, statement, situation, intervention: arms.intervention, comparator: arms.comparator,
    kind: safety ? "safety" : association ? "prognosis" : uncontrolled ? "rate" : "effect",
    outcome: endpoint === os || endpoint === pfs ? { endpoint, timeOrigin: origin } : { endpoint }, evidence,
  });
  const basis = { result: prefix + keys[0] };
  const caveat = (endpoint === pfs || endpoint === orr) && limit !== surrogate ? limit + " " + surrogate : limit;
  slice.defeaters.push({ id: id + "-limit", target: { claim: id }, basis, kind: "undercutting", status: "residual", statement: caveat });
  if (uncontrolled) slice.defeaters.push({
    id: id + "-no-control", target: { claim: id }, basis, kind: "undercutting", status: "open",
    statement: "There was no concurrent control group, so the study cannot tell how outcomes would have differed with another treatment.",
  });
}

// JUNIPER (PMC7649422). Discontinuation percentages use the randomised arms, unlike the toxicity tables.
// The driver field can express only a subset of the KRAS variants admitted to this trial.
const jun: Study = {
  slice: lung, origin: "randomization",
  situation: { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], performanceStatus: ["0-1"] },
  arms: { intervention: ["abemaciclib"], comparator: ["erlotinib"], comparatorKind: "active" },
};
lung.cohorts.push(
  { id: "p12-tg-jun-itt", trial: "nct02152631", n: 453, description: "JUNIPER, randomised patients with a KRAS codon 12 or 13 mutation after platinum and another systemic therapy" },
  { id: "p12-tg-jun-safety", trial: "nct02152631", n: 440, containedIn: "p12-tg-jun-itt", description: "JUNIPER participants who received study treatment" },
);
const subset = "The paper describes the direction across subgroups without reporting a test of whether previous immunotherapy changed the effect.";
add(jun, os, ["jun-os", "jun-os-med"],
  "In previously treated KRAS-mutated lung cancer, JUNIPER did not show that abemaciclib prolonged life compared with erlotinib.",
  "The trial enrolled people with specific KRAS mutations who had already received platinum and another treatment.", { imprecise });
add(jun, os, ["jun-os-prior-io"],
  "JUNIPER reported consistent overall survival findings across planned subgroups, including prior immunotherapy.", subset);
add(jun, os, ["jun-os-censored", "jun-os-censored-med"],
  "When follow-up ended at the start of another treatment, the difference in overall survival in JUNIPER remained uncertain.",
  "Starting another treatment depends on how someone is doing. Ending follow-up there can bias the comparison.", { imprecise, analysis: exploratory });
add(jun, pfs, ["jun-pfs", "jun-pfs-med"],
  "In JUNIPER, time to progression or death was longer with abemaciclib than with erlotinib.",
  "The doctors assessing progression knew which drug each person received.");
add(jun, pfs, ["jun-pfs-prior-io"],
  "JUNIPER reported that progression estimates favoured abemaciclib across subgroups, including prior immunotherapy.", subset);
add(jun, orr, ["jun-orr"], "Tumours shrank more often with abemaciclib than with erlotinib in JUNIPER.", surrogate);
const junHarm = "These events occurred during follow-up and may have causes other than the study drugs.";
add(jun, ae, ["jun-sae", "jun-infection", "jun-aki", "jun-dehydration", "jun-diarrhoea"],
  "In JUNIPER, serious events including lung infection, kidney injury, dehydration and diarrhoea were more frequent with abemaciclib.", junHarm);
add(jun, ae, ["jun-g3", "jun-g4", "jun-diarrhoea3", "jun-anaemia3"],
  "Severe events, including diarrhoea and anaemia, were more common with abemaciclib than with erlotinib in JUNIPER.", junHarm);
add(jun, ae, ["jun-fatal"], "Fatal adverse events occurred in both treatment groups in JUNIPER.", junHarm);
add(jun, stop, ["jun-stop"], "More people stopped abemaciclib than erlotinib because of adverse events in JUNIPER.",
  "The reported percentages include everyone assigned to each group, including people who never started treatment.");

// Lung-MAP S1800A (PMC9287284). Keep both one-sided tests and the intervals at the level printed.
const s18: Study = {
  slice: lung, origin: "randomization", situation: { cancer: "nsclc", phase: ["metastatic-later-line"] },
  arms: { intervention: ["ramucirumab", "pembrolizumab"], comparator: [{ kind: "strategy", id: "investigator-choice-chemotherapy-with-or-without-ramucirumab" }], comparatorKind: "active" },
};
lung.cohorts.push(
  { id: "p12-tg-s18-eligible", trial: "lung-map-s1800a", n: 136, description: "S1800A eligible randomised patients after platinum chemotherapy and checkpoint inhibition" },
  { id: "p12-tg-s18-safety", trial: "lung-map-s1800a", containedIn: "p12-tg-s18-eligible", description: "S1800A participants assessed for adverse events in each arm" },
);
add(s18, os, ["s18-os", "s18-os-med", "s18-os-weighted"],
  "After platinum and immunotherapy, ramucirumab plus pembrolizumab showed a possible survival advantage over the doctor’s choice of treatment.",
  "Either test could meet the trial’s threshold. Only the standard test did. This small trial used a lower confidence level than usual.");
add(s18, pfs, ["s18-pfs", "s18-pfs-med", "s18-pfs-weighted"],
  "Neither test in Lung-MAP showed a clear delay in progression with ramucirumab plus pembrolizumab.",
  "The treating doctors knew which drugs each person received and counted worsening symptoms as an event.", { imprecise });
add(s18, orr, ["s18-orr"], "Tumour responses were no more frequent with ramucirumab plus pembrolizumab in Lung-MAP.",
  "The study included unconfirmed responses.");
const s18Harm = "Fewer people in the standard treatment group were assessed for side effects than were eligible for the trial.";
add(s18, ae, ["s18-fatal"], "Treatment-related deaths occurred in both groups in Lung-MAP.", s18Harm);
add(s18, ae, ["s18-g4"], "Fewer people on ramucirumab plus pembrolizumab had a life-threatening event as their worst treatment-related side effect.", s18Harm);
add(s18, stop, ["s18-stop"], "Fewer people stopped treatment for adverse events on ramucirumab plus pembrolizumab in Lung-MAP.",
  "This comparison counts everyone eligible in each arm, including people who never started treatment.");

// PrE0505 (PMC8604731). The existing meso-pre cohort owns the median OS and aggregate severe toxicity.
// Histology and inherited variants compare people on the same treatment, without a treatment interaction.
const pre: Study = { slice: meso, origin: "registration", situation: first, arms: mesoArms.pre };
meso.cohorts.push(
  { id: "p12-tg-pre-germline", trial: "nct02899195", n: 44, containedIn: "meso-pre", description: "PrE0505 with evaluable germline genomic data" },
  { id: "p12-tg-pre-germline-epi", trial: "nct02899195", containedIn: "p12-tg-pre-germline", description: "Epithelioid tumours in the PrE0505 germline analysis" },
  { id: "p12-tg-pre-cis", trial: "nct02899195", n: 29, containedIn: "meso-pre", overlapsWith: ["p12-tg-pre-carbo"], description: "PrE0505 patients who received cisplatin" },
  { id: "p12-tg-pre-carbo", trial: "nct02899195", n: 33, containedIn: "meso-pre", overlapsWith: ["p12-tg-pre-cis"], description: "PrE0505 patients who received carboplatin, including those who switched from cisplatin" },
);
add(pre, os, ["pre-os-6m", "pre-os-12m", "pre-os-24m"],
  "In PrE0505, most people given durvalumab with chemotherapy were alive at a year and fewer than half at two years.",
  "Survival was measured from registration in a group well enough to receive combination treatment.");
add(pre, pfs, ["pre-pfs", "pre-pfs-6m", "pre-pfs-12m", "pre-pfs-24m"],
  "In PrE0505, most participants had experienced progression or death by a year.", surrogate);
add(pre, orr, ["pre-orr"], "More than half of participants in PrE0505 had a partial tumour response to durvalumab with chemotherapy.", surrogate);
const histology = "Tumour type may itself affect prognosis. This unplanned comparison cannot show who benefits from adding durvalumab.";
const postHoc = { analysis: "The authors say the histology comparison was unplanned." };
add(pre, os, ["pre-hist-os", "pre-hist-os-med"],
  "In PrE0505, people with epithelioid mesothelioma lived longer than those with other tumour types.", histology, postHoc, true);
add(pre, pfs, ["pre-hist-pfs", "pre-hist-pfs-med"],
  "Time to progression or death was longer for people with epithelioid mesothelioma in PrE0505.", histology, postHoc, true);
add(pre, orr, ["pre-hist-orr"], "Tumours shrank more often in the epithelioid group in PrE0505.", histology, postHoc, true);
const germline = "Only people with suitable samples were studied. Inherited differences may affect prognosis independently of treatment.";
add(pre, os, ["pre-germline"], "In an exploratory analysis of PrE0505, people with inherited mutations that disrupt mesothelioma susceptibility genes lived longer.",
  germline, { analysis: exploratory }, true);
add({ ...pre, situation: epi }, os, ["pre-germline-epi"],
  "PrE0505 also found an association between inherited susceptibility mutations and longer survival within the epithelioid group.",
  germline, { analysis: exploratory, subgroup: "The report does not say this subgroup was planned." }, true);
add(pre, stop, ["pre-stop"], "Some people stopped the PrE0505 treatment because of side effects.",
  "Stopping treatment captures only some of the burden of side effects.");
add(pre, ae, ["pre-cis-reduce", "pre-carbo-reduce"], "Some people needed a lower dose of cisplatin or carboplatin because of side effects in PrE0505.",
  "Some people switched from cisplatin to carboplatin and count in both groups. The choice of platinum was not randomised.");

// CheckMate 358 (PMC6823884). The existing vul-checkmate-vv cohort already has its response result.
// The report pooled vaginal and vulvar tumours and explicitly did not estimate medians for this group.
const cx: Study = {
  slice: cervix, origin: "start-of-treatment", arms: { intervention: ["nivolumab"], comparator: [], comparatorKind: "none" },
  situation: { cancer: "recurrent-metastatic-cervical-cancer", performanceStatus: ["0-1"] },
};
cervix.cohorts.push({ id: "p12-tg-cm-cx", trial: "checkmate-358", n: 19,
  description: "CheckMate 358 nivolumab cohort with recurrent or metastatic squamous cervical cancer, excluding known HPV-negative tumours" });
const vv: Study = {
  ...cx, slice: vulvar, situation: spread, population: [spread, { cancer: "vaginal" }],
  notes: {
    cancer: "Vaginal and vulvar cancers were pooled.",
    vulvarHistology: "The vulvar histology field does not describe the vaginal cancers.",
    vulvarSetting: "The vulvar setting field does not describe the vaginal cancers.",
  },
};
const selection = "The small cervical cohort included only squamous cancers and excluded tumours known to be HPV negative.";
const pooled = "The group was very small. The paper gives no separate estimate for vulvar cancer.";
const safetyNote = { analysis: "Safety was an exploratory endpoint in this small study." };
add(cx, orr, ["cm-cx-orr"], "Some cervical tumours shrank with nivolumab in the CheckMate study.", surrogate);
add(cx, os, ["cm-cx-os", "cm-cx-os-12m", "cm-cx-os-24m"],
  "In the CheckMate study, estimated survival at two years was about half in the cervical cancer cohort.", selection);
add(cx, pfs, ["cm-cx-pfs", "cm-cx-pfs-12m"],
  "About a quarter of the cervical cancer cohort remained free of progression a year after starting nivolumab.", surrogate);
add(cx, ae, ["cm-cx-any", "cm-cx-common"], "Most people in the cervical cohort had a side effect attributed to nivolumab, most often diarrhoea.", selection, safetyNote);
add(cx, ae, ["cm-cx-severe", "cm-cx-serious", "cm-cx-fatal"],
  "Severe and serious reactions occurred in the cervical cohort, with no deaths attributed to nivolumab.", selection, safetyNote);
add(cx, stop, ["cm-cx-stop"], "Lung inflammation led to stopping nivolumab in the cervical cohort.", selection, safetyNote);
add(vv, os, ["cm-vv-os-12m", "cm-vv-os-18m"],
  "Estimated survival at a year was below half in the combined vaginal and vulvar cancer group on nivolumab.", pooled);
add(vv, pfs, ["cm-vv-pfs-6m"],
  "Fewer than half of the combined vaginal and vulvar cancer group were free of progression at six months.", pooled);
add(vv, ae, ["cm-vv-any", "cm-vv-common"], "Everyone in the combined vaginal and vulvar group had a side effect attributed to nivolumab, most often reduced appetite.", pooled, safetyNote);
add(vv, ae, ["cm-vv-severe", "cm-vv-fatal"], "No severe or fatal treatment-related events were reported in the combined vaginal and vulvar group.", pooled, safetyNote);

export const pool12ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung,
  "pleural-mesothelioma": meso,
  "gynae-endometrial-cervical": cervix,
  "vulvar-cancer": vulvar,
};
