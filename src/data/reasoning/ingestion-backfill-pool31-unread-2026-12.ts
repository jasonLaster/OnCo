import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const slice = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, claims: [], bindings: [], defeaters: [] });

// SABR-COMET included several primary sites. Keep its estimates at the mixed-cancer level.
const radiation = slice([
  { id: "p31-sabr-itt", trial: "sabr-comet", n: 99, description: "SABR-COMET, all randomised patients with controlled primary tumours and limited metastatic disease" },
  { id: "p31-sabr-nonprostate", trial: "sabr-comet", containedIn: "p31-sabr-itt", description: "Post hoc sensitivity analysis excluding prostate cancer" },
]);
const supportive = slice([
  { id: "p31-xm-itt", trial: "xm22-03", n: 202, description: "All randomised patients received study medication during breast cancer chemotherapy and contributed to the safety analysis" },
  { id: "p31-xm-pp", trial: "xm22-03", containedIn: "p31-xm-itt", description: "Patients without major protocol violations, with cycle-specific denominators" },
]);
const breast = slice([
  { id: "p31-kaitlin-itt", n: 1846, description: "KAITLIN (NCT01966471), all patients randomised after surgery for high-risk HER2-positive early breast cancer" },
  { id: "p31-kaitlin-node", n: 1658, containedIn: "p31-kaitlin-itt", description: "Node-positive disease at surgery, the first population in hierarchical testing" },
  { id: "p31-kaitlin-safety", n: 1838, containedIn: "p31-kaitlin-itt", description: "KAITLIN patients given at least one dose of study treatment" },
  { id: "p31-kaitlin-pro", containedIn: "p31-kaitlin-itt", description: "KAITLIN patients with a baseline and at least one subsequent patient-reported assessment" },
  { id: "p31-biosim-itt", trial: "nct04957212", n: 214, description: "All women randomised to P013 or reference pertuzumab before breast surgery, also the safety population" },
  { id: "p31-biosim-pp", trial: "nct04957212", containedIn: "p31-biosim-itt", description: "Patients without major deviations who received at least three doses" },
  { id: "p31-biosim-hr-positive", trial: "nct04957212", n: 127, containedIn: "p31-biosim-itt", description: "Oestrogen or progesterone receptor positive" },
  { id: "p31-biosim-hr-negative", trial: "nct04957212", n: 87, containedIn: "p31-biosim-itt", description: "Both oestrogen and progesterone receptor negative" },
  { id: "p31-biosim-surgery", trial: "nct04957212", containedIn: "p31-biosim-itt", description: "Patients initially considered for mastectomy" },
]);

