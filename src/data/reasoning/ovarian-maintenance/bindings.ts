import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation, SituationOrUnion } from "@/lib/reasoning/situation";
import { advanced, paolaMutation, paolaNegative, prima, response, solo, wildType, withHrd, withMutation, withoutHrd } from "./situations";

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";

// Shared chemotherapy is background. PAOLA-1 has an active comparator in both the
// maintenance question and the binding. ICON7 was open-label, GOG-0218 used placebo.
function comparison(intervention: string[], comparatorKind: ResultBindingInput["comparatorKind"], comparator: string[] = [], assay?: string) {
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, assay }));
}
const ola = comparison(["olaparib"], "placebo");
const combination = comparison(["olaparib", "bevacizumab"], "active", ["bevacizumab"]);
// PAOLA-1, https://pmc.ncbi.nlm.nih.gov/articles/PMC10982633/.
// Five central French academic laboratories tested tumour BRCA before entry.
/** Said on the survival claims so a first-line result is not read against one from treatment after recurrence. */
export const firstLineRegimen = "first-line-maintenance";
export const paolaAssay = "Myriad MyChoice HRD Plus (tumour BRCA mutation or GIS ≥42)";
const hrdCombination = comparison(["olaparib", "bevacizumab"], "active", ["bevacizumab"], paolaAssay);
const nir = comparison(["niraparib"], "placebo");
const iconAll: Situation = { cancer: "ovarian", clinicalStage: ["I", "II", "III", "IV"] };
const icon = comparison(["bevacizumab"], "observation");
const gog = comparison(["bevacizumab"], "placebo");

// PMID 38129136, Methods. Also eligible were other non-mucinous epithelial tumours
// in germline BRCA carriers, and patients with no evidence of disease after surgery.
const paola: Situation = { ...advanced, platinumResponse: ["complete-or-partial", "no-evidence-of-disease"], firstLineBevacizumab: ["given"] };
export const bindings: ResultBindingInput[] = [
  ...ola(solo, pfs, "solo1-pfs-2018", "solo1-pfs-2021"),
  ...ola(solo, os, "solo1-os-2023", "solo1-os-rate-7y"),
  ...ola(solo, ae, "solo1-ae-2021", "solo1-ae-2023", "solo1-mds-aml"),

  ...combination(paola, pfs, "paola-pfs-itt-2019", "paola-pfs-itt-2023"),
  ...hrdCombination(withHrd(paola), pfs, "paola-pfs-hrd-2019", "paola-pfs-hrd-2023"),
  ...hrdCombination(wildType(paola), pfs, "paola-pfs-wt-2019", "paola-pfs-wt-2023"),
  ...combination(paolaMutation(paola), pfs, "paola-pfs-brca-2023"),
  ...hrdCombination(paolaNegative(paola), pfs, "paola-pfs-negative-2023"),
  ...combination(paola, os, "paola-os-itt"),
  ...hrdCombination(withHrd(paola), os, "paola-os-hrd", "paola-os-hrd-5y"),
  ...hrdCombination(wildType(paola), os, "paola-os-wt", "paola-os-wt-5y"),
  ...combination(paolaMutation(paola), os, "paola-os-brca", "paola-os-brca-5y"),
  ...hrdCombination(paolaNegative(paola), os, "paola-os-negative", "paola-os-negative-5y"),
  ...combination(paola, ae, "paola-marrow-2019", "paola-marrow-2020", "paola-marrow-2022"),

  ...nir(prima(response), pfs, "prima-pfs-itt-central", "prima-pfs-itt-investigator"),
  ...nir(prima(withHrd(response)), pfs, "prima-pfs-hrd-central", "prima-pfs-hrd-investigator"),
  ...nir(prima(withMutation(withHrd(response))), pfs, "prima-pfs-brca-investigator"),
  ...nir(prima(wildType(response)), pfs, "prima-pfs-wt-investigator"),
  ...nir(prima(withoutHrd(response)), pfs, "prima-pfs-negative-investigator"),
  ...nir(prima(response), os, "prima-os-interim", "prima-os-final").map(b => ({ ...b, regimen: firstLineRegimen })),
  ...nir(prima(withHrd(response)), os, "prima-os-hrd").map(b => ({ ...b, regimen: firstLineRegimen })),
  ...nir(prima(withoutHrd(response)), os, "prima-os-negative").map(b => ({ ...b, regimen: firstLineRegimen })),
  ...nir(prima(response), ae, "prima-ae", "prima-mds-aml"),

  ...icon(iconAll, os, "icon7-rmst-itt", "icon7-os-hr-itt"),
  ...icon(iconAll, pfs, "icon7-pfs-hr-itt"),
  ...icon(advanced, os, "icon7-rmst-high", "icon7-os-hr-high"),
  ...icon(advanced, pfs, "icon7-pfs-hr-high"),
  ...gog(advanced, pfs, "gog218-pfs-throughout", "gog218-kelim-pfs-interaction"),
  ...gog(advanced, os, "gog218-os-throughout"),
  ...gog(advanced, ae, "gog218-hypertension"),
];
