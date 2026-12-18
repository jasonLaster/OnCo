import type { Defeater } from "@/lib/reasoning/argument";

const checkedOn = "2026-12-12";
const pubmed = (label: string, pmid: string) => ({ label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn });

type Basis = Defeater["basis"];
function doubt(id: string, claim: string, status: "open" | "residual", statement: string, basis: Basis): Defeater {
  return { id: "mpn-d-" + id, kind: "undercutting", status, target: { claim: "mpn-" + claim }, statement, basis };
}
const from = (result: string): Basis => ({ result: "mpn-" + result });

export const defeaters: Defeater[] = [
  { id: "mpn-comfort1-zoster-5y-context", kind: "undercutting", status: "residual",
    target: { claim: "mpn-comfort1-zoster", result: "mpn-comfort1-zoster-5y" }, basis: { result: "mpn-comfort1-zoster-5y" },
    statement: "Rates are per year of exposure; people stayed on ruxolitinib far longer than on placebo." },
  doubt("comfort-durability", "comfort-spleen", "residual",
    "The follow-up on how long spleen shrinkage lasted included only people who responded to ruxolitinib. It cannot compare duration with placebo.",
    from("comfort1-svr-durability-48w")),
  doubt("comfort2-crossover", "comfort2-survival", "residual", "Switching to ruxolitinib complicates the long-term survival comparison.",
    { quote: { ...pubmed("COMFORT-II long-term follow-up", "27211272"),
      text: "patients randomized to BAT could crossover to ruxolitinib upon protocol-defined disease progression or after the primary end point, confounding long-term comparisons." } }),
  doubt("comfort-crossover", "comfort-survival", "residual", "People in the control groups could switch to ruxolitinib, so long-term survival is not a clean randomised comparison.",
    { quote: { ...pubmed("COMFORT-I and -II pooled analysis", "28962635"), text: "All continuing patients in the control groups crossed over to ruxolitinib by the 3-year follow-up." } }),
  doubt("manifest-symptoms", "manifest-spleen", "residual", "A smaller spleen did not come with a clear extra gain in symptoms, and longer survival has not been shown.",
    { claim: "mpn-manifest-symptoms" }),
  doubt("momentum-comparator", "momentum-symptoms", "residual", "Danazol is not a JAK inhibitor, so the trial does not show how momelotinib compares with continuing or switching JAK inhibitor.",
    { quote: { ...pubmed("MOMENTUM, Lancet 2023", "36709073"), text: "We aimed to confirm the differentiated clinical benefits of momelotinib versus the active comparator danazol in JAK-inhibitor-exposed, symptomatic patients with anaemia" } }),
  doubt("persist2-population", "persist2-spleen", "residual", "The efficacy figures count only people enrolled early enough to reach week 24, not everyone randomised.",
    { quote: { ...pubmed("PERSIST-2, JAMA Oncology 2018", "29522138"), text: "Efficacy analyses were performed on the intention-to-treat efficacy population, comprising all patients with a randomization date allowing for week 24 data." } }),
  doubt("jakarta2-single-arm", "jakarta2-spleen", "open", "With no comparison group, the study cannot show that fedratinib does better than other options after ruxolitinib.",
    { quote: { ...pubmed("JAKARTA2, Lancet Haematology 2017", "28602585"), text: "This single-arm, open-label, non-randomised, phase 2, multicentre study" } }),
  doubt("proud-per-protocol", "proud-36m", "residual", "The long-term figures come from an open-label extension analysed per protocol, so people who stopped early are left out.",
    { quote: { ...pubmed("PROUD-PV and CONTINUATION-PV, Lancet Haematology 2020", "32014125"), text: "Analyses for safety and efficacy were per-protocol." } }),
  doubt("continuation-control", "proud-60m-molecular", "residual", "After the first year the control group had best available treatment, not only hydroxyurea.",
    from("continuation-molecular-60m")),
  doubt("response-crossover", "response-survival", "residual", "Most people in the comparison group switched to ruxolitinib, which would hide a survival difference if there is one.",
    { quote: { ...pubmed("RESPONSE five-year report", "31982039"), text: "98 (88%) of 112 patients initially randomly assigned to best available therapy crossed over to receive ruxolitinib" } }),
  doubt("majic-phase-2", "majic-event-free", "residual", "Event-free survival was a secondary outcome of a phase 2 trial.",
    { quote: { ...pubmed("MAJIC-PV, Journal of Clinical Oncology 2023", "37126762"), text: "MAJIC-PV is a randomized phase II trial of ruxolitinib versus best available therapy" } }),
  doubt("verify-duration", "verify-response", "residual", "The comparison with placebo lasted 32 weeks and was not designed to show fewer clots or longer life.",
    { quote: { ...pubmed("VERIFY, Journal of Clinical Oncology 2026", "42868322"), text: "In VERIFY Part 1a (32 weeks), patients requiring frequent phlebotomy were randomly assigned" } }),
  doubt("cytopv-scope", "cytopv-target", "residual", "The trial compared two targets reached with phlebotomy, hydroxyurea or both; it does not say which way of reaching the target is better.",
    { quote: { ...pubmed("CYTO-PV, New England Journal of Medicine 2013", "23216616"), text: "who were being treated with phlebotomy, hydroxyurea, or both" } }),
  doubt("jakarta2-single-arm-symptoms", "jakarta2-symptoms", "open", "With no comparison group, the study cannot show how many people would have had fewer symptoms on another treatment after ruxolitinib.",
    { quote: { ...pubmed("JAKARTA2, Lancet Haematology 2017", "28602585"), text: "This single-arm, open-label, non-randomised, phase 2, multicentre study" } }),
  doubt("simplify1-margin", "simplify1-spleen", "residual", "Passing the test meant keeping at least a set share of ruxolitinib's spleen effect, not matching it, and it was judged at 24 weeks.",
    { quote: { ...pubmed("SIMPLIFY-1, Journal of Clinical Oncology 2017", "28930494"), text: "Noninferiority of momelotinib was determined by whether the lower bound of the two-sided 95% CI for the noninferiority difference (SRR24 of momelotinib − 0.6 × SRR24 of ruxolitinib) was > 0" } }),
  doubt("simplify1-nominal", "simplify1-transfusion", "residual", "The planned testing stopped at the symptom result, so the transfusion difference is not a confirmed finding.",
    { quote: { ...pubmed("SIMPLIFY-1, Journal of Clinical Oncology 2017", "28930494"), text: "Because noninferiority of momelotinib to ruxolitinib on response rate in TSS at week 24 was not met, formal sequential testing was stopped and only nominal significance was reported for the remaining α-controlled secondary end points." } }),
  doubt("proud-risk-selection", "proud-36m", "residual", "PROUD-PV entry turned on how early the disease was and on earlier treatment, not on low or high clot risk, so it does not show who needs a blood-lowering medicine.",
    { quote: { ...pubmed("PROUD-PV and CONTINUATION-PV, Lancet Haematology 2020", "32014125"), text: "Patients were eligible if 18 years or older with early stage polycythaemia vera (no history of cytoreductive treatment or less than 3 years of previous hydroxyurea treatment) diagnosed by WHO's 2008 criteria." } }),
  doubt("proud-low-risk", "proud-12m", "residual", "For people under 60 with no earlier clot, experts advise a medicine only for particular problems; a trial comparing two medicines does not show that one is needed.",
    { claim: "mpn-eln-low-risk" }),
];
