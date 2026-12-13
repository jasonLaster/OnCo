import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool140-cns-rare-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { anyMetastatic } from "./uveal-melanoma/situations";

// SHA-256 of the NCBI PMC efetch JATS responses before parsing.
// PMC3404209 00787c18c19980fefd67c60d5682b7589427f6267b3280b2936282edd5fd3005
// PMC10208689 aea3054bf8da8e82ae76ce32ea76273834d788f99d742a3cfbf048b3a342022d
// PMC6679206 3c0d5b6f4a2ada008d9141aa6415b9e809254ea15db04d2bebf671873029d3de
// PMC7939029 ed8c494ee59bc083b834790b8ef5029fb98486c19ff340ac1b098aac20ff2680

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const eye = addition([
  { id: "p140-gep", n: 459, description: "Prospectively collected posterior uveal melanomas in the multicentre prognostic study." },
  { id: "p140-gep-called", n: 446, containedIn: "p140-gep", description: "Tumours with a gene expression classification." },
  { id: "p140-gep-failed", n: 13, containedIn: "p140-gep", description: "Samples without a gene expression classification." },
  { id: "p140-gep-paired", n: 260, containedIn: "p140-gep", description: "First cases tested for chromosome 3 status and gene expression class." },
  { id: "p140-gep-discordant", n: 54, containedIn: "p140-gep-paired", description: "Cases with discordant test results." },
  { id: "p140-gep-deaths", n: 34, containedIn: "p140-gep", description: "Deaths during follow-up, across all causes." },
  // The review gives different denominators in Section 7 and Table 2. It does not identify the individual patients.
  { id: "p140-teb-01-response", n: 14, overlapsWith: ["p140-teb-01-survival"], description: "IMCgp100-01, metastatic uveal melanoma evaluable for response in the review." },
  { id: "p140-teb-01-survival", n: 15, description: "IMCgp100-01, uveal melanoma survival cohort in Table 2 of the review." },
  { id: "p140-teb-102-response", n: 17, overlapsWith: ["p140-teb-102-survival"], description: "IMCgp100-102, phase I response cohort in the review." },
  { id: "p140-teb-102-survival", n: 19, description: "IMCgp100-102, phase I survival cohort in Table 2 of the review." },
]);

const salivary = addition([
  { id: "p140-prkd-series", n: 59, description: "Discovery and validation series of polymorphous low-grade adenocarcinomas." },
  { id: "p140-prkd-validation", n: 53, containedIn: "p140-prkd-series", description: "Validation series tested for PRKD1 exon 15 variants." },
  { id: "p140-prkd-panel", n: 12, description: "Polymorphous low-grade adenocarcinomas in a series of 311 salivary gland tumours. Independence from the sequencing series is unclear." },
]);

function sarcomaArm(arm: string, name: string): SliceAddition {
  const prefix = "p140-" + arm;
  return addition([
    { id: prefix + "-treated", n: 42, trial: "sarc028", description: name + " patients who received pembrolizumab." },
    { id: prefix + "-eval", n: 40, trial: "sarc028", containedIn: prefix + "-treated", description: name + " patients evaluable for response." },
    { id: prefix + "-survival", trial: "sarc028", overlapsWith: [prefix + "-eval"], description: name + " overall survival analysis. The report gives no separate denominator for this estimate." },
  ]);
}

const soft = sarcomaArm("sts", "Soft tissue sarcoma");
const bone = sarcomaArm("bs", "Bone sarcoma");
const additions: Record<string, SliceAddition> = {
  "uveal-melanoma": eye,
  "salivary-gland": salivary,
  "soft-tissue-sarcoma": soft,
  "bone-sarcoma": bone,
};

