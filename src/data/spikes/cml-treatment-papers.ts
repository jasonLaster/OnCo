import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancers = ["cml", "cml-chronic-phase"];
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const pubmed = (pmid: string) => ({ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" });
const studies = {
  "cml-iris": "NCT00006343", dasision: "NCT00481247", "cml-enestnd": "NCT00471497", "cml-bfore": "NCT02130557",
  nct04971226: "NCT04971226", "cml-ascembl": "NCT03106779", "cml-pace": "NCT01207440", "cml-optic": "NCT02467270",
  "cml-asciminib-phase-1": "NCT02081378", "cml-stim1": "NCT00478985", "cml-euro-ski": "NCT01596114",
};
type Study = keyof typeof studies;

function paper(study: Study, p: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers" | "trials"> & { pmid: string }): PaperInput {
  return {
    ...p, asOf, kind: "paper", cancers, trials: [study], targets: ["bcr-abl"],
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }, registry(studies[study]),
      ...(study === "cml-iris" ? [registry("NCT00333840")] : [])],
  };
}

const papers = [
  paper("cml-iris", {
    id: "paper-cml-iris-2017", name: "IRIS ten-year follow-up of first-line imatinib",
    pmid: "28273028", doi: "10.1056/NEJMoa1609324", year: 2017, authors: "Hochhaus A, et al.", journal: "New England Journal of Medicine",
    paperType: "rct", studyRole: "updated-analysis", participants: 1106, drugs: ["imatinib"],
    tldr: "Most people assigned imatinib for newly diagnosed chronic-phase CML were alive ten years later.",
    summary: "IRIS compared imatinib with interferon alfa plus cytarabine. Median follow-up was 10.9 years. The long-term report focused on the 553 people assigned imatinib.",
    findings: ["Estimated ten-year overall survival was 83.3% in the imatinib arm."],
    whatItMeans: "This report describes long-term outcomes after starting imatinib.",
    caveats: ["About two thirds of those assigned interferon crossed over to imatinib, limiting the survival comparison."],
  }),
  paper("dasision", {
    id: "paper-cml-dasision-2016", name: "DASISION final five-year comparison of dasatinib and imatinib",
    pmid: "27217448", doi: "10.1200/JCO.2015.64.8899", year: 2016, authors: "Cortes JE, et al.", journal: "Journal of Clinical Oncology",
    paperType: "rct", studyRole: "updated-analysis", participants: 519, drugs: ["dasatinib", "imatinib"],
    tldr: "More people reached a major fall in the blood marker for CML with dasatinib. Survival was similar with both drugs.",
    summary: "By five years, 76% assigned dasatinib and 64% assigned imatinib had reached major molecular response. Estimated overall survival was 91% and 90%, respectively.",
    findings: ["Drug-related pleural effusion occurred in 28% on dasatinib and 0.8% on imatinib."],
    whatItMeans: "Fluid around the lungs was more common on dasatinib.",
    caveats: ["Cumulative response counts anyone who reached the threshold, even if the response was later lost."],
  }),
  paper("cml-enestnd", {
    id: "paper-cml-enestnd-2016", name: "ENESTnd five-year follow-up of nilotinib versus imatinib",
    pmid: "26837842", doi: "10.1038/leu.2016.5", year: 2016, authors: "Hochhaus A, et al.", journal: "Leukemia",
    paperType: "rct", studyRole: "updated-analysis", participants: 846, drugs: ["nilotinib", "imatinib"],
    tldr: "More people reached very low levels of the CML marker on nilotinib than on imatinib.",
    summary: "The study measured deep molecular response by five years in newly diagnosed chronic-phase disease. Cardiovascular events were numerically more frequent in the nilotinib groups.",
    findings: ["MR4.5 was reached by 54% and 52% on nilotinib 300 mg and 400 mg twice daily, respectively, versus 31% on imatinib."],
    whatItMeans: "A deep response can be a step towards discussing time off treatment.",
    caveats: ["Reaching a response once does not establish that it will persist after stopping."],
  }),
  paper("cml-enestnd", {
    id: "paper-cml-enestnd-2021", name: "ENESTnd ten-year molecular response, survival and cardiovascular events",
    pmid: "33414482", doi: "10.1038/s41375-020-01111-2", year: 2021, authors: "Kantarjian HM, et al.", journal: "Leukemia",
    paperType: "rct", studyRole: "updated-analysis", participants: 846, drugs: ["nilotinib", "imatinib"],
    tldr: "Deep responses remained more common on nilotinib. Heart and blood vessel problems were also more frequent.",
    summary: "At ten years, estimated survival was 87.6% and 90.3% for nilotinib 300 mg and 400 mg twice daily, respectively, and 88.3% for imatinib. The corresponding proportions reporting cardiovascular events were 16.5%, 23.5% and 3.6%.",
    findings: ["Cumulative MR4.5 rates were 61.0%, 61.2% and 39.2%, respectively."],
    whatItMeans: "The chance of a deep response and the risk of cardiovascular problems both matter in choosing a first treatment.",
    caveats: ["This follows the same trial as the five-year report. Eligibility to stop differs from staying in remission off treatment."],
  }),
  paper("cml-bfore", {
    id: "paper-cml-bfore-2022", name: "BFORE five-year results for bosutinib versus imatinib",
    pmid: "35643868", doi: "10.1038/s41375-022-01589-y", year: 2022, authors: "Brümmendorf TH, et al.", journal: "Leukemia",
    paperType: "rct", studyRole: "updated-analysis", participants: 536, drugs: ["bosutinib", "imatinib"],
    tldr: "More people reached a major molecular response on bosutinib. Survival estimates were close.",
    summary: "By five years, cumulative major molecular response was 73.9% with bosutinib and 64.6% with imatinib. Liver events occurred in 44.0% and 15.5% of treated patients, respectively.",
    findings: ["Estimated overall survival at 60 months was 94.5% and 94.6%, respectively."],
    whatItMeans: "A greater chance of molecular response came with more liver problems.",
    caveats: ["Cumulative response was a post hoc analysis. The trial’s testing plan did not allow formal testing of overall survival."],
  }),
  paper("nct04971226", {
    id: "paper-cml-asc4first-2024", name: "ASC4FIRST comparison of asciminib with investigator-selected initial treatment",
    pmid: "38820078", doi: "10.1056/NEJMoa2400858", year: 2024, authors: "Hochhaus A, et al.", journal: "New England Journal of Medicine",
    paperType: "rct", studyRole: "primary-report", participants: 405, drugs: ["asciminib", "imatinib", "dasatinib", "nilotinib", "bosutinib"],
    tldr: "More people reached a major fall in the CML marker with asciminib than with the treatments doctors chose before randomisation.",
    summary: "Investigators chose imatinib or a second-generation inhibitor before allocation. At week 48, major molecular response meant BCR::ABL1 at or below 0.1% on the International Scale.",
    findings: ["Response was 67.7% with asciminib versus 49.0% with the selected drugs overall and 69.3% versus 40.2% in the imatinib stratum."],
    whatItMeans: "The study shows a difference in early molecular response. Whether people live longer remains uncertain.",
    caveats: ["The comparison restricted to second-generation inhibitors was not a primary objective. Its confidence interval included no difference."],
  }),
  paper("cml-ascembl", {
    id: "paper-cml-ascembl-2021", name: "ASCEMBL primary comparison of asciminib and bosutinib after prior inhibitors",
    pmid: "34407542", doi: "10.1182/blood.2020009984", year: 2021, authors: "Réa D, et al.", journal: "Blood",
    paperType: "rct", studyRole: "primary-report", participants: 233, drugs: ["asciminib", "bosutinib"],
    tldr: "After at least two earlier drugs, more people reached a major molecular response on asciminib than on bosutinib.",
    summary: "Adults with chronic-phase CML were assigned asciminib or bosutinib after resistance or intolerance. The primary endpoint was major molecular response at week 24.",
    findings: ["Response at week 24 was 25.5% with asciminib and 13.2% with bosutinib."],
    whatItMeans: "The comparison applies to a specific group of people who needed to change treatment.",
    caveats: ["The protocol excluded known T315I or V299L mutations."],
  }),
  paper("cml-ascembl", {
    id: "paper-cml-ascembl-2023", name: "ASCEMBL week 96 follow-up of asciminib versus bosutinib",
    pmid: "36717654", doi: "10.1038/s41375-023-01829-9", year: 2023, authors: "Hochhaus A, et al.", journal: "Leukemia",
    paperType: "rct", studyRole: "updated-analysis", participants: 233, drugs: ["asciminib", "bosutinib"],
    tldr: "The response difference persisted at the later visit. Fewer people stopped asciminib because of side effects.",
    summary: "At week 96, major molecular response was 37.6% with asciminib and 15.8% with bosutinib. Estimated two-year survival was 97.3% and 98.6%, respectively.",
    findings: ["Adverse events led to discontinuation in 7.7% versus 26.3%."],
    whatItMeans: "The longer follow-up adds information on response and tolerability.",
    caveats: ["The same participants contributed to both reports. The survival estimates do not establish a survival benefit."],
  }),
  paper("cml-pace", {
    id: "paper-cml-pace-2018", name: "PACE final five-year analysis of ponatinib",
    pmid: "29567798", doi: "10.1182/blood-2016-09-739086", year: 2018, authors: "Cortes JE, et al.", journal: "Blood",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 449, drugs: ["ponatinib"],
    tldr: "Some people with previously treated CML had lasting responses to ponatinib. Blocked arteries were an important risk.",
    summary: "The report focused on 270 people with chronic-phase CML. Major molecular response occurred in 40% of the 267 evaluable patients. Estimated five-year overall survival was 73%.",
    findings: ["Cumulative incidence of arterial occlusive events in chronic phase reached 31%."],
    whatItMeans: "Arterial risk belongs in the discussion alongside the chance of a response.",
    caveats: ["There was no control arm. These figures include people with and without T315I."],
  }),
  paper("cml-optic", {
    id: "paper-cml-optic-2021", name: "OPTIC randomised study of ponatinib starting doses and response-based reduction",
    pmid: "34407543", doi: "10.1182/blood.2021012082", year: 2021, authors: "Cortes J, et al.", journal: "Blood",
    paperType: "rct", studyRole: "primary-report", participants: 283, drugs: ["ponatinib"],
    tldr: "The group starting at the highest dose had the highest response rate. The study lowered the dose after response.",
    summary: "OPTIC assigned starting doses of 45, 30 or 15 mg daily. In the higher-dose groups, the protocol reduced ponatinib to 15 mg when BCR::ABL1 reached 1% or less on the International Scale.",
    findings: ["At 12 months, 44.1%, 29.0% and 23.1% met that threshold, respectively."],
    whatItMeans: "The study tested a way to adjust treatment as the marker fell. Arterial events occurred in all groups.",
    caveats: ["Each group was assessed against a response threshold. The study did not compare ponatinib with another drug."],
  }),
  paper("cml-asciminib-phase-1", {
    id: "paper-cml-asciminib-t315i-2024", name: "Asciminib in previously treated chronic-phase CML with T315I",
    pmid: "38755421", doi: "10.1038/s41375-024-02278-8", year: 2024, authors: "Cortes JE, et al.", journal: "Leukemia",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 48, drugs: ["asciminib"],
    tldr: "Some people whose CML carried the T315I mutation responded to asciminib after previous treatment.",
    summary: "This phase I report examined asciminib 200 mg twice daily in 48 people with chronic-phase CML and T315I. Median exposure was two years.",
    findings: ["Of 45 evaluable participants, 48.9% reached major molecular response."],
    whatItMeans: "This cohort gives direct information about activity in people with this mutation.",
    caveats: ["There was no comparator. Previous exposure to ponatinib was not randomly assigned."],
  }),
  paper("cml-stim1", {
    id: "paper-cml-stim1-2017", name: "STIM1 long-term follow-up after stopping imatinib",
    pmid: "28095277", doi: "10.1200/JCO.2016.68.2914", year: 2017, authors: "Etienne G, et al.", journal: "Journal of Clinical Oncology",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 100, drugs: ["imatinib"],
    tldr: "Some people stayed in remission for years after stopping imatinib under close monitoring. Most recurrences happened early.",
    summary: "Participants had undetectable residual disease for at least two years. Among those who lost that response, median time to loss was 2.5 months. Of 57 who restarted therapy, 55 again had undetectable disease.",
    findings: ["Molecular recurrence-free survival was 38% at 60 months."],
    whatItMeans: "A discussion about stopping includes the plan for testing and restarting treatment.",
    caveats: ["No group continued imatinib for comparison. The recurrence definition differed from EURO-SKI."],
  }),
  paper("cml-euro-ski", {
    id: "paper-cml-euro-ski-2018", name: "EURO-SKI interim analysis of stopping kinase inhibitors in deep remission",
    pmid: "29735299", doi: "10.1016/S1470-2045(18)30192-X", year: 2018, authors: "Saussele S, et al.", journal: "Lancet Oncology",
    paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 758, drugs: ["imatinib"],
    tldr: "About half the people studied remained free of molecular relapse two years after stopping treatment.",
    summary: "Participants had at least three years of treatment without failure and at least one year of confirmed deep response. Loss of major molecular response counted as relapse.",
    findings: ["Among 755 evaluable participants, molecular relapse-free survival was 50% at 24 months."],
    whatItMeans: "These results describe people selected for an attempt at time off treatment with molecular monitoring.",
    caveats: ["This was a planned interim analysis of a non-randomised study that allowed different inhibitors."],
  }),
  paper("cml-euro-ski", {
    id: "paper-cml-euro-ski-2024", name: "EURO-SKI final analysis of treatment-free remission",
    pmid: "38471049", doi: "10.1200/JCO.23.01647", year: 2024, authors: "Mahon FX, et al.", journal: "Journal of Clinical Oncology",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 728, drugs: ["imatinib"],
    tldr: "Some people remained in remission three years after stopping a kinase inhibitor. The length of earlier treatment mattered.",
    summary: "The final analysis examined maintenance of major molecular response after stopping in stable deep remission. Treatment duration and duration of deep response predicted early loss of response.",
    findings: ["At 36 months, 309 of 678 people (46%) remained in major molecular response."],
    whatItMeans: "Time in deep response helps inform a discussion about stopping and follow-up.",
    caveats: ["There was no continuing-treatment arm. The analysis population changed between visits and reports."],
  }),
];

