import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool128-gi-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC6744511  70c3e7d0a914eeefaa61c4c4abaff727ba824498b7db5e53213f259415ca0d6e
// PMC9225678  971380f4ea572696ca72ba7cdeb734157fe9d2252d2e129f665c05e45e9e4c52
// PMC7000227  5c7b976b230f91ea0c3252b5a242e83e92bbe62f4cd9d1f2d2e0e61b9b7329b2
// PMC11325146 b296db10a743bfd7af6da5c1a8c71cd6044c3ad0b37d1ea2e6a217602ef81400

const additions: Record<string, SliceAddition> = {
  "biliary-tract-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p128-ettrich", n: 24, description: "Advanced cholangiocarcinoma in the targeted panel study, excluding the separate expanded panel series." },
      { id: "p128-ettrich-pairs", n: 23, containedIn: "p128-ettrich", description: "Untreated patients with both blood and tumour available for comparison." },
      { id: "p128-ettrich-serial", n: 11, containedIn: "p128-ettrich", description: "Patients with serial blood samples during first-line palliative chemotherapy." },
    ],
  },
  "colon-adjuvant": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p128-sl", n: 1578, description: "Patients with colorectal cancer at the National Cancer Institute of Sri Lanka, 2016 to 2020." },
      { id: "p128-sl-ii", n: 446, containedIn: "p128-sl", description: "Stage II colon and rectal cancers in the Sri Lankan registry." },
      { id: "p128-sl-iii", n: 730, containedIn: "p128-sl", description: "Stage III colon and rectal cancers in the Sri Lankan registry." },
      { id: "p128-sl-colon", containedIn: "p128-sl", description: "Stage II or III colon cancer without neoadjuvant therapy." },
      { id: "p128-sl-indicated", containedIn: "p128-sl", description: "Registry patients for whom the authors considered adjuvant chemotherapy indicated." },
      { id: "p128-philhealth", n: 251, description: "All colorectal cancer patients enrolled in the PhilHealth Z-Package at Philippine General Hospital from 2016 to 2018." },
      { id: "p128-philhealth-surgery", containedIn: "p128-philhealth", description: "PhilHealth participants with planned surgery." },
      { id: "p128-philhealth-radiation", containedIn: "p128-philhealth", description: "PhilHealth participants with prescribed radiotherapy." },
      { id: "p128-philhealth-chemo", containedIn: "p128-philhealth", description: "PhilHealth participants with prescribed chemotherapy." },
      { id: "p128-tracc", trial: "tracc", n: 214, description: "UK TRACC Part B participants selected for the tissue-free assay study." },
      { id: "p128-tracc-post", n: 143, containedIn: "p128-tracc", description: "TRACC primary analysis with blood results 3 to 12 weeks after surgery." },
      { id: "p128-tracc-model", n: 121, containedIn: "p128-tracc-post", description: "TRACC multivariable analysis in Table 2." },
      { id: "p128-tracc-neg", n: 122, containedIn: "p128-tracc-post", description: "No ctDNA detected after surgery." },
      { id: "p128-tracc-pos", n: 21, containedIn: "p128-tracc-post", description: "ctDNA detected after surgery." },
      { id: "p128-tracc-landmark", n: 116, containedIn: "p128-tracc", description: "TRACC blood results after surgery alone or after completing adjuvant chemotherapy." },
      { id: "p128-tracc-serial", n: 164, containedIn: "p128-tracc", description: "TRACC participants with at least one qualifying follow-up blood result." },
    ],
  },
  "rectal-neoadjuvant": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p128-sl-rect", containedIn: "p128-sl", description: "Stage II or III rectal cancer in the Sri Lankan registry." },
      { id: "p128-sl-rect-iii", containedIn: ["p128-sl-rect", "p128-sl-iii"], description: "Stage III rectal cancer in the Sri Lankan registry." },
      { id: "p128-sl-rect-no-neo", containedIn: "p128-sl-rect", description: "Stage II or III rectal cancer without neoadjuvant therapy." },
    ],
  },
};

