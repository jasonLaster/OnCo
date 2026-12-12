import type { Defeater } from "@/lib/reasoning/argument";

const checkedOn = "2026-12-12";
const pubmed = (label: string, pmid: string) => ({ label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn });

type Basis = Defeater["basis"];
function doubt(id: string, claim: string, statement: string, basis: Basis): Defeater {
  return { id: "mpn-d-" + id, kind: "undercutting", status: "residual", target: { claim: "mpn-" + claim }, statement, basis };
}
const from = (result: string): Basis => ({ result: "mpn-" + result });

export const defeaters: Defeater[] = [
  doubt("comfort-crossover", "comfort-survival", "People in the control groups could switch to ruxolitinib, so long-term survival is not a clean randomised comparison.",
    { quote: { ...pubmed("COMFORT-I and -II pooled analysis", "28962635"), text: "All continuing patients in the control groups crossed over to ruxolitinib by the 3-year follow-up." } }),
  doubt("manifest-symptoms", "manifest-spleen", "A smaller spleen did not come with a clear extra gain in symptoms, and longer survival has not been shown.",
    { claim: "mpn-manifest-symptoms" }),
  doubt("momentum-comparator", "momentum-symptoms", "Danazol is not a JAK inhibitor, so the trial does not show how momelotinib compares with continuing or switching JAK inhibitor.",
    { quote: { ...pubmed("MOMENTUM, Lancet 2023", "36709073"), text: "We aimed to confirm the differentiated clinical benefits of momelotinib versus the active comparator danazol in JAK-inhibitor-exposed, symptomatic patients with anaemia" } }),
  doubt("persist2-population", "persist2-spleen", "The efficacy figures count only people enrolled early enough to reach week 24, not everyone randomised.",
    { quote: { ...pubmed("PERSIST-2, JAMA Oncology 2018", "29522138"), text: "Efficacy analyses were performed on the intention-to-treat efficacy population, comprising all patients with a randomization date allowing for week 24 data." } }),
  doubt("jakarta2-single-arm", "jakarta2-spleen", "With no comparison group, the study cannot show that fedratinib does better than other options after ruxolitinib.",
    { quote: { ...pubmed("JAKARTA2, Lancet Haematology 2017", "28602585"), text: "This single-arm, open-label, non-randomised, phase 2, multicentre study" } }),
  doubt("proud-per-protocol", "proud-36m", "The long-term figures come from an open-label extension analysed per protocol, so people who stopped early are left out.",
    { quote: { ...pubmed("PROUD-PV and CONTINUATION-PV, Lancet Haematology 2020", "32014125"), text: "Analyses for safety and efficacy were per-protocol." } }),
  doubt("continuation-control", "proud-60m-molecular", "After the first year the control group had best available treatment, not only hydroxyurea.",
    from("continuation-molecular-60m")),
  doubt("response-crossover", "response-survival", "Most people in the comparison group switched to ruxolitinib, which would hide a survival difference if there is one.",
    { quote: { ...pubmed("RESPONSE five-year report", "31982039"), text: "98 (88%) of 112 patients initially randomly assigned to best available therapy crossed over to receive ruxolitinib" } }),
  doubt("majic-phase-2", "majic-event-free", "Event-free survival was a secondary outcome of a phase 2 trial.",
    { quote: { ...pubmed("MAJIC-PV, Journal of Clinical Oncology 2023", "37126762"), text: "MAJIC-PV is a randomized phase II trial of ruxolitinib versus best available therapy" } }),
  doubt("verify-duration", "verify-response", "The comparison with placebo lasted 32 weeks and was not designed to show fewer clots or longer life.",
    { quote: { ...pubmed("VERIFY, Journal of Clinical Oncology 2026", "42868322"), text: "In VERIFY Part 1a (32 weeks), patients requiring frequent phlebotomy were randomly assigned" } }),
  doubt("cytopv-scope", "cytopv-target", "The trial compared two targets reached with phlebotomy, hydroxyurea or both; it does not say which way of reaching the target is better.",
    { quote: { ...pubmed("CYTO-PV, New England Journal of Medicine 2013", "23216616"), text: "who were being treated with phlebotomy, hydroxyurea, or both" } }),
];
