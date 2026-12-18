import { PaperResultSchema } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./hnscc-treatment/bindings";
import { refractory, refractoryNegative, refractoryPositive } from "./hnscc-treatment/situations";
import { first, later, paradigm } from "./metastatic-colorectal/situations";
import batch from "../paper-results-fulltext-pool185-gi-mel-hnscc-2026-12.json";

// SHA-256 of NCBI PMC efetch JATS, before parsing.
// PMC6563923 5b45af2ae0ff1396ea24f5c96df623ff73fc8124329ed7ca4fa5ba72081ae011
// PMC5545896 5f140bff9a621ea2c5012183b12a5a5fb13c4928084f57f02d204e49538caa6f
// PMC9187307 d013bc8d411b6ea09a13fd18cc52e950dd61a87ccc55effeea651a6ffc552f3c
// PMC9113208 f53fd0b748bc36174f601e43fcde93c7aef7fef9017085cc4fe5dc6b7a83ddde

// These rows in paper-results-colorectal have no IDs. Re-read them in
// place, preserving their order and keeping each estimate in the graph once.
const unlabelled: Record<string, number> = {
  "p185-cal-os-med": 0, "p185-cal-pfs-med": 2, "p185-cal-pfs": 3,
  "p185-cal-ras-os": 7, "p185-cal-ras-pfs": 8, "p185-cal-folfox": 9,
  "p185-cal-folfiri": 10, "p185-cal-early": 20,
  "p185-re-os-med": 4, "p185-re-kras": 6, "p185-re-pfs-med": 7, "p185-re-pfs": 8,
  "p185-st-os": 3, "p185-st-lrr": 5, "p185-st-blood": 9, "p185-st-ccr": 10,
};

type Prior = { id?: string; endpoint?: string; kind: string; estimate?: number; cohort?: string; supersedes?: string };
export function registerPool185(byPmid: Record<string, unknown[]>, supplement: typeof batch) {
  for (const [pmid, results] of Object.entries(supplement)) {
    const rows = byPmid[pmid] as Prior[];
    for (const result of results as Prior[]) {
      const id = result.id!;
      const position = unlabelled[id];
      if (position === undefined && id.startsWith("p185-")) {
        rows.push(result);
        continue;
      }
      const index = position ?? rows.findIndex(r => r.id === id);
      const old = rows[index];
      if (!old || old.id !== (position === undefined ? id : undefined) ||
          old.kind !== result.kind || old.endpoint !== result.endpoint || old.estimate !== result.estimate ||
          (old.cohort && old.cohort !== result.cohort) || old.supersedes !== result.supersedes) {
        throw new Error("Check Pool 185 against original result " + id);
      }
      rows[index] = { ...old, ...result };
    }
  }

  // STELLAR Methods explicitly start DFS, OS and MFS at random assignment.
  // The exploratory forest plots use these same clocks within baseline strata.
  const stellar = byPmid["35263150"];
  stellar.forEach((value, i) => {
    const r = value as Prior & { timeOrigin?: string };
    if (!r.timeOrigin && (r.kind === "relative-effect" || r.kind === "landmark-rate") &&
        ["Disease-free survival", "Overall survival", "Metastasis-free survival"].includes(r.endpoint ?? "")) {
      stellar[i] = { ...r, timeOrigin: "randomization" };
    }
  });
}

