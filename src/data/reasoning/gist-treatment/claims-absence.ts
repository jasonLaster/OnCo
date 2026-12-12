import type { ClaimInput } from "@/lib/reasoning/argument";
import { id } from "./cohorts";
import { loop, second } from "./situations";

function search(intervention: string, found: number, reading: string, ongoing: string) {
  const params = new URLSearchParams({
    countTotal: "true", pageSize: "100", "query.cond": "Gastrointestinal Stromal Tumor",
    "query.intr": intervention, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
  });
  return {
    registry: "clinicaltrials.gov" as const, on: "2026-12-12", found, reading, ongoingTrials: [ongoing],
    query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params,
  };
}

export const absenceClaims: ClaimInput[] = [
  {
    id: id("insight-pending"), kind: "absence", situation: loop,
    intervention: ["ripretinib"], comparator: ["sunitinib"],
    statement: "The search found no completed randomised trial prospectively selecting the KIT activation loop subgroup in blood that established second-line superiority of ripretinib over sunitinib.",
    searches: [search("ripretinib AND sunitinib", 3,
      "INSIGHT was active, no longer recruiting, without posted results. It requires circulating tumour DNA with KIT exon 11 plus 17 or 18, excluding exon 9, 13 or 14. Neither INTRIGUE nor the completed Chinese comparison required that pattern for entry.",
      "NCT05734105")],
  },
  {
    id: id("peak-registry"), kind: "absence", situation: second,
    intervention: ["bezuclastinib", "sunitinib"], comparator: ["sunitinib"],
    // Registry posting and publication differ. The linked PEAK trial has the FDA report.
    statement: "ClinicalTrials.gov had no results posted for PEAK at this check, although the FDA had reported results for adding bezuclastinib to sunitinib.",
    searches: [search("bezuclastinib AND sunitinib", 1,
      "PEAK was listed as recruiting with no registry results. Its post-imatinib comparison adds bezuclastinib to sunitinib. The separate first-line exon 9 substudy does not test the INSIGHT hypothesis.",
      "NCT05208047")],
  },
];