const limits = {
  pairs: "Agreement on this small gene panel can include pairs with no detected mutation. It cannot show that blood testing can replace tissue testing.",
  site: "Few paired samples were available. Differences in tumour location and DNA shedding could affect detection.",
  mutations: "These percentages count mutations. A patient can contribute several variants. Neither sample establishes the full set of mutations present.",
  change: "The abstract and Results disagree. The Results give the numerator and denominator. A mutation falling below the detection threshold need not have disappeared from the tumour.",
  registry: "This hospital registry records treatment delivery. Referral patterns and missing clinical details limit national estimates and judgements about individual care.",
  stageII: "The registry could not separate high-risk from low-risk disease and lacked microsatellite instability status. The proportion alone cannot establish overtreatment.",
  adj: "This analysis excludes patients who received treatment before surgery. The paper does not establish why others did or did not receive treatment afterwards.",
  indicated: "The text gives a count beside the percentage without specifying its role. Eligibility reflects the study’s guideline definitions.",
  survival: "The paper leaves the survival time origin unclear. Most participants had rectal cancer and most had stage III disease. Survival among enrollees cannot establish a benefit from insurance.",
  sites: "The sites differed in case mix and the intervals overlap. The survival time origin is unclear. These patients all enrolled in the same programme.",
  crude: "This is a crude proportion during observation. The report gives no fixed time horizon for this percentage.",
  morbidity: "The authors included complications of treatment, cancer progression and other medical conditions. The total cannot be attributed to chemotherapy.",
  delivery: "The figure concerns patients with this treatment planned. Different treatments had different indications, and adherence alone cannot explain survival.",
  recurrence: "The Cox analysis describes associations within the programme. The prose gives a significance bound without precise intervals or a clear time origin. Other tumour features may affect recurrence.",
  post: "Sample availability shaped this cohort. A negative blood result can miss residual disease. Treatment decisions were made without knowledge of the test results.",
  rfs: "The groups were defined by a blood test after surgery. The association cannot establish whether changing chemotherapy based on the result improves survival.",
  adjusted: "The adjusted model used fewer patients and selected clinical factors. Other differences may explain part of the association.",
  landmark: "Sampling followed surgery alone or completion of chemotherapy. The clock therefore starts at different points in care. Some patients also contributed to the postoperative analysis.",
  follow: "Follow-up varied and some patients received chemotherapy. These observed counts cannot replace a survival estimate at a fixed time.",
  serial: "Patients contributed different numbers of samples. Testing could extend past documented recurrence, so detection at any visit need not precede recurrence.",
};

const cca: Situation = { cancer: "biliary-tract-cancer", resectability: ["locally-advanced", "metastatic"] };
const crc: Situation = { cancer: "colorectal" };
const early: Situation = { ...crc, clinicalStage: ["I", "II", "III"] };
const rectal: Situation = { ...crc, clinicalStage: ["II", "III"], primarySite: ["rectum"] };
const readings: Record<string, [Situation, Endpoint, keyof typeof limits, string]> = {
  "p128-cca-pairs": [cca, "ctdna-detection", "pairs", "Before treatment, blood and tumour mutation profiles agreed in 74% of the 23 paired cases."],
  "p128-cca-site": [cca, "ctdna-detection", "site", "Blood and tumour profiles agreed in 92% of intrahepatic and 55% of extrahepatic cholangiocarcinomas."],
  "p128-cca-shared": [cca, "ctdna-detection", "mutations", "Blood and tumour testing agreed on 67% of mutations."],
  "p128-cca-tissue": [cca, "ctdna-detection", "mutations", "The blood test missed 6 mutations found in tumour tissue (25% of mutations)."],
  "p128-cca-blood": [cca, "ctdna-detection", "mutations", "Blood testing found 2 mutations absent from the paired tumour sample (8% of mutations)."],
  "p128-cca-change": [cca, "ctdna-detection", "change", "The Results report a change in the blood mutation profile during chemotherapy for 4 of 11 patients."],

  "p128-sl-ii": [{ ...crc, clinicalStage: ["II"] }, "treatment-received", "stageII", "In the Sri Lankan registry, 343 of 446 patients with stage II colorectal cancer received chemotherapy."],
  "p128-sl-iii": [{ ...crc, clinicalStage: ["III"] }, "treatment-received", "registry", "In the Sri Lankan registry, 594 of 730 patients with stage III colorectal cancer received chemotherapy before or after surgery."],
  "p128-sl-neo": [rectal, "treatment-received", "registry", "In the Sri Lankan registry, 48% of patients with stage II or III rectal cancer received treatment before surgery."],
  "p128-sl-neo-iii": [{ ...rectal, clinicalStage: ["III"] }, "treatment-received", "registry", "Among patients with stage III rectal cancer in the Sri Lankan registry, 50% received treatment before definitive surgery."],
  "p128-sl-adj-colon": [{ ...crc, clinicalStage: ["II", "III"], primarySite: ["colon"] }, "treatment-received", "adj", "Among registry patients with stage II or III colon cancer who had no treatment before surgery, 80% received adjuvant therapy."],
  "p128-sl-adj-rect": [rectal, "treatment-received", "adj", "Among registry patients with stage II or III rectal cancer who had no treatment before surgery, 57% received adjuvant therapy."],
  "p128-sl-indicated": [crc, "treatment-received", "indicated", "The Sri Lankan registry recorded adjuvant chemotherapy for 73% of patients for whom the study considered it indicated."],

  "p128-ph-os-2y": [early, "overall-survival", "survival", "Estimated survival at two years was 73.92% among PhilHealth programme participants at the pilot hospital."],
  "p128-ph-os-3y": [early, "overall-survival", "survival", "Estimated survival at three years was 69.7% among PhilHealth programme participants at the pilot hospital."],
  "p128-ph-os-site": [early, "overall-survival", "sites", "Estimated two-year survival in the programme was 81.76% for colon cancer and 71.97% for rectal cancer."],
  "p128-ph-mortality": [early, "overall-survival", "crude", "The hospital recorded deaths in 19% of PhilHealth programme participants during observation."],
  "p128-ph-morbidity": [early, "adverse-event", "morbidity", "The hospital recorded complications during treatment in 22% of programme participants."],
  "p128-ph-surgery": [early, "treatment-received", "delivery", "The programme reported 90% adherence to planned surgery."],
  "p128-ph-radiation": [early, "treatment-received", "delivery", "The programme reported 96% adherence to prescribed radiotherapy."],
  "p128-ph-chemo": [early, "treatment-received", "delivery", "The programme reported 77% adherence to prescribed chemotherapy."],
  "p128-ph-recurrence-grade": [early, "time-to-recurrence", "recurrence", "The recurrence hazard ratio for poorly differentiated adenocarcinoma compared with other histologic types was 2.98."],
  "p128-ph-recurrence-pni": [early, "time-to-recurrence", "recurrence", "The recurrence hazard ratio for patients with perineural invasion compared with those without it was 2.77."],

  "p128-tracc-positive": [early, "ctdna-detection", "post", "TRACC detected ctDNA after surgery in 21 of 143 patients."],
  "p128-tracc-stage": [{ ...crc, clinicalStage: ["II", "III"] }, "ctdna-detection", "post", "After surgery, TRACC detected ctDNA in 9.4% of patients with stage II and 19.5% with stage III disease."],
  "p128-tracc-post-rfs": [early, "recurrence-free-survival", "rfs", "At two years from surgery, recurrence-free survival was 50.4% with postoperative ctDNA detected and 91.1% without it."],
  "p128-tracc-post-hr": [early, "recurrence-free-survival", "rfs", "The hazard ratio for recurrence or colorectal cancer death was 6.5 with postoperative ctDNA detected compared with none detected."],
  "p128-tracc-adjusted": [early, "recurrence-free-survival", "adjusted", "After adjustment, the hazard ratio for recurrence or colorectal cancer death with postoperative ctDNA detected versus undetected was 4.80."],
  "p128-tracc-landmark-rfs": [early, "recurrence-free-survival", "landmark", "At two years from completion of definitive treatment, recurrence-free survival was 50.0% with ctDNA detected and 92.4% without it."],
  "p128-tracc-landmark-hr": [early, "recurrence-free-survival", "landmark", "After definitive treatment, the hazard ratio for recurrence or colorectal cancer death was 7.39 with ctDNA detected compared with none detected."],
  "p128-tracc-neg-event": [early, "recurrence-free-survival", "follow", "Among 122 patients without detectable postoperative ctDNA, 15 experienced recurrence or died from colorectal cancer."],
  "p128-tracc-pos-free": [early, "recurrence-free-survival", "follow", "Among 21 patients with detectable postoperative ctDNA, 10 had no observed recurrence or death."],
  "p128-tracc-serial": [early, "ctdna-detection", "serial", "TRACC detected ctDNA at least once during follow-up in 37 of 164 patients."],
};