const limits = {
  sample: "The distribution of test results depends on which tumours were sampled. It cannot establish prognostic accuracy or a benefit from changing care.",
  failure: "The study recorded handling deviations among failed samples. It did not establish why each sample failed.",
  spread: "Follow-up was short and varied. The counts describe observed metastases. The log-rank test compares time to metastasis and cannot establish a treatment effect.",
  paired: "Only the first part of the cohort had both tests. Disagreement alone cannot show which test predicts spread better.",
  discord: "This analysis selects the small subset in which the tests disagreed. The percentages cannot estimate risk for everyone in either gene expression class.",
  deaths: "The denominator includes only patients who died. This fraction cannot estimate an individual’s risk of dying from melanoma.",
  variant: "These are two DNA changes that produce the same protein substitution. Each percentage comes from the same validation series and cannot predict treatment response.",
  pooled: "The pooled estimate includes the validation series. Some tumours lacked the mutation, so its absence cannot rule out this diagnosis.",
  panel: "Only a small subset of this pathology series had the diagnosis. The result needs confirmation before using the mutation alone to classify a new tumour.",
  early: "The review summarises a small early trial. It uses different numbers of patients for response and survival. A partial response cannot establish a survival benefit.",
  review: "The review reports early survival data from a small cohort and gives no explicit starting point for survival. Comparisons against historical series cannot establish benefit.",
  threshold: "The study required eight responses in an arm for success. The investigators assessed response without central review and excluded patients without an assessment or progression.",
  subtype: "Each histology analysis was exploratory and small. Differences between these groups cannot show that histology predicts benefit from pembrolizumab.",
  pfs: "Scan timing affects when progression is detected. This median cannot establish whether pembrolizumab delayed progression.",
  historical: "The test used a historical threshold. Differences in case mix and scan timing limit comparisons with earlier studies.",
  survival: "The authors specify when follow-up began for progression-free survival but give no separate starting point for overall survival. Later care may also affect survival.",
  stop: "These counts cover stopping because of toxicity. They exclude patients who experienced toxicity and continued treatment.",
  serious: "Investigators assessed whether serious events were treatment related. Serious events and high-grade events have different definitions.",
};

type Route = { extra: SliceAddition; situation: Situation; drug?: string; assay?: string };
const gep: Route = { extra: eye, situation: { cancer: "uveal-melanoma" }, assay: "Uveal melanoma gene expression profiling" };
const paired: Route = { ...gep, assay: "Gene expression profiling and chromosome 3 testing" };
const prkd: Route = { extra: salivary, situation: { cancer: "salivary-gland", salivarySetting: ["other-non-acc"] }, assay: "PRKD1 tumour genotyping" };
const teb: Route = { extra: eye, situation: anyMetastatic, drug: "tebentafusp" };
const sts: Route = { extra: soft, situation: { cancer: "sarcoma", stsHistology: ["undifferentiated-pleomorphic-sarcoma", "liposarcoma", "synovial-sarcoma", "leiomyosarcoma"] }, drug: "pembrolizumab" };
const bs: Route = { extra: bone, situation: { cancer: "sarcoma" }, drug: "pembrolizumab" };

