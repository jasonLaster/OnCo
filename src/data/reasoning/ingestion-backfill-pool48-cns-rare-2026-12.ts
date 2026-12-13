import type { ClaimInput, Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML responses, SHA-256 before parsing.
// PMC13279265 5648c801051b1ab0c58ab9c0e13f6d179f6a17b7a901d98958f9420c8b36889a
// PMC11922736 0bf7cfa3a28b722ce92f8cc433782fbd3c3d7940afa984777d4f124df760238f
// PMC11735388 a77896a715197e98138c833c8fff0664609550f1e0608480a0f32a90e055d2b7
// PMC8478403 90c07f936bc8445a91ae8a0cc2eadf768b7ddd8bc67678336c393e15261cf97c

// As in pool 28, use the brain tumour registry. These claims are restricted to
// DIPG/DMG and do not feed a glioblastoma treatment decision.
const brain: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p48-bio", trial: "biomede", n: 233, description: "BIOMEDE randomised population" },
    { id: "p48-bio-historical", overlapsWith: ["p48-bio"], description: "BIOMEDE randomised population compared with 66 historical controls" },
    { id: "p48-bio-erlotinib", containedIn: "p48-bio", n: 36, description: "Assigned to erlotinib with radiotherapy" },
    { id: "p48-bio-everolimus", containedIn: "p48-bio", n: 95, description: "Assigned to everolimus with radiotherapy" },
    { id: "p48-bio-dasatinib", containedIn: "p48-bio", n: 102, description: "Assigned to dasatinib with radiotherapy" },
    { id: "p48-bio-imaging", containedIn: "p48-bio", description: "Patients with a reported best radiological response" },
    { id: "p48-bio-markers", containedIn: "p48-bio", description: "Patients with available marker data for the respective prognostic analyses" },
    { id: "p48-bio-signature", containedIn: "p48-bio", overlapsWith: ["p48-bio-everolimus", "p48-bio-dasatinib"], description: "Everolimus and dasatinib recipients in the exploratory expression analysis" },
    { id: "p48-bio-biopsy", trial: "biomede", n: 157, overlapsWith: ["p48-bio"], description: "Biopsies selected for central review of procedural outcomes" },

    { id: "p48-bc", trial: "brainchild-03", n: 23, description: "All patients enrolled in BrainChild-03 arm C" },
    { id: "p48-bc-treated", containedIn: "p48-bc", n: 21, description: "Patients receiving at least one ventricular infusion" },
    { id: "p48-bc-before", containedIn: "p48-bc-treated", n: 9, description: "First infusion before progression" },
    { id: "p48-bc-after", containedIn: "p48-bc-treated", n: 12, description: "First infusion after progression" },
    { id: "p48-bc-mri", containedIn: "p48-bc-treated", n: 18, overlapsWith: ["p48-bc-before", "p48-bc-after"], description: "Patients evaluable by MRI" },
    { id: "p48-bc-mri-prior", containedIn: ["p48-bc-mri", "p48-bc-after"], description: "Patients evaluable by MRI with progression before treatment" },
    { id: "p48-bc-dr2", containedIn: "p48-bc-treated", n: 6, description: "Patients evaluable for dose-limiting toxicity on the second dose regimen" },

    { id: "p48-gd", trial: "nct04196413", n: 11, description: "Arm A participants treated intravenously on study" },
    { id: "p48-gd-pontine", containedIn: "p48-gd", n: 9, description: "Treated patients with pontine tumours" },
    { id: "p48-gd-spinal", containedIn: "p48-gd", n: 2, description: "Treated patients with spinal tumours" },
    { id: "p48-gd-dl1", containedIn: "p48-gd-pontine", n: 3, description: "Lower intravenous dose, all with pontine disease" },
    { id: "p48-gd-dl2", containedIn: "p48-gd", n: 8, overlapsWith: ["p48-gd-pontine", "p48-gd-spinal"], description: "Higher intravenous dose, both sites represented" },
    { id: "p48-gd-icv", containedIn: "p48-gd", n: 9, overlapsWith: ["p48-gd-pontine", "p48-gd-spinal"], description: "Patients selected for subsequent ventricular infusions" },
    { id: "p48-gd-cr", containedIn: "p48-gd-pontine", n: 1, description: "The individual with an ongoing complete response at cutoff" },
  ],
};

