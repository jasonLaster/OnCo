import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { first } from "./soft-tissue-sarcoma/situations";
import { mtcProgressive } from "./thyroid-treatment/situations";

// NCBI PMC efetch JATS. SHA-256 before XML parsing and whitespace normalisation.
// PMC10666989 8122a24edcb6977e71faddd36f67c8ec3e46bd8798cd2d82b87dbcbc98d78af8
// PMC10803270 39205b3e97d2d5a382bea97760e53bcc33e313d5d99fe60544a078f10f1d5753
// PMC5622179 f59913e2af085715b077a797e6169a478cf67cb1ba678d4a9347281496d06ac4
// PMC5834040 a18324b9ed4eb1ee09cdf44173aa5e24ed37b69f4325a6a9c00108410f35bfc8

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const brain = slice([
  { id: "p28-hgg", trial: "tadpole", n: 41, description: "Previously treated children with BRAF V600-mutant high-grade glioma" },
  { id: "p28-hgg-responders", n: 23, containedIn: "p28-hgg", description: "Children with a confirmed response by independent review" },
  { id: "p28-hgg-histone", n: 3, containedIn: "p28-hgg", description: "Children with an H3K27M alteration" },
  { id: "p28-hgg-cdkn", n: 23, containedIn: "p28-hgg", description: "Children with a CDKN2A/B alteration" },
  { id: "p28-firefly", trial: "firefly-1", n: 137, description: "All patients treated with tovorafenib in the initial and expansion cohorts" },
  { id: "p28-firefly-efficacy", n: 77, containedIn: "p28-firefly", description: "Patients in the initial tovorafenib cohort" },
]);

// Table 2 reports two overlapping efficacy sets. The mutation and prior therapy
// strata each partition their own set, and the two partitions can overlap.
function imagingSet(key: string, method: string, n: number, responders: number, fusion: number, mutation: number, prior: number, naive: number) {
  const id = "p28-firefly-" + key;
  brain.cohorts.push(
    { id, n, containedIn: "p28-firefly-efficacy", description: "Evaluable by " + method,
      ...(key === "rapno" ? { overlapsWith: ["p28-firefly-rano"] } : {}) },
    { id: id + "-responders", n: responders, containedIn: id, description: "Responders by " + method },
    { id: id + "-fusion", n: fusion, containedIn: id, description: method + " evaluable patients with BRAF fusions" },
    { id: id + "-mutation", n: mutation, containedIn: id, description: method + " evaluable patients with BRAF V600E mutations" },
    { id: id + "-prior", n: prior, containedIn: id, description: method + " evaluable patients previously given a MAPK inhibitor" },
    { id: id + "-naive", n: naive, containedIn: id, description: method + " evaluable patients without prior MAPK inhibition" },
  );
}
imagingSet("rano", "RANO-HGG", 69, 46, 59, 10, 41, 28);
imagingSet("rapno", "RAPNO", 76, 39, 64, 12, 45, 31);

const sarcoma = slice([]);
const thyroid = slice([
  { id: "p28-exam-ras", trial: "exam", containedIn: "thy-exam", description: "Participants with RAS-mutant medullary thyroid cancer" },
  { id: "p28-exam-safety", trial: "exam", containedIn: "thy-exam", description: "Cabozantinib and placebo safety populations at extended follow-up" },
]);

export const pool28CnsRareBackfill: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": brain,
  "soft-tissue-sarcoma": sarcoma,
  "thyroid-treatment": thyroid,
};

// Register on the three extended slices before the graph collects their arrays.
export function appendPool28([name, target]: (typeof import("./index").namedSlices)[number]) {
  if (name !== "glioblastoma-mgmt" && name !== "soft-tissue-sarcoma" && name !== "thyroid-treatment") return;
  const addition = pool28CnsRareBackfill[name];
  const slice: SliceAddition = target;
  slice.cohorts.push(...addition.cohorts);
  slice.bindings.push(...addition.bindings);
  slice.claims.push(...addition.claims);
  slice.defeaters.push(...addition.defeaters);
}

