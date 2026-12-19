import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registration = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const registry = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registration(id).url });
const article = (id: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });
const combination = ["lurbinectedin", "irinotecan"];
const sunrise = ["sunitinib", "trifluridine-tipiracil"];

export const trialsPool527: TrialInput[] = [
  {
    id: "lurbinectedin-irinotecan", kind: "trial", asOf, name: "Lurbinectedin with irinotecan in advanced solid tumours",
    nct: "NCT02611024", phase: "1/2", status: "completed", setting: "Advanced solid tumours after earlier treatment",
    tldr: "Researchers varied the doses and timing of two chemotherapy drugs to find schedules to study further.",
    summary: "The first stage tested increasing doses of lurbinectedin and irinotecan. The researchers selected two doses with growth factor support when people received irinotecan twice per cycle. They stopped increasing the dose on the once per cycle schedule after two deaths.",
    allocation: { method: "non-randomized", masking: "open-label", designType: "dose-escalation" },
    drugs: combination, keyPapers: ["paper-lurbinectedin-irinotecan"], links: [registry("NCT02611024"), article("PMC12515209")],
  },
  {
    id: "sunrise-crc", kind: "trial", asOf, name: "SUNRISE-CRC", nct: "NCT03909724", phase: "2/3", status: "negative",
    setting: "Previously treated metastatic colorectal cancer", yearReported: 2025,
    tldr: "High doses of sunitinib every two weeks did not delay cancer growth compared with trifluridine and tipiracil. The researchers stopped the trial early because of side effects.",
    summary: "The registry lists phase 2 and phase 3. The publication reports the randomised phase 2 study. Of 70 people included, 63 met the criteria for analysis. Median time without cancer progression was 2.8 months with sunitinib and 1.9 months with trifluridine and tipiracil. The comparison of the full survival curves showed no clear difference.",
    allocation: { method: "randomized", masking: "open-label", designType: "parallel", assignmentNote: "The team changed allocation from equal chances to two to one in favour of sunitinib after finding an imbalance." },
    arms: [
      { name: "High-dose intermittent sunitinib", role: "experimental", regimen: [{ agent: "Sunitinib", drugId: "sunitinib", dose: "700 mg", schedule: "Every two weeks" }] },
      { name: "Trifluridine/tipiracil", role: "active-comparator", regimen: [{ agent: "Trifluridine/tipiracil", drugId: "trifluridine-tipiracil", schedule: "Twice daily on days 1 to 5 and 8 to 12 of each 28-day cycle" }] },
    ],
    cancers: ["colorectal"], drugs: sunrise, keyPapers: ["paper-sunrise-crc"], links: [registry("NCT03909724"), article("PMC12573252")],
  },
];