const gist: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p48-voy-third", containedIn: "gist-voyager", n: 408, description: "Third-line treatment after two kinase inhibitors" },
    { id: "p48-voy-fourth", containedIn: "gist-voyager", n: 68, description: "Fourth-line treatment after three kinase inhibitors" },
    { id: "p48-voy-asia", containedIn: "gist-voyager", n: 121, description: "Patients recruited in Asia" },
    { id: "p48-voy-mut", containedIn: "gist-voyager", n: 13, description: "PDGFRA D842V detected in baseline circulating tumour DNA" },
    { id: "p48-voy-excluded", containedIn: "gist-voyager", description: "Remaining patients after excluding detected D842V, including unknown mutation status" },
    { id: "p48-voy-safety", containedIn: "gist-voyager", description: "Patients who received at least one dose of study drug" },
    { id: "p48-voy-responders", containedIn: "gist-voyager", description: "Responders in either randomised arm" },
    { id: "p48-voy-cross", containedIn: "gist-voyager", n: 99, description: "Patients crossing from regorafenib to avapritinib" },
    { id: "p48-voy-cross-treated", containedIn: "p48-voy-cross", n: 96, description: "Patients who took avapritinib after crossover" },
  ],
};

const limits = {
  historical: "The controls came from an earlier period. BIOMEDE stopped for futility and did not establish longer survival against those controls.",
  origin: "Survival from the diagnostic scan includes time before biopsy and treatment.",
  allocation: "Biomarkers determined which drugs could be assigned. The overall comparison cannot establish a pairwise difference.",
  pooled: "This summary combines treatment groups with different biomarker profiles and cannot isolate the effect of one drug.",
  clinical: "Clinical improvement could be temporary. The treating teams knew which treatment patients received.",
  imaging: "Treating physicians read the scans. Changes after radiotherapy can resemble tumour growth.",
  marker: "The analysis compares patients with different tumour markers. It cannot establish which drug works better.",
  histone: "The interval includes no association. The histone association weakened after adjustment for other factors including TP53.",
  signature: "The exploratory expression analysis excluded erlotinib and does not validate a test for selecting treatment.",
  procedure: "Only a sample of biopsies underwent central review. The study used selected or specially trained neurosurgeons.",
  bcTime: "Two enrolled patients progressed before infusion. The treated and enrolled groups have different starting points.",
  diagnosis: "Patients had to survive through radiotherapy and enrolment. Time before study treatment contributes to this estimate.",
  progression: "Timing relative to progression was not randomised. This small comparison cannot determine when to start treatment.",
  bcMRI: "Only patients who received enough infusions for MRI assessment contributed. Stable imaging alone cannot establish benefit.",
  attribution: "The safety analysis counted events judged at least possibly related to therapy. The tumour itself can cause similar symptoms.",
  bleeding: "This patient had progression before the first infusion. A single haemorrhage gives little precision about risk.",
  gdTime: "Rapid progression prevented some enrollees from receiving treatment. Survival before enrolment contributes to estimates from diagnosis.",
  selected: "Further infusions depended on early benefit or stability and recovery from toxicity. These patients were selected after treatment began.",
  neurologic: "Tumour inflammation required intensive monitoring and support. The frequency after one infusion need not apply to later infusions.",
  vascular: "The bleeding occurred in an area with a known vascular anomaly. The study cannot determine whether treatment changed that risk.",
  dose: "The dose groups were small and enrolled sequentially. Severe cytokine release limited the higher dose.",
  individual: "A continuing response in one person cannot estimate how often a complete response occurs or how long it will last.",
  voyTime: "The report does not specify the time origin. The primary result does not establish that the treatments are equivalent.",
  voySub: "This subgroup analysis cannot establish that treatment effects differ across groups. The report gives no interaction test for this comparison.",
  voyMut: "Very few patients had detectable D842V. Subgroup estimates are imprecise and cannot establish an interaction.",
  response: "Responses were assessed centrally. Tumour shrinkage does not establish that patients lived longer.",
  responders: "Response was measured after treatment began. Comparing only responders loses the protection of randomisation.",
  crossover: "Only patients who crossed after progression contributed. Investigators assessed these outcomes without a concurrent control.",
  voySafety: "Safety counted patients who started treatment. Patients and clinicians knew which drug was given.",
};

