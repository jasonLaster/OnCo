import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const petalDrugs = ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone", "methotrexate"];
const fowarcDrugs = ["fluorouracil", "leucovorin", "oxaliplatin"];

function sources(pmid: string, pmcid: string, doi: string, id: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const registry = `https://clinicaltrials.gov/study/${id}`;
  return {
    asOf, pmid, doi, year: 2025, studyRole: "secondary-analysis",
    registrations: [{ registry: "ClinicalTrials.gov", id, url: registry }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url },
      { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: id, url: registry },
    ],
  } satisfies Partial<PaperInput>;
}

const petal = sources("40397196", "PMC12141138", "10.1007/s00277-025-06402-1", "NCT00554164");
const fowarc = sources("40399932", "PMC12096767", "10.1186/s12916-025-04128-5", "NCT01211210");

export const trials517: TrialInput[] = [
  {
    id: "petal", kind: "trial", name: "PETAL", asOf, nct: "NCT00554164", phase: "3",
    sponsor: "University Hospital, Essen", status: "completed",
    setting: "First treatment for aggressive non-Hodgkin lymphoma",
    tldr: "An interim scan guided which treatments researchers compared for aggressive lymphoma.",
    summary: "After two cycles of chemotherapy, patients had a PET scan. For people with a negative scan and a lymphoma carrying CD20, the study tested two extra doses of rituximab. For those with a positive scan it tested a switch to more intensive chemotherapy.",
    result: "Patients reported no consistent quality of life differences between treatments within either scan group. Few people with a positive scan completed the later questionnaires.",
    cancers: ["non-hodgkin-lymphoma", "dlbcl"], drugs: petalDrugs, keyPapers: ["paper-petal-quality-of-life", "paper-duhrsen-petal-10yr-blood-neoplasia-2024", "paper-petal-glucose-genotypes"], links: [...petal.links, { label: "10-year follow-up", url: "https://doi.org/10.1016/j.bneo.2024.100018" }],
  },
  {
    id: "fowarc", kind: "trial", name: "FOWARC", asOf, nct: "NCT01211210", phase: "2/3",
    sponsor: "Sun Yat-sen University", setting: "Treatment before surgery for stage II or III rectal cancer in China",
    tldr: "FOWARC compared three ways to give chemotherapy with or without radiotherapy before rectal cancer surgery.",
    summary: "Patients received fluorouracil with radiotherapy, or modified FOLFOX chemotherapy with or without radiotherapy. Surgery and further chemotherapy followed. A study at one centre examined how much treatment patients received.",
    result: "Among 219 patients who answered a questionnaire before treatment, 61 received less chemotherapy or radiotherapy than the study threshold.",
    cancers: ["rectal-cancer", "colorectal"], drugs: fowarcDrugs, keyPapers: ["paper-fowarc-distress-adherence"], links: fowarc.links,
  },
];

