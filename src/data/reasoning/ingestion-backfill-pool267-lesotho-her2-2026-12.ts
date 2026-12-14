import batch from "../paper-results-fulltext-pool267-lesotho-her2-2026-12.json";
import { definePool } from "./ingestion-pool";
import { triplet } from "./metastatic-her2/bindings";
import { active, later } from "./metastatic-her2/situations";

// JATS SHA-256 before parsing
// PMC10983638  095d7f53677792593a9add686ffe5461e548734f40b5355242985de00806e818
// PMC10993071  978181358a87ce7c8d354b476dcad6351242bfcfcebbeaef510d9d9a68e6525f

// The Senkatana survey describes practices and expectations. It has no
// treatment contrast. Keep its observations on the paper. The French
// study has no control arm. Time to next treatment, disease control,
// intracranial response and missingness have no matching endpoint here.
// Nonactive lesions include patients without prior local therapy, so
// the narrower stable-treated situation would misclassify them.
const base = { slice: "metastatic-her2", intervention: triplet, comparatorKind: "none" } as const;

export const pool267 = definePool({
  pool: 267, results: batch, prefix: "p267-fr-",
  additions: {
    "metastatic-her2": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p267-fr-tox", n: 18, containedIn: "mher2-french", description: "Stopped trastuzumab deruxtecan for toxicity." },
        { id: "p267-fr-progression", n: 82, containedIn: "mher2-french", description: "Stopped trastuzumab deruxtecan for progression." },
        { id: "p267-fr-short", n: 23, containedIn: "p267-fr-progression", description: "Stopped trastuzumab deruxtecan for progression after less than six months on it." },
        { id: "p267-fr-middle", n: 36, containedIn: "p267-fr-progression", description: "Stopped trastuzumab deruxtecan for progression after six to twelve months on it." },
        { id: "p267-fr-long", n: 23, containedIn: "p267-fr-progression", description: "Stopped trastuzumab deruxtecan for progression after more than twelve months on it." },
        { id: "p267-fr-early", n: 37, containedIn: "mher2-french", description: "Received the triplet as third or fourth line for metastatic disease." },
        { id: "p267-fr-late", n: 64, containedIn: "mher2-french", description: "Received the triplet as fifth or later line for metastatic disease." },
        { id: "p267-fr-immediate", n: 86, containedIn: "mher2-french", description: "Started the triplet immediately after trastuzumab deruxtecan." },
        { id: "p267-fr-intervening", n: 15, containedIn: "mher2-french", description: "Did not start the triplet immediately after trastuzumab deruxtecan." },
        { id: "p267-fr-brain", n: 39, containedIn: "mher2-french", description: "Had known brain metastases at the start of the triplet." },
        { id: "p267-fr-clear", n: 62, containedIn: "mher2-french", description: "Had no known brain metastases at the start of the triplet." },
        { id: "p267-fr-active", n: 16, containedIn: "p267-fr-brain", description: "Had active brain metastases at the start of the triplet." },
        { id: "p267-fr-nonactive", n: 23, containedIn: "p267-fr-brain", description: "Had nonactive brain metastases at the start of the triplet." },
        { id: "p267-fr-all-evaluable", n: 89, containedIn: "mher2-french", description: "All patients with response data available." },
        { id: "p267-fr-progression-evaluable", n: 72, containedIn: ["p267-fr-progression", "p267-fr-all-evaluable"], description: "Stopped trastuzumab deruxtecan for progression with response data available." },
        { id: "p267-fr-tox-evaluable", n: 16, containedIn: ["p267-fr-tox", "p267-fr-all-evaluable"], description: "Stopped trastuzumab deruxtecan for toxicity with response data available." },
        { id: "p267-fr-active-evaluable", n: 15, containedIn: "p267-fr-active", description: "Had active brain metastases at the start of the triplet with intracranial response data available." },
      ],
    },
  },
  designs: {
    all: { ...base, population: later },
    clear: { ...base, population: { ...later, cnsMetastasisStatus: ["none"] } },
    active: { ...base, population: active },
  },
  limits: {
    selection: "Only people who received both regimens entered the study. Those with rapid progression on the earlier drug may be overrepresented.",
    reason: "People who stopped the earlier drug for side effects may have had different outlooks from those whose cancer progressed.",
    duration: "These groups include only people whose cancer progressed on the earlier drug. Time on that drug may reflect how quickly the cancer was growing.",
    line: "Prior treatments and reasons for switching could differ between treatment lines.",
    sequence: "Clinicians chose when to switch. The groups may differ in ways that also affect survival.",
    brain: "The records describe known brain metastases at the switch. The study had no standard assessment schedule.",
    activity: "The groups were small. These estimates describe outcomes throughout the body, including sites outside the brain.",
    response: "Local investigators assessed response. Patients without response data were excluded from this estimate.",
    stop: "The study records why people stopped the combination. It cannot identify which drug caused a particular side effect.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "rate-description",
    uncontrolled: { when: () => true, note: "Everyone received the same combination. There was no comparison group." },
  },
  readings: [
    ["all-pfs6", "all", "progression-free-survival", "selection", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Estimated progression-free survival six months after starting the combination was 33.1%."],
    ["all-os", "all", "overall-survival", "selection", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Median overall survival was 13.4 months from the start of the combination."],
    ["all-os6", "all", "overall-survival", "selection", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Estimated overall survival six months after starting the combination was 77.0%."],
    ["tox-pfs", "all", "progression-free-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for toxicity, median progression-free survival was 7.3 months from the start of the combination."],
    ["tox-pfs6", "all", "progression-free-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for toxicity, estimated progression-free survival six months after starting the combination was 61.1%."],
    ["tox-os", "all", "overall-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for toxicity, median overall survival was not reached."],
    ["tox-os6", "all", "overall-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for toxicity, estimated overall survival six months after starting the combination was 81.7%."],
    ["progression-pfs", "all", "progression-free-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression, median progression-free survival was 4.4 months from the start of the combination."],
    ["progression-pfs6", "all", "progression-free-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression, estimated progression-free survival six months after starting the combination was 28.4%."],
    ["progression-os", "all", "overall-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression, median overall survival was 12.9 months from the start of the combination."],
    ["progression-os6", "all", "overall-survival", "reason", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression, estimated overall survival six months after starting the combination was 75.7%."],
    ["short-pfs", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after less than six months on it, median progression-free survival was 4.7 months from the start of the combination."],
    ["short-pfs6", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after less than six months on it, estimated progression-free survival six months after starting the combination was 17.4%."],
    ["short-os", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after less than six months on it, median overall survival was 10.6 months from the start of the combination."],
    ["short-os6", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after less than six months on it, estimated overall survival six months after starting the combination was 59.8%."],
    ["middle-pfs", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after six to twelve months on it, median progression-free survival was 3.9 months from the start of the combination."],
    ["middle-pfs6", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after six to twelve months on it, estimated progression-free survival six months after starting the combination was 23.1%."],
    ["middle-os", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after six to twelve months on it, median overall survival was not reached."],
    ["middle-os6", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after six to twelve months on it, estimated overall survival six months after starting the combination was 82.1%."],
    ["long-pfs", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after more than twelve months on it, median progression-free survival was 5.6 months from the start of the combination."],
    ["long-pfs6", "all", "progression-free-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after more than twelve months on it, estimated progression-free survival six months after starting the combination was 47.8%."],
    ["long-os", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after more than twelve months on it, median overall survival was not reached."],
    ["long-os6", "all", "overall-survival", "duration", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who stopped trastuzumab deruxtecan for progression after more than twelve months on it, estimated overall survival six months after starting the combination was 81.7%."],
    ["early-pfs", "all", "progression-free-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as third or fourth line for metastatic disease, median progression-free survival was 4.4 months from the start of the combination."],
    ["early-pfs6", "all", "progression-free-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as third or fourth line for metastatic disease, estimated progression-free survival six months after starting the combination was 33.8%."],
    ["early-os", "all", "overall-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as third or fourth line for metastatic disease, median overall survival was 12.9 months from the start of the combination."],
    ["early-os6", "all", "overall-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as third or fourth line for metastatic disease, estimated overall survival six months after starting the combination was 79.6%."],
    ["late-pfs", "all", "progression-free-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as fifth or later line for metastatic disease, median progression-free survival was 4.7 months from the start of the combination."],
    ["late-pfs6", "all", "progression-free-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as fifth or later line for metastatic disease, estimated progression-free survival six months after starting the combination was 32.8%."],
    ["late-os", "all", "overall-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as fifth or later line for metastatic disease, median overall survival was 13.4 months from the start of the combination."],
    ["late-os6", "all", "overall-survival", "line", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who received the triplet as fifth or later line for metastatic disease, estimated overall survival six months after starting the combination was 75.3%."],
    ["immediate-pfs", "all", "progression-free-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who started the triplet immediately after trastuzumab deruxtecan, median progression-free survival was 5 months from the start of the combination."],
    ["immediate-pfs6", "all", "progression-free-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who started the triplet immediately after trastuzumab deruxtecan, estimated progression-free survival six months after starting the combination was 36.1%."],
    ["immediate-os", "all", "overall-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who started the triplet immediately after trastuzumab deruxtecan, median overall survival was 13.4 months from the start of the combination."],
    ["immediate-os6", "all", "overall-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who started the triplet immediately after trastuzumab deruxtecan, estimated overall survival six months after starting the combination was 78.0%."],
    ["intervening-pfs", "all", "progression-free-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who did not start the triplet immediately after trastuzumab deruxtecan, median progression-free survival was 3.5 months from the start of the combination."],
    ["intervening-pfs6", "all", "progression-free-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who did not start the triplet immediately after trastuzumab deruxtecan, estimated progression-free survival six months after starting the combination was 16.7%."],
    ["intervening-os", "all", "overall-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who did not start the triplet immediately after trastuzumab deruxtecan, median overall survival was 11.1 months from the start of the combination."],
    ["intervening-os6", "all", "overall-survival", "sequence", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who did not start the triplet immediately after trastuzumab deruxtecan, estimated overall survival six months after starting the combination was 72.0%."],
    ["clear-pfs", "clear", "progression-free-survival", "brain", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had no known brain metastases at the start of the triplet, median progression-free survival was 4.4 months from the start of the combination."],
    ["clear-pfs6", "clear", "progression-free-survival", "brain", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had no known brain metastases at the start of the triplet, estimated progression-free survival six months after starting the combination was 33.6%."],
    ["clear-os", "clear", "overall-survival", "brain", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had no known brain metastases at the start of the triplet, median overall survival was 19.9 months from the start of the combination."],
    ["clear-os6", "clear", "overall-survival", "brain", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had no known brain metastases at the start of the triplet, estimated overall survival six months after starting the combination was 77.7%."],
    ["active-pfs", "active", "progression-free-survival", "activity", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had active brain metastases at the start of the triplet, median progression-free survival was 4.7 months from the start of the combination."],
    ["active-pfs6", "active", "progression-free-survival", "activity", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had active brain metastases at the start of the triplet, estimated progression-free survival six months after starting the combination was 25.0%."],
    ["active-os", "active", "overall-survival", "activity", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had active brain metastases at the start of the triplet, median overall survival was 12.4 months from the start of the combination."],
    ["active-os6", "active", "overall-survival", "activity", "The French study followed patients taking tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Among patients who had active brain metastases at the start of the triplet, estimated overall survival six months after starting the combination was 81.2%."],
    ["all-cr", "all", "complete-response", "response", "In the French study, 2 of 89 patients with response data had a complete response on tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan."],
    ["all-orr", "all", "objective-response", "response", "In the French study, 29 of 89 patients with response data had a complete or partial response on tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan."],
    ["progression-cr", "all", "complete-response", "response", "In the French study, 0 of 72 patients with response data who stopped trastuzumab deruxtecan for progression had a complete response on tucatinib, trastuzumab and capecitabine."],
    ["progression-orr", "all", "objective-response", "response", "In the French study, 23 of 72 patients with response data who stopped trastuzumab deruxtecan for progression had a complete or partial response on tucatinib, trastuzumab and capecitabine."],
    ["tox-cr", "all", "complete-response", "response", "In the French study, 2 of 16 patients with response data who stopped trastuzumab deruxtecan for toxicity had a complete response on tucatinib, trastuzumab and capecitabine."],
    ["tox-orr", "all", "objective-response", "response", "In the French study, 6 of 16 patients with response data who stopped trastuzumab deruxtecan for toxicity had a complete or partial response on tucatinib, trastuzumab and capecitabine."],
    ["stop-toxicity", "all", "treatment-discontinuation", "stop", "In the French study, 25 of 101 patients stopped tucatinib, trastuzumab and capecitabine because of toxic effects after prior trastuzumab deruxtecan."],
    ["stop-progression", "all", "treatment-discontinuation", "stop", "In the French study, 76 of 101 patients stopped tucatinib, trastuzumab and capecitabine because of disease progression after prior trastuzumab deruxtecan."],
    ["new-brain", "clear", "cns-recurrence", "brain", "In the French study, 2 of 62 patients without known brain metastases had progression in the brain during tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan."],
  ],
});
