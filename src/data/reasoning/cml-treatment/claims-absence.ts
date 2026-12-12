import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const on = "2026-12-12";
function registry(interventions: string, found: number, reading: string, filter = "AREA[DesignAllocation]RANDOMIZED") {
  const params = new URLSearchParams({ "query.cond": "CML", "query.intr": interventions,
    "filter.advanced": filter, pageSize: "100", countTotal: "true" });
  return { registry: "clinicaltrials.gov" as const, on, found, reading,
    query: decodeURIComponent(params.toString().replaceAll("+", " ")), url: "https://clinicaltrials.gov/api/v2/studies?" + params };
}
function pubmed(query: string, found: number, reading: string) {
  return { registry: "pubmed" as const, on, found, reading, query, url: "https://pubmed.ncbi.nlm.nih.gov/?" + new URLSearchParams({ term: query }) };
}

export const absenceClaims: ClaimInput[] = [
  {
    id: id("no-first-line-t315i"), kind: "absence", situation: { ...s.first, cmlMutation: ["t315i"] },
    intervention: [{ kind: "strategy", id: "first-line-tki" }],
    statement: "If T315I is already present at diagnosis, the searches found no randomised comparison establishing which first-line inhibitor to use. Review the mutation with a CML specialist before choosing treatment.",
    searches: [
      registry("imatinib OR dasatinib OR nilotinib OR bosutinib OR asciminib", 1,
        "The asciminib study required prior treatment for participants with T315I.",
        "AREA[DesignAllocation]RANDOMIZED AND AREA[ConditionSearch]T315I"),
      pubmed('(CML[tiab] OR "chronic myeloid leukemia"[tiab]) AND T315I[tiab] AND ("newly diagnosed"[tiab] OR frontline[tiab] OR first-line[tiab]) AND randomized controlled trial[pt]', 3,
        "Two papers examined mutations emerging during treatment. The other described single-arm evidence for asciminib in T315I."),
    ],
  },
  {
    id: id("no-second-line-after-one-tki"), kind: "absence",
    situation: s.secondNonT315i,
    intervention: arms.ascembl.intervention, comparator: arms.ascembl.comparator,
    statement: "For chronic-phase CML without T315I after resistance or intolerance to just one inhibitor, these searches found no direct randomised second-line comparison of asciminib with bosutinib.",
    searches: [
      registry("asciminib AND bosutinib", 2,
        "ASC4FIRST enrolled newly diagnosed patients. ASCEMBL required at least two previous inhibitors."),
      pubmed("asciminib[tiab] AND bosutinib[tiab] AND ASCEMBL[tiab] AND randomized controlled trial[pt]", 7,
        "The ASCEMBL reports concern patients treated with at least two previous inhibitors. They cannot resolve this choice after just one."),
    ],
  },
  {
    id: id("no-t315i-head-to-head"), kind: "absence", situation: s.t315i,
    intervention: arms.asciminib.intervention, comparator: arms.optic.intervention,
    statement: "The searches found no randomised head-to-head comparison of asciminib and ponatinib in chronic-phase CML with T315I.",
    searches: [
      registry("asciminib AND ponatinib", 0, "No randomised CML registration matched both interventions, even without requiring T315I."),
      pubmed("asciminib[tiab] AND ponatinib[tiab] AND T315I[tiab] AND (randomized controlled trial[pt] OR random*[tiab])", 4,
        "Three articles discussed treatment choices or emerging agents. The randomised study compared doses of olverembatinib after earlier treatment."),
    ],
  },
  {
    id: id("no-second-generation-os"), kind: "absence", situation: s.first, outcome: { endpoint: "overall-survival" },
    intervention: [{ kind: "strategy", id: "first-line-second-generation-tki" }], comparator: ["imatinib"],
    statement: "The searches found no randomised trial demonstrating longer overall survival with first-line dasatinib, nilotinib or bosutinib than with imatinib in chronic-phase CML.",
    searches: [
      registry("imatinib AND (dasatinib OR nilotinib OR bosutinib)", 37,
        "The registrations included DASISION, ENESTnd and BFORE, studies of switching after prior treatment and studies without posted results. Registration alone cannot establish a survival benefit."),
      pubmed('(CML[tiab] OR "chronic myeloid leukemia"[tiab]) AND imatinib[tiab] AND (dasatinib[tiab] OR nilotinib[tiab] OR bosutinib[tiab]) AND ("newly diagnosed"[tiab] OR frontline[tiab] OR first-line[tiab]) AND "overall survival"[tiab] AND randomized controlled trial[pt]', 14,
        "Direct comparisons included DASISION and ENESTnd. Survival associations with early response, indirect comparisons and results after imatinib failure do not establish a first-line survival advantage. The abstract filter misses BFORE, whose full report describes similar survival without formal testing."),
    ],
  },
];
