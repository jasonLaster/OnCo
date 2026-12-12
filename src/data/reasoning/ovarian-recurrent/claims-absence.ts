import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { frHighAfterBev, rechallenge, resistant } from "./situations";

const on = "2026-12-11";
const condition = "ovarian cancer";
const randomised = '(TITLE_ABS:randomized OR TITLE_ABS:randomised OR PUB_TYPE:"randomized controlled trial")';

function registry(filter: Record<string, string>) {
  const params = new URLSearchParams({
    "query.cond": condition, ...filter, "filter.advanced": "AREA[DesignAllocation]RANDOMIZED", countTotal: "true", pageSize: "100",
  });
  return { registry: "clinicaltrials.gov" as const, on, query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params };
}

function publications(query: string) {
  return { registry: "europe-pmc" as const, on, query, url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" +
    new URLSearchParams({ query, format: "json", resultType: "core", pageSize: "100" }) };
}

const rechallengePapers = 'TITLE_ABS:"ovarian" AND TITLE_ABS:PARP AND (TITLE_ABS:rechallenge OR TITLE_ABS:retreatment) AND ' + randomised + " AND SRC:MED";
const adcPapers = 'TITLE_ABS:"ovarian" AND TITLE_ABS:mirvetuximab AND TITLE_ABS:"trastuzumab deruxtecan" AND ' + randomised + " AND SRC:MED";
const relacorilantPapers = 'TITLE_ABS:"ovarian" AND TITLE_ABS:mirvetuximab AND (TITLE_ABS:relacorilant OR TITLE_ABS:"nab-paclitaxel") AND ' + randomised + " AND SRC:MED";

export const absenceClaims: ClaimInput[] = [
  {
    id: "ovrec-no-parp-rechallenge-os", kind: "absence", situation: rechallenge,
    ...arms.olaparib,
    statement: "The searches found one randomised placebo-controlled trial of PARP inhibitor retreatment after an earlier PARP inhibitor, and it measured progression-free survival. They found no randomised overall survival result for retreatment.",
    searches: [
      { ...registry({ "query.intr": "olaparib OR niraparib OR rucaparib", "query.term": 'rechallenge OR retreatment OR "prior PARP"' }), found: 5,
        reading: "The only completed retreatment trial with posted results was the olaparib placebo-controlled study. The other records were a withdrawn study of copanlisib with olaparib, a completed study of tuvusertib with niraparib or lartesertib, a study of niraparib with dostarlimab against chemotherapy, and a terminated study of alpelisib with olaparib. None randomised retreatment against placebo to overall survival." },
      { ...publications(rechallengePapers), found: 3,
        reading: "One record is the olaparib retreatment trial. The others analysed chemotherapy and later therapy after earlier PARP inhibitor treatment and did not randomise PARP inhibitor retreatment." },
    ],
  },
  {
    id: "ovrec-no-adc-sequencing", kind: "absence", situation: resistant,
    intervention: arms.mirasol.intervention, comparator: arms.trastuzumabDeruxtecan.intervention,
    statement: "The searches found no randomised trial that compared mirvetuximab soravtansine with trastuzumab deruxtecan, or that tested the order of the two, in platinum-resistant ovarian cancer.",
    searches: [
      { ...registry({ "query.intr": "mirvetuximab soravtansine AND trastuzumab deruxtecan" }), found: 1,
        reading: "The single record is a first-in-human study of a new agent in advanced solid tumours that names both drugs as combination partners. It does not compare them." },
      { ...publications(adcPapers), found: 2,
        reading: "Both records are reviews of antibody-drug conjugates or treatment sequencing. By title and abstract neither reports a randomised comparison." },
    ],
  },
  {
    id: "ovrec-no-mirv-vs-relacorilant", kind: "absence", situation: frHighAfterBev,
    ...arms.mirasol, comparator: arms.rosella.intervention,
    statement: "The searches found no randomised trial that compared mirvetuximab soravtansine with relacorilant plus nab-paclitaxel in platinum-resistant ovarian cancer.",
    searches: [
      { ...registry({ "query.intr": "mirvetuximab soravtansine AND relacorilant" }), found: 0,
        reading: "No randomised ovarian cancer study named both drugs." },
      { ...publications(relacorilantPapers), found: 3,
        reading: "The records were two sequencing reviews and a clinical practice guideline. By title and abstract none is a randomised comparison of the two treatments." },
    ],
  },
];
