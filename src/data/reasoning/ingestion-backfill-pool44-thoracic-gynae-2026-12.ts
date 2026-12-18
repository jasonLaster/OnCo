import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { frHighAfterBev } from "./ovarian-recurrent/situations";

const orr = "objective-response", cr = "complete-response", pfs = "progression-free-survival", os = "overall-survival";
const efs = "event-free-survival", dfs = "disease-free-survival", specific = "disease-specific-survival";
const ae = "adverse-event", stop = "treatment-discontinuation", care = "treatment-received";

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

type Design = {
  situation: Situation;
  drug: string;
  regimen?: string;
  assay?: string;
  noControl?: string;
  inference: "single-arm" | "randomized-comparison" | "randomized-subgroup";
};

function report(data: SliceAddition, prefix: string, design: Design) {
  const { situation, drug, regimen, assay, inference } = design;
  const treatment = { intervention: [drug], comparator: [], regimen, assay };
  return (key: string, endpoint: Endpoint, statement: string, limit: string, notes: ("analysis" | "subgroup" | "immature")[] = []) => {
    const result = prefix + key;
    const id = result + "-claim";
    const single = inference === "single-arm";
    const applicability = Object.fromEntries(notes.map(note => [note, limit]));
    data.bindings.push({ result, population: situation, endpoint, ...treatment, comparatorKind: single ? "none" : "placebo" });
    data.claims.push({
      id, statement, situation, ...treatment,
      kind: endpoint === ae || endpoint === stop ? "safety" : single || endpoint === care ? "rate" : "effect",
      outcome: { endpoint },
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    data.defeaters.push({
      id: result + "-limit", kind: "undercutting", status: "residual", target: { claim: id },
      basis: { result }, statement: limit,
    });
    if (single) {
      data.defeaters.push({
        id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: id },
        basis: { result },
        statement: design.noControl ?? "There was no control group. The study cannot establish how patients would have fared with another treatment.",
      });
    }
  };
}

const lung = slice([
  { id: "p50-m-symptoms", trial: "nct02716116", description: "Previously treated metastatic NSCLC with EGFR exon 20 insertions, EXCLAIM participants with baseline and follow-up symptom scores", containedIn: "p44-m-x" },
  { id: "p44-m-p", trial: "nct02716116", n: 114, description: "Platinum-pretreated patients given mobocertinib across dose escalation, expansion and EXCLAIM" },
  { id: "p44-m-x", trial: "nct02716116", n: 96, overlapsWith: ["p44-m-p"], description: "EXCLAIM extension including 86 patients also in the platinum-pretreated cohort" },
  { id: "p44-h-enrolled", trial: "nct04619004", n: 277, description: "Patients enrolled in HERTHENA-Lung01 across both schedules" },
  { id: "p44-h-fixed", trial: "nct04619004", n: 225, containedIn: "p44-h-enrolled", description: "Patients treated with fixed-dose patritumab deruxtecan" },
  { id: "p44-h-titrated", trial: "nct04619004", n: 50, containedIn: "p44-h-enrolled", description: "Patients treated on the dose escalation schedule before the arm closed" },
  { id: "p44-h-cns", trial: "nct04619004", n: 30, containedIn: "p44-h-fixed", description: "Baseline brain metastases by central review and no previous brain radiotherapy" },
  { id: "p44-h-tested", trial: "nct04619004", n: 224, containedIn: "p44-h-fixed", description: "Patients with baseline genomic data available" },
  { id: "p44-h-dep", trial: "nct04619004", n: 34, containedIn: "p44-h-tested", description: "Only EGFR-dependent resistance mechanisms identified" },
  { id: "p44-h-ind", trial: "nct04619004", n: 81, containedIn: "p44-h-tested", description: "Only EGFR-independent resistance mechanisms identified" },
  { id: "p44-h-both", trial: "nct04619004", n: 32, containedIn: "p44-h-tested", description: "Both types of resistance mechanism identified" },
  { id: "p44-h-none", trial: "nct04619004", n: 77, containedIn: "p44-h-tested", description: "No resistance-associated genomic alteration identified" },
  { id: "p44-h-io", trial: "nct04619004", n: 90, containedIn: "p44-h-fixed", description: "Previous immunotherapy" },
  { id: "p44-h-no-io", trial: "nct04619004", n: 135, containedIn: "p44-h-fixed", description: "No previous immunotherapy" },
]);

const allCauses = "Events emerging during treatment include complications of the cancer and other illnesses. Timing alone cannot establish causation.";
const attribution = "Investigators judged which events were related to treatment. Other causes can be difficult to separate in advanced lung cancer.";
const seriousness = "Seriousness reflects consequences such as admission to hospital. A severe symptom can occur without meeting those criteria.";
const previous = "Previous treatment was not randomly assigned. Differences in disease history could explain differences between these subgroups.";
const changes = "Treatment changes depend on the dose modification rules and on whether symptoms improve with supportive care.";

// Mobocertinib. The extension and the pooled analysis overlap.
const m = report(lung, "p44-m-", {
  situation: { cancer: "nsclc", phase: ["metastatic-later-line"], driverAlteration: ["egfr-exon20-insertion"] },
  drug: "mobocertinib", regimen: "160 mg once daily", inference: "single-arm",
});
const pretreated = "This pooled cohort included patients from several parts of the trial and excluded active or untreated brain metastases.";
const overlap = "Most participants also contributed to the platinum-pretreated analysis. The extension offers little independent confirmation.";
const localRead = "The investigators knew the treatment and assessed the same patients as the independent reviewers.";
const scanTiming = "Imaging schedules affect the recorded date of progression. The main report leaves the precise starting point to supplementary methods.";
const followLimit = "Median follow-up was shorter than the estimated median survival. The later part of the survival curve depends on fewer patients.";
const pending = "Follow-up ended before the survival curve reached its midpoint. A later analysis could give a different picture.";
const gut = "This rate covers severe diarrhoea. Less severe episodes may still have required supportive care or a dose change.";
const skin = "The rash rate combines grades and gives no measure of how long symptoms lasted.";
const brain = "Patients with brain metastases had received radiotherapy. This whole-body response assessment cannot establish activity in the brain.";
m("p-orr", orr, "Independent reviewers confirmed a response to mobocertinib in 28% of platinum-pretreated patients.", pretreated);
m("p-local", orr, "Investigators confirmed a response to mobocertinib in 35% of platinum-pretreated patients.", localRead);
m("p-pfs", pfs, "Among platinum-pretreated patients, median progression-free survival by independent review was 7.3 months on mobocertinib.", scanTiming);
m("p-os", os, "Median overall survival was 24.0 months in the platinum-pretreated cohort.", followLimit);
m("p-severe", ae, "Among platinum-pretreated patients, 69% experienced grade 3 or higher adverse events during mobocertinib treatment.", allCauses);
m("p-related", ae, "Among platinum-pretreated patients, 47% experienced grade 3 or higher treatment-related adverse events during mobocertinib treatment.", attribution);
m("p-serious", ae, "Among platinum-pretreated patients, 49% experienced serious adverse events of any grade during mobocertinib treatment.", seriousness);
m("p-diarrhoea", ae, "Among platinum-pretreated patients, 21% experienced grade 3 or higher treatment-related diarrhoea during mobocertinib treatment.", gut);
m("p-rash", ae, "Among platinum-pretreated patients, 45% experienced treatment-related rash of any grade during mobocertinib treatment.", skin);
m("p-reduce", ae, "Among platinum-pretreated patients, 25% had a dose reduction because of adverse events.", changes);
m("p-pfs-local", "progression-free-survival", "In platinum-pretreated advanced lung cancer with EGFR exon 20 insertions, investigators estimated median progression-free survival on mobocertinib at 7.3 months (95% CI 5.6 to 8.8).", scanTiming);
m("p-stop-diarrhoea", stop, "In the platinum-pretreated cohort with advanced lung cancer, 5 of 114 patients stopped mobocertinib because of diarrhoea.", changes);
m("p-stop-nausea", stop, "In the platinum-pretreated cohort with advanced lung cancer, 4 of 114 patients stopped mobocertinib because of nausea.", changes);
m("p-stop-vomiting", stop, "In the platinum-pretreated cohort with advanced lung cancer, 2 of 114 patients stopped mobocertinib because of vomiting.", changes);
m("p-stop-decreased-appetite", stop, "In the platinum-pretreated cohort with advanced lung cancer, 2 of 114 patients stopped mobocertinib because of decreased appetite.", changes);
m("p-stop-stomatitis", stop, "In the platinum-pretreated cohort with advanced lung cancer, 2 of 114 patients stopped mobocertinib because of stomatitis.", changes);
m("p-death", ae, "In the platinum-pretreated cohort with advanced lung cancer, 12 of 114 patients had fatal adverse events within 30 days of the last mobocertinib dose.", "Both cohorts include the same treatment-related death from cardiac failure. Timing alone does not establish the cause of the other deaths.");
m("x-stop-diarrhoea", stop, "In the EXCLAIM cohort with advanced lung cancer, 2 of 96 patients stopped mobocertinib because of diarrhoea.", changes);
m("x-stop-nausea", stop, "In the EXCLAIM cohort with advanced lung cancer, 2 of 96 patients stopped mobocertinib because of nausea.", changes);
m("x-death", ae, "In the EXCLAIM cohort with advanced lung cancer, 8 of 96 patients had fatal adverse events within 30 days of the last mobocertinib dose.", "Both cohorts include the same treatment-related death from cardiac failure. Timing alone does not establish the cause of the other deaths.");
m("p-stop", stop, "Among platinum-pretreated patients, 17% stopped mobocertinib because of adverse events.", changes);
m("x-orr", orr, "In EXCLAIM, independent reviewers confirmed a response to mobocertinib in 25% of patients.", overlap);
m("x-local", orr, "In EXCLAIM, investigators confirmed a response to mobocertinib in 32% of patients.", localRead);
m("x-pfs", pfs, "In EXCLAIM, median progression-free survival by independent review was 7.3 months on mobocertinib.", scanTiming);
m("x-os", os, "In EXCLAIM, median overall survival had yet to be reached at the cutoff.", pending);
m("x-severe", ae, "In EXCLAIM, 66% experienced grade 3 or higher adverse events during mobocertinib treatment.", allCauses);
m("x-related", ae, "In EXCLAIM, 42% experienced grade 3 or higher treatment-related adverse events during mobocertinib treatment.", attribution);
m("x-serious", ae, "In EXCLAIM, 47% experienced serious adverse events of any grade during mobocertinib treatment.", seriousness);
m("x-diarrhoea", ae, "In EXCLAIM, 16% experienced grade 3 or higher treatment-related diarrhoea during mobocertinib treatment.", gut);
m("x-rash", ae, "In EXCLAIM, 45% experienced treatment-related rash of any grade during mobocertinib treatment.", skin);
m("x-reduce", ae, "In EXCLAIM, 22% had a dose reduction because of adverse events.", changes);
m("x-stop", stop, "In EXCLAIM, 10% stopped mobocertinib because of adverse events.", changes);
m("io", orr, "Independent reviewers confirmed a response to mobocertinib in 24% of platinum-pretreated patients with prior immunotherapy.", previous);
m("no-io", orr, "Independent reviewers confirmed a response to mobocertinib in 31% of platinum-pretreated patients without prior immunotherapy.", previous);
m("tki", orr, "Independent reviewers confirmed a response to mobocertinib in 21% of platinum-pretreated patients with prior EGFR inhibitor treatment.", previous);
m("no-tki", orr, "Independent reviewers confirmed a response to mobocertinib in 31% of platinum-pretreated patients without prior EGFR inhibitor treatment.", previous);
m("brain", orr, "Independent reviewers confirmed a response to mobocertinib in 18% of platinum-pretreated patients with brain metastases at baseline.", brain);
m("no-brain", orr, "Independent reviewers confirmed a response to mobocertinib in 34% of platinum-pretreated patients without brain metastases at baseline.", brain);

// HERTHENA-Lung01 reported the two schedules separately and stopped enrolment to uptitration early.
const herthena: Design = {
  situation: { cancer: "nsclc", phase: ["metastatic-later-line"], driverAlteration: ["egfr-sensitizing"], performanceStatus: ["0-1"] },
  drug: "patritumab-deruxtecan", regimen: "5.6 mg/kg every three weeks", inference: "single-arm",
  noControl: "This estimate describes one schedule without a concurrent standard treatment control. The other dosing arm closed early.",
};
const h = report(lung, "p44-h-", herthena);
h("ild-1", ae, "In HERTHENA-Lung01 for previously treated advanced lung cancer, 1 of 225 patients on fixed-dose patritumab deruxtecan had adjudicated grade 1 drug-related interstitial lung disease.", "The review committee assessed suspected cases. Small counts make each grade-specific estimate uncertain.");
h("ild-2", ae, "In HERTHENA-Lung01 for previously treated advanced lung cancer, 8 of 225 patients on fixed-dose patritumab deruxtecan had adjudicated grade 2 drug-related interstitial lung disease.", "The review committee assessed suspected cases. Small counts make each grade-specific estimate uncertain.");
h("ild-3", ae, "In HERTHENA-Lung01 for previously treated advanced lung cancer, 2 of 225 patients on fixed-dose patritumab deruxtecan had adjudicated grade 3 drug-related interstitial lung disease.", "The review committee assessed suspected cases. Small counts make each grade-specific estimate uncertain.");
h("ild-5", ae, "In HERTHENA-Lung01 for previously treated advanced lung cancer, 1 of 225 patients on fixed-dose patritumab deruxtecan had adjudicated grade 5 drug-related interstitial lung disease.", "The review committee assessed suspected cases. Small counts make each grade-specific estimate uncertain.");
const titrated = report(lung, "p44-h-", { ...herthena, regimen: "Uptitration from 3.2 to 4.8 to 6.4 mg/kg" });
const genotype = report(lung, "p44-h-", { ...herthena, assay: "Oncomine Comprehensive Assay v3 in tissue and GuardantOMNI in blood" });
const benchmark = "The response interval included the historical benchmark. The benchmark came from patients with different previous treatment and mutation profiles.";
const scans = "After the initial treatment period, scans were less frequent. This can delay detection of progression.";
const selection = "The trial required good performance status and excluded symptomatic brain metastases. Survival may differ outside this group.";
const closed = "Enrolment to this arm stopped early following a review of another study. Its small sample limits precision.";
const intracranial = "This exploratory analysis included mostly patients without measurable target lesions in the brain. Small lesions can be hard to assess on CT.";
const genomic = "The assays may miss resistance mechanisms. The small groups cannot establish that a specific mechanism predicts benefit.";
const blood = "The investigators grouped related blood count abnormalities. This rate alone cannot tell how often they caused infection or bleeding.";
const lungRisk = "The study excluded people with previous or current interstitial lung disease. The rate may differ in people with pre-existing lung damage.";
h("orr", orr, "Central review confirmed a response in 29.8% of patients receiving fixed-dose patritumab deruxtecan.", benchmark);
h("pfs", pfs, "Median progression-free survival was 5.5 months with fixed-dose patritumab deruxtecan.", scans);
h("os", os, "Median overall survival was 11.9 months with fixed-dose patritumab deruxtecan.", selection);
titrated("titrated", orr, "A response was confirmed in 16.0% of patients treated with increasing doses of patritumab deruxtecan.", closed);
h("cns", orr, "Among patients with brain metastases and no previous brain radiotherapy, central review found an objective response in the brain in 10 of 30 patients.", intracranial, ["subgroup", "analysis"]);
h("cns-cr", cr, "Among patients with brain metastases and no previous brain radiotherapy, central review found an intracranial complete response in 9 of 30 patients.", intracranial, ["subgroup", "analysis"]);
h("cns-pr", orr, "Among patients with brain metastases and no previous brain radiotherapy, central review found an intracranial partial response in 1 of 30 patients.", intracranial, ["subgroup", "analysis"]);
genotype("dep", orr, "A response to patritumab deruxtecan was confirmed in 11 of 34 patients with only EGFR-dependent resistance.", genomic, ["subgroup"]);
genotype("ind", orr, "A response to patritumab deruxtecan was confirmed in 22 of 81 patients with only EGFR-independent resistance.", genomic, ["subgroup"]);
genotype("both", orr, "A response to patritumab deruxtecan was confirmed in 12 of 32 patients with both EGFR-dependent and EGFR-independent resistance.", genomic, ["subgroup"]);
genotype("none", orr, "A response to patritumab deruxtecan was confirmed in 21 of 77 patients with no identified resistance alterations.", genomic, ["subgroup"]);
h("severe", ae, "Grade 3 or higher adverse events occurred in 64.9% of patients receiving fixed-dose patritumab deruxtecan.", allCauses);
h("grade4", ae, "Grade 4 or higher adverse events occurred in 28.9% of patients receiving fixed-dose patritumab deruxtecan.", allCauses);
h("platelets", ae, "Grade 3 or higher thrombocytopenia was reported in 20.9% of patients receiving fixed-dose patritumab deruxtecan.", blood);
h("neutropenia", ae, "Grade 3 or higher neutropenia was reported in 19.1% of patients receiving fixed-dose patritumab deruxtecan.", blood);
h("pause", ae, "Adverse events were associated with dose interruption in 40.4% of patients receiving fixed-dose patritumab deruxtecan.", changes);
h("reduce", ae, "Adverse events were associated with dose reduction in 21.3% of patients receiving fixed-dose patritumab deruxtecan.", changes);
h("stop", stop, "Adverse events were associated with treatment discontinuation in 7.1% of patients receiving fixed-dose patritumab deruxtecan.", changes);
h("fatal", ae, "Treatment-related adverse events were associated with death in 4 of 225 patients receiving fixed-dose patritumab deruxtecan.", attribution);
h("ild", ae, "Independent review attributed interstitial lung disease to patritumab deruxtecan in 12 of 225 patients.", lungRisk);
h("io", ae, "Adjudicated drug-related interstitial lung disease occurred in 8% of patients with previous immunotherapy during treatment with patritumab deruxtecan.", previous, ["subgroup"]);
h("no-io", ae, "Adjudicated drug-related interstitial lung disease occurred in 4% of patients without previous immunotherapy during treatment with patritumab deruxtecan.", previous, ["subgroup"]);

// SORAYA. Keep central review separate from the larger investigator assessment.
const ovarian = slice([
  { id: "p44-s-bicr", trial: "soraya", n: 96, containedIn: "ovrec-soraya", description: "Patients evaluable by blinded independent central review" },
]);
const s = report(ovarian, "p44-s-", {
  situation: frHighAfterBev, drug: "mirvetuximab-soravtansine", assay: "Ventana FOLR1 assay", inference: "single-arm",
});
const central = "Fewer patients were evaluable by central review than by investigator assessment. The two readings cover overlapping populations.";
const grades = "The report separates events by severity. A patient could have more than one event, so the percentages cannot simply be added.";
const eyes = "Patients used preventive eye drops and underwent eye assessments. The rate could differ with less monitoring or other preventive care.";
const cytopenia = "These were investigator-attributed blood count changes in patients who had already received chemotherapy. Prior treatment can affect blood counts.";
s("central-cr", cr, "Central review confirmed a complete response to mirvetuximab soravtansine in 6 of 96 evaluable patients.", central);
s("central-pr", orr, "Central review confirmed a partial response to mirvetuximab soravtansine in 23 of 96 evaluable patients.", central);
s("grade3", ae, "At least one grade 3 treatment-related event occurred in 28% of patients receiving mirvetuximab soravtansine.", grades);
s("grade4", ae, "A grade 4 treatment-related event occurred in 1% of patients receiving mirvetuximab soravtansine.", grades);
s("cornea3", ae, "Grade 3 keratopathy was reported in 8% of patients receiving mirvetuximab soravtansine.", eyes);
s("cornea4", ae, "Grade 4 keratopathy was reported in 1% of patients receiving mirvetuximab soravtansine.", eyes);
s("platelets", ae, "Treatment-related thrombocytopenia occurred in 9% of patients receiving mirvetuximab soravtansine.", cytopenia);
s("platelets3", ae, "Grade 3 treatment-related thrombocytopenia occurred in 2% of patients receiving mirvetuximab soravtansine.", cytopenia);
s("anaemia", ae, "Treatment-related anaemia occurred in 8% of patients receiving mirvetuximab soravtansine.", cytopenia);
s("anaemia3", ae, "Grade 3 treatment-related anaemia occurred in 1% of patients receiving mirvetuximab soravtansine.", cytopenia);
s("serious", ae, "Serious treatment-related events of grade 3 or higher occurred in 9% of patients receiving mirvetuximab soravtansine.", seriousness);
s("delay", ae, "Treatment-related adverse events delayed dosing in 33% of patients receiving mirvetuximab soravtansine.", changes);
s("reduce", ae, "Treatment-related adverse events led to dose reduction in 20% of patients receiving mirvetuximab soravtansine.", changes);

// AEGEAN. The interim test complements the existing estimate in the resected population.
const resected = slice([
  { id: "p44-a-adj", trial: "nct03800134", containedIn: "aegean-safety", description: "Patients who received adjuvant treatment after surgery" },
]);
const surgery: Situation = { cancer: "nsclc", phase: ["neoadjuvant"], lungStage: ["II", "IIIA", "IIIB"], stagingEdition: ["ajcc-8"] };
const a = report(resected, "p44-a-", {
  situation: { ...surgery, driverAlteration: ["no-egfr-alk"] }, drug: "durvalumab", inference: "randomized-comparison",
});
const adj = report(resected, "p44-a-", { situation: surgery, drug: "durvalumab", inference: "randomized-subgroup" });
const boundary = "Only patients who underwent resection contributed. The interim analysis had a stricter threshold for multiple testing and follow-up continues.";
const nodes = "The interim report gives the direction across nodal groups without an interaction test. The size of the effect could differ.";
const postSurgery = "Response at surgery was measured after randomisation and could itself depend on treatment. This exploratory comparison cannot isolate the value of adjuvant therapy.";
const censoring = "The testing sequence prevented a formal overall survival test at this interim analysis. Censoring selected causes of death can also affect the estimate.";
const cause = "Investigators assigned the cause of death. Misclassification and censoring deaths from other causes could change this exploratory result.";
const later = "Later therapy was not assigned by the trial. The need and opportunity for further treatment depend on progression and survival.";
const adjuvant = "Patients reaching adjuvant treatment tended to have better baseline performance status. Selection after randomisation limits the comparison.";
a("dfs-test", dfs, "In patients who had resection, the interim disease-free survival comparison missed its significance threshold (P = 0.0137, boundary 0.0123).", boundary, ["immature"]);
a("efs-nodes", efs, "The authors reported that event-free survival favoured durvalumab in both single-station and multi-station nodal disease.", nodes, ["immature"]);
a("efs-pcr", efs, "The authors reported that event-free survival favoured durvalumab with and without a pathologic complete response.", postSurgery, ["analysis"]);
a("dfs-pcr", dfs, "Investigators described a larger difference in disease-free survival favouring durvalumab among patients with a pathologic complete response.", postSurgery, ["analysis"]);
a("os-sensitivity", os, "Overall survival still numerically favoured durvalumab when the investigators censored deaths from COVID-19.", censoring, ["immature"]);
a("specific", specific, "The exploratory analysis of lung cancer–specific survival favoured durvalumab.", cause, ["analysis"]);
a("subsequent", care, "After discontinuation, 19.4% in the durvalumab arm and 29.7% in the placebo arm received subsequent anticancer therapy.", later);
a("immunotherapy", care, "After discontinuation, 7.4% in the durvalumab arm and 16.8% in the placebo arm received subsequent immunotherapy.", later);
adj("completion", care, "Among patients receiving adjuvant treatment, 68.6% in the durvalumab arm and 63.7% in the placebo arm completed it.", adjuvant, ["subgroup"]);
adj("severe", ae, "During adjuvant treatment, the highest adverse event grade was 3 or 4 in 15.4% of the durvalumab arm and 10.6% of the placebo arm.", adjuvant, ["subgroup"]);

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung,
  "ovarian-recurrent": ovarian,
  "nsclc-resected": resected,
};

export function registerPool44([name, target]: readonly [string, SliceAddition]) {
  const extra = additions[name];
  if (!extra) return;
  target.cohorts.push(...extra.cohorts);
  target.bindings.push(...extra.bindings);
  target.claims.push(...extra.claims);
  target.defeaters.push(...extra.defeaters);
}
