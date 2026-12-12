import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { first, limitedMri } from "./situations";

const on = "2026-12-11";
const condition = "small cell lung cancer";
const papers = '(TITLE_ABS:"small cell lung cancer" OR TITLE_ABS:"small-cell lung cancer")';
const headToHeadPapers = papers + ' AND TITLE_ABS:atezolizumab AND TITLE_ABS:durvalumab AND (TITLE_ABS:randomized OR TITLE_ABS:randomised OR PUB_TYPE:"randomized controlled trial") AND SRC:MED';
const pciPapers = '(TITLE_ABS:"MAVERICK" OR TITLE_ABS:"S1827" OR TITLE_ABS:"PRIMALung" OR TITLE_ABS:"NCT04829708" OR (TITLE_ABS:"prophylactic cranial irradiation" AND (TITLE_ABS:MRI OR TITLE_ABS:"magnetic resonance imaging") AND (TITLE_ABS:randomized OR TITLE_ABS:randomised OR PUB_TYPE:"randomized controlled trial"))) AND ' + papers + " AND SRC:MED";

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

export const absenceClaims: ClaimInput[] = [
  {
    id: "sclc-no-head-to-head", kind: "absence", situation: first,
    intervention: arms.impower.intervention, comparator: arms.caspian.intervention,
    statement: "The searches found no randomised head-to-head trial of the atezolizumab and durvalumab first-line chemoimmunotherapy regimens in extensive-stage small-cell lung cancer.",
    searches: [
      { ...registry({ "query.intr": "atezolizumab AND durvalumab" }), found: 13,
        reading: "Studies that allowed either drug within a single arm randomised a different intervention, such as add-on iadademstat or thoracic radiotherapy. Other results included non-small-cell lung cancer and studies of toxicity or treatment timing." },
      { ...publications(headToHeadPapers), found: 53,
        reading: "Indirect comparisons, real-world analyses, the joint FDA review and trials in other settings did not randomise patients between the two first-line regimens." },
    ],
  },
  {
    id: "sclc-limited-pci-survival-gap", kind: "absence", situation: limitedMri,
    ...arms.takahashi,
    statement: "The searches found no final peer-reviewed randomised overall survival result for MRI surveillance alone versus surveillance plus prophylactic cranial irradiation in limited-stage small-cell lung cancer.",
    searches: [
      { ...registry({ "query.term": '"prophylactic cranial irradiation" AND ("MRI surveillance" OR "magnetic resonance imaging surveillance" OR "MRI brain surveillance")' }),
        found: 3, ongoingTrials: ["NCT04155034", "NCT04790253", "NCT04829708"],
        reading: "MAVERICK includes limited and extensive stages. PRIMALung also includes both stages, and the third trial is limited-stage after chemoradiotherapy. None had posted results in the registry." },
      { ...publications(pciPapers), found: 40,
        reading: "Records included protocols, retrospective comparisons, reviews, and randomised trials in other populations or comparing different irradiation techniques. MAVERICK separately reported better cognitive failure-free survival with MRI alone at a conference. Its overall survival analysis was preliminary." },
    ],
  },
];