const limitations = {
  survival: "This small screening trial included several cancer types. Most patients with prostate cancer were assigned to ablative radiotherapy, and some patients received further ablation after progression.",
  postHoc: "The investigators excluded prostate cancer after seeing the imbalance between arms. This smaller analysis cannot establish variation in benefit by primary site.",
  progression: "The open-label trial allowed repeat ablation for new metastases. Time without progression does not capture the effects of later treatment on survival.",
  lesions: "Several lesions could belong to one person. Fibrosis after radiotherapy could also resemble progression on imaging.",
  toxicity: "Patients had to meet radiation dose constraints at every site. These rates may not apply to lesions near sensitive structures.",
  fatal: "Attribution included possible links to treatment. This small exposed group gives an imprecise estimate of fatal toxicity.",
  subsequent: "Clinicians selected subsequent treatment according to need. These counts do not compare the effects of the later therapies.",
  duration: "The noninferiority margin concerned the duration of neutropenia during the first chemotherapy cycle. The printed p-value tests equality. Noninferiority for duration does not establish equivalent protection against infection.",
  cycles: "The analysis excludes major protocol violations. Later cycles include fewer patients, and the cycle comparisons come from the same trial.",
  fever: "Few patients developed fever with neutropenia. A possible case on lipegfilgrastim outside the per-protocol set lacked enough information to confirm the strict definition.",
  death: "The investigator attributed the death to enterocolitis unrelated to study medication. A single event cannot establish a mortality difference.",
  related: "Investigators assessed drug attribution during concurrent chemotherapy. The trial was designed around neutropenia duration and had limited power for uncommon harms.",
  emergent: "Chemotherapy and the underlying cancer can also cause these events. Their occurrence after dosing does not establish that the growth factor caused them.",
  node: "The prespecified node-positive comparison did not establish superiority. These patients also contribute to the overall trial estimates.",
  all: "Hierarchical testing stopped after the node-positive comparison. The overall estimates are descriptive and cannot establish equivalence.",
  immature: "Overall survival was immature when the trial reported invasive disease-free survival. Early death proportions cannot settle long-term survival.",
  qol: "The study was open label and required follow-up questionnaires. Assessment of change began with HER2-directed treatment after anthracyclines.",
  switch: "Patients could switch from trastuzumab emtansine to trastuzumab. Completing the original drug and completing any HER2-directed treatment are different outcomes.",
  fatalKa: "Investigators judged none of the deaths associated with adverse events to be study-treatment related.",
  cardiac: "KAITLIN required preserved cardiac function at enrolment. The estimates may not apply to patients with impaired baseline function.",
  anyGrade: "These all-grade rates include mild events. Different treatment completion rates also affected exposure.",
  radiation: "Radiotherapy was permitted alongside systemic therapy. Randomisation did not assign radiation exposure.",
  equivalence: "The prespecified equivalence margin applied to breast response in the per-protocol analysis. It does not establish similar survival.",
  missing: "The intention-to-treat sensitivity analysis counted missing surgical assessments as nonresponse. Breast response alone does not establish nodal clearance.",
  hormone: "Hormone receptor status was a stratification factor. Separate response rates do not establish an interaction between receptor status and treatment.",
  total: "This secondary outcome also required clearance of invasive disease in the nodes. The breast-only equivalence finding cannot be extended to it.",
  imaging: "Some patients lacked an assessable clinical response. Imaging cannot establish the absence of invasive disease at surgery.",
  surgery: "The comparison covers only patients initially considered for mastectomy. Local surgical decisions may affect the rate of breast conservation.",
  combined: "Both groups received trastuzumab, carboplatin and docetaxel alongside pertuzumab. An event during treatment cannot be attributed to pertuzumab alone.",
  highGrade: "These counts combine severe and life-threatening events during combination chemotherapy. The trial was powered for breast response, so uncommon toxicities remain uncertain.",
  serious: "The table counts patients with serious events. The hospitalisation figures refer to events and cannot be read as patient counts.",
  lvef: "Few patients met the cardiac threshold, and the short treatment period limits assessment of late cardiac effects.",
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "assay">;
type Note = "imprecise" | "immature" | "postHoc" | "subgroup";
function report(data: SliceAddition, prefix: string, population: Situation, contrast: Contrast) {
  return (key: string, endpoint: Endpoint, statement: string, limit: keyof typeof limitations, note?: Note) => {
    const result = `p31-${prefix}-${key}`;
    const safety = ["adverse-event", "treatment-discontinuation", "cardiac-event"].includes(endpoint);
    const descriptive = safety || endpoint === "treatment-received";
    const subset = note === "postHoc" || note === "subgroup" || limit === "node";
    const applicability: Record<string, string> = {};
    if (note === "postHoc") applicability.analysis = limitations.postHoc;
    if (note === "postHoc" || note === "subgroup") applicability.subgroup = limitations[limit];
    if (note === "imprecise") applicability.imprecise = "The confidence interval includes no difference and allows benefit or harm.";
    if (note === "immature") applicability.immature = limitations.immature;

    data.bindings.push({ result, endpoint, population, ...contrast, comparatorKind: "active" });
    data.claims.push({
      id: result, statement, situation: population, ...contrast, outcome: { endpoint },
      kind: safety ? "safety" : descriptive ? "rate" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: descriptive ? "rate-description" : subset ? "randomized-subgroup" : "randomized-comparison" }],
    });
    data.defeaters.push({
      id: result + "-limit", target: { claim: result }, basis: { result }, kind: "undercutting",
      status: "residual", statement: limitations[limit],
    });
    if (["invasive-disease-free-survival", "progression-free-survival", "pathologic-complete-response",
      "clinical-complete-response", "objective-response", "local-treatment-success"].includes(endpoint)) {
      data.defeaters.push({
        id: result + "-surrogate", target: { claim: result }, basis: { result }, kind: "undermining", status: "open",
        statement: "This endpoint alone cannot establish whether the treatment helps people live longer.",
      });
    }
  };
}