// As in Pool 123, the assay identifies the tissue measurement on a descriptive binding.
const assay = "treatment-received";
type Reading = [Route, Endpoint, keyof typeof limits, string];
const readings: Record<string, Reading> = {
  "p140-gep-success": [gep, assay, "sample", "Gene expression testing classified 446 of 459 posterior uveal melanomas."],
  "p140-gep-protocol": [gep, assay, "failure", "Of 13 uveal melanoma samples that yielded no classification, 5 had a problem with the buffer, handling or shipping."],
  "p140-gep-classes": [gep, assay, "sample", "Of 446 classified uveal melanomas, 276 were class 1 and 170 were class 2."],
  "p140-gep-spread": [gep, "distant-metastasis", "spread", "With median follow-up of 17.4 months, investigators detected metastases in 3 of 276 patients with class 1 uveal melanoma and 44 of 170 with class 2."],
  "p140-gep-discord": [paired, assay, "paired", "Gene expression class and chromosome 3 status disagreed in 54 of 260 uveal melanomas."],
  "p140-gep-discord-spread": [paired, "distant-metastasis", "discord", "Among discordant uveal melanomas, metastases occurred in 43.8% with class 2 and disomy 3 and 2.6% with class 1 and monosomy 3."],
  "p140-gep-deaths": [{ extra: eye, situation: gep.situation }, "disease-specific-survival", "deaths", "Metastatic disease accounted for 28 of the 34 deaths in the uveal melanoma cohort."],

  "p140-prkd-hotspot": [prkd, assay, "pooled", "Investigators found PRKD1 p.Glu710Asp in 43 of 59 polymorphous low-grade adenocarcinomas of the salivary glands."],
  "p140-prkd-t": [prkd, assay, "variant", "In the validation series of polymorphous low-grade adenocarcinomas, 41.5% carried PRKD1 c.2130A>T."],
  "p140-prkd-c": [prkd, assay, "variant", "In the validation series of polymorphous low-grade adenocarcinomas, 30.2% carried PRKD1 c.2130A>C."],
  "p140-prkd-panel": [prkd, assay, "panel", "In the mixed salivary gland tumour series, 8 of 12 polymorphous low-grade adenocarcinomas carried PRKD1 p.Glu710Asp."],

  "p140-teb-01-pr": [teb, "objective-response", "early", "The review reported partial responses to tebentafusp in 2 of 14 evaluable patients with metastatic uveal melanoma in IMCgp100-01."],
  "p140-teb-102-pr": [teb, "objective-response", "early", "The review reported partial responses to tebentafusp in 3 of 17 patients with metastatic uveal melanoma in the phase I part of IMCgp100-102."],
  "p140-teb-01-os": [teb, "overall-survival", "review", "The review reported one-year overall survival of 73% (95% CI 38–91%) with tebentafusp in the IMCgp100-01 uveal melanoma cohort."],
  "p140-teb-102-os": [teb, "overall-survival", "review", "The review reported one-year overall survival of 74% (95% CI 48–88%) with tebentafusp in the phase I part of IMCgp100-102."],
  "p140-teb-01-median": [teb, "overall-survival", "review", "The review reported that the IMCgp100-01 uveal melanoma cohort had not reached median overall survival after 16 months of follow-up."],
  "p140-teb-102-median": [teb, "overall-survival", "review", "The review reported that the IMCgp100-102 phase I cohort had not reached median overall survival after 16 months of follow-up."],

  "p140-sts-orr": [sts, "objective-response", "threshold", "In SARC028, 7 of 40 evaluable patients with advanced soft tissue sarcoma had a confirmed response to pembrolizumab (18%, 95% CI 7–33%)."],
  "p140-bs-orr": [bs, "objective-response", "threshold", "In SARC028, 2 of 40 evaluable patients with advanced bone sarcoma had a partial response to pembrolizumab and none had a complete response."],
  "p140-sts-pfs": [sts, "progression-free-survival", "pfs", "In SARC028, median progression-free survival from starting pembrolizumab was 18 weeks (95% CI 8–21) for advanced soft tissue sarcoma."],
  "p140-bs-pfs": [bs, "progression-free-survival", "pfs", "In SARC028, median progression-free survival from starting pembrolizumab was 8 weeks (95% CI 7–9) for advanced bone sarcoma."],
  "p140-sts-pfr": [sts, "progression-free-survival", "historical", "In SARC028, estimated progression-free survival at 12 weeks was 55% (95% CI 40–70%) for advanced soft tissue sarcoma on pembrolizumab."],
  "p140-sts-os": [sts, "overall-survival", "survival", "In SARC028, median overall survival was 49 weeks (95% CI 34–73) for patients with advanced soft tissue sarcoma given pembrolizumab."],
  "p140-bs-os": [bs, "overall-survival", "survival", "In SARC028, median overall survival was 52 weeks (95% CI 40–72) for patients with advanced bone sarcoma given pembrolizumab."],
  "p140-sts-stop": [sts, "treatment-discontinuation", "stop", "In SARC028, 3 of 42 patients treated for soft tissue sarcoma stopped pembrolizumab because of toxicity."],
  "p140-bs-stop": [bs, "treatment-discontinuation", "stop", "In SARC028, 6 of 42 patients treated for bone sarcoma stopped pembrolizumab because of toxicity."],
  "p140-sts-sae": [sts, "adverse-event", "serious", "In SARC028, investigators reported serious adverse events related to pembrolizumab in 4 of 42 patients with soft tissue sarcoma."],
  "p140-bs-sae": [bs, "adverse-event", "serious", "In SARC028, investigators reported serious adverse events related to pembrolizumab in 5 of 42 patients with bone sarcoma."],
};

