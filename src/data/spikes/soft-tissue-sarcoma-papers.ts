import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const registry = (id: string) => id.startsWith("ISRCTN")
  ? { label: id, url: "https://www.isrctn.com/" + id }
  : { label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id };
const lSarcomas = ["liposarcoma", "leiomyosarcoma"];
const abstract = "Extraction limited to the published abstract.";
function paper(nct: string, p: Omit<PaperInput, "kind" | "asOf" | "links">): PaperInput {
  return { ...p, kind: "paper", asOf,
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url,
      relation: p.studyRole === "primary-report" ? "primary-study" : "parent-trial" }],
    links: [registry(nct),
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" },
      { label: p.journal, url: "https://doi.org/" + p.doi }] };
}

// Both trials have legacy prose quoting a superseded estimate. The trial owners
// live in different registries, so apply these readouts at supplement time.
export const sarcomaReadouts: Record<string, Pick<TrialInput, "result" | "summary">> = {
  "isg-sts-1001": {
    result: "At 60 months, disease-free survival was 0.55 with standard chemotherapy and 0.47 with tailored regimens (P = .323). Overall survival was 0.76 versus 0.66 (P = .018).",
    summary: "ISG-STS 1001 randomised 287 people with high-risk sarcoma of the limbs or trunk wall across five histologies. Enrolment stopped after a futility analysis. At the final analysis, projected disease-free survival at 60 months was 0.55 with epirubicin plus ifosfamide versus 0.47 with histology-tailored chemotherapy. The difference was statistically uncertain. Overall survival, a secondary outcome, favoured standard chemotherapy. Both groups received chemotherapy, so this trial cannot establish the benefit over surgery alone.",
  },
  "lms-04": {
    result: "Median progression-free survival was 12 versus 6 months (HR 0.37) and median overall survival was 33 versus 24 months (HR 0.65).",
    summary: "LMS-04 randomised 150 people with previously untreated metastatic or unresectable uterine or soft-tissue leiomyosarcoma. One group received doxorubicin plus trabectedin followed by trabectedin maintenance if disease had not progressed. The other received doxorubicin alone. At a median follow-up of 55 months, median progression-free survival was 12 versus 6 months (adjusted hazard ratio 0.37), and overall survival was 33 versus 24 months (adjusted hazard ratio 0.65). Side effects and dose reductions were more common with the combination.",
  },
};

