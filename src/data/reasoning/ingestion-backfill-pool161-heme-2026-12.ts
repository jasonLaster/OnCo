import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool161-heme-2026-12.json";
import { arms as all } from "./all-treatment/bindings";
import { arms as aml } from "./aml-mds-treatment/bindings";
import { fitFlt3 } from "./aml-mds-treatment/situations";
import { arms as cll } from "./cll-treatment/bindings";
import { olderFirst, olderUnmutatedFirst } from "./cll-treatment/situations";
import { POLARIX_POP } from "./dlbcl-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC author manuscripts, SHA-256 of the efetch JATS responses.
// PMC5754190 b43b9098df669e49d639f2d07bcfc0bb01c58a7f971881bc13432bdf33eaa81c
// PMC11702892 be415e689f4737de274eeace721f26e32a9bef6ee4a0aa18ccab8494be7eafad
// PMC5594743 d8febbc603649d69e2e7f2642f4e82a575740d9bd268c94c89ff35f39fd74fd5
// PMC8151619 de95622d0994572e97c69eef261c4c1c67b89b52e48021c471a076193ed34128

// These are the original reports, including the tests and intervals omitted from
// some abstracts. The existing trial cohorts also connect them to later follow-up.
const addition = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });
const additions: Record<string, SliceAddition> = {
  "aml-mds-treatment": addition([
    { id: "p161-rat-safety", trial: "ratify", containedIn: "aml-ratify", description: "RATIFY adverse event population in Table 2" },
  ]),
  "dlbcl-treatment": addition([
    { id: "p161-pola-safety", trial: "polarix", containedIn: "polarix-itt", overlapsWith: ["p74-p-safety"], description: "Safety-evaluable patients in the original POLARIX population" },
  ]),
  "all-treatment": addition([
    { id: "p161-ino-safety", trial: "ino-vate", containedIn: "all-inovate-safety", n: 259, description: "INO-VATE participants treated by the early safety cutoff in October 2014" },
    { id: "p161-ino-ph", trial: "ino-vate", containedIn: "all-inovate-remission", description: "Philadelphia chromosome-positive participants in the adjudicated remission cohort" },
  ]),
  "cll-treatment": addition([
    { id: "p161-et-mutated", trial: "elevate-tn", containedIn: "cll-elevate-tn", description: "ELEVATE-TN combination arms with mutated IGHV" },
    { id: "p161-et-unmutated", trial: "elevate-tn", containedIn: "cll-elevate-tn", description: "ELEVATE-TN combination arms with unmutated IGHV" },
  ]),
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
};
const ino = { slice: "all-treatment", ...all.inovate };
const et: Design = { slice: "cll-treatment", population: olderFirst, comparatorKind: "active", ...cll.etAo };
const designs = {
  rat: { slice: "aml-mds-treatment", population: fitFlt3, comparatorKind: "active", ...aml.ratify },
  pola: { slice: "dlbcl-treatment", population: POLARIX_POP, intervention: ["polatuzumab-vedotin"], comparator: ["vincristine"], comparatorKind: "active" },
  ino,
  ph: { ...ino, population: { ...ino.population, allPhStatus: ["ph-positive"] } },
  et,
  mono: { ...et, ...cll.etA },
  mutated: { ...et, population: { ...olderFirst, cllIghvStatus: ["mutated"] } },
  unmutated: { ...et, population: olderUnmutatedFirst },
} satisfies Record<string, Design>;

