import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { alk, concurrent, sequential } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const imprecise = { imprecise: "The confidence interval includes no difference between groups." };
const postHoc = { ...imprecise, subgroup: "The subgroup comparison was not prespecified.",
  analysis: "This exploratory analysis cannot establish that the biomarker changes the effect of treatment." };
const interim = { immature: "This was an interim analysis." };
function readout(id: string, statement: string, notes: Line["applicability"] = {},
  inference: Line["inference"] = "randomized-comparison", companion?: string): ClaimInput {
  const result = "siii-" + id;
  const binding = bindings.find(b => b.result === result);
  if (!binding || Array.isArray(binding.population)) throw new Error("Missing stage III population for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  return {
    id: result, statement, situation: population, intervention, comparator,
    kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety" :
      inference === "rate-description" ? "rate" : "effect",
    outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference, applicability: notes },
      ...(companion ? [{ result: "siii-" + companion, direction: "supports" as const, inference: "rate-description" as const,
        overlapNote: "A second measure from the same participants in the same report." }] : [])],
  };
}

const on = "2026-12-11";
function registry(term: string, found: number, reading: string) {
  return { registry: "clinicaltrials.gov" as const, on, found, reading, query: "query.term=" + term,
    url: "https://clinicaltrials.gov/api/v2/studies?query.term=" + encodeURIComponent(term) + "&countTotal=true&pageSize=100" };
}
function literature(query: string, found: number, reading: string) {
  return { registry: "europe-pmc" as const, on, query, found, reading,
    url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=" + encodeURIComponent(query) + "&format=json&resultType=core" };
}

/** The retrospective ALK study (Nassar and colleagues, J Thorac Oncol 2025) is quoted; it has no extracted result record. */
const alkStudy = (text: string, url = "https://pubmed.ncbi.nlm.nih.gov/39260522/") => ({
  direction: "supports" as const, inference: "observational-comparison" as const,
  quote: { label: "Nassar and colleagues, consolidation ALK inhibitor study", url, text, checkedOn: on },
});
const alkConcurrent = { ...alk, nsclcCrt: ["after-concurrent-stable" as const] };

export const claims: ClaimInput[] = [
  readout("pacific-os-12m", "In the PACIFIC three-year report, survival with durvalumab versus placebo was 83.1% versus 74.6% at one year and 57.0% versus 43.5% at three years.",
    {}, "rate-description", "pacific-os-36m"),
  readout("pacific-symptomatic", "Symptomatic pneumonitis including radiation pneumonitis occurred in 19.8% on durvalumab and 14.1% on placebo after concurrent chemoradiotherapy. Severe events occurred in 4.6% and 4.7%, respectively.",
    {}, "rate-description", "pacific-severe"),
  readout("low-os", "In the subgroup with tumour staining below one percent, PACIFIC did not establish a survival benefit from durvalumab.",
    postHoc, "randomized-subgroup"),
  readout("low-pfs", "In the subgroup with tumour staining below one percent, the progression-free survival estimate favoured durvalumab but the interval included no effect.",
    postHoc, "randomized-subgroup"),
  readout("egfr-os", "In the small EGFR-mutant subgroup, PACIFIC did not establish that durvalumab prolonged overall survival.",
    postHoc, "randomized-subgroup"),
  readout("egfr-pfs", "In the EGFR-mutant subgroup of PACIFIC the effect on progression-free survival was uncertain.",
    postHoc, "randomized-subgroup"),
  readout("early-pfs", "Starting durvalumab alongside concurrent chemoradiotherapy and continuing it afterwards did not significantly improve progression-free survival over placebo.", imprecise),
  readout("early-os", "Starting durvalumab with chemoradiotherapy did not show an overall survival benefit over placebo.", imprecise),
  readout("early-stop", "Adverse events led 25.6% to stop durvalumab and 12.0% to stop placebo when treatment began with chemoradiotherapy.", {}, "rate-description"),
  readout("early-severe", "With treatment from the start of chemoradiotherapy, maximum grade three or four events occurred in 53.4% on durvalumab and 59.3% on placebo. Fatal events occurred in 13.7% and 10.2%, respectively.",
    {}, "rate-description", "early-fatal"),
  readout("dose-os", "With concurrent carboplatin and paclitaxel, survival was shorter at 74 Gy than at 60 Gy. Median survival was 20.3 versus 28.7 months.",
    {}, "randomized-comparison", "dose-median"),
  readout("gem-pfs", "In China, consolidation sugemalimab improved progression-free survival versus placebo in a trial combining concurrent and sequential chemoradiotherapy.", interim),
  readout("gem-severe", "Grade three or four treatment-related adverse events occurred in 9% with sugemalimab and 6% with placebo.", {}, "rate-description"),
  readout("five-pfs", "In PACIFIC-5, consolidation durvalumab improved progression-free survival over placebo in unresectable stage III non-small-cell lung cancer without documented EGFR or ALK alterations after concurrent or sequential chemoradiotherapy (modified intention-to-treat population n = 381, 252 versus 129; median 14.0 versus 6.5 months; stratified hazard ratio 0.75, 95% CI 0.58 to 0.99, P = 0.038)."),
  readout("five-os", "The interim analysis across both schedules did not establish an overall survival advantage for durvalumab.", { ...interim, ...imprecise }),
  readout("five-sequential", "After sequential chemoradiotherapy alone, the progression-free survival estimate favoured durvalumab but the interval included no benefit.",
    imprecise, "randomized-subgroup"),
  readout("five-severe", "Across both schedules, maximum grade three or four adverse events occurred in 26.9% with durvalumab and 23.9% with placebo.", {}, "rate-description"),
  {
    id: "siii-alk-tki-rwpfs", kind: "effect", situation: alkConcurrent, intervention: ["alectinib"], comparator: ["durvalumab"],
    outcome: { endpoint: "progression-free-survival" },
    statement: "In a retrospective study from 17 institutions, consolidation ALK inhibitors, mostly alectinib, were linked to longer real-world progression-free survival than durvalumab after concurrent chemoradiation. The hazard ratio was 0.12 and the median was not reached versus 11.3 months.",
    evidence: [alkStudy("After adjusting for stage, age, and nodal status, median rwPFS was significantly longer for ALK TKI (rwPFS not reached, 95% confidence interval [CI]: 22.7- not reached) versus durvalumab (11.3 mo, 95% CI: 8.9-18.5, hazard ratio [HR]\u00a0= 0.12, 95% CI: 0.026-0.5, p-adjusted [p-adj]\u00a0= 0.006) or observation (7.2 mo, 95% CI: 3.4-10.6, HR\u00a0= 0.04, 95% CI: 0.009-0.2, p-adj < 0.0001)."),
      alkStudy("We conducted a retrospective study using a multicenter study of 17 institutions globally."),
      alkStudy("Within the ALK TKI cohort, 10 patients were treated with alectinib, 3 with crizotinib, and 1 each with lorlatinib and brigatinib.",
        "https://pmc.ncbi.nlm.nih.gov/articles/PMC12874404/")],
  },
  {
    id: "siii-alk-tki-toxicity", kind: "safety", situation: alkConcurrent, intervention: ["alectinib"], comparator: ["durvalumab"],
    outcome: { endpoint: "adverse-event" },
    statement: "In the same retrospective study, grade three or higher treatment-related adverse events occurred in 27% of patients on ALK inhibitors and 6.7% of patients on durvalumab.",
    evidence: [alkStudy("Grade greater than or equal to three trAEs occurred in 27% (n\u00a0= 4) of patients treated with ALK TKI and 6.7% of patients treated with durvalumab.")],
  },
  {
    id: "siii-us-practice", kind: "practice", situation: { ...concurrent, driverAlteration: ["no-egfr-alk"] },
    intervention: ["durvalumab"],
    statement: "A Pan-Asian adaptation of the ESMO guideline recommends durvalumab for one year after concurrent chemoradiotherapy for EGFR wild-type stage III disease without progression. It records FDA approval without a tumour staining threshold and European approval at one percent staining or more.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "Pan-Asian adapted ESMO guideline, ESMO Open 2026, recommendation 5f",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13839690/", checkedOn: on,
      text: "Durvalumab consolidation for 1 year (initiated within 42 days after the end of CRT) is recommended after concurrent CRT in patients with EGFR wild-type, stage III NSCLC without disease progression [I, A; ESMO-MCBS v2.0 score: 4; FDA approved, EMA approved for PD-L1 TC ≥1%].",
    } }],
  },
  {
    id: "siii-alk-gap", kind: "absence", situation: alk, intervention: ["alectinib"], comparator: ["durvalumab"],
    statement: "The searches found no reported randomised comparison of alectinib with durvalumab after definitive chemoradiotherapy for unresectable ALK-positive disease.",
    searches: [
      { ...registry("alectinib AND unresectable AND stage III", 4, "HORIZON-01 has an ALK cohort comparing these drugs. The other records concern neoadjuvant treatment or broader molecular selection."),
        ongoingTrials: ["NCT05170204"] },
      registry("NCT05170204 OR NCT03456076", 2, "HORIZON-01 had no posted results. ALINA studied completely resected disease and compared alectinib with chemotherapy."),
      literature("(TITLE_ABS:alectinib AND TITLE_ABS:durvalumab AND TITLE_ABS:unresectable AND TITLE_ABS:ALK) AND SRC:MED", 0,
        "No indexed abstract matched all four terms. This search can miss reports that omit a drug or the operative setting."),
    ],
  },
  {
    id: "siii-sequential-gap", kind: "absence", situation: sequential, intervention: ["durvalumab"],
    statement: "The searches found no dedicated randomised survival comparison of durvalumab against placebo confined to people who received sequential chemoradiotherapy in the PACIFIC studies reviewed.",
    searches: [
      registry("NCT03693300 OR NCT03706690 OR NCT03728556", 3, "PACIFIC-6 was an international single-arm safety study. PACIFIC-5 randomised across both schedules. GEMSTONE-301 tested a different drug in China."),
      literature('(TITLE_ABS:"PACIFIC-6" OR TITLE_ABS:"PACIFIC-5") AND TITLE_ABS:durvalumab AND SRC:MED', 6,
        "The final single-arm report has no control. The randomised trial reports a sequential subgroup but its overall survival analysis combined schedules and was interim."),
    ],
  },
];
