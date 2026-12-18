import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { keyPapers } from "../key-papers";
import batch from "../paper-results-fulltext-pool177-cns-rare-2026-12.json";
import bonePapers from "../spikes/bone-sarcoma-papers";
import { arms as bone } from "./bone-sarcoma/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { S1801_REGIMEN } from "./melanoma-io/bindings";
import { arms as cns } from "./pcnsl-treatment/bindings";

// NCBI JATS author manuscripts. The two versioned files are from the PMC
// cloud archive at https://pmc-oa-opendata.s3.amazonaws.com/PMCxxxx.1/PMCxxxx.1.xml
// because efetch returns only the front matter for those articles.
// PMC7799443.1  e732101be8f56d1361b96dc95b7554877753e7520b52f43db47b28c4df074ff4
// PMC12904153.1 9d55cf6afb8dff5413eb9efe29d95b617b18de692c1d81d75b649cbb83e4804e
// PMC efetch
// PMC3549297    c79c90ed2f07be2a30900cc852fd92a81c69dc85b29b05975473761b87c26b09
// PMC10410527   1a00e9cc20b569a83c4cc12ea77c9843573fed52364c9ee2e19fba9453c52794

// Resolve the DOI-only Hodi paper and the SARC024 registration on their
// existing records before the corpus joins results by PMID. Publication types
// and accessions come from PubMed efetch for these two articles.
export function pool177Results() {
  const hodi = keyPapers.find(p => p.id === "paper-hodi-ipilimumab-melanoma-nejm-2010");
  const sarcPaper = bonePapers.entities.find(p => p.id === "paper-sarc024-osteosarcoma-2019");
  if (!hodi || hodi.doi?.toLowerCase() !== "10.1056/nejmoa1003466" || (hodi.pmid && hodi.pmid !== "20525992") ||
      sarcPaper?.kind !== "paper" || sarcPaper.pmid !== "31013172" || sarcPaper.doi?.toLowerCase() !== "10.1200/jco.18.02374") {
    throw new Error("Check Pool 177 publication identities");
  }
  hodi.pubmedIndex ??= {
    pmid: "20525992", pmcid: "PMC3549297", doi: "10.1056/nejmoa1003466", registrations: ["NCT00094653"],
    publicationTypes: ["Clinical Trial, Phase III", "Comparative Study", "Journal Article", "Multicenter Study", "Randomized Controlled Trial"],
  };
  sarcPaper.pubmedIndex ??= {
    pmid: "31013172", pmcid: "PMC7799443", doi: "10.1200/jco.18.02374", registrations: ["NCT02048371"],
    publicationTypes: ["Clinical Trial, Phase II", "Journal Article", "Multicenter Study", "Randomized Controlled Trial", "Research Support, Non-U.S. Gov't"],
  };
  return batch;
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const vaccine = { kind: "strategy" as const, id: "gp100-peptide-vaccine" };
const combo: Design = {
  slice: "melanoma-io", population: { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["metastatic-later-line"] },
  intervention: ["ipilimumab", vaccine], comparator: [vaccine], comparatorKind: "active",
};
const mono: Design = { ...combo, intervention: ["ipilimumab"] };
const swog: Design = {
  slice: "melanoma-io",
  population: {
    cancer: "melanoma", clinicalStage: ["III", "IV"], melanomaNodalPresentation: ["clinically-detected"],
    melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"], phase: ["neoadjuvant"],
  },
  intervention: ["pembrolizumab"], comparator: ["pembrolizumab"], comparatorKind: "active", regimen: S1801_REGIMEN,
};
const sarc: Design = { slice: "bone-sarcoma", ...bone.rego };
const rtog: Design = { slice: "pcnsl-treatment", ...cns.rtog };

const additions: Record<string, SliceAddition> = {
  "melanoma-io": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p177-hodi", n: 676, description: "Hodi et al., all three randomised groups with previously treated, unresectable melanoma and HLA-A*0201." },
    { id: "p177-hodi-safety", containedIn: "p177-hodi", n: 643, description: "Participants who received any study drug across the three groups. The safety comparison uses the combination and vaccine groups." },
    { id: "p177-swog-surgery", containedIn: "s1801-itt", description: "Participants who had surgery and available surgical adverse-event data in S1801." },
  ] },
  "bone-sarcoma": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "pcnsl-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p177-rtog", containedIn: "pcnsl-rtog", n: 90, description: "Eligible participants in RTOG 1114 after one exclusion for marrow involvement. The two groups included 44 and 46 people." },
    { id: "p177-rtog-imaging", containedIn: "p177-rtog", n: 77, description: "Participants with scans available for blinded central review." },
    { id: "p177-rtog-testing", containedIn: "p177-rtog", n: 72, description: "Participants who agreed to neuropsychological testing. Fewer completed baseline and follow-up tests." },
  ] },
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const efs = "event-free-survival";
const ae = "adverse-event";
const early = "The trial closed early after an unplanned analysis. The small sample limits precision, and the authors made no adjustment for multiple comparisons.";
const readings: Record<string, [Design, Endpoint, statement: string, limitation: string]> = {
  "p177-rtog-age": [rtog, pfs,
    "In RTOG 1114 for primary central nervous system lymphoma, the authors thought the progression-free survival benefit from adding low-dose whole-brain radiotherapy to chemotherapy appeared greater in older adults.",
    "This exploratory observation came from the curves. It does not establish an interaction with age."],
  "p177-hodi-combo": [combo, os,
    "Adding ipilimumab to the peptide vaccine reduced the hazard of death compared with the vaccine alone (hazard ratio 0.68, 95% CI 0.55 to 0.85).",
    "The trial required a particular HLA type for the vaccine and prior treatment for advanced melanoma. The comparison cannot establish benefit over current first-line therapy."],
  "p177-hodi-mono": [mono, os,
    "For ipilimumab alone versus the peptide vaccine alone, the hazard ratio for death was 0.66 (95% CI 0.51 to 0.87).",
    "This secondary comparison shared the vaccine group with the primary comparison. It provides no independent replication."],
  "p177-hodi-median": [combo, os,
    "Median overall survival was 10.0 months with ipilimumab plus the vaccine and 6.4 months with the vaccine alone.",
    "Follow-up differed between arms. Group medians cannot predict how long an individual will live."],
  "p177-hodi-age": [combo, os,
    "The authors reported a similar direction of survival benefit from adding ipilimumab in both age groups.",
    "No interaction P value accompanies this statement. The effect could still differ by age."],
  "p177-hodi-immune": [combo, ae,
    "Grade 3 immune-related adverse events occurred in 9.7% with ipilimumab plus the vaccine and 3.0% with the vaccine alone.",
    "The table reports each severity grade separately among treated participants. More severe events fall outside these percentages."],

  "p177-sarc-pfs-8w": [sarc, pfs,
    "At 8 weeks, progression-free survival was 79% with regorafenib and 25% with placebo.", early],
  "p177-sarc-pfs-16w": [sarc, pfs,
    "At 16 weeks, progression-free survival was 44.4% with regorafenib and 10% with placebo.", early],
  "p177-sarc-os": [sarc, os,
    "The hazard ratio for death with regorafenib versus placebo was 1.26 (95% CI 0.51 to 3.13).",
    "The wide interval allows both benefit and harm. Patients could switch from placebo to regorafenib at progression, complicating the comparison."],
  "p177-sarc-predictors": [sarc, pfs,
    "The investigators found no evidence that the number of previous treatments predicted the progression-free survival benefit from regorafenib.",
    "The authors describe testing for interactions without giving a separate P value for prior treatment. This small exploratory analysis cannot rule out differences."],
  "p177-sarc-severe": [sarc, ae,
    "Treatment-related events of grade 3 or higher occurred in 64% on regorafenib and 45% on placebo.",
    "Investigators included events they considered possibly related to treatment. The small groups make the rates uncertain."],
  "p177-sarc-bp": [sarc, ae,
    "Grade 3 or higher hypertension occurred in 14% on regorafenib and 0% on placebo.",
    "The trial excluded people with uncontrolled hypertension. These rates may differ in people whose blood pressure is already high."],

  "p177-swog-difference": [swog, efs,
    "At 2 years, estimated event-free survival was 23 percentage points higher with pembrolizumab before and after surgery than with pembrolizumab only after surgery.",
    "The log-rank test compared the full curves. The endpoint included events that prevented surgery or the start of adjuvant treatment."],
  "p177-swog-events": [swog, efs,
    "By the cutoff, 38 of 154 people assigned pembrolizumab before and after surgery and 67 of 159 assigned treatment only after surgery had an event.",
    "These counts do not account for follow-up time. The trial assigned events before adjuvant therapy a common event date."],
  "p177-swog-deaths": [swog, os,
    "By the cutoff, 14 of 154 people assigned pembrolizumab before and after surgery and 22 of 159 assigned treatment only after surgery had died.",
    "Too few deaths had occurred to establish an overall survival advantage. These are counts at the cutoff."],
  "p177-swog-subgroups": [swog, efs,
    "The authors reported a consistent direction of benefit for event-free survival across baseline subgroups.",
    "Some groups were small and the authors gave no interaction P value here. The size of benefit may still vary."],
  "p177-swog-surgery": [swog, ae,
    "Grade 3 or 4 surgery-related events occurred in 9 of 127 people after preoperative pembrolizumab and 5 of 141 who had surgery first.",
    "Only participants who underwent surgery and had safety data contributed. The two groups may differ after this selection."],

  "p177-rtog-pfs": [rtog, pfs,
    "Adding low-dose whole-brain radiotherapy to chemoimmunotherapy reduced the hazard of progression or death (hazard ratio 0.47, 95% CI 0.26 to 0.87).",
    "Investigators knew the treatment assignment when assessing progression. This early analysis used a one-sided test."],
  "p177-rtog-median": [rtog, pfs,
    "Median progression-free survival had not been reached with low-dose radiotherapy and was 2.1 years with chemoimmunotherapy alone.",
    "This early analysis cannot tell us the eventual median in the radiotherapy group."],
  "p177-rtog-os-5y": [rtog, os,
    "Estimated overall survival at 5 years was 65.8% with low-dose radiotherapy and 58.7% with chemoimmunotherapy alone.",
    "The trial did not establish a survival advantage. Few deaths occurred, and treatment after relapse differed between groups."],
  "p177-rtog-response": [rtog, "objective-response",
    "Blinded reviewers found a response in 100% with low-dose radiotherapy and 86.9% with chemoimmunotherapy alone.",
    "Only participants with scans available for central review contributed. A response could be partial and might not last."],
  "p177-rtog-recall": [rtog, "late-normal-tissue-effect",
    "Delayed verbal recall improved more over time in the group assigned low-dose whole-brain radiotherapy.",
    "Testing was optional. Relapse and later treatment may affect memory. This interaction concerns change over time and cannot identify a patient subgroup that benefits."],
  "p177-rtog-neuro": [rtog, ae,
    "At 3 years, estimated cumulative incidence of clinical neurotoxicity was 11.9% with low-dose radiotherapy and 9.2% with chemoimmunotherapy alone.",
    "Clinicians assessed severe symptoms. This comparison cannot exclude subtle or later cognitive harm."],
};

for (const rows of Object.values(batch)) {
  for (const row of rows) {
    const result = row.id;
    const [{ slice, population, comparatorKind, ...contrast }, endpoint, statement, limitation] = readings[result];
    const extra = additions[slice];
    const id = result + "-claim";
    const safety = row.endpointType === "safety";
    const rate = row.kind === "observed-proportion" || row.kind === "reported-percentage";
    const timeOrigin = "timeOrigin" in row && row.timeOrigin === "randomization" ? "randomization" as const : undefined;
    const applicability: Record<string, string> = {};
    if ("maturity" in row && row.maturity && "final" in row.maturity && row.maturity.final === false) applicability.immature = limitation;
    if ("analysis" in row && row.analysis === "exploratory") applicability.analysis = limitation;
    if (result === "p177-sarc-os") applicability.imprecise = limitation;
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
    extra.claims.push({
      id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : rate ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: rate ? "rate-description" : row.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limitation,
    });
  }
}

export function appendPool177(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
