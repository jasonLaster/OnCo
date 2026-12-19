import type { EntityInput, PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Acute lymphoblastic leukaemia papers for src/data/reasoning/all-treatment. PubMed abstracts and registry records
// read on 2026-12-11. Only papers the corpus did not already hold are added here; the rest are supplemented.
const asOf = "2026-12-11";
const cancers = ["all-leukemia"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & {
  pmid: string; doi: string; nct: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf, cancers,
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ct(nct),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-phallcon-ponatinib-ph-all-jama-2024", name: "PhALLCON: ponatinib versus imatinib with reduced-intensity chemotherapy for newly diagnosed Philadelphia-positive ALL",
    pmid: "38722621", doi: "10.1001/jama.2024.4783", journal: "JAMA", year: 2024, authors: "Jabbour E, Kantarjian HM, Aldoss I, et al.", nct: "NCT03589326",
    paperType: "rct", studyRole: "primary-report", drugs: ["ponatinib", "imatinib"], trials: ["phallcon"],
    tldr: "With gentler chemotherapy, more adults reached a remission with no measurable disease on ponatinib than on imatinib. A survival difference had not been shown.",
    summary: "PhALLCON randomly assigned adults with newly diagnosed Philadelphia-positive acute lymphoblastic leukaemia to ponatinib or imatinib, each with reduced-intensity chemotherapy. The main end point, remission with no measurable disease at the end of induction, was reached by 34.4% on ponatinib and 16.7% on imatinib. Arterial blockages were infrequent in both groups.",
    whatItMeans: "Ponatinib cleared detectable disease more often. Whether that lengthens life was still open at this report.",
    caveats: ["Survival end points had not reached the planned number of events.", "The trial left out people with serious heart and blood vessel disease.", "It compared ponatinib with imatinib and not with dasatinib."],
  }),
  paper({
    id: "paper-d-alba-dasatinib-blinatumomab-nejm-2020", name: "D-ALBA: dasatinib and blinatumomab for adults with Philadelphia-positive ALL",
    pmid: "33085860", doi: "10.1056/NEJMoa2016272", journal: "New England Journal of Medicine", year: 2020, authors: "Foà R, Bassan R, Vitale A, et al.", nct: "NCT02744768",
    paperType: "nonrandomized-trial", studyRole: "primary-report", drugs: ["dasatinib", "blinatumomab"], trials: ["d-alba"],
    tldr: "A targeted tablet followed by an immunotherapy put many adults into deep remission without intensive chemotherapy. There was no comparison group.",
    summary: "GIMEMA LAL2116, called D-ALBA, gave 63 adults dasatinib with steroids and then blinatumomab. A molecular response was seen in 29% at day 85 and in 60% after two cycles of blinatumomab. At a median follow-up of 18 months, overall survival was 95% and disease-free survival 88%.",
    whatItMeans: "It showed that first treatment without intensive chemotherapy was possible. It could not show that this is better than another approach.",
    caveats: ["A single group of patients, with no comparison.", "Some patients went on to a stem-cell transplant."],
  }),
  paper({
    id: "paper-d-alba-long-term-jco-2024", name: "D-ALBA long-term results: dasatinib and blinatumomab for adults with Philadelphia-positive ALL",
    pmid: "38127722", doi: "10.1200/JCO.23.01075", journal: "Journal of Clinical Oncology", year: 2024, authors: "Foà R, Bassan R, Elia L, et al.", nct: "NCT02744768",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", drugs: ["dasatinib", "blinatumomab"], trials: ["d-alba"],
    tldr: "With longer follow-up, most adults treated with dasatinib and blinatumomab were still alive. Outcomes were worse with a particular set of gene deletions.",
    summary: "At a median follow-up of 53 months, disease-free survival was 75.8%, overall survival 80.7% and event-free survival 74.6% among the 63 patients. Disease carrying the deletions named IKZF1 plus did significantly worse.",
    whatItMeans: "Deep responses lasted for many people, in a study that had no comparison group.",
    caveats: ["A single group of patients.", "Transplant was used mainly for people whose residual disease persisted."],
  }),
  paper({
    id: "paper-ino-vate-final-report-cancer-2019", name: "INO-VATE final report: inotuzumab ozogamicin versus standard care for relapsed or refractory ALL",
    pmid: "30920645", doi: "10.1002/cncr.32116", journal: "Cancer", year: 2019, authors: "Kantarjian HM, DeAngelo DJ, Stelljes M, et al.", nct: "NCT01564784",
    paperType: "rct", studyRole: "updated-analysis", drugs: ["inotuzumab-ozogamicin"], trials: ["ino-vate"],
    tldr: "In the final analysis, more people were alive at two years with inotuzumab ozogamicin than with chemotherapy. Serious liver injury was more frequent.",
    summary: "The final report of INO-VATE included 164 people assigned to inotuzumab ozogamicin and 162 to standard care. Two-year overall survival was 22.8% and 10.0%. Veno-occlusive disease of the liver occurred in 23 of 164 treated with inotuzumab and 3 of 143 treated with chemotherapy.",
    whatItMeans: "The drug brought more people to transplant, and the liver risk has to be weighed against that.",
    caveats: ["Open label, with a choice of chemotherapy regimens in the comparison group."],
  }),
  paper({
    id: "paper-ino-vate-hepatic-lancet-haematol-2017", name: "INO-VATE liver safety: sinusoidal obstruction syndrome with inotuzumab ozogamicin and after transplant",
    pmid: "28687420", doi: "10.1016/S2352-3026(17)30103-5", journal: "The Lancet Haematology", year: 2017, authors: "Kantarjian HM, DeAngelo DJ, Advani AS, et al.", nct: "NCT01564784",
    paperType: "rct", studyRole: "secondary-analysis", drugs: ["inotuzumab-ozogamicin"], trials: ["ino-vate"],
    tldr: "Liver injury after a stem-cell transplant was much more common in people who had received inotuzumab ozogamicin, and some cases were fatal.",
    summary: "Among people in INO-VATE who went on to transplant, sinusoidal obstruction syndrome affected 17 of 77 after inotuzumab ozogamicin and 1 of 32 after standard care. Transplant preparation with two alkylating drugs and a raised bilirubin were linked to higher risk.",
    whatItMeans: "Liver tests and the choice of transplant preparation matter for anyone moving from this drug to transplant.",
    caveats: ["The groups who reached transplant were not formed by chance.", "Risk factors were identified after the trial."],
  }),
  paper({
    id: "paper-zuma-3-brexucabtagene-lancet-2021", name: "ZUMA-3: brexucabtagene autoleucel for adults with relapsed or refractory B-cell ALL",
    pmid: "34097852", doi: "10.1016/S0140-6736(21)01222-8", journal: "Lancet", year: 2021, authors: "Shah BD, Ghobadi A, Oluwole OO, et al.", nct: "NCT02614066",
    paperType: "nonrandomized-trial", studyRole: "primary-report", drugs: ["brexucabtagene-autoleucel"], trials: ["zuma-3"],
    tldr: "Most adults who received this CAR T-cell infusion reached remission. Serious immune and nervous system reactions were common, and there was no comparison group.",
    summary: "In the phase 2 part of ZUMA-3, 71 adults were enrolled and 55 received the infusion. At a median follow-up of 16.4 months, 39 of the 55 had a complete remission, with or without full blood count recovery. Grade 3 or higher cytokine release syndrome occurred in 24% and neurological events in 25%, and two deaths were judged related to the treatment.",
    whatItMeans: "It offers a route to remission after other treatments have failed, with risks that need a specialist centre.",
    caveats: ["Single group, with no comparison.", "Results count only people who received the infusion."],
  }),
  paper({
    id: "paper-zuma-3-five-year-tct-2026", name: "ZUMA-3 five-year follow-up of brexucabtagene autoleucel in adults with relapsed or refractory B-cell ALL",
    pmid: "42988007", doi: "10.1016/j.jtct.2026.11.003", journal: "Transplantation and Cellular Therapy", year: 2026, authors: "Oluwole OO, Ghobadi A, Cassaday RD, et al.", nct: "NCT02614066",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", drugs: ["brexucabtagene-autoleucel"], trials: ["zuma-3"],
    tldr: "Five years on, two in five adults given the pivotal dose of this CAR T-cell treatment were alive.",
    summary: "This analysis pooled the adults from both phases of ZUMA-3 who received the pivotal dose, 78 in all. At a median follow-up of 65.7 months, five-year overall survival was 40%.",
    whatItMeans: "Some remissions last for years.",
    caveats: ["No comparison group.", "The pooled group includes people from the early phase of the trial."],
  }),
  paper({
    id: "paper-eliana-three-year-jco-2023", name: "ELIANA three-year update: tisagenlecleucel for children and young adults with relapsed or refractory B-cell ALL",
    pmid: "36399695", doi: "10.1200/JCO.22.00642", journal: "Journal of Clinical Oncology", year: 2023, authors: "Laetsch TW, Maude SL, Rives S, et al.", nct: "NCT02435849",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", drugs: ["tisagenlecleucel"], trials: ["eliana"],
    tldr: "At three years, many children and young adults given tisagenlecleucel were still alive.",
    summary: "With a median follow-up of 38.8 months among 79 infused patients, event-free survival at three years was 44% and overall survival 63%.",
    whatItMeans: "For some children and young adults, one infusion gave a lasting remission.",
    caveats: ["Single group, with no comparison.", "Results count only people who were infused."],
  }),
  paper({
    id: "paper-eliana-five-year-jco-2026", name: "ELIANA five-year results: tisagenlecleucel for children and young adults with relapsed or refractory B-cell ALL",
    pmid: "42525896", doi: "10.1200/JCO-25-01471", journal: "Journal of Clinical Oncology", year: 2026, authors: "Grupp SA, Maude SL, Rives S, et al.", nct: "NCT02435849",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", drugs: ["tisagenlecleucel"], trials: ["eliana"],
    tldr: "Five years after infusion, more than half of the children and young adults in this analysis were estimated to be alive.",
    summary: "With a median follow-up of 79.4 months among 79 infused patients, estimated overall survival at five years was 55.0% or 62.4%, depending on how later stem-cell transplants were counted.",
    whatItMeans: "The benefit can last, although the two ways of counting give different figures.",
    caveats: ["Single group, with no comparison.", "Results count only people who were infused."],
  }),
  paper({
    id: "paper-gimema-all2820-ponatinib-blinatumomab-nejm-2026", name: "GIMEMA ALL2820: ponatinib with blinatumomab versus imatinib with chemotherapy for newly diagnosed Philadelphia-positive ALL",
    pmid: "42874102", doi: "10.1056/NEJMoa2606208", journal: "New England Journal of Medicine", year: 2026, authors: "Chiaretti S, Piciocchi A, Skert C, et al.", nct: "NCT04722848",
    paperType: "rct", studyRole: "primary-report", drugs: ["ponatinib", "blinatumomab", "imatinib"], trials: ["gimema-all2820"],
    tldr: "A treatment without standard chemotherapy kept more adults free of a setback at two years than imatinib with chemotherapy.",
    summary: "The trial randomly assigned 236 adults, two to one, to ponatinib with blinatumomab or to imatinib with chemotherapy. Estimated two-year event-free survival was 86% and 67% at a median follow-up of 23.7 months. Overall survival at that point was 90% and 85%.",
    whatItMeans: "It is randomised support for first treatment without chemotherapy in this disease. Longer follow-up is needed for survival.",
    caveats: ["People in the control group could switch if residual disease persisted or returned.", "Follow-up was short."],
  }),
  paper({
    id: "paper-ukall14-nelarabine-t-all-hemasphere-2026", name: "UKALL14: one course of nelarabine for adults with T-cell precursor ALL",
    pmid: "42824995", doi: "10.1002/hem3.70480", journal: "HemaSphere", year: 2026, authors: "Rowntree CJ, Kirkwood AA, Farah N, et al.", nct: "NCT01085617",
    paperType: "rct", studyRole: "primary-report", drugs: ["nelarabine"], trials: ["ukall14"],
    tldr: "In adults, adding one course of nelarabine was well tolerated but did not improve outcomes.",
    summary: "UKALL14 randomly assigned 143 adults aged 25 to 65 with T-cell precursor acute lymphoblastic leukaemia to standard treatment with or without nelarabine. Event-free survival did not differ significantly, and severe side effects did not differ.",
    whatItMeans: "A result in children and young adults with a longer course may not carry over to one course in older adults.",
    caveats: ["A modest number of patients, so a smaller benefit cannot be ruled out.", "One course, where the childhood trial gave six."],
  }),
];

