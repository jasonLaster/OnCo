import type { ClaimInput } from "@/lib/reasoning/argument";
import { comparisons as arms } from "./bindings";
import { first, io } from "./situations";

const on = "2026-12-11";
function literature(query: string, found: number, reading: string) {
  const params = new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100" });
  return { registry: "europe-pmc" as const, on, query, found, reading, url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + params };
}
function trials(drugs: string, found: number, reading: string, term?: string) {
  const params = new URLSearchParams({
    "query.cond": "colorectal", "query.intr": drugs, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED",
    countTotal: "true", pageSize: "100",
  });
  if (term) params.set("query.term", term);
  return { registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    found, reading, url: "https://clinicaltrials.gov/api/v2/studies?" + params };
}

export const absenceClaims: ClaimInput[] = [
  {
    id: "mcrc-no-direct-io", kind: "absence", situation: io,
    intervention: arms.kn.intervention, comparator: arms.cm.intervention,
    statement: "The searches found no randomised first-line trial directly comparing pembrolizumab with nivolumab plus ipilimumab in metastatic colorectal cancer with deficient mismatch repair.",
    searches: [
      literature("TITLE_ABS:((colorectal OR colon OR rectal) AND pembrolizumab AND nivolumab AND ipilimumab AND (microsatellite OR dMMR) AND (randomized OR randomised)) AND SRC:MED", 10,
        "Reviews and indirect comparisons discussed both approaches. None reported a randomised comparison between them."),
      trials("pembrolizumab AND nivolumab AND ipilimumab", 1, "NCT04157985 compared stopping with continuing treatment."),
      trials("pembrolizumab OR nivolumab", 19,
        "The active studies test different questions. NCT04008030 compares dual therapy with chemotherapy or nivolumab, NCT04730544 compares schedules and NCT05217446 adds targeted therapy to pembrolizumab. None assigns patients between these two options.", "MSI-H OR dMMR"),
    ],
  },
  {
    id: "mcrc-no-first-line-her2-result", kind: "absence",
    situation: { ...first, rasStatus: ["wild-type"], her2Status: ["amplified"] },
    intervention: [...arms.mount.intervention, "folfox"],
    statement: "The searches found no reported randomised first-line progression-free survival result for tucatinib and trastuzumab with modified FOLFOX versus standard care.",
    searches: [
      literature('(EXT_ID:NCT05253651 OR "NCT05253651" OR TITLE_ABS:"MOUNTAINEER-03") AND SRC:MED', 35,
        "The study design, reports in previously treated disease and background literature provided no first-line randomised result."),
      { ...trials("tucatinib AND trastuzumab", 3,
        "NCT05253651 was active, no longer recruiting and had no posted results. NCT03043313 studied refractory disease and NCT05062889 addressed postoperative treatment."),
        ongoingTrials: ["NCT05253651"] },
    ],
  },
];
