import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

function search(condition: string, filter: Record<string, string>, found: number, reading: string, ongoingTrials?: string[]) {
  const params = new URLSearchParams({ "query.cond": condition, ...filter, pageSize: "100", countTotal: "true" });
  return { registry: "clinicaltrials.gov" as const, on: "2026-12-12", found, reading, ongoingTrials,
    query: decodeURIComponent(params.toString().replaceAll("+", " ")), url: "https://clinicaltrials.gov/api/v2/studies?" + params };
}

export const absenceClaims: ClaimInput[] = [
  {
    id: id("no-lms-doublets"), kind: "absence", situation: s.lms,
    intervention: arms.lms.intervention, comparator: arms.geddis.intervention,
    statement: "The registry search found no completed randomised first-line comparison of doxorubicin plus trabectedin with gemcitabine plus docetaxel for advanced leiomyosarcoma.",
    searches: [
      search("leiomyosarcoma", { "query.intr": "gemcitabine AND docetaxel AND doxorubicin AND trabectedin" }, 0,
        "No registration matched all four interventions."),
      search("leiomyosarcoma", { "query.intr": "gemcitabine AND trabectedin" }, 4,
        "The completed uterine study NCT02249702 tested trabectedin alone versus gemcitabine plus docetaxel after previous chemotherapy. Recruiting NCT04383119 compares single agents after treatment. The other studies were single-arm combinations."),
    ],
  },
  {
    id: id("no-afami-comparison"), kind: "absence", situation: s.synovial,
    intervention: arms.spear.intervention,
    statement: "The search found no completed randomised comparison of afami-cel with standard chemotherapy in previously treated synovial sarcoma.",
    searches: [search("synovial sarcoma", { "query.intr": "afamitresgene OR afami-cel OR ADP-A2M4" }, 3,
      "The results were expanded access, the single-arm SPEARHEAD study and a paediatric study. None provided a randomised comparison.")],
  },
  {
    id: id("cell-addition"), kind: "absence", situation: { ...s.first, stsHistology: ["synovial-sarcoma"] },
    intervention: [...arms.eortc.intervention, { kind: "strategy", id: "masct-i" }], comparator: arms.eortc.intervention,
    statement: "The search found no completed randomised trial of adding MASCT-I cell therapy to first-line doxorubicin and ifosfamide for synovial sarcoma.",
    searches: [search("synovial sarcoma", { "filter.advanced": "AREA[DesignAllocation]RANDOMIZED" }, 26,
      "The trial of added MASCT-I was active but no longer recruiting, with no posted results. It includes several histologies. It studies a different cell therapy from afami-cel.", ["NCT06277154"])],
  },
];