const papers = [
  paper("NCT01710176", {
    id: "paper-isg-sts-final-2020", name: "ISG-STS 1001 final analysis of chemotherapy before surgery",
    pmid: "32421444", doi: "10.1200/JCO.19.03289", authors: "Gronchi A, et al.", year: 2020, journal: "Journal of Clinical Oncology",
    trials: ["isg-sts-1001"], cancers: ["extremity-soft-tissue-sarcoma"], drugs: ["epirubicin", "ifosfamide"],
    paperType: "rct", studyRole: "updated-analysis", participants: 287,
    tldr: "Choosing chemotherapy by tumour subtype did not improve outcomes in high-risk sarcomas of the limbs or trunk wall.",
    summary: "After median follow-up of 52 months, projected survival at five years favoured standard chemotherapy. The difference in disease-free survival, the primary outcome, was statistically uncertain.",
    findings: ["Estimated five-year survival was 0.76 with standard chemotherapy and 0.66 with tailored treatment."],
    whatItMeans: "The study compared two approaches to chemotherapy before surgery. Everyone was assigned chemotherapy.",
    caveats: [abstract, "Survival was a secondary outcome. The trial included five specific histologies."],
  }),
  paper("NCT01344018", {
    id: "paper-strass-strexit-2023", name: "STRASS and STREXIT analysis of radiotherapy for retroperitoneal liposarcoma",
    pmid: "35833413", doi: "10.1097/SLA.0000000000005492", authors: "Callegaro D, et al.", year: 2023, journal: "Annals of Surgery",
    trials: ["strass"], cancers: ["retroperitoneal-sarcoma", "liposarcoma"], paperType: "observational", studyRole: "pooled-analysis",
    tldr: "A pooled analysis linked radiation before surgery to better abdominal disease control in some types of liposarcoma.",
    summary: "The authors combined randomised trial data with matched patients treated outside the trial. The signal was seen in well-differentiated and lower-grade dedifferentiated liposarcoma.",
    findings: ["The pooled liposarcoma analysis included 321 patients.", "The authors found no association with overall survival."],
    whatItMeans: "This finding raises a question about specific subtypes. It cannot reverse the overall trial result.",
    caveats: [abstract, "Treatment selection outside the trial may explain part of the association."],
  }),
  paper("NCT02997358", {
    id: "paper-lms-04-survival-2024", name: "LMS-04 survival with doxorubicin and trabectedin followed by trabectedin maintenance",
    pmid: "39231341", doi: "10.1056/NEJMoa2403394", authors: "Pautier P, et al.", year: 2024, journal: "New England Journal of Medicine",
    trials: ["lms-04"], cancers: ["leiomyosarcoma"], drugs: ["doxorubicin", "trabectedin"], paperType: "rct", studyRole: "updated-analysis", participants: 150,
    tldr: "In advanced leiomyosarcoma, people assigned the combination and maintenance treatment lived longer than those assigned doxorubicin alone.",
    summary: "After median follow-up of 55 months there had been 107 deaths. Median survival was 33 months with the combination strategy and 24 months with doxorubicin. Side effects and dose reductions were more frequent with the combination.",
    findings: ["Adjusted hazard ratio for death 0.65, with a 95% confidence interval of 0.44 to 0.95.", "Median progression-free survival was 12 versus 6 months."],
    whatItMeans: "Maintenance was part of the tested strategy for people whose disease had not progressed.",
    caveats: [abstract, "Survival was a secondary outcome. The comparison cannot isolate the contribution of maintenance."],
  }),
  paper("NCT02451943", {
    id: "paper-announce-2020", name: "ANNOUNCE confirmatory trial of olaratumab with doxorubicin",
    pmid: "32259228", doi: "10.1001/jama.2020.1707", authors: "Tap WD, et al.", year: 2020, journal: "JAMA",
    trials: ["announce"], cancers: ["sarcoma", "leiomyosarcoma"], drugs: ["doxorubicin", "olaratumab"], paperType: "rct", studyRole: "primary-report", participants: 509,
    tldr: "The larger trial did not confirm that adding olaratumab to doxorubicin helped people with soft-tissue sarcoma live longer.",
    summary: "Participants were randomly assigned to doxorubicin with olaratumab or placebo. Neither the whole study nor the planned leiomyosarcoma population showed a clear survival advantage.",
    findings: ["The hazard ratio for death was 1.05 overall and 0.95 in leiomyosarcoma."],
    whatItMeans: "The earlier survival signal failed to hold up in the confirmatory study.",
    caveats: ["The trial enrolled people who had not received anthracyclines and had good performance status."],
  }),
  paper("NCT00753688", {
    id: "paper-palette-2012", name: "PALETTE study of pazopanib for metastatic non-adipocytic soft-tissue sarcoma",
    pmid: "22595799", doi: "10.1016/S0140-6736(12)60651-5", authors: "van der Graaf WT, et al.", year: 2012, journal: "The Lancet",
    trials: ["palette"], cancers: ["sarcoma"], drugs: ["pazopanib"], paperType: "rct", studyRole: "primary-report", participants: 369,
    tldr: "Pazopanib delayed progression compared with placebo after chemotherapy. A longer life was not established.",
    summary: "The trial enrolled people with metastatic non-adipocytic sarcoma who had not received an angiogenesis inhibitor. Median progression-free survival was 4.6 months on pazopanib and 1.6 months on placebo.",
    findings: ["The hazard ratio for progression or death was 0.31.", "High blood pressure was more common with pazopanib."],
    whatItMeans: "This comparison does not establish a benefit in liposarcoma.",
    caveats: [abstract, "The control group received placebo."],
  }),
  paper("NCT01343277", {
    id: "paper-trabectedin-final-2019", name: "Final survival analysis of trabectedin versus dacarbazine in liposarcoma and leiomyosarcoma",
    pmid: "31173362", doi: "10.1002/cncr.32117", authors: "Patel S, et al.", year: 2019, journal: "Cancer",
    trials: ["sar-3007"], cancers: lSarcomas, drugs: ["trabectedin", "dacarbazine"], paperType: "rct", studyRole: "updated-analysis", participants: 577,
    tldr: "Trabectedin kept disease controlled for longer, but the final analysis showed no clear survival gain over dacarbazine.",
    summary: "The final analysis included 577 randomised patients and 381 deaths. Median survival was 13.7 months with trabectedin and 13.1 months with dacarbazine.",
    findings: ["The hazard ratio for death was 0.93, with a 95% confidence interval of 0.75 to 1.15."],
    whatItMeans: "Longer disease control and longer life are separate outcomes.",
    caveats: ["Most patients received subsequent treatment, complicating interpretation of survival."],
  }),
  paper("NCT01327885", {
    id: "paper-eribulin-lipo-2017", name: "Eribulin versus dacarbazine in the liposarcoma subgroup",
    pmid: "28854066", doi: "10.1200/JCO.2016.71.6605", authors: "Demetri GD, et al.", year: 2017, journal: "Journal of Clinical Oncology",
    trials: ["eribulin-309"], cancers: ["liposarcoma"], drugs: ["eribulin", "dacarbazine"], paperType: "rct", studyRole: "secondary-analysis",
    tldr: "People with previously treated liposarcoma lived longer on eribulin than on dacarbazine in this subgroup analysis.",
    summary: "Median survival was 15.6 months with eribulin and 8.4 months with dacarbazine. The study included dedifferentiated, myxoid or round cell, and pleomorphic liposarcoma.",
    findings: ["The hazard ratio for death was 0.51.", "Progression-free survival also favoured eribulin."],
    whatItMeans: "The survival signal in the wider trial was particularly clear in liposarcoma.",
    caveats: [abstract, "This is a subgroup of the original trial, with no independent replication here."],
  }),
  paper("NCT01327885", {
    id: "paper-eribulin-lms-2019", name: "Eribulin versus dacarbazine in the leiomyosarcoma subgroup",
    pmid: "31065111", doi: "10.1038/s41416-019-0462-1", authors: "Blay JY, et al.", year: 2019, journal: "British Journal of Cancer",
    trials: ["eribulin-309"], cancers: ["leiomyosarcoma"], drugs: ["eribulin", "dacarbazine"], paperType: "rct", studyRole: "secondary-analysis", participants: 309,
    tldr: "In leiomyosarcoma, researchers found no clear survival difference between eribulin and dacarbazine.",
    summary: "Among 309 participants with leiomyosarcoma, median survival was 12.7 months with eribulin and 13 months with dacarbazine. Severe adverse events were more frequent with eribulin.",
    findings: ["The hazard ratio for death was 0.93.", "Progression-free survival was similar between groups."],
    whatItMeans: "The survival advantage in the overall trial cannot be assumed for leiomyosarcoma.",
    caveats: ["This subgroup comparison does not prove equivalence."],
  }),
];

