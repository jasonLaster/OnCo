import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancer = "primary-cns-lymphoma";
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const drugs = {
  ielsg20: ["methotrexate", "cytarabine"],
  "g-pcnsl-sg-1": ["methotrexate", "ifosfamide", "cytarabine"],
  precis: ["rituximab", "methotrexate", "etoposide", "carmustine", "prednisone", "cytarabine", "thiotepa", "busulfan", "cyclophosphamide"],
  "hovon-105": ["rituximab", "methotrexate", "carmustine", "teniposide", "prednisone", "cytarabine"],
  "alliance-51101": ["methotrexate", "temozolomide", "rituximab", "cytarabine", "thiotepa", "carmustine", "etoposide"],
  "rtog-1114": ["rituximab", "methotrexate", "procarbazine", "vincristine", "cytarabine"],
  "anocef-goelams": ["methotrexate", "temozolomide", "procarbazine", "vincristine", "cytarabine"],
  marta: ["methotrexate", "cytarabine", "rituximab", "busulfan", "thiotepa"],
  iloc: ["ibrutinib"],
};

function paper(trial: keyof typeof drugs, p: Pick<PaperInput, "id" | "name" | "authors" | "journal" | "year" | "studyRole" | "tldr" | "summary" | "whatItMeans" | "caveats"> & { pmid: string; doi: string }) {
  return {
    ...p, kind: "paper", asOf, trials: [trial], drugs: drugs[trial], cancers: [cancer],
    paperType: trial === "marta" || trial === "iloc" ? "nonrandomized-trial" : "rct",
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }],
  } satisfies PaperInput;
}