const standard = { kind: "strategy" as const, id: "palliative-standard-care" };
const sabr = report(radiation, "sabr", { cancer: "metastatic-cancer" }, {
  intervention: [standard, { kind: "radiotherapy", id: "sabr-all-metastases" }], comparator: [standard],
  regimen: "Standard care with or without stereotactic ablative radiotherapy to all metastases from a controlled primary tumour",
});
const xm = report(supportive, "xm", { cancer: "breast-cancer" }, {
  intervention: ["lipegfilgrastim"], comparator: ["pegfilgrastim"],
  regimen: "Growth factor support during doxorubicin and docetaxel chemotherapy for breast cancer",
});
const anthracycline = { kind: "strategy" as const, id: "anthracycline-chemotherapy" };
const kaitlin = report(breast, "kaitlin", { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["adjuvant-after-primary-surgery"] }, {
  intervention: [anthracycline, "trastuzumab-emtansine", "pertuzumab"],
  comparator: [anthracycline, { kind: "strategy", id: "taxane-chemotherapy" }, "trastuzumab", "pertuzumab"],
  regimen: "After anthracyclines, trastuzumab emtansine plus pertuzumab (AC-KP) versus a taxane with trastuzumab and pertuzumab (AC-THP)",
  assay: "HER2 status was measured using the PATHWAY HER2 4B5 Immunohistochemistry Assay (Ventana Medical Systems, Inc, Oro Valley, AZ) and the INFORM HER2 Dual in Situ Hybridization Assay (Ventana Medical Systems, Inc, Oro Valley, AZ). HER2-positive status was defined as an immunohistochemistry (IHC) score of 3+ and/or an in situ hybridization HER2:chromosome 17 ratio of ≥ 2.0.",
});
const backbone = ["trastuzumab", "carboplatin", "docetaxel"];
const biosim = report(breast, "biosim", { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["neoadjuvant"] }, {
  intervention: [...backbone, { kind: "drug", id: "pertuzumab", qualifier: "p013" }],
  comparator: [...backbone, { kind: "drug", id: "pertuzumab", qualifier: "reference" }],
  regimen: "P013 versus reference pertuzumab with trastuzumab, carboplatin and docetaxel before surgery",
  assay: "HER2 positivity was confirmed with Immunohistochemistry (IHC) 3+ or positive Fluorescence or Chromogenic in situ hybridizations (FISH/CISH) for IHC 2+ tumors.",
});

// PMC7460150
sabr("os-median", "overall-survival", "Median survival in SABR-COMET was 50 months with added ablative radiotherapy and 28 months with standard care alone.", "survival");
sabr("os-hr", "overall-survival", "In SABR-COMET the hazard ratio for death with added ablative radiotherapy versus standard care alone was 0.47.", "survival");
sabr("os-five", "overall-survival", "Estimated five-year survival in SABR-COMET was 42.3% with added ablative radiotherapy and 17.7% with standard care alone.", "survival");
sabr("os-deaths", "overall-survival", "In SABR-COMET, 35 of 66 patients assigned to added ablative radiotherapy and 24 of 33 assigned to standard care alone died during follow-up.", "survival");
sabr("os-nonprostate", "overall-survival", "After excluding prostate cancer, estimated five-year survival was 33.1% with added ablative radiotherapy and 16.2% with standard care alone.", "postHoc", "postHoc");
sabr("pfs-median", "progression-free-survival", "Median progression-free survival in SABR-COMET was 11.6 months with added ablative radiotherapy and 5.4 months with standard care alone.", "progression");
sabr("pfs-hr", "progression-free-survival", "In SABR-COMET the progression-free survival hazard ratio was 0.48 with added ablative radiotherapy versus standard care alone.", "progression");
sabr("pfs-four", "progression-free-survival", "Estimated four-year progression-free survival was 21.6% with added ablative radiotherapy and 3.2% with standard care alone.", "progression");
sabr("local", "local-treatment-success", "In SABR-COMET, 65 of 104 assessable lesions with added ablative radiotherapy and 26 of 57 with standard care alone remained controlled.", "lesions");
sabr("toxicity", "adverse-event", "In SABR-COMET, 19 of 66 patients with added ablative radiotherapy and 3 of 33 with standard care alone had treatment-related events of grade 2 or higher.", "toxicity");
sabr("fatal", "adverse-event", "In SABR-COMET, 3 of 66 patients in the ablative radiotherapy arm died from events considered at least possibly related to treatment.", "fatal");
sabr("systemic", "treatment-received", "After randomisation in SABR-COMET, 36 of 66 patients assigned to added ablative radiotherapy and 21 of 33 assigned to standard care alone received palliative systemic therapy.", "subsequent");
sabr("palliative", "treatment-received", "After randomisation in SABR-COMET, 16 of 66 patients assigned to added ablative radiotherapy and 23 of 33 assigned to standard care alone received palliative radiotherapy.", "subsequent");