const orr = "objective-response", cr = "complete-response", pfs = "progression-free-survival", os = "overall-survival";
const ae = "adverse-event", stop = "treatment-discontinuation";
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Reading = { subgroup?: string; analysis?: string; imprecise?: string; immature?: string };

function report(target: SliceAddition, prefix: string, situation: Situation, contrast: Contrast, noControl?: string) {
  const { intervention, comparator } = contrast;
  return (key: string, endpoint: Endpoint, statement: string, limitation: string, applicability: Reading = {}) => {
    const result = prefix + key;
    const id = result + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    const timed = endpoint === os || endpoint === pfs;
    const inference = noControl ? "single-arm" : safety ? "rate-description" :
      applicability.subgroup ? "randomized-subgroup" : "randomized-comparison";
    const outcome: ClaimInput["outcome"] = timed ? { endpoint, timeOrigin: noControl ? "not-stated" : "randomization" } : { endpoint };
    target.bindings.push({ result, endpoint, population: situation, ...contrast });
    target.claims.push({
      id, statement, situation, intervention, comparator, outcome,
      kind: safety ? "safety" : noControl ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    function limit(suffix: string, reason: string) {
      target.defeaters.push({
        id: result + "-" + suffix, target: { claim: id }, basis: { result },
        kind: "undercutting", status: "open", statement: reason,
      });
    }
    if (noControl) limit("no-control", noControl);
    limit("scope", limitation);
  };
}

const hgg = report(brain, "p28-hgg-", { cancer: "paediatric-high-grade-glioma" }, {
  intervention: ["dabrafenib", "trametinib"], comparator: [], comparatorKind: "none",
}, "All children in the high-grade cohort received the combination. There was no concurrent chemotherapy control.");
const firefly = report(brain, "p28-firefly-", { cancer: "paediatric-low-grade-glioma" }, {
  intervention: ["tovorafenib"], comparator: [], comparatorKind: "none",
}, "Both cohorts received tovorafenib. Without a control group the study cannot isolate the effect of the drug.");
const geddis = report(sarcoma, "p28-geddis-", first, {
  intervention: ["gemcitabine", "docetaxel"], comparator: ["doxorubicin"], comparatorKind: "active",
});
const exam = report(thyroid, "p28-exam-", mtcProgressive, {
  intervention: ["cabozantinib"], comparator: [], comparatorKind: "placebo",
});

const molecular = { subgroup: "Molecular profiling was available for only part of the cohort. Prespecification of this split is unclear." };
const early = { immature: "The authors described the overall survival data as immature." };
const histology = { analysis: "The trial was not powered to detect differences in the effect of chemotherapy across histological subtypes." };
const postHoc = {
  subgroup: "The mutation subgroup was defined after the fact.",
  analysis: "The authors describe subgroup tests as descriptive only.",
};
const uncertain = { ...postHoc, imprecise: "The confidence interval includes no difference between treatments." };

const historical = "The historical chemotherapy cohorts did not select children by BRAF status. Response alone cannot show longer survival.";
const profiles = "Only some children had molecular data. The findings cannot establish that this marker predicts benefit.";
const responders = "Only children with confirmed responses entered this analysis. Its duration cannot be applied to every child starting therapy.";
const review = "Independent reviewers and treating investigators reported different progression times for the same cohort.";
const followUp = "Survival follow-up was immature. The estimate could change as more deaths are recorded.";
const allCauses = "All-cause events include complications of the tumour and other illnesses as well as possible drug effects.";
const attribution = "Investigators judged which events were related to treatment. A small cohort may miss uncommon harms.";
const rash = "Rash contributed to stopping treatment in one child whose main reason for stopping was progression.";

hgg("orr", orr, "Independent reviewers confirmed a response in 56.1% of children receiving dabrafenib plus trametinib.", historical);
hgg("cr", cr, "Independent reviewers found a complete response in 12 children (29.3%) on dabrafenib plus trametinib.", historical);
hgg("partial", orr, "Independent reviewers found a partial response in 11 children (26.8%) on dabrafenib plus trametinib.", historical);
hgg("histone", orr, "Independent reviewers found a response to dabrafenib plus trametinib in 1 of 3 children in the H3K27M subgroup.", profiles, molecular);
hgg("cdkn", orr, "Independent reviewers found a response to dabrafenib plus trametinib in 13 of 23 children in the CDKN2A/B subgroup.", profiles, molecular);
hgg("dor", orr, "Among children who responded to dabrafenib plus trametinib, median response duration was 22.2 months.", responders);
hgg("dor-6", orr, "Among responders to dabrafenib plus trametinib, an estimated 84.7% still had a response at 6 months.", responders);
hgg("pfs-6", pfs, "On dabrafenib plus trametinib, an estimated 66.8% of children were alive without progression at 6 months by independent review.", review);
hgg("dor-12", orr, "Among responders to dabrafenib plus trametinib, an estimated 62.2% still had a response at 12 months.", responders);
hgg("pfs-12", pfs, "On dabrafenib plus trametinib, an estimated 44.1% of children were alive without progression at 12 months by independent review.", review);
hgg("pfs", pfs, "By independent review, median time to progression or death on dabrafenib plus trametinib was 9 months.", review);
hgg("site-pfs", pfs, "Treating investigators estimated median time to progression or death at 17.1 months on dabrafenib plus trametinib.", review);
hgg("os", os, "The early estimate of median overall survival on dabrafenib plus trametinib was 32.8 months.", followUp, early);
hgg("os-12", os, "An estimated 76.3% of children treated with dabrafenib plus trametinib were alive at 12 months.", followUp, early);
hgg("os-24", os, "An estimated 58.6% of children treated with dabrafenib plus trametinib were alive at 24 months.", followUp, early);
hgg("severe", ae, "On dabrafenib plus trametinib, 28 of 41 children had a severe or worse adverse event of any cause.", allCauses);
hgg("related", ae, "Investigators attributed severe or worse adverse events to dabrafenib plus trametinib in 11 children (26.8%).", attribution);
hgg("rash", stop, "Two children stopped dabrafenib plus trametinib because of rash.", rash);

const imaging = "The imaging criteria selected overlapping groups and used different definitions of response. Their estimates cannot be treated as independent results.";
const duration = "Only responders contributed to duration. Children with early progression did not enter this analysis.";
const progression = "Progression estimates depended on the imaging criteria. The study cannot show whether treatment extended life.";
const molecularGroups = "Small molecular subgroups leave substantial uncertainty. These response rates cannot establish which alteration predicts more benefit.";
const priorTherapy = "Prior treatment was not assigned at random. Tumour biology and earlier therapy could both influence response.";
const pooledSafety = "The safety analysis pooled both cohorts. The expansion cohort admitted a broader range of RAF alterations.";

firefly("rano-orr", orr, "By RANO-HGG criteria, 46 of 69 evaluable patients responded to tovorafenib.", imaging);
firefly("rano-dor", orr, "Among responders to tovorafenib by RANO-HGG criteria, median response duration was 16.6 months.", duration);
firefly("rano-pfs", pfs, "Median time to progression or death on tovorafenib was 19.4 months by RANO-HGG criteria.", progression);
firefly("rano-fusion", orr, "Among patients with a BRAF fusion, 41 of 59 responded to tovorafenib by RANO-HGG criteria.", molecularGroups);
firefly("rano-mutation", orr, "Among patients with a BRAF V600E mutation, 5 of 10 responded to tovorafenib by RANO-HGG criteria.", molecularGroups);
firefly("rano-prior", orr, "Among patients with prior MAPK inhibitor treatment, 29 of 41 responded to tovorafenib by RANO-HGG criteria.", priorTherapy);
firefly("rano-naive", orr, "Among patients with no prior MAPK inhibitor treatment, 17 of 28 responded to tovorafenib by RANO-HGG criteria.", priorTherapy);
firefly("rapno-orr", orr, "By RAPNO criteria, 39 of 76 evaluable patients responded to tovorafenib, including those with a minor response.", imaging);
firefly("rapno-dor", orr, "Among responders to tovorafenib by RAPNO criteria, median response duration was 13.8 months.", duration);
firefly("rapno-pfs", pfs, "Median time to progression or death on tovorafenib was 13.8 months by RAPNO criteria.", progression);
firefly("rapno-fusion", orr, "Among patients with a BRAF fusion, 33 of 64 responded to tovorafenib by RAPNO criteria.", molecularGroups);
firefly("rapno-mutation", orr, "Among patients with a BRAF V600E mutation, 6 of 12 responded to tovorafenib by RAPNO criteria.", molecularGroups);
firefly("rapno-prior", orr, "Among patients with prior MAPK inhibitor treatment, 22 of 45 responded to tovorafenib by RAPNO criteria.", priorTherapy);
firefly("rapno-naive", orr, "Among patients with no prior MAPK inhibitor treatment, 17 of 31 responded to tovorafenib by RAPNO criteria.", priorTherapy);
firefly("emergent", ae, "Across both tovorafenib cohorts, 86 of 137 patients had severe or worse treatment-emergent adverse events.", pooledSafety);
firefly("related", ae, "Across both tovorafenib cohorts, 58 of 137 patients had severe or worse treatment-related adverse events.", pooledSafety);
firefly("stop", stop, "Across both cohorts, 9 of 137 patients stopped treatment because of events attributed to tovorafenib.", pooledSafety);
firefly("lower", ae, "Across both cohorts, 33 of 137 patients needed a dose reduction because of events attributed to tovorafenib.", pooledSafety);
firefly("pause", ae, "Across both cohorts, 50 of 137 patients had treatment interrupted because of events attributed to tovorafenib.", pooledSafety);

const landmark = "A single landmark does not describe the whole survival curve. The trial did not establish equivalence.";
const survival = "The trial found no statistically clear survival difference. The medians alone do not demonstrate superiority.";
const scans = "Only a sample of scans had central review. A tumour response cannot establish longer survival.";
const interaction = "The trial lacked power for histological subgroups. The text describes differences in response without specifying the endpoint scale for the interaction tests.";
const chemotherapy = "These rates count patients who received chemotherapy. Dose changes and differences in treatment exposure affect the chance of observing toxicity.";
const doses = "Dose reductions depend on the schedules and protocol rules as well as on the side effects patients experience.";

geddis("pfs-12", pfs, "At 12 weeks, 72.1% on doxorubicin and 63.8% on gemcitabine plus docetaxel were alive without progression.", landmark);
geddis("os-24", os, "At 24 weeks, estimated survival was 86.8% with doxorubicin and 82.6% with gemcitabine plus docetaxel.", landmark);
geddis("os-median", os, "Median survival was 76.3 weeks on doxorubicin and 67.3 weeks on gemcitabine plus docetaxel.", survival);
geddis("orr", orr, "In GeDDiS, 25 of 129 patients assigned doxorubicin and 25 of 128 assigned gemcitabine plus docetaxel had an objective response.", scans);
geddis("cr", cr, "In GeDDiS, 2 of 129 patients assigned doxorubicin and 0 of 128 assigned gemcitabine plus docetaxel had a complete response.", scans);
geddis("pr", orr, "In GeDDiS, 23 of 129 patients assigned doxorubicin and 25 of 128 assigned gemcitabine plus docetaxel had a partial response.", scans);
geddis("histology", orr, "In GeDDiS, the exploratory interaction test for histological subtype found no clear difference in treatment effect (P = 0.24).", interaction, histology);
geddis("lms", orr, "In GeDDiS, the exploratory interaction test for leiomyosarcoma versus other sarcomas found no clear difference in treatment effect (P = 0.14).", interaction, histology);
geddis("uterine", orr, "In GeDDiS, the exploratory interaction test for uterine leiomyosarcoma versus other sarcomas found no clear difference in treatment effect (P = 0.38).", interaction, histology);
geddis("neutropenia", ae, "In GeDDiS, 32 of 128 patients on doxorubicin and 25 of 126 on gemcitabine plus docetaxel experienced a low neutrophil count at grade 3 or 4.", chemotherapy);
geddis("febrile", ae, "In GeDDiS, 26 of 128 patients on doxorubicin and 15 of 126 on gemcitabine plus docetaxel experienced a low neutrophil count with fever at grade 3 or 4.", chemotherapy);
geddis("mucositis", ae, "In GeDDiS, 18 of 128 patients on doxorubicin and 2 of 126 on gemcitabine plus docetaxel experienced inflammation of the mouth at grade 3 or 4.", chemotherapy);
geddis("pain", ae, "In GeDDiS, 10 of 128 patients on doxorubicin and 13 of 126 on gemcitabine plus docetaxel experienced pain at grade 3 or 4.", chemotherapy);
geddis("dose", ae, "In GeDDiS, 34 of 128 patients on doxorubicin and 23 of 126 on gemcitabine plus docetaxel had a dose reduction.", doses);

const mutation = "The authors examined this mutation after the fact. A within-group result cannot show that the treatment effect differs by mutation status.";
const smallGroup = "Very few participants had a RAS mutation. The interval includes no effect, and the subgroup was defined after the fact.";
const exposure = "Patients generally took cabozantinib for longer than placebo. Longer exposure gives more time for adverse events to appear.";

exam("positive-pfs", pfs, "In the post hoc RET M918T-positive subgroup, the hazard ratio for progression or death with cabozantinib versus placebo was 0.15.", mutation, postHoc);
exam("negative-pfs", pfs, "In the post hoc RET M918T-negative subgroup, the hazard ratio for progression or death with cabozantinib versus placebo was 0.67, with an interval that included no difference.", mutation, uncertain);
exam("ras-os", os, "In the post hoc RAS-mutant subgroup, the hazard ratio for death with cabozantinib versus placebo was 0.37, with an interval that included no difference.", smallGroup, uncertain);
exam("ras-pfs", pfs, "In the post hoc RAS-mutant subgroup, the hazard ratio for progression or death with cabozantinib versus placebo was 0.15, with an interval that included no difference.", smallGroup, uncertain);
exam("diarrhoea", ae, "In EXAM, 46 of 214 patients on cabozantinib and 2 of 109 on placebo had diarrhoea of grade 3 or higher.", exposure);
exam("weight", ae, "In EXAM, 21 of 214 patients on cabozantinib and 0 of 109 on placebo had weight loss of grade 3 or higher.", exposure);
exam("hand-foot", ae, "In EXAM, 27 of 214 patients on cabozantinib and 0 of 109 on placebo had hand-foot syndrome of grade 3 or higher.", exposure);
exam("appetite", ae, "In EXAM, 15 of 214 patients on cabozantinib and 1 of 109 on placebo had loss of appetite of grade 3 or higher.", exposure);
exam("fatigue", ae, "In EXAM, 21 of 214 patients on cabozantinib and 3 of 109 on placebo had fatigue of grade 3 or higher.", exposure);
exam("hypertension", ae, "In EXAM, 19 of 214 patients on cabozantinib and 0 of 109 on placebo had high blood pressure of grade 3 or higher.", exposure);
exam("stomatitis", ae, "In EXAM, 5 of 214 patients on cabozantinib and 0 of 109 on placebo had stomatitis of grade 3 or higher.", exposure);
exam("vomiting", ae, "In EXAM, 5 of 214 patients on cabozantinib and 1 of 109 on placebo had vomiting of grade 3 or higher.", exposure);
exam("mucosal", ae, "In EXAM, 7 of 214 patients on cabozantinib and 0 of 109 on placebo had mucosal inflammation of grade 3 or higher.", exposure);
exam("weakness", ae, "In EXAM, 14 of 214 patients on cabozantinib and 2 of 109 on placebo had weakness of grade 3 or higher.", exposure);
exam("alt", ae, "In EXAM, 11 of 214 patients on cabozantinib and 2 of 109 on placebo had a rise in alanine aminotransferase of grade 3 or higher.", exposure);
exam("ast", ae, "In EXAM, 4 of 214 patients on cabozantinib and 0 of 109 on placebo had a rise in aspartate aminotransferase of grade 3 or higher.", exposure);
exam("calcium", ae, "In EXAM, 23 of 214 patients on cabozantinib and 0 of 109 on placebo had low blood calcium of grade 3 or higher.", exposure);
