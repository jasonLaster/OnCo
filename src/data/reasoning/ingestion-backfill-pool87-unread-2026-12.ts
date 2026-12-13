import raw from "../paper-results-fulltext-pool87-unread-2026-12.json";
import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the responses before parsing.
// PMC3730732 796595c82d068acf9f65ce1b0493530c7d9707092ed45f4e6ff89f6d08815bf0
// PMC9475246 86572b3282cfdbb5108d90a5a370fc17bc4afd5e7d99f93f299a3218889ae0fc
// PMC5604935 2e722d00ca9873c90ca606969a9d8f65d747fb8dff1d3417943051bd5b08a689
// PMC7408501 d508d5d2b0d541476fedf218da59d1f2a23b5102a24f28ba626bfce020e91466

const limits = {
  remission: "Remission requires both clear imaging and age-normal AFP. This end-of-therapy surrogate does not establish durable survival.",
  response: "The preoperative assessment combined shrinkage with an AFP decline. It excluded a child who underwent primary hepatectomy.",
  surgery: "Resectability depended on chemotherapy response and access to liver transplantation. Removing the primary tumour need not remove all metastases.",
  delivery: "Postoperative treatment records were missing for some children. Incomplete documentation cannot establish omission of therapy.",
  selected: "These small groups can overlap. Disease extent, response and operability determined which children reached each treatment step.",
  met: "The Results give the operative counts. Table 3 prints a different percentage for this same subgroup.",
  afp: "This exploratory subgroup excludes children with low AFP. The printed percentage is inconsistent with the reported counts.",
  clock: "The article does not specify the survival time origin. Small overlapping subgroups and the limited follow-up of some survivors constrain interpretation.",
  acute: "The regimen included several chemotherapy drugs and surgery. A complication during treatment cannot by itself identify the responsible component.",
  hearing: "The investigators used the Brock hearing scale. Follow-up measurements were incomplete and young children require longer surveillance.",
  cycle: "The denominator counts chemotherapy cycles. A child could contribute several cycles, so the frequency cannot be read as a patient risk.",
  cycleConflict: "The printed cycle count is smaller than the number of affected children. This apparent inconsistency prevents reliable interpretation of the cycle rate.",
  grades: "A child could contribute to several grades across cycles. The additional preoperative and postoperative groups were selected by resectability.",
  eligibility: "Insufficient tissue, revised pathology, withdrawal and deaths before treatment excluded some patients from the outcome analysis.",
  recommend: "The board could recommend several agents per patient. A recommendation does not establish that a drug was taken.",
  uptake: "Following the recommendations was a choice made after enrolment. Differences in ability to start treatment can affect survival.",
  pclock: "The clinical analysis excluded early losses and some diagnoses were later revised. The article does not give an explicit survival time origin.",
  genes: "Exploratory associations in small genomic groups can reflect co-occurring alterations. They do not show which therapy works better.",
  joint: "The pooled analysis combines two cohorts. The three displayed genotype groups do not account for the entire stated analysis population.",
  external: "The validation cohort included midline tumours outside the pons. Tumour location may contribute to survival differences.",
  mri: "The comparison requires paired scans. Volume change by genotype cannot establish a genotype-specific benefit of radiotherapy.",
  plasma: "Plasma collection was incomplete. An undetectable tumour signal may reflect limited shedding or assay sensitivity.",
  post: "The threshold was selected from observed changes. A post-treatment decline requires surviving to repeat sampling.",
  biopsy: "Surgical symptoms could predate biopsy. The repeat-biopsy group was particularly small and selected.",
  meds: "Only those starting the recommended regimens contributed medication toxicity data. The study excluded routine radiotherapy toxicity.",
  serious: "Both serious events affected the same patient and resolved with treatment. They cannot be summed as separate affected patients.",
  recruit: "Recruitment used an estimated denominator and varied markedly between practices.",
  referral: "The endpoint includes later referrals after surveillance. It measures use of colposcopy without establishing how much disease would progress.",
  age: "Age eligibility for vaccination does not identify who was vaccinated. These comparisons within age strata do not test an interaction.",
  cin: "The first screening round measures detected lesions. Verification was incomplete and the study cannot establish the subsequent rate of invasive disease.",
  qc: "The additional reading was prompted by the low high-grade cytology rate. The primary analysis retained the original reading.",
  history: "The historical population included indications for referral that the pilot excluded. The comparison concerns initial referrals only.",
  test: "A screening signal alone does not confirm cervical disease. The participating clinics served a previously well-screened population.",
  reflex: "This analysis conditions on infection with other high-risk types. Immediate referral can differ from referral after surveillance.",
  ppv: "Only referred women contribute. Missing histology counted as no detected disease and the predictive value depends on underlying prevalence.",
  verify: "Attendance for verification was low. The additional cases were excluded from the main screen-positive analysis.",
  safety: "These safety reports cover limited follow-up. They cannot establish longer-term safety or protection against cancer.",
  consistent: "The two estimates agreed in direction. The publication does not provide a formal interaction test for the difference between them.",
  diagnosis: "The trial tested an invitation. Diagnosis required a coded record and more testing can increase ascertainment without changing mortality.",
  segment: "The stricter length criterion was a sensitivity analysis. Short segments were eligible in the main analysis.",
  weighted: "The intervention rate weights the initial and subsequent follow-up periods differently. A simple division of events by person-time need not reproduce it.",
  stage: "Very few cancers occurred. The observed distribution of stage at diagnosis cannot establish a survival advantage.",
  self: "Actual uptake depended on interest and eligibility. The comparison protected by randomisation was the offer of testing.",
  capacity: "Repeat invitations depended on local capacity and attendance. Persistent uncertainty reflects both the assay and the testing pathway.",
  offer: "Participants were invited by letter and screened again by telephone. Uptake in other primary care settings may differ.",
  scope: "Confirmation depended on a positive test followed by endoscopy. These data cannot estimate sensitivity among people who tested negative.",
  curative: "Treatment with curative intent after detection does not establish that recurrence or death was prevented.",
  small: "The denominator is restricted to the few cancer cases detected in usual care. This crude count cannot estimate survival for either trial arm.",
  survey: "Ratings came from respondents who successfully swallowed the device. They exclude people unable or unwilling to complete it.",
  phone: "Nurses collected events shortly after the procedure. Complications of subsequent endoscopy were outside this assessment.",
  severity: "The table uses participants with reported events as denominators. Nurses rated severity separately from regulatory seriousness. These are not CTCAE grades.",
};

type Design = "single" | "trial" | "historic" | "choice" | "marker" | "paired";
const additions: Record<string, SliceAddition> = {};

// Screening results follow the first qualifying event convention of NHS-Galleri.
// The event is detection during the round. No survival probability is inferred.
// Keep the exact endpoint and denominator in the regimen for these broad families.
type Row = { id: string; endpoint: string; population: string; cohort: string };
const byPaper: Record<string, Row[]> = raw;
const records = new Map(Object.values(byPaper).flat().map(row => [row.id, row] as const));

function contrast(prefix: string, key: string, design: Design, cohort: string): [string, string?] {
  if (prefix === "s") return ["siopel-4-chemotherapy-and-surgery"];
  if (prefix === "p") {
    if (design === "choice") return ["recommendations-followed", "recommendations-not-followed"];
    if (design === "paired") return ["after-radiotherapy", "before-radiotherapy"];
    if (design === "marker") {
      if (key.startsWith("baseline")) return ["ctdna-undetectable", "ctdna-detectable"];
      if (key.startsWith("decline")) return ["ctdna-decline", "no-ctdna-decline"];
      if (key === "joint") return ["combined-tp53-and-10q-alterations", "other-genotypes"];
      if (key === "tp53-loss" || key.startsWith("loss")) return ["loss-of-10q", "retention-of-10q"];
      if (key === "pdgfra" || key === "pten") return [key + "-altered", key + "-wild-type"];
      return ["tp53-mutant", "tp53-wild-type"];
    }
    return ["pnoc003-biopsy-and-molecular-review"];
  }
  if (prefix === "b") {
    if (design === "trial") return ["cytosponge-tff3-offer", "usual-reflux-care"];
    if (cohort === "p87-b-cancer") return ["usual-reflux-care"];
    if (cohort === "p87-b-no") return ["invited-without-cytosponge"];
    return ["cytosponge-tff3-offer"];
  }
  if (design === "trial") {
    if (key.startsWith("triage-") || key === "referral-triage" || key === "deaths") return ["hpv-cytology-triage", "hpv-dual-stain-triage"];
    if (key === "communication") return ["cytology-screening", "hpv-cytology-triage"];
    return ["cytology-screening", "primary-hpv-screening"];
  }
  const arm = cohort.startsWith("p87-c-lbc") || cohort === "p87-c-low" ? "cytology-screening" :
    cohort.startsWith("p87-c-reflex") ? "hpv-cytology-triage" :
    cohort.startsWith("p87-c-dual") ? "hpv-dual-stain-triage" :
    cohort === "p87-c-hpv" ? "primary-hpv-screening" : "compass-screening";
  return design === "historic" ? [arm, "historical-victoria-referrals"] : [arm];
}

