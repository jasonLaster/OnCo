import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const checkedOn = "2026-12-11";
const fl = "follicular-lymphoma";
const mcl = "mantle-cell-lymphoma";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });

function paper(input: Omit<PaperInput, "kind" | "asOf" | "links"> & { nct: string; pmid: string; doi: string }): PaperInput {
  const { nct, ...fields } = input;
  return { ...fields, kind: "paper", asOf: checkedOn, links: [
    { label: "DOI", url: "https://doi.org/" + input.doi },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + input.pmid + "/" },
    registry(nct),
  ] };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-gallium-final", name: "GALLIUM final analysis",
    pmid: "37404773", doi: "10.1097/HS9.0000000000000919", journal: "Hemasphere", year: 2023,
    authors: "Townsend W, Hiddemann W, Buske C, et al.", nct: "NCT01332968", trials: ["gallium"], cancers: [fl],
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "Obinutuzumab-based treatment kept more people with follicular lymphoma progression-free, with similar overall survival.",
    summary: "At 7.9 years of median follow-up, estimated seven-year progression-free survival was 63.4% versus 55.7% with rituximab-based therapy. Overall survival was similar. Serious adverse events were more frequent with obinutuzumab and fatal adverse events were similar across antibody arms.",
    whatItMeans: "The durable progression-free survival benefit informs the first-line antibody choice.",
    caveats: ["The trial was not powered to detect differences in overall survival."],
  }),
  paper({
    id: "paper-relevance-six-year", name: "RELEVANCE six-year follow-up",
    pmid: "35947804", doi: "10.1200/JCO.22.00843", journal: "J Clin Oncol", year: 2022,
    authors: "Morschhauser F, Nastoupil L, Feugier P, et al.", nct: "NCT01650701", trials: ["relevance"], cancers: [fl],
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "The two first-line regimens continued to have similar efficacy estimates at six years.",
    summary: "In the second interim analysis, six-year progression-free survival was 60% with lenalidomide and rituximab and 59% with rituximab and chemotherapy. Six-year overall survival was estimated to be 89% in both groups.",
    whatItMeans: "This extends the earlier results for a chemotherapy-free option.",
    caveats: ["RELEVANCE was designed to test superiority. Similar outcomes do not establish formal equivalence. Both groups received rituximab maintenance."],
  }),
  paper({
    id: "paper-augment-five-year", name: "AUGMENT five-year follow-up",
    pmid: "41990300", doi: "10.1200/JCO-25-01770", journal: "J Clin Oncol", year: 2026,
    authors: "Leonard JP, Trněný M, Zhang H, et al.", nct: "NCT01938001", trials: ["augment"], cancers: [fl],
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "Lenalidomide with rituximab continued to show a benefit over rituximab alone for previously treated indolent lymphoma.",
    summary: "At median follow-up of 65.9 months, investigator-assessed progression-free survival and overall survival favoured the combination in the pooled follicular and marginal zone lymphoma population.",
    whatItMeans: "The follow-up extends the evidence from independent progression review in the primary report.",
    caveats: ["The long-term hazard ratios describe the pooled indolent lymphoma population. The primary analysis used independent review."],
  }),
  paper({
    id: "paper-zuma-5-five-year", name: "ZUMA-5 five-year follow-up",
    pmid: "41100801", doi: "10.1200/JCO-25-00668", journal: "J Clin Oncol", year: 2025,
    authors: "Neelapu SS, Chavez JC, Sehgal AR, et al.", nct: "NCT03105336", trials: ["zuma-5"], cancers: [fl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "Some people with previously treated follicular lymphoma remained in remission long after axicabtagene ciloleucel infusion.",
    summary: "The report followed patients with follicular or marginal zone lymphoma for a median of 64.6 months. In the follicular lymphoma analysis, events due to lymphoma or study treatment were distinguished from other causes of death.",
    whatItMeans: "The report describes long-term outcomes after a single infusion in treated indolent lymphoma.",
    caveats: ["This single-arm study does not establish comparative benefit against other therapies."],
  }),
  paper({
    id: "paper-elara-follow-up", name: "ELARA extended follow-up",
    pmid: "38194692", doi: "10.1182/blood.2023021567", journal: "Blood", year: 2024,
    authors: "Dreyling M, Fowler NH, Dickinson M, et al.", nct: "NCT03568461", trials: ["elara"], cancers: [fl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "Complete responses after tisagenlecleucel persisted in many people with previously treated follicular lymphoma.",
    summary: "After a median follow-up of 29 months the complete response rate was 68.1% and the overall response rate was 86.2%. The report identified no new safety signals or treatment-related deaths.",
    whatItMeans: "This extends descriptive follow-up of a single infusion in relapsed or refractory follicular lymphoma.",
    caveats: ["The study had no concurrent comparator."],
  }),
  paper({
    id: "paper-go29781-mosunetuzumab", name: "GO29781 bispecific antibody study in follicular lymphoma",
    pmid: "35803286", doi: "10.1016/S1470-2045(22)00335-7", journal: "Lancet Oncol", year: 2022,
    authors: "Budde LE, Sehn LH, Matasar M, et al.", nct: "NCT02500407", trials: ["nct02500407"], cancers: [fl],
    paperType: "nonrandomized-trial", studyRole: "primary-report",
    tldr: "Mosunetuzumab produced complete responses in many patients with follicular lymphoma after prior treatments.",
    summary: "In the single-arm phase 2 expansion, independent review found complete responses in 54 of 90 patients. Cytokine release syndrome was the most common adverse event and was concentrated early in therapy.",
    whatItMeans: "The result describes responses to a fixed-duration bispecific antibody regimen.",
    caveats: ["The historical benchmark was drawn from a different study, without random allocation."],
  }),
  paper({
    id: "paper-go29781-mosunetuzumab-follow-up", name: "GO29781 mosunetuzumab long-term follicular lymphoma follow-up",
    pmid: "39447094", doi: "10.1182/blood.2024025454", journal: "Blood", year: 2025,
    authors: "Sehn LH, Bartlett NL, Matasar MJ, et al.", nct: "NCT02500407", trials: ["nct02500407"], cancers: [fl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "Extended follow-up showed that many responses to mosunetuzumab persisted.",
    summary: "At median follow-up of 37.4 months, investigator-assessed complete response was 60.0% and median progression-free survival was 24.0 months.",
    whatItMeans: "The study describes response durability after fixed-duration mosunetuzumab.",
    caveats: ["This analysis used investigator assessment. The pivotal response analysis used independent review."],
  }),
  paper({
    id: "paper-triangle-updated", name: "TRIANGLE extended follow-up and autologous transplant comparison",
    pmid: "42134356", doi: "10.1016/S0140-6736(26)00362-4", journal: "Lancet", year: 2026,
    authors: "Dreyling M, Doorduijn J, Giné E, et al.", nct: "NCT02858258", trials: ["triangle"], cancers: [mcl],
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "Transplant added more side effects without a demonstrated benefit on treatment failure when ibrutinib was already part of the regimen.",
    summary: "At 54.9 months median follow-up, failure-free survival with ibrutinib plus transplant did not show superiority over the ibrutinib regimen without transplant. Both ibrutinib arms had better overall survival than standard immunochemotherapy and transplant. Severe blood disorders and infections were more frequent in the arm combining transplant and ibrutinib.",
    whatItMeans: "The completed transplant comparison applies to younger, transplant-fit patients receiving the trial’s ibrutinib-containing regimen.",
    caveats: ["The transplant comparison was designed for superiority, so it does not formally establish equivalence."],
  }),
  paper({
    id: "paper-sympatico-primary", name: "SYMPATICO randomised trial of venetoclax with ibrutinib",
    pmid: "39914418", doi: "10.1016/S1470-2045(24)00682-X", journal: "Lancet Oncol", year: 2025,
    authors: "Wang M, Jurczak W, Trneny M, et al.", nct: "NCT03112174", trials: ["sympatico"], cancers: [mcl],
    paperType: "rct", studyRole: "primary-report",
    tldr: "Adding venetoclax to ibrutinib delayed progression in relapsed or refractory mantle cell lymphoma.",
    summary: "The randomised comparison enrolled 267 people. Median progression-free survival was 31.9 months with the combination and 22.1 months with ibrutinib and placebo. Severe neutropenia was more frequent with the combination.",
    whatItMeans: "The study measured the benefit of adding venetoclax to ibrutinib in relapsed disease.",
    caveats: ["The randomised cohort excluded prior BTK or BCL2 inhibitors. Separate nonrandomised cohorts answer different questions."],
  }),
  paper({
    id: "paper-sympatico-final", name: "SYMPATICO final randomised analysis",
    pmid: "42438219", doi: "10.1111/bjh.70620", journal: "Br J Haematol", year: 2026,
    authors: "Wang M, Jurczak W, Trneny M, et al.", nct: "NCT03112174", trials: ["sympatico"], cancers: [mcl],
    paperType: "rct", studyRole: "updated-analysis",
    tldr: "The progression-free survival benefit persisted at the final analysis, with no established survival benefit.",
    summary: "The final hazard ratio for progression or death was 0.63. Median progression-free survival remained 31.9 months with venetoclax and 22.1 months with placebo.",
    whatItMeans: "The final analysis updated the primary comparison of venetoclax against placebo on a background of ibrutinib.",
    caveats: ["This comparison cannot answer which regimen to use after prior covalent BTK inhibition."],
  }),
  paper({
    id: "paper-zuma-2-three-year", name: "ZUMA-2 three-year follow-up",
    pmid: "35658525", doi: "10.1200/JCO.21.02370", journal: "J Clin Oncol", year: 2023,
    authors: "Wang M, Munoz J, Goy A, et al.", nct: "NCT02601313", trials: ["zuma-2"], cancers: [mcl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "Many patients who received brexucabtagene autoleucel after prior BTK inhibition had lasting responses.",
    summary: "At 35.6 months median follow-up, 91% of the 68 treated patients had an objective response and 68% had a complete response.",
    whatItMeans: "The extended analysis includes every infused patient in the pivotal cohort.",
    caveats: ["The initial efficacy analysis included the first 60 patients meeting follow-up criteria. Both reports describe the same trial."],
  }),
  paper({
    id: "paper-zuma-2-five-year", name: "ZUMA-2 five-year follow-up",
    pmid: "42036693", doi: "10.1186/s13045-026-01797-4", journal: "J Hematol Oncol", year: 2026,
    authors: "Muñoz J, Locke FL, Reagan PM, et al.", nct: "NCT02601313", trials: ["zuma-2"], cancers: [mcl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "The pivotal group continued to show durable responses after extended follow-up.",
    summary: "With 67.8 months of median follow-up among the 68 pivotal-group recipients, median overall survival was 46.5 months. The report describes two additional small cohorts separately.",
    whatItMeans: "These are the longest published survival observations from the pivotal group in this slice.",
    caveats: ["The study had no concurrent comparator. The small dose and product cohorts are separate."],
  }),
  paper({
    id: "paper-bruin-mcl-primary", name: "BRUIN pirtobrutinib after covalent BTK inhibition in mantle cell lymphoma",
    pmid: "37192437", doi: "10.1200/JCO.23.00562", journal: "J Clin Oncol", year: 2023,
    authors: "Wang ML, Jurczak W, Zinzani PL, et al.", nct: "NCT03740529", trials: ["nct03740529"], cancers: [mcl],
    paperType: "nonrandomized-trial", studyRole: "primary-report",
    tldr: "Pirtobrutinib produced responses after prior covalent BTK inhibition.",
    summary: "The first 90 eligible patients formed the efficacy cohort. The overall response rate was 57.8%, including 20.0% complete responses. Safety was assessed in a larger mantle cell lymphoma group.",
    whatItMeans: "The study supports activity against mantle cell lymphoma after exposure to a covalent BTK inhibitor.",
    caveats: ["The single-arm cohort included prior inhibitor intolerance and progression. It provides no direct comparison with cellular therapy."],
  }),
  paper({
    id: "paper-bruin-mcl-final", name: "BRUIN final mantle cell lymphoma analysis",
    pmid: "42983593", doi: "10.1002/ajh.70533", journal: "Am J Hematol", year: 2026,
    authors: "Wang ML, Cohen JB, Shah NN, et al.", nct: "NCT03740529", trials: ["nct03740529"], cancers: [mcl],
    paperType: "nonrandomized-trial", studyRole: "updated-analysis",
    tldr: "Pirtobrutinib continued to produce responses in the expanded cohort after prior covalent BTK inhibition.",
    summary: "In 152 patients previously exposed to a covalent BTK inhibitor the overall response rate was 49.3%. Severe infections and neutropenia were among the most frequent severe events in the overall mantle cell lymphoma safety population.",
    whatItMeans: "The expanded cohort adds longer-term descriptive results after prior covalent inhibition.",
    caveats: ["The prior-inhibitor groups were not assigned at random. Their response rates cannot establish the best sequence."],
  }),
];

const papersFor = (trial: string) => papers.filter(p => p.trials?.includes(trial)).map(p => p.id);

const trials: TrialInput[] = [
  {
    kind: "trial", id: "nct02500407", name: "GO29781", nct: "NCT02500407", phase: "1/2", status: "positive",
    yearReported: 2022, asOf: checkedOn, cancers: [fl], drugs: ["mosunetuzumab"],
    setting: "Dose escalation and expansion across B-cell malignancies, including a single-arm follicular lymphoma cohort after at least two prior therapies",
    tldr: "Fixed-duration mosunetuzumab produced complete responses in heavily pretreated follicular lymphoma.",
    summary: "In the pivotal follicular lymphoma expansion cohort, 90 patients received mosunetuzumab. The primary endpoint was complete response by independent review. The trial used a historical benchmark and did not randomise patients to separate follicular lymphoma treatments.",
    result: "Complete responses occurred in 60% of the pivotal follicular lymphoma cohort. Cytokine release syndrome was the most common adverse event.",
    links: [registry("NCT02500407")], keyPapers: papersFor("nct02500407"),
  },
  {
    kind: "trial", id: "nct03740529", name: "BRUIN", nct: "NCT03740529", phase: "1/2", status: "positive",
    yearReported: 2023, asOf: checkedOn, cancers: [mcl], drugs: ["pirtobrutinib"],
    setting: "Dose escalation and expansion in previously treated blood cancers, including mantle cell lymphoma after prior covalent BTK inhibition",
    tldr: "Pirtobrutinib produced responses in people previously treated with a covalent Bruton tyrosine kinase inhibitor.",
    summary: "The mantle cell lymphoma reports describe activity after covalent inhibitor use and long-term follow-up. The final efficacy cohort included 152 previously exposed patients. The full registry study also enrolled people with other B-cell malignancies.",
    result: "The final response rate in the prior covalent inhibitor cohort was 49.3%.",
    links: [registry("NCT03740529")], keyPapers: papersFor("nct03740529"),
  },
];

const existingTrialIds = ["gallium", "relevance", "augment", "zuma-5", "elara", "triangle", "sympatico", "zuma-2"];
const spike: Spike = {
  cancerId: fl,
  patch: { trials: ["nct02500407"] },
  entities: [...trials, ...papers],
  supplements: [
    ...existingTrialIds.map(id => ({ id, keyPapers: papersFor(id) })),
    { id: "mantle-cell-lymphoma", trials: ["nct03740529"] },
    { id: "relevance", links: [registry("NCT01650701")] },
    { id: "zuma-2", keyPapers: ["paper-zuma-2-brexu-cel-mantle-cell-nejm-2020"] },
    { id: "paper-zuma-2-brexu-cel-mantle-cell-nejm-2020", pmid: "32242358", trials: ["zuma-2"] },
  ],
};
export default spike;