function trial(t: Omit<TrialInput, "asOf" | "kind" | "phase" | "links"> & { nct: string }, pmid: string): TrialInput {
  return { ...t, asOf, kind: "trial", phase: "3", links: [registry(t.nct),
    { label: "Published results", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }] };
}

const trials = [
  trial({
    id: "geddis", name: "GeDDiS", nct: "ISRCTN07742377", status: "negative", yearReported: 2017, enrolled: 257,
    setting: "First chemotherapy for advanced soft-tissue sarcoma", drugs: ["gemcitabine", "docetaxel", "doxorubicin"], cancers: ["sarcoma"],
    tldr: "Gemcitabine and docetaxel did not improve disease control at 24 weeks compared with doxorubicin.",
    summary: "The trial compared gemcitabine plus docetaxel with doxorubicin. At 24 weeks, similar proportions were alive without progression. More people stopped the combination early for toxicity.",
    result: "Alive without progression at 24 weeks, 46.4% with the combination versus 46.3% with doxorubicin.",
    keyPapers: ["paper-seddon-lancet-oncol"],
  }, "28882536"),
  trial({
    id: "palette", name: "PALETTE", nct: "NCT00753688", status: "positive", yearReported: 2012, enrolled: 369,
    setting: "Metastatic non-adipocytic soft-tissue sarcoma progressing after chemotherapy", drugs: ["pazopanib"], cancers: ["sarcoma"],
    tldr: "Pazopanib delayed progression after chemotherapy. The study excluded liposarcoma.",
    summary: "This placebo-controlled study showed longer progression-free survival with pazopanib. The groups did not differ significantly in overall survival.",
    result: "Median progression-free survival of 4.6 months with pazopanib and 1.6 months with placebo.",
    keyPapers: ["paper-palette-2012"],
  }, "22595799"),
  trial({
    id: "sar-3007", name: "ET743-SAR-3007", nct: "NCT01343277", status: "negative", yearReported: 2019, enrolled: 577, enrolledBasis: "randomised",
    enrolledNote: "The registry lists 579 enrolled. Its participant flow and the final paper report 577 randomised.",
    setting: "Advanced liposarcoma or leiomyosarcoma after anthracycline and another regimen", drugs: ["trabectedin", "dacarbazine"], cancers: lSarcomas,
    tldr: "Trabectedin delayed progression compared with dacarbazine. The trial did not establish longer survival.",
    summary: "The study reported progression-free survival in the first 518 participants. The final analysis included 577 randomised patients and found no clear difference in overall survival, the primary outcome.",
    result: "Median overall survival of 13.7 versus 13.1 months, hazard ratio 0.93.",
    keyPapers: ["paper-trabectedin-vs-dacarbazine-demetri-jco-2016", "paper-trabectedin-final-2019"],
  }, "31173362"),
  trial({
    id: "eribulin-309", name: "Eribulin Study 309", nct: "NCT01327885", status: "positive", yearReported: 2016, enrolled: 452,
    setting: "Advanced liposarcoma or leiomyosarcoma after at least two regimens", drugs: ["eribulin", "dacarbazine"], cancers: lSarcomas,
    tldr: "People lived longer with eribulin than with dacarbazine overall. The clearest benefit was in liposarcoma.",
    summary: "The randomised comparison found a survival gain with eribulin and more severe side effects. Separate reports examined each histology in the same trial.",
    result: "Median overall survival of 13.5 versus 11.5 months, hazard ratio 0.77.",
    keyPapers: ["paper-eribulin-liposarcoma-schoffski-lancet-2016", "paper-eribulin-lipo-2017", "paper-eribulin-lms-2019"],
  }, "26874885"),
];

