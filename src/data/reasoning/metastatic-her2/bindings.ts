import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { active, brain, firstClear, later, metastatic, stable, untreated } from "./situations";

export const thp = ["pertuzumab", "trastuzumab", "docetaxel"];
export const tdxd = ["trastuzumab-deruxtecan"];
export const triplet = ["tucatinib", "trastuzumab", "capecitabine"];
export const cleo = { intervention: thp, comparator: ["trastuzumab", "docetaxel"] };
// NCT04784715 arm C allowed either paclitaxel or docetaxel. The drug array
// holds the common antibodies, since listing both taxanes would imply both were given.
export const db09 = { intervention: [...tdxd, "pertuzumab"], comparator: ["trastuzumab", "pertuzumab"],
  regimen: "T-DXd plus pertuzumab versus trastuzumab and pertuzumab with paclitaxel or docetaxel" };
export const db03 = { intervention: tdxd, comparator: ["trastuzumab-emtansine"] };
export const climb = { intervention: triplet, comparator: ["trastuzumab", "capecitabine"] };

const pfs = "progression-free-survival";
const os = "overall-survival";
const safety = "adverse-event";
function bind(population: Situation, arms: Pick<ResultBindingInput, "intervention" | "comparator" | "regimen">,
  comparatorKind: ResultBindingInput["comparatorKind"]) {
  return (endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(result => ({ result, population, endpoint, ...arms, comparatorKind }));
}

// CLEOPATRA excluded current CNS metastases (NCT00567190). DB09 allowed
// clinically inactive disease. DB03 included some asymptomatic lesions without
// prior local treatment (PMID 38796287), so its ITT estimate is not a stable-only estimate.
// NCT03529110 defines PFS from enrolment and OS from first dose. Early relapse
// after perioperative treatment was eligible. DB12 also included people without
// prior metastatic therapy (Table 1). Leave stage open for locally advanced disease.
const advanced: Situation = { cancer: metastatic.cancer, receptorStatus: metastatic.receptorStatus };
const firstLine: Situation = { ...advanced, phase: ["metastatic-first-line"] };
const pretreated: Situation = { ...advanced, phase: metastatic.phase };
const cleopatra = bind(firstClear, cleo, "placebo");
const breast09 = bind(firstLine, db09, "active");
const breast03 = bind(pretreated, db03, "active");
const her2climb = (population: Situation) => bind(population, climb, "placebo");
const allClimb = her2climb({ ...advanced, phase: later.phase });
const breast12 = (group: Situation) => bind({ ...pretreated, cnsMetastasisStatus: group.cnsMetastasisStatus }, { intervention: tdxd }, "none");

// CNS PFS has its own result definition throughout. Both types of
// progression use the existing PFS family. They are never successive data cuts.
export const bindings: ResultBindingInput[] = [
  ...cleopatra(pfs, "mher2-cleo-pfs"),
  ...cleopatra(os, "mher2-cleo-os-2013", "mher2-cleo-os-2020", "mher2-cleo-os-8y"),
  ...breast09(pfs, "mher2-db09-pfs"),
  ...breast09(safety, "mher2-db09-ild"),
  ...breast03(pfs, "mher2-db03-pfs-2022", "mher2-db03-pfs-2023"),
  ...breast03(os, "mher2-db03-os-2022", "mher2-db03-os-2023", "mher2-db03-os-2024"),
  ...breast03(safety, "mher2-db03-ild"),
  ...allClimb(pfs, "mher2-climb-pfs-primary", "mher2-climb-pfs-itt"),
  ...allClimb(os, "mher2-climb-os-2020", "mher2-climb-os-final"),
  ...her2climb(active)(pfs, "mher2-climb-active-cns-2020", "mher2-climb-active-cns"),
  ...her2climb(active)(os, "mher2-climb-active-os-2020", "mher2-climb-active-os"),
  ...her2climb(stable)(pfs, "mher2-climb-stable-cns"),
  ...her2climb(stable)(os, "mher2-climb-stable-os"),
  ...her2climb(untreated)(pfs, "mher2-climb-untreated-cns"),
  ...her2climb(untreated)(os, "mher2-climb-untreated-os"),
  ...breast12(brain)(pfs, "mher2-db12-brain-pfs", "mher2-db12-brain-cns"),
  ...breast12(active)(pfs, "mher2-db12-active-pfs", "mher2-db12-active-cns"),
  ...breast12(stable)(pfs, "mher2-db12-stable-pfs", "mher2-db12-stable-cns"),
  ...breast12(brain)(safety, "mher2-db12-ild"),
  ...bind(later, { intervention: triplet }, "none")(pfs, "mher2-post-tdxd-pfs"),
];