export const papers517: PaperInput[] = [
  {
    ...petal, id: "paper-petal-quality-of-life", kind: "paper", name: "Quality of life during and after treatment for aggressive lymphoma (PETAL)",
    authors: "Dührsen U, Prange-Krex G, et al.", journal: "Annals of Hematology", paperType: "rct",
    trials: ["petal"], cancers: ["non-hodgkin-lymphoma", "dlbcl"], drugs: petalDrugs, participants: 558,
    sampleFlow: [{ stage: "Trial participants in this report", n: 862 }, { stage: "Answered before treatment", n: 558 }, { stage: "Also answered at least once later", n: 481 }, { stage: "Answered at the end of treatment", n: 327 }, { stage: "Answered at 12 months after treatment", n: 200 }, { stage: "Complete series of questionnaires", n: 82 }],
    tldr: "People reported more fatigue during lymphoma treatment. Fewer people answered the later questionnaires, especially if their lymphoma had progressed.",
    summary: "PETAL asked people with aggressive non-Hodgkin lymphoma about daily life before, during and after chemotherapy. An interim PET scan determined which treatment options the trial compared. The researchers also looked at how physical and cognitive functioning before treatment related to survival.",
    findings: [
      "Average fatigue scores rose from 38.9 before treatment to 45.1 at the end of treatment and fell to 29.1 a year later. Higher scores mean more fatigue.",
      "Neither extra rituximab after a negative scan nor a switch to intensive chemotherapy after a positive scan showed a consistent quality of life advantage.",
      "People with higher physical or cognitive functioning scores before treatment tended to live longer after accounting for lymphoma type and the International Prognostic Index.",
    ],
    whatItMeans: "Later scores describe a group that increasingly included people doing well. They may overstate recovery for everyone who started treatment.",
    caveats: ["All analyses were exploratory. Only 14 people in each treatment group with a positive scan answered at the end of treatment.", "The survival models do not give fitted sample sizes. The paper explicitly dates freedom from progression from the interim scan but leaves the other survival starting points unclear."],
  },
  {
    ...fowarc, id: "paper-fowarc-distress-adherence", kind: "paper", name: "Distress and completion of rectal cancer treatment (FOWARC)",
    authors: "Shi L, Zhang J, Deng Y.", journal: "BMC Medicine", paperType: "observational",
    trials: ["fowarc"], cancers: ["rectal-cancer", "colorectal"], drugs: fowarcDrugs, participants: 219,
    sampleFlow: [{ stage: "Enrolled at the main centre", n: 329 }, { stage: "Completed the questionnaire before treatment", n: 219 }],
    studyDesign: { allocation: { method: "randomized" }, arms: [
      { name: "Fluorouracil plus radiotherapy", role: "active-comparator", n: 67 },
      { name: "Modified FOLFOX plus radiotherapy", role: "experimental", n: 66 },
      { name: "Modified FOLFOX alone", role: "experimental", n: 86 },
    ] },
    tldr: "People who felt more distress before rectal cancer treatment were more likely to receive less than the planned amount of treatment.",
    summary: "Researchers revisited data from one FOWARC centre. They counted people who received fewer than ten chemotherapy cycles across both sides of surgery or less than 37 Gy of radiotherapy when their plan included it. Patients rated tension, worry, irritability and depression before treatment.",
    findings: [
      "Of 219 people, 61 fell below one or both thresholds. Of these, 59 had fewer than ten chemotherapy cycles. Of 133 people assigned radiotherapy, 10 received less than 37 Gy.",
      "For each point higher on the distress scale, the adjusted odds ratio for receiving less treatment was 4.37 (95% confidence interval 1.92 to 9.96).",
      "The estimate was less precise when researchers looked only at people who had radiotherapy. The confidence interval included no association.",
    ],
    whatItMeans: "Asking about distress may help identify people who need support during treatment. This study cannot tell whether treating distress would change how much therapy people receive.",
    caveats: ["This was a post hoc analysis. The trial assigned treatment at random, but people differed in distress before treatment. The analysis excluded 110 people without a baseline questionnaire.", "The paper calls the trial phase III. The registry lists phases II and III. This report concerns treatment delivery and side effects, without a comparison of cancer control."],
  },
  {
    ...sources("40407887", "PMC12141397", "10.1007/s00277-025-06303-3", "NCT03217812"),
    id: "paper-octans-quality-of-life", kind: "paper", name: "Quality of life with daratumumab for newly diagnosed myeloma in Asia (OCTANS)",
    authors: "Fu W, Bang SM, et al.", journal: "Annals of Hematology", paperType: "rct", participants: 220,
    trials: ["octans"], cancers: ["multiple-myeloma"], drugs: ["daratumumab", "bortezomib", "melphalan", "prednisone"],
    studyDesign: { allocation: { method: "randomized", ratio: "2:1", masking: "open-label", sites: 39 }, arms: [
      { name: "D-VMP", role: "experimental", n: 146, description: "Daratumumab with bortezomib, melphalan and prednisone" },
      { name: "VMP", role: "active-comparator", n: 74, description: "Bortezomib, melphalan and prednisone" },
    ] },
    tldr: "People in both groups generally felt better during myeloma treatment. Those taking daratumumab reported larger improvements on some measures at specific visits.",
    summary: "OCTANS enrolled Asian adults with newly diagnosed myeloma who could not have a stem cell transplant. Everyone received bortezomib, melphalan and prednisone. One group also received daratumumab and could continue it alone. Patients answered questions about their health, daily activities and symptoms.",
    findings: [
      "At nine months, average global health scores rose by 12.7 points with daratumumab and 6.4 points without it. The groups showed no statistically significant difference on this measure at other visits.",
      "At 12 months the group taking daratumumab reported better changes in social functioning and in nausea and vomiting.",
      "The groups showed no statistically significant differences on either the general health rating or the utility score from the EuroQol questionnaire.",
    ],
    whatItMeans: "The differences depended on which question people answered and when. Most scores improved by similar amounts in both groups.",
    caveats: ["Quality of life was a secondary outcome. Patients knew which medicines they received. The analysis required a baseline and at least one later assessment.", "Fewer people answered later, and treatment lasted longer with daratumumab. The paper gives some results only in graphs and does not state how many people contributed to each fitted model."],
  },
];
