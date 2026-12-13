import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import batch from "../paper-results-fulltext-pool135-thoracic-gynae-2026-12.json";

// Europe PMC fullTextXML, SHA-256 of the JATS responses before parsing.
// PMC3466113 d0cd8593c26baf9362bde9cbc3673870d5f16678c7da34305aed4c1be7576658
// PMC4231481 54c907512443364f488f46462a848d49ea31c010a8c530d11c2a08df6a13218a
// PMC3704730 f8ab3129b799be529f38179462bc801349af101a26ab13cacadda23b3d97f3d9
// PMC6718426 ed9ca42fb97c36819cd1b85b9bbeeb7f88478325de462c47607ffd345cf34c76

export function supplementPool135(byPmid: Record<string, unknown[]>) {
  for (const [pmid, rows] of Object.entries(batch)) {
    if (byPmid[pmid]) throw new Error("Pool 135 expected an unread paper for PMID " + pmid);
    byPmid[pmid] = rows;
  }
}

const additions: Record<string, SliceAddition> = {};

type Reading = [statement: string, limitation: string, outcome?: Endpoint];
function study(pmid: keyof typeof batch, slice: string, situation: Situation, cohorts: SliceAddition["cohorts"],
  readings: Record<string, Reading>) {
  const extra: SliceAddition = additions[slice] ??= { cohorts: [], claims: [], bindings: [], defeaters: [] };
  extra.cohorts.push(...cohorts);
  for (const row of batch[pmid]) {
    const result = row.id;
    const id = result + "-claim";
    const [statement, limit, outcome] = readings[result];
    const association = row.groupBasis === "measured-characteristic";
    // Pools 96 and 123 group tissue profiles under treatment-received. The
    // assay identifies the tissue measurement. No drug exposure is inferred.
    const endpoint = outcome ?? "treatment-received";
    const contrast = {
      intervention: association ? [{ kind: "observation" as const, id: "serous-like-cluster" }] : [],
      comparator: association ? [{ kind: "observation" as const, id: "endometrioid-clusters" }] : [],
      ...(outcome ? { regimen: row.population } : { assay: row.population + ", " + row.endpoint }),
    };
    extra.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: association ? "active" : "none" });
    extra.claims.push({
      id, statement, situation, ...contrast, kind: association ? "prognosis" : "rate", outcome: { endpoint },
      evidence: [{ result, direction: "supports", inference: association ? "prognostic-association" : "rate-description" }],
    });
    extra.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
      statement: "There was no control group for treatment effects. " + limit,
    });
  }
}

const followUp = "Follow-up varied between patients. The proportion alive at last contact cannot estimate survival at a fixed time.";
const driver = "The authors counted only mutations they classified as drivers. Other variants in the same gene were excluded from this analysis.";
const cluster = "The researchers grouped tumours by their DNA copy numbers. Histology alone cannot establish the molecular group of an individual tumour.";
const profiling = "The researchers excluded suspected metastases from other organs. The proportion applies to profiled primary tumours and may differ in an unselected series.";
const grade = "These are separate groups of tumours at different grades. They cannot show how mutations changed in an individual tumour over time.";

study("22960745", "nsclc-early-local", { cancer: "lung-squamous-cell-carcinoma" }, [
  { id: "p135-sq", n: 178, description: "TCGA lung squamous cell carcinomas, stages I to IV, sampled before treatment." },
], {
  "p135-sq-alive": ["At last follow-up, 60% of patients in the TCGA lung squamous cell carcinoma cohort were alive.", followUp, "overall-survival"],
  "p135-sq-stress": ["In the TCGA lung squamous cohort, 34% of tumours had an alteration in NFE2L2, KEAP1 or CUL3.",
    "The combined percentage includes several genes and types of alteration. It cannot give the frequency of a particular mutation."],
  "p135-sq-differentiation": ["In the TCGA lung squamous cohort, 44% of tumours had an alteration in a gene involved in squamous differentiation.",
    "The analysis grouped changes in gene expression with mutations and copy number changes. Their effects can differ."],
  "p135-sq-broad": ["The broad screen found a mutation in at least one of the protein families examined in 171 of 178 lung squamous tumours.",
    "A mutation in a screened family may have little functional effect. This count cannot identify patients likely to benefit from a drug."],
  "p135-sq-candidate": ["Under the study’s criteria, 64% of lung squamous tumours had an alteration in a potentially targetable gene.",
    "The criteria included drugs still being studied. The analysis cannot show whether treating any of these alterations improves outcomes."],
  "p135-sq-pathway": ["After expression checks, 69% of lung squamous tumours had an alteration in the PI3K/AKT, RTK or RAS pathways.",
    "Expression of an altered gene cannot establish whether the tumour depends on that pathway."],
});

