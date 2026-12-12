import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms, physicianChoiceMki } from "./bindings";
import { refractoryTkiNaive, retMutantAfterTki } from "./situations";

const on = "2026-12-11";
const randomised = '(TITLE_ABS:randomized OR TITLE_ABS:randomised OR PUB_TYPE:"randomized controlled trial")';
const randomisedOnly = { "filter.advanced": "AREA[DesignAllocation]RANDOMIZED" };

function registry(condition: string, filter: Record<string, string>) {
  const params = new URLSearchParams({ "query.cond": condition, ...filter, countTotal: "true", pageSize: "100" });
  return { registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params };
}

function publications(query: string) {
  return { registry: "europe-pmc" as const, on, query, url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" +
    new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100" }) };
}

const tkiPapers = "TITLE_ABS:thyroid AND TITLE_ABS:lenvatinib AND TITLE_ABS:sorafenib AND " + randomised + " AND SRC:MED";
const sequencingPapers = 'TITLE_ABS:"medullary thyroid" AND TITLE_ABS:selpercatinib AND (TITLE_ABS:progression OR TITLE_ABS:resistance OR TITLE_ABS:sequencing) AND ' + randomised + " AND SRC:MED";

export const absenceClaims: ClaimInput[] = [
  {
    id: "thy-no-lenvatinib-vs-sorafenib", kind: "absence", situation: refractoryTkiNaive,
    intervention: arms.select.intervention, comparator: arms.decision.intervention,
    statement: "The searches found no randomised trial that compared lenvatinib with sorafenib as first treatment for radioiodine-refractory differentiated thyroid cancer. SELECT and DECISION each compared one drug with placebo in different people.",
    searches: [
      { ...registry("thyroid cancer", { "query.intr": "lenvatinib AND sorafenib", ...randomisedOnly }), found: 1,
        reading: "The single record was terminated for lack of efficacy after a few participants and compared adaptive with continuous dosing of several targeted drugs. It did not compare lenvatinib with sorafenib." },
      { ...publications(tkiPapers), found: 19,
        reading: "By title and abstract the records were reviews, indirect and network meta-analyses, reports of the cabozantinib trial and routine-care series. None is a randomised comparison of the two drugs." },
    ],
  },
  {
    id: "thy-no-after-selpercatinib", kind: "absence", situation: retMutantAfterTki,
    intervention: arms.libretto531.intervention, comparator: [physicianChoiceMki],
    statement: "The searches found no randomised trial of what to give after selpercatinib stops working in RET-mutant medullary thyroid cancer, or comparing the order of selpercatinib and multikinase inhibitors.",
    searches: [
      { ...registry("medullary thyroid cancer", { "query.intr": "selpercatinib", ...randomisedOnly }), found: 1,
        reading: "The single randomised record is LIBRETTO-531, which gave selpercatinib first and did not randomise treatment after it." },
      { ...registry("medullary thyroid cancer", { "query.term": '"prior RET inhibitor" OR "RET inhibitor resistant" OR "previously treated with a selective RET inhibitor"' }), found: 0,
        reading: "No medullary thyroid cancer study matched these terms." },
      { ...publications(sequencingPapers), found: 3,
        reading: "All three records report LIBRETTO-531. None randomised treatment after selpercatinib." },
    ],
  },
];