const spike: Spike = {
  cancerId: "sarcoma", entities: [...papers, ...trials], patch: { trials: trials.map(t => t.id) },
  supplements: [
    { id: "isg-sts-1001", drugs: ["epirubicin"], keyPapers: ["paper-isg-sts-1001-gronchi-lancet-oncol-2017", "paper-isg-sts-final-2020"] },
    { id: "strass", keyPapers: ["paper-strass-lancet-oncol-2020", "paper-strass-strexit-2023"] },
    { id: "eortc-62012", keyPapers: ["paper-eortc-62012-doxorubicin-ifosfamide-judson-lancet-oncol-2014"] },
    { id: "lms-04", keyPapers: ["paper-lms-04-doxorubicin-trabectedin-lancet-oncol-2022", "paper-lms-04-survival-2024"] },
    { id: "announce", keyPapers: ["paper-announce-2020"],
      notes: ["After the confirmatory trial failed to show longer survival, the European Commission revoked the marketing authorisation for olaratumab. The FDA lists the accelerated approval with doxorubicin as withdrawn in February 2020."],
      links: [
        { label: "FDA withdrawn accelerated approvals", url: "https://www.fda.gov/drugs/resources-information-approved-drugs/withdrawn-cancer-accelerated-approvals" },
        { label: "EMA record of revocation", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/lartruvo" },
      ] },
    { id: "nct04044768", keyPapers: ["paper-spearhead-1-lancet-2024"] },
    { id: "paper-spearhead-1-lancet-2024", trials: ["nct04044768"], studyRole: "primary-report" },
    ...trials.flatMap(t => t.keyPapers!.filter(key => !papers.some(p => p.id === key)).map(key => ({
      id: key, trials: [t.id], studyRole: "primary-report", drugs: t.drugs,
    }))),
    ...["paper-isg-sts-1001-gronchi-lancet-oncol-2017", "paper-strass-lancet-oncol-2020",
      "paper-eortc-62012-doxorubicin-ifosfamide-judson-lancet-oncol-2014", "paper-lms-04-doxorubicin-trabectedin-lancet-oncol-2022"]
      .map(id => ({ id, studyRole: "primary-report" })),
  ],
};
export default spike;
