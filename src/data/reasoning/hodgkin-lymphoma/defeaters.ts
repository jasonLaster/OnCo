import type { Defeater } from "@/lib/reasoning/argument";
import { chl } from "./cohorts";

function limit(id: string, target: string, statement: string, basis: Defeater["basis"]): Defeater {
  return { id: chl(id), target: { claim: chl(target) }, kind: "undercutting", status: "residual", statement, basis };
}
function quote(pmid: string, label: string, text: string) {
  return { quote: { label, text, url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/", checkedOn: "2026-12-11" } };
}

export const defeaters: Defeater[] = [
  limit("hd10-factorial", "hd10-regimens", "The published chemotherapy rates pool radiation doses. They cannot give the absolute difference between the two complete regimens.", { result: chl("hd10-cycles") }),
  limit("hd10-late", "hd10-toxicity", "The acute toxicity comparison leaves late effects unresolved.",
    quote("20818855", "HD10 conclusion", "Long-term effects of these treatments have not yet been fully assessed.")),
  limit("hd16-cutoff", "hd16-pfs", "This per-protocol comparison used a Deauville score below three for a negative scan.",
    quote("31498753", "HD16 methods", "omitting involved-field radiotherapy after negative PET-2 (Deauville score < 3)")),
  limit("h10-risk", "h10-u", "Failure to establish non-inferiority does not prove that the treatments differ in the unfavourable group.", { result: chl("h10-u") }),
  limit("h10-later", "h10-pos", "The advantage with escalation at five years was no longer statistically significant at ten years.",
    quote("37967311", "H10 preplanned ten-year follow-up", "In ePET-positive patients, the difference in terms of PFS between standard ABVD and intensified BEACOPPesc was no longer statistically significant")),
  limit("swog-follow-up", "swog-pfs", "Early disease control leaves longer-term survival uncertain.", { result: chl("swog-os") }),
  limit("swog-older", "swog-pfs",
    "The overall estimate pools ages. The subgroup aged sixty or older favoured nivolumab plus AVD, but the finding applies to people fit enough for combination chemotherapy with an anthracycline.",
    { quote: { label: "S1826 older subgroup, conclusion", checkedOn: "2026-12-12", url: "https://pubmed.ncbi.nlm.nih.gov/40523203/",
      text: "N-AVD was better tolerated and more effective than BV-AVD and is therefore a new standard of care for older patients with advanced-stage cHL fit for anthracycline-based combination therapy." } }),
  limit("hd21-scope", "hd21-pfs", "The estimate includes selected patients with stage II disease as well as stages III and IV. It cannot establish benefit in older adults.",
    quote("38971175", "HD21 eligibility", "Eligible patients were adults (aged ≤60 years) with newly diagnosed, advanced-stage, classical Hodgkin lymphoma (ie, Ann Arbor stage III/IV, stage II with B symptoms, and either one or both risk factors of large mediastinal mass and extranodal lesions).")),
  limit("echelon-prophylaxis", "echelon-fever", "Growth factor prevention was recommended after the excess of fever with neutropenia emerged. The observed rates reflect that change.",
    quote("35830649", "ECHELON-1 follow-up", "Primary prophylaxis with granulocyte colony-stimulating factor was recommended after an increased incidence of febrile neutropenia was observed with A+AVD.")),
  limit("rathl-later", "rathl-pfs", "With longer follow-up the confidence interval fell within the prespecified margin, supporting omission after a negative scan.",
    quote("37883739", "RATHL long-term follow-up", "The 1.3% difference in 3-year PFS (95% CI, -3.0 to 4.7) between ABVD and doxorubicin, vinblastine, and dacarbazine (AVD) now falls within the predefined noninferiority margin.")),
  limit("aethera-prior", "aethera-pfs", "The trial excluded previous brentuximab vedotin, so benefit after prior exposure remains uncertain.",
    { quote: { label: "AETHERA exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT01100502", text: "Previous treatment with brentuximab vedotin" } }),
  limit("keynote-prior", "keynote-pfs", "The trial required measurable disease and excluded prior checkpoint therapy. Patients previously given brentuximab vedotin had to have responded to it.",
    { quote: { label: "KEYNOTE-204 exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT02684292", text: "Has received prior therapy with an anti-programmed cell death-1 (anti-PD-1), anti-PD-ligand 1 (anti-PD-L1), anti-PD-L2" } }),
  limit("keynote-survival", "keynote-pfs", "Overall survival was not analysed in this interim report.",
    quote("33721562", "KEYNOTE-204 interim analysis", "The dual primary endpoints assessed in the intention-to-treat population were progression-free survival as assessed by blinded independent central review, and overall survival (not analysed at this interim analysis).")),
];
