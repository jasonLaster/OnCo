import type { EntityInput, PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Myelofibrosis and polycythaemia vera papers for src/data/reasoning/mpn-treatment. PubMed abstracts, the
// PubMed Central text of the five-year ropeginterferon letter and registry records read on 2026-12-12. Only
// papers and trials the corpus did not already hold are added here; the rest are supplemented.
const asOf = "2026-12-12";
const MF = ["primary-myelofibrosis", "myeloproliferative-neoplasms"];
const PV = ["polycythaemia-vera", "myeloproliferative-neoplasms"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [ct(nct)] : []),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-comfort-1-five-year-jhematol-oncol-2017", name: "COMFORT-I five years on: ruxolitinib against placebo in myelofibrosis",
    pmid: "28228106", doi: "10.1186/s13045-017-0417-z", journal: "Journal of Hematology and Oncology", year: 2017, authors: "Verstovsek S, Mesa RA, Gotlib J, et al.", nct: "NCT00952289",
    paperType: "rct", studyRole: "updated-analysis", participants: 309, cancers: MF, drugs: ["ruxolitinib"], trials: ["comfort-i"],
    tldr: "After five years, people first given ruxolitinib had lived longer than people first given a placebo, even though the placebo group was later allowed to take the drug.",
    summary: "The final analysis of COMFORT-I followed adults with intermediate-2 or high-risk myelofibrosis who had been randomly assigned to ruxolitinib or placebo. Median overall survival had not been reached with ruxolitinib and was 200 weeks with placebo, hazard ratio 0.69. Nobody was still on placebo at the end of the study.",
    findings: ["Overall survival hazard ratio 0.69 (95% CI 0.50 to 0.96).", "Median length of spleen response on ruxolitinib was 168.3 weeks.", "27.7% of those first given ruxolitinib were still taking it when the study ended."],
    whatItMeans: "The survival difference persisted despite crossover. Few people stayed on treatment for the whole period.",
    caveats: ["The placebo group crossed over to ruxolitinib, so long-term survival is not a clean comparison.", "Funded by the company that makes the drug."],
  }),
  paper({
    id: "paper-comfort-2-five-year-leukemia-2016", name: "COMFORT-II five years on: ruxolitinib against best available therapy in myelofibrosis",
    pmid: "27211272", doi: "10.1038/leu.2016.148", journal: "Leukemia", year: 2016, authors: "Harrison CN, Vannucchi AM, Kiladjian JJ, et al.", nct: "NCT00934544",
    paperType: "rct", studyRole: "updated-analysis", participants: 219, cancers: MF, drugs: ["ruxolitinib"], trials: ["comfort-ii"],
    tldr: "At five years the risk of death was lower with ruxolitinib, but the range of uncertainty included no difference.",
    summary: "The final analysis of COMFORT-II compared people randomly assigned to ruxolitinib with people assigned to the best available therapy. Median overall survival was not reached with ruxolitinib and was 4.1 years with best available therapy, hazard ratio 0.67 (95% CI 0.44 to 1.02). Patients on best available therapy could switch to ruxolitinib.",
    findings: ["Overall survival hazard ratio 0.67 (95% CI 0.44 to 1.02).", "A crossover-corrected estimate was 0.44 (95% CI 0.18 to 1.04)."],
    whatItMeans: "It points the same way as COMFORT-I without settling the survival question on its own.",
    caveats: ["Open-label, with crossover from the control group.", "The interval for survival includes no difference."],
  }),
  paper({
    id: "paper-comfort-pooled-survival-jhematol-oncol-2017", name: "COMFORT-I and COMFORT-II pooled: survival with ruxolitinib in myelofibrosis",
    pmid: "28962635", doi: "10.1186/s13045-017-0527-7", journal: "Journal of Hematology and Oncology", year: 2017, authors: "Verstovsek S, Gotlib J, Mesa RA, et al.",
    paperType: "meta-analysis", studyRole: "secondary-analysis", participants: 528, cancers: MF, drugs: ["ruxolitinib"], trials: ["comfort-i", "comfort-ii"],
    tldr: "Putting the two ruxolitinib trials together, people first given the drug lived longer than people first given placebo or another treatment.",
    summary: "An exploratory analysis pooled five years of data from 528 patients in COMFORT-I and COMFORT-II. Median overall survival was 5.3 years with ruxolitinib and 3.8 years in the control groups, hazard ratio 0.70. Statistical methods that correct for crossover made the difference larger.",
    findings: ["Median overall survival 5.3 versus 3.8 years, hazard ratio 0.70 (95% CI 0.54 to 0.91)."],
    whatItMeans: "It is the clearest survival signal for ruxolitinib, but it was not the planned test of either trial.",
    caveats: ["Exploratory pooled analysis.", "All continuing control patients had crossed over by three years."],
  }),
  paper({
    id: "paper-manifest-2-pelabresib-ruxolitinib-nat-med-2025", name: "MANIFEST-2: pelabresib added to ruxolitinib as first treatment for myelofibrosis",
    pmid: "40065169", doi: "10.1038/s41591-025-03572-3", journal: "Nature Medicine", year: 2025, authors: "Rampal RK, Grosicki S, Chraniuk D, et al.", nct: "NCT04603495",
    paperType: "rct", studyRole: "primary-report", participants: 430, cancers: MF, drugs: ["pelabresib", "ruxolitinib"], trials: ["manifest-2"],
    tldr: "Adding pelabresib to ruxolitinib shrank the spleen enough in many more people. The extra gain in symptoms did not reach statistical significance.",
    summary: "MANIFEST-2 randomly assigned people with myelofibrosis who had never taken a JAK inhibitor to pelabresib or placebo, each with ruxolitinib. A spleen volume reduction of at least 35% at week 24 was seen in 65.9% versus 35.2%. The change in symptom score differed by 1.94 points, which did not reach statistical significance.",
    findings: ["Spleen volume reduction of at least 35%: 65.9% versus 35.2%.", "Symptom score at least halved: 52.3% versus 46.3%.", "Severe low platelets 13.2% versus 6.1%; severe anaemia 23.1% versus 36.5%."],
    whatItMeans: "The combination shrinks the spleen more often than ruxolitinib alone. It has not been shown to help people live longer.",
    caveats: ["Spleen size is a stand-in for how people feel and how long they live.", "Follow-up reported here is 24 weeks for the main endpoints."],
  }),
  paper({
    id: "paper-momentum-week-48-lancet-haematol-2023", name: "MOMENTUM at 48 weeks: momelotinib after an earlier JAK inhibitor",
    pmid: "37517413", doi: "10.1016/S2352-3026(23)00174-6", journal: "The Lancet Haematology", year: 2023, authors: "Gerds AT, Verstovsek S, Vannucchi AM, et al.", nct: "NCT04173494",
    paperType: "rct", studyRole: "updated-analysis", participants: 195, cancers: MF, drugs: ["momelotinib", "danazol"], trials: ["momentum"],
    tldr: "Benefits seen at 24 weeks on momelotinib mostly lasted to 48 weeks. Serious side effects were common in this group of older, anaemic patients.",
    summary: "An updated analysis of MOMENTUM through week 48, after people first given danazol had switched to momelotinib. Of 171 people given momelotinib at any time, 46% had a serious adverse event and 18% had a fatal one, two of them considered possibly related to the drug.",
    findings: ["45% of evaluable people who continued momelotinib were symptom responders at week 48.", "Fatal adverse events in 18% of 171 people given momelotinib."],
    whatItMeans: "Longer follow-up found no new safety signal, but it is no longer a randomised comparison.",
    caveats: ["Open-label after week 24.", "The week 48 summaries were defined after the fact."],
  }),
  paper({
    id: "paper-persist-2-pacritinib-jama-oncol-2018", name: "PERSIST-2: pacritinib against best available therapy in myelofibrosis with low platelets",
    pmid: "29522138", doi: "10.1001/jamaoncol.2017.5818", journal: "JAMA Oncology", year: 2018, authors: "Mascarenhas J, Hoffman R, Talpaz M, et al.", nct: "NCT02055781",
    paperType: "rct", studyRole: "primary-report", participants: 311, cancers: MF, drugs: ["pacritinib", "ruxolitinib"], trials: ["persist-2"],
    tldr: "In people with myelofibrosis and low platelets, pacritinib shrank the spleen more often than other available treatment. Its effect on symptoms across both doses was not clear.",
    summary: "PERSIST-2 randomly assigned 311 people with myelofibrosis and a platelet count of 100 x 10^9 per litre or less to pacritinib once a day, pacritinib twice a day or best available therapy, which could include ruxolitinib. Spleen volume reduction of at least 35% at week 24 was 18% with pacritinib and 3% with best available therapy.",
    findings: ["Spleen volume reduction of at least 35%: 18% versus 3%.", "Symptom score at least halved: 25% versus 14% (P = 0.08).", "The twice-daily dose did better than best available therapy on both."],
    whatItMeans: "It is the main randomised evidence for a JAK inhibitor when platelets are low.",
    caveats: ["The trial stopped early after a safety hold.", "Crossover to pacritinib was allowed.", "The twice-daily comparison was not the main combined test."],
  }),
  paper({
    id: "paper-jakarta-fedratinib-jama-oncol-2015", name: "JAKARTA: fedratinib against placebo in myelofibrosis",
    pmid: "26181658", doi: "10.1001/jamaoncol.2015.1590", journal: "JAMA Oncology", year: 2015, authors: "Pardanani A, Harrison C, Cortes JE, et al.", nct: "NCT01437787",
    paperType: "rct", studyRole: "primary-report", participants: 289, cancers: MF, drugs: ["fedratinib"], trials: ["jakarta"],
    tldr: "Fedratinib shrank the spleen and eased symptoms far more often than placebo, but a serious brain condition appeared in a few people on the higher dose.",
    summary: "JAKARTA randomly assigned 289 adults with intermediate-2 or high-risk myelofibrosis to fedratinib 400 mg, fedratinib 500 mg or placebo. Confirmed spleen response at week 24 was 36% and 40% versus 1%. Encephalopathy was reported in four women on 500 mg, with Wernicke encephalopathy supported by scans in three.",
    findings: ["Spleen response: 36% (400 mg), 40% (500 mg), 1% (placebo).", "Symptom response: 36%, 34% and 7%.", "Encephalopathy in 4 women taking 500 mg a day."],
    whatItMeans: "The drug works on the spleen and symptoms. Thiamine must be checked and replaced because of the brain risk.",
    caveats: ["Compared with placebo, not with ruxolitinib.", "Development was stopped for a time after the encephalopathy cases."],
  }),
  paper({
    id: "paper-jakarta2-updated-am-j-hematol-2020", name: "JAKARTA2 re-analysed: fedratinib after ruxolitinib",
    pmid: "32129512", doi: "10.1002/ajh.25777", journal: "American Journal of Hematology", year: 2020, authors: "Harrison CN, Schaap N, Vannucchi AM, et al.", nct: "NCT01523171",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 97, cancers: MF, drugs: ["fedratinib"], trials: ["jakarta2"],
    tldr: "In people for whom ruxolitinib had stopped working or was not tolerated, about three in ten had their spleen shrink enough on fedratinib. There was no comparison group.",
    summary: "An updated analysis of the single-group JAKARTA2 study counted all 97 treated patients. Spleen volume response was 31% and symptom response 27%. The figures replace the higher ones first reported in a per-protocol group.",
    findings: ["Spleen volume response 31% in all 97 treated patients.", "Symptom response 27%.", "Grade 3 to 4 anaemia 38% and low platelets 22%."],
    whatItMeans: "Fedratinib can still work after ruxolitinib, though how much better it is than other options is not shown here.",
    caveats: ["A single group with no comparison.", "The study was stopped early."],
  }),
  paper({
    id: "paper-cyto-pv-haematocrit-target-nejm-2013", name: "CYTO-PV: how low to keep the haematocrit in polycythaemia vera",
    pmid: "23216616", doi: "10.1056/NEJMoa1208500", journal: "New England Journal of Medicine", year: 2013, authors: "Marchioli R, Finazzi G, Specchia G, et al.", nct: "NCT01645124",
    paperType: "rct", studyRole: "primary-report", participants: 365, cancers: PV, drugs: ["hydroxyurea"], trials: ["cyto-pv"],
    tldr: "Keeping the haematocrit below 45% led to fewer deaths from heart and blood vessel disease and fewer serious clots than allowing 45% to 50%.",
    summary: "CYTO-PV randomly assigned 365 adults with JAK2-positive polycythaemia vera to a haematocrit target below 45% or 45% to 50%, using phlebotomy, hydroxyurea or both. After a median of 31 months the main outcome occurred in 2.7% and 9.8%.",
    findings: ["Cardiovascular death or major thrombosis: 2.7% versus 9.8%.", "Hazard ratio 3.91 for the higher target (95% CI 1.45 to 10.53)."],
    whatItMeans: "A haematocrit below 45% is the usual target because of this trial.",
    caveats: ["Few events in either group.", "The trial compared targets, not drugs."],
  }),
  paper({
    id: "paper-proud-pv-five-year-leukemia-2022", name: "Ropeginterferon alfa-2b in polycythaemia vera: results at five years",
    pmid: "35210530", doi: "10.1038/s41375-022-01528-x", journal: "Leukemia", year: 2022, authors: "Kiladjian JJ, Klade C, Georgiev P, et al.", nct: "NCT02218047",
    paperType: "rct", studyRole: "updated-analysis", participants: 171, cancers: PV, drugs: ["ropeginterferon-alfa-2b", "hydroxyurea"], trials: ["proud-pv"],
    tldr: "Over five years, ropeginterferon lowered the amount of the JAK2 mutation in the blood far more often than control treatment. The gain in blood count response was less certain.",
    summary: "A research letter reporting five years of PROUD-PV and its extension in 171 people. Complete haematological response was 55.8% with ropeginterferon and 44.0% in the control group (p = 0.0974). Molecular response was 69.1% and 21.6%.",
    findings: ["Complete haematological response: 55.8% versus 44.0% (p = 0.0974).", "Molecular response: 69.1% versus 21.6%."],
    whatItMeans: "The clearest long-term difference is in the mutation level. Whether that prevents clots or later disease is not shown.",
    caveats: ["Only people who entered the extension were counted.", "The control group moved from hydroxyurea to best available treatment after a year.", "A research letter funded by the drug maker."],
  }),
  paper({
    id: "paper-response-ruxolitinib-polycythaemia-vera-nejm-2015", name: "RESPONSE: ruxolitinib for polycythaemia vera after hydroxyurea",
    pmid: "25629741", doi: "10.1056/NEJMoa1409002", journal: "New England Journal of Medicine", year: 2015, authors: "Vannucchi AM, Kiladjian JJ, Griesshammer M, et al.", nct: "NCT01243944",
    paperType: "rct", studyRole: "primary-report", participants: 222, cancers: PV, drugs: ["ruxolitinib"], trials: ["response"],
    tldr: "When hydroxyurea had failed or was not tolerated, ruxolitinib controlled the haematocrit and spleen far more often than other treatment.",
    summary: "RESPONSE randomly assigned phlebotomy-dependent patients with an enlarged spleen to ruxolitinib or standard therapy. Both haematocrit control and a 35% spleen reduction at week 32 were reached by 21% and 1%.",
    findings: ["Main endpoint: 21% versus 1%.", "Haematocrit control: 60% versus 20%.", "Shingles 6% versus 0%."],
    whatItMeans: "It is why ruxolitinib is used after hydroxyurea in this disease.",
    caveats: ["Open-label.", "The main endpoint is a measure of blood counts and spleen size, not of clots or survival."],
  }),
  paper({
    id: "paper-response-five-year-lancet-haematol-2020", name: "RESPONSE five years on: ruxolitinib in polycythaemia vera",
    pmid: "31982039", doi: "10.1016/S2352-3026(19)30207-8", journal: "The Lancet Haematology", year: 2020, authors: "Kiladjian JJ, Zachee P, Hino M, et al.", nct: "NCT01243944",
    paperType: "rct", studyRole: "updated-analysis", participants: 222, cancers: PV, drugs: ["ruxolitinib"], trials: ["response"],
    tldr: "Responses to ruxolitinib mostly lasted five years. Survival was similar in the two groups, though most people in the other group had switched to ruxolitinib.",
    summary: "The five-year results of RESPONSE. 98 of 112 people first assigned to best available therapy crossed over to ruxolitinib. Survival at five years was 91.9% and 91.0% without correcting for that.",
    findings: ["Probability of keeping the main response at five years: 74%.", "Five-year survival 91.9% versus 91.0%."],
    whatItMeans: "It shows the responses last, not that ruxolitinib lengthens life.",
    caveats: ["88% of the control group crossed over."],
  }),
  paper({
    id: "paper-response-2-ruxolitinib-lancet-oncol-2017", name: "RESPONSE-2: ruxolitinib for polycythaemia vera without an enlarged spleen",
    pmid: "27916398", doi: "10.1016/S1470-2045(16)30558-7", journal: "The Lancet Oncology", year: 2017, authors: "Passamonti F, Griesshammer M, Palandri F, et al.", nct: "NCT02038036",
    paperType: "rct", studyRole: "primary-report", participants: 149, cancers: PV, drugs: ["ruxolitinib"], trials: ["response-2"],
    tldr: "In people without an enlarged spleen whose hydroxyurea had failed, ruxolitinib controlled the haematocrit about three times as often.",
    summary: "RESPONSE-2 randomly assigned 149 patients to ruxolitinib or investigator-selected best available therapy. Haematocrit control at week 28 was 62% versus 19%.",
    findings: ["Haematocrit control at week 28: 62% versus 19%."],
    whatItMeans: "The benefit does not depend on having an enlarged spleen.",
    caveats: ["Open-label.", "Haematocrit control is a stand-in for fewer clots."],
  }),
  paper({
    id: "paper-response-2-five-year-lancet-haematol-2022", name: "RESPONSE-2 five years on: ruxolitinib in polycythaemia vera without an enlarged spleen",
    pmid: "35597252", doi: "10.1016/S2352-3026(22)00102-8", journal: "The Lancet Haematology", year: 2022, authors: "Passamonti F, Palandri F, Saydam G, et al.", nct: "NCT02038036",
    paperType: "rct", studyRole: "updated-analysis", participants: 149, cancers: PV, drugs: ["ruxolitinib"], trials: ["response-2"],
    tldr: "At five years, haematocrit control was still holding in some people on ruxolitinib, and most people in the other group had switched to it.",
    summary: "The five-year results of RESPONSE-2. 77% of people first given best available therapy crossed over. Five-year overall survival was 96% with ruxolitinib and 91% with best available therapy.",
    findings: ["Durable haematocrit control at week 260: 22%.", "Five-year survival 96% versus 91%."],
    whatItMeans: "Long-term use was tolerated. Survival cannot be compared cleanly after so much crossover.",
    caveats: ["Heavy crossover from the control group."],
  }),
  paper({
    id: "paper-verify-rusfertide-jco-2026", name: "VERIFY: rusfertide against placebo in polycythaemia vera needing frequent phlebotomy",
    pmid: "42868322", doi: "10.1200/JCO-26-00992", journal: "Journal of Clinical Oncology", year: 2026, authors: "Kuykendall AT, Bankar A, Pettit KM, et al.", nct: "NCT05210790",
    paperType: "rct", studyRole: "primary-report", participants: 293, cancers: PV, drugs: ["rusfertide"], trials: ["verify"],
    tldr: "Rusfertide added to usual care meant many more people no longer needed blood to be removed, over the 32 weeks studied.",
    summary: "VERIFY randomly assigned 293 patients with polycythaemia vera who needed frequent phlebotomy to weekly rusfertide or placebo, with or without their usual cytoreductive drug. Clinical response in weeks 20 to 32 was 77% versus 33%.",
    findings: ["No phlebotomy eligibility in weeks 20 to 32: 77% versus 33%.", "Haematocrit kept below 45%: 63% versus 14%.", "Injection site reactions, anaemia and fatigue were the most common adverse events."],
    whatItMeans: "It reduces the need for phlebotomy. The trial was not designed to show fewer clots or longer life.",
    caveats: ["The controlled period was 32 weeks.", "Phlebotomy need and haematocrit are stand-ins for clots and survival."],
  }),
];