// PMC3751756
xm("duration", "adverse-event", "Severe neutropenia lasted a mean of 0.7 days with lipegfilgrastim and 0.8 days with pegfilgrastim in the first cycle among protocol-adherent patients.", "duration");
xm("duration-itt", "adverse-event", "Among all randomised patients, severe neutropenia lasted a mean of 0.7 days with lipegfilgrastim and 0.9 days with pegfilgrastim in the first cycle.", "duration");
xm("severe-1", "adverse-event", "During the first cycle, 41 of 94 patients on lipegfilgrastim and 48 of 94 on pegfilgrastim had grade 4 neutropenia in the per-protocol analysis.", "cycles");
xm("severe-2", "adverse-event", "During the second cycle, 8 of 94 patients on lipegfilgrastim and 20 of 93 on pegfilgrastim had grade 4 neutropenia in the per-protocol analysis.", "cycles");
xm("severe-3", "adverse-event", "During the third cycle, 8 of 93 patients on lipegfilgrastim and 11 of 91 on pegfilgrastim had grade 4 neutropenia in the per-protocol analysis.", "cycles");
xm("severe-4", "adverse-event", "During the fourth cycle, 11 of 90 patients on lipegfilgrastim and 11 of 91 on pegfilgrastim had grade 4 neutropenia in the per-protocol analysis.", "cycles");
xm("severe-5", "adverse-event", "During the full course, 47 of 94 patients on lipegfilgrastim and 55 of 94 on pegfilgrastim had grade 4 neutropenia in the per-protocol analysis.", "cycles");
xm("fn", "adverse-event", "Under the strict protocol definition, no patients among 94 on lipegfilgrastim and 3 of 94 on pegfilgrastim had febrile neutropenia in the first cycle.", "fever");
xm("very-severe", "adverse-event", "Across cycles, 6.4% of patients on lipegfilgrastim and 11.7% on pegfilgrastim had very severe neutropenia in the per-protocol analysis.", "cycles");
xm("ae-any", "adverse-event", "100 of 101 patients on lipegfilgrastim and 99 of 101 on pegfilgrastim had a treatment-emergent adverse event.", "emergent");
xm("ae-related", "adverse-event", "28 of 101 patients on lipegfilgrastim and 26 of 101 on pegfilgrastim had a drug-related adverse event.", "related");
xm("ae-serious", "adverse-event", "3 of 101 patients on lipegfilgrastim and 7 of 101 on pegfilgrastim had a serious adverse event.", "emergent");
xm("ae-serious-related", "adverse-event", "1 of 101 patients on lipegfilgrastim and 1 of 101 on pegfilgrastim had a serious drug-related event.", "related");
xm("ae-severe", "adverse-event", "26 of 101 patients on lipegfilgrastim and 35 of 101 on pegfilgrastim had a severe adverse event.", "emergent");
xm("ae-severe-related", "adverse-event", "1 of 101 patients on lipegfilgrastim and 2 of 101 on pegfilgrastim had a severe drug-related event.", "related");
xm("ae-stop", "treatment-discontinuation", "3 of 101 patients on lipegfilgrastim and 2 of 101 on pegfilgrastim stopped treatment due to an adverse event.", "emergent");
xm("ae-stop-related", "treatment-discontinuation", "0 of 101 patients on lipegfilgrastim and 1 of 101 on pegfilgrastim stopped treatment due to a drug-related event.", "related");
xm("ae-died", "adverse-event", "One of 101 patients on lipegfilgrastim died during the study, compared with none of 101 on pegfilgrastim.", "death");