const limits = {
  ratOs: "Participants were younger adults fit for intensive treatment. The trial cannot isolate the contribution of maintenance midostaurin.",
  ratEfs: "Failure to reach remission by the protocol deadline counted as an event, even when remission came later.",
  ratSubtype: "The trial lacked power for individual subtypes. The authors’ statement does not establish equal effects across subtypes.",
  ratCr: "The remission comparison was inconclusive. It cannot establish whether remissions lasted longer.",
  censor: "Transplantation depended on the clinical course. Censoring at transplant may remove people with a different prognosis in each arm.",
  ratAe: "Both groups received intensive chemotherapy. The trial compared many toxicities, so individual differences may reflect chance.",
  polaPfs: "The initial analysis measures disease control. Later follow-up includes the same participants and cannot independently confirm this estimate.",
  polaEfs: "Events included additional lymphoma treatment and residual disease on biopsy. This endpoint is broader than progression or death.",
  polaCr: "The difference in response rates was inconclusive. A response at treatment completion cannot show how long remission lasts.",
  polaOs: "Survival follow-up was still underway. Similar early estimates cannot establish equal survival.",
  polaIpi: "The trial lacked power to compare risk groups. These exploratory estimates cannot identify who benefits from polatuzumab.",
  polaAe: "These rates describe the safety-evaluable population. Most participants received preventive growth factors, which may affect the risk of complications.",
  inoCr: "Some patients assigned to chemotherapy declined to start it. The adjudicated comparison retained them and only covered the first participants randomised.",
  inoPh: "A non-significant result within this subgroup cannot establish that the treatment effect differs by Philadelphia chromosome status.",
  inoOs: "The survival curves suggested that the hazard ratio changed over time. The confidence interval includes no difference and the study later reported longer follow-up.",
  inoMean: "Investigators chose this analysis after examining the survival curves. It cannot replace the prespecified survival test.",
  inoPfs: "The trial was open label. The main text leaves the exact survival definitions to the supplement. Disease control alone cannot establish longer life.",
  inoAe: "The early safety analysis included only treated patients. Patients received more treatment cycles with inotuzumab than with chemotherapy.",
  inoLiver: "More patients went on to transplant after inotuzumab. Conditioning and transplant can also contribute to liver injury.",
  etPfs: "This was a planned interim analysis. Later reports follow the same participants and the early estimate may change with additional events.",
  etIghv: "These prespecified analyses were exploratory. Separate subgroup estimates cannot establish that the treatment effect differs by IGHV status.",
  etResponse: "A response can be partial and does not show how long disease control will last.",
  etOs: "Median survival had yet to be reached. The interval includes no difference and patients could switch from the control arm to acalabrutinib.",
  etNext: "The endpoint included death and crossover to acalabrutinib. Decisions to start another treatment could reflect knowledge of the assigned treatment.",
  etAe: "Exposure was longer with acalabrutinib. The percentages do not account for the different time patients spent at risk.",
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p161-rat-os", "rat", "overall-survival", "ratOs", "In RATIFY, adding midostaurin to chemotherapy reduced the hazard of death compared with placebo (HR 0.78, 95% CI 0.63 to 0.96)."],
  ["p161-rat-os-landmark", "rat", "overall-survival", "ratOs", "At 4 years, overall survival was 51.4% with midostaurin and 44.3% with placebo, each added to chemotherapy."],
  ["p161-rat-efs", "rat", "event-free-survival", "ratEfs", "The hazard ratio for an event with midostaurin versus placebo was 0.78 (95% CI 0.66 to 0.93). Events included failure to achieve remission on schedule."],
  ["p161-rat-efs-landmark", "rat", "event-free-survival", "ratEfs", "At 4 years, event-free survival was 28.2% with midostaurin and 20.6% with placebo alongside chemotherapy."],
  ["p161-rat-efs-subtypes", "rat", "event-free-survival", "ratSubtype", "The investigators described a consistent event-free survival benefit across FLT3 mutation subtypes."],
  ["p161-rat-cr", "rat", "complete-response", "ratCr", "Complete remission occurred in 58.9% with midostaurin and 53.5% with placebo (P = 0.15)."],
  ["p161-rat-os-censored", "rat", "overall-survival", "censor", "When follow-up was censored at transplantation, 4-year survival was 63.7% with midostaurin versus 55.7% with placebo (P = 0.08)."],
  ["p161-rat-anaemia", "rat", "adverse-event", "ratAe", "In RATIFY, grade 3 or higher anaemia occurred in 92.7% with midostaurin and 87.8% with placebo."],
  ["p161-rat-rash", "rat", "adverse-event", "ratAe", "In RATIFY, grade 3 or higher rash occurred in 14.1% with midostaurin and 7.6% with placebo."],
  ["p161-pola-pfs", "pola", "progression-free-survival", "polaPfs", "At the primary POLARIX analysis, the hazard ratio for progression, relapse or death with pola-R-CHP versus R-CHOP was 0.73 (95% CI 0.57 to 0.95)."],
  ["p161-pola-pfs-year", "pola", "progression-free-survival", "polaPfs", "At 1 year, progression-free survival was 83.9% with pola-R-CHP and 79.8% with R-CHOP."],
  ["p161-pola-efs", "pola", "event-free-survival", "polaEfs", "Event-free survival favoured pola-R-CHP over R-CHOP (HR 0.75, 95% CI 0.58 to 0.96)."],
  ["p161-pola-cr", "pola", "complete-response", "polaCr", "At the end of treatment, complete response rates were 78.0% with pola-R-CHP and 74.0% with R-CHOP (P = 0.16)."],
  ["p161-pola-os", "pola", "overall-survival", "polaOs", "At the interim analysis, estimated survival at 2 years was 88.7% with pola-R-CHP and 88.6% with R-CHOP."],
  ["p161-pola-ipi", "pola", "progression-free-survival", "polaIpi", "In exploratory POLARIX analyses, progression-free survival estimates favoured pola-R-CHP at higher International Prognostic Index scores. The pattern was less clear at lower scores."],
  ["p161-pola-neutropenia", "pola", "adverse-event", "polaAe", "Grade 3 or higher neutropenia occurred in 28.3% with pola-R-CHP and 30.8% with R-CHOP."],
  ["p161-pola-febrile", "pola", "adverse-event", "polaAe", "Grade 3 or higher febrile neutropenia occurred in 13.8% with pola-R-CHP and 8.0% with R-CHOP."],
  ["p161-pola-anaemia", "pola", "adverse-event", "polaAe", "Grade 3 or higher anaemia occurred in 12% with pola-R-CHP and 8.4% with R-CHOP."],
  ["p161-pola-infection", "pola", "adverse-event", "polaAe", "Grade 3 or higher infections occurred in 15.2% with pola-R-CHP and 12.6% with R-CHOP."],
  ["p161-ino-remission", "ino", "complete-response", "inoCr", "Among the first 218 randomised participants, 80.7% achieved complete remission with or without full blood count recovery on inotuzumab versus 29.4% on chemotherapy."],
  ["p161-ino-ph", "ph", "complete-response", "inoPh", "The investigators did not report a significant remission advantage for inotuzumab in the subgroup with Philadelphia chromosome-positive disease."],
  ["p161-ino-os", "ino", "overall-survival", "inoOs", "The hazard ratio for death with inotuzumab versus chemotherapy was 0.77 (97.5% CI 0.58 to 1.03). P = 0.04 missed the prespecified boundary of 0.0208."],
  ["p161-ino-os-restricted", "ino", "overall-survival", "inoMean", "Over a 37.7-month horizon, the post hoc restricted mean survival time was 13.9 months with inotuzumab and 9.9 months with chemotherapy."],
  ["p161-ino-pfs", "ino", "progression-free-survival", "inoPfs", "Progression-free survival favoured inotuzumab over chemotherapy (HR 0.45, 97.5% CI 0.34 to 0.61)."],
  ["p161-ino-pfs-median", "ino", "progression-free-survival", "inoPfs", "Median progression-free survival was 5.0 months with inotuzumab and 1.8 months with standard chemotherapy."],
  ["p161-ino-platelets", "ino", "adverse-event", "inoAe", "Grade 3 or higher thrombocytopenia occurred in 37% with inotuzumab and 59% with standard therapy."],
  ["p161-ino-febrile", "ino", "adverse-event", "inoAe", "Grade 3 or higher febrile neutropenia occurred in 24% with inotuzumab and 49% with standard therapy."],
  ["p161-ino-liver", "ino", "adverse-event", "inoLiver", "Veno-occlusive liver disease occurred in 11% with inotuzumab and 1% with chemotherapy in the early safety analysis."],
  ["p161-et-pfs", "et", "progression-free-survival", "etPfs", "At the interim analysis, acalabrutinib plus obinutuzumab reduced the hazard of progression or death versus obinutuzumab plus chlorambucil (HR 0.10, 95% CI 0.06 to 0.17)."],
  ["p161-et-mono-pfs", "mono", "progression-free-survival", "etPfs", "With acalabrutinib alone versus obinutuzumab plus chlorambucil, the hazard ratio for progression or death was 0.20 (95% CI 0.13 to 0.30)."],
  ["p161-et-ighv", "et", "progression-free-survival", "etIghv", "The authors described a consistent progression-free survival benefit across prespecified subgroups, including those defined by IGHV mutation status."],
  ["p161-et-unmutated", "unmutated", "progression-free-survival", "etIghv", "In patients with unmutated IGHV, estimated progression-free survival at 24 months was 91% with acalabrutinib plus obinutuzumab versus 31% with obinutuzumab plus chlorambucil."],
  ["p161-et-mutated", "mutated", "progression-free-survival", "etIghv", "In patients with mutated IGHV, estimated progression-free survival at 24 months was 96% with acalabrutinib plus obinutuzumab versus 76% with obinutuzumab plus chlorambucil."],
  ["p161-et-response", "et", "objective-response", "etResponse", "The overall response rate was 94% with acalabrutinib plus obinutuzumab versus 79% with obinutuzumab plus chlorambucil."],
  ["p161-et-os", "et", "overall-survival", "etOs", "At the interim analysis, the hazard ratio for death on acalabrutinib plus obinutuzumab versus obinutuzumab plus chlorambucil was 0.47 (95% CI 0.21 to 1.06)."],
  ["p161-et-next", "et", "time-to-treatment", "etNext", "Acalabrutinib plus obinutuzumab delayed the next treatment or death versus obinutuzumab plus chlorambucil (HR 0.14, 95% CI 0.08 to 0.26)."],
  ["p161-et-infection", "et", "adverse-event", "etAe", "Grade 3 or higher infection occurred in 21% with acalabrutinib plus obinutuzumab and 8% with obinutuzumab plus chlorambucil."],
  ["p161-et-lysis", "et", "adverse-event", "etAe", "Grade 3 or higher tumour lysis syndrome occurred in 1% with acalabrutinib plus obinutuzumab and 8% with obinutuzumab plus chlorambucil."],
  ["p161-et-mono-infection", "mono", "adverse-event", "etAe", "Grade 3 or higher infection occurred in 14% with acalabrutinib alone and 8% with obinutuzumab plus chlorambucil."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 161 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "exploratory" || r.analysis === "post-hoc") applicability.analysis = limit;
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  const id = result + "-claim";
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool161(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