const dipg = { cancer: "dipg-dmg" };
const tumour = { cancer: "gist" };
const rt: InterventionItem = { kind: "radiotherapy", id: "brainstem-radiotherapy" };
const strategy: InterventionItem = { kind: "strategy", id: "biomede-biomarker-directed-treatment" };
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];
type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  inference: Inference;
  noControl?: string;
};

function single(intervention: InterventionItem[], noControl: string): Arm {
  return { intervention, comparator: [], comparatorKind: "none", inference: "single-arm", noControl };
}
const oneArm = "This estimate describes one BIOMEDE arm alone. It cannot establish benefit over radiotherapy alone.";
const combined = "The pooled BIOMEDE results do not include a concurrent control receiving radiotherapy alone.";
const gdLimit = "All treated participants received GD2 CAR T cells. There was no concurrent control group.";
const gd = (qualifier: string) => single([{ kind: "drug", id: "gd2-cart-stanford", qualifier }], gdLimit);
const comparison: Arm = { intervention: ["avapritinib"], comparator: ["regorafenib"], comparatorKind: "active", inference: "randomized-comparison" };
const arms = {
  history: { intervention: [strategy], comparator: [{ kind: "strategy", id: "historical-dipg-care" }], comparatorKind: "active", inference: "observational-comparison" },
  bio: single([strategy], combined),
  omnibus: { intervention: [strategy], comparator: [], comparatorKind: "none", inference: "rate-description" },
  erlotinib: single(["erlotinib", rt], oneArm),
  dasatinib: single(["dasatinib", rt], oneArm),
  everolimus: single(["everolimus", rt], oneArm),
  biomarker: { intervention: ["everolimus", rt], comparator: ["dasatinib", rt], comparatorKind: "active", inference: "randomized-comparison" },
  prognosis: { intervention: [strategy], comparator: [], comparatorKind: "none", inference: "prognostic-association" },
  biopsy: single([{ kind: "procedure", id: "brainstem-biopsy" }], "There was no unbiopsied comparison group for the procedural safety analysis."),
  bc: single(["scri-carb7h3"], "BrainChild-03 arm C had no control group. It cannot establish the effect of these cells compared with other care."),
  gd: gd("Intravenous therapy with subsequent ventricular infusions for selected patients"),
  gd1: gd("Intravenous dose level one"),
  gd2: gd("Intravenous dose level two"),
  icv: gd("First ventricular infusion after intravenous therapy"),
  voy: comparison,
  mut: comparison,
  cross: single(["avapritinib"], "The crossover group had no control group continuing regorafenib after progression."),
  responder: { ...comparison, inference: "observational-comparison" },
  safety: { ...comparison, inference: "rate-description" },
} satisfies Record<string, Arm>;

