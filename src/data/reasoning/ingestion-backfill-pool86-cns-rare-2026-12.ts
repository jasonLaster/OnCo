import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { PaperResultInput } from "@/lib/paper-result";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import results from "../paper-results-fulltext-pool86-cns-rare-2026-12.json";

// SHA-256 of the Europe PMC fullTextXML responses before parsing JATS.
// PMC6344541 fe07e1d7b949b9e071b564b239156fa5f06b8ffa15402f29fa64e16a4cfc1b31
// PMC8717895 22d83295f4ac6bd63bb6688c40249ab0c32cd7b89631f2f67fceac72954ab94f
// PMC9340643 27359bfe5d57b1587df43ff9680739467d25afb631b172dffbec2825ad620ff6
// PMC10836763 c4194ec77c9087776d6e4a4c4d629d249f4a1f5747390ae1bd845cd93713b27a

// The CNS slice hosts these studies without adding them to adult glioblastoma decisions.
// The monitoring study and the dose-escalation report are different analyses of ONC014.
const radiation = { kind: "radiotherapy", id: "focal-radiotherapy" } as const;
const ultrasound = { kind: "procedure", id: "mr-guided-focused-ultrasound" } as const;
const crenolanib = { kind: "strategy", id: "crenolanib-dose-escalation" } as const;
const regimens = {
  fus: [ultrasound, { kind: "strategy", id: "preoperative-chemotherapy" }],
  dox: [ultrasound, { kind: "strategy", id: "liposomal-doxorubicin" }],
  tmz: [ultrasound, "temozolomide"],
  cre: [crenolanib],
  creRT: [crenolanib, radiation],
  onc: ["dordaviprone"],
  bev: ["dordaviprone", "bevacizumab"],
  ind: ["indoximod", { kind: "strategy", id: "chemotherapy-or-radiation" }],
  indTMZ: ["indoximod", "temozolomide"],
  indRT: ["indoximod", radiation, "temozolomide"],
  indCross: ["indoximod", "cyclophosphamide", "etoposide"],
} satisfies Record<string, ResultBindingInput["intervention"]>;

// The endpoint vocabulary has no separate tissue-profile or pharmacokinetic
// family. Keep those as descriptive profiles of the treated group, with the
// precise assay and endpointType on each result. No tissue test is circulating DNA.
const extra: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const profiles = new Map<string, [string, keyof typeof regimens]>();
function cohort(cancer: string, regimen: keyof typeof regimens, group: SliceAddition["cohorts"][number]) {
  profiles.set(group.id, [cancer, regimen]);
  extra.cohorts.push(group);
}


cohort("brain-tumours", "fus", { id: "p86-fus", description: "NCT02343991, patients with glioma undergoing focused ultrasound before surgery", n: 5 });
cohort("brain-tumours", "dox", { id: "p86-fus-1", description: "Focused ultrasound study, participant 1", n: 1, containedIn: "p86-fus" });
cohort("brain-tumours", "tmz", { id: "p86-fus-3", description: "Focused ultrasound study, participant 3", n: 1, containedIn: "p86-fus" });
cohort("brain-tumours", "tmz", { id: "p86-fus-4", description: "Focused ultrasound study, participant 4", n: 1, containedIn: "p86-fus" });
cohort("brain-tumours", "tmz", { id: "p86-fus-5", description: "Focused ultrasound study, participant 5", n: 1, containedIn: "p86-fus" });

cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre", description: "SJPDGF, children and young adults treated with crenolanib", trial: "nct01393912", n: 55 });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a", description: "SJPDGF stratum A, newly diagnosed pontine glioma with focal radiation", trial: "nct01393912", n: 32, containedIn: "p86-cre" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b", description: "SJPDGF stratum B, recurrent or progressive high-grade glioma including pontine glioma", trial: "nct01393912", n: 23, containedIn: "p86-cre" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-1", description: "SJPDGF stratum A, crenolanib dose level 1", trial: "nct01393912", n: 12, containedIn: "p86-cre-a" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-2", description: "SJPDGF stratum A, crenolanib dose level 2", trial: "nct01393912", n: 6, containedIn: "p86-cre-a" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-3", description: "SJPDGF stratum A, crenolanib dose level 3", trial: "nct01393912", n: 6, containedIn: "p86-cre-a" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-4", description: "SJPDGF stratum A, crenolanib dose level 4", trial: "nct01393912", n: 8, containedIn: "p86-cre-a" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-1", description: "SJPDGF stratum B, crenolanib dose level 1", trial: "nct01393912", n: 3, containedIn: "p86-cre-b" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-2", description: "SJPDGF stratum B, crenolanib dose level 2", trial: "nct01393912", n: 6, containedIn: "p86-cre-b" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-3", description: "SJPDGF stratum B, crenolanib dose level 3", trial: "nct01393912", n: 7, containedIn: "p86-cre-b" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-4", description: "SJPDGF stratum B, crenolanib dose level 4", trial: "nct01393912", n: 7, containedIn: "p86-cre-b" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-dlt", description: "SJPDGF stratum A, evaluable at dose level four", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-4" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-dlt", description: "SJPDGF stratum B, evaluable at dose level four", trial: "nct01393912", n: 5, containedIn: "p86-cre-b-4" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-single", description: "SJPDGF, first-dose exposure and toxicity data", trial: "nct01393912", n: 50, containedIn: "p86-cre" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-steady", description: "SJPDGF, steady-state exposure and toxicity data", trial: "nct01393912", n: 38, containedIn: "p86-cre" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-csf", description: "SJPDGF stratum A2, patients with cerebrospinal fluid sampling", trial: "nct01393912", n: 2, containedIn: "p86-cre-a" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-csf-14", description: "SJPDGF, cycle three cerebrospinal fluid collected on day 14", trial: "nct01393912", n: 1, containedIn: "p86-cre-csf" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-csf-28", description: "SJPDGF, cycle three cerebrospinal fluid collected on day 28", trial: "nct01393912", n: 1, containedIn: "p86-cre-csf" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-tissue", description: "SJPDGF stratum A, patients with tumour sampling", trial: "nct01393912", n: 17, containedIn: "p86-cre-a" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-status", description: "SJPDGF stratum A, patients with interpretable PDGFRA status", trial: "nct01393912", containedIn: "p86-cre-a-tissue" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-histone", description: "SJPDGF stratum A, tissue evaluable for histone H3 K27M", trial: "nct01393912", n: 12, containedIn: "p86-cre-a-tissue" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-snv", description: "SJPDGF stratum A, tissue evaluable for a PDGFRA sequence variant", trial: "nct01393912", n: 10, containedIn: "p86-cre-a-tissue" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-a-cnv", description: "SJPDGF stratum A, tissue evaluable for a PDGFRA copy number change", trial: "nct01393912", n: 15, containedIn: "p86-cre-a-tissue" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-tissue", description: "SJPDGF stratum B, patients with tumour sampling", trial: "nct01393912", n: 15, containedIn: "p86-cre-b" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-status", description: "SJPDGF stratum B, patients with interpretable PDGFRA status", trial: "nct01393912", containedIn: "p86-cre-b-tissue" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-histone", description: "SJPDGF stratum B, tissue evaluable for histone H3 K27M", trial: "nct01393912", n: 10, containedIn: "p86-cre-b-tissue" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-snv", description: "SJPDGF stratum B, tissue evaluable for a PDGFRA sequence variant", trial: "nct01393912", n: 10, containedIn: "p86-cre-b-tissue" });
cohort("paediatric-high-grade-glioma", "cre", { id: "p86-cre-b-cnv", description: "SJPDGF stratum B, tissue evaluable for a PDGFRA copy number change", trial: "nct01393912", n: 13, containedIn: "p86-cre-b-tissue" });