const keyPapers = (id: Study) => papers.filter(p => p.trials?.includes(id)).map(p => p.id);
function trial(id: Study, name: string, phase: TrialInput["phase"], enrolled: number, setting: string): TrialInput {
  const reports = papers.filter(p => p.trials?.includes(id));
  const latest = reports.at(-1)!;
  const original = id === "cml-iris" ? ["paper-iris-imatinib-nejm-2003"] : [];
  const updates = id === "cml-bfore" ? ["paper-garrett-bosutinib-exposure"] : id === "cml-ascembl" ? ["paper-cml-ascembl-2025", "paper-yuda-ascembl-japanese-subgroup-cancer-med-2023"] : [];
  return {
    id, name, kind: "trial", asOf, cancers, nct: studies[id], phase, enrolled, setting, status: "completed",
    drugs: latest.drugs, targets: ["bcr-abl"], keyPapers: [...original, ...keyPapers(id), ...updates],
    links: [registry(studies[id]), ...reports.map(p => pubmed(p.pmid!))],
    tldr: latest.tldr, summary: setting + ". " + latest.summary, result: latest.findings![0],
  };
}

const trials = [
  trial("cml-iris", "IRIS", "3", 1106, "Imatinib versus interferon alfa plus cytarabine for newly diagnosed chronic-phase CML"),
  trial("cml-enestnd", "ENESTnd", "3", 846, "Nilotinib versus imatinib for newly diagnosed chronic-phase CML"),
  trial("cml-bfore", "BFORE", "3", 536, "Bosutinib versus imatinib for newly diagnosed chronic-phase CML"),
  trial("cml-ascembl", "ASCEMBL", "3", 233, "Asciminib versus bosutinib in chronic-phase CML after at least two prior kinase inhibitors"),
  trial("cml-pace", "PACE in Philadelphia chromosome-positive leukaemia", "2", 449, "Ponatinib for resistant or intolerant CML or Ph-positive ALL, or disease with T315I"),
  trial("cml-optic", "OPTIC", "2", 283, "Ponatinib dose strategies for chronic-phase CML after resistance or intolerance to multiple inhibitors or with T315I"),
  trial("cml-asciminib-phase-1", "Early study of asciminib in CML and Ph-positive ALL", "1", 326, "Phase I study of asciminib in CML or Ph-positive ALL including a cohort with T315I"),
  trial("cml-stim1", "STIM1", "not-applicable", 100, "Monitored imatinib discontinuation in chronic-phase chronic myeloid leukaemia (CML) after sustained undetectable disease"),
  trial("cml-euro-ski", "EURO-SKI", "3", 868, "Stopping a kinase inhibitor such as imatinib in chronic-phase CML with a sustained deep response"),
];

const spike: Spike = {
  cancerId: "cml", entities: [...papers, ...trials], patch: { trials: trials.map(t => t.id) },
  supplements: [
    { id: "paper-iris-imatinib-nejm-2003", trials: ["cml-iris"], studyRole: "primary-report" },
    { id: "dasision", keyPapers: keyPapers("dasision") },
    { id: "nct04971226", keyPapers: keyPapers("nct04971226") },
    { id: "cml-chronic-phase", trials: trials.map(t => t.id) },
  ],
};
export default spike;
