import type { Defeater } from "@/lib/reasoning/argument";

const quote = (label: string, url: string, text: string) => ({ quote: { label, url, text, checkedOn: "2026-12-11" } });
const pubmed = (pmid: string, label: string, text: string) => quote(label, `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text);

export const defeaters: Defeater[] = [
  {
    id: "mst-distance-small-group", target: { claim: "mst-distance-letter" }, kind: "undermining", status: "residual",
    statement: "Only four patients were in the closer group. A single recurrence can change the percentage substantially, and the original regression analysis found no significant predictors.",
    basis: { quote: { label: "Frey and colleagues, original MRI analysis", url: "https://pubmed.ncbi.nlm.nih.gov/30907805/",
      text: "No factors were significant in regression analysis.", checkedOn: "2026-12-12" } },
  },
  {
    id: "mst-distance-transfer", target: { claim: "mst-distance-letter" }, kind: "undercutting", status: "residual",
    statement: "The letter discusses patients with MRI measurements who already had nipple preservation. The series cannot predict how removing the nipple would change recurrence risk.",
    basis: { result: "mst-mri-distance" },
  },
  {
    id: "mst-direct-selection", target: { claim: "mst-direct" }, kind: "undermining", status: "residual",
    statement: "The conservation group had specific imaging and distance requirements. These criteria limit comparisons with the endoscopic group and transfer to patients with multiple foci.",
    basis: quote("Direct comparison, inclusion criteria", "https://pmc.ncbi.nlm.nih.gov/articles/PMC5374499/",
      "Nonetheless, patients undergoing BCS met the following criteria: 1) tumor location more than 2 cm away from the nipple areola margin; 2) absence of multicentric lesions suggested by preoperative ultrasound or mammography; 3) absence of history of breast radiotherapy; and 4) signs of improved appearance according to tumor size and breast volume."),
  },
  {
    id: "mst-selection-by-location", target: { claim: "mst-cochrane-os" }, kind: "undermining", status: "residual",
    statement: "Preferential selection of smaller, more peripheral tumours for nipple preservation could make survival look better even if the operation has no effect on survival.",
    basis: quote("Oncoplastic Breast Consortium, predictors of nipple involvement", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/",
      "Tumor size, tumor-nipple distance, extensive DCIS component and multicentricity are consistent predictors of nipple involvement"),
  },
  {
    id: "mst-pooled-comparators", target: { claim: "mst-cochrane-os" }, kind: "undercutting", status: "residual",
    statement: "The updated review reported a survival association favouring nipple preservation against a mixed comparator. It cannot resolve the skin-sparing comparison alone.",
    basis: pubmed("42252358", "Updated review, results", "9 studies reporting OS demonstrated a significant pooled risk difference of 2.1% favoring NSM over MRM/SSM (95% CI 0.0-4.3%, p = 0.047)"),
  },
  {
    id: "mst-series-control", target: { claim: "mst-review-local" }, kind: "undercutting", status: "residual",
    statement: "A rate after one procedure cannot measure its advantage over another. The earlier review also separated reports with and without comparison arms.",
    basis: pubmed("26242363", "Earlier review, methods", "Studies lacking comparison arms were only included in the systematic review to evaluate mean OS, DFS, LR, and nipple-areolar recurrence (NAR)."),
  },
  {
    id: "mst-no-distance-guarantee", target: { claim: "mst-close", assumption: "selection-comparable-to-matched-cohort" }, kind: "undercutting", status: "residual",
    statement: "The matched comparison does not extend to a suspicious nipple or an involved or unassessed retroareolar margin. A nonsignificant difference cannot establish equal risks.",
    basis: pubmed("33423119", "Matched cohort, conclusion", "A preoperative TND ≤ 1 cm on imaging should not be contraindicated to NSM as long as there is no involvement of NAC clinically or on imaging and if retroareolar margins are confirmed to be negative for tumor cells."),
  },
  {
    id: "mst-frozen", target: { claim: "mst-nipple-margin" }, kind: "undercutting", status: "residual",
    statement: "A frozen section behind the nipple can miss cancer. Distinguish the provisional finding during surgery from the final margin.",
    basis: pubmed("28807342", "Retroareolar frozen section study, results", "Sampling errors and diathermy artifacts explained our false-negative diagnoses."),
  },
  {
    id: "mst-prevention-boundary", target: { claim: "mst-prevention" }, kind: "undercutting", status: "residual",
    statement: "This series counted only preventive operations, even for carriers with cancer on the other side. It cannot estimate recurrence after therapeutic nipple preservation.",
    basis: pubmed("28903167", "Prophylactic series, methods", "Patients with breast cancer were included if they underwent contralateral risk-reducing mastectomy; however, only the prophylactic side was considered in the analysis."),
  },
  {
    id: "mst-pretreatment", target: { claim: "mst-asan-nipple" }, kind: "undercutting", status: "residual",
    statement: "The invasive series excluded preoperative systemic treatment. The separate chemotherapy cohort cannot measure the effect of that treatment by comparison across series.",
    basis: { result: "mst-pretreated-nipple" },
  },
  {
    id: "mst-implant-boundary", target: { claim: "mst-explant" }, kind: "undercutting", status: "residual",
    statement: "Implant removal measures a reconstructive complication. The association cannot establish a reason to omit indicated radiation or predict outcomes with tissue reconstruction.",
    basis: pubmed("25811561", "Reconstruction series, methods", "Retrospective analysis of multisurgeon consecutive implant-based reconstructions after nipple-sparing mastectomy from June of 2007 to December of 2012 was conducted at a single institution."),
  },
  {
    id: "mst-indication", target: { claim: "mst-selection" }, kind: "undermining", status: "residual",
    statement: "Confounding by indication can persist after adjustment. Smaller tumours were preferentially treated with conservation in the triple-negative studies.",
    basis: { result: "mst-tnbc" },
  },
  {
    id: "mst-new-primary", target: { claim: "mst-brca-local" }, kind: "undercutting", status: "residual",
    statement: "A new primary in the remaining breast differs from recurrence of the original cancer. The pooled local endpoint cannot assign each event to one of those causes.",
    basis: { claim: "mst-brca-guideline" },
  },
  {
    id: "mst-multiple-limits", target: { claim: "mst-multiple" }, kind: "undercutting", status: "residual",
    statement: "Z11102 had no mastectomy control. It excluded known BRCA mutations and preoperative systemic therapy. Its estimate cannot be assumed for those groups or for more extensive disease.",
    basis: quote("Z11102, methods", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/",
      "Patients with prior or concurrent contralateral disease, known BRCA mutation, or current breast implants were excluded."),
  },
  {
    id: "mst-mortality-transfer", target: { claim: "mst-mortality" }, kind: "undercutting", status: "residual",
    statement: "A general registry cannot settle survival for inherited high risk. The separate carrier studies also face selection bias.",
    basis: { claim: "mst-carrier-cpm" },
  },
];
