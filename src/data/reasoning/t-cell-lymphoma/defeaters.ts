import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function limit(key: string, suffix: string, statement: string, result = key): Defeater {
  return {
    id: id(key + "-" + suffix), target: { claim: id(key) }, kind: "undercutting",
    status: "open", statement, basis: { result: id(result) },
  };
}

const noControl = (key: string) => limit(key, "no-control",
  "There was no comparison group. This study cannot show an overall survival benefit or establish superiority over another treatment.");
const surrogate = (key: string, result = key) => limit(key, "surrogate",
  "This surrogate endpoint cannot establish an overall survival benefit.", result);

export const defeaters: Defeater[] = [
  ...["nlg-os", "propel-orr", "romidepsin-orr", "belief-orr", "vorinostat-orr"].map(noControl),
  ...["propel-orr", "romidepsin-orr", "belief-orr", "vorinostat-orr", "alcanza-orr4", "lumiere-orr"].map(key => surrogate(key)),
  surrogate("ro-pfs", "ro-pfs-hr"),
  surrogate("lumiere-pfs", "lumiere-pfs-hr"),
  surrogate("oracle-pfs", "oracle-pfs-hr"),
  surrogate("mavoric-pfs", "mavoric-pfs-hr"),
  {
    ...surrogate("echelon-pfs", "echelon-pfs-hr"), status: "resolved",
    resolution: { basis: { claim: id("echelon-os") }, statement: "The exploratory update reported overall survival separately." },
  },
  {
    ...surrogate("act-efs"), status: "resolved",
    resolution: { basis: { claim: id("act-os") }, statement: "The overall survival comparison showed no clear benefit." },
  },
  {
    ...limit("aatt-harm", "selection", "Only people who reached transplant contributed to this comparison. They may differ for reasons other than the transplant."),
    basis: { quote: {
      label: "AATT transplant recipients", url: "https://pubmed.ncbi.nlm.nih.gov/39270145/", checkedOn: "2026-12-12",
      text: "Among patients undergoing alloSCT (n = 26) or autoSCT (n = 41) on study, the cumulative progression/relapse rate was 8% (95% CI, 0 to 19) and 55% (95% CI, 35 to 74).",
    } },
  },
  {
    ...limit("oracle-pfs", "primary", "The planned test failed despite the numerical difference in medians.", "oracle-pfs-hr"),
    basis: { quote: {
      label: "ORACLE interpretation", url: "https://pubmed.ncbi.nlm.nih.gov/38796193/", checkedOn: "2026-12-12",
      text: "Although the pre-specified primary outcome of the trial was not met, the favourable safety profile suggests that azacitidine could add to the treatment options in these difficult to treat diseases especially in combination with other drugs.",
    } },
  },
];