// PMC8824393
kaitlin("node-hr", "invasive-disease-free-survival", "In the node-positive group of KAITLIN, the hazard ratio for an invasive disease-free survival event with AC-KP versus AC-THP was 0.97.", "node", "imprecise");
kaitlin("node-three", "invasive-disease-free-survival", "In the node-positive group of KAITLIN, estimated three-year invasive disease-free survival was 92.8% with AC-KP and 94.1% with AC-THP.", "node");
kaitlin("node-events", "invasive-disease-free-survival", "In the node-positive group of KAITLIN, 80 of 832 patients on AC-KP and 82 of 826 on AC-THP had an invasive disease-free survival event.", "node");
kaitlin("all-hr", "invasive-disease-free-survival", "In the full trial of KAITLIN, the hazard ratio for an invasive disease-free survival event with AC-KP versus AC-THP was 0.98.", "all", "imprecise");
kaitlin("all-three", "invasive-disease-free-survival", "In the full trial of KAITLIN, estimated three-year invasive disease-free survival was 93.1% with AC-KP and 94.2% with AC-THP.", "all");
kaitlin("all-events", "invasive-disease-free-survival", "In the full trial of KAITLIN, 86 of 928 patients on AC-KP and 88 of 918 on AC-THP had an invasive disease-free survival event.", "all");
kaitlin("os-events", "overall-survival", "At the early overall survival analysis in KAITLIN, 4.7% of patients assigned to AC-KP and 3.6% assigned to AC-THP had died.", "immature", "immature");
kaitlin("qol", "quality-of-life", "Among KAITLIN questionnaire respondents, the hazard ratio for a meaningful decline in global health was 0.71 for AC-KP versus AC-THP from the start of HER2-targeted therapy.", "qol");
kaitlin("complete", "treatment-received", "In KAITLIN, 65.0% completed all planned cycles of trastuzumab emtansine in AC-KP and 88.4% completed trastuzumab in AC-THP.", "switch");
kaitlin("stop", "treatment-discontinuation", "In KAITLIN, 26.8% on AC-KP and 4% on AC-THP stopped trastuzumab emtansine or trastuzumab because of an adverse event.", "switch");
kaitlin("fatal", "adverse-event", "In KAITLIN, 0.5% on AC-KP and 0.2% on AC-THP had a fatal adverse event.", "fatalKa");
kaitlin("primary-cardiac", "cardiac-event", "In KAITLIN, 0.4% on AC-KP and 1.1% on AC-THP had an adjudicated primary cardiac event.", "cardiac");
kaitlin("secondary-cardiac", "cardiac-event", "In KAITLIN, 2.6% on AC-KP and 5.7% on AC-THP had a secondary cardiac event.", "cardiac");
kaitlin("liver", "adverse-event", "In KAITLIN, 47.6% on AC-KP and 15.6% on AC-THP had liver toxicity.", "anyGrade");
kaitlin("platelets", "adverse-event", "In KAITLIN, 32.3% on AC-KP and 4% on AC-THP had thrombocytopenia.", "anyGrade");
kaitlin("bleeding", "adverse-event", "In KAITLIN, 45.9% on AC-KP and 25.9% on AC-THP had bleeding.", "anyGrade");
kaitlin("lung", "adverse-event", "In KAITLIN, 3.3% on AC-KP and 2.2% on AC-THP had pulmonary toxicity of any grade.", "anyGrade");
kaitlin("pneumonitis", "adverse-event", "In KAITLIN, 2.3% on AC-KP and 1.4% on AC-THP had radiation-related pneumonitis.", "radiation");