export const papersPool527: PaperInput[] = [
  {
    id: "paper-aspen-switch", kind: "paper", asOf, name: "Switching from ibrutinib to zanubrutinib after ASPEN",
    journal: "Blood Advances", authors: "García-Sanz R, Owen RG, et al.", year: 2025, pmid: "40924923", doi: "10.1182/bloodadvances.2024015596",
    whatItMeans: "These results describe people well enough to switch drugs. They cannot tell us what would have happened if the same people had stayed on ibrutinib.",
    paperType: "nonrandomized-trial", studyRole: "secondary-analysis", trials: ["aspen-wm", "nct04170283"],
    registrations: [{ ...registration("NCT03053440"), relation: "parent-trial" }, registration("NCT04170283")],
    analysisTiming: { dataCutoff: "2023-06-23", medianFollowUpMonths: 15.3, population: "People who switched to zanubrutinib in the extension" },
    sampleFlow: [{ stage: "Switched to zanubrutinib", n: 47, excluded: [{ reason: "Withdrew before the first response assessment", n: 1 }] }, { stage: "Evaluable for response", n: 46 }],
    cancers: ["waldenstrom"], drugs: ["ibrutinib", "zanubrutinib"], links: [article("PMC12767813"), registry("NCT03053440"), registry("NCT04170283")],
    tldr: "After switching medicines, 44 of 46 people with Waldenström macroglobulinaemia who could be assessed kept their previous response or improved.",
    summary: "Researchers followed 47 people who switched from ibrutinib in ASPEN to zanubrutinib in the extension. One left before the first response check. People whose cancer had progressed on ibrutinib could not join. This unplanned analysis had no group that continued ibrutinib for comparison.",
  },
  {
    id: "paper-lurbinectedin-irinotecan", kind: "paper", asOf, name: "Finding doses of lurbinectedin and irinotecan for advanced solid tumours",
    journal: "Investigational New Drugs", authors: "Falcón A, Ponce S, et al.", year: 2025, pmid: "40963055", doi: "10.1007/s10637-025-01583-y",
    whatItMeans: "The study helped select schedules for further testing. It cannot show how well the combination works for any one type of cancer.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", trials: ["lurbinectedin-irinotecan"], registrations: [registration("NCT02611024")],
    cohorts: [
      { name: "Lurbinectedin escalation", role: "study-cohort", n: 39 },
      { name: "Irinotecan escalation on days 1 and 8", role: "study-cohort", n: 26 },
      { name: "Irinotecan escalation on day 1 alone", role: "study-cohort", n: 18 },
    ],
    drugs: combination, links: [article("PMC12515209"), registry("NCT02611024")],
    tldr: "Researchers tested several doses in 83 people with different cancers. They chose two doses for further study, both with medicine to help the body make white blood cells.",
    summary: "This report covers only the first stage of a phase 1 and 2 study. The recommended schedules gave irinotecan on days 1 and 8. At the recommended dose in the group that increased irinotecan on this schedule, none of six people stopped because of treatment-related events. The abstract reports no deaths from toxicity. The results section attributes two deaths to treatment among 18 people who received irinotecan on day 1 alone. The discussion gives a denominator of 14 for those deaths without explaining the difference. The study had no control group.",
  },
  {
    id: "paper-beatcc-japan", kind: "paper", asOf, name: "Adding atezolizumab for advanced cervical cancer in the Japanese BEATcc group",
    journal: "Journal of Gynecologic Oncology", authors: "Takekuma M, Nishio S, et al.", year: 2025, pmid: "40968753", doi: "10.3802/jgo.2025.36.e116",
    whatItMeans: "This analysis gives information about people treated in Japan. It cannot tell us whether the effect of atezolizumab differs between countries.",
    paperType: "rct", studyRole: "secondary-analysis", trials: ["beatcc"], registrations: [registration("NCT03556839")],
    analysisTiming: { dataCutoff: "2023-07-17", medianFollowUpMonths: 33.6, population: "Japanese participants" },
    sampleFlow: [{ stage: "Screened in Japan", n: 61 }, { stage: "Randomised in Japan", n: 56 }],
    cancers: ["cervical"], drugs: ["atezolizumab", "bevacizumab", "paclitaxel", "cisplatin", "carboplatin"], links: [article("PMC12636115"), registry("NCT03556839")],
    tldr: "Among 56 people in Japan, the median time without cancer growth was longer with atezolizumab added to chemotherapy and bevacizumab. The group was too small to establish a benefit on its own.",
    summary: "Median time without cancer progression was 15.8 months with atezolizumab and 11.1 months without it. The confidence intervals for the risk comparisons included no difference for both progression and survival. The survival analysis was interim. The supplementary tables and figures could not be verified as text.",
  },
  {
    id: "paper-sunrise-crc", kind: "paper", asOf, name: "High-dose intermittent sunitinib for metastatic colorectal cancer in SUNRISE-CRC",
    journal: "The Oncologist", authors: "Janssen JBE, Iyer KK, et al.", year: 2025, pmid: "40973474", doi: "10.1093/oncolo/oyaf288",
    whatItMeans: "The extra side effects matter because the study found no clear improvement in control of the cancer.",
    paperType: "rct", studyRole: "primary-report", trials: ["sunrise-crc"], registrations: [registration("NCT03909724")],
    sampleFlow: [
      { stage: "Consent", n: 76, excluded: [{ reason: "Screening failure", n: 4 }, { reason: "Started another treatment", n: 1 }, { reason: "Withdrew consent", n: 1 }] },
      { stage: "Included", n: 70, excluded: [{ reason: "Did not start treatment", n: 3 }, { reason: "Lost to follow-up", n: 1 }, { reason: "Not evaluable", n: 2 }, { reason: "Withdrew consent", n: 1 }] },
      { stage: "Evaluable", n: 63 },
    ],
    cancers: ["colorectal"], drugs: sunrise, links: [article("PMC12573252"), registry("NCT03909724")],
    tldr: "High doses of sunitinib every two weeks caused more severe side effects and showed no clear advantage over trifluridine and tipiracil in people who had already received chemotherapy.",
    summary: "The phase 2 trial stopped early because of toxicity. The final analysis included 63 people who completed at least two weeks of treatment. Neither time without cancer progression nor overall survival showed a clear benefit. People taking sunitinib reported worse quality of life at 16 weeks. The supplementary archive could not be checked as text.",
  },
];
