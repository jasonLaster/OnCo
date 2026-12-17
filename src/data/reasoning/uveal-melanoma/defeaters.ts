import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

const checkedOn = "2026-12-12";
const quote = (label: string, pmid: string, text: string): Defeater["basis"] =>
  ({ quote: { label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text, checkedOn } });

function limit(key: string, suffix: string, statement: string, status: Defeater["status"], basis: Defeater["basis"],
  kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: id(`${key}-${suffix}`), target: { claim: id(key) }, kind, status, statement, basis };
}

const oneArm = (key: string, result: string, statement: string) => limit(key, "no-control", statement, "open", { result: id(result) });

export const defeaters: Defeater[] = [
  limit("coms-5y-os", "size", "COMS compared the two treatments only in medium-sized choroidal tumours.", "residual",
    quote("COMS tumour size", "11158813", "Patients enrolled in the Collaborative Ocular Melanoma Study randomized trial of I(125) brachytherapy versus enucleation had choroidal melanoma of at least 2.5 mm but no more than 10.0 mm in apical height, and no more than 16.0 mm in largest basal dimension.")),
  limit("coms-12y-melanoma-death", "follow-up", "Only some participants could be followed for 12 years, and death from confirmed spread was numerically higher after brachytherapy at that point.", "residual",
    quote("COMS twelve-year follow-up", "17159027", "Of 515 patients eligible for 12 years of follow-up, 231 (45%) were alive and clinically cancer free 12 years after treatment.")),
  limit("local-choice", "melanoma-deaths", "At 12 years, deaths with confirmed spread of the melanoma were numerically higher after the radiation plaque than after removal of the eye. Overall deaths did not show a difference.", "residual",
    { claim: id("coms-12y-melanoma-death") }),
  limit("202-os", "population", "The trial enrolled only HLA-A*02:01-positive people who had not been treated for spread disease.", "residual",
    quote("IMCgp100-202 eligibility", "34551229", "In this open-label, phase 3 trial, we randomly assigned previously untreated HLA-A*02:01-positive patients with metastatic uveal melanoma in a 2:1 ratio")),
  {
    id: id("later-tebentafusp-no-control"),
    target: { claim: id("later-tebentafusp"), assumption: "untreated-effect-holds-after-prior-therapy" },
    kind: "undercutting", status: "open",
    statement: "No study cited here compared tebentafusp with anything, or ran without a control group, in previously treated people. The survival result comes from untreated people.",
    basis: quote("IMCgp100-202 eligibility", "34551229", "In this open-label, phase 3 trial, we randomly assigned previously untreated HLA-A*02:01-positive patients with metastatic uveal melanoma in a 2:1 ratio"),
  },
  ...["scandium-orr", "scandium-pfs"].map(key => limit(key, "survival", "Response and time without progression are surrogates. The same trial did not show a clear overall survival benefit.", "residual",
    { result: id("scandium-os-24m") })),
  oneArm("focus-orr", "focus-orr", "Everyone in this analysis had the perfusion. Without a comparison group, the response rate cannot show a gain in overall survival or that it beats another treatment."),
  limit("focus-orr", "amended", "FOCUS began as a randomised comparison and was changed to one group. The comparison from the randomised part was treated as exploratory.", "residual",
    quote("FOCUS design change", "40192993", "Due to slow enrollment and patient reluctance to receive BAC treatment, the study design was amended to a single-arm Melphalan/HDS study, and all efficacy analyses of the randomized study were treated as exploratory.")),
  oneArm("focus-safety", "focus-thrombocytopenia", "These rates come from a study without a comparison group."),
  limit("chopin-pfs", "survival", "The primary measure was time without progression, a surrogate. This report does not show longer overall survival with the combination.", "open",
    { result: id("chopin-pfs-hr") }),
  limit("chopin-pfs", "single-centre", "One centre randomised a small number of people in a phase 2 trial.", "residual",
    quote("CHOPIN design", "41785896", "In this investigator-initiated, single-centre, open-label, randomised, phase 2 trial")),
  oneArm("gem-os", "gem-os-12m", "Everyone received nivolumab and ipilimumab. Without a comparison group, these figures cannot show that the pair lengthens life."),
  oneArm("gem-pfs", "gem-pfs-median", "Everyone received the same treatment. There was no comparison group."),
  limit("nivo-ipi-safety", "no-control", "The study had no comparison group, so the excess risk over another treatment is unknown.", "open",
    quote("Pelster design", "33125309", "We conducted a phase II study of nivolumab with ipilimumab in patients with metastatic uveal melanoma. Any number of prior treatments was permitted.")),
];