function study(name: string, situation: Situation, prefix: string, cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  additions[name] = data;
  const strategy = (id: string) => ({ kind: "strategy" as const, id });
  return (key: string, endpoint: Endpoint, design: Design, limit: keyof typeof limits, statement: string,
    notes: ("analysis" | "subgroup")[] = []) => {
    const result = "p87-" + prefix + "-" + key;
    const id = result + "-claim";
    const row = records.get(result);
    if (!row) throw new Error("Missing full-text result " + result);
    const [arm, reference] = contrast(prefix, key, design, row.cohort);
    const regimen = row.population + ", " + row.endpoint;
    const intervention = [strategy(arm)];
    const comparator = reference ? [strategy(reference)] : [];
    const comparison = { intervention, comparator, regimen };
    const inference: EvidenceLine["inference"] = design === "trial" ? "randomized-comparison" :
      design === "historic" ? "cross-trial" : design === "marker" ? "prognostic-association" :
      design === "choice" ? "observational-comparison" : design === "paired" ? "rate-description" : "single-arm";
    const applicability = Object.fromEntries(notes.map(note => [note, limits[limit]]));
    data.bindings.push({ result, population: situation, endpoint, ...comparison, comparatorKind: reference ? "active" : "none" });
    data.claims.push({
      id, statement, situation, ...comparison, outcome: { endpoint },
      kind: endpoint === "adverse-event" ? "safety" : design === "marker" ? "prognosis" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    const target = { claim: id };
    const basis = { result };
    data.defeaters.push({ id: id + "-limit", target, basis, kind: "undercutting", status: "residual", statement: limits[limit] });
    if (design !== "trial") {
      data.defeaters.push({
        id: id + "-no-control", target, basis, kind: "undercutting", status: "open",
        statement: design === "single" ? "This estimate uses one group alone. Without a comparison group it cannot establish a causal effect." :
          "There was no randomised control for this comparison. The association cannot establish a treatment effect.",
      });
    }
  };
}

const siopel = study("hcc-treatment", { cancer: "hepatoblastoma" }, "s", [
  { id: "p87-s-all", description: "SIOPEL-4, children with high-risk hepatoblastoma confirmed by pathology", n: 62, trial: "siopel-4" },
  { id: "p87-s-response", description: "SIOPEL-4, evaluable for preoperative chemotherapy", n: 61, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-met", description: "SIOPEL-4, lung metastases at diagnosis", n: 39, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-iv", description: "SIOPEL-4, PRETEXT IV at diagnosis", n: 16, containedIn: "p87-s-all", trial: "siopel-4", overlapsWith: ["p87-s-met"] },
  { id: "p87-s-local", description: "SIOPEL-4, PRETEXT IV without metastases at diagnosis", n: 9, containedIn: "p87-s-iv", trial: "siopel-4" },
  { id: "p87-s-afp", description: "SIOPEL-4, metastatic disease with AFP above 100 μg/L", n: 37, containedIn: "p87-s-met", trial: "siopel-4" },
  { id: "p87-s-lcr", description: "SIOPEL-4, complete response of lung metastases", n: 20, containedIn: "p87-s-met", trial: "siopel-4" },
  { id: "p87-s-lpr", description: "SIOPEL-4, partial response of lung metastases", n: 18, containedIn: "p87-s-met", trial: "siopel-4" },
  { id: "p87-s-lungop", description: "SIOPEL-4, metastasectomy after partial lung response", n: 7, containedIn: "p87-s-lpr", trial: "siopel-4" },
  { id: "p87-s-lungno", description: "SIOPEL-4, residual lung lesions after partial response and no metastasectomy", n: 6, containedIn: "p87-s-lpr", trial: "siopel-4" },
  { id: "p87-s-liver", description: "SIOPEL-4, complete macroscopic primary resection", n: 53, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-partial", description: "SIOPEL-4, partial hepatectomy", n: 37, containedIn: "p87-s-liver", trial: "siopel-4" },
  { id: "p87-s-micro", description: "SIOPEL-4, microscopic residual disease after partial hepatectomy", n: 5, containedIn: "p87-s-partial", trial: "siopel-4" },
  { id: "p87-s-tx", description: "SIOPEL-4, liver transplantation", n: 16, containedIn: "p87-s-liver", trial: "siopel-4" },
  { id: "p87-s-txmet", description: "SIOPEL-4, transplant recipients with initial metastases", n: 7, containedIn: "p87-s-tx", trial: "siopel-4", overlapsWith: ["p87-s-met"] },
  { id: "p87-s-removed", description: "SIOPEL-4, complete macroscopic resection at all sites", n: 46, containedIn: "p87-s-liver", trial: "siopel-4" },
  { id: "p87-s-relapse", description: "SIOPEL-4, children with a relapse", n: 5, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-dead", description: "SIOPEL-4, children who died", n: 12, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-a2", description: "SIOPEL-4, children given the second preoperative cycle", n: 61, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-a3", description: "SIOPEL-4, children given the third preoperative cycle", n: 59, containedIn: "p87-s-a2", trial: "siopel-4" },
  { id: "p87-s-b", description: "SIOPEL-4, additional preoperative chemotherapy", n: 13, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-c", description: "SIOPEL-4, postoperative chemotherapy documented", n: 37, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-hear", description: "SIOPEL-4, children given at least two preoperative cycles for hearing follow-up", n: 61, containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-ivremoved", description: "SIOPEL-4, PRETEXT IV with complete resection", n: 12, containedIn: "p87-s-iv", trial: "siopel-4" },
  { id: "p87-s-cycles-a", description: "SIOPEL-4, 182 initial preoperative cycles given to the eligible children", containedIn: "p87-s-all", trial: "siopel-4" },
  { id: "p87-s-pulmonary", description: "SIOPEL-4, failure to reach remission because of pulmonary disease", n: 6, containedIn: "p87-s-met", trial: "siopel-4" },
]);

const pnoc = study("glioblastoma-mgmt", { cancer: "dipg-dmg" }, "p", [
  { id: "p87-p-all", description: "PNOC003, enrolled with imaging consistent with diffuse intrinsic pontine glioma", n: 38, trial: "pnoc003" },
  { id: "p87-p-biopsy", description: "PNOC003, patients who underwent biopsy", n: 37, containedIn: "p87-p-all", trial: "pnoc003" },
  { id: "p87-p-review", description: "PNOC003, patients included in the clinical outcome analysis", n: 28, containedIn: "p87-p-biopsy", trial: "pnoc003" },
  { id: "p87-p-treated", description: "PNOC003, patients starting the recommended therapy", n: 19, containedIn: "p87-p-review", trial: "pnoc003" },
  { id: "p87-p-repeat", description: "PNOC003, repeat biopsy at progression", n: 2, containedIn: "p87-p-biopsy", trial: "pnoc003" },
  { id: "p87-p-wgs", description: "PNOC003, H3K27-altered disease with genomic profiling", n: 30, containedIn: "p87-p-biopsy", trial: "pnoc003", overlapsWith: ["p87-p-review"] },
  { id: "p87-p-os", description: "PNOC003, H3K27-altered tumours with survival data", n: 28, containedIn: "p87-p-wgs", trial: "pnoc003" },
  { id: "p87-p-mri", description: "PNOC003, H3K27-altered disease with paired MRI scans", n: 25, containedIn: "p87-p-wgs", trial: "pnoc003" },
  { id: "p87-p-plasma", description: "PNOC003, baseline plasma samples", n: 25, containedIn: "p87-p-all", trial: "pnoc003" },
  { id: "p87-p-serial", description: "PNOC003, longitudinal plasma sampling", n: 21, containedIn: "p87-p-all", trial: "pnoc003" },
  { id: "p87-p-positive", description: "PNOC003, detectable mutant ctDNA at baseline", n: 15, containedIn: "p87-p-plasma", trial: "pnoc003" },
  { id: "p87-p-cbtn", description: "PNOC003, external CBTN cohort with H3K27M-mutant midline glioma", n: 22 },
  { id: "p87-p-combined", description: "PNOC003, joint survival analysis with the external CBTN cohort", n: 49, overlapsWith: ["p87-p-wgs", "p87-p-cbtn"] },
  { id: "p87-p-tp53", description: "PNOC003, TP53-mutant H3K27-altered midline gliomas in the survival analysis", containedIn: "p87-p-combined" },
]);

const compass = study("gynae-endometrial-cervical", { cancer: "cervical" }, "c", [
  { id: "p87-c-all", description: "Compass pilot, women analysed in the first cervical screening round in Victoria", n: 4995, trial: "compass-cervical-hpv-screening", containedIn: "p87-c-sites" },
  { id: "p87-c-young", description: "Compass pilot, age-eligible for HPV vaccination", n: 1078, containedIn: "p87-c-all", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-older", description: "Compass pilot, age-ineligible for HPV vaccination", n: 3917, containedIn: "p87-c-all", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-lbc", description: "Compass pilot, cytology screening", n: 995, containedIn: "p87-c-all", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-hpv", description: "Compass pilot, both HPV screening arms", containedIn: "p87-c-all", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex", description: "Compass pilot, HPV screening with cytology triage", n: 1992, containedIn: "p87-c-hpv", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual", description: "Compass pilot, HPV screening with dual-stain triage", n: 2008, containedIn: "p87-c-hpv", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-low", description: "Compass pilot, low-grade cytology", containedIn: "p87-c-lbc", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex-ohr", description: "Compass pilot, other high-risk HPV with cytology triage", n: 109, containedIn: "p87-c-reflex", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual-ohr", description: "Compass pilot, other high-risk HPV with dual-stain triage", n: 120, containedIn: "p87-c-dual", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-referred", description: "Compass pilot, women referred for colposcopy", n: 181, containedIn: "p87-c-all", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-lbc-0", description: "Compass pilot, Cytology, primary screening referrals", n: 2, containedIn: "p87-c-lbc-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-lbc-1", description: "Compass pilot, Cytology, reflex triage referrals", n: 3, containedIn: "p87-c-lbc-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-lbc-2", description: "Compass pilot, Cytology, follow-up testing referrals", n: 22, containedIn: "p87-c-lbc-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-lbc-3", description: "Compass pilot, Cytology, all referrals", n: 27, containedIn: "p87-c-lbc", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex-0", description: "Compass pilot, HPV with cytology triage, primary screening referrals", n: 25, containedIn: "p87-c-reflex-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex-1", description: "Compass pilot, HPV with cytology triage, reflex triage referrals", n: 15, containedIn: "p87-c-reflex-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex-2", description: "Compass pilot, HPV with cytology triage, follow-up testing referrals", n: 35, containedIn: "p87-c-reflex-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-reflex-3", description: "Compass pilot, HPV with cytology triage, all referrals", n: 75, containedIn: "p87-c-reflex", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual-0", description: "Compass pilot, HPV with dual-stain triage, primary screening referrals", n: 23, containedIn: "p87-c-dual-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual-1", description: "Compass pilot, HPV with dual-stain triage, reflex triage referrals", n: 34, containedIn: "p87-c-dual-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual-2", description: "Compass pilot, HPV with dual-stain triage, follow-up testing referrals", n: 22, containedIn: "p87-c-dual-3", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-dual-3", description: "Compass pilot, HPV with dual-stain triage, all referrals", n: 79, containedIn: "p87-c-dual", trial: "compass-cervical-hpv-screening" },
  { id: "p87-c-sites", description: "Compass pilot, estimated population presenting for cervical screening at the participating centres.", trial: "compass-cervical-hpv-screening" },
]);

const best = study("oesophageal-treatment", { cancer: "esophageal" }, "b", [
  { id: "p87-b-all", description: "BEST3 (ISRCTN68382401), participants analysed in English primary care after exclusions", n: 13222 },
  { id: "p87-b-cluster", description: "BEST3, cluster randomisation", n: 7839, containedIn: "p87-b-all" },
  { id: "p87-b-individual", description: "BEST3, individual randomisation", n: 5383, containedIn: "p87-b-all" },
  { id: "p87-b-offer", description: "BEST3, offered Cytosponge-TFF3", n: 6834, containedIn: "p87-b-all" },
  { id: "p87-b-usual", description: "BEST3, usual care", n: 6388, containedIn: "p87-b-all" },
  { id: "p87-b-interest", description: "BEST3, interested respondents", n: 2679, containedIn: "p87-b-offer" },
  { id: "p87-b-procedure", description: "BEST3, underwent the procedure", n: 1750, containedIn: "p87-b-interest" },
  { id: "p87-b-no", description: "BEST3, did not undergo the procedure", n: 5084, containedIn: "p87-b-offer" },
  { id: "p87-b-swallow", description: "BEST3, successful swallow", n: 1654, containedIn: "p87-b-procedure" },
  { id: "p87-b-equivocal", description: "BEST3, initial low-confidence negative or equivocal test", n: 311, containedIn: "p87-b-swallow" },
  { id: "p87-b-repeat", description: "BEST3, attended repeat testing", n: 202, containedIn: "p87-b-equivocal" },
  { id: "p87-b-second", description: "BEST3, successfully swallowed the device again", n: 190, containedIn: "p87-b-repeat" },
  { id: "p87-b-scope", description: "BEST3, positive test followed by confirmatory endoscopy", n: 221, containedIn: "p87-b-swallow" },
  { id: "p87-b-barrett", description: "BEST3, Barrett’s oesophagus detected after testing", n: 127, containedIn: "p87-b-scope" },
  { id: "p87-b-negative", description: "BEST3, endoscopy without Barrett’s oesophagus, dysplasia or cancer", n: 90, containedIn: "p87-b-scope" },
  { id: "p87-b-early", description: "BEST3, dysplasia or early cancer in the invitation group", n: 9, containedIn: "p87-b-offer" },
  { id: "p87-b-detected", description: "BEST3, dysplasia or early cancer detected via testing", n: 8, containedIn: "p87-b-early" },
  { id: "p87-b-cancer", description: "BEST3, cancer diagnosed in usual care", n: 3, containedIn: "p87-b-usual" },
  { id: "p87-b-respond", description: "BEST3, participants reporting acceptability", n: 1464, containedIn: "p87-b-swallow" },
  { id: "p87-b-ae", description: "BEST3, participants reporting adverse events", n: 142, containedIn: "p87-b-swallow" },
  { id: "p87-b-ae-low", description: "BEST3, participants reporting low-severity events", n: 112, containedIn: "p87-b-ae" },
  { id: "p87-b-ae-moderate", description: "BEST3, participants reporting moderate events", n: 23, containedIn: "p87-b-ae" },
  { id: "p87-b-ae-high", description: "BEST3, participants reporting high-severity events", n: 7, containedIn: "p87-b-ae" },
]);


// PMC3730732
siopel("remission", "complete-response", "single", "remission", "At the end of SIOPEL-4, 49 of 62 children were in complete remission (79%, 95% CI 67 to 88).");
siopel("response", "objective-response", "single", "response", "Before surgery, 60 of 61 evaluable children had a partial response to chemotherapy (98%, 95% CI 91 to 100).");
siopel("resect", "local-treatment-success", "single", "surgery", "Surgeons removed all visible disease in 46 of 62 children (74%, 95% CI 62 to 84).");
siopel("primary", "local-treatment-success", "single", "surgery", "Surgeons removed the visible primary tumour in 53 of 62 children (85%).");
siopel("cycles", "treatment-received", "single", "delivery", "All four cycles were documented for 50 of 62 children (81%).");
siopel("lung-cr", "complete-response", "single", "selected", "Preoperative chemotherapy cleared visible lung lesions in 20 of 39 children with lung metastases.", ["subgroup"]);
siopel("lung-pr", "objective-response", "single", "selected", "Lung lesions responded partially in 18 of 39 children with initial metastases.", ["subgroup"]);
siopel("lung-response", "objective-response", "single", "selected", "The authors reported a lung response in 97% of children with initial lung metastases. One child lacked an evaluation.", ["subgroup"]);
siopel("met-resect", "local-treatment-success", "single", "met", "Among children with metastases, 27 of 39 had complete resection (69% in the Results).", ["subgroup"]);
siopel("met-cr", "complete-response", "single", "selected", "Among children with metastases, 29 of 39 were in complete remission at the end of therapy (74%).", ["subgroup"]);
siopel("afp-cr", "complete-response", "single", "afp", "Among children with metastatic disease and higher AFP, the authors reported continuous complete remission in 27 of 37.", ["subgroup", "analysis"]);
siopel("lcr-cr", "complete-response", "single", "selected", "Of 20 children with complete lung response, 19 reached complete remission by the end of therapy.", ["subgroup"]);
siopel("lungop-cr", "complete-response", "single", "selected", "After partial lung response and metastasectomy, four of seven children reached complete remission.", ["subgroup"]);
siopel("iv-down", "objective-response", "single", "selected", "Chemotherapy reduced liver tumour extent in 11 of 16 children initially classified as PRETEXT IV.", ["subgroup"]);
siopel("iv-resect", "local-treatment-success", "single", "selected", "With initial PRETEXT IV disease, 12 of 16 children had complete resection (75%).", ["subgroup"]);
siopel("iv-cr", "complete-response", "single", "selected", "All 12 children with PRETEXT IV tumours who had complete resection reached complete remission.", ["subgroup"]);
siopel("local-resect", "local-treatment-success", "single", "selected", "Among children with PRETEXT IV disease without metastases, eight of nine had complete resection.", ["subgroup"]);
siopel("local-cr", "complete-response", "single", "selected", "Among children with PRETEXT IV disease without metastases, eight of nine had complete remission.", ["subgroup"]);
siopel("micro", "local-treatment-failure", "single", "selected", "Five of 37 children had microscopic residual disease after partial hepatectomy. All reached complete remission and none relapsed.", ["subgroup"]);
siopel("tx-clear", "complete-response", "single", "selected", "In six of seven transplant recipients with initial metastases, chemotherapy cleared the metastases. None of the seven had pulmonary relapse.", ["subgroup"]);
siopel("lungop", "treatment-received", "single", "selected", "Seven of 18 children with a partial lung response underwent metastasectomy.", ["subgroup"]);
siopel("lungop-afp", "local-treatment-failure", "single", "selected", "After metastasectomy, three of seven children had raised AFP despite no visible tumour.", ["subgroup"]);
siopel("lpr-death", "early-death", "single", "selected", "Three of the 18 children with partial lung response died before surgery.", ["subgroup"]);
siopel("lpr-unresect", "local-treatment-failure", "single", "selected", "Lung lesions remained unresectable in two of the 18 children with a partial response.", ["subgroup"]);
siopel("relapse-death", "overall-survival", "single", "selected", "Two of five children with relapse died of cancer and three reached a second complete remission.", ["subgroup"]);
siopel("lungno-relapse", "distant-metastasis", "single", "selected", "All six children with residual lesions managed without metastasectomy reached complete remission. Lung disease returned in one.", ["subgroup"]);
siopel("persistent", "local-treatment-failure", "single", "selected", "After complete resection, three of 46 children had persistently raised AFP.", ["subgroup"]);
siopel("recurrent", "distant-metastasis", "single", "selected", "One of 46 children with complete resection developed recurrent lung lesions before therapy ended.", ["subgroup"]);
siopel("all-efs", "event-free-survival", "single", "clock", "In SIOPEL-4 (children with high-risk hepatoblastoma confirmed by pathology), estimated three-year event-free survival was 76% (95% CI 65 to 87).");
siopel("all-os", "overall-survival", "single", "clock", "In SIOPEL-4 (children with high-risk hepatoblastoma confirmed by pathology), estimated three-year overall survival was 83% (95% CI 73 to 93).");
siopel("met-efs", "event-free-survival", "single", "clock", "In SIOPEL-4 (lung metastases at diagnosis), estimated three-year event-free survival was 77% (95% CI 63 to 90).", ["subgroup"]);
siopel("met-os", "overall-survival", "single", "clock", "In SIOPEL-4 (lung metastases at diagnosis), estimated three-year overall survival was 79% (95% CI 66 to 92).", ["subgroup"]);
siopel("iv-efs", "event-free-survival", "single", "clock", "In SIOPEL-4 (PRETEXT IV at diagnosis), estimated three-year event-free survival was 73% (95% CI 51 to 96).", ["subgroup"]);
siopel("iv-os", "overall-survival", "single", "clock", "In SIOPEL-4 (PRETEXT IV at diagnosis), estimated three-year overall survival was 80% (95% CI 60 to 100).", ["subgroup"]);
siopel("local-efs", "event-free-survival", "single", "clock", "In SIOPEL-4 (PRETEXT IV without metastases at diagnosis), estimated three-year event-free survival was 75%.", ["subgroup"]);
siopel("local-os", "overall-survival", "single", "clock", "In SIOPEL-4 (PRETEXT IV without metastases at diagnosis), estimated three-year overall survival was 88%.", ["subgroup"]);
siopel("no-lung-op", "complete-response", "single", "selected", "Of 39 children with initial metastases, 25 reached complete remission without lung surgery.", ["subgroup"]);
siopel("durable", "complete-response", "single", "selected", "After a complete response in the lungs, 19 of 20 children remained in continuous complete remission.", ["subgroup"]);
siopel("stable", "objective-response", "single", "selected", "One child had stable disease with an AFP decrease of less than one log before surgery and later reached complete remission.");
siopel("disease", "complete-response", "single", "selected", "Six children were alive with evidence of disease at treatment end, three by imaging and three by slightly raised AFP.");
siopel("withdrawn", "treatment-discontinuation", "single", "selected", "Two children withdrew, one because of hearing loss.");
siopel("deaths", "early-death", "single", "selected", "Four children died during treatment, two after surgery, one from toxicity and one from tumour bleeding.");
siopel("all-deaths", "overall-survival", "single", "selected", "Twelve children died during follow-up, eight from tumour progression or relapse.");
siopel("relapses", "time-to-recurrence", "single", "selected", "Five relapses occurred 5 to 48 months after therapy ended, three locoregional, one in the lungs and one at an unknown site.");
siopel("progress", "clinical-progression", "single", "selected", "Six children had progression from residual disease.");
siopel("postop", "adverse-event", "single", "acute", "Two children died from surgical complications, one from bleeding and shock and one from a wound infection.");
siopel("fatal", "adverse-event", "single", "acute", "One child died of a fungal infection during profound neutropenia.");
siopel("sae", "adverse-event", "single", "acute", "The trial recorded 18 serious adverse events including two deaths. Hearing loss was reported as serious in five children.");
siopel("ear-stop", "adverse-event", "single", "acute", "One child withdrew after two cycles because of Brock grade 3 hearing loss.");
siopel("liver-op", "treatment-received", "single", "delivery", "Seven of 53 children with complete primary resection also underwent pulmonary metastasectomy.");
siopel("no-op", "treatment-received", "single", "delivery", "Five children had no surgery attempted because of unresectable disease, early death or withdrawal.");
siopel("iv-tx", "treatment-received", "single", "delivery", "Among children with initial PRETEXT IV disease, eight underwent liver transplantation and four had partial hepatectomy.");
siopel("iv-stable", "objective-response", "single", "selected", "Four children remained in category IV before surgery. One assessment was missing.");
siopel("iv-death", "adverse-event", "single", "acute", "One child with PRETEXT IV disease died from postoperative complications.");
siopel("reduce-second", "adverse-event", "single", "acute", "Prior blood toxicity led to dose reduction in 4 of 61 second cycles.");
siopel("reduce-third", "adverse-event", "single", "acute", "Prior blood toxicity led to dose reduction in 7 of 59 third cycles.");
siopel("reduce-postoperative", "adverse-event", "single", "acute", "Prior blood toxicity led to dose reduction in 8 of 37 postoperative cycles.");
siopel("blood", "adverse-event", "single", "acute", "Across treatment, 60 of 62 children (97%) had grade 3–4 haematological toxicity.");
siopel("febrile", "adverse-event", "single", "acute", "Across treatment, 44 of 62 children (71%) had febrile neutropenia.");
siopel("hearing-0", "adverse-event", "single", "hearing", "Investigators reported Brock grade 0 hearing status in 18 children (30% as printed).");
siopel("hearing-1", "adverse-event", "single", "hearing", "Investigators reported Brock grade 1 hearing status in 5 children (8% as printed).");
siopel("hearing-2", "adverse-event", "single", "hearing", "Investigators reported Brock grade 2 hearing status in 15 children (25% as printed).");
siopel("hearing-3", "adverse-event", "single", "hearing", "Investigators reported Brock grade 3 hearing status in 12 children (20% as printed).");
siopel("hearing-4", "adverse-event", "single", "hearing", "Investigators reported Brock grade 4 hearing status in 4 children (7% as printed).");
siopel("hearing-5", "adverse-event", "single", "hearing", "Hearing assessment was incomplete in 7 children (10% as printed).");
siopel("ae-3-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (haemoglobin) in 6 of 62 children (10%).");
siopel("ae-3-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (haemoglobin) in 8 of 182 cycles (4%).");
siopel("ae-3-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (haemoglobin) in 1 of 37 children (3%).");
siopel("ae-4-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (haemoglobin) in 27 of 62 children (44%).");
siopel("ae-4-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (haemoglobin) in 40 of 182 cycles (22%).");
siopel("ae-4-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (haemoglobin) in 3 of 13 children (23%).");
siopel("ae-4-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (haemoglobin) in 7 of 37 children (19%).");
siopel("ae-5-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (haemoglobin) in 53 of 62 children (85%).");
siopel("ae-5-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (haemoglobin) in 105 of 182 cycles (58%).");
siopel("ae-5-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (haemoglobin) in 7 of 13 children (54%).");
siopel("ae-5-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (haemoglobin) in 18 of 37 children (49%).");
siopel("ae-6-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (haemoglobin) in 11 of 62 children (18%).");
siopel("ae-6-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (haemoglobin) in 12 of 182 cycles (7%).");
siopel("ae-6-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 4 toxicity (haemoglobin) in 2 of 13 children (15%).");
siopel("ae-6-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (haemoglobin) in 6 of 37 children (16%).");
siopel("ae-8-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (neutrophils) in 2 of 62 children (3%).");
siopel("ae-8-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (neutrophils) in 3 of 182 cycles (2%).");
siopel("ae-8-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (neutrophils) in 1 of 37 children (3%).");
siopel("ae-9-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (neutrophils) in 6 of 62 children (10%).");
siopel("ae-9-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (neutrophils) in 7 of 182 cycles (4%).");
siopel("ae-9-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (neutrophils) in 2 of 37 children (5%).");
siopel("ae-10-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (neutrophils) in 20 of 62 children (32%).");
siopel("ae-10-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (neutrophils) in 27 of 182 cycles (15%).");
siopel("ae-10-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (neutrophils) in 5 of 37 children (14%).");
siopel("ae-11-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (neutrophils) in 53 of 62 children (85%).");
siopel("ae-11-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (neutrophils) in 105 of 182 cycles (58%).");
siopel("ae-11-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 4 toxicity (neutrophils) in 12 of 13 children (92%).");
siopel("ae-11-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (neutrophils) in 25 of 37 children (68%).");
siopel("ae-13-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (platelets) in 21 of 62 children (34%).");
siopel("ae-13-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (platelets) in 25 of 182 cycles (14%).");
siopel("ae-13-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (platelets) in 1 of 13 children (8%).");
siopel("ae-13-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (platelets) in 3 of 37 children (8%).");
siopel("ae-14-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (platelets) in 9 of 62 children (15%).");
siopel("ae-14-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (platelets) in 9 of 182 cycles (5%).");
siopel("ae-14-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (platelets) in 2 of 37 children (5%).");
siopel("ae-15-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (platelets) in 29 of 62 children (47%).");
siopel("ae-15-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (platelets) in 38 of 182 cycles (21%).");
siopel("ae-15-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (platelets) in 2 of 13 children (15%).");
siopel("ae-15-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (platelets) in 6 of 37 children (16%).");
siopel("ae-16-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (platelets) in 39 of 62 children (63%).");
siopel("ae-16-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (platelets) in 66 of 182 cycles (36%).");
siopel("ae-16-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 4 toxicity (platelets) in 9 of 13 children (69%).");
siopel("ae-16-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (platelets) in 19 of 37 children (51%).");
siopel("ae-18-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (febrile neutropenia) in 1 of 62 children (2%).");
siopel("ae-18-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (febrile neutropenia) in 1 of 182 cycles (1%).");
siopel("ae-18-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (febrile neutropenia) in 1 of 37 children (3%).");
siopel("ae-19-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (febrile neutropenia) in 2 of 62 children (3%).");
siopel("ae-19-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (febrile neutropenia) in 4 of 182 cycles (2%).");
siopel("ae-19-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (febrile neutropenia) in 1 of 37 children (3%).");
siopel("ae-20-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (febrile neutropenia) in 41 of 62 children (66%).");
siopel("ae-20-1", "adverse-event", "single", "cycleConflict", "During initial preoperative treatment, the table records grade 3 toxicity (febrile neutropenia) in 7 of 182 cycles (4%).");
siopel("ae-20-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (febrile neutropenia) in 8 of 13 children (62%).");
siopel("ae-20-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (febrile neutropenia) in 16 of 37 children (43%).");
siopel("ae-21-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (febrile neutropenia) in 3 of 62 children (5%).");
siopel("ae-21-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (febrile neutropenia) in 3 of 182 cycles (2%).");
siopel("ae-21-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (febrile neutropenia) in 2 of 37 children (5%).");
siopel("ae-23-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (infection (documented)) in 7 of 62 children (11%).");
siopel("ae-23-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (infection (documented)) in 8 of 182 cycles (4%).");
siopel("ae-23-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (infection (documented)) in 1 of 13 children (8%).");
siopel("ae-24-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (infection (documented)) in 17 of 62 children (27%).");
siopel("ae-24-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (infection (documented)) in 18 of 182 cycles (10%).");
siopel("ae-24-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (infection (documented)) in 2 of 13 children (15%).");
siopel("ae-24-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (infection (documented)) in 5 of 37 children (14%).");
siopel("ae-25-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (infection (documented)) in 1 of 37 children (3%).");
siopel("ae-27-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (fever) in 15 of 62 children (24%).");
siopel("ae-27-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (fever) in 19 of 182 cycles (10%).");
siopel("ae-27-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (fever) in 1 of 13 children (8%).");
siopel("ae-27-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (fever) in 3 of 37 children (8%).");
siopel("ae-28-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (fever) in 13 of 62 children (21%).");
siopel("ae-28-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (fever) in 15 of 182 cycles (8%).");
siopel("ae-28-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (fever) in 1 of 13 children (8%).");
siopel("ae-28-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (fever) in 1 of 37 children (3%).");
siopel("ae-29-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (fever) in 2 of 62 children (3%).");
siopel("ae-29-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (fever) in 3 of 182 cycles (2%).");
siopel("ae-31-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (vomiting) in 20 of 62 children (32%).");
siopel("ae-31-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (vomiting) in 21 of 182 cycles (12%).");
siopel("ae-31-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (vomiting) in 1 of 13 children (8%).");
siopel("ae-31-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (vomiting) in 3 of 37 children (8%).");
siopel("ae-32-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (vomiting) in 29 of 62 children (47%).");
siopel("ae-32-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (vomiting) in 46 of 182 cycles (25%).");
siopel("ae-32-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (vomiting) in 1 of 13 children (8%).");
siopel("ae-32-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (vomiting) in 5 of 37 children (14%).");
siopel("ae-33-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (vomiting) in 4 of 62 children (6%).");
siopel("ae-33-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (vomiting) in 4 of 182 cycles (2%).");
siopel("ae-33-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (vomiting) in 1 of 37 children (3%).");
siopel("ae-35-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (anorexia) in 11 of 62 children (18%).");
siopel("ae-35-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (anorexia) in 12 of 182 cycles (7%).");
siopel("ae-35-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (anorexia) in 2 of 13 children (15%).");
siopel("ae-35-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (anorexia) in 3 of 37 children (8%).");
siopel("ae-36-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (anorexia) in 10 of 62 children (16%).");
siopel("ae-36-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (anorexia) in 12 of 182 cycles (7%).");
siopel("ae-36-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (anorexia) in 2 of 13 children (15%).");
siopel("ae-36-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (anorexia) in 3 of 37 children (8%).");
siopel("ae-37-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (anorexia) in 22 of 62 children (35%).");
siopel("ae-37-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (anorexia) in 36 of 182 cycles (20%).");
siopel("ae-37-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (anorexia) in 2 of 13 children (15%).");
siopel("ae-37-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (anorexia) in 5 of 37 children (14%).");
siopel("ae-39-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (mucositis) in 13 of 62 children (21%).");
siopel("ae-39-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (mucositis) in 16 of 182 cycles (9%).");
siopel("ae-39-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (mucositis) in 1 of 13 children (8%).");
siopel("ae-39-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (mucositis) in 3 of 37 children (8%).");
siopel("ae-40-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (mucositis) in 7 of 62 children (11%).");
siopel("ae-40-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (mucositis) in 9 of 182 cycles (5%).");
siopel("ae-40-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (mucositis) in 3 of 13 children (23%).");
siopel("ae-40-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (mucositis) in 1 of 37 children (3%).");
siopel("ae-41-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (mucositis) in 7 of 62 children (11%).");
siopel("ae-41-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (mucositis) in 11 of 182 cycles (6%).");
siopel("ae-41-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 3 toxicity (mucositis) in 1 of 13 children (8%).");
siopel("ae-43-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (diarrhoea) in 2 of 62 children (3%).");
siopel("ae-43-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (diarrhoea) in 2 of 182 cycles (1%).");
siopel("ae-43-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (diarrhoea) in 2 of 37 children (5%).");
siopel("ae-45-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (hypertension) in 1 of 62 children (2%).");
siopel("ae-45-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (hypertension) in 1 of 182 cycles (1%).");
siopel("ae-47-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (haemorrhage or bleeding) in 1 of 62 children (2%).");
siopel("ae-47-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (haemorrhage or bleeding) in 1 of 182 cycles (1%).");
siopel("ae-47-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 4 toxicity (haemorrhage or bleeding) in 1 of 13 children (8%).");
siopel("ae-49-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (allergy) in 1 of 62 children (2%).");
siopel("ae-49-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (allergy) in 1 of 182 cycles (1%).");
siopel("ae-51-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (left ventricular systolic dysfunction) in 1 of 62 children (2%).");
siopel("ae-51-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (left ventricular systolic dysfunction) in 1 of 182 cycles (1%).");
siopel("ae-53-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (glomerular filtration rate) in 7 of 62 children (11%).");
siopel("ae-53-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (glomerular filtration rate) in 7 of 182 cycles (4%).");
siopel("ae-53-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (glomerular filtration rate) in 3 of 37 children (8%).");
siopel("ae-54-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (glomerular filtration rate) in 2 of 62 children (3%).");
siopel("ae-54-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (glomerular filtration rate) in 2 of 182 cycles (1%).");
siopel("ae-54-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (glomerular filtration rate) in 1 of 13 children (8%).");
siopel("ae-54-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (glomerular filtration rate) in 2 of 37 children (5%).");
siopel("ae-55-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (glomerular filtration rate) in 1 of 62 children (2%).");
siopel("ae-55-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (glomerular filtration rate) in 1 of 182 cycles (1%).");
siopel("ae-57-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (aspartate aminotransferase) in 31 of 62 children (50%).");
siopel("ae-57-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (aspartate aminotransferase) in 47 of 182 cycles (26%).");
siopel("ae-57-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (aspartate aminotransferase) in 3 of 13 children (23%).");
siopel("ae-57-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (aspartate aminotransferase) in 9 of 37 children (24%).");
siopel("ae-58-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (aspartate aminotransferase) in 13 of 62 children (21%).");
siopel("ae-58-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (aspartate aminotransferase) in 13 of 182 cycles (7%).");
siopel("ae-58-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (aspartate aminotransferase) in 2 of 37 children (5%).");
siopel("ae-59-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (aspartate aminotransferase) in 7 of 62 children (11%).");
siopel("ae-59-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (aspartate aminotransferase) in 7 of 182 cycles (4%).");
siopel("ae-59-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (aspartate aminotransferase) in 2 of 37 children (5%).");
siopel("ae-60-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (aspartate aminotransferase) in 1 of 62 children (2%).");
siopel("ae-60-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 4 toxicity (aspartate aminotransferase) in 1 of 182 cycles (1%).");
siopel("ae-62-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (alanine aminotransferase) in 25 of 62 children (40%).");
siopel("ae-62-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (alanine aminotransferase) in 36 of 182 cycles (20%).");
siopel("ae-62-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (alanine aminotransferase) in 2 of 13 children (15%).");
siopel("ae-62-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (alanine aminotransferase) in 7 of 37 children (19%).");
siopel("ae-63-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (alanine aminotransferase) in 6 of 62 children (10%).");
siopel("ae-63-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (alanine aminotransferase) in 6 of 182 cycles (3%).");
siopel("ae-63-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 2 toxicity (alanine aminotransferase) in 1 of 13 children (8%).");
siopel("ae-63-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (alanine aminotransferase) in 2 of 37 children (5%).");
siopel("ae-64-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (alanine aminotransferase) in 5 of 62 children (8%).");
siopel("ae-64-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (alanine aminotransferase) in 5 of 182 cycles (3%).");
siopel("ae-64-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (alanine aminotransferase) in 3 of 37 children (8%).");
siopel("ae-65-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 4 toxicity (alanine aminotransferase) in 1 of 37 children (3%).");
siopel("ae-67-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (hypomagnesaemia) in 23 of 62 children (37%).");
siopel("ae-67-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (hypomagnesaemia) in 34 of 182 cycles (19%).");
siopel("ae-67-2", "adverse-event", "single", "grades", "During additional preoperative treatment, the table records grade 1 toxicity (hypomagnesaemia) in 2 of 13 children (15%).");
siopel("ae-67-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (hypomagnesaemia) in 5 of 37 children (14%).");
siopel("ae-68-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (hypomagnesaemia) in 10 of 62 children (16%).");
siopel("ae-68-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (hypomagnesaemia) in 16 of 182 cycles (9%).");
siopel("ae-68-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (hypomagnesaemia) in 1 of 37 children (3%).");
siopel("ae-69-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (hypomagnesaemia) in 4 of 62 children (6%).");
siopel("ae-69-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (hypomagnesaemia) in 4 of 182 cycles (2%).");
siopel("ae-69-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 3 toxicity (hypomagnesaemia) in 1 of 37 children (3%).");
siopel("ae-71-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (hypophosphataemia) in 2 of 62 children (3%).");
siopel("ae-71-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (hypophosphataemia) in 2 of 182 cycles (1%).");
siopel("ae-72-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (hypophosphataemia) in 1 of 62 children (2%).");
siopel("ae-74-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 4 toxicity (hypokalaemia) in 1 of 62 children (2%).");
siopel("ae-76-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 1 toxicity (hyperbilirubinaemia) in 11 of 62 children (18%).");
siopel("ae-76-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 1 toxicity (hyperbilirubinaemia) in 11 of 182 cycles (6%).");
siopel("ae-76-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 1 toxicity (hyperbilirubinaemia) in 2 of 37 children (5%).");
siopel("ae-77-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 2 toxicity (hyperbilirubinaemia) in 2 of 62 children (3%).");
siopel("ae-77-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 2 toxicity (hyperbilirubinaemia) in 2 of 182 cycles (1%).");
siopel("ae-77-3", "adverse-event", "single", "grades", "During postoperative treatment, the table records grade 2 toxicity (hyperbilirubinaemia) in 2 of 37 children (5%).");
siopel("ae-78-0", "adverse-event", "single", "grades", "During initial preoperative treatment, the table records grade 3 toxicity (hyperbilirubinaemia) in 3 of 62 children (5%).");
siopel("ae-78-1", "adverse-event", "single", "cycle", "During initial preoperative treatment, the table records grade 3 toxicity (hyperbilirubinaemia) in 3 of 182 cycles (2%).");
siopel("scud", "objective-response", "single", "selected", "Two of the six children without remission because of pulmonary disease had low AFP and small cell undifferentiated histology.", ["subgroup"]);
siopel("lung-complete", "local-treatment-success", "single", "selected", "Six of seven pulmonary metastasectomies were complete. No viable tumour was found in the incomplete resection.", ["subgroup"]);
siopel("tx-relapse", "distant-metastasis", "single", "selected", "None of the seven transplant recipients with initial metastases had a pulmonary relapse.", ["subgroup"]);
siopel("micro-relapse", "time-to-recurrence", "single", "selected", "None of the five children with microscopic residual disease relapsed.", ["subgroup"]);
siopel("documented", "adverse-event", "single", "hearing", "At least two hearing measurements were available for 54 of 61 children.");
siopel("delay-median", "adverse-event", "single", "acute", "The median cumulative delay from toxicity for the second and third cycles was 7 days.");
siopel("delay-mean", "adverse-event", "single", "acute", "The mean cumulative delay from toxicity for the second and third cycles was 10 days.");

// PMC9475246
pnoc("clinical", "treatment-received", "single", "eligibility", "PNOC003 included 28 of 38 enrolled patients in the clinical outcome analysis.");
pnoc("uptake", "treatment-received", "single", "uptake", "Of the 28 patients reviewed, 19 followed the treatment recommendations.");
pnoc("board", "treatment-received", "single", "uptake", "The molecular tumour board issued recommendations in a median of 18 business days (range 15 to 20). The most frequent alterations involved H3F3A (82%) and TP53 (68%).");
pnoc("panobinostat", "treatment-received", "single", "recommend", "The board recommended panobinostat for 19 of 28 patients (68%).");
pnoc("mebendazole", "treatment-received", "single", "recommend", "The board recommended mebendazole for 14 of 28 patients (50%).");
pnoc("everolimus", "treatment-received", "single", "recommend", "The board recommended everolimus for 12 of 28 patients (43%).");
pnoc("os", "overall-survival", "single", "pclock", "Estimated overall survival at 12 months was 54% (95% CI 38 to 76) in the clinical analysis.");
pnoc("median", "overall-survival", "single", "pclock", "Median overall survival among 28 patients was 13.1 months (95% CI 11.2 to 18.4).");
pnoc("followed", "overall-survival", "choice", "uptake", "Median overall survival was 11.8 months among those who followed the recommendations and 13.1 months among those who did not (p = 0.59).");
pnoc("tp53", "overall-survival", "marker", "genes", "Median overall survival was 11.1 months with a TP53 mutation and 13.3 months with wild-type TP53 (p = 0.034).", ["subgroup", "analysis"]);
pnoc("cbtn", "overall-survival", "marker", "external", "In the external CBTN cohort, median overall survival was 9 months with a TP53 mutation and 17.6 months with wild-type TP53 (p = 0.024).", ["subgroup", "analysis"]);
pnoc("pdgfra", "overall-survival", "marker", "genes", "Median overall survival was 8.9 months with PDGFRA amplification and 12.5 months in the wild-type group (p = 0.049).", ["subgroup", "analysis"]);
pnoc("pten", "overall-survival", "marker", "genes", "Median overall survival was 8.6 months with PTEN alterations and 13.1 months in the wild-type group (p = 0.017).", ["subgroup", "analysis"]);
pnoc("loss", "overall-survival", "marker", "genes", "Median overall survival was 8.6 months with loss of chromosome 10q and 13.2 months with retention (p = 0.00011).", ["subgroup", "analysis"]);
pnoc("joint", "overall-survival", "marker", "joint", "In the pooled cohort, median survival was 8.4 months with both alterations, 13.1 months with TP53 mutation alone and 15.5 months with neither (p = 0.0022).", ["subgroup", "analysis"]);
pnoc("tp53-hr", "overall-survival", "marker", "joint", "In the joint survival model, the hazard ratio for death with TP53 mutation was 2.33 (p = 0.032).", ["analysis"]);
pnoc("loss-hr", "overall-survival", "marker", "joint", "In the joint survival model, the hazard ratio for death with 10q loss was 2.34 (p = 0.022).", ["analysis"]);
pnoc("mri", "objective-response", "marker", "mri", "Median tumour volume change after radiotherapy was 3% with mutant TP53 and −42% with wild-type TP53.", ["subgroup", "analysis"]);
pnoc("ctdna", "ctdna-detection", "single", "plasma", "Mutant H3K27M ctDNA was detectable in 15 of 25 baseline plasma samples (60%).", ["analysis"]);
pnoc("baseline-overall-survival", "overall-survival", "marker", "plasma", "Patients with undetectable baseline mutant ctDNA had shorter overall survival (p = 0.0075).", ["analysis"]);
pnoc("decline-overall-survival", "overall-survival", "marker", "post", "Among patients with detectable baseline ctDNA, the difference in overall survival by ctDNA decline after radiotherapy was not significant.", ["subgroup", "analysis"]);
pnoc("baseline-progression-free-survival", "progression-free-survival", "marker", "plasma", "Patients with undetectable baseline mutant ctDNA had shorter progression-free survival (p = 0.0043).", ["analysis"]);
pnoc("decline-progression-free-survival", "progression-free-survival", "marker", "post", "Among patients with detectable baseline ctDNA, the difference in progression-free survival by ctDNA decline after radiotherapy was not significant.", ["subgroup", "analysis"]);
pnoc("change", "ctdna-detection", "paired", "plasma", "The researchers reported a significant fall in plasma mutant ctDNA from diagnosis to the first sample after radiotherapy.", ["analysis"]);
pnoc("leukopenia", "adverse-event", "single", "meds", "Grade 3 or 4 leukopenia related to medication occurred in 7 of 19 patients (37%).");
pnoc("lymphopenia", "adverse-event", "single", "meds", "Grade 3 or 4 lymphopenia related to medication occurred in 5 of 19 patients (26%).");
pnoc("neutropenia", "adverse-event", "single", "meds", "Grade 3 or 4 neutropenia related to medication occurred in 10 of 19 patients (53%).");
pnoc("thrombocytopenia", "adverse-event", "single", "meds", "Grade 3 or 4 thrombocytopenia related to medication occurred in 7 of 19 patients (37%).");
pnoc("abducens-nerve-disorder", "adverse-event", "single", "biopsy", "One of 37 patients experienced grade 3 abducens nerve disorder after biopsy, returning to baseline.");
pnoc("dysarthria", "adverse-event", "single", "biopsy", "One of 37 patients experienced grade 3 dysarthria after biopsy, returning to baseline.");
pnoc("nystagmus", "adverse-event", "single", "biopsy", "One of 37 patients experienced grade 3 nystagmus after biopsy, returning to baseline.");
pnoc("hypokalemia", "adverse-event", "single", "serious", "The patient with serious related events experienced grade 3 hypokalaemia, which resolved with medical management.");
pnoc("hypertension", "adverse-event", "single", "serious", "The patient with serious related hypokalaemia also experienced hypertension, which resolved with medical management.");
pnoc("repeat", "adverse-event", "single", "biopsy", "Both repeat biopsies were free of reported procedure-related toxicity. The study recorded no deaths from treatment or surgery.");
pnoc("tp53-loss", "overall-survival", "marker", "genes", "Among TP53-mutant midline gliomas the authors associated chromosome 10q loss with shorter survival.", ["subgroup", "analysis"]);
pnoc("later-mri", "objective-response", "marker", "mri", "After radiotherapy the authors described rising tumour volume at six to nine months with mutant TP53 and stable volumes up to twelve months with wild-type TP53.", ["subgroup", "analysis"]);
pnoc("tissue", "treatment-received", "single", "eligibility", "Three patients had too little biopsy tissue for clinical molecular analysis.");
pnoc("early", "early-death", "single", "eligibility", "Two patients died before the completion of profiling or radiotherapy.");
pnoc("revised", "treatment-received", "single", "eligibility", "Additional genomic, expression and methylation data led to revised diagnoses in three patients.");

// PMC5604935
compass("recruit", "treatment-received", "single", "recruit", "Estimated recruitment was 58% across participating centres.");
compass("referrals-all", "treatment-received", "trial", "referral", "In the Compass pilot (women analysed in the first cervical screening round in Victoria), referral to colposcopy was 2.7% with cytology, 3.8% with HPV and cytology triage, and 3.9% with HPV and dual-stain triage.");
compass("cin2-all", "event-free-survival", "trial", "cin", "In Compass (women analysed in the first cervical screening round in Victoria), screening detected high-grade cervical lesions (CIN2+) in 1 of 995 with cytology, 20 of 1992 with HPV with cytology triage, 24 of 2008 with HPV with dual-stain triage (cytology versus pooled HPV, p = 0.003).");
compass("cin3-all", "event-free-survival", "trial", "cin", "In Compass (women analysed in the first cervical screening round in Victoria), screening detected CIN3 or worse in 1 of 995 with cytology, 13 of 1992 with HPV with cytology triage, 17 of 2008 with HPV with dual-stain triage.");
compass("triage-all", "event-free-survival", "trial", "cin", "In Compass (women analysed in the first cervical screening round in Victoria), detected CIN2+ rates did not differ significantly between the HPV triage approaches (p = 0.62).");
compass("referrals-young", "treatment-received", "trial", "age", "In the Compass pilot (age-eligible for HPV vaccination), referral to colposcopy was 4.7% with cytology, 8.1% with HPV and cytology triage, and 8.9% with HPV and dual-stain triage.", ["subgroup"]);
compass("cin2-young", "event-free-survival", "trial", "age", "In Compass (age-eligible for HPV vaccination), screening detected high-grade cervical lesions (CIN2+) in 1 of 211 with cytology, 11 of 418 with HPV with cytology triage, 13 of 449 with HPV with dual-stain triage (cytology versus pooled HPV, p = 0.05).", ["subgroup"]);
compass("cin3-young", "event-free-survival", "trial", "age", "In Compass (age-eligible for HPV vaccination), screening detected CIN3 or worse in 1 of 211 with cytology, 9 of 418 with HPV with cytology triage, 9 of 449 with HPV with dual-stain triage.", ["subgroup"]);
compass("triage-young", "event-free-survival", "trial", "age", "In Compass (age-eligible for HPV vaccination), detected CIN2+ rates did not differ significantly between the HPV triage approaches (p = 0.81).", ["subgroup"]);
compass("referrals-older", "treatment-received", "trial", "age", "In the Compass pilot (age-ineligible for HPV vaccination), referral to colposcopy was 2.2% with cytology, 2.6% with HPV and cytology triage, and 2.5% with HPV and dual-stain triage.", ["subgroup"]);
compass("cin2-older", "event-free-survival", "trial", "age", "In Compass (age-ineligible for HPV vaccination), screening detected high-grade cervical lesions (CIN2+) in 0 of 784 with cytology, 9 of 1574 with HPV with cytology triage, 11 of 1559 with HPV with dual-stain triage (cytology versus pooled HPV, p = 0.02).", ["subgroup"]);
compass("cin3-older", "event-free-survival", "trial", "age", "In Compass (age-ineligible for HPV vaccination), screening detected CIN3 or worse in 0 of 784 with cytology, 4 of 1574 with HPV with cytology triage, 8 of 1559 with HPV with dual-stain triage.", ["subgroup"]);
compass("triage-older", "event-free-survival", "trial", "age", "In Compass (age-ineligible for HPV vaccination), detected CIN2+ rates did not differ significantly between the HPV triage approaches (p = 0.64).", ["subgroup"]);
compass("referral-qc", "treatment-received", "trial", "qc", "The referral comparison between Cytology and Pooled HPV screening after slide rereading gave p = 0.17.");
compass("referral-triage", "treatment-received", "trial", "referral", "The referral comparison between HPV with cytology triage and HPV with dual-stain triage gave p = 0.89.");
compass("historical-lbc", "treatment-received", "historic", "history", "Compared with the historical referral rate of 1.5%, initial referral with cytology was lower (p = 0.02).");
compass("historical-reflex", "treatment-received", "historic", "history", "Compared with the historical referral rate of 1.5%, initial referral using HPV and cytology triage was not significantly different (p = 0.06).");
compass("historical-dual", "treatment-received", "historic", "history", "Compared with the historical referral rate of 1.5%, initial referral using HPV and dual-stain triage was higher (p < 0.001).");
compass("high", "event-free-survival", "single", "test", "High-grade cytology was reported in 0.1% of participants in the Compass group with cytology screening.");
compass("low", "event-free-survival", "single", "test", "Low-grade cytology was reported in 6.6% of participants in the Compass group with cytology screening.");
compass("negative", "event-free-survival", "single", "test", "Negative HPV triage was reported in 66.7% of participants in the Compass group with low-grade cytology.");
compass("types", "event-free-survival", "single", "test", "HPV16/18 positivity was reported in 1.2% of participants in the Compass group with both HPV screening arms.");
compass("types-lbc", "event-free-survival", "single", "test", "HPV16/18 positivity was reported in 1.3% of participants receiving HPV screening with cytology triage.");
compass("other-lbc", "event-free-survival", "single", "test", "Other high-risk HPV positivity was reported in 5.5% of participants receiving HPV screening with cytology triage.");
compass("types-dual", "event-free-survival", "single", "test", "HPV16/18 positivity was reported in 1.1% of participants receiving HPV screening with dual-stain triage.");
compass("other-dual", "event-free-survival", "single", "test", "Other high-risk HPV positivity was reported in 6% of participants receiving HPV screening with dual-stain triage.");
compass("positive-reflex-ohr", "treatment-received", "single", "reflex", "Among women with other high-risk HPV with cytology triage, 15 of 109 were referred after a positive reflex test.", ["subgroup"]);
compass("positive-dual-ohr", "treatment-received", "single", "reflex", "Among women with other high-risk HPV with dual-stain triage, 32 of 120 were referred after a positive reflex test.", ["subgroup"]);
compass("ppv-2-lbc-0", "event-free-survival", "single", "ppv", "For Cytology (primary screening), CIN2+ was detected in 0 of 2 referrals (0%).", ["subgroup"]);
compass("ppv-3-lbc-0", "event-free-survival", "single", "ppv", "For Cytology (primary screening), CIN3+ was detected in 0 of 2 referrals (0%).", ["subgroup"]);
compass("ppv-2-lbc-1", "event-free-survival", "single", "ppv", "For Cytology (reflex triage), CIN2+ was detected in 0 of 3 referrals (0%).", ["subgroup"]);
compass("ppv-3-lbc-1", "event-free-survival", "single", "ppv", "For Cytology (reflex triage), CIN3+ was detected in 0 of 3 referrals (0%).", ["subgroup"]);
compass("ppv-2-lbc-2", "event-free-survival", "single", "ppv", "For Cytology (follow-up testing), CIN2+ was detected in 1 of 22 referrals (4.5%).", ["subgroup"]);
compass("ppv-3-lbc-2", "event-free-survival", "single", "ppv", "For Cytology (follow-up testing), CIN3+ was detected in 1 of 22 referrals (4.5%).", ["subgroup"]);
compass("ppv-2-lbc-3", "event-free-survival", "single", "ppv", "For Cytology (all referrals), CIN2+ was detected in 1 of 27 referrals (3.7%).", ["subgroup"]);
compass("ppv-3-lbc-3", "event-free-survival", "single", "ppv", "For Cytology (all referrals), CIN3+ was detected in 1 of 27 referrals (3.7%).", ["subgroup"]);
compass("ppv-2-reflex-0", "event-free-survival", "single", "ppv", "For HPV with cytology triage (primary screening), CIN2+ was detected in 10 of 25 referrals (40%).", ["subgroup"]);
compass("ppv-3-reflex-0", "event-free-survival", "single", "ppv", "For HPV with cytology triage (primary screening), CIN3+ was detected in 8 of 25 referrals (32%).", ["subgroup"]);
compass("ppv-2-reflex-1", "event-free-survival", "single", "ppv", "For HPV with cytology triage (reflex triage), CIN2+ was detected in 8 of 15 referrals (53.3%).", ["subgroup"]);
compass("ppv-3-reflex-1", "event-free-survival", "single", "ppv", "For HPV with cytology triage (reflex triage), CIN3+ was detected in 4 of 15 referrals (26.7%).", ["subgroup"]);
compass("ppv-2-reflex-2", "event-free-survival", "single", "ppv", "For HPV with cytology triage (follow-up testing), CIN2+ was detected in 2 of 35 referrals (5.7%).", ["subgroup"]);
compass("ppv-3-reflex-2", "event-free-survival", "single", "ppv", "For HPV with cytology triage (follow-up testing), CIN3+ was detected in 1 of 35 referrals (2.9%).", ["subgroup"]);
compass("ppv-2-reflex-3", "event-free-survival", "single", "ppv", "For HPV with cytology triage (all referrals), CIN2+ was detected in 20 of 75 referrals (26.7%).", ["subgroup"]);
compass("ppv-3-reflex-3", "event-free-survival", "single", "ppv", "For HPV with cytology triage (all referrals), CIN3+ was detected in 13 of 75 referrals (17.3%).", ["subgroup"]);
compass("ppv-2-dual-0", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (primary screening), CIN2+ was detected in 9 of 23 referrals (39.1%).", ["subgroup"]);
compass("ppv-3-dual-0", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (primary screening), CIN3+ was detected in 7 of 23 referrals (30.4%).", ["subgroup"]);
compass("ppv-2-dual-1", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (reflex triage), CIN2+ was detected in 13 of 34 referrals (38.2%).", ["subgroup"]);
compass("ppv-3-dual-1", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (reflex triage), CIN3+ was detected in 9 of 34 referrals (26.5%).", ["subgroup"]);
compass("ppv-2-dual-2", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (follow-up testing), CIN2+ was detected in 2 of 22 referrals (9.1%).", ["subgroup"]);
compass("ppv-3-dual-2", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (follow-up testing), CIN3+ was detected in 1 of 22 referrals (4.5%).", ["subgroup"]);
compass("ppv-2-dual-3", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (all referrals), CIN2+ was detected in 24 of 79 referrals (30.4%).", ["subgroup"]);
compass("ppv-3-dual-3", "event-free-survival", "single", "ppv", "For HPV with dual-stain triage (all referrals), CIN3+ was detected in 17 of 79 referrals (21.5%).", ["subgroup"]);
compass("verified", "treatment-received", "single", "ppv", "Histology was available for 177 of 181 referrals (98%).");
compass("extra", "event-free-survival", "single", "verify", "Verification colposcopy found three additional cases, one with cytology and two with HPV and cytology triage.");
compass("deaths", "adverse-event", "trial", "safety", "Each HPV arm recorded two deaths. The independent committee judged all four unrelated to the trial. No other serious adverse events were reported.");
compass("communication", "adverse-event", "trial", "safety", "One woman in the cytology arm and one in the HPV arm with cytology triage reported an adverse event involving communication of results.");
compass("invasive", "event-free-survival", "single", "safety", "One microinvasive cancer was detected after the initial HPV screen with cytology triage. No stage Ia2 or higher cancers were reported during follow-up.");
compass("qc-agreement", "event-free-survival", "single", "qc", "Weighted agreement on cytology rereading was 96%.");
compass("qc-kappa", "event-free-survival", "single", "qc", "The weighted kappa for cytology rereading was 0.56.");

// PMC7408501
best("rr-all", "event-free-survival", "trial", "diagnosis", "The rate ratio for a Barrett’s diagnosis with a Cytosponge offer versus usual care was 10.6 (95% CI 6 to 18.8, combined adjusted).");
best("rr-individual", "event-free-survival", "trial", "diagnosis", "The rate ratio for a Barrett’s diagnosis with a Cytosponge offer versus usual care was 12 (95% CI 4.3 to 33.2, individually randomised).", ["subgroup"]);
best("rr-cluster", "event-free-survival", "trial", "diagnosis", "The rate ratio for a Barrett’s diagnosis with a Cytosponge offer versus usual care was 10 (95% CI 5 to 20, cluster randomised).", ["subgroup"]);
best("rr-crude", "event-free-survival", "trial", "diagnosis", "The rate ratio for a Barrett’s diagnosis with a Cytosponge offer versus usual care was 10.2 (95% CI 5.8 to 18.1, unadjusted).");
best("rr-long", "event-free-survival", "trial", "segment", "The rate ratio for a Barrett’s diagnosis with a Cytosponge offer versus usual care was 10.5 (95% CI 3.8 to 29.4, restricted to segments of at least 3 cm).");
best("rate", "event-free-survival", "trial", "weighted", "The diagnosis rate was 20.2 per 1000 person-years with a Cytosponge offer and 2 per 1000 with usual care.");
best("difference", "event-free-survival", "trial", "weighted", "The absolute difference was 18.3 diagnoses per 1000 person-years (95% CI 14.8 to 21.8).");
best("cases", "event-free-survival", "trial", "diagnosis", "Barrett’s oesophagus was diagnosed in 140 of 6834 people offered testing and 13 of 6388 receiving usual care.");
best("long", "event-free-survival", "trial", "segment", "With a minimum length of 3 cm, the trial counted 46 of 6834 invited participants and four of 6388 usual-care participants.");
best("stage-3", "event-free-survival", "trial", "stage", "Barrett’s oesophagus without dysplasia was recorded in 129 participants offered testing and 13 receiving usual care.");
best("procedure-3", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for Barrett’s oesophagus without dysplasia was 116.", ["subgroup"]);
best("no-3", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for Barrett’s oesophagus without dysplasia was 13.", ["subgroup"]);
best("stage-4", "event-free-survival", "trial", "stage", "Indefinite dysplasia was recorded in 7 participants offered testing and 0 receiving usual care.");
best("procedure-4", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for indefinite dysplasia was 7.", ["subgroup"]);
best("no-4", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for indefinite dysplasia was 0.", ["subgroup"]);
best("stage-5", "event-free-survival", "trial", "stage", "Low-grade dysplasia was recorded in 1 participants offered testing and 0 receiving usual care.");
best("procedure-5", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for low-grade dysplasia was 1.", ["subgroup"]);
best("no-5", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for low-grade dysplasia was 0.", ["subgroup"]);
best("stage-6", "event-free-survival", "trial", "stage", "High-grade dysplasia was recorded in 3 participants offered testing and 0 receiving usual care.");
best("procedure-6", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for high-grade dysplasia was 3.", ["subgroup"]);
best("no-6", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for high-grade dysplasia was 0.", ["subgroup"]);
best("stage-9", "event-free-survival", "trial", "stage", "Stage I oesophago-gastric cancer was recorded in 5 participants offered testing and 0 receiving usual care.");
best("procedure-9", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for stage i oesophago-gastric cancer was 4.", ["subgroup"]);
best("no-9", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for stage i oesophago-gastric cancer was 1.", ["subgroup"]);
best("stage-10", "event-free-survival", "trial", "stage", "Stage II oesophago-gastric cancer was recorded in 0 participants offered testing and 1 receiving usual care.");
best("procedure-10", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for stage ii oesophago-gastric cancer was 0.", ["subgroup"]);
best("no-10", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for stage ii oesophago-gastric cancer was 0.", ["subgroup"]);
best("stage-11", "event-free-survival", "trial", "stage", "Stage III oesophago-gastric cancer was recorded in 0 participants offered testing and 1 receiving usual care.");
best("procedure-11", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for stage iii oesophago-gastric cancer was 0.", ["subgroup"]);
best("no-11", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for stage iii oesophago-gastric cancer was 0.", ["subgroup"]);
best("stage-12", "event-free-survival", "trial", "stage", "Stage IV oesophago-gastric cancer was recorded in 2 participants offered testing and 1 receiving usual care.");
best("procedure-12", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for stage iv oesophago-gastric cancer was 0.", ["subgroup"]);
best("no-12", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for stage iv oesophago-gastric cancer was 2.", ["subgroup"]);
best("stage-13", "event-free-survival", "trial", "stage", "Barrett’s oesophagus or cancer was recorded in 147 participants offered testing and 16 receiving usual care.");
best("procedure-13", "event-free-survival", "single", "self", "Among invited participants who underwent the procedure, the count for Barrett’s oesophagus or cancer was 131.", ["subgroup"]);
best("no-13", "event-free-survival", "single", "self", "Among invited participants who did not undergo the procedure, the count for Barrett’s oesophagus or cancer was 16.", ["subgroup"]);
best("interest", "treatment-received", "single", "offer", "Of 6834 people offered testing, 2679 expressed interest (39%).");
best("eligible", "treatment-received", "single", "offer", "Of 2679 interested respondents, 2096 passed telephone screening (78%).");
best("procedure", "treatment-received", "single", "offer", "Of 2679 interested respondents, 1750 underwent the procedure (65%).");
best("uptake", "treatment-received", "single", "offer", "Of 6834 invited participants, 1654 swallowed the device successfully (24%).");
best("swallow", "treatment-received", "single", "offer", "Of 1750 people who underwent the procedure, 1654 successfully swallowed the device (95%).");
best("equivocal", "treatment-received", "single", "capacity", "The initial result was equivocal or a low-confidence negative for 311 of 1654 people (19%).");
best("repeat", "treatment-received", "single", "capacity", "Of 311 people with uncertain results, 202 returned for repeat testing (65%).");
best("second", "treatment-received", "single", "capacity", "At repeat testing, 190 of 202 people successfully swallowed the device (94%).");
best("confident", "treatment-received", "single", "capacity", "After 190 successful repeat swallows, 140 further high-confidence results were obtained.");
best("uncertain", "treatment-received", "single", "capacity", "After repeat testing, 150 of 1654 participants still had low-confidence negative results (9%).");
best("scope", "treatment-received", "single", "offer", "After a successful swallow, 221 of 1654 participants underwent endoscopy after a positive test (13%).");
best("ppv", "event-free-survival", "single", "scope", "Of 221 endoscopies after a positive test, 131 confirmed Barrett’s oesophagus, dysplasia or cancer (59%).", ["subgroup"]);
best("benign", "event-free-survival", "single", "scope", "Of 221 confirmatory endoscopies, 127 showed Barrett’s oesophagus (57%), including one low-grade and three high-grade dysplasias.", ["subgroup"]);
best("malignant", "event-free-survival", "single", "scope", "Four of 221 confirmatory endoscopies found stage I cancer (2%).", ["subgroup"]);
best("male", "event-free-survival", "single", "scope", "Of the 127 Barrett’s diagnoses through testing, 87 were in men (69%).", ["subgroup"]);
best("metaplasia", "event-free-survival", "single", "scope", "Of 90 people without a qualifying diagnosis at confirmatory endoscopy, 33 had intestinal metaplasia at the cardia or junction (37%).", ["subgroup"]);
best("meta-total", "event-free-survival", "single", "scope", "Of all 221 confirmatory endoscopies, 33 identified cardia or junctional metaplasia (15%).", ["subgroup"]);
best("early", "event-free-survival", "single", "stage", "Of 6834 invited participants, nine had dysplasia or stage I cancer. Usual care identified no such cases.");
best("route", "event-free-survival", "single", "stage", "Eight of nine early diagnoses in the invitation arm followed a positive test and endoscopy.", ["subgroup"]);
best("endo", "treatment-received", "single", "curative", "Of eight participants with test-detected dysplasia or early cancer, 7 had endoscopic therapy.");
best("surgery", "treatment-received", "single", "curative", "Of eight participants with test-detected dysplasia or early cancer, 1 had oesophagectomy.");
best("deaths", "overall-survival", "single", "small", "Two of three participants diagnosed with cancer in usual care presented for palliative care and died during the study.", ["subgroup"]);
best("answered", "treatment-received", "single", "survey", "Of 1654 participants with successful swallows, 1464 rated the procedure (89%).");
best("score", "quality-of-life", "single", "survey", "Median acceptability was 9 on a scale ending at 10 (interquartile range 8 to 10).");
best("acceptable", "quality-of-life", "single", "survey", "Of 1464 respondents, 1427 rated the procedure at least 5 (97%).");
best("any", "adverse-event", "single", "phone", "Of 1654 people who swallowed the device, 142 reported an adverse event (9%).");
best("throat", "adverse-event", "single", "phone", "Of 1654 people who swallowed the device, 63 reported a sore throat needing medication or affecting eating (4%).");
best("serious-related", "adverse-event", "single", "phone", "Investigators classified 1 serious event as related to the procedure. The detached sponge required endoscopic retrieval.");
best("serious-unrelated", "adverse-event", "single", "phone", "Investigators classified 3 serious events as unrelated to the procedure.");
best("ae-3-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for sore throat was 57.");
best("ae-3-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for sore throat was 5.");
best("ae-3-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for sore throat was 1.");
best("ae-3-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for sore throat was 63.");
best("ae-4-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for dyspepsia indigestion reflux was 16.");
best("ae-4-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for dyspepsia indigestion reflux was 3.");
best("ae-4-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for dyspepsia indigestion reflux was 0.");
best("ae-4-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for dyspepsia indigestion reflux was 19.");
best("ae-5-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for oesophageal or gastric pain was 11.");
best("ae-5-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for oesophageal or gastric pain was 2.");
best("ae-5-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for oesophageal or gastric pain was 2.");
best("ae-5-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for oesophageal or gastric pain was 15.");
best("ae-6-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for feeling non-specifically unwell was 6.");
best("ae-6-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for feeling non-specifically unwell was 3.");
best("ae-6-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for feeling non-specifically unwell was 0.");
best("ae-6-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for feeling non-specifically unwell was 9.");
best("ae-7-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for nausea or vomiting was 5.");
best("ae-7-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for nausea or vomiting was 3.");
best("ae-7-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for nausea or vomiting was 0.");
best("ae-7-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for nausea or vomiting was 8.");
best("ae-8-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for voice disturbance was 3.");
best("ae-8-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for voice disturbance was 1.");
best("ae-8-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for voice disturbance was 0.");
best("ae-8-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for voice disturbance was 4.");
best("ae-9-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for diarrhoea or an upset stomach was 4.");
best("ae-9-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for diarrhoea or an upset stomach was 1.");
best("ae-9-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for diarrhoea or an upset stomach was 0.");
best("ae-9-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for diarrhoea or an upset stomach was 5.");
best("ae-10-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for chest pain or discomfort was 2.");
best("ae-10-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for chest pain or discomfort was 0.");
best("ae-10-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for chest pain or discomfort was 0.");
best("ae-10-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for chest pain or discomfort was 2.");
best("ae-11-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for allergic reaction was 1.");
best("ae-11-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for allergic reaction was 0.");
best("ae-11-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for allergic reaction was 0.");
best("ae-11-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for allergic reaction was 1.");
best("ae-12-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for anxiety was 1.");
best("ae-12-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for anxiety was 0.");
best("ae-12-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for anxiety was 0.");
best("ae-12-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for anxiety was 1.");
best("ae-13-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for bad taste was 1.");
best("ae-13-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for bad taste was 0.");
best("ae-13-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for bad taste was 0.");
best("ae-13-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for bad taste was 1.");
best("ae-14-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for paroxysmal positional vertigo was 1.");
best("ae-14-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for paroxysmal positional vertigo was 0.");
best("ae-14-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for paroxysmal positional vertigo was 0.");
best("ae-14-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for paroxysmal positional vertigo was 1.");
best("ae-15-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for blood clot excretion was 1.");
best("ae-15-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for blood clot excretion was 0.");
best("ae-15-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for blood clot excretion was 0.");
best("ae-15-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for blood clot excretion was 1.");
best("ae-16-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for vasovagal attack was 1.");
best("ae-16-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for vasovagal attack was 0.");
best("ae-16-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for vasovagal attack was 0.");
best("ae-16-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for vasovagal attack was 1.");
best("ae-17-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for nosebleed was 1.");
best("ae-17-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for nosebleed was 0.");
best("ae-17-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for nosebleed was 0.");
best("ae-17-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for nosebleed was 1.");
best("ae-18-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for headache was 1.");
best("ae-18-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for headache was 1.");
best("ae-18-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for headache was 0.");
best("ae-18-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for headache was 2.");
best("ae-19-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for bloodshot eye was 0.");
best("ae-19-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for bloodshot eye was 1.");
best("ae-19-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for bloodshot eye was 0.");
best("ae-19-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for bloodshot eye was 1.");
best("ae-20-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for chest infection was 0.");
best("ae-20-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for chest infection was 1.");
best("ae-20-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for chest infection was 0.");
best("ae-20-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for chest infection was 1.");
best("ae-21-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for abrasion was 0.");
best("ae-21-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for abrasion was 1.");
best("ae-21-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for abrasion was 0.");
best("ae-21-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for abrasion was 1.");
best("ae-22-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for fall was 0.");
best("ae-22-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for fall was 1.");
best("ae-22-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for fall was 0.");
best("ae-22-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for fall was 1.");
best("ae-24-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for unconscious after minor accident was 0.");
best("ae-24-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for unconscious after minor accident was 0.");
best("ae-24-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for unconscious after minor accident was 1.");
best("ae-24-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for unconscious after minor accident was 1.");
best("ae-25-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for detachment of the sponge on day of the procedure was 0.");
best("ae-25-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for detachment of the sponge on day of the procedure was 0.");
best("ae-25-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for detachment of the sponge on day of the procedure was 1.");
best("ae-25-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for detachment of the sponge on day of the procedure was 1.");
best("ae-26-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for hernia* was 0.");
best("ae-26-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for hernia* was 0.");
best("ae-26-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for hernia* was 1.");
best("ae-26-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for hernia* was 1.");
best("ae-27-0", "adverse-event", "single", "severity", "Among 112 participants reporting low-severity events, the count for myocardial infarction† was 0.");
best("ae-27-1", "adverse-event", "single", "severity", "Among 23 participants reporting moderate events, the count for myocardial infarction† was 0.");
best("ae-27-2", "adverse-event", "single", "severity", "Among 7 participants reporting high-severity events, the count for myocardial infarction† was 1.");
best("ae-27-3", "adverse-event", "single", "severity", "Among 142 participants reporting events, the count for myocardial infarction† was 1.");
best("consistency", "event-free-survival", "trial", "consistent", "Both the clinic-randomised and individually randomised analyses found more diagnoses with a Cytosponge offer.");

export function appendPool87(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