const trials: TrialInput[] = [
  {
    id: "zuma-3", kind: "trial", asOf, name: "ZUMA-3", nct: "NCT02614066", phase: "1/2", status: "positive", yearReported: 2021,
    sponsor: "Kite, A Gilead Company", enrolled: 125,
    setting: "Relapsed or refractory B-cell precursor acute lymphoblastic leukaemia in adults: brexucabtagene autoleucel, one group",
    tldr: "This study gave adults whose leukaemia had returned a CAR T-cell infusion made from their own cells, and most of those infused reached remission.",
    summary: "ZUMA-3 is a phase 1 and 2 study sponsored by Kite, registered as NCT02614066, of brexucabtagene autoleucel in adults with relapsed or refractory B-cell precursor acute lymphoblastic leukaemia. It has no comparison group. In the phase 2 report, 39 of 55 infused adults had a complete remission with or without full blood count recovery, and serious immune and nervous system reactions were common.",
    result: "39 of 55 infused adults in phase 2 reached complete remission, with or without full blood count recovery.",
    drugs: ["brexucabtagene-autoleucel"], cancers, technologies: ["car-t"], targets: ["cd19"], links: [ct("NCT02614066")],
    keyPapers: ["paper-zuma-3-brexucabtagene-lancet-2021", "paper-zuma-3-five-year-tct-2026"],
  },
  {
    id: "gimema-all2820", kind: "trial", asOf, name: "GIMEMA ALL2820", nct: "NCT04722848", phase: "3", status: "positive", yearReported: 2026,
    sponsor: "Gruppo Italiano Malattie EMatologiche dell'Adulto", enrolled: 236,
    setting: "Newly diagnosed Philadelphia-positive acute lymphoblastic leukaemia in adults: ponatinib with blinatumomab versus imatinib with chemotherapy",
    tldr: "This trial compared first treatment without standard chemotherapy against imatinib with chemotherapy, and the new approach did better for event-free survival.",
    summary: "GIMEMA ALL2820, registered as NCT04722848, randomly assigned 236 adults with newly diagnosed Philadelphia-positive acute lymphoblastic leukaemia to ponatinib with blinatumomab or to imatinib with chemotherapy. Estimated two-year event-free survival was 86% against 67%.",
    result: "Two-year event-free survival 86% with ponatinib and blinatumomab against 67% with imatinib and chemotherapy.",
    drugs: ["ponatinib", "blinatumomab", "imatinib"], cancers, targets: ["bcr-abl", "cd19"], technologies: ["kinase-inhibitors", "t-cell-engager"], links: [ct("NCT04722848")],
    keyPapers: ["paper-gimema-all2820-ponatinib-blinatumomab-nejm-2026"],
  },
  {
    id: "ukall14", kind: "trial", asOf, name: "UKALL14", nct: "NCT01085617", phase: "3", status: "completed", yearReported: 2026,
    sponsor: "University College London", enrolled: 143, enrolledBasis: "randomised",
    enrolledNote: "The figure is the 143 adults randomised in the T-cell part of the study; the registry record, NCT01085617, covers the whole trial and states no enrolment figure.",
    setting: "Newly diagnosed T-cell precursor acute lymphoblastic leukaemia in adults aged 25 to 65: standard treatment with or without one course of nelarabine",
    tldr: "This British trial tested whether one extra course of a drug aimed at T cells would help adults, and it did not improve outcomes.",
    summary: "UKALL14, registered as NCT01085617, included a randomised comparison for adults with T-cell precursor acute lymphoblastic leukaemia of standard treatment with or without one course of nelarabine. Event-free survival and severe side effects did not differ significantly between the groups.",
    result: "No significant difference in event-free survival with one course of nelarabine in T-cell disease.",
    drugs: ["nelarabine"], cancers, technologies: ["cytotoxic-chemotherapy"], links: [ct("NCT01085617")],
    keyPapers: ["paper-ukall14-nelarabine-t-all-hemasphere-2026"],
  },
];