study("25079552", "nsclc-resected", { cancer: "lung-adenocarcinoma" }, [
  { id: "p135-ad", n: 230, description: "TCGA resected lung adenocarcinomas with matched normal material, sampled before treatment." },
], {
  "p135-ad-alive": ["At last follow-up, 163 of 230 patients with lung adenocarcinoma were alive.", followUp, "overall-survival"],
  "p135-ad-driver": ["The initial analysis identified known activating driver mutations in 143 of 230 lung adenocarcinomas.",
    "The initial definition excluded DNA amplification and variants whose significance was unknown."],
  "p135-ad-kras": ["The researchers counted KRAS driver mutations in 74 of 230 lung adenocarcinomas.", driver],
  "p135-ad-egfr": ["The researchers counted EGFR driver mutations in 26 of 230 lung adenocarcinomas.", driver],
  "p135-ad-braf": ["The researchers counted BRAF driver mutations in 16 of 230 lung adenocarcinomas.", driver],
  "p135-ad-expanded": ["The expanded analysis identified possible RTK/RAS/RAF pathway drivers in 76% of lung adenocarcinomas.",
    "The expanded analysis included candidate drivers in the same series. It cannot establish that a matched drug would work."],
});

study("23636398", "gynae-endometrial-cervical", { cancer: "endometrial" }, [
  { id: "p135-ec", n: 373, description: "TCGA endometrial carcinomas with matched germline DNA." },
  { id: "p135-ec-copy", n: 363, containedIn: "p135-ec", description: "Tumours with copy number analysis. The paper does not give a separate survival test denominator in the text." },
  { id: "p135-ec-serous", n: 53, containedIn: "p135-ec-copy", description: "Serous carcinomas in the copy number analysis." },
  { id: "p135-ec-mixed", n: 13, containedIn: "p135-ec-copy", description: "Mixed histology carcinomas in the copy number analysis." },
  { id: "p135-ec-endometrioid", n: 289, containedIn: "p135-ec-copy", description: "Endometrioid carcinomas in the copy number analysis." },
  { id: "p135-ec-exome", n: 248, containedIn: "p135-ec", overlapsWith: ["p135-ec-copy"], description: "Paired tumour and normal exomes used for integrated classification." },
], {
  "p135-ec-recurred": ["During follow-up, 21% of patients in the TCGA endometrial cancer cohort had a recurrence.",
    "Observation times varied widely. This proportion cannot estimate recurrence risk at a fixed time after surgery.", "clinical-progression"],
  "p135-ec-died": ["During follow-up, 11% of patients in the TCGA endometrial cancer cohort died.",
    "Follow-up varied and the report does not attribute these deaths to a specific cause.", "overall-survival"],
  "p135-ec-serous": ["The serous-like cluster included 50 of 53 serous endometrial tumours.", cluster],
  "p135-ec-mixed": ["The serous-like cluster included 8 of 13 mixed histology endometrial tumours.", cluster],
  "p135-ec-endometrioid": ["The serous-like cluster included 36 of 289 endometrioid tumours tested for copy number changes.", cluster],
  "p135-ec-pfs": ["Progression-free survival was shorter in the serous-like cluster than in the endometrioid clusters (log-rank P = 0.003).",
    "The comparison groups differed in tumour characteristics. The test does not quantify the size of the survival difference or isolate treatment effects.", "progression-free-survival"],
  "p135-ec-ultra": ["Among 248 endometrial tumours with paired exomes, 17 were ultramutated and carried POLE exonuclease domain mutations.",
    "Only the subset with paired exomes contributed. A POLE variant outside the studied domain cannot establish the same classification."],
});

study("31477716", "ovarian-maintenance", { cancer: "ovarian" }, [
  { id: "p135-moc", n: 255, description: "Primary mucinous ovarian carcinomas after pathology and clinical review." },
  { id: "p135-moc-profile", containedIn: "p135-moc", description: "Profiled primary carcinomas. Sequencing and copy number assays used different subsets." },
  { id: "p135-moc-one", n: 87, containedIn: "p135-moc-profile", description: "Grade 1 mucinous ovarian carcinomas in the mutation analysis." },
  { id: "p135-moc-two", n: 79, containedIn: "p135-moc-profile", description: "Grade 2 mucinous ovarian carcinomas in the mutation analysis." },
  { id: "p135-moc-three", n: 24, containedIn: "p135-moc-profile", description: "Grade 3 mucinous ovarian carcinomas in the mutation analysis." },
], {
  "p135-moc-cdkn2a": ["The study found CDKN2A copy number loss or mutation in 76% of profiled mucinous ovarian carcinomas.",
    "This combines two types of alteration. The authors also observed loss of this gene in noninvasive tumours."],
  "p135-moc-kras": ["The study found KRAS mutations in 64% of profiled mucinous ovarian carcinomas.", profiling],
  "p135-moc-tp53": ["The study found TP53 mutations in 64% of profiled mucinous ovarian carcinomas.", profiling],
  "p135-moc-erbb2": ["The study found ERBB2 amplification in 26% of profiled mucinous ovarian carcinomas.",
    "Gene amplification alone cannot establish protein expression or predict response to a particular therapy."],
  "p135-moc-one": ["A KRAS, BRAF or CDKN2A mutation was present in 83 of 87 grade 1 mucinous ovarian carcinomas.", grade],
  "p135-moc-two": ["A KRAS, BRAF or CDKN2A mutation was present in 70 of 79 grade 2 mucinous ovarian carcinomas.", grade],
  "p135-moc-three": ["A KRAS, BRAF or CDKN2A mutation was present in 20 of 24 grade 3 mucinous ovarian carcinomas.", grade],
});

export function appendPool135(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
