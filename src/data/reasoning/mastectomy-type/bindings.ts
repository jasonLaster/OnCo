import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { brca, breast, multiple, nsm, young } from "./situations";

const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });
const radiation = (id: string): InterventionItem => ({ kind: "radiotherapy", id });
export const nipple = [procedure("nipple-sparing-mastectomy")];
export const skin = [procedure("skin-sparing-mastectomy")];
export const cpm = [procedure("contralateral-prophylactic-mastectomy")];
const conservation = [procedure("breast-conserving-surgery")];
export const bct = [...conservation, radiation("breast-irradiation")];
const mastectomy = [procedure("mastectomy")];
const bilateral = [procedure("bilateral-mastectomy")];
const unilateral = [procedure("unilateral-mastectomy")];
const implant = [...nipple, procedure("immediate-implant-reconstruction")];
const postChemo: Situation = { ...nsm, phase: ["post-neoadjuvant"] };
const upTo40 = { dimension: "ageBand", max: 40, unit: "years" } as const;
const os = "overall-survival";
const local = "local-recurrence";
const nac = "nipple-areola-recurrence";
const regional = "locoregional-recurrence";

function bind(population: Situation, endpoint: Endpoint, intervention: InterventionItem[], comparator: InterventionItem[] = [],
  regimen?: string, sourceInterval?: ResultBindingInput["sourceInterval"]) {
  return { population, endpoint, intervention, comparator, regimen, sourceInterval,
    comparatorKind: !comparator.length ? "none" as const
      : comparator.some(item => typeof item !== "string" && item.kind === "observation") ? "observation" as const : "active" as const };
}

// Where everyone underwent the same procedure, regimen describes the measured exposure.
export const studies = {
  "cochrane-os": bind(breast, os, nipple, skin),
  direct: bind({ ...breast, ageBand: ["under-70"] }, os,
    [procedure("endoscopic-nipple-sparing-mastectomy"), procedure("immediate-implant-reconstruction")],
    bct, undefined, { dimension: "ageBand", min: 18, max: 60, unit: "years" }),
  "skin-local": bind(breast, local, [...skin, procedure("immediate-reconstruction")], [procedure("conventional-mastectomy")]),
  "review-local": bind(nsm, local, nipple),
  "review-nipple": bind(nsm, nac, nipple),
  "milan-local": bind(nsm, local, nipple),
  "asan-nipple": bind({ ...nsm, phase: ["adjuvant-after-primary-surgery"] }, nac, nipple),
  focality: bind({ ...nsm, phase: ["adjuvant-after-primary-surgery"] }, nac, nipple, nipple, "Multiple foci versus one focus"),
  "distance-local": bind(nsm, local, nipple, nipple, "Imaging distance at most 1 cm versus over 1 cm"),
  "distance-nipple": bind(nsm, nac, nipple, nipple, "Imaging distance at most 1 cm versus over 1 cm"),
  "pretreated-regional": bind(postChemo, regional, nipple),
  "pretreated-nipple": bind(postChemo, nac, nipple),
  "mri-distance": bind(nsm, regional, nipple, nipple, "MRI distance at most 2 cm versus over 2 cm"),
  "distance-letter": bind(nsm, regional, nipple, nipple, "MRI distance at most 1 cm versus over 1 cm"),
  explant: bind(nsm, "reconstruction-complication", [...implant, radiation("post-mastectomy-radiotherapy")], implant),
  prevention: bind(brca, "second-primary", [procedure("risk-reducing-nipple-sparing-mastectomy")]),
  sweden: bind(breast, os, mastectomy, bct, "Mastectomy without radiation versus conservation with radiation"),
  dutch: bind(breast, os, bct, mastectomy),
  posh: bind({ ...breast, ageBand: ["under-70"] }, os, [], [], "BRCA carriers versus noncarriers", upTo40),
  "brca-local": bind(brca, local, bct, mastectomy),
  tnbc: bind({ ...breast, receptorStatus: ["triple-negative"] }, regional, conservation, mastectomy),
  young: bind(young, os, bct, mastectomy, undefined, upTo40),
  opposite: bind(breast, "contralateral-breast-cancer", bilateral, unilateral, "Bilateral versus unilateral mastectomy, with a separate lumpectomy group"),
  mortality: bind(breast, "breast-cancer-mortality", bilateral, unilateral, "Bilateral versus unilateral mastectomy, with a separate lumpectomy group"),
  california: bind(breast, os, bilateral, bct),
  multiple: bind(multiple, local, [...conservation, radiation("whole-breast-irradiation"), radiation("tumour-bed-boost")],
    [], undefined, { dimension: "ageBand", min: 40, unit: "years" }),
  "young-risk": bind({ ...young, ...brca }, os, [procedure("risk-reducing-mastectomy")],
    [{ kind: "observation", id: "no-risk-reducing-mastectomy" }], undefined, upTo40),
  "carrier-cpm": bind(brca, "disease-specific-survival", cpm, [{ kind: "observation", id: "no-contralateral-mastectomy" }]),
};

export const bindings: ResultBindingInput[] = Object.entries(studies).map(([id, b]) => ({ result: "mst-" + id, ...b }));