cohort("dipg-dmg", "onc", { id: "p86-onc", description: "ONC014, serial monitoring study including patients outside Arm D", trial: "nct03416530", n: 28 });
cohort("dipg-dmg", "onc", { id: "p86-onc-d", description: "ONC014 Arm D, planned serial lumbar punctures", trial: "nct03416530", n: 24, containedIn: "p86-onc" });
cohort("dipg-dmg", "onc", { id: "p86-onc-s", description: "ONC014 serial samples with confirmed H3.3 K27M", trial: "nct03416530", n: 17, containedIn: "p86-onc" });
cohort("dipg-dmg", "onc", { id: "p86-onc-nr", description: "ONC014 patients enrolled after radiation before progression in the monitoring analysis", trial: "nct03416530", n: 13, containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-plasma", description: "ONC014, plasma spike analysis", trial: "nct03416530", n: 16, containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-plasma-samples", description: "ONC014, participants providing serial plasma specimens", trial: "nct03416530", containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-plasma-mri", description: "ONC014, plasma samples paired with MRI", trial: "nct03416530", containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-csf", description: "ONC014, cerebrospinal fluid spike analysis", trial: "nct03416530", n: 11, containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-csf-samples", description: "ONC014, participants providing serial cerebrospinal fluid specimens", trial: "nct03416530", containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-csf-mri", description: "ONC014, cerebrospinal fluid samples paired with MRI", trial: "nct03416530", containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-fall", description: "ONC014, nonrecurrent disease with a fall in plasma variant fraction", trial: "nct03416530", containedIn: "p86-onc-nr" });
cohort("dipg-dmg", "onc", { id: "p86-onc-thal", description: "ONC014, illustrated thalamic case", trial: "nct03416530", n: 1, containedIn: "p86-onc-s" });
cohort("dipg-dmg", "bev", { id: "p86-onc-spine", description: "ONC014, illustrated spinal case", trial: "nct03416530", n: 1, containedIn: "p86-onc-s" });
cohort("dipg-dmg", "onc", { id: "p86-onc-pons", description: "ONC014, illustrated pontine case", trial: "nct03416530", n: 1, containedIn: "p86-onc-s" });

cohort("brain-tumours", "ind", { id: "p86-ind", description: "Indoximod phase I study in children and young adults with brain tumours", trial: "nct02502708", n: 81 });
cohort("brain-tumours", "ind", { id: "p86-ind-r", description: "Indoximod, recurrent brain tumours", trial: "nct02502708", n: 68, containedIn: "p86-ind" });
cohort("brain-tumours", "indTMZ", { id: "p86-ind-tmz", description: "Indoximod group 1, dose escalation with temozolomide", trial: "nct02502708", n: 21, containedIn: "p86-ind-r" });
cohort("brain-tumours", "indRT", { id: "p86-ind-rt", description: "Indoximod group 3a, dose escalation with radiation", trial: "nct02502708", n: 14, containedIn: "p86-ind-r" });
cohort("dipg-dmg", "indRT", { id: "p86-ind-d", description: "Indoximod group 3b, newly diagnosed diffuse intrinsic pontine glioma", trial: "nct02502708", n: 13, containedIn: "p86-ind" });
cohort("ependymoma", "ind", { id: "p86-ind-ep", description: "Indoximod, recurrent ependymoma", trial: "nct02502708", n: 27, containedIn: "p86-ind-r" });
cohort("medulloblastoma", "ind", { id: "p86-ind-med", description: "Indoximod, recurrent medulloblastoma", trial: "nct02502708", n: 13, containedIn: "p86-ind-r" });
cohort("paediatric-high-grade-glioma", "ind", { id: "p86-ind-hgg", description: "Indoximod, recurrent glioblastoma or high-grade glioma", trial: "nct02502708", n: 19, containedIn: "p86-ind-r" });
cohort("ependymoma", "indRT", { id: "p86-ind-full", description: "Indoximod, ependymoma with full-dose re-irradiation to all sites", trial: "nct02502708", n: 8, containedIn: "p86-ind-ep" });
cohort("ependymoma", "ind", { id: "p86-ind-other", description: "Indoximod, ependymoma without full-dose re-irradiation to all sites", trial: "nct02502708", n: 19, containedIn: "p86-ind-ep" });
cohort("brain-tumours", "indCross", { id: "p86-ind-cross", description: "Indoximod, recurrent tumours crossing over to second-line chemotherapy", trial: "nct02502708", n: 18, containedIn: "p86-ind-r" });
cohort("brain-tumours", "ind", { id: "p86-ind-long", description: "Indoximod treatment longer than 30 months", trial: "nct02502708", n: 8, containedIn: "p86-ind" });
cohort("brain-tumours", "ind", { id: "p86-ind-free", description: "Indoximod, prolonged survivors with no active disease for at least 36 months", trial: "nct02502708", n: 4, containedIn: "p86-ind-r" });
cohort("brain-tumours", "ind", { id: "p86-ind-eval", description: "Indoximod, recurrent tumours evaluable for response or clinical progression", trial: "nct02502708", n: 67, containedIn: "p86-ind-r" });
cohort("brain-tumours", "ind", { id: "p86-ind-meas", description: "Indoximod, measurable recurrent tumours evaluable for lesion response", trial: "nct02502708", n: 63, containedIn: "p86-ind-r" });
cohort("brain-tumours", "ind", { id: "p86-ind-rad", description: "Indoximod, measurable recurrent tumours with recent or on-study radiation", trial: "nct02502708", n: 41, containedIn: "p86-ind-meas" });
cohort("brain-tumours", "indTMZ", { id: "p86-ind-pk", description: "Indoximod group 1 at the highest studied dose with pharmacokinetic measurements", trial: "nct02502708", containedIn: "p86-ind-tmz" });
cohort("medulloblastoma", "indRT", { id: "p86-ind-mds", description: "Indoximod, long-term survivor treated with focal re-irradiation", trial: "nct02502708", n: 1, containedIn: "p86-ind-free" });
cohort("brain-tumours", "ind", { id: "p86-ind-meas-response", description: "Indoximod, response at lesion level with measurable recurrent disease", trial: "nct02502708", n: 26, containedIn: "p86-ind-meas" });
cohort("brain-tumours", "ind", { id: "p86-ind-meas-no-response", description: "Indoximod, no response at lesion level with measurable recurrent disease", trial: "nct02502708", n: 37, containedIn: "p86-ind-meas" });
cohort("brain-tumours", "ind", { id: "p86-ind-rad-response", description: "Indoximod, response at lesion level with recent or on-study radiation", trial: "nct02502708", n: 18, containedIn: "p86-ind-rad" });
cohort("brain-tumours", "ind", { id: "p86-ind-rad-no-response", description: "Indoximod, no response at lesion level with recent or on-study radiation", trial: "nct02502708", n: 23, containedIn: "p86-ind-rad" });
cohort("dipg-dmg", "indRT", { id: "p86-ind-d-case-1", description: "Indoximod, pontine glioma with 7.6 months of radiographic response", trial: "nct02502708", n: 1, containedIn: "p86-ind-d" });
cohort("dipg-dmg", "indRT", { id: "p86-ind-d-case-2", description: "Indoximod, pontine glioma with 13.3 months of radiographic response", trial: "nct02502708", n: 1, containedIn: "p86-ind-d" });
cohort("brain-tumours", "ind", { id: "p86-ind-seq", description: "Indoximod, paired circulating T cell samples", trial: "nct02502708", n: 16, containedIn: "p86-ind" });
cohort("brain-tumours", "ind", { id: "p86-ind-pool", description: "Indoximod, pooled samples selected for lesion response, clone expansion and sample quality", trial: "nct02502708", n: 4, containedIn: "p86-ind-seq" });
cohort("ependymoma", "ind", { id: "p86-ind-ep-typed", description: "Indoximod, ependymoma with available typing", trial: "nct02502708", n: 12, containedIn: "p86-ind-ep" });
cohort("medulloblastoma", "ind", { id: "p86-ind-med-typed", description: "Indoximod, medulloblastoma with available typing", trial: "nct02502708", n: 7, containedIn: "p86-ind-med" });
cohort("dipg-dmg", "indRT", { id: "p86-ind-d-typed", description: "Indoximod, pontine glioma with available typing", trial: "nct02502708", n: 4, containedIn: "p86-ind-d" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-1", description: "SJPDGF stratum A, 100 mg/m² whole tablets, day 1 serum samples", trial: "nct01393912", n: 5, containedIn: "p86-cre-a-1" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-2", description: "SJPDGF stratum A, 100 mg/m² whole tablets, day 28 serum samples", trial: "nct01393912", n: 4, containedIn: "p86-cre-a-1" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-3", description: "SJPDGF stratum A, 100 mg/m² crushed tablets, day 1 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-1" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-4", description: "SJPDGF stratum A, 100 mg/m² crushed tablets, day 28 serum samples", trial: "nct01393912", n: 5, containedIn: "p86-cre-a-1" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-5", description: "SJPDGF stratum A, 130 mg/m², day 1 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-2" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-6", description: "SJPDGF stratum A, 130 mg/m², day 28 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-2" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-7", description: "SJPDGF stratum A, 170 mg/m², day 1 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-3" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-8", description: "SJPDGF stratum A, 170 mg/m², day 28 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-3" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-9", description: "SJPDGF stratum A, 220 mg/m², day 1 serum samples", trial: "nct01393912", n: 7, containedIn: "p86-cre-a-4" });
cohort("dipg-dmg", "creRT", { id: "p86-cre-pk-10", description: "SJPDGF stratum A, 220 mg/m², day 28 serum samples", trial: "nct01393912", n: 6, containedIn: "p86-cre-a-4" });
cohort("dipg-dmg", "cre", { id: "p86-cre-b-dipg", description: "SJPDGF stratum B, pontine glioma with histone testing", trial: "nct01393912", n: 5, containedIn: "p86-cre-b-histone" });
cohort("dipg-dmg", "onc", { id: "p86-onc-plasma-early", description: "ONC014, patients with a plasma rise preceding progression", trial: "nct03416530", n: 8, containedIn: "p86-onc-plasma" });
cohort("dipg-dmg", "onc", { id: "p86-onc-csf-early", description: "ONC014, patients with a spinal fluid rise preceding progression", trial: "nct03416530", n: 5, containedIn: "p86-onc-csf" });

const limits = {
  fus: "Patients were selected for surgery and followed for three months. This small feasibility study could miss uncommon or later complications.",
  opening: "Opening the blood-brain barrier is a technical outcome. One patient had acoustic evidence alone, and this study did not test tumour control.",
  delivery: "Only two participants had paired samples. The chemotherapy drugs differed, sampling was imprecise and the temozolomide readings fell outside the detection range.",
  grade: "These events were at least possibly related to crenolanib during or after the initial observation period. Children also had radiation. The small dose groups were enrolled sequentially.",
  dlt: "The dose limit was assessed over eight weeks with radiation and four weeks in recurrent disease. Some participants stopped too early for assessment.",
  duration: "Duration reflects tolerance, disease course and the study limit on treatment. It cannot establish benefit.",
  clock: "Overall survival starts at diagnosis. Progression-free survival starts at treatment. The recurrent cohort had already survived to enrolment.",
  history: "The historical comparison was restricted by age and came from an earlier period at the same hospital. A nonsignificant test cannot establish equivalence.",
  tissue: "Tissue was available for only some patients and often came from progression or autopsy. Assay denominators differ and no marker can establish treatment benefit here.",
  exposure: "Exposure varied widely. The groups with drug measurements and toxicity data changed between the first dose and steady state.",
  sample: "These counts refer to repeated specimens. The analysis required serial sampling and excluded some patients with early progression or safety concerns.",
  puncture: "Investigators could waive lumbar punctures when symptoms suggested raised intracranial pressure. The experience applies only to procedures they judged feasible.",
  vaf: "Change was defined using the last available sample. One outlier strongly influenced the plasma correlation. This association cannot identify who benefits from the drug.",
  spike: "The threshold was a rise of at least 25% from baseline. Some rises coincided with progression or occurred without subsequent progression. A rise alone cannot establish progression.",
  case: "This is an individual observation with concurrent or prior treatment. It cannot establish the accuracy of a monitoring test or predict another patient’s outcome.",
  ind: "The investigators assessed toxicity of the combination. Disease progression and accompanying treatments can also cause serious events.",
  indOS: "Survival was reported from study entry. Tumour type, earlier therapies and subsequent treatment varied, and each diagnostic group was small.",
  rt: "Clinicians selected radiation and its extent according to clinical need. The groups could differ in prognosis before treatment.",
  cross: "Only patients who could remain on the first regimen long enough and chose to continue after progression contributed. Times include treatment before crossover.",
  review: "The response analysis included clinical progression without imaging. Shrinkage of an individual lesion could coexist with progression elsewhere.",
  response: "This post hoc group was defined during follow-up. Patients needed time to show a response and tumour types differed between groups. Longer survival cannot be attributed to treatment.",
  long: "This group was selected by prolonged treatment or survival. Other therapies may have contributed and the observation does not estimate the chance of remission.",
  immune: "Investigators selected samples for this exploratory analysis. Expansion of circulating clones cannot establish tumour killing or clinical benefit.",
  pontine: "Patients received radiation and steroids. Biopsy was optional and post-radiation imaging alone cannot isolate an effect of indoximod.",
  typing: "Molecular typing was available only for selected tumours. These descriptive findings cannot identify who benefits from treatment.",
};

type Reading = [Endpoint, string, keyof typeof limits, string?];
const readings: Record<string, Reading> = {
  "p86-fus-opened": ["local-treatment-success", "Investigators reported temporary opening of the blood-brain barrier in 5 of 5 patients, including one with acoustic evidence alone.", "opening", "Gadolinium-enhanced MRI and acoustic feedback"],
  "p86-fus-tolerated": ["adverse-event", "All 5 patients underwent focused ultrasound without a clinically significant adverse event attributed to ultrasound.", "fus"],
  "p86-fus-pain": ["adverse-event", "Back pain on the MRI table led 1 of 5 patients to stop before the last target.", "fus"],
  "p86-fus-headache": ["adverse-event", "Two of 5 patients reported headaches at helmet attachment sites. Both headaches resolved before surgery.", "fus"],
  "p86-fus-field": ["adverse-event", "A visual field deficit after surgery in 1 of 5 patients had resolved by postoperative day 14.", "fus"],
  "p86-fus-sampling": ["treatment-received", "Only two participants had paired tissue drug measurements. The other samples were too small.", "delivery"],
  "p86-fus-1-enhance": ["local-treatment-success", "After focused ultrasound, participant 1 had 40% enhancement (reported as 40 ± 11%).", "opening", "T1-weighted MRI"],
  "p86-fus-1-delivery": ["treatment-received", "Doxorubicin levels were 0.22 ng/mg in sonicated tissue and 0.15 ng/mg in adjacent tissue.", "delivery", "Liquid chromatography and mass spectrometry"],
  "p86-fus-3-enhance": ["local-treatment-success", "After focused ultrasound, participant 3 had 50% enhancement (reported as 50 ± 22%).", "opening", "T1-weighted MRI"],
  "p86-fus-4-enhance": ["local-treatment-success", "After focused ultrasound, participant 4 had 15% enhancement (reported as 15 ± 5%).", "opening", "T1-weighted MRI"],
  "p86-fus-4-delivery": ["treatment-received", "Both temozolomide readings fell outside the detection range and cannot establish how much drug reached the tissue.", "delivery", "Liquid chromatography and mass spectrometry"],
  "p86-fus-5-enhance": ["local-treatment-success", "After focused ultrasound, participant 5 had 35% enhancement (reported as 35 ± 15%).", "opening", "T1-weighted MRI"],
  "p86-cre-a-early-stop": ["treatment-discontinuation", "In SJPDGF stratum A, 2 of 32 patients stopped early for reasons other than toxicity.", "dlt"],
  "p86-cre-a-dlt-limit": ["adverse-event", "In SJPDGF stratum A, 2 of 6 evaluable patients at the highest tested dose had dose-limiting toxicity. The authors reported grade 3 elevations in GGT and ALT at that dose.", "dlt"],
  "p86-cre-a-mtd": ["adverse-event", "In SJPDGF stratum A, the investigators set the maximum tolerated daily dose of crenolanib at 170 mg/m².", "dlt"],
  "p86-cre-a-days": ["treatment-received", "In SJPDGF stratum A, median treatment duration was 179 days.", "duration"],
  "p86-cre-a-cycles": ["treatment-received", "In SJPDGF stratum A, patients received a median of 7 cycles.", "duration"],
  "p86-cre-a-complete": ["treatment-received", "In SJPDGF stratum A, 2 of 32 patients completed all 26 cycles.", "duration"],
  "p86-cre-a-progression-free-survival-6": ["progression-free-survival", "In SJPDGF stratum A, estimated progression-free survival at 6 months from treatment start was 74.9% (reported as 74.9 ± 8.2%).", "clock"],
  "p86-cre-a-progression-free-survival-1": ["progression-free-survival", "In SJPDGF stratum A, estimated progression-free survival at 1 year from treatment start was 17.8% (reported as 17.8 ± 7.2%).", "clock"],
  "p86-cre-a-overall-survival-1": ["overall-survival", "In SJPDGF stratum A, estimated overall survival at 1 year from diagnosis was 43.3% (reported as 43.3 ± 8.7%).", "clock"],
  "p86-cre-a-overall-survival-2": ["overall-survival", "In SJPDGF stratum A, estimated overall survival at 2 years from diagnosis was 20% (reported as 20 ± 6.8%).", "clock"],
  "p86-cre-a-died": ["overall-survival", "In SJPDGF stratum A, 30 of 32 patients had died by last follow-up.", "clock"],
  "p86-cre-b-early-stop": ["treatment-discontinuation", "In SJPDGF stratum B, 3 of 23 patients stopped early for reasons other than toxicity.", "dlt"],
  "p86-cre-b-dlt-limit": ["adverse-event", "In SJPDGF stratum B, 2 of 5 evaluable patients at the highest tested dose had dose-limiting toxicity. The authors reported grade 3 elevations in amylase, GGT, ALT and AST at that dose.", "dlt"],
  "p86-cre-b-mtd": ["adverse-event", "In SJPDGF stratum B, the investigators set the maximum tolerated daily dose of crenolanib at 170 mg/m².", "dlt"],
  "p86-cre-b-days": ["treatment-received", "In SJPDGF stratum B, median treatment duration was 36 days.", "duration"],
  "p86-cre-b-cycles": ["treatment-received", "In SJPDGF stratum B, patients received a median of 2 cycles.", "duration"],
  "p86-cre-b-complete": ["treatment-received", "In SJPDGF stratum B, 1 of 23 patients completed all 26 cycles.", "duration"],
  "p86-cre-b-progression-free-survival-6": ["progression-free-survival", "In SJPDGF stratum B, estimated progression-free survival at 6 months from treatment start was 10.3% (reported as 10.3 ± 5.6%).", "clock"],
  "p86-cre-b-progression-free-survival-1": ["progression-free-survival", "In SJPDGF stratum B, estimated progression-free survival at 1 year from treatment start was 5.2% (reported as 5.2 ± 3.5%).", "clock"],
  "p86-cre-b-overall-survival-1": ["overall-survival", "In SJPDGF stratum B, estimated overall survival at 1 year from diagnosis was 72.1% (reported as 72.1 ± 9.5%).", "clock"],
  "p86-cre-b-overall-survival-2": ["overall-survival", "In SJPDGF stratum B, estimated overall survival at 2 years from diagnosis was 33.7% (reported as 33.7 ± 9.7%).", "clock"],
  "p86-cre-b-died": ["overall-survival", "In SJPDGF stratum B, all 23 patients had died by last follow-up.", "clock"],
  "p86-cre-a-progressed": ["clinical-progression", "In SJPDGF stratum A, 29 of 32 patients had disease progression.", "clock"],
  "p86-cre-a-long": ["progression-free-survival", "In SJPDGF stratum A, 2 of 32 patients lived more than two years without progression. One had a lower-grade tumour on biopsy.", "clock"],
  "p86-cre-b-early": ["clinical-progression", "In SJPDGF stratum B, 9 of 23 patients progressed before the second cycle.", "clock"],
  "p86-cre-b-six": ["treatment-received", "In SJPDGF stratum B, 2 of 23 patients received at least 6 cycles.", "duration"],
  "p86-cre-b-response": ["objective-response", "The investigators observed no objective radiological responses in SJPDGF stratum B.", "clock"],
  "p86-cre-a-historical": ["overall-survival", "Overall survival in SJPDGF stratum A did not differ significantly from the historical series of 189 patients (P = 0.99).", "history"],
  "p86-cre-a-neut-stop": ["treatment-discontinuation", "In SJPDGF stratum A, 1 of 32 patients stopped therapy because of recurrent grade 3 neutropenia.", "dlt"],
  "p86-cre-single-tox": ["adverse-event", "Among patients with exposure data, 18 of 50 had at least one qualifying toxicity within the first 28 days.", "exposure"],
  "p86-cre-single-tox-rank": ["adverse-event", "Crenolanib exposure showed no significant association with toxicity within the first 28 days (Spearman correlation 0.1, P = 0.478).", "exposure"],
  "p86-cre-single-tox-test": ["adverse-event", "Crenolanib exposure showed no significant association with toxicity within the first 28 days (Wilcoxon–Mann–Whitney P = 0.507).", "exposure"],
  "p86-cre-steady-tox": ["adverse-event", "Among patients with exposure data, 29 of 38 had at least one qualifying toxicity after the first 28 days.", "exposure"],
  "p86-cre-steady-tox-rank": ["adverse-event", "Crenolanib exposure showed no significant association with toxicity after the first 28 days (Spearman correlation -0.07, P = 0.7).", "exposure"],
  "p86-cre-steady-tox-test": ["adverse-event", "Crenolanib exposure showed no significant association with toxicity after the first 28 days (Wilcoxon–Mann–Whitney P = 1).", "exposure"],
  "p86-cre-a-auc": ["treatment-received", "Investigators found no significant difference in AUC between crushed and whole crenolanib tablets (P = 0.93).", "exposure"],
  "p86-cre-a-peak": ["treatment-received", "Investigators found no significant difference in peak concentration between crushed and whole crenolanib tablets (P = 0.66).", "exposure"],
  "p86-cre-half-life": ["treatment-received", "Across doses, median crenolanib half-life was 7.1 hours.", "exposure"],
  "p86-cre-time-to-peak": ["treatment-received", "Across doses, median crenolanib time to peak was 4 hours.", "exposure"],
  "p86-cre-csf-14-level": ["treatment-received", "The cerebrospinal fluid crenolanib level on day 14 was 9.15 nM.", "exposure"],
  "p86-cre-csf-28-level": ["treatment-received", "The cerebrospinal fluid crenolanib level on day 28 was 13.6 nM.", "exposure"],
  "p86-cre-csf-28-ratio": ["treatment-received", "The paired serum sample measured 546 nM, giving a cerebrospinal fluid to serum ratio of 0.025.", "exposure"],
  "p86-cre-a-histone-profile": ["treatment-received", "In SJPDGF stratum A, 11 of 12 evaluable samples showed histone H3 K27M.", "tissue", "Tumour tissue, histone H3 K27M"],
  "p86-cre-a-snv-profile": ["treatment-received", "In SJPDGF stratum A, 4 of 10 evaluable samples showed a PDGFRA sequence variant.", "tissue", "Tumour tissue, a PDGFRA sequence variant"],
  "p86-cre-a-cnv-profile": ["treatment-received", "In SJPDGF stratum A, 7 of 15 evaluable samples showed a PDGFRA copy number change. One showed copy number gain and the rest showed amplification.", "tissue", "Tumour tissue, a PDGFRA copy number change"],
  "p86-cre-a-status-treatment-received": ["treatment-received", "In SJPDGF stratum A, the investigators reported no obvious difference in treatment duration by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-cre-a-status-overall-survival": ["overall-survival", "In SJPDGF stratum A, the investigators reported no significant difference in overall survival by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-cre-a-status-progression-free-survival": ["progression-free-survival", "In SJPDGF stratum A, the investigators reported no significant difference in progression-free survival by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-cre-b-histone-profile": ["treatment-received", "In SJPDGF stratum B, 5 of 10 evaluable samples showed histone H3 K27M.", "tissue", "Tumour tissue, histone H3 K27M"],
  "p86-cre-b-snv-profile": ["treatment-received", "In SJPDGF stratum B, 3 of 10 evaluable samples showed a PDGFRA sequence variant.", "tissue", "Tumour tissue, a PDGFRA sequence variant"],
  "p86-cre-b-cnv-profile": ["treatment-received", "In SJPDGF stratum B, 5 of 13 evaluable samples showed a PDGFRA copy number change. One showed copy number gain and the rest showed amplification.", "tissue", "Tumour tissue, a PDGFRA copy number change"],
  "p86-cre-b-status-treatment-received": ["treatment-received", "In SJPDGF stratum B, the investigators reported no obvious difference in treatment duration by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-cre-b-status-overall-survival": ["overall-survival", "In SJPDGF stratum B, the investigators reported no significant difference in overall survival by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-cre-b-status-progression-free-survival": ["progression-free-survival", "In SJPDGF stratum B, the investigators reported no significant difference in progression-free survival by PDGFRA status.", "tissue", "Tumour PDGFRA sequence or copy number variant"],
  "p86-onc-d-waived": ["adverse-event", "Investigators waived 6 of 35 planned lumbar punctures for concern about intracranial pressure and reported no puncture complications.", "puncture"],
  "p86-onc-plasma-samples-detected": ["ctdna-detection", "The assay detected tumour DNA in 53 of 62 plasma samples.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-plasma-lead": ["ctdna-detection", "A rise in the plasma variant fraction preceded progression in 8 of 16 cases.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-plasma-mri-size": ["ctdna-detection", "The researchers found no correlation between plasma variant fraction and tumour size on MRI.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-plasma-samples-site": ["ctdna-detection", "The researchers found no correlation between plasma variant fraction and tumour location.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-plasma-samples-dna": ["ctdna-detection", "The researchers found no correlation between plasma variant fraction and cell-free DNA concentration.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-nr-plasma-delta": ["progression-free-survival", "A larger fall in the plasma variant fraction correlated with longer progression-free survival.", "vaf", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-plasma-months": ["ctdna-detection", "The median interval between a rise in plasma and progression was about 3 months.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-csf-samples-detected": ["ctdna-detection", "The assay detected tumour DNA in 28 of 29 cerebrospinal fluid samples.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-csf-lead": ["ctdna-detection", "A rise in the cerebrospinal fluid variant fraction preceded progression in 5 of 11 cases.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-csf-mri-size": ["ctdna-detection", "The researchers found no correlation between cerebrospinal fluid variant fraction and tumour size on MRI.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-csf-samples-site": ["ctdna-detection", "The researchers found no correlation between cerebrospinal fluid variant fraction and tumour location.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-csf-samples-dna": ["ctdna-detection", "The researchers found no correlation between cerebrospinal fluid variant fraction and cell-free DNA concentration.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-nr-csf-delta": ["progression-free-survival", "A larger fall in the cerebrospinal fluid variant fraction correlated with longer progression-free survival.", "vaf", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-csf-months": ["ctdna-detection", "The median interval between a rise in cerebrospinal fluid and progression was about 2 months.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-plasma-same": ["ctdna-detection", "In 3 of 16 patients a plasma rise coincided with progression.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-onc-plasma-false": ["ctdna-detection", "The authors reported one false positive plasma peak.", "spike", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-onc-s-fluids": ["ctdna-detection", "The researchers reported higher variant fractions in cerebrospinal fluid than in plasma.", "sample", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-onc-nr-csf-pfs": ["progression-free-survival", "Among patients enrolled before recurrence, median progression-free survival was 559 days with a fall in cerebrospinal fluid tumour DNA versus 248 days with a rise (P = 0.0042).", "vaf", "H3.3 K27M variant allele fraction by droplet digital PCR in cerebrospinal fluid"],
  "p86-onc-fall-pfs": ["progression-free-survival", "Median progression-free survival was 327 days among patients with falling plasma tumour DNA.", "vaf", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-nr-plasma-pfs": ["progression-free-survival", "The plasma association was not statistically significant. The Results section gives P = 0.06 and the abstract gives a different value.", "vaf", "H3.3 K27M variant allele fraction by droplet digital PCR in plasma"],
  "p86-onc-thal-course": ["objective-response", "In a thalamic case, plasma tumour DNA fell during apparent MRI worsening and the tumour later regressed by 85%.", "case", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-onc-spine-course": ["clinical-progression", "In a spinal case, plasma tumour DNA rose despite apparent shrinkage on bevacizumab. Progression was seen 8 weeks later.", "case", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-onc-pons-course": ["clinical-progression", "In one pontine case, a spinal fluid rise preceded progression at day 111 while the plasma rise coincided with progression.", "case", "H3.3 K27M variant allele fraction by droplet digital PCR"],
  "p86-ind-tmz-thrombocytopenia": ["adverse-event", "In the temozolomide dose-escalation group, 1 of 21 patients had regimen-limiting grade 3 thrombocytopenia and continued after a dose adjustment.", "ind"],
  "p86-ind-rt-liver-enzyme-elevation": ["adverse-event", "In the radiation dose-escalation group, 1 of 14 patients had regimen-limiting grade 3 liver enzyme elevations and left the study.", "ind"],
  "p86-ind-rt-stop": ["treatment-discontinuation", "One patient in the indoximod radiation dose-escalation group left the study after liver enzyme elevations delayed the next cycle by more than 5 weeks.", "ind"],
  "p86-ind-dose": ["adverse-event", "The study selected 19.2 mg/kg per dose twice daily and did not reach a maximum tolerated dose.", "ind"],
  "p86-ind-pk-auc": ["treatment-received", "At the 120% dose level, indoximod AUC was reported as 102 ± 22 µM·h.", "ind"],
  "p86-ind-pk-cmax": ["treatment-received", "At the 120% dose level, indoximod Cmax was reported as 15 ± 5 µM.", "ind"],
  "p86-ind-fatal": ["adverse-event", "Investigators attributed the grade 5 events in 3 of 81 patients to tumour progression. The events were cardiac arrest, respiratory failure and stroke.", "ind"],
  "p86-ind-long-performance": ["quality-of-life", "All 8 patients treated for longer than 30 months maintained their performance scores. Quality of life was not measured formally.", "long"],
  "p86-ind-r-os": ["overall-survival", "Median overall survival was 13.3 months among the 68 patients with recurrent brain tumours.", "indOS"],
  "p86-ind-ep-os": ["overall-survival", "Median overall survival was 34.1 months in patients with recurrent ependymoma.", "indOS"],
  "p86-ind-med-os": ["overall-survival", "Median overall survival was 21.1 months in patients with recurrent medulloblastoma.", "indOS"],
  "p86-ind-hgg-os": ["overall-survival", "Median overall survival was 6.5 months in patients with recurrent glioblastoma or high-grade glioma.", "indOS"],
  "p86-ind-full-os": ["overall-survival", "Median overall survival was 40.5 months in patients with ependymoma with full-dose re-irradiation to all disease sites.", "rt"],
  "p86-ind-other-os": ["overall-survival", "Median overall survival was 23.5 months in patients with ependymoma without full-dose re-irradiation to all disease sites.", "rt"],
  "p86-ind-cross-os": ["overall-survival", "Median overall survival was 34.7 months from study entry among patients who crossed over to second-line therapy.", "cross"],
  "p86-ind-cross-start": ["time-to-treatment", "Among patients who switched chemotherapy, median time from starting study treatment to crossover was 12 months.", "cross"],
  "p86-ind-cross-exit": ["treatment-discontinuation", "Among patients who switched chemotherapy, median time from starting study treatment to clinical decline or study exit was 20.3 months.", "cross"],
  "p86-ind-r-transfer": ["treatment-received", "Of 68 patients with recurrent tumours, 18 crossed over to indoximod with cyclophosphamide and etoposide.", "cross"],
  "p86-ind-eval-orr": ["objective-response", "6 of 67 evaluable patients with recurrent tumours had a complete or partial response by the study criteria.", "review"],
  "p86-ind-eval-cr": ["complete-response", "One of 67 patients had a complete response, in medulloblastoma.", "review"],
  "p86-ind-eval-pr": ["objective-response", "Of 67 patients, 5 had partial responses, including two with medulloblastoma and one each with ependymoma, glioblastoma and pineoblastoma.", "review"],
  "p86-ind-eval-scan": ["objective-response", "Of the 67 evaluable patients, 57 had radiographic assessments.", "review"],
  "p86-ind-eval-clinical": ["clinical-progression", "Clinical deterioration attributed to progression accounted for 10 of the 67 assessments.", "review"],
  "p86-ind-r-remission": ["objective-response", "Four long-term survivors with recurrent tumours were free of active disease for at least 36 months.", "long"],
  "p86-ind-free-mixed": ["objective-response", "Two of the four long-term survivors initially had mixed responses.", "long"],
  "p86-ind-free-no-rt": ["treatment-received", "Three of the four long-term survivors received indoximod and temozolomide without radiation.", "long"],
  "p86-ind-mds-stop": ["treatment-discontinuation", "The fourth long-term survivor received 4 cycles of indoximod with temozolomide and further focal radiation before stopping after a diagnosis of myelodysplastic syndrome.", "long"],
  "p86-ind-meas-time": ["objective-response", "The reported median time to documented response was 3.9 months, with a range of 1.2 to 13.4 months.", "response"],
  "p86-ind-meas-lesion": ["objective-response", "Of 63 evaluable patients with measurable recurrent disease, 26 had at least one responsive lesion.", "response"],
  "p86-ind-meas-by-response": ["overall-survival", "Among patients with measurable recurrent disease, median overall survival was 25.2 months with a responsive lesion and 7.3 months without (P = 0.006).", "response"],
  "p86-ind-rad-lesion": ["objective-response", "Of 41 evaluable patients with recent or on-study radiation, 18 had at least one responsive lesion.", "response"],
  "p86-ind-rad-by-response": ["overall-survival", "Among patients with recent or on-study radiation, median overall survival was 28.2 months with a responsive lesion and 5.6 months without (P = 0.0007).", "response"],
  "p86-ind-d-os": ["overall-survival", "Median overall survival was 14.4 months among patients with newly diagnosed diffuse intrinsic pontine glioma.", "pontine"],
  "p86-ind-d-steroid": ["treatment-received", "In the pontine glioma cohort, 7 of 13 patients tapered steroids to physiological doses or lower within 21 days.", "pontine"],
  "p86-ind-d-alive": ["adverse-event", "Investigators reported no therapy-related deaths among the 13 patients with newly diagnosed pontine glioma.", "pontine"],
  "p86-ind-d-mri": ["objective-response", "Two of 13 patients with newly diagnosed pontine glioma had near-complete responses on MRI lasting 7.6 and 13.3 months.", "pontine"],
  "p86-ind-d-case-1-duration": ["objective-response", "The patient who survived 23.3 months had a near-complete response lasting 7.6 months.", "case"],
  "p86-ind-d-case-2-duration": ["objective-response", "The patient who survived 29.7 months had a near-complete response lasting 13.3 months.", "case"],
  "p86-ind-d-case-2-second": ["complete-response", "In the patient who survived 29.7 months, a second complete response after re-irradiation lasted 8.5 months.", "case"],
  "p86-ind-seq-expansion": ["objective-response", "In some patients, expanded clones made up as much as 10% to 20% of circulating T cells.", "immune", "Paired single-cell RNA and T cell receptor sequencing"],
  "p86-ind-pool-markers": ["objective-response", "In samples selected from four patients with lesion responses, expanded clones showed higher CD8A, PRF1 and GZMB expression.", "immune", "Paired single-cell RNA and T cell receptor sequencing"],
  "p86-ind-pool-effector": ["objective-response", "Expanded cells showed higher expression of lytic and late effector markers, while nonexpanded cells showed more markers of immaturity.", "immune", "Paired single-cell RNA and T cell receptor sequencing"],
  "p86-ind-pool-regulatory": ["objective-response", "Expanded clones had fewer regulatory T cells and a lower ratio of regulatory to CD8 cells.", "immune", "Paired single-cell RNA and T cell receptor sequencing"],
  "p86-ind-ep-typed-status": ["treatment-received", "In the treated ependymoma group, 11 of 12 tested tumours showed loss of H3K27 trimethylation.", "typing", "Available tumour testing for loss of H3K27 trimethylation"],
  "p86-ind-med-typed-status": ["treatment-received", "In the treated medulloblastoma group, 2 of 7 tested tumours showed sonic hedgehog activation.", "typing", "Available tumour testing for sonic hedgehog activation"],
  "p86-ind-d-typed-status": ["treatment-received", "In the treated pontine glioma group, 3 of 4 tested tumours showed the H3K27M mutation.", "tissue", "Available tumour testing for the H3K27M mutation"],
  "p86-ind-med-typed-other": ["treatment-received", "Of 7 medulloblastomas with molecular typing, 5 were in the non-SHH and non-WNT group.", "typing", "Diagnostic molecular typing"],
  "p86-cre-pk-1-tmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, first-dose serum samples, the reported time to peak was 4 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-1-cmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, first-dose serum samples, the reported peak concentration was 645 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-1-cl": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, first-dose serum samples, the reported apparent clearance was 26.2 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-1-half": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, first-dose serum samples, the reported half-life was 8.5 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-2-tmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, steady-state serum samples, the reported time to peak was 6 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-2-cmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, steady-state serum samples, the reported peak concentration was 750 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-2-cl": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, steady-state serum samples, the reported apparent clearance was 27.5 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-2-half": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² whole tablets, steady-state serum samples, the reported half-life was 4.9 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-3-tmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, first-dose serum samples, the reported time to peak was 2 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-3-cmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, first-dose serum samples, the reported peak concentration was 692 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-3-cl": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, first-dose serum samples, the reported apparent clearance was 32.9 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-3-half": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, first-dose serum samples, the reported half-life was 6.8 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-4-tmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, steady-state serum samples, the reported time to peak was 4 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-4-cmax": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, steady-state serum samples, the reported peak concentration was 651 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-4-cl": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, steady-state serum samples, the reported apparent clearance was 32.6 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-4-half": ["treatment-received", "For SJPDGF stratum A, 100 mg/m² crushed tablets, steady-state serum samples, the reported half-life was 5.1 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-5-tmax": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², first-dose serum samples, the reported time to peak was 2 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-5-cmax": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², first-dose serum samples, the reported peak concentration was 733 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-5-cl": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², first-dose serum samples, the reported apparent clearance was 52.1 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-5-half": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², first-dose serum samples, the reported half-life was 7.3 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-6-tmax": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², steady-state serum samples, the reported time to peak was 4 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-6-cmax": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², steady-state serum samples, the reported peak concentration was 1110 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-6-cl": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², steady-state serum samples, the reported apparent clearance was 17.6 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-6-half": ["treatment-received", "For SJPDGF stratum A, 130 mg/m², steady-state serum samples, the reported half-life was 6.1 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-7-tmax": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², first-dose serum samples, the reported time to peak was 4 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-7-cmax": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², first-dose serum samples, the reported peak concentration was 1240 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-7-cl": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², first-dose serum samples, the reported apparent clearance was 25.4 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-7-half": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², first-dose serum samples, the reported half-life was 8.5 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-8-tmax": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², steady-state serum samples, the reported time to peak was 3 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-8-cmax": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², steady-state serum samples, the reported peak concentration was 2010 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-8-cl": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², steady-state serum samples, the reported apparent clearance was 13.2 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-8-half": ["treatment-received", "For SJPDGF stratum A, 170 mg/m², steady-state serum samples, the reported half-life was 7.2 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-9-tmax": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², first-dose serum samples, the reported time to peak was 4 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-9-cmax": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², first-dose serum samples, the reported peak concentration was 1890 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-9-cl": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², first-dose serum samples, the reported apparent clearance was 21.6 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-9-half": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², first-dose serum samples, the reported half-life was 6.75 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-10-tmax": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², steady-state serum samples, the reported time to peak was 2 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-10-cmax": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², steady-state serum samples, the reported peak concentration was 2270 nM.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-10-cl": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², steady-state serum samples, the reported apparent clearance was 13.7 L/h/m².", "exposure", "Serum pharmacokinetics"],
  "p86-cre-pk-10-half": ["treatment-received", "For SJPDGF stratum A, 220 mg/m², steady-state serum samples, the reported half-life was 5.5 hours.", "exposure", "Serum pharmacokinetics"],
  "p86-cre-a-liver": ["adverse-event", "In SJPDGF stratum A, 28% had grade 3 or 4 elevations in at least one of the listed liver enzymes.", "dlt"],
  "p86-cre-b-liver": ["adverse-event", "In SJPDGF stratum B, 17% had grade 3 or 4 elevations in at least one of the listed liver enzymes.", "dlt"],
  "p86-cre-a-aggregate-nausea": ["adverse-event", "In SJPDGF stratum A, investigators reported nausea in 78% across dose levels.", "grade"],
  "p86-cre-a-aggregate-vomiting": ["adverse-event", "In SJPDGF stratum A, investigators reported vomiting in 88% across dose levels.", "grade"],
  "p86-cre-a-aggregate-elevated-alt": ["adverse-event", "In SJPDGF stratum A, investigators reported elevated ALT in 69% across dose levels.", "grade"],
  "p86-cre-a-aggregate-elevated-ggt": ["adverse-event", "In SJPDGF stratum A, investigators reported elevated GGT in 63% across dose levels.", "grade"],
  "p86-cre-a-aggregate-elevated-ast": ["adverse-event", "In SJPDGF stratum A, investigators reported elevated AST in 69% across dose levels.", "grade"],
  "p86-cre-a-aggregate-proteinuria": ["adverse-event", "In SJPDGF stratum A, investigators reported proteinuria in 59% across dose levels.", "grade"],
  "p86-cre-a-aggregate-hypophosphatemia": ["adverse-event", "In SJPDGF stratum A, investigators reported hypophosphatemia in 59% across dose levels.", "grade"],
  "p86-cre-a-aggregate-hypoalbuminemia": ["adverse-event", "In SJPDGF stratum A, investigators reported hypoalbuminemia in 59% across dose levels.", "grade"],
  "p86-cre-a-aggregate-hypermagnesemia": ["adverse-event", "In SJPDGF stratum A, investigators reported hypermagnesemia in 38% across dose levels.", "grade"],
  "p86-cre-a-aggregate-diarrhea": ["adverse-event", "In SJPDGF stratum A, investigators reported diarrhea in 38% across dose levels.", "grade"],
  "p86-cre-b-dipg-status": ["treatment-received", "In stratum B, all 5 evaluable pontine glioma samples showed the histone H3 K27M mutation.", "tissue", "Histone H3 K27M in tumour tissue"],
  "p86-cre-a-lost": ["treatment-received", "In SJPDGF stratum A, 2 of 32 patients were lost to follow-up after concurrent treatment. One was later reported to have died.", "clock"],
  "p86-cre-a-infection": ["overall-survival", "In stratum A, one death was attributed to influenza A and the other deaths to the disease.", "clock"],
  "p86-cre-b-retained": ["treatment-received", "The investigators reported no losses to follow-up among the 23 patients in stratum B.", "clock"],
  "p86-cre-a-reduce": ["adverse-event", "One of 32 patients needed a reduction from dose level 3 to level 1 after repeated GGT elevations. Other late reductions followed grade 3 liver enzyme elevations or low blood counts.", "dlt"],
  "p86-ind-r-unevaluable": ["objective-response", "One of 68 patients withdrew after 7 days and could not be evaluated for response.", "review"],
  "p86-ind-d-reirradiation": ["treatment-discontinuation", "One patient in the pontine glioma cohort received only part of the planned re-irradiation, declined neurologically and died 7 days later.", "pontine"],
  "p86-ind-meas-response-high-grade": ["objective-response", "Among 26 patients with a responsive lesion, 4 had high-grade glioma.", "response"],
  "p86-ind-meas-response-medulloblastoma": ["objective-response", "Among 26 patients with a responsive lesion, 9 had medulloblastoma.", "response"],
  "p86-ind-meas-no-response-high-grade": ["objective-response", "Among 37 patients with no responsive lesion, 14 had high-grade glioma.", "response"],
  "p86-ind-meas-no-response-medulloblastoma": ["objective-response", "Among 37 patients with no responsive lesion, 4 had medulloblastoma.", "response"],
};

// The two grade bands repeat for each of four dose levels. Read the actual
// numerator and denominator from the individual cell, including explicit zeros.
function reading(row: Extract<PaperResultInput, { endpoint: string }>): Reading {
  if (row.kind === "observed-proportion" && row.source.location?.startsWith("Table 1, dose level")) {
    const { numerator, denominator } = row.groups[0];
    const event = row.endpoint.split(", grade ")[0];
    const grade = row.adverseEventGrade!;
    return ["adverse-event", `In ${row.population}, ${numerator} of ${denominator} patients had the finding “${event}” at grade ${grade.minimum} or ${grade.maximum}.`, "grade"];
  }
  return readings[row.id!];
}

for (const row of Object.values(results).flat() as Extract<PaperResultInput, { endpoint: string }>[]) {
  const result = row.id!;
  const [cancer, regimen] = profiles.get(row.cohort!)!;
  const situation = { cancer };
  const intervention = regimens[regimen];
  const [endpoint, statement, limit, assay] = reading(row);
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limits[limit];
  if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limits[limit];
  const association = (row.groupBasis === "observed-outcome" || row.groupBasis === "measured-characteristic")
    && (endpoint === "overall-survival" || endpoint === "progression-free-survival") && limit !== "history";
  const id = result + "-claim";
  const claim: ClaimInput = {
    id, statement, situation, intervention, comparator: [], assay,
    outcome: { endpoint, timeOrigin: row.timeOrigin },
    kind: row.endpointType === "safety" ? "safety" : association ? "prognosis" : "rate",
    evidence: [{ result, direction: "supports", applicability,
      inference: limit === "history" ? "cross-trial" : association ? "prognostic-association"
        : row.groupBasis === "single-group" ? "single-arm" : "rate-description" }],
  };
  extra.bindings.push({ result, population: situation, intervention, comparator: [], comparatorKind: "none", endpoint, assay });
  extra.claims.push(claim);
  extra.defeaters.push({
    id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
    statement: "There was no concurrent control group. " + limits[limit],
  });
}

export function appendPool86(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "glioblastoma-mgmt") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