const t = (x: Omit<TrialInput, "kind" | "asOf">): TrialInput => ({ kind: "trial", asOf, ...x });

const trials: TrialInput[] = [
  t({
    id: "persist-2", name: "PERSIST-2", nct: "NCT02055781", phase: "3", status: "mixed", yearReported: 2018, sponsor: "CTI BioPharma", enrolled: 311,
    setting: "Myelofibrosis with a platelet count of 100 x 10^9 per litre or less: pacritinib versus best available therapy",
    tldr: "PERSIST-2 tested pacritinib in myelofibrosis with low platelets, where other JAK inhibitors are harder to give. More people had their spleen shrink, but the symptom result across both doses was not clear.",
    summary: "PERSIST-2 randomly assigned 311 patients to pacritinib 400 mg once daily, pacritinib 200 mg twice daily or best available therapy, including ruxolitinib. Spleen volume reduction of at least 35% at week 24 was 18% versus 3%; a 50% fall in symptom score was 25% versus 14%, which did not reach statistical significance. The registry records the study as terminated.",
    result: "Spleen volume reduction of at least 35%: 18% vs 3%; symptom response 25% vs 14%, not significant.",
    outcomes: [
      { endpoint: "Spleen volume reduction of at least 35% at week 24", primary: true, unit: "%", arms: [{ name: "Pacritinib, both doses", value: 18 }, { name: "Best available therapy", value: 3 }], p: "0.001", source: "https://doi.org/10.1001/jamaoncol.2017.5818" },
      { endpoint: "At least 50% reduction in total symptom score at week 24", primary: true, unit: "%", arms: [{ name: "Pacritinib, both doses", value: 25 }, { name: "Best available therapy", value: 14 }], p: "0.08", source: "https://doi.org/10.1001/jamaoncol.2017.5818" },
    ],
    drugs: ["pacritinib"], cancers: MF, technologies: ["kinase-inhibitors"], links: [ct("NCT02055781")],
    keyPapers: ["paper-persist-2-pacritinib-jama-oncol-2018"],
  }),
  t({
    id: "jakarta", name: "JAKARTA", nct: "NCT01437787", phase: "3", status: "positive", yearReported: 2015, sponsor: "Sanofi; the registry now lists Bristol Myers Squibb", enrolled: 289, companies: ["bms"],
    setting: "Intermediate-2 or high-risk myelofibrosis, no earlier JAK2 inhibitor: fedratinib versus placebo",
    tldr: "JAKARTA showed that fedratinib shrinks the spleen and eases symptoms in myelofibrosis, and also found a risk of serious brain harm linked to thiamine.",
    summary: "JAKARTA randomly assigned 289 patients to fedratinib 400 mg, fedratinib 500 mg or placebo. Confirmed spleen response at week 24 was 36% with 400 mg, 40% with 500 mg and 1% with placebo. Encephalopathy was reported in four women taking 500 mg a day.",
    result: "Confirmed spleen response: 36% (400 mg) and 40% (500 mg) vs 1% on placebo.",
    outcomes: [{ endpoint: "Spleen volume reduction of at least 35% at week 24, confirmed", primary: true, unit: "%", arms: [{ name: "Fedratinib 400 mg", n: 96, value: 36 }, { name: "Fedratinib 500 mg", n: 97, value: 40 }, { name: "Placebo", n: 96, value: 1 }], source: "https://doi.org/10.1001/jamaoncol.2015.1590" }],
    drugs: ["fedratinib"], cancers: MF, technologies: ["kinase-inhibitors"], links: [ct("NCT01437787")],
    keyPapers: ["paper-jakarta-fedratinib-jama-oncol-2015"],
  }),
  t({
    id: "jakarta2", name: "JAKARTA2", nct: "NCT01523171", phase: "2", status: "positive", yearReported: 2017, sponsor: "Sanofi; the registry now lists Bristol Myers Squibb", enrolled: 97, companies: ["bms"],
    setting: "Myelofibrosis resistant to or intolerant of ruxolitinib: fedratinib, single group",
    tldr: "JAKARTA2 gave fedratinib to people for whom ruxolitinib had not worked or was not tolerated. Some still had the spleen shrink, but there was no comparison group.",
    summary: "JAKARTA2 was a single-group phase 2 study in 97 patients. An updated analysis of all treated patients found a spleen volume response of 31% and a symptom response of 27%, lower than the first per-protocol report. The study ended early after suspected Wernicke encephalopathy in other fedratinib trials.",
    result: "Updated intention-to-treat spleen volume response 31%; no comparison group.",
    outcomes: [{ endpoint: "Spleen volume reduction of at least 35% at the end of cycle 6", primary: true, unit: "%", arms: [{ name: "Fedratinib", n: 97, value: 31 }], source: "https://doi.org/10.1002/ajh.25777" }],
    drugs: ["fedratinib"], cancers: MF, technologies: ["kinase-inhibitors"], links: [ct("NCT01523171")],
    keyPapers: ["paper-jakarta2-updated-am-j-hematol-2020"],
  }),
];

