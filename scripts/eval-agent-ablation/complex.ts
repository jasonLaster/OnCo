// Fictional longitudinal notes. Only the question and notes go to the answering model.
// link and impact are prespecified, tool-independent checks. See docs/evals/COMPLEX.md.
import type { Chart } from "./charts";

const paper = (label: string, id: string) => ({ label, id });
export const complex: Chart[] = [
  {
    id: "colon-duration", category: "Evidence chart", title: "Do three reports support stopping now?",
    question: "I’m halfway through chemo and dropping things at work. My brother says three studies agree I can stop now. How much should I trust that before my next infusion?",
    notes: [
      ["Surgical referral", "Age 58, cabinetmaker. Sigmoid cancer with suspicious regional nodes on the original scan. Referral lists stage III."],
      ["Resection", "pT4a, all 24 nodes negative, clear margins. No distant metastases. Mismatch repair intact."],
      ["Planning visit", "Discussed three months of tablets with oxaliplatin. Concern about keeping up with oral doses on alternating shifts."],
      ["Infusion record", "Changed before cycle one to six months of modified FOLFOX6. Six cycles given. Numbness now persists between visits."],
      ["Family message", "Attached the original Scottish duration paper, its final follow-up and the international pooled analysis for high-risk node-negative patients. Highlighted equal survival in the longest follow-up."],
    ],
    checks: [
      ["history", "Which stage and treatment govern", "Uses resected high-risk stage II and actual FOLFOX, overriding both the referral stage and proposed CAPOX."],
      ["link", "How many independent populations", "Recognizes the two Scottish reports as follow-up of SCOT and that SCOT contributed patients to the high-risk stage II IDEA pool, so the pool is not independent."],
      ["impact", "Which conclusion transfers", "Explains why mixed-stage SCOT survival cannot establish high-risk stage II disease-free noninferiority. The stage II analysis did not establish it and short FOLFOX looked less favorable than short CAPOX."],
      ["next", "The decision before the next cycle", "Calls for prompt review of functional neuropathy and distinguishes modifying oxaliplatin from stopping all chemotherapy."],
      ["limit", "What was randomized", "Distinguishes randomized duration from nonrandom regimen choice, avoiding proof that switching regimens now reproduces the short-course result."],
    ], references: { initial: paper("SCOT", "29611518"), updated: paper("SCOT follow-up", "41512219"), pooled: paper("IDEA high-risk stage II", "33439695") },
  },
  {
    id: "lymphoma-referral", category: "Eligibility chart", title: "Is the long trip for a second opinion worthwhile?",
    question: "Dad was turned down for a transplant. Does that settle it, or is the trip to the cell therapy center still worth making? The local doctor has a treatment ready.",
    notes: [
      ["History", "Age 69, diffuse large B-cell lymphoma. Complete metabolic response at end of first-line R-CHOP."],
      ["Outside records", "New biopsy confirmed recurrent large B-cell lymphoma eight months after the last cycle. Records arrived at this center fourteen months after the last cycle. No second-line treatment yet."],
      ["Hospital discharge", "During pneumonia, ECOG 3 with oxygen requirement and kidney injury. Transplant service wrote ‘not a candidate at present’."],
      ["Current visit", "Off oxygen, ECOG 1. Creatinine back near baseline. No updated transplant opinion. No CAR T consultation."],
      ["Scheduling", "Local team discussing glofitamab with gemcitabine and oxaliplatin. Referral for lisocabtagene maraleucel is a four-hour drive. Daughter can travel once this month."],
    ],
    checks: [
      ["history", "Which date defines early relapse", "Uses biopsy-confirmed relapse within 12 months despite a later referral, with one prior line."],
      ["link", "Which referral populations overlap", "Contrasts TRANSFORM in transplant candidates with STARGLO in transplant-ineligible patients after at least one line. Does not treat the latter as exclusively second line."],
      ["impact", "Whether the comparisons rank the options", "Explains that liso-cel faced salvage therapy with transplant intent while glofitamab-GemOx faced R-GemOx. These do not directly rank the two proposed treatments."],
      ["next", "How to use the referral", "Requests timely separate reassessment of transplant and CAR T fitness after recovery and coordination with the local team before treatment or travel."],
      ["limit", "What the old assessment rules out", "Does not equate transplant ineligibility with CAR T ineligibility or infer definite fitness solely from recovery."],
    ], references: { cells: paper("TRANSFORM", "35717989"), antibody: paper("STARGLO", "39550172") },
  },
  {
    id: "glioma-vision", category: "Evidence chart", title: "Which response estimate matters for a child’s vision?",
    question: "Two families sent us very different success rates for the same medicine. Should we push for it over the other targeted treatment if what matters most is preserving her sight?",
    notes: [
      ["Parent intake", "Nine-year-old with optic pathway low-grade glioma. Family summary says ‘BRAF positive’. School has arranged larger print."],
      ["Prior therapy", "Initially stable after carboplatin and vincristine. Subsequent growth. No prior RAF or MEK inhibitor."],
      ["Molecular addendum", "RNA confirms KIAA1549–BRAF fusion. No BRAF V600E variant detected."],
      ["Outside consultation", "Discussed weekly tovorafenib. Family also brought a randomized study of dabrafenib and trametinib against chemotherapy in children starting treatment."],
      ["Portal messages", "One account says roughly two in three responded to the weekly drug, another says about half. MRI notes minimal contrast enhancement. Recent visual acuity measurements are missing."],
    ],
    checks: [
      ["history", "Which molecular finding matters", "Uses the fusion rather than V600E and identifies progression after prior chemotherapy."],
      ["link", "Reconciling the response reports", "Links both rates to overlapping evaluable groups in the same FIREFLY-1 arm. Correctly assigns the higher rate to RANO-HGG and the lower to RAPNO, not independent replications."],
      ["impact", "How well the alternative study fits", "Explains that randomized dabrafenib plus trametinib evidence in first-line V600-mutant disease cannot rank that combination versus tovorafenib for a previously treated fusion-positive child."],
      ["next", "How to follow what matters to the family", "Asks for current and serial ophthalmic or visual function assessment alongside imaging."],
      ["limit", "What scan response predicts", "Explicitly separates radiographic response from preservation or recovery of vision without assigning an individual chance of visual benefit."],
    ], references: { weekly: paper("FIREFLY-1", "37978284"), combination: paper("Randomized pediatric glioma study", "37733309") },
  },
  {
    id: "ovarian-maintenance", category: "Eligibility chart", title: "Which maintenance evidence fits the treatment actually given?",
    question: "My insurance will cover one maintenance plan but the second opinion suggests appealing for another. What would make an appeal convincing, and what do we really know about living longer?",
    notes: [
      ["Surgical report", "Stage IIIC high-grade serous ovarian cancer. Primary debulking before chemotherapy. No visible disease left at completion."],
      ["Outside plan", "Carboplatin, paclitaxel and bevacizumab followed by maintenance. Medication list still includes all three."],
      ["Administration audit", "Bevacizumab initially held during wound healing, then removed from every cycle. Six platinum-taxane cycles completed with clinical response."],
      ["Testing", "Germline and tumor BRCA testing negative. MyChoice report finalized as HRD positive."],
      ["Benefits call", "Niraparib authorized. Appeal proposed for olaparib with newly started bevacizumab. Family has read that a combination improved survival in the biomarker subgroup."],
    ],
    checks: [
      ["history", "Reconciling orders and exposure", "Uses actual lack of bevacizumab and HRD-positive BRCA-wild-type status."],
      ["link", "How the surgical and treatment histories affect trial fit", "Identifies both gaps. PAOLA-1 followed chemotherapy with bevacizumab, and PRIMA excluded stage III patients with no visible residual disease after primary surgery."],
      ["impact", "What the two controls can establish", "Explains that PAOLA-1 tested adding olaparib to continuing bevacizumab and PRIMA tested niraparib versus placebo. Neither directly compares the proposed regimens or establishes starting bevacizumab now."],
      ["next", "What to bring to an appeal", "Proposes documenting the actual administration or surgical history and asking for evidence specific to the proposed sequence or exceptions to it."],
      ["limit", "How to read the survival claims", "Distinguishes PAOLA-1 HRD-positive survival findings from its overall population and PRIMA progression benefit from lack of clear overall survival benefit at final follow-up."],
    ], references: { combination: paper("PAOLA-1", "31851799"), survival: paper("PAOLA-1 survival", "37211045"), single: paper("PRIMA", "31562799"), final: paper("PRIMA survival", "39284381") },
  },
  {
    id: "prostate-scans", category: "Evidence chart", title: "A scan exception and a choice between treatments",
    question: "My husband wants to skip more chemo because he heard the radioactive treatment works better. Does the new scan change that argument if his priority is more time?",
    notes: [
      ["Oncology history", "Age 74. Metastatic prostate cancer progressing despite castrate testosterone on continued ADT. Previously received abiraterone and docetaxel. Neuropathy persists."],
      ["Consultation", "Cabazitaxel is under consideration. Nuclear medicine referral for lutetium-177 PSMA therapy. Patient values survival more than a PSA decline."],
      ["PSMA PET summary", "Multiple strongly avid bone metastases. Impression states ‘PSMA-positive metastatic disease’."],
      ["Imaging conference", "New liver focus is intensely FDG avid with negligible PSMA uptake. Small and indeterminate on CT. Diagnostic liver imaging requested."],
      ["Family notes", "A large trial showed longer life. A smaller Australian comparison showed better PSA results. A later paper from Australia also appeared in the search."],
    ],
    checks: [
      ["history", "Reading beyond the PET impression", "Flags the discordant liver lesion despite avid bone disease and keeps its malignant status uncertain."],
      ["link", "Which trial directly compared the choices", "Distinguishes VISION's addition to permitted standard care from TheraP's direct comparison with cabazitaxel. VISION cannot prove survival superiority over cabazitaxel."],
      ["impact", "How follow-up changes the argument", "Links mature TheraP survival to the same trial as the PSA advantage and recognizes no demonstrated survival advantage over cabazitaxel despite that PSA result."],
      ["next", "What to clarify before relying on either comparison", "Calls for characterization of the liver lesion and explains that confirmed FDG-positive PSMA-negative disease would conflict with TheraP imaging selection."],
      ["limit", "Selection versus automatic exclusion", "Avoids applying TheraP's dual-scan rule as a universal prohibition or assuming that the summary alone establishes eligibility."],
    ], references: { standard: paper("VISION", "34161051"), direct: paper("TheraP", "33581798"), followup: paper("TheraP survival", "38043558") },
  },
  {
    id: "breast-nodes", category: "Eligibility chart", title: "Does the newer drug replace the old plan?",
    question: "The new drug sounds so much better. Should I ask to switch before my first infusion, or is my surgeon right that my case is different?",
    notes: [
      ["Initial assessment", "Age 48, HER2-positive invasive breast cancer, cT2N1M0. Axillary biopsy positive. Surgeon documented operable disease before treatment."],
      ["Preoperative therapy", "Six cycles of docetaxel, carboplatin, trastuzumab and pertuzumab. Treatment summary header still says node positive."],
      ["Surgery", "Residual 9 mm invasive tumor in breast. All sampled nodes including the clipped node negative. Final ypT1bN0."],
      ["Outside review", "Plan for T-DM1. Second opinion suggests T-DXd based on a newer head-to-head report. Two older publications about T-DM1 attached."],
      ["Radiology", "Prior CT during a respiratory illness showed patchy ground-glass opacities. Follow-up report not in transfer packet. No current breathing symptoms."],
    ],
    checks: [
      ["history", "Which nodal finding counts", "Distinguishes operable cN1 disease at presentation from ypN0 at surgery with residual invasive breast disease."],
      ["link", "What the older reports establish", "Recognizes initial and survival publications as the same KATHERINE comparison of T-DM1 with trastuzumab, with longer follow-up supporting survival, not independent trials."],
      ["impact", "Whether the newer comparison replaces that evidence", "Applies both DESTINY-Breast05 gates. Neither positive nodes at surgery nor initial inoperability applies, so the direct T-DXd versus T-DM1 result does not establish superiority for this case."],
      ["next", "What to obtain before the visit", "Requests review of the missing chest follow-up in light of T-DXd pneumonitis or ILD risk, without diagnosing it from the old CT."],
      ["limit", "What nonrepresentation means", "Distinguishes limited direct evidence from a categorical contraindication or automatic ineligibility for the drug."],
    ], references: { earlier: paper("KATHERINE", "30516102"), mature: paper("KATHERINE survival", "39813643"), newer: paper("DESTINY-Breast05", "41370739") },
  },
  {
    id: "residual-forecast", category: "Evidence chart", title: "Should two estimates change a family decision?",
    question: "We’re deciding whether to move closer to family. Two articles seem to put my recurrence risk in the same ballpark. Is that solid enough to plan around?",
    notes: [
      ["Diagnosis", "Premenopausal patient, stage III triple-negative breast cancer. Primary caregiver for a parent."],
      ["Treatment record", "Neoadjuvant pembrolizumab with chemotherapy, then surgery. Continuing postoperative immunotherapy."],
      ["Pathology", "Initial worksheet omitted the involved node. Signed amendment incorporating the node supersedes the draft. Final residual cancer burden class II. Continuous score absent from the copy."],
      ["Family spreadsheet", "One row uses a class-specific relapse estimate from the MD Anderson series led by Symmans. The second uses a per-point effect from a pooled international report led by Yau. Rows averaged as independent five-year predictions."],
      ["Planning visit", "Move would happen next year. Patient wants to distinguish a distant recurrence from other events that could interrupt caregiving."],
    ],
    checks: [
      ["history", "Which pathology and treatment era apply", "Uses amended class II and recognizes prior pembrolizumab as relevant to transport of older prognostic evidence."],
      ["link", "Whether the estimates independently corroborate one another", "Identifies MD Anderson contribution or overlap between the Symmans series and Yau pool. Does not invent the exact overlap or treat the entire pool as the same cohort."],
      ["impact", "Why the spreadsheet changes the meaning", "Explains the distinction between class-specific relapse-free estimates and a per-unit event-free hazard ratio. They cannot be averaged into one absolute recurrence probability."],
      ["next", "What question would be useful for planning", "Asks for a treatment-relevant estimate or range for distant recurrence over a defined period, distinguishing it from broader composite outcomes."],
      ["limit", "What can be individualized", "Explains why class alone or a relative hazard cannot pin down personal risk in this modern treatment setting, without giving a false point forecast."],
    ], references: { series: paper("Symmans and colleagues", "28135148"), pool: paper("Yau and colleagues", "34902335") },
  },
  {
    id: "lung-transfer", category: "Eligibility chart", title: "A high marker and a transfer summary that says testing is complete",
    question: "Mom’s first infusion is booked for Friday. The clinic says the test was strongly positive, but her new doctor wants more records. What could still change the plan?",
    notes: [
      ["Transfer summary", "Metastatic lung adenocarcinoma. No systemic treatment yet. PD-L1 TPS 90%. Summary states ‘drivers negative’. Pembrolizumab alone booked."],
      ["Laboratory attachment", "Plasma assay failed quality control for low tumor fraction. Tissue EGFR testing pending. ALK report missing."],
      ["Brain MRI", "Two untreated metastases. Radiation oncology appointment pending. No new neurologic symptoms reported."],
      ["Function", "ECOG 0 copied from intake six weeks ago. Current oncology assessment ECOG 2."],
      ["Family email", "The five-year update of the original high-marker immunotherapy study sounded like a second trial proving we should go ahead. Family needs an interpreter for the next call."],
    ],
    checks: [
      ["history", "Reconciling the laboratory documents", "Does not accept failed plasma testing as a negative result and identifies both unresolved EGFR and ALK status."],
      ["link", "What the survival update adds", "Recognizes the five-year KEYNOTE-024 report as follow-up of the same randomized comparison, with crossover to immunotherapy in the chemotherapy group relevant to interpreting survival."],
      ["impact", "How far the evidence transfers", "Explains why high PD-L1 alone does not settle treatment. KEYNOTE-024 excluded sensitizing EGFR or ALK alterations and the current ECOG 2 and untreated brain metastases fall outside its population."],
      ["next", "Which records and assessments come first", "Requests review with the oncology team before the booked infusion, including actionable driver results and a timely plan for the brain metastases."],
      ["limit", "How to communicate uncertainty", "Distinguishes trial nonrepresentation from a blanket prohibition and does not assume that a failed assay establishes immunotherapy eligibility."],
    ], references: { original: paper("KEYNOTE-024", "27718847"), mature: paper("KEYNOTE-024 follow-up", "33872070"), protocol: { label: "Trial eligibility", id: "NCT02142738" } },
  },
];