type Reading = { timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"]; subgroup?: string; analysis?: string; imprecise?: string };

function report(target: SliceAddition, prefix: string) {
  return (key: string, arm: keyof typeof arms, endpoint: Endpoint, statement: string, limit: keyof typeof limits, reading: Reading = {}) => {
    const result = prefix + key;
    const id = result + "-claim";
    const contrast: Arm = arms[arm];
    const { intervention, comparator, comparatorKind, inference, noControl } = contrast;
    const situation = target === brain ? dipg : arm === "mut" ? { ...tumour, gistGenotype: ["pdgfra-d842v" as const] } : tumour;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const { timeOrigin, ...applicability } = reading;
    target.bindings.push({ result, population: situation, intervention, comparator, comparatorKind, endpoint });
    target.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : arm === "prognosis" ? "prognosis" : inference === "randomized-comparison" ? "effect" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    function qualify(suffix: string, reason: string) {
      target.defeaters.push({
        id: result + "-" + suffix, kind: "undercutting", status: "open", statement: reason,
        target: { claim: id }, basis: { result },
      });
    }
    if (noControl) qualify("no-control", noControl);
    qualify("scope", limits[limit]);
  };
}

const bio = report(brain, "p48-bio-");
const bc = report(brain, "p48-bc-");
const gd2 = report(brain, "p48-gd-");
const voy = report(gist, "p48-voy-");

// BIOMEDE (PMID 42032072)
bio("biopsy", "history", "overall-survival",
  "In BIOMEDE, median survival from biopsy was 11.1 months, compared with 10.8 months in the historical cohort.", "historical", { timeOrigin: "sample-collection" });
bio("erlotinib-biopsy", "erlotinib", "overall-survival",
  "In BIOMEDE, median survival from biopsy was 9.7 months with erlotinib and radiotherapy. The comparison with historical controls showed no significant difference.", "historical", { timeOrigin: "sample-collection" });
bio("erlotinib-diagnosis", "erlotinib", "overall-survival",
  "In the BIOMEDE erlotinib group, median survival from diagnosis on imaging was 10.3 months.", "origin", { timeOrigin: "diagnosis" });
bio("erlotinib-stop", "erlotinib", "treatment-discontinuation",
  "In BIOMEDE, 20% stopped erlotinib because of toxicity.", "allocation");
bio("dasatinib-biopsy", "dasatinib", "overall-survival",
  "In BIOMEDE, median survival from biopsy was 9.9 months with dasatinib and radiotherapy. The comparison with historical controls showed no significant difference.", "historical", { timeOrigin: "sample-collection" });
bio("dasatinib-diagnosis", "dasatinib", "overall-survival",
  "In the BIOMEDE dasatinib group, median survival from diagnosis on imaging was 10.5 months.", "origin", { timeOrigin: "diagnosis" });
bio("dasatinib-stop", "dasatinib", "treatment-discontinuation",
  "In BIOMEDE, 14% stopped dasatinib because of toxicity.", "allocation");
bio("everolimus-biopsy", "everolimus", "overall-survival",
  "In BIOMEDE, median survival from biopsy was 11.9 months with everolimus and radiotherapy. The comparison with historical controls showed no significant difference.", "historical", { timeOrigin: "sample-collection" });
bio("everolimus-diagnosis", "everolimus", "overall-survival",
  "In the BIOMEDE everolimus group, median survival from diagnosis on imaging was 12.1 months.", "origin", { timeOrigin: "diagnosis" });
bio("everolimus-stop", "everolimus", "treatment-discontinuation",
  "In BIOMEDE, 3% stopped everolimus because of toxicity.", "allocation");
bio("pfs", "omnibus", "progression-free-survival",
  "The overall test across the BIOMEDE groups showed no significant difference in progression-free survival (p = 0.89).", "allocation");
bio("stop-test", "omnibus", "treatment-discontinuation",
  "In BIOMEDE, the frequency of treatment discontinuation for toxicity differed across the treatment groups (p = 0.004).", "allocation");
bio("beyond-two", "bio", "overall-survival",
  "In BIOMEDE, 19 patients (8%) survived longer than two years.", "pooled");
bio("clinical-improved", "bio", "objective-response",
  "In BIOMEDE, clinical status improved in 75% during first-line treatment.", "clinical", { analysis: limits.clinical });
bio("clinical-stable", "bio", "objective-response",
  "In BIOMEDE, clinical status remained stable in 19% during first-line treatment.", "clinical", { analysis: limits.clinical });
bio("clinical-declined", "bio", "clinical-progression",
  "In BIOMEDE, clinical status deteriorated in 6% during first-line treatment.", "clinical", { analysis: limits.clinical });
bio("scan-improved", "bio", "objective-response",
  "In BIOMEDE, treating physicians reported improvement on imaging in 121 patients (54%).", "imaging", { analysis: limits.imaging });
bio("scan-stable", "bio", "objective-response",
  "In BIOMEDE, treating physicians reported stable disease on imaging in 70 patients (31%).", "imaging", { analysis: limits.imaging });
bio("scan-pd", "bio", "clinical-progression",
  "In BIOMEDE, treating physicians reported progression on imaging in 32 patients (14%).", "imaging", { analysis: limits.imaging });
bio("tp53", "prognosis", "overall-survival",
  "In BIOMEDE, a TP53 mutation was associated with a higher hazard of death after adjustment (hazard ratio 2.84, 95% CI 1.92–4.20).", "marker", { timeOrigin: "randomization", analysis: limits.marker });
bio("h33", "prognosis", "overall-survival",
  "In BIOMEDE, the unadjusted hazard ratio for death with H3.3K27M versus wild-type H3 was 1.28 (95% CI 0.81–2.03).", "histone", { timeOrigin: "randomization", analysis: limits.histone, imprecise: "The interval includes a lower and a higher hazard." });
bio("h31", "prognosis", "overall-survival",
  "In BIOMEDE, the unadjusted hazard ratio for death with H3.1K27M versus wild-type H3 was 0.81 (95% CI 0.46–1.42).", "histone", { timeOrigin: "randomization", analysis: limits.histone, imprecise: "The interval includes a lower and a higher hazard." });
bio("signature", "biomarker", "objective-response",
  "In BIOMEDE, the exploratory interaction test for PI3K/AKT/MTOR signature expression and treatment response was inconclusive (p = 0.1085).", "signature", { analysis: limits.signature });
bio("severe", "bio", "adverse-event",
  "In BIOMEDE, 78% of patients experienced grade 3 or 4 adverse events during treatment.", "pooled");
bio("neuro", "biopsy", "adverse-event",
  "Neurological worsening was reported in 38 patients among 157 centrally reviewed BIOMEDE biopsies.", "procedure");
bio("early", "biopsy", "adverse-event",
  "Neurological worsening within 48 hours was reported in 27 patients among 157 centrally reviewed BIOMEDE biopsies.", "procedure");

// BrainChild-03, arm C (PMID 39775044)
bc("os-enrolled", "bc", "overall-survival",
  "In BrainChild-03 arm C, median survival among all enrollees was 11.4 months from enrolment.", "bcTime", { timeOrigin: "registration" });
bc("os-enrolled-dx", "bc", "overall-survival",
  "Among all enrollees in BrainChild-03 arm C, median time from diagnosis to death or last contact was 19.5 months.", "diagnosis", { timeOrigin: "diagnosis" });
bc("os-infusion", "bc", "overall-survival",
  "Among treated patients in BrainChild-03 arm C, median survival was 10.7 months from first infusion.", "bcTime", { timeOrigin: "start-of-treatment" });
bc("os-treated-dx", "bc", "overall-survival",
  "Among treated patients in BrainChild-03 arm C, median time from diagnosis to death or last contact was 19.8 months. Three were still alive.", "diagnosis", { timeOrigin: "diagnosis" });
bc("wait", "bc", "time-to-treatment",
  "For treated BrainChild-03 participants, the median wait from enrolment to first infusion was 1.4 months.", "bcTime", { timeOrigin: "registration" });
bc("before-wait", "bc", "time-to-treatment",
  "For patients starting BrainChild-03 therapy before progression, median time from diagnosis to first infusion was 6.6 months.", "progression", { timeOrigin: "diagnosis", subgroup: limits.progression });
bc("before-os-infusion", "bc", "overall-survival",
  "For patients starting BrainChild-03 therapy before progression, median survival was 13.6 months from first infusion.", "progression", { timeOrigin: "start-of-treatment", subgroup: limits.progression, analysis: limits.progression });
bc("before-os-dx", "bc", "overall-survival",
  "For patients starting BrainChild-03 therapy before progression, median time to death or last contact was 19.5 months from diagnosis.", "progression", { timeOrigin: "diagnosis", subgroup: limits.progression, analysis: limits.progression });
bc("after-wait", "bc", "time-to-treatment",
  "For patients starting BrainChild-03 therapy after progression, median time from diagnosis to first infusion was 10.3 months.", "progression", { timeOrigin: "diagnosis", subgroup: limits.progression });
bc("after-os-infusion", "bc", "overall-survival",
  "For patients starting BrainChild-03 therapy after progression, median survival was 9.4 months from first infusion.", "progression", { timeOrigin: "start-of-treatment", subgroup: limits.progression, analysis: limits.progression });
bc("after-os-dx", "bc", "overall-survival",
  "For patients starting BrainChild-03 therapy after progression, median time to death or last contact was 20.1 months from diagnosis.", "progression", { timeOrigin: "diagnosis", subgroup: limits.progression, analysis: limits.progression });
bc("pr", "bc", "objective-response",
  "In BrainChild-03, 1 of 18 evaluable patients had a partial response as their best MRI result (6%).", "bcMRI");
bc("stable", "bc", "objective-response",
  "In BrainChild-03, 15 of 18 evaluable patients had stable disease as their best MRI result (83%).", "bcMRI");
bc("progression", "bc", "clinical-progression",
  "In BrainChild-03, 2 of 18 evaluable patients had progressive disease as their best MRI result (11%).", "bcMRI");
bc("prior-control", "bc", "objective-response",
  "Among evaluable BrainChild-03 patients with prior progression, 88.9% had stable disease or a partial response as their best MRI result.", "bcMRI", { subgroup: limits.bcMRI });
bc("headache", "bc", "adverse-event",
  "In BrainChild-03, 17 of 21 treated patients had headaches considered at least possibly related to treatment (81%).", "attribution");
bc("nausea", "bc", "adverse-event",
  "In BrainChild-03, 17 of 21 treated patients had nausea or vomiting considered at least possibly related to treatment (81%).", "attribution");
bc("fatigue", "bc", "adverse-event",
  "In BrainChild-03, 13 of 21 treated patients had fatigue considered at least possibly related to treatment (62%).", "attribution");
bc("fever", "bc", "adverse-event",
  "In BrainChild-03, 12 of 21 treated patients had fever considered at least possibly related to treatment (57%).", "attribution");
bc("grade-headache", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 headache in 2 treated patients (10%).", "attribution");
bc("grade-ataxia", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 ataxia in 1 treated patient (5%).", "attribution");
bc("grade-hydrocephalus", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 hydrocephalus in 1 treated patient (5%).", "attribution");
bc("grade-weakness", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 unilateral muscle weakness in 2 treated patients (10%).", "attribution");
bc("grade-nausea", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 nausea in 1 treated patient (5%).", "attribution");
bc("grade-vomiting", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 vomiting in 1 treated patient (5%).", "attribution");
bc("grade-haemorrhage", "bc", "adverse-event",
  "BrainChild-03 reported grade 4 intratumoural haemorrhage in 1 treated patient (5%).", "bleeding");
bc("grade-fever", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 fever in 1 treated patient (5%).", "attribution");
bc("grade-neck", "bc", "adverse-event",
  "BrainChild-03 reported grade 3 neck pain in 1 treated patient (5%).", "attribution");
bc("dlt", "bc", "adverse-event",
  "In BrainChild-03, a dose-limiting intratumoural haemorrhage led to expansion of the second regimen to six patients.", "bleeding");

// GD2 CAR T cells, arm A (PMID 39537919)
gd2("wait", "gd", "time-to-treatment",
  "Among treated patients, median time from enrolment to the intravenous GD2 CAR T infusion was 22.9 days.", "gdTime", { timeOrigin: "registration" });
gd2("icv", "gd", "treatment-received",
  "Of 11 patients treated intravenously, 9 showed clinical or imaging benefit and received further GD2 CAR T cells into the ventricles.", "selected");
gd2("os", "gd", "overall-survival",
  "In the GD2 CAR T study, median survival from diagnosis was 20.6 months for all treated patients.", "gdTime", { timeOrigin: "diagnosis" });
gd2("os-pontine", "gd", "overall-survival",
  "In the GD2 CAR T study, median survival from diagnosis was 17.6 months for patients with pontine tumours.", "gdTime", { timeOrigin: "diagnosis", subgroup: limits.gdTime });
gd2("os-spinal", "gd", "overall-survival",
  "In the GD2 CAR T study, median survival from diagnosis was 31.96 months for patients with spinal tumours.", "gdTime", { timeOrigin: "diagnosis", subgroup: limits.gdTime });
gd2("tian", "gd", "adverse-event",
  "After intravenous GD2 CAR T cells, 91% of treated patients developed tumour inflammation-associated neurotoxicity.", "neurologic");
gd2("tian-icv", "icv", "adverse-event",
  "After the first ventricular infusion of GD2 CAR T cells, 100% of recipients developed tumour inflammation-associated neurotoxicity.", "selected");
gd2("tian-pontine", "gd", "adverse-event",
  "Among patients with pontine tumours, 100% developed tumour inflammation-associated neurotoxicity after intravenous GD2 CAR T cells.", "neurologic", { subgroup: limits.neurologic });
gd2("bleeding", "gd", "adverse-event",
  "One of 11 treated patients had a grade 5 intratumoural haemorrhage during the GD2 CAR T study.", "vascular");
gd2("crs-dl1", "gd1", "adverse-event",
  "At the lower intravenous GD2 CAR T dose, 3 patients experienced cytokine release syndrome (100%).", "dose", { subgroup: limits.dose });
gd2("icans-dl1", "gd1", "adverse-event",
  "At the lower intravenous GD2 CAR T dose, 1 patient experienced immune effector cell-associated neurotoxicity syndrome (33.3%).", "dose", { subgroup: limits.dose });
gd2("tian-dl1", "gd1", "adverse-event",
  "At the lower intravenous GD2 CAR T dose, 3 patients experienced tumour inflammation-associated neurotoxicity (100%).", "dose", { subgroup: limits.dose });
gd2("crs-grade3-dl1", "gd1", "adverse-event",
  "At the lower intravenous GD2 CAR T dose, 0 patients had grade 3 cytokine release syndrome (0%).", "dose", { subgroup: limits.dose });
gd2("crs-grade4-dl1", "gd1", "adverse-event",
  "At the lower intravenous GD2 CAR T dose, 0 patients had grade 4 cytokine release syndrome (0%).", "dose", { subgroup: limits.dose });
gd2("crs-dl2", "gd2", "adverse-event",
  "At the higher intravenous GD2 CAR T dose, 8 patients experienced cytokine release syndrome (100%).", "dose", { subgroup: limits.dose });
gd2("icans-dl2", "gd2", "adverse-event",
  "At the higher intravenous GD2 CAR T dose, 4 patients experienced immune effector cell-associated neurotoxicity syndrome (50%).", "dose", { subgroup: limits.dose });
gd2("tian-dl2", "gd2", "adverse-event",
  "At the higher intravenous GD2 CAR T dose, 7 patients experienced tumour inflammation-associated neurotoxicity (87.5%).", "dose", { subgroup: limits.dose });
gd2("crs-grade3-dl2", "gd2", "adverse-event",
  "At the higher intravenous GD2 CAR T dose, 1 patient had grade 3 cytokine release syndrome (12.5%).", "dose", { subgroup: limits.dose });
gd2("crs-grade4-dl2", "gd2", "adverse-event",
  "At the higher intravenous GD2 CAR T dose, 3 patients had dose-limiting grade 4 cytokine release syndrome (37.5%).", "dose", { subgroup: limits.dose });
gd2("cr", "gd", "complete-response",
  "One patient in the GD2 CAR T study still had a complete response 30 months after enrolment.", "individual", { timeOrigin: "registration" });

// VOYAGER (PMID 34343033)
voy("pfs", "voy", "progression-free-survival",
  "In VOYAGER, median progression-free survival was 4.2 months with avapritinib and 5.6 months with regorafenib. The trial did not establish superiority.", "voyTime", { timeOrigin: "not-stated" });
voy("third-hr", "voy", "progression-free-survival",
  "In the VOYAGER third-line group, the hazard ratio for progression or death with avapritinib versus regorafenib was 1.26 (95% CI 0.98–1.61).", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub, imprecise: "The interval includes a lower and a higher hazard." });
voy("third-median", "voy", "progression-free-survival",
  "In the VOYAGER third-line group, median progression-free survival was 4.2 months with avapritinib and 5.5 months with regorafenib.", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub });
voy("fourth-hr", "voy", "progression-free-survival",
  "In the VOYAGER fourth-line group, the hazard ratio for progression or death with avapritinib versus regorafenib was 1.19 (95% CI 0.66–2.15).", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub, imprecise: "The interval includes a lower and a higher hazard." });
voy("fourth-median", "voy", "progression-free-survival",
  "In the VOYAGER fourth-line group, median progression-free survival was 3.8 months with avapritinib and 5.6 months with regorafenib.", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub });
voy("asia-hr", "voy", "progression-free-survival",
  "Among VOYAGER participants from Asia, the hazard ratio for progression or death with avapritinib versus regorafenib was 1.14 (95% CI 0.72–1.8).", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub, imprecise: "The interval includes a lower and a higher hazard." });
voy("asia-median", "voy", "progression-free-survival",
  "Among VOYAGER participants from Asia, median progression-free survival was 3.9 months with avapritinib and 5.4 months with regorafenib.", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub });
voy("excluded-hr", "voy", "progression-free-survival",
  "After excluding patients with detected PDGFRA D842V, the hazard ratio for progression or death with avapritinib versus regorafenib was 1.34 (95% CI 1.06–1.69).", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub });
voy("excluded-median", "voy", "progression-free-survival",
  "After excluding patients with detected PDGFRA D842V, median progression-free survival was 3.9 months with avapritinib and 5.6 months with regorafenib.", "voySub", { timeOrigin: "not-stated", subgroup: limits.voySub });
voy("mut-pfs", "mut", "progression-free-survival",
  "Among 13 VOYAGER patients with PDGFRA D842V, median progression-free survival was not reached with avapritinib and was 4.5 months with regorafenib.", "voyMut", { timeOrigin: "not-stated", subgroup: limits.voyMut });
voy("orr", "voy", "objective-response",
  "In VOYAGER, 17.1% responded to avapritinib and 7.2% to regorafenib. All responses were partial.", "response");
voy("dor", "responder", "objective-response",
  "Among responders in VOYAGER, median response duration was 7.6 months with avapritinib and 9.4 months with regorafenib.", "responders", { timeOrigin: "not-stated" });
voy("sd", "voy", "objective-response",
  "In VOYAGER, stable disease was the best response for 47.1% on avapritinib and 67.4% on regorafenib.", "response");
voy("pd", "voy", "clinical-progression",
  "In VOYAGER, progressive disease was the best response for 27.9% on avapritinib and 20.8% on regorafenib.", "response");
voy("dcr", "voy", "objective-response",
  "In VOYAGER, disease control was reported in 41.7% on avapritinib and 46.2% on regorafenib.", "response");
voy("excluded-dcr", "voy", "objective-response",
  "After excluding detected PDGFRA D842V, disease control was reported in 39.9% on avapritinib and 46.5% on regorafenib.", "voySub", { subgroup: limits.voySub });
voy("mut-dcr", "mut", "objective-response",
  "In the VOYAGER group with PDGFRA D842V, disease control was reported in 100% on avapritinib and 33.3% on regorafenib.", "voyMut", { subgroup: limits.voyMut });
voy("mut-orr", "mut", "objective-response",
  "Among VOYAGER patients with PDGFRA D842V, 42.9% responded to avapritinib and none to regorafenib.", "voyMut", { subgroup: limits.voyMut });
voy("pfs-cross", "cross", "progression-free-survival",
  "Among those who crossed to avapritinib in VOYAGER, median investigator-assessed progression-free survival was 2.6 months.", "crossover", { timeOrigin: "not-stated", analysis: limits.crossover });
voy("pfs-cross-6m", "cross", "progression-free-survival",
  "In the VOYAGER crossover analysis, the six-month progression-free survival estimate was 24.1%.", "crossover", { timeOrigin: "not-stated", analysis: limits.crossover });
voy("orr-cross", "cross", "objective-response",
  "In VOYAGER, investigators reported a 10.4% response rate among 96 patients who received avapritinib after crossover.", "crossover");
voy("trae", "safety", "adverse-event",
  "VOYAGER reported treatment-related adverse events of any grade in 92.5% on avapritinib and 96.2% on regorafenib.", "voySafety");
voy("stop", "safety", "treatment-discontinuation",
  "VOYAGER reported discontinuation due to treatment-related adverse events in 8.3% on avapritinib and 5.6% on regorafenib.", "voySafety");
voy("serious", "safety", "adverse-event",
  "VOYAGER reported serious adverse events in 41.4% on avapritinib and 35.9% on regorafenib.", "voySafety");
voy("trsae", "safety", "adverse-event",
  "VOYAGER reported serious treatment-related adverse events in 19.7% on avapritinib and 14.5% on regorafenib.", "voySafety");
voy("cognitive", "safety", "adverse-event",
  "VOYAGER reported cognitive effects of any grade in 25.9% on avapritinib and 3.8% on regorafenib.", "voySafety");
voy("severe-cognitive", "safety", "adverse-event",
  "VOYAGER reported grade 3 or higher cognitive effects in 1.3% on avapritinib and 1.7% on regorafenib.", "voySafety");
voy("bleeding", "safety", "adverse-event",
  "In VOYAGER, 3 patients receiving avapritinib (1.3%) and none receiving regorafenib had intracranial bleeding.", "voySafety");

export function appendPool48(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const addition = name === "glioblastoma-mgmt" ? brain : name === "gist-treatment" ? gist : undefined;
  if (!addition) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...addition.cohorts],
    bindings: [...slice.bindings, ...addition.bindings],
    claims: [...slice.claims, ...addition.claims],
    defeaters: [...slice.defeaters, ...addition.defeaters],
  });
}