// Keep the four response categories in table order. The prose on synovial sarcoma
// describes a short-lived partial response that the Discussion omits from its summary.
const histologies: Record<string, string> = {
  "p140-ups": "undifferentiated-pleomorphic-sarcoma", "p140-lps": "liposarcoma",
  "p140-ss": "synovial-sarcoma", "p140-lms": "leiomyosarcoma",
  "p140-cs": "chondrosarcoma", "p140-ewing": "ewing-sarcoma", "p140-osteo": "osteosarcoma",
};
for (const row of paperResults["28988646"]) {
  if (row.kind !== "categorical-distribution" || !row.id?.startsWith("p140-") || !row.cohort) continue;
  const group = row.groups[0];
  const isSoft = row.source.tableHeader?.startsWith("Soft Tissue");
  if (!histologies[row.cohort] || !row.source.tableHeader || !group.denominator || group.counts.length !== 4) {
    throw new Error("Incomplete SARC028 response row " + row.id);
  }
  const extra = isSoft ? soft : bone;
  const situation = { cancer: histologies[row.cohort] };
  const { group: name, denominator: n, counts } = group;
  const [cr, pr, sd, pd] = counts.map(c => c.n);
  const diagnosis = name === "Ewing sarcoma" ? name : name.toLowerCase();
  extra.cohorts.push({
    id: row.cohort, n, trial: "sarc028", containedIn: isSoft ? "p140-sts-eval" : "p140-bs-eval",
    description: name + " subgroup evaluable for response to pembrolizumab.",
  });
  readings[row.id] = [
    { extra, situation, drug: "pembrolizumab" }, "objective-response", "subtype",
    `In SARC028, among ${n} evaluable patients with ${diagnosis} on pembrolizumab, ${cr} had a complete response, ${pr} a partial response, ${sd} stable disease and ${pd} progressive disease as their best response.`,
  ];
}

for (const [pmid, rows] of Object.entries(batch)) {
  for (const { id: result } of rows) {
    const r = paperResults[pmid].find(row => "id" in row && row.id === result);
    if (!r || !("endpointType" in r) || !readings[result]) throw new Error("Missing Pool 140 reading for " + result);
    const [{ extra, situation, drug, assay }, endpoint, limitation, statement] = readings[result];
    const contrast = { intervention: drug ? [drug] : [], comparator: [], assay };
    const id = result + "-claim";
    const prognosis = endpoint === "distant-metastasis";
    extra.bindings.push({ result, population: situation, endpoint, comparatorKind: "none", ...contrast });
    extra.claims.push({
      id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: "timeOrigin" in r ? r.timeOrigin : undefined },
      kind: prognosis ? "prognosis" : r.endpointType === "safety" ? "safety" : "rate",
      evidence: [{
        result, direction: "supports",
        inference: prognosis ? "prognostic-association" : drug ? "single-arm" : "rate-description",
      }],
    });
    extra.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
      statement: "There was no concurrent treatment control group. " + limits[limitation],
    });
  }
}

export function appendPool140(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
