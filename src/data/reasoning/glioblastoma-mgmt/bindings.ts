import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { CM548, INITIAL, M, MAINTENANCE, OLDER, OLDER_M, OLDER_U, U } from "./situations";

const tmz = ["temozolomide"];
const radiation = (regimen: string) => ({ intervention: tmz, comparatorKind: "active" as const, regimen });
export const stupp = radiation("conventional radiation with or without temozolomide");
export const perry = radiation("short-course radiation with or without temozolomide");
export const noa = radiation("dose-dense temozolomide alone versus conventional radiation alone");
export const nordic = radiation("temozolomide alone versus short-course radiation alone");
// Both groups receive the same drug. The regimen carries the device contrast.
export const fields = { intervention: tmz, comparator: tmz, comparatorKind: "active" as const, regimen: "maintenance temozolomide with or without TTFields" };
export const ceteg = { intervention: ["lomustine", ...tmz], comparator: tmz, comparatorKind: "active" as const, regimen: "lomustine and temozolomide schedule versus standard chemoradiation" };
export const bev = { intervention: ["bevacizumab-glioma", ...tmz], comparator: tmz, comparatorKind: "placebo" as const, regimen: "bevacizumab versus placebo with chemoradiation" };
export const replace = { intervention: ["nivolumab"], comparator: tmz, comparatorKind: "active" as const, regimen: "nivolumab versus temozolomide with radiation" };
export const add = { intervention: ["nivolumab", ...tmz], comparator: tmz, comparatorKind: "placebo" as const, regimen: "nivolumab versus placebo with chemoradiation" };
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "comparatorKind">;

// Hegi, https://pubmed.ncbi.nlm.nih.gov/15758010/ and the pooled CE.6, NOA-08
// and Nordic methods, https://pmc.ncbi.nlm.nih.gov/articles/PMC11449086/.
// Keep the original trial classifications, without applying the reanalysis cutoff.
const hegi = "MGMT promoter methylation-specific PCR";
const quantitative = "Central MGMT promoter quantitative methylation-specific PCR";
const checkpoint = "Central MGMT promoter methylation-specific PCR";
export const mgmtAssays: Partial<Record<string, string>> = {
  "hegi-prognosis": hegi, "hegi-m": hegi, "hegi-u": hegi, "hegi-interaction": hegi,
  "perry-m": quantitative, "perry-u": quantitative, "perry-interaction": quantitative,
  "noa-m": quantitative, "noa-u": quantitative,
  "nordic-marker": quantitative, "nordic-tmz": quantitative, "nordic-rt": quantitative,
  // CheckMate 498 and 548, https://pmc.ncbi.nlm.nih.gov/articles/PMC9825306/
  // and https://pmc.ncbi.nlm.nih.gov/articles/PMC9629431/
  "cm498-os": checkpoint, "cm498-pfs": checkpoint, "cm548-os": checkpoint, "cm548-pfs": checkpoint,
  // CeTeG/NOA-09 central testing, https://pmc.ncbi.nlm.nih.gov/articles/PMC13612688/
  "ceteg-os": "Central MGMT promoter methylation-specific real-time PCR",
  "ceteg-tox": "Central MGMT promoter methylation-specific real-time PCR",
};

const bind = (id: string, population: Situation, contrast: Contrast, endpoint: ResultBindingInput["endpoint"] = "overall-survival"): ResultBindingInput =>
  ({ result: `gbm-${id}`, population, assay: mgmtAssays[id], ...contrast, endpoint });

// NOA-08 also admitted anaplastic astrocytoma. The wider cancer label triggers a note on each line.
const mixed = (s: Situation): Situation => ({ ...s, cancer: "brain-tumours" });
const mgmt = (regimen: string): Contrast => ({ comparatorKind: "none", regimen });

export const bindings: ResultBindingInput[] = [
  ...["early", "median", "final", "five"].map(id => bind(`stupp-${id}`, INITIAL, stupp)),
  bind("hegi-prognosis", INITIAL, mgmt("methylated versus unmethylated across treatment arms")),
  bind("hegi-m", M, stupp), bind("hegi-u", U, stupp), bind("hegi-interaction", INITIAL, stupp),
  bind("perry-os", OLDER, perry), bind("perry-m", OLDER_M, perry), bind("perry-u", OLDER_U, perry),
  bind("perry-interaction", OLDER, perry),
  bind("noa-os", mixed(OLDER), noa),
  bind("noa-m", mixed(OLDER_M), noa, "event-free-survival"),
  bind("noa-u", mixed(OLDER_U), noa, "event-free-survival"),
  bind("nordic-os", INITIAL, nordic),
  bind("nordic-tmz", INITIAL, mgmt("methylated versus unmethylated on temozolomide")),
  bind("nordic-rt", INITIAL, mgmt("methylated versus unmethylated on radiation")),
  bind("ef-os", MAINTENANCE, fields), bind("ef-pfs", MAINTENANCE, fields, "progression-free-survival"),
  bind("ef-skin", MAINTENANCE, fields, "adverse-event"),
  bind("ceteg-os", M, ceteg), bind("ceteg-tox", M, ceteg, "adverse-event"),
  bind("ava-os", INITIAL, bev), bind("ava-pfs", INITIAL, bev, "progression-free-survival"),
  bind("rtog-os", INITIAL, bev), bind("rtog-pfs", INITIAL, bev, "progression-free-survival"),
  bind("cm498-os", U, replace), bind("cm498-pfs", U, replace, "progression-free-survival"),
  bind("cm548-os", CM548, add), bind("cm548-pfs", CM548, add, "progression-free-survival"),
];
