import type { ClaimInput } from "@/lib/reasoning/argument";
import { tdxd, triplet } from "./bindings";
import { active, later } from "./situations";

const on = "2026-12-11";
const registry = (intr: string, term: string) =>
  `https://clinicaltrials.gov/api/v2/studies?query.cond=breast+cancer&query.intr=${encodeURIComponent(intr)}&query.term=${encodeURIComponent(term)}&pageSize=100&countTotal=true`;
const pubmed = (query: string) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`;
const brainQuery = "tucatinib[tiab] AND (deruxtecan[tiab] OR T-DXd[tiab]) AND brain[tiab] AND breast[tiab] AND (randomized[tiab] OR randomised[tiab] OR randomized controlled trial[pt])";
const sequenceQuery = "tucatinib[ti] AND (deruxtecan[ti] OR T-DXd[ti]) AND breast[ti]";

// The ongoing trials address adjacent questions. Their designs are part of the
// search reading so neither is mistaken for a trial of the missing comparison.
export const absenceClaims: ClaimInput[] = [
  {
    id: "mher2-no-active-head-to-head", kind: "absence", situation: active, intervention: tdxd, comparator: triplet,
    statement: "These searches found no randomized comparison of T-DXd alone against tucatinib plus trastuzumab and capecitabine for active HER2-positive brain metastases.",
    searches: [
      { registry: "clinicaltrials.gov", query: "Breast cancer, interventions tucatinib AND deruxtecan, term brain metastases",
        url: registry("tucatinib AND deruxtecan", "brain metastases"), on, found: 2, ongoingTrials: ["NCT04538742"],
        reading: "Active DESTINY-Breast07 includes untreated or progressing brain metastases in modules studying T-DXd with tucatinib or alone. Neither module gives the tucatinib triplet. PRE-ISPY studies different combinations in separate cohorts." },
      { registry: "pubmed", query: brainQuery, url: pubmed(brainQuery), on, found: 8,
        reading: "The records discuss treatments, pool evidence or address other populations including leptomeningeal disease. None reports randomization between these regimens for active brain metastases." },
    ],
  },
  {
    id: "mher2-no-post-tdxd-randomization", kind: "absence", situation: later, intervention: triplet,
    statement: "These searches found no randomized evidence that the tucatinib triplet is the best next treatment after progression on T-DXd.",
    searches: [
      { registry: "clinicaltrials.gov", query: 'Breast cancer, intervention tucatinib, terms "T-DXd" OR deruxtecan',
        url: registry("tucatinib", '"T-DXd" OR deruxtecan'), on, found: 11, ongoingTrials: ["NCT07583485"],
        reading: "GIM27-THERapy is recruiting and observes triplet use including after T-DXd. The completed NCT06961331 follows the sequence retrospectively. The randomized records are DESTINY-Breast07 and neoadjuvant I-SPY. Neither randomizes the next therapy after T-DXd progression." },
      { registry: "pubmed", query: sequenceQuery, url: pubmed(sequenceQuery), on, found: 5,
        reading: "Two French cohorts describe the triplet after T-DXd. The other titles cover concurrent therapy, target trial emulation and the reverse sequence. None reports a randomized post-progression comparison." },
    ],
  },
];