const entities: EntityInput[] = [...papers, ...trials];

const spike: Spike = {
  cancerId: "all-leukemia",
  patch: {},
  entities,
  supplements: [
    { id: "paper-e1910-blinatumomab-mrd-negative-all-nejm-2024", pmid: "39047240" },
    { id: "paper-ino-vate-inotuzumab-all-nejm-2016", pmid: "27292104", trials: ["ino-vate"] },
    { id: "paper-eliana-tisagenlecleucel-nejm-2018", pmid: "29385370" },
    { id: "e1910", keyPapers: ["paper-e1910-blinatumomab-mrd-negative-all-nejm-2024"] },
    { id: "phallcon", keyPapers: ["paper-phallcon-ponatinib-ph-all-jama-2024"] },
    { id: "d-alba", keyPapers: ["paper-d-alba-dasatinib-blinatumomab-nejm-2020", "paper-d-alba-long-term-jco-2024"] },
    { id: "tower", keyPapers: ["paper-blinatumomab-all-leukemia-n-engl-j-med-2017"] },
    { id: "ino-vate", keyPapers: ["paper-ino-vate-inotuzumab-all-nejm-2016", "paper-ino-vate-final-report-cancer-2019", "paper-ino-vate-hepatic-lancet-haematol-2017", "paper-ino-vate-molecular-profile-2024"] },
    { id: "eliana", keyPapers: ["paper-eliana-tisagenlecleucel-nejm-2018", "paper-eliana-three-year-jco-2023", "paper-eliana-five-year-jco-2026"] },
    { id: "aall0434", keyPapers: ["paper-aall0434-nelarabine-t-all-dunsmore-jco-2020"] },
  ],
};

export default spike;