// PMC9450379
biosim("breast-pp", "pathologic-complete-response", "In the per-protocol analysis, breast pathological complete response was 67.62% with P013 and 71.57% with reference pertuzumab.", "equivalence");
biosim("breast-itt", "pathologic-complete-response", "In the sensitivity analysis, 71 of 107 patients on P013 and 74 of 107 on reference pertuzumab had a pathological complete response in the breast.", "missing");
biosim("breast-positive", "pathologic-complete-response", "In the hormone receptor-positive subgroup, 35 of 63 patients on P013 and 38 of 64 on reference pertuzumab had a pathological complete response in the breast.", "hormone", "subgroup");
biosim("breast-negative", "pathologic-complete-response", "In the hormone receptor-negative subgroup, 36 of 44 patients on P013 and 36 of 43 on reference pertuzumab had a pathological complete response in the breast.", "hormone", "subgroup");
biosim("total", "pathologic-complete-response", "In the P013 trial, 60 of 107 patients on the biosimilar and 68 of 107 on reference pertuzumab had no residual invasive disease in the breast or lymph nodes.", "total");
biosim("orr", "objective-response", "The objective response rate on MRI was 87.85% with P013 and 84.11% with reference pertuzumab.", "imaging");
biosim("cr", "clinical-complete-response", "A clinical complete response was recorded for 64 of 107 patients on P013 and 61 of 107 on reference pertuzumab.", "imaging");
biosim("bcs", "treatment-received", "Among initial mastectomy candidates, 20 of 64 patients on P013 and 21 of 59 on reference pertuzumab had breast-conserving surgery.", "surgery", "subgroup");
biosim("anaemia", "adverse-event", "103 of 107 patients on P013 and 100 of 107 on reference pertuzumab had anaemia of any grade.", "combined");
biosim("platelets", "adverse-event", "69 of 107 patients on P013 and 70 of 107 on reference pertuzumab had thrombocytopenia of any grade.", "combined");
biosim("nausea", "adverse-event", "64 of 107 patients on P013 and 71 of 107 on reference pertuzumab had nausea of any grade.", "combined");
biosim("diarrhoea", "adverse-event", "61 of 107 patients on P013 and 67 of 107 on reference pertuzumab had diarrhoea of any grade.", "combined");
biosim("leukopenia", "adverse-event", "56 of 107 patients on P013 and 51 of 107 on reference pertuzumab had leukopenia of any grade.", "combined");
biosim("neutropenia", "adverse-event", "49 of 107 patients on P013 and 47 of 107 on reference pertuzumab had neutropenia of any grade.", "combined");
biosim("vomiting", "adverse-event", "46 of 107 patients on P013 and 56 of 107 on reference pertuzumab had vomiting of any grade.", "combined");
biosim("severe-anaemia", "adverse-event", "15 of 107 patients on P013 and 10 of 107 on reference pertuzumab had anaemia of grade 3 or 4.", "highGrade");
biosim("severe-platelets", "adverse-event", "13 of 107 patients on P013 and 14 of 107 on reference pertuzumab had thrombocytopenia of grade 3 or 4.", "highGrade");
biosim("severe-neutropenia", "adverse-event", "11 of 107 patients on P013 and 10 of 107 on reference pertuzumab had neutropenia of grade 3 or 4.", "highGrade");
biosim("severe-diarrhoea", "adverse-event", "10 of 107 patients on P013 and 12 of 107 on reference pertuzumab had diarrhoea of grade 3 or 4.", "highGrade");
biosim("severe-alt", "adverse-event", "3 of 107 patients on P013 and 5 of 107 on reference pertuzumab had an increase in alanine aminotransferase of grade 3 or 4.", "highGrade");
biosim("severe-pain", "adverse-event", "2 of 107 patients on P013 and 1 of 107 on reference pertuzumab had abdominal pain of grade 3 or 4.", "highGrade");
biosim("severe-infection", "adverse-event", "2 of 107 patients on P013 and 1 of 107 on reference pertuzumab had infectious diarrhoea of grade 3 or 4.", "highGrade");
biosim("severe-fever", "adverse-event", "2 of 107 patients on P013 and 1 of 107 on reference pertuzumab had fever of grade 3 or 4.", "highGrade");
biosim("severe-vomiting", "adverse-event", "0 of 107 patients on P013 and 3 of 107 on reference pertuzumab had vomiting of grade 3 or 4.", "highGrade");
biosim("serious", "adverse-event", "Serious adverse events affected 24 of 107 patients on P013 and 15 of 107 on reference pertuzumab.", "serious");
biosim("lvef", "cardiac-event", "A significant fall in left ventricular ejection fraction occurred in 2 of 107 patients on P013 and 4 of 107 on reference pertuzumab.", "lvef");

const additions: Record<string, SliceAddition> = {
  "breast-radiotherapy": radiation,
  "breast-survivorship": supportive,
  "her2-residual": breast,
};

// Attach to the extended slices before their claims and cohorts are indexed.
export function registerPool31([name, slice]: readonly [string, SliceAddition]) {
  const extra = additions[name];
  if (!extra) return;
  slice.cohorts.push(...extra.cohorts);
  slice.bindings.push(...extra.bindings);
  slice.claims.push(...extra.claims);
  slice.defeaters.push(...extra.defeaters);
}
