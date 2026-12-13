import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool184-breast-heme-2026-12.json";
import { arms as all } from "./all-treatment/bindings";
import { arms as hodgkin } from "./hodgkin-lymphoma/bindings";
import { arms as indolent } from "./indolent-mantle-lymphoma/bindings";
import { flFirst } from "./indolent-mantle-lymphoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the JATS responses. GALLIUM came from Europe PMC, the rest from NCBI efetch.
// PMC5881572 68f088a3476f4997b162888c69d653791118de745a6c53e24e893b34a3cc86f0
// PMC5819601 bb27ad178ca61555c15710b4f765a023165be7c0372f0d4538a9e4cf41365ce4
// PMC10317485 79cea63a8c163bd486a8b0e0f6c44aaa2a73fe4defd61f2d0ebe7e14c2e1e0a3
// PMC13729705 463623f426f454acca22761db5bc39ae4b0345a0655ce7218e95a1e646f8f2b3
// These are additional outcomes from existing reports. Keep the GALLIUM and
// OlympiA update chains and ECHELON-1's corrected abstract estimates intact.
// The ECHELON-1 manuscript differs on follow-up, intervals and tests. Use
// the event counts here, without replacing the corrected hazard ratios.
// NCT01332968 defines time to next treatment as including death. The
// published number starting treatment alone is not a composite event count.

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const additions: Record<string, SliceAddition> = {};
function trial(slice: string, design: Design, cohorts: SliceAddition["cohorts"] = []) {
  const extra: SliceAddition = { claims: [], bindings: [], defeaters: [], cohorts };
  additions[slice] = extra;
  return { design, extra };
}
const trials = {
  tower: trial("all-treatment", all.tower, [
    { id: "all-tower-responders", trial: "tower", containedIn: "all-tower",
      description: "TOWER patients who reached complete remission with full, partial or incomplete blood count recovery." },
  ]),
  echelon: trial("hodgkin-lymphoma", hodgkin.echelon),
  gallium: trial("indolent-mantle-lymphoma", { population: flFirst, ...indolent.gallium }, [
    { id: "iml-gallium-flipi-higher", trial: "gallium", containedIn: "iml-gallium", n: 951,
      description: "GALLIUM follicular lymphoma group with intermediate or high baseline FLIPI scores." },
    { id: "iml-gallium-flipi-low", trial: "gallium", containedIn: "iml-gallium", n: 251,
      description: "GALLIUM follicular lymphoma group with low baseline FLIPI scores." },
  ]),
  olympia: trial("tnbc-residual", {
    population: {
      cancer: "breast-cancer", receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
      germlineBrca: ["pathogenic-variant"], phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"],
      neoadjuvantImmunotherapy: ["not-given"],
    },
    intervention: ["olaparib"], comparator: [], comparatorKind: "placebo",
  }, [
    { id: "p184-olympia-at-risk", trial: "olympia", containedIn: "olympia-itt", n: 1176,
      description: "OlympiA participants who had not had bilateral mastectomies before randomisation." },
  ]),
};

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