const hn = "hnscc-treatment";
const crc = "metastatic-colorectal";
const rect = "rectal-neoadjuvant";
function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}
const additions: Record<string, SliceAddition> = {
  [hn]: addition([
    { id: "p185-hn-hpv-pos", trial: "checkmate-141", containedIn: "hn-cm141",
      description: "CheckMate 141, HPV-positive tumours by p16 staining. Table 1 lists 64 assigned nivolumab and 29 assigned investigator’s choice." },
    { id: "p185-hn-hpv-neg", trial: "checkmate-141", containedIn: "hn-cm141",
      description: "CheckMate 141, HPV-negative tumours by p16 staining. Table 1 lists 56 assigned nivolumab and 37 assigned investigator’s choice." },
  ]),
  [crc]: addition([
    { id: "p185-cal-ras", trial: "calgb-80405", containedIn: "biologic-first-line-cohort",
      description: "CALGB/SWOG 80405 with wild-type RAS by expanded testing.", overlapsWith: ["p185-cal-folfox", "p185-cal-folfiri"] },
    { id: "p185-cal-folfox", trial: "calgb-80405", containedIn: "biologic-first-line-cohort", description: "Participants who chose mFOLFOX6 before biologic allocation." },
    { id: "p185-cal-folfiri", trial: "calgb-80405", containedIn: "biologic-first-line-cohort", description: "Participants who chose FOLFIRI before biologic allocation." },
    { id: "p185-cal-early", trial: "calgb-80405", containedIn: "biologic-first-line-cohort", description: "Published early mortality denominators, 571 for cetuximab and 555 for bevacizumab." },
  ]),
  [rect]: addition([
    { id: "p185-st-nonoperative", trial: "stellar-rectal", containedIn: "wave9h-stellar-safety",
      description: "STELLAR clinical complete responders without surgery, 28 after short-course treatment and 10 after long-course treatment." },
  ]),
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "assay"> & { slice: string; population: Situation };
const niv: Design = { slice: hn, population: refractory, ...arms.nivolumab };
const cal: Design = { slice: crc, population: first, intervention: ["cetuximab"], comparator: ["bevacizumab"],
  regimen: "Cetuximab or bevacizumab with preselected mFOLFOX6 or FOLFIRI in KRAS exon 2 wild-type disease" };
const redos: Design = {
  slice: crc, population: { ...later, crcChemoRefractory: ["yes"] },
  intervention: [{ kind: "strategy", id: "regorafenib-dose-escalation" }],
  comparator: [{ kind: "strategy", id: "standard-regorafenib-dose" }],
};
const stellar: Design = {
  slice: rect, population: { cancer: "colorectal", primarySite: ["rectum"], clinicalStage: ["II", "III"], phase: ["neoadjuvant"] },
  intervention: ["capox", { kind: "radiotherapy", id: "short-course-pelvic-radiotherapy" }],
  comparator: ["capecitabine", "capox", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
  regimen: "short-course-rt-and-capox-vs-long-course-crt-with-postoperative-capox",
};

const pending = new Map(Object.values(batch).flat().filter(r => r.id.startsWith("p185-"))
  .map(r => [r.id, PaperResultSchema.parse(r)] as const));
function cite(key: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const result = "p185-" + key;
  const r = pending.get(result);
  if (!r || !("endpointType" in r)) throw new Error("Missing Pool 185 result " + result);
  pending.delete(result);
  const { slice, population, assay, ...contrast } = design;
  const extra = additions[slice];
  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
  const applicability: Record<string, string> = {};
  if (r.analysis === "post-hoc") applicability.analysis = limit;
  if (r.subgroup) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, assay, comparatorKind: "active", ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: r.timeOrigin },
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : rate ? "rate-description"
        : r.subgroup || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const hpv = "Many participants lacked an HPV result. Similar estimates within the two groups cannot establish that HPV status makes no difference to treatment benefit.";
cite("hn-consistency", niv, os, "The investigators reported similar survival effects with nivolumab in HPV-positive and HPV-negative tumours.", hpv);
cite("hn-hpv-pos", niv, os, "For HPV-positive tumours the hazard ratio for death with nivolumab versus investigator’s choice was 0.60.", hpv);
cite("hn-hpv-neg", niv, os, "For HPV-negative tumours the hazard ratio for death with nivolumab versus investigator’s choice was 0.59.", hpv);
cite("cm141-pfs", niv, pfs,
  "With longer follow-up in CheckMate 141 for recurrent or metastatic head and neck cancer, the hazard ratio for progression or death with nivolumab versus standard therapy was 0.87 (95% CI 0.68 to 1.11).",
  "The interval includes both benefit and harm. This update follows the same participants as the initial report.");
const assay = "PD-L1 IHC 28-8 pharmDx (tumour cells)";
cite("hn-pfs-pos", { ...niv, population: refractoryPositive, assay }, pfs,
  "In tumours expressing PD-L1, the hazard ratio for progression or death with nivolumab versus investigator’s choice was 0.59.",
  "Only participants with measurable tumour staining contributed. The report gives no interaction test here for progression-free survival.");
cite("hn-pfs-neg", { ...niv, population: refractoryNegative, assay }, pfs,
  "In PD-L1 non-expressors the hazard ratio for progression or death with nivolumab versus investigator’s choice was 1.13.",
  "The interval spans benefit and harm. Comparing this estimate with that for expressors cannot establish a difference between groups.");
cite("hn-serious", niv, ae, "Serious treatment-related events occurred in 7.2% with nivolumab and 15.3% with investigator’s choice.",
  "The safety analysis included treated patients only. Investigators knew the treatment when assigning a cause.");
cite("hn-stop", niv, "treatment-discontinuation", "Treatment-related events led to study discontinuation in 4.2% with nivolumab and 9% with investigator’s choice.",
  "The comparison covers study withdrawals attributed to treatment. Progression could also end treatment and shorten exposure.");

const calSurvival = "The interval for the hazard ratio includes no difference. Follow-up was measured among survivors. Treatment after progression could influence survival.";
const calProgression = "The confidence interval includes no difference. Treating investigators knew which antibody patients received when assessing progression.";
cite("cal-os-med", cal, os, "Median survival from study entry was 30 months with cetuximab and 29 months with bevacizumab, each with chemotherapy.", calSurvival);
cite("cal-pfs-med", cal, pfs, "Median progression-free survival was 10.5 months with cetuximab and 10.6 months with bevacizumab alongside chemotherapy.", calProgression);
cite("cal-pfs", cal, pfs, "The hazard ratio for progression or death with cetuximab versus bevacizumab alongside chemotherapy was 0.95.", calProgression);
const ras = { ...cal, population: paradigm };
const expanded = "The expanded RAS analysis was unplanned. Testing was incomplete and the interval includes no difference.";
cite("cal-ras-os", ras, os, "In the expanded RAS wild-type subgroup the hazard ratio for death with cetuximab versus bevacizumab was 0.88.", expanded);
cite("cal-ras-pfs", ras, pfs, "In the expanded RAS wild-type subgroup the hazard ratio for progression or death with cetuximab versus bevacizumab was 1.03.", expanded);
const backbone = "Patients and clinicians chose chemotherapy before randomisation. The unplanned interaction test did not establish that chemotherapy choice changed the effect of the antibody.";
cite("cal-folfox", cal, os, "Among people who chose mFOLFOX6, the hazard ratio for death with cetuximab versus bevacizumab was 0.83.", backbone);
cite("cal-folfiri", cal, os, "Among people who chose FOLFIRI, the hazard ratio for death with cetuximab versus bevacizumab was 1.04.",
  backbone + " The interval includes no difference.");
cite("cal-early", cal, "early-death", "Within 60 days of starting treatment, 12 of 571 patients died with cetuximab and 8 of 555 with bevacizumab.",
  "The published denominators differ from the randomised totals. These deaths include all causes and the comparison was imprecise.");
const interaction = "This unplanned interaction analysis gives no reference category. The interval includes no interaction and cannot establish equivalent benefit.";
cite("cal-sex", cal, os, "The interaction between sex and antibody assignment for overall survival had a hazard ratio of 0.92.", interaction);
cite("cal-race", cal, os, "The interaction between recorded race and antibody assignment for overall survival had a hazard ratio of 1.04.", interaction);

const reSurvival = "ReDOS tested continuation into another cycle. The survival interval includes no difference and subsequent treatment varied between groups.";
cite("re-os-med", redos, os, "Median survival was 9.8 months with regorafenib dose escalation and 6 months with standard dosing.", reSurvival);
cite("re-kras", redos, os, "After adjustment for KRAS mutation status the hazard ratio for death with dose escalation versus standard dosing was 0.742.",
  "Investigators adjusted for a baseline imbalance after seeing the data. The interval includes no difference and the analysis reuses the same participants.");
const reProgression = "This secondary comparison excluded some randomised patients. The interval for the hazard ratio includes no difference.";
cite("re-pfs-med", redos, pfs, "Median progression-free survival was 2.8 months with dose escalation and 2 months with standard dosing.", reProgression);
cite("re-pfs", redos, pfs, "The hazard ratio for progression or death with regorafenib dose escalation versus standard dosing was 0.84.", reProgression);
const severe = "These rates describe evaluable patients who started treatment. Small event counts and differences in exposure limit comparisons of individual toxicities.";
cite("re-fatigue", redos, ae, "Grade 3 or 4 fatigue occurred in 13% with dose escalation and 18% with standard dosing.", severe);
cite("re-hand-foot", redos, ae, "Grade 3 or 4 hand-foot skin reactions occurred in 15% with dose escalation and 16% with standard dosing.", severe);
cite("re-pain", redos, ae, "Grade 3 or 4 abdominal pain occurred in 17% with dose escalation and 6% with standard dosing.", severe);
cite("re-hypertension", redos, ae, "Grade 3 or 4 hypertension occurred in 7% with dose escalation and 15% with standard dosing.", severe);

cite("st-os", stellar, os, "The hazard ratio for death with short-course radiotherapy followed by chemotherapy versus long-course chemoradiotherapy was 0.67.",
  "Survival was secondary. STELLAR tested noninferiority for disease-free survival and used different postoperative chemotherapy schedules.");
cite("st-lrr", stellar, "locoregional-recurrence", "At 3 years, locoregional recurrence was estimated at 8.4% after short-course treatment and 11% after long-course treatment.",
  "Death without recurrence was a competing event. This comparison did not establish a difference in local control.");
cite("st-blood", stellar, ae, "Grade 3 or 4 blood toxicity occurred in 15.8% during short-course treatment with chemotherapy and 2% during long-course chemoradiotherapy.",
  "The preoperative regimens differed in chemotherapy as well as radiation schedule. The comparison cannot isolate a radiation effect.");
cite("st-ccr", stellar, "clinical-complete-response", "At reassessment, 33 of 298 patients after short-course treatment and 13 of 293 after long-course treatment had a clinical complete response.",
  "Clinical assessment can miss residual disease. Some responders proceeded to surgery.");
cite("st-no-surgery", stellar, "clinical-complete-response", "A clinical complete response without further surgery occurred in 9.4% after short-course treatment and 3.4% after long-course treatment.",
  "The decision to omit surgery came after response assessment. These percentages cannot establish durable organ preservation.");
cite("st-regrowth", stellar, "local-regrowth", "Among complete responders who did not have surgery, regrowth occurred in 2 of 28 after short-course treatment and 1 of 10 after long-course treatment.",
  "Response and the decision to omit surgery selected these small groups after randomisation. Their outcomes cannot establish which strategy better prevents regrowth.");

if (pending.size) throw new Error("Uncited Pool 185 results " + [...pending.keys()].join(", "));

export function appendPool185(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