const observation = (group: string) => ({ kind: "observation" as const, id: group.toLowerCase().replace(/[^a-z0-9]+/g, "-") });
for (const pmid of Object.keys(batch)) {
  for (const row of paperResults[pmid]) {
    if (!("id" in row) || !row.id?.startsWith("p128-")) continue;
    const result = row.id;
    const [situation, endpoint, key, statement] = readings[result];
    const slice = situation.cancer === "biliary-tract-cancer" ? "biliary-tract-treatment" : situation.primarySite?.includes("rectum") ? "rectal-neoadjuvant" : "colon-adjuvant";
    const extra = additions[slice];
    if (row.kind !== "relative-effect" && row.kind !== "landmark-rate" && row.kind !== "reported-percentage" && row.kind !== "observed-proportion") {
      throw new Error("Unexpected Pool 128 result " + result);
    }
    const [first, second] = row.kind === "relative-effect" ? [row.group, row.referenceGroup] : row.groups.map(g => g.group);
    const single = row.groupBasis === "single-group";
    if (!first || single === Boolean(second)) throw new Error("Unexpected Pool 128 groups for " + result);
    const contrast = {
      intervention: [observation(first)],
      comparator: second ? [observation(second)] : [],
      regimen: row.population + " (" + row.endpoint + ")",
    };
    extra.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "observation" });
    const id = result + "-claim";
    const prognosis = !single && endpoint !== "ctdna-detection";
    extra.claims.push({
      id, situation, statement, ...contrast, outcome: { endpoint, timeOrigin: row.timeOrigin },
      kind: row.endpointType === "safety" ? "safety" : prognosis ? "prognosis" : "rate",
      evidence: [{ result, direction: "supports", inference: single ? "single-arm" : prognosis ? "prognostic-association" : "rate-description" }],
    });
    extra.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This cohort has no control group. " : "") + limits[key],
    });
  }
}

export function appendPool128(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
