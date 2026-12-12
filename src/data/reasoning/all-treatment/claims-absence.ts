import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { all } from "./cohorts";
import { phFirst, relapsed } from "./situations";

const randomised = { "filter.advanced": "AREA[DesignAllocation]RANDOMIZED" };

function search(condition: string, intervention: string, found: number, reading: string, ongoingTrials?: string[]) {
  const params = new URLSearchParams({ countTotal: "true", pageSize: "100", "query.cond": condition, "query.intr": intervention, ...randomised });
  return {
    registry: "clinicaltrials.gov" as const, on: "2026-12-11", found, reading,
    ...(ongoingTrials ? { ongoingTrials } : {}),
    query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params,
  };
}

const everyAll = "acute lymphoblastic leukemia";

export const absenceClaims: ClaimInput[] = [
  {
    id: all("no-blina-ino"), kind: "absence", situation: relapsed,
    intervention: arms.tower.intervention, comparator: arms.inovate.intervention,
    statement: "Registry searches found no randomised comparison of blinatumomab with inotuzumab ozogamicin as alternatives for adults with relapsed or refractory B-cell acute lymphoblastic leukaemia.",
    searches: [
      search(everyAll, "blinatumomab AND inotuzumab", 8,
        "None compares one antibody with the other as alternatives in relapsed or refractory adult disease. Most add them to first treatment or later consolidation, one treats childhood relapse with both in sequence, and one withdrawn trial planned to compare tisagenlecleucel with either drug."),
    ],
  },
  {
    id: all("no-cart-antibody"), kind: "absence", situation: relapsed,
    intervention: arms.zuma3.intervention, comparator: arms.inovate.intervention,
    statement: "Registry searches found no completed randomised comparison of a CAR T-cell product with blinatumomab or inotuzumab ozogamicin in relapsed or refractory B-cell acute lymphoblastic leukaemia.",
    searches: [
      search(everyAll, "(blinatumomab OR inotuzumab) AND (tisagenlecleucel OR brexucabtagene OR obecabtagene OR CAR-T)", 3,
        "The one direct comparison, of tisagenlecleucel with blinatumomab or inotuzumab, was withdrawn before anyone enrolled. The other records study newly diagnosed disease."),
    ],
  },
  {
    id: all("no-dasatinib-ponatinib"), kind: "absence", situation: phFirst,
    intervention: arms.dalba.intervention, comparator: arms.phallcon.intervention,
    statement: "Registry searches found no randomised comparison of dasatinib with blinatumomab against ponatinib with chemotherapy or ponatinib with blinatumomab for newly diagnosed Philadelphia-positive disease.",
    searches: [
      search(everyAll, "blinatumomab AND dasatinib", 2,
        "One record treats children. The US trial EA9181 compares blinatumomab with chemotherapy on a shared tyrosine kinase inhibitor, and the registry shows no posted results.",
        ["NCT04530565"]),
      search("Philadelphia chromosome positive acute lymphoblastic leukemia", "blinatumomab AND ponatinib", 3,
        "These records compare ponatinib regimens with imatinib ones. None has a dasatinib and blinatumomab arm."),
    ],
  },
];
