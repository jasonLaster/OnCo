import type { Defeater } from "@/lib/reasoning/argument";
import { all } from "./cohorts";

function limit(id: string, target: string, status: "open" | "residual", statement: string, basis: Defeater["basis"]): Defeater {
  return { id: all(id), target: { claim: all(target) }, kind: "undercutting", status, statement, basis };
}
// A sentence from the abstract links to PubMed. One from the article body links to the open copy that holds it.
function quote(pmid: string, label: string, text: string, url = "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/") {
  return { quote: { label, text, url, checkedOn: "2026-12-11" } };
}
const phallconArticle = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11082750/";
const towerArticle = "https://pmc.ncbi.nlm.nih.gov/articles/PMC5881572/";
const noControl = "There was no comparison group. These results cannot show that this treatment does better than another.";

export const defeaters: Defeater[] = [
  { id: "all-phallcon-efs-context", kind: "undercutting", status: "residual",
    target: { claim: "all-phallcon-efs", result: "all-phallcon-efs" }, basis: { result: "all-phallcon-efs" },
    statement: "The planned number of events had not occurred at this analysis." },
  { id: "all-phallcon-os-context", kind: "undercutting", status: "residual",
    target: { claim: "all-phallcon-os", result: "all-phallcon-os" }, basis: { result: "all-phallcon-os" },
    statement: "The planned number of events had not occurred at this analysis." },
  limit("e1910-early", "e1910-os", "residual", "The survival result comes from an interim analysis.",
    quote("39047240", "E1910 report", "third efficacy interim analysis")),
  limit("phallcon-cardiac", "phallcon-aoe", "residual", "People with serious heart or blood vessel disease could not join. The rates may not hold for them.",
    quote("38722621", "PhALLCON discussion", "without serious cardiovascular comorbidities (per study protocol)", phallconArticle)),
  limit("phallcon-immature", "phallcon-mrdcr", "residual", "A higher rate of remission without residual disease had not yet been shown to lengthen survival.",
    quote("38722621", "PhALLCON results", "the prespecified number of events for statistical analysis of survival end points had not occurred", phallconArticle)),
  limit("phallcon-comparator", "phallcon-mrdcr", "residual", "The comparison was with imatinib. It does not show how ponatinib compares with dasatinib.",
    quote("38722621", "PhALLCON discussion", "it is unclear how the current findings compare with second-generation tyrosine kinase inhibitors in the absence of a head-to-head randomized trial", phallconArticle)),
  limit("a2820-crossover", "a2820-efs", "residual", "Some people in the control group could switch to the new treatment, and follow-up was short.",
    quote("42874102", "GIMEMA ALL2820 methods", "A crossover to the intervention group was allowed for patients with persistence or reappearance of measurable residual disease in the control group.")),
  limit("dalba-no-control", "dalba-os", "open", noControl, { result: all("dalba-os") }),
  limit("dalba-dfs-no-control", "dalba-dfs", "open", noControl, { result: all("dalba-dfs") }),
  limit("dalba-ikzf1", "dalba-dfs", "residual", "Outcomes were worse for people whose disease carried a particular set of gene deletions, named IKZF1 plus.",
    quote("38127722", "D-ALBA long-term report", "A significantly worse outcome was recorded for IKZF1plus patients.")),
  limit("tower-withdrawals", "tower-os", "residual", "More people assigned to chemotherapy left before receiving any treatment.",
    quote("28249141", "TOWER report", "109 of 134 patients [81%] received standard chemotherapy", towerArticle)),
  limit("inovate-mrd-selected", "inovate-mrd", "residual", "Only people who reached remission are counted, so the two groups are no longer the ones formed by chance.",
    quote("27292104", "INO-VATE report", "Among the patients who had complete remission")),
  limit("inovate-early-boundary", "inovate-os", "residual", "The first report did not meet its planned threshold for a survival benefit. The final report used follow-up of the same trial.",
    quote("27292104", "INO-VATE first report", "the hazard ratio was 0.77 (97.5% CI, 0.58 to 1.03) (P=0.04)")),
  limit("inovate-vod-risk", "inovate-vod-hsct", "residual", "The risk was higher after certain transplant preparation and with a raised bilirubin. These patterns were found after the fact.",
    quote("28687420", "INO-VATE liver analysis", "conditioning with two alkylating agents (p=0·015 vs one alkylating agent) and last available pre-HSCT bilirubin concentration of greater than or equal to the upper limit of normal")),
  limit("zuma3-no-control", "zuma3-cr", "open", noControl, { result: all("zuma3-cr") }),
  limit("zuma3-os-no-control", "zuma3-os", "open", noControl, { result: all("zuma3-os") }),
  limit("zuma3-infused", "zuma3-cr", "residual", "Results count only people who received the infusion. Some who enrolled never did.",
    quote("34097852", "ZUMA-3 report", "KTE-X19 was successfully manufactured for 65 (92%) patients and administered to 55 (77%).")),
  limit("eliana-no-control", "eliana-orr", "open", noControl, { result: all("eliana-orr") }),
  limit("eliana-os-no-control", "eliana-os-12m", "open", noControl, { result: all("eliana-os-12m") }),
  limit("eliana-infused", "eliana-orr", "residual", "The rate counts only people who received the infusion.",
    quote("29385370", "ELIANA report", "75 patients received an infusion of tisagenlecleucel and could be evaluated for efficacy")),
  limit("aall0434-radiation", "aall0434-dfs", "residual", "Most patients also had radiotherapy to the head, which some current protocols leave out.",
    quote("32813610", "AALL0434 methods", "All patients, except those with low-risk disease, received cranial irradiation.")),
  limit("ukall14-single-course", "ukall14-efs", "residual", "The adult trial gave a single course, so it does not test a longer course of the drug.",
    quote("42824995", "UKALL14 title", "One cycle of nelarabine given after induction is well tolerated but does not improve outcome")),
];
