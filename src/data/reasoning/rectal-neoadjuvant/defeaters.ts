import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "rectal-rapido-local-tradeoff", target: { claim: "rectal-rapido-failure" }, kind: "undercutting", status: "residual",
    statement: "The composite includes distant spread, a new colorectal primary and treatment-related death. Its reduction cannot establish better pelvic control.",
    basis: { claim: "rectal-rapido-recurrence" },
  },
  {
    id: "rectal-rapido-local-power", target: { claim: "rectal-rapido-lrf" }, kind: "undermining", status: "residual",
    statement: "The nonsignificant difference in overall locoregional failure cannot establish equal local control.",
    basis: { quote: { label: "RAPIDO update, Statistics", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10481913/", checkedOn: "2026-12-11",
      text: "The RAPIDO trial was powered for the primary endpoint (DrTF) but not for any secondary endpoints, including LRF reported here." } },
  },
  {
    id: "rectal-rapido-selected-resections", target: { claim: "rectal-rapido-recurrence" }, kind: "undercutting", status: "residual",
    statement: "Resection status was determined after randomization. The recurrence analysis includes two unoperated patients with progression alongside the resections, explaining the control denominator of 428 versus 426 resections.",
    basis: { result: "rapido-lrr" },
  },
  {
    id: "rectal-prodige-postoperative", target: { claim: "rectal-prodige-dfs" }, kind: "undercutting", status: "residual",
    statement: "The strategies differed in postoperative treatment duration as well as induction. Neither arm tested omitting chemotherapy after surgery.",
    basis: { quote: { label: "PRODIGE 23 update, Patients and methods", url: "https://pubmed.ncbi.nlm.nih.gov/38986769/", checkedOn: "2026-12-11",
      text: "The study design, participants, and primary endpoint DFS have been reported for this multicenter, randomized, open-label, phase III trial investigating the neoadjuvant chemotherapy with mFOLFIRINOX (6 cycles) followed by chemoradiotherapy, surgery, and adjuvant chemotherapy (6 cycles), versus chemoradiotherapy, surgery, and adjuvant chemotherapy (12 cycles) in patients with locally advanced rectal adenocarcinoma under peritoneal reflection on magnetic resonance imaging, and staged cT3/T4." } },
  },
  {
    id: "rectal-opra-historical", target: { claim: "rectal-opra-dfs" }, kind: "undercutting", status: "residual",
    statement: "OPRA compared each sequence with a historical benchmark. Similar disease-free survival estimates do not establish equivalence.",
    basis: { quote: { label: "OPRA, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/35483010/", checkedOn: "2026-12-11",
      text: "The trial was designed as two stand-alone studies with disease-free survival (DFS) as the primary end point for both groups, with a comparison to a null hypothesis on the basis of historical data." } },
  },
  {
    id: "rectal-opra-selection", target: { claim: "rectal-opra-preservation" }, kind: "undercutting", status: "residual",
    statement: "Treatment sequence was randomized. The decision to observe depended on response, so these data cannot establish the safety of deferring surgery for an unselected patient.",
    basis: { quote: { label: "OPRA update, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/37883738/", checkedOn: "2026-12-11",
      text: "Patients who achieved a complete or near-complete response after finishing treatment were offered watch-and-wait (WW). Total mesorectal excision (TME) was recommended for those who achieved an incomplete response." } },
  },
  {
    id: "rectal-prospect-selection", target: { claim: "rectal-prospect-dfs" }, kind: "undercutting", status: "residual",
    statement: "The trial excluded T4 disease, threatened radial margins and bulky nodal disease. Noninferiority in selected surgical candidates cannot justify routinely omitting radiation elsewhere.",
    basis: { quote: { label: "PROSPECT, Trial design and patients", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10775881/", checkedOn: "2026-12-11",
      text: "Patients with T4 tumors, four or more pelvic lymph nodes with a short axis larger than 10 mm, or tumor visible within 3 mm of the radial margin seen on baseline pelvic imaging were ineligible." } },
  },
  {
    id: "rectal-dmmr-completers", target: { claim: "rectal-dmmr-response" }, kind: "undercutting", status: "residual",
    statement: "The response denominator counts treatment completers. A clinical response at completion does not establish lasting control or a pathological response in a resection specimen.",
    basis: { claim: "rectal-dmmr-sustained" },
  },
  {
    id: "rectal-dmmr-comparison", target: { claim: "rectal-dmmr-sustained" }, kind: "undercutting", status: "residual",
    statement: "The sustained response count at data lock gives neither a failure rate among the remaining patients nor a comparative survival effect.",
    basis: { claim: "rectal-no-dostarlimab-vs-crt" },
  },
];
