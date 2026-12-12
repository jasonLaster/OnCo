import type { Defeater } from "@/lib/reasoning/argument";
import { iml } from "./cohorts";

type Status = Defeater["status"];

function limitation(id: string, claim: string, result: string, status: Status, statement: string): Defeater {
  return { id: iml(id), kind: "undercutting", status, target: { claim: iml(claim) }, basis: { result: iml(result) }, statement };
}

/** A single-arm trial read from its abstract: the design sentence is the basis for the missing comparison. */
function noControl(id: string, claim: string, pmid: string, label: string, text: string, statement: string): Defeater {
  return { id: iml(id), kind: "undercutting", status: "open", target: { claim: iml(claim) },
    basis: { quote: { label, checkedOn: "2026-12-11", text, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` } }, statement };
}

export const defeaters: Defeater[] = [
  {
    id: iml("gallium-chemotherapy-selection"), kind: "undercutting", status: "residual",
    target: { claim: iml("gallium-serious") },
    statement: "Severe infections and fatal adverse events were most frequent with bendamustine. Centres selected the chemotherapy backbone, so patient differences can contribute to the safety findings. Fatal adverse-event rates were similar between the antibody arms at final follow-up.",
    basis: { quote: {
      label: "GALLIUM chemotherapy backbone analysis", checkedOn: "2026-12-11",
      text: "Fatal events were more frequent in patients treated with bendamustine, possibly reflecting differences in patient risk profiles.",
      url: "https://pubmed.ncbi.nlm.nih.gov/29856692/",
    } },
  },
  limitation("relevance-equivalence-open", "relevance-pfs", "relevance-cr", "residual",
    "The trial was designed for superiority. Similar outcomes leave formal equivalence and non-inferiority unresolved."),
  limitation("augment-rituximab-refractory", "augment-pfs", "augment-pfs", "residual",
    "AUGMENT excluded rituximab-refractory disease. The progression-free survival estimate comes from the pooled follicular and marginal zone population."),
  limitation("zuma5-no-control", "zuma5-orr", "zuma5-orr", "open",
    "Every participant received the same CAR T-cell product. The trial leaves comparative response and survival versus a bispecific antibody unresolved."),
  limitation("elara-no-control", "elara-cr", "elara-cr", "open",
    "The single-arm design does not compare outcomes with another CAR T-cell product or a bispecific antibody."),
  limitation("mosun-no-control", "mosun-cr", "mosun-cr", "open",
    "The historical benchmark did not assign patients concurrently. Relative benefit against CAR-T or another bispecific remains unresolved."),
  limitation("triangle-superiority-limit", "triangle-ai-i", "triangle-ai-i", "residual",
    "The trial directly tested whether adding transplant was superior on failure-free survival. Its result does not prove non-inferiority for every subgroup or apply to a different BTK inhibitor."),
  limitation("echo-crossover", "echo-os", "echo-os", "residual",
    "Patients in the placebo arm could cross over to acalabrutinib after progression. The randomised survival result compares the trial strategies with that access."),
  {
    id: iml("shine-infection-signal"), kind: "undercutting", status: "residual",
    target: { claim: iml("shine-pfs") },
    statement: "The progression-free survival gain came with more high-grade adverse events and more pneumonia. Longer survival was not shown.",
    basis: { quote: {
      label: "SHINE posted serious adverse events, Pneumonia row", checkedOn: "2026-12-11",
      text: "Pneumonia", url: "https://clinicaltrials.gov/study/NCT01776840?tab=results",
    } },
  },
  limitation("sympatico-no-prior-btk", "sympatico-pfs", "sympatico-pfs", "residual",
    "The randomised cohort excluded prior BTK or BCL2 inhibition. This trial leaves efficacy of adding venetoclax after those drugs unresolved."),
  limitation("zuma2-no-control", "zuma2-orr", "zuma2-orr", "open",
    "The response estimate describes infused patients in a single-arm trial. It does not settle how CAR-T compares with pirtobrutinib or which to use first."),
  limitation("bruin-no-control", "bruin-orr", "bruin-orr", "open",
    "The study had no concurrent comparator and included people who had stopped a covalent inhibitor for different reasons. The response rate cannot rank pirtobrutinib against CAR-T."),
  limitation("zuma5-pfs-no-control", "zuma5-fl-lymphoma-pfs", "zuma5-fl-lymphoma-pfs", "open",
    "Every participant received the same CAR T-cell product. The lymphoma-specific time without progression has no concurrent comparison."),
  limitation("mosun-pfs-no-control", "mosun-pfs", "mosun-pfs", "open",
    "The single-arm cohort has no concurrent comparison, so the time without progression cannot rank mosunetuzumab against another treatment."),
  limitation("zuma2-os-no-control", "zuma2-os", "zuma2-os", "open",
    "Long-term survival describes infused patients in a single-arm trial. It cannot show how long they would have lived with another treatment."),
  noControl("acalabrutinib-no-control", "mcl-acalabrutinib-response", "29241979", "ACE-LY-004 acalabrutinib abstract",
    "In this open-label, phase 2 study, oral acalabrutinib (100 mg twice per day) was given to patients with relapsed or refractory mantle cell lymphoma, until disease progression or unacceptable toxicity.",
    "Every participant received acalabrutinib. The response rate cannot rank it against another BTK inhibitor or another treatment."),
  noControl("zanubrutinib-no-control", "mcl-zanubrutinib-response", "32461234", "Zanubrutinib phase II relapsed mantle cell lymphoma abstract",
    "Patients with relapsed/refractory MCL were enrolled in this ongoing phase II, single-arm, open-label study, and treated with oral zanubrutinib 160 mg twice daily.",
    "Every participant received zanubrutinib. The response rate cannot rank it against another BTK inhibitor or another treatment."),
];