const papers = [
  paper("ielsg20", {
    id: "paper-pcnsl-ielsg20", name: "IELSG20, adding cytarabine to high-dose methotrexate in primary CNS lymphoma",
    pmid: "19767089", doi: "10.1016/S0140-6736(09)61416-1", journal: "The Lancet", year: 2009,
    authors: "Ferreri AJ, Reni M, Foppoli M, et al.", studyRole: "primary-report",
    tldr: "More people had a complete remission with both medicines. Severe effects on blood cells were also more common.",
    summary: "Among 79 people, complete remission after chemotherapy occurred in 46% with the combination and 18% with methotrexate alone. Both groups went on to whole-brain radiotherapy.",
    whatItMeans: "The comparison isolates the addition of cytarabine during initial treatment.",
    caveats: ["Remission after chemotherapy does not establish longer survival."],
  }),
  paper("g-pcnsl-sg-1", {
    id: "paper-pcnsl-g-pcnsl-sg-1", name: "G-PCNSL-SG-1, omitting whole-brain radiotherapy after methotrexate",
    pmid: "20970380", doi: "10.1016/S1470-2045(10)70229-1", journal: "The Lancet Oncology", year: 2010,
    authors: "Thiel E, Korfel A, Martus P, et al.", studyRole: "primary-report",
    tldr: "The trial could not establish that leaving out radiation preserved survival.",
    summary: "The trial randomised 551 people. The primary analysis included 318 treated according to plan. Among those in sustained complete remission, neurological side effects were more frequent after radiation.",
    whatItMeans: "Skipping radiation may spare some people long-term harm.",
    caveats: ["Patients without a complete response in the group assigned to omit radiation received cytarabine."],
  }),
  paper("g-pcnsl-sg-1", {
    id: "paper-pcnsl-g-pcnsl-sg-1-follow-up", name: "G-PCNSL-SG-1 final analysis of survival with and without whole-brain radiotherapy",
    pmid: "25716362", doi: "10.1212/WNL.0000000000001395", journal: "Neurology", year: 2015,
    authors: "Korfel A, Thiel E, Martus P, et al.", studyRole: "updated-analysis",
    tldr: "Longer follow-up still left uncertainty about the effect of radiation on survival.",
    summary: "In the final analysis of 320 people treated according to plan, median survival was 35.6 months with radiation and 37.1 months without it.",
    whatItMeans: "The study could not rule out a meaningful survival gain or loss.",
    caveats: ["This follow-up revisits the original trial with a different analysis count."],
  }),
  paper("precis", {
    id: "paper-pcnsl-precis", name: "PRECIS, whole-brain radiotherapy or autologous transplant for primary CNS lymphoma",
    pmid: "30785830", doi: "10.1200/JCO.18.00306", journal: "Journal of Clinical Oncology", year: 2019,
    authors: "Houillier C, Taillandier L, Dureau S, et al.", studyRole: "primary-report",
    tldr: "Both treatments met the study goal for disease control. Thinking skills declined after radiation.",
    summary: "In adults aged 18 to 60, two-year progression-free survival was 63% with radiation and 87% with transplant. Five people died of toxicity after transplant and one after radiation in this report.",
    whatItMeans: "Each treatment has different risks, including early toxicity and later changes in thinking.",
    caveats: ["Each group was assessed against its own target. The design did not test superiority."],
  }),
  paper("precis", {
    id: "paper-pcnsl-precis-follow-up", name: "PRECIS long-term follow-up of relapse, survival and thinking skills",
    pmid: "35834762", doi: "10.1200/JCO.22.00491", journal: "Journal of Clinical Oncology", year: 2022,
    authors: "Houillier C, Dureau S, Taillandier L, et al.", studyRole: "updated-analysis",
    tldr: "A decline in thinking skills was more common after radiation than after transplant.",
    summary: "After a median of eight years, cognitive decline was reported in 64% after whole-brain radiotherapy and 13% after transplant. Overall survival did not differ significantly.",
    whatItMeans: "Radiation dose matters when discussing long-term harm.",
    caveats: ["The trial used 40 Gy. These rates cannot be transferred to a lower dose."],
  }),
  paper("hovon-105", {
    id: "paper-pcnsl-hovon-105", name: "HOVON 105 / ALLG NHL 24, rituximab with methotrexate, carmustine, teniposide and prednisone",
    pmid: "30630772", doi: "10.1016/S1470-2045(18)30747-2", journal: "The Lancet Oncology", year: 2019,
    authors: "Bromberg JEC, Issa S, Bakunina K, et al.", studyRole: "primary-report",
    tldr: "The trial found no clear benefit from adding rituximab to this combination.",
    summary: "One-year event-free survival was 52% with rituximab and 49% without it. Events included failure to achieve complete remission, progression after response or death after response.",
    whatItMeans: "This trial tested the contribution of rituximab to a specific treatment.",
    caveats: ["It did not test removing rituximab from MATRix."],
  }),
  paper("alliance-51101", {
    id: "paper-pcnsl-alliance-51101", name: "Alliance 51101, transplant or etoposide and cytarabine for primary CNS lymphoma",
    pmid: "38598710", doi: "10.1182/bloodadvances.2023011657", journal: "Blood Advances", year: 2024,
    authors: "Batchelor TT, Giri S, Ruppert AS, et al.", studyRole: "primary-report",
    tldr: "More people assigned to the transplant plan were alive without worsening at two years. The groups already differed before consolidation.",
    summary: "From randomisation, two-year progression-free survival was 73% with the transplant plan and 51% with the other plan. Among people who completed consolidation, the corresponding estimates from its start were 86% and 71%.",
    whatItMeans: "Early losses during initial treatment affect the comparison.",
    caveats: ["The analysis of people who completed consolidation found no significant difference and included a selected group."],
  }),
  paper("rtog-1114", {
    id: "paper-pcnsl-rtog-1114", name: "RTOG 1114, low-dose whole-brain radiotherapy with R-MPV-A",
    pmid: "41189315", doi: "10.1093/neuonc/noaf221", journal: "Neuro-Oncology", year: 2026,
    authors: "Omuro A, DeAngelis LM, Polley MC, et al.", studyRole: "primary-report",
    tldr: "Adding low-dose radiation delayed worsening of the lymphoma.",
    summary: "Two-year progression-free survival was 78.7% with radiation and 54% without it. The study found no significant difference in overall survival or clear disadvantage on cognitive tests.",
    whatItMeans: "The trial tested a lower dose alongside a specific drug combination.",
    caveats: ["The study did not compare radiation with transplant or rule out later cognitive effects."],
  }),
  paper("anocef-goelams", {
    id: "paper-pcnsl-anocef-goelams", name: "ANOCEF-GOELAMS, two methotrexate combinations in adults aged 60 or older",
    pmid: "26688235", doi: "10.1016/S2352-3026(15)00074-5", journal: "The Lancet Haematology", year: 2015,
    authors: "Omuro A, Chinot O, Taillandier L, et al.", studyRole: "primary-report",
    tldr: "With either treatment, just over a third were alive without worsening of their lymphoma at one year.",
    summary: "The study compared methotrexate with temozolomide against methotrexate with procarbazine, vincristine and cytarabine. Neither group had radiation. Both groups reported improvements in quality of life.",
    whatItMeans: "The study describes two approaches for older adults who can receive methotrexate.",
    caveats: ["The non-comparative design cannot establish that one regimen is better or that they are equivalent."],
  }),
  paper("marta", {
    id: "paper-pcnsl-marta", name: "MARTA, short induction and autologous transplant in selected older adults",
    pmid: "38301670", doi: "10.1016/S2352-3026(23)00371-X", journal: "The Lancet Haematology", year: 2024,
    authors: "Schorb E, Isbell LK, Kerkhoff A, et al.", studyRole: "primary-report",
    tldr: "The treatment fell short of the study goal for disease control. Three people died from infections related to treatment.",
    summary: "Participants were at least 65 and fit for intensive treatment. Of 54 who started induction, 51 were in the full analysis and 37 received high-dose chemotherapy and transplant.",
    whatItMeans: "The reported rate includes people who did not reach transplant.",
    caveats: ["There was no control group. The findings do not apply to people unfit for transplant."],
  }),
  paper("iloc", {
    id: "paper-pcnsl-iloc", name: "iLOC, ibrutinib alone for relapsed or refractory primary CNS or vitreoretinal lymphoma",
    pmid: "31279304", doi: "10.1016/j.ejca.2019.05.024", journal: "European Journal of Cancer", year: 2019,
    authors: "Soussain C, Choquet S, Blonski M, et al.", studyRole: "primary-report",
    tldr: "Some people responded to ibrutinib after earlier treatment. A serious fungal lung infection was fatal for one participant.",
    summary: "Disease control at two months was 62% among all 52 participants. This included stable disease as well as complete and partial responses.",
    whatItMeans: "The study describes activity when the lymphoma returned or resisted treatment.",
    caveats: ["The study pooled brain and eye disease and had no comparison group."],
  }),
];

