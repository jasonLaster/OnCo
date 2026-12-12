import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { AFTER_PEMBRO, BREAST, BREAST_RT, CONVENTIONAL, INTEGRATED, LOCAL, LUMINA, NODAL, OLDER, PMRT, PRIME, RECONSTRUCTION } from "./situations";

const ipsilateral = "ipsilateral-breast-tumour-recurrence";
const age = (min: number) => ({ dimension: "ageBand" as const, min, unit: "years" });
function bind(id: string, population: Situation, endpoint: Endpoint, regimen: string,
  extra: Pick<ResultBindingInput, "intervention" | "comparatorKind" | "sourceInterval"> = {}): ResultBindingInput & { population: Situation } {
  return { result: "brt-" + id, population, endpoint, regimen, comparatorKind: "active", ...extra };
}

export const bindings = [
  ...["boost-5y", "boost-20y"].map(id => bind(id, CONVENTIONAL, ipsilateral, "16 Gy boost versus no boost")),
  bind("boost-os", CONVENTIONAL, "overall-survival", "16 Gy boost versus no boost"),
  bind("fibrosis", CONVENTIONAL, "late-normal-tissue-effect", "16 Gy boost versus no boost"),
  bind("import", INTEGRATED, ipsilateral, "48 or 53 Gy to the tumour bed versus a sequential boost"),
  bind("rtog", INTEGRATED, ipsilateral, "Concurrent boost during 15 fractions versus sequential boost after 16 or 25"),
  ...["fast-5y", "fast-10y"].map(id => bind(id, LOCAL, ipsilateral, "26 Gy in five fractions versus 40 Gy in 15")),
  bind("fast-late", LOCAL, "late-normal-tissue-effect", "26 or 27 Gy in five fractions versus 40 Gy in 15"),
  bind("start", { ...LOCAL, breastReconstruction: ["none"] }, "locoregional-recurrence", "40 Gy in 15 fractions versus 50 Gy in 25"),
  bind("hypog", NODAL, "late-normal-tissue-effect", "40 Gy in 15 fractions versus 50 Gy in 25"),
  bind("pmrt", PMRT, "locoregional-recurrence", "43.5 Gy in 15 fractions versus 50 Gy in 25 including nodes"),
  bind("charm", RECONSTRUCTION, "reconstruction-complication", "42.56 Gy in 16 fractions versus 50 Gy in 25"),
  bind("fabrec", { ...PMRT, breastReconstruction: ["implant"] }, "quality-of-life", "16 fractions versus 25 after immediate reconstruction"),
  bind("heart", BREAST, "cardiac-event", "Per gray of mean heart dose", { comparatorKind: "none" }),
  bind("prime-local", PRIME, "local-recurrence", "Endocrine therapy without versus with breast irradiation", { sourceInterval: age(65) }),
  bind("prime-os", PRIME, "overall-survival", "Endocrine therapy without versus with breast irradiation", { sourceInterval: age(65) }),
  bind("lumina", LUMINA, ipsilateral, "Endocrine therapy alone", { comparatorKind: "none", sourceInterval: age(55) }),
  bind("calgb", OLDER, "locoregional-recurrence-free", "Tamoxifen alone versus tamoxifen with irradiation"),
  bind("europa", { ...OLDER, receptorStatus: ["hr-positive-her2-negative"] }, "quality-of-life", "Breast irradiation alone versus endocrine therapy alone"),
  bind("pembro", AFTER_PEMBRO, "adverse-event", "Concurrent pembrolizumab versus radiotherapy alone", { intervention: ["pembrolizumab", BREAST_RT] }),
];