function cite(key: keyof typeof trials, suffix: string, endpoint: Endpoint, statement: string, limit: string) {
  const result = `p184-${key}-${suffix}`;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 184 result " + result);
  const { design, extra } = trials[key];
  const { population, intervention, comparator } = design;
  const safety = r.endpointType === "safety";
  const modification = r.kind === "effect-modification-claim";
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.subgroup?.formedAt === "after-randomization") applicability["post-randomization"] = limit;
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const id = result + "-claim";
  extra.bindings.push({ result, endpoint, ...design });
  extra.claims.push({
    id, statement, situation: population, intervention, comparator, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : modification ? "translation" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : modification || r.subgroup ? "randomized-subgroup" : "randomized-comparison",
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

cite("tower", "os-six", os,
  "In TOWER, estimated survival at six months was 54% with blinatumomab and 39% with chemotherapy.",
  "The trial stopped early for benefit. The survival curves later converged, so this difference cannot be projected forward.");
cite("tower", "transplant", os,
  "When follow-up ended at transplantation, the hazard ratio for death with blinatumomab versus chemotherapy was 0.66.",
  "This interim analysis stops counting deaths at transplant. Who reaches transplant depends on response and health, so censoring can bias the comparison.");
cite("tower", "efs", "event-free-survival",
  "In TOWER, the hazard ratio for relapse after remission or death with blinatumomab versus chemotherapy was 0.55.",
  "The event definition and timing differ from overall survival. The monitoring committee recommended early stopping.");
cite("tower", "remission", "complete-response",
  "Within twelve weeks, 44% assigned blinatumomab and 25% assigned chemotherapy reached complete remission allowing partial or incomplete blood count recovery.",
  "The broader definition includes incomplete count recovery. Early remission alone cannot show how long a response lasts.");
cite("tower", "mrd", "mrd-negativity",
  "Among TOWER patients who achieved remission, 76% with blinatumomab and 48% with chemotherapy had no measurable residual disease.",
  "Remission occurred after randomisation and differed between groups. Restricting the analysis to responders can select different patients in each arm.");
cite("tower", "serious", ae,
  "Among treated patients in TOWER, 62% with blinatumomab and 45% with chemotherapy experienced a serious adverse event.",
  "Patients spent different lengths of time on treatment. The comparison went in the opposite direction when the investigators counted events per unit of exposure.");
cite("tower", "stop", "treatment-discontinuation",
  "Adverse events led to treatment discontinuation in 12% with blinatumomab and 8% with chemotherapy.",
  "More patients assigned chemotherapy never started it. The safety analysis covers only patients who received treatment.");

cite("echelon", "events", pfs,
  "In ECHELON-1, 117 of 664 patients assigned brentuximab vedotin plus AVD and 146 of 670 assigned ABVD had a modified progression-free survival event.",
  "These counts include further treatment after an incomplete response. They cannot be read as fixed-time progression risks.");
cite("echelon", "modified", pfs,
  "Additional treatment after an incomplete response counted as a primary event for 9 patients with brentuximab vedotin plus AVD and 22 with ABVD.",
  "The review committee assessed response independently. The decision to give additional treatment could still reflect knowledge of the assigned regimen.");
cite("echelon", "age", pfs,
  "The ECHELON-1 authors described an apparently larger benefit from brentuximab vedotin plus AVD for modified progression-free survival in patients younger than 60.",
  "The authors examined several subgroups. This description provides no interaction test establishing that benefit differs by age.");
cite("echelon", "deaths", os,
  "At the interim ECHELON-1 survival analysis, 28 patients assigned brentuximab vedotin plus AVD and 39 assigned ABVD had died.",
  "These early counts omit later deaths. The subsequent survival analysis follows the same participants.");
cite("echelon", "transplant", "treatment-received",
  "In ECHELON-1, 36 patients assigned brentuximab vedotin plus AVD and 54 assigned ABVD subsequently received high-dose chemotherapy plus transplantation.",
  "Further treatment depended on response and clinical decisions. The trial did not randomise patients to transplantation.");
cite("echelon", "infection", ae,
  "Grade 3 or higher infections affected 116 of 662 patients with brentuximab vedotin plus AVD and 66 of 659 with ABVD.",
  "Investigators introduced a recommendation for preventive growth factor during enrolment. Infection rates may differ with routine prevention.");
cite("echelon", "neuropathy", ae,
  "Grade 3 or higher peripheral neuropathy affected 70 of 662 patients with brentuximab vedotin plus AVD and 11 of 659 with ABVD.",
  "These counts include symptoms that subsequently improved. They do not measure the risk of persistent severe neuropathy.");

const flipiLimit = "The trial reported separate tests within risk groups. They cannot establish that the effect differs between groups.";
cite("gallium", "higher", pfs,
  "In GALLIUM patients with intermediate or high FLIPI scores, the hazard ratio for progression or death with obinutuzumab versus rituximab was 0.70.",
  flipiLimit);
cite("gallium", "low", pfs,
  "In GALLIUM patients with low FLIPI scores, the hazard ratio for progression or death with obinutuzumab versus rituximab was 1.20.",
  "The confidence interval allows benefit and harm. " + flipiLimit);
cite("gallium", "flipi", pfs,
  "The GALLIUM authors reported an apparent progression-free survival benefit with obinutuzumab in the intermediate and high risk group, with no clear benefit in the low risk group.",
  flipiLimit);
cite("gallium", "efs", "event-free-survival",
  "In GALLIUM, the hazard ratio for progression, death or another lymphoma treatment with obinutuzumab versus rituximab was 0.74.",
  "Starting another treatment counted as an event. Clinicians knew the assigned antibody, which could influence that decision.");
cite("gallium", "next", "time-to-treatment",
  "In GALLIUM, the hazard ratio for starting another lymphoma treatment or dying with obinutuzumab versus rituximab was 0.71.",
  "Treatment timing reflects clinical decisions as well as disease activity. A delay does not establish longer survival.");
cite("gallium", "deaths", os,
  "At final follow-up in GALLIUM, 76 of 601 patients assigned obinutuzumab and 86 of 601 assigned rituximab had died.",
  "Raw death counts ignore differences in follow-up. The survival analysis did not establish a survival advantage.");
const chemoLimit = "Centres chose the chemotherapy backbone. The pooled rates may differ from the risks with a particular combination.";
cite("gallium", "neutropenia", ae,
  "Grade 3 to 5 neutropenia affected 46.7% with obinutuzumab-based therapy and 40.4% with rituximab-based therapy.", chemoLimit);
cite("gallium", "febrile", ae,
  "Grade 3 to 5 febrile neutropenia affected 7.6% with obinutuzumab-based therapy and 4.7% with rituximab-based therapy.", chemoLimit);

const descriptive = "This interim update was descriptive. The authors did not repeat significance tests, and consistency across subgroups does not establish equal effects.";
cite("olympia", "idfs-subgroups", "invasive-disease-free-survival",
  "At the third interim analysis, the OlympiA investigators described consistent invasive disease-free survival benefit from olaparib across hormone receptor groups.", descriptive);
cite("olympia", "ddfs-subgroups", "distant-disease-free-survival",
  "The OlympiA investigators described consistent distant disease-free survival benefit from olaparib across hormone receptor groups.", descriptive);
cite("olympia", "os-subgroups", os,
  "The OlympiA investigators described consistent overall survival benefit from olaparib across hormone receptor groups.", descriptive);
cite("olympia", "distant", "distant-metastasis",
  "By the third OlympiA interim analysis, 142 patients assigned olaparib and 207 assigned placebo had a distant recurrence.",
  "These interim counts cover distant recurrences. The distant disease-free survival endpoint also counts death.");
cite("olympia", "contralateral", "contralateral-breast-cancer",
  "Among OlympiA participants without prior bilateral mastectomy, the hazard ratio for invasive cancer in the opposite breast with olaparib versus placebo was 0.83.",
  "The interval includes no difference at this interim analysis. Death and later bilateral mastectomy affect who remains at risk.");
cite("olympia", "fatal", ae,
  "In OlympiA, adverse events leading to death occurred in 5 of 911 patients who received olaparib and 10 of 904 who received placebo.",
  "These events were rare. The counts alone cannot establish whether treatment caused a death or reduced the risk of fatal toxicity.");
cite("olympia", "pneumonitis", ae,
  "In OlympiA, pneumonitis occurred in 9 of 911 patients with olaparib and 13 of 904 with placebo.",
  "Few cases occurred and nearly all were already included at the previous analysis. This update cannot rule out a difference in risk.");

export function appendPool184(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