function trial(id: keyof typeof drugs, name: string, setting: string, registry: string, summary: string): TrialInput {
  const reports = papers.filter(p => p.trials.includes(id));
  const first = reports[0];
  const german = id === "marta";
  const link = german ? { label: "German Clinical Trials Register", url: "https://drks.de/search/en/trial/" + registry }
    : id === "hovon-105" ? { label: "ANZCTR", url: "https://anzctr.org.au/Trial/Registration/TrialReview.aspx?id=336150" }
    : { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + registry };
  return {
    kind: "trial", id, name, setting, asOf, yearReported: first.year, nct: german ? undefined : registry,
    phase: id === "g-pcnsl-sg-1" || id === "hovon-105" ? "3" : "2",
    design: id === "g-pcnsl-sg-1" ? "non-inferiority" : undefined,
    cancers: [cancer], drugs: drugs[id], keyPapers: reports.map(p => p.id),
    tldr: first.tldr, summary, result: reports[reports.length - 1].summary,
    links: [link, ...reports.map(p => pubmed(p.pmid))],
  };
}

const trials = [
  trial("ielsg20", "IELSG20", "Initial treatment for primary CNS lymphoma", "NCT00210314",
    "The trial compared high-dose methotrexate alone with high-dose methotrexate and cytarabine before radiation."),
  trial("g-pcnsl-sg-1", "G-PCNSL-SG-1", "Whole-brain radiotherapy after methotrexate-based treatment", "NCT00153530",
    "The publications describe a phase 3 trial, while the registry labels it phase 4. The trial tested whether omitting radiation preserved overall survival. It did not establish non-inferiority."),
  trial("precis", "PRECIS", "Consolidation for adults aged 18 to 60 with primary CNS lymphoma", "NCT00863460",
    "The study tested whole-brain radiotherapy at 40 Gy and intensive chemotherapy with rescue using the patient’s own stem cells. Each arm had its own disease control target."),
  trial("hovon-105", "HOVON 105 / ALLG NHL 24", "First treatment for primary CNS lymphoma", "ACTRN12610000908033",
    "The study added rituximab to methotrexate, carmustine, teniposide and prednisone. Responders received cytarabine and those aged 60 or younger also received low-dose whole-brain radiotherapy. The Dutch registration is NTR2427."),
  trial("alliance-51101", "Alliance 51101", "Planned consolidation for newly diagnosed primary CNS lymphoma", "NCT01511562",
    "Randomisation took place before initial treatment. One plan used carmustine and thiotepa with transplant, the other etoposide and cytarabine without transplant."),
  trial("rtog-1114", "RTOG 1114", "Low-dose whole-brain radiotherapy in newly diagnosed primary CNS lymphoma", "NCT01399372",
    "Both groups received rituximab, methotrexate, procarbazine, vincristine and cytarabine. One group also received low-dose radiation to the whole brain."),
  trial("anocef-goelams", "ANOCEF-GOELAMS in older adults", "First treatment for primary CNS lymphoma at age 60 or older", "NCT00503594",
    "Both groups received high-dose methotrexate. The primary outcome was survival without progression at one year. The trial did not set out to prove superiority."),
  trial("marta", "MARTA", "Untreated primary CNS lymphoma in transplant-fit adults aged 65 or older", "DRKS00011932",
    "This single-arm study enrolled people fit for intensive therapy with a performance status of 0 to 2. After short induction, the plan included busulfan, thiotepa and rituximab with autologous transplant."),
  trial("iloc", "iLOC", "Relapsed or refractory primary CNS or vitreoretinal lymphoma", "NCT02542514",
    "This single-arm study assessed disease control after two months of ibrutinib alone."),
];

const spike: Spike = {
  cancerId: cancer,
  entities: [...trials, ...papers],
  patch: { trials: ["ielsg32", "ielsg43", ...trials.map(t => t.id)], keyPapers: ["paper-ferreri-leukemia"] },
  supplements: [
    { id: "ielsg32", keyPapers: ["paper-ferreri-leukemia"], notes: [
      "The registry reports failure-free survival. The second randomisation paper reports progression-free survival at two years, 80% with radiation and 69% with transplant, without a statistically significant difference.",
    ] },
    { id: "paper-ferreri-leukemia", trials: ["ielsg32"], cancers: [cancer], studyRole: "updated-analysis",
      drugs: ["methotrexate", "cytarabine", "rituximab", "thiotepa", "carmustine"] },
    { id: "ielsg43", drugs: ["dexamethasone"], notes: [
      "The trial required at least a partial response to MATRix. For ages 66 to 70, performance status had to be 0 to 2.",
    ] },
  ],
};
export default spike;