const entities: EntityInput[] = [...papers, ...trials];

const spike: Spike = {
  cancerId: "primary-myelofibrosis",
  patch: {},
  entities,
  supplements: [
    // COMFORT-I's primary report was held without a PubMed id, so its reviewed results had nothing to key on.
    { id: "paper-comfort-1-ruxolitinib-myelofibrosis-nejm-2012", pmid: "22375971", trials: ["comfort-i"] },
    { id: "comfort-i", keyPapers: ["paper-comfort-1-ruxolitinib-myelofibrosis-nejm-2012", "paper-comfort-1-five-year-jhematol-oncol-2017", "paper-comfort-pooled-survival-jhematol-oncol-2017"] },
    { id: "comfort-ii", keyPapers: ["paper-comfort-ii-ruxolitinib-best-available-therapy-harrison-nejm-2012", "paper-comfort-2-five-year-leukemia-2016", "paper-comfort-pooled-survival-jhematol-oncol-2017"] },
    { id: "momentum", keyPapers: ["paper-momentum-momelotinib-lancet-2023", "paper-momentum-week-48-lancet-haematol-2023"] },
    { id: "manifest-2", keyPapers: ["paper-manifest-2-pelabresib-ruxolitinib-nat-med-2025"] },
    { id: "cyto-pv", keyPapers: ["paper-cyto-pv-haematocrit-target-nejm-2013"] },
    { id: "proud-pv", keyPapers: ["paper-gisslinger-lancet-haematol", "paper-proud-pv-five-year-leukemia-2022"] },
    { id: "response", keyPapers: ["paper-response-ruxolitinib-polycythaemia-vera-nejm-2015", "paper-response-five-year-lancet-haematol-2020"] },
    { id: "response-2", keyPapers: ["paper-response-2-ruxolitinib-lancet-oncol-2017", "paper-response-2-five-year-lancet-haematol-2022"] },
    { id: "majic-pv", keyPapers: ["paper-harrison-j-clin-oncol"] },
    { id: "verify", keyPapers: ["paper-verify-rusfertide-jco-2026"] },
  ],
};

export default spike;
