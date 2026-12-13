import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims";
import { cup } from "./cohorts";

function open(id: string, issue: string, statement: string): Defeater {
  const claim = cup(id);
  return { id: claim + "-" + issue, target: { claim }, status: "open", statement,
    kind: "undercutting", basis: { result: claim } };
}

export const defeaters: Defeater[] = [
  ...["nivo", "nivo-pfs", "nivo-os", "her2", "lung"].map((id): Defeater => ({
    id: cup(id) + "-no-control", target: { claim: cup(id) }, kind: "undermining", status: "open",
    basis: { result: id === "lung" ? "ovrec-dpt02-ild" : cup(id) },
    statement: id === "lung"
      ? "The study counted lung inflammation across all treated groups. Without a control group, it cannot show how the risk compares with another treatment."
      : id === "her2"
        ? "DESTINY-PanTumor02 had no control group. The response rate spans several cancers and cannot establish the effect in CUP alone."
        : "NivoCUP had no control group. These observations cannot establish a benefit over chemotherapy or supportive care.",
  })),
  { id: cup("nivo-safety"), target: { claim: cup("nivo") }, status: "open", kind: "undercutting",
    statement: "The study reported no treatment-related deaths. A small study cannot rule out rare serious harms.",
    basis: { quote: { label: "NivoCUP safety report", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/34843940/",
      text: "Adverse events were consistent with the known safety profile of nivolumab. No treatment-related death was observed." } } },
  open("her2", "surrogate", "A response can be temporary. The study did not establish a survival advantage over other treatments."),
  open("nivo", "surrogate", "Tumour shrinkage may be temporary. The main analysis excluded the exploratory untreated group."),
  open("huebner", "design", "The primary endpoint combined treatment delivery and survival. The study did not establish superiority on survival."),
  open("hayashi", "selection", "The efficacy analysis included fewer people than the trial randomised. A non-significant difference cannot establish equivalence."),
  open("fudan", "setting", "One centre used a particular test and set of treatments. This result may differ with another test or different local access to treatment."),
  open("fudan", "surrogate", "Longer progression-free survival at one centre does not establish an overall survival advantage."),
  { id: cup("primary-selection"), target: { claim: cup("primary") }, status: "open", kind: "undercutting",
    statement: "The trial randomised only people with disease control after induction and good performance status. It cannot establish a benefit from skipping induction or switching after early progression.",
    basis: { quote: { label: "CUPISCO eligibility", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/39096924/",
      text: "Patients with central eligibility review-confirmed disease (acceptable histologies included adenocarcinoma and poorly differentiated carcinoma) and an Eastern Cooperative Oncology Group performance status of 0 or 1, evaluated by CGP, who reached disease control after three cycles of standard first-line platinum-based chemotherapy were randomly assigned 3:1 via a block-stratified randomisation procedure to MGT versus chemotherapy continuation for at least three further cycles." } } },
  { id: cup("updated-strategy"), target: { claim: cup("updated") }, status: "open", kind: "undercutting",
    statement: "The update follows the original randomised groups. The study compared strategies and cannot establish how well each matched drug works.",
    basis: { quote: { label: "CUPISCO treatment groups", checkedOn, url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13682720/",
      text: "In the experimental arm, patients with actionable molecular profiles received targeted therapy/atezolizumab monotherapy and patients without received atezolizumab plus chemotherapy." } } },
  open("survival", "precision", "The study was not powered to test overall survival. Its confidence interval includes no effect."),
  { id: cup("toxicity-exposure"), target: { claim: cup("toxicity") }, status: "open", kind: "undercutting",
    statement: "People in the guided group spent longer on treatment. The primary report found similar or lower rates per time at risk, a different measure from the percentage of people affected.",
    basis: { quote: { label: "CUPISCO primary safety analysis", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/39096924/",
      text: "Related adverse event rates per 100-patient-years at risk were generally similar or lower with MGT versus chemotherapy." } } },
  { id: cup("gefcapi-abstract"), target: { claim: cup("gefcapi") }, status: "open", kind: "undermining",
    statement: "The study reported results in a conference abstract. Some people assigned to testing did not receive the predicted treatment.",
    basis: { quote: { label: "GEFCAPI 04 conference abstract", checkedOn, url: "https://doi.org/10.1093/annonc/mdz394",
      text: "Treatment was tailored by molecular test results in 91/123 arm B pts (74%)." } } },
  { id: cup("protocol-strategy"), target: { claim: cup("protocol") }, status: "open", kind: "undercutting",
    statement: "A protocol match does not establish benefit, approval or local access for an individual alteration.",
    basis: { claim: cup("updated") } },
];
