import type { ClaimInput } from "@/lib/reasoning/argument";
import { comfort1, mf, pvHighRisk } from "./situations";

const on = "2026-12-12";

function ct(extra: Record<string, string>) {
  const params = new URLSearchParams({ ...extra, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100" });
  return { url: "https://clinicaltrials.gov/api/v2/studies?" + params, query: decodeURIComponent(params.toString().replaceAll("+", " ")) };
}
function epmc(query: string) {
  return { url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100" }), query };
}
const randomised = "(TITLE_ABS:randomized OR TITLE_ABS:randomised OR PUB_TYPE:\"randomized controlled trial\") AND SRC:MED";

export const absenceClaims: ClaimInput[] = [
  {
    id: "mpn-no-momelotinib-vs-pacritinib", kind: "absence", situation: { ...mf, mfAnaemia: ["anaemic"], mfPlatelets: ["below-50", "50-to-99"] },
    intervention: ["momelotinib"], comparator: ["pacritinib"],
    statement: "No randomised trial comparing momelotinib with pacritinib in myelofibrosis was found on the search date.",
    searches: [
      { registry: "clinicaltrials.gov", on, ...ct({ "query.cond": "myelofibrosis", "query.intr": "momelotinib AND pacritinib" }), found: 1,
        reading: "The one record compares a CALR-directed antibody with best available therapy, which lists both drugs, and does not compare them with each other." },
      { registry: "europe-pmc", on, ...epmc(`TITLE_ABS:momelotinib AND TITLE_ABS:pacritinib AND ${randomised}`), found: 5,
        reading: "Indirect comparisons, network meta-analyses and reviews. None is a randomised comparison of the two." },
    ],
  },
  {
    id: "mpn-no-momelotinib-vs-ruxolitinib-cytopenic", kind: "absence", situation: { ...comfort1, mfPlatelets: ["50-to-99"] },
    intervention: ["momelotinib"], comparator: ["ruxolitinib"],
    statement: "No published randomised trial compares momelotinib with dose-adjusted ruxolitinib as first treatment in people with low blood counts.",
    searches: [
      { registry: "clinicaltrials.gov", on, ...ct({ "query.cond": "myelofibrosis", "query.intr": "momelotinib AND ruxolitinib" }), found: 4,
        ongoingTrials: ["NCT07498205"],
        reading: "One registered trial, not yet recruiting, compares momelotinib with dose-adjusted ruxolitinib in people with low blood counts. An earlier trial compared them in people not selected for low counts." },
    ],
  },
  {
    id: "mpn-no-ropeginterferon-vs-ruxolitinib", kind: "absence", situation: pvHighRisk,
    intervention: ["ropeginterferon-alfa-2b"], comparator: ["ruxolitinib"],
    statement: "No published randomised trial compares ropeginterferon with ruxolitinib in high-risk polycythaemia vera.",
    searches: [
      { registry: "clinicaltrials.gov", on, ...ct({ "query.cond": "polycythemia vera", "query.intr": "ropeginterferon AND ruxolitinib" }), found: 1,
        reading: "The one record tests bomedemstat against best available therapy, which may be either drug, and does not randomise between them." },
      { registry: "clinicaltrials.gov", on, ...ct({ "query.cond": "polycythemia vera", "query.intr": "ruxolitinib AND interferon" }), found: 5,
        ongoingTrials: ["NCT04116502"],
        reading: "One recruiting trial compares ruxolitinib with hydroxycarbamide or interferon alpha as first treatment in high-risk disease. It does not compare ruxolitinib with ropeginterferon on its own." },
      { registry: "europe-pmc", on, ...epmc(`TITLE_ABS:ropeginterferon AND TITLE_ABS:ruxolitinib AND ${randomised}`), found: 5,
        reading: "A trial protocol, a feasibility study for indirect comparison, guidance, a commentary and a review. No result of a head-to-head trial." },
    ],
  },
];
