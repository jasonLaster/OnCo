import type { PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import results from "../paper-results-fulltext-pool101-cns-rare-2026-12.json";
import { INITIAL } from "./glioblastoma-mgmt/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { dtc } from "./thyroid-treatment/situations";

// SHA-256 of Europe PMC fullTextXML before parsing. Only article prose and
// table cells are source spans. Separate attachments and plots are excluded.
// PMC10158281 dcc9a58a56409b3392b7743a08a054e8423f8d99fd41a53572832c3a86729dd8
// PMC11252770 e7216e6febb84beae6726e187364dbe2c08dd24fa2392886f8926cc7554afeee
// PMC8967714 e79674e081f4b5c6397644b2c698f34dfd55eafc947ed9997e9ed491f523c94a
// PMC10436126 50362111f918846974445d1e820bab01a2cb379f29b930956bbc0c5101c0032c

const limits = {
  surgery: "The centres selected patients retrospectively. The full series includes patients without documented IDH status and the authors do not specify the survival time origin.",
  follow: "Follow-up among survivors was shorter than in the full series. Loss to follow-up limits the interpretation of the last recorded status.",
  centres: "The centres treated different patient populations. These unadjusted results cannot establish that one centre provided better care.",
  deficits: "Most new deficits were mild. The series cannot establish the safety of removing more tissue near critical brain regions.",
  extent: "Location, tumour size and fitness affected the amount removed. Treatments at progression also differed, so survival differences cannot be attributed to surgery alone.",
  threshold: "The authors explored cutoffs among selected patients with complete removal of enhancing tumour. These associations do not establish a safe target for further surgery.",
  classes: "The two classification methods use the same patients. The survival estimates depend on how resection was classified and cannot predict an individual gain from surgery.",
  modelRano: "The model describes prognosis in a selected surgical cohort. Centre effects and differences in treatment at progression may contribute to the association.",
  wide: "The biopsy estimate has a wide interval spanning both lower and higher hazards. Patient selection and subsequent treatment differed.",
  rounding: "The printed interval rounds both limits to the same value and does not contain the point estimate as printed. Its precision cannot be recovered.",
  panel: "The study required successful panel design and available blood. Very few participants provided samples before surgery.",
  sampling: "Blood draws were irregular and follow-up was short. A negative test cannot rule out later recurrence.",
  timing: "The survival clock starts at surgery. Later blood tests depend on remaining under observation. The groups may differ in follow-up and underlying disease.",
  stage: "Separate tests in small stage groups cannot establish that the association differs by stage. Some participants lacked staging information.",
  model: "The cohort had short follow-up and no independent validation. The association does not show that acting on the blood test improves survival.",
  accuracy: "The investigators excluded patients without sufficiently recent samples from accuracy calculations. The estimates may differ with a fixed testing schedule.",
  lead: "Testing and imaging schedules affect the apparent lead time. Earlier detection alone cannot establish a survival benefit.",
  early: "The report combines children and young adults and includes a compassionate-use case. The authors assessed early improvement without a confirmed response rate.",
  spine: "Rapid progression led to treatment outside the protocol. This single spinal case cannot estimate the probability of response or toxicity for other patients.",
  selected: "Only selected patients received another infusion. Disease status and prior therapy changed between doses, so the delivery routes cannot be compared fairly.",
  neuro: "Patients received intensive monitoring and urgent supportive care. Absence of injury outside the tumour does not exclude severe inflammation at the tumour site.",
  individual: "This observation describes one participant. The interval depends on the starting date and cannot establish how much time treatment added.",
  bleed: "The tumour contained a known vascular abnormality. The report does not establish that treatment caused the bleeding.",
  icans: "The two grades describe the same episode. Extensive brain disease prevented the authors from distinguishing immune effector cell toxicity from tumour inflammation.",
  registry: "The registry combined synchronous and later diagnoses and could count multiple tumours per person. These are cancer counts, not individual probabilities.",
  sex: "Each ratio compares observed cases with expected incidence for that group. Separate estimates do not test a difference between women and men.",
  dose: "The study lacked individual radiation doses. Surveillance and the inclusion of simultaneous diagnoses complicate attribution to radiation or thyroid treatment.",
  rare: "The interval is wide and many sites were examined. The ratio does not give an individual probability or identify the cause of a second cancer.",
  shares: "The printed percentage does not agree with the count and overall or sex-specific total. The count is shown without recalculating the share.",
  age: "These are descriptive ages among registered diagnoses. The abstract and results report different spreads for the overall ages.",
  latency: "The analysis includes cancers diagnosed together. Follow-up and surveillance influence the observed interval and age at detection.",
};

type Study = {
  slice: string;
  situation: Situation;
  intervention: ResultBindingInput["intervention"];
  regimen?: string;
  assay?: string;
  cohorts: SliceAddition["cohorts"];
};

const studies: Record<string, Study> = {
  "35961053": {
    slice: "glioblastoma-mgmt", situation: INITIAL,
    intervention: [{ kind: "procedure", id: "glioblastoma-resection-or-biopsy" }],
    regimen: "Initial surgery with extent classified on MRI",
    cohorts: [
      { id: "p101-rano", n: 1021, description: "Adults with newly diagnosed glioblastoma at seven centres" },
      { id: "p101-rano-standard", n: 744, description: "IDH-wildtype glioblastoma treated with radiotherapy and temozolomide after surgery", containedIn: "p101-rano" },
      { id: "p101-rano-complete", n: 356, description: "Complete resection of enhancing IDH-wildtype glioblastoma followed by standard chemoradiotherapy", containedIn: "p101-rano-standard" },
      { id: "p101-rano-imaging", n: 1016, description: "Glioblastoma with adequate imaging for classification", containedIn: "p101-rano" },
      { id: "p101-rano-surgery", n: 910, description: "Glioblastoma treated with microsurgical resection", containedIn: "p101-rano-imaging" },
    ],
  },
  "39022798": {
    slice: "bone-sarcoma", situation: { cancer: "osteosarcoma" },
    intervention: [{ kind: "observation", id: "osteosarcoma-ctdna-surveillance" }],
    assay: "Tumour-informed circulating DNA testing in children and adults",
    cohorts: [
      { id: "p101-bone-screen", n: 83, description: "Osteosarcoma patients assessed for a tumour-informed blood test" },
      { id: "p101-bone", n: 59, description: "Osteosarcoma in adults and children with a personalised panel and blood samples", containedIn: "p101-bone-screen" },
      { id: "p101-bone-post", n: 58, description: "Adults and children with osteosarcoma and a postoperative blood sample", containedIn: "p101-bone" },
      { id: "p101-bone-pre", n: 6, description: "Osteosarcoma sampled before chemotherapy", containedIn: "p101-bone" },
      { id: "p101-bone-neo", n: 9, description: "Osteosarcoma sampled during or after preoperative chemotherapy", containedIn: "p101-bone" },
    ],
  },
  // The three pontine cases overlap the later on-study series. The spinal
  // case was removed from protocol before treatment and is outside that arm.
  "35130560": {
    slice: "glioblastoma-mgmt", situation: { cancer: "dipg-dmg" },
    intervention: ["gd2-cart-stanford"],
    regimen: "Initial intravenous GD2 CAR T cells with ventricular retreatment in selected patients",
    cohorts: [
      { id: "p101-gd", n: 4, description: "First dose level in children and young adults with H3 K27M diffuse midline glioma, including one compassionate-use case", trial: "nct04196413", overlapsWith: ["p48-gd-dl1"] },
      { id: "p101-gd-repeat", n: 3, description: "Selected participants given a second infusion into a brain ventricle", containedIn: "p101-gd" },
      { id: "p101-gd-case-1", n: 1, description: "Child with progressive pontine glioma", containedIn: "p101-gd" },
      { id: "p101-gd-case-2", n: 1, description: "Young adult with progressive pontine glioma", containedIn: "p101-gd", overlapsWith: ["p101-gd-repeat"] },
      { id: "p101-gd-case-3", n: 1, description: "Child with pontine glioma enrolled before progression", containedIn: "p101-gd", overlapsWith: ["p101-gd-repeat"] },
      { id: "p101-gd-case-4", n: 1, description: "Young adult with spinal diffuse midline glioma treated on compassionate use", containedIn: "p101-gd", overlapsWith: ["p101-gd-repeat"] },
    ],
  },
  "37589974": {
    slice: "thyroid-treatment", situation: dtc,
    intervention: [],
    cohorts: [
      { id: "p101-ptc", n: 30568, description: "Adults in the Belarus cancer registry with papillary thyroid carcinoma" },
    ],
  },
};

type Reading = [Endpoint, string, keyof typeof limits];
const readings: Record<string, Reading> = {
  "p101-rano-pfs": ["progression-free-survival", "Median progression-free survival was 8 months in the full surgical series.", "surgery"],
  "p101-rano-pfs-remaining": ["progression-free-survival", "At final collection, 161 patients were without progression, with median follow-up of 7 months.", "follow"],
  "p101-rano-pfs-centres": ["progression-free-survival", "Median progression-free survival varied between centres (p = 0.001).", "centres"],
  "p101-rano-os": ["overall-survival", "Median overall survival was 17 months in the full surgical series.", "surgery"],
  "p101-rano-os-remaining": ["overall-survival", "At final collection, 340 patients were alive, with median follow-up of 12 months.", "follow"],
  "p101-rano-os-centres": ["overall-survival", "Median overall survival varied between centres (p = 0.001).", "centres"],
  "p101-rano-deficits": ["adverse-event", "New neurological problems were recorded in 15.8% of the cohort and were usually mild.", "deficits"],
  "p101-rano-deficits-centres": ["adverse-event", "Rates of new neurological problems after surgery varied by centre (p = 0.001).", "centres"],
  "p101-rano-lost": ["overall-survival", "Of 340 people recorded as alive, 141 had been lost to follow-up.", "follow"],
  "p101-rano-extent-0": ["treatment-received", "Complete resection was recorded for 471 of 910 patients undergoing microsurgery.", "surgery"],
  "p101-rano-extent-1": ["treatment-received", "Near total resection was recorded for 143 of 910 patients undergoing microsurgery.", "surgery"],
  "p101-rano-extent-2": ["treatment-received", "Subtotal resection was recorded for 197 of 910 patients undergoing microsurgery.", "surgery"],
  "p101-rano-extent-3": ["treatment-received", "Partial resection was recorded for 99 of 910 patients undergoing microsurgery.", "surgery"],
  "p101-rano-biopsy": ["treatment-received", "Stereotactic biopsy was performed in 106 of 1,016 classifiable cases.", "surgery"],
  "p101-rano-resection": ["treatment-received", "Microsurgical resection was performed in 910 of 1,016 classifiable cases.", "surgery"],
  "p101-rano-complete-subtotal-median": ["overall-survival", "Complete versus subtotal resection of enhancing tumour was associated with median survival of 20 versus 16 months.", "extent"],
  "p101-rano-complete-subtotal-hr": ["overall-survival", "Complete versus subtotal resection of enhancing tumour had a reported hazard ratio for death of 0.75.", "extent"],
  "p101-rano-complete-partial-median": ["overall-survival", "Complete versus partial resection of enhancing tumour was associated with median survival of 20 versus 16 months.", "extent"],
  "p101-rano-complete-partial-hr": ["overall-survival", "Complete versus partial resection of enhancing tumour had a reported hazard ratio for death of 0.54.", "extent"],
  "p101-rano-subtotal-partial-median": ["overall-survival", "Subtotal versus partial resection of enhancing tumour was associated with median survival of 16 versus 16 months.", "extent"],
  "p101-rano-subtotal-partial-hr": ["overall-survival", "Subtotal versus partial resection of enhancing tumour had a reported hazard ratio for death of 0.8.", "extent"],
  "p101-rano-complete-near-median": ["overall-survival", "Complete versus near total resection of enhancing tumour was associated with median survival of 20 versus 17 months.", "extent"],
  "p101-rano-complete-near-hr": ["overall-survival", "Complete versus near total resection of enhancing tumour had a reported hazard ratio for death of 0.74.", "extent"],
  "p101-rano-beyond-median": ["overall-survival", "Median survival was 29 months when both criteria for extensive removal of non-enhancing tumour were met and 20 months with less removal.", "threshold"],
  "p101-rano-beyond-hr": ["overall-survival", "After complete removal of enhancing tumour, meeting both criteria for further resection was associated with a hazard ratio for death of 0.62.", "threshold"],
  "p101-rano-deficit-comparison": ["adverse-event", "No increase in new neurological deficits was detected after more extensive resection.", "deficits"],
  "p101-rano-remaining": ["overall-survival", "After excluding supramaximal resections, the authors detected no outcome difference between complete and near-total resection.", "extent"],
  "p101-rano-later": ["treatment-received", "At progression, patients with more extensive initial surgery more often received further radiation or surgery.", "extent"],
  "p101-rano-mgmt": ["overall-survival", "The authors reported more favourable outcomes with MGMT promoter methylation.", "extent"],
  "p101-rano-combined-pfs": ["progression-free-survival", "Using combined volume criteria, median progression-free survival was 11, 9, 8, 5 months for supramaximal, maximal and submaximal resection and biopsy, respectively.", "classes"],
  "p101-rano-combined-os": ["overall-survival", "Using combined volume criteria, median overall survival was 29, 19, 16, 10 months for supramaximal, maximal and submaximal resection and biopsy, respectively.", "classes"],
  "p101-rano-residual-pfs": ["progression-free-survival", "Using postoperative volume alone, median progression-free survival was 11, 9, 8, 5 months for supramaximal, maximal and submaximal resection and biopsy, respectively.", "classes"],
  "p101-rano-residual-os": ["overall-survival", "Using postoperative volume alone, median overall survival was 24, 19, 15, 10 months for supramaximal, maximal and submaximal resection and biopsy, respectively.", "classes"],
  "p101-rano-model-class": ["overall-survival", "The unadjusted hazard ratio for death was 1.46 for each higher resection class.", "modelRano"],
  "p101-rano-model-ce": ["overall-survival", "The unadjusted hazard ratio for death was 1.04 for each additional cubic centimetre of residual enhancing tumour.", "modelRano"],
  "p101-rano-model-relative": ["overall-survival", "The unadjusted hazard ratio for death was 0.99 for each percentage point of enhancing tumour removed.", "modelRano"],
  "p101-rano-model-age": ["overall-survival", "The unadjusted hazard ratio for death was 1.02 for each year of age.", "modelRano"],
  "p101-rano-model-kps": ["overall-survival", "The unadjusted hazard ratio for death was 0.76 for high preoperative performance status.", "modelRano"],
  "p101-rano-model-site": ["overall-survival", "The unadjusted hazard ratio for death was 0.67 for subcortical versus multifocal disease.", "modelRano"],
  "p101-rano-model-mgmt-status": ["overall-survival", "The unadjusted hazard ratio for death was 1.53 for unmethylated versus methylated MGMT.", "modelRano"],
  "p101-rano-model-adjusted": ["overall-survival", "Among adults with glioblastoma treated with chemoradiotherapy after surgery, the adjusted hazard ratio for death was 1.34 per higher resection class.", "modelRano"],
  "p101-rano-model-maximal": ["overall-survival", "The adjusted hazard ratio for death was 1.58 for maximal versus supramaximal resection.", "modelRano"],
  "p101-rano-model-submaximal": ["overall-survival", "The adjusted hazard ratio for death was 1.89 for submaximal versus supramaximal resection.", "modelRano"],
  "p101-rano-model-biopsy-adjusted": ["overall-survival", "The adjusted hazard ratio for death was 2.4 for biopsy versus supramaximal resection.", "wide"],
  "p101-rano-model-residual-volume": ["overall-survival", "The adjusted hazard ratio for death per additional cubic centimetre of residual enhancing tumour was 1.03. The printed interval appears inconsistent.", "rounding"],

  "p101-bone-panel": ["ctdna-detection", "A personalised panel could be designed for 71 of 83 people with osteosarcoma.", "panel"],
  "p101-bone-baseline": ["ctdna-detection", "All six samples before chemotherapy tested positive.", "panel"],
  "p101-bone-neo": ["ctdna-detection", "During or after preoperative chemotherapy, 88.9% tested positive.", "panel"],
  "p101-bone-post": ["ctdna-detection", "After surgery, 13 of 58 patients had detectable tumour DNA in blood.", "sampling"],
  "p101-bone-serial": ["ctdna-detection", "Only 29 of 58 participants gave blood at multiple times after surgery.", "sampling"],
  "p101-bone-late": ["ctdna-detection", "At six months, blood samples were available for 45.8% of patients.", "sampling"],
  "p101-bone-cleared": ["ctdna-detection", "Two of six patients positive in the first month later tested negative without observed relapse.", "sampling"],
  "p101-bone-efs-neo": ["event-free-survival", "The study found no clear difference in event-free survival by tumour DNA status during or after neoadjuvant chemotherapy (p = 0.72).", "timing"],
  "p101-bone-efs-early": ["event-free-survival", "The study found no clear difference in event-free survival by tumour DNA status in the first month after surgery (p = 0.19).", "timing"],
  "p101-bone-efs-mid": ["event-free-survival", "Event-free survival was longer when tumour DNA was undetectable one to six months after surgery (p < 0.05).", "timing"],
  "p101-bone-efs-adjuvant": ["event-free-survival", "Event-free survival was longer when tumour DNA was undetectable after adjuvant chemotherapy (p < 0.05).", "timing"],
  "p101-bone-efs-later": ["event-free-survival", "Event-free survival was longer when tumour DNA was undetectable more than six months after surgery (p < 0.05).", "timing"],
  "p101-bone-efs-all": ["event-free-survival", "Event-free survival was longer when tumour DNA was undetectable after surgery (p < 0.001).", "timing"],
  "p101-bone-efs-local": ["event-free-survival", "Event-free survival was longer when tumour DNA was undetectable after surgery in localised disease (p < 0.001).", "stage"],
  "p101-bone-efs-metastatic": ["event-free-survival", "The study found no clear difference in event-free survival by tumour DNA status after surgery in metastatic disease (p = 0.69).", "stage"],
  "p101-bone-hr-unadjusted": ["event-free-survival", "The unadjusted hazard ratio for relapse, progression or death with detectable versus undetectable postoperative tumour DNA was 7.43.", "model"],
  "p101-bone-hr-adjusted": ["event-free-survival", "The adjusted hazard ratio for relapse, progression or death with detectable versus undetectable postoperative tumour DNA was 7.74.", "model"],
  "p101-bone-auc": ["event-free-survival", "The model combining clinical factors and postoperative tumour DNA had an area under the curve of 0.861.", "model"],
  "p101-bone-sensitivity": ["ctdna-detection", "Sensitivity of the blood test for relapse or progression was 66.7% among patients with sufficient sampling.", "accuracy"],
  "p101-bone-specificity": ["ctdna-detection", "Specificity of the blood test for relapse or progression was 95.1% among patients with sufficient sampling.", "accuracy"],
  "p101-bone-accuracy": ["ctdna-detection", "Accuracy of the blood test for relapse or progression was 90% among patients with sufficient sampling.", "accuracy"],
  "p101-bone-ppv": ["ctdna-detection", "Positive predictive value of the blood test for relapse or progression was 75% among patients with sufficient sampling.", "accuracy"],
  "p101-bone-npv": ["ctdna-detection", "Negative predictive value of the blood test for relapse or progression was 92.9% among patients with sufficient sampling.", "accuracy"],
  "p101-bone-tp": ["ctdna-detection", "Positive test before or around relapse or progression was reported for 6 patients.", "accuracy"],
  "p101-bone-fp": ["ctdna-detection", "Positive test without relapse or progression after three months was reported for 2 patients.", "accuracy"],
  "p101-bone-tn": ["ctdna-detection", "Persistently or subsequently negative test without disease was reported for 39 patients.", "accuracy"],
  "p101-bone-fn": ["ctdna-detection", "Negative test before relapse or progression was reported for 3 patients.", "accuracy"],
  "p101-bone-missing": ["ctdna-detection", "Insufficient testing before relapse or progression was reported for 8 patients.", "accuracy"],
  "p101-bone-early-detection": ["ctdna-detection", "Tumour DNA signalled relapse or progression before imaging in five patients.", "lead"],
  "p101-bone-lead": ["ctdna-detection", "When blood testing detected recurrence first, it preceded imaging by an average of 92.6 days.", "lead"],
  "p101-bone-peak": ["ctdna-detection", "The peak in positive blood tests preceded the peak in imaging events by 2.7 months.", "lead"],

  "p101-gd-manufacture": ["treatment-received", "The team produced cells meeting release criteria for all four participants.", "early"],
  "p101-gd-withdrawal": ["treatment-discontinuation", "The participant with spinal disease left the protocol because of progression and received cells on compassionate use.", "spine"],
  "p101-gd-improvement": ["objective-response", "Three of four participants showed improvement on examination and imaging after intravenous treatment.", "early"],
  "p101-gd-repeat-improvement": ["objective-response", "All three people who received a second infusion showed further improvement on examination or imaging.", "selected"],
  "p101-gd-off-target": ["adverse-event", "None of the four participants showed signs of injury to healthy tissue from recognition of the target.", "neuro"],
  "p101-gd-route": ["adverse-event", "The authors observed less systemic toxicity with ventricular dosing.", "selected"],
  "p101-gd-survival-1-diagnosis": ["overall-survival", "The child with progressive pontine glioma survived 13 months from diagnosis.", "individual"],
  "p101-gd-survival-1-progression": ["overall-survival", "The child with progressive pontine glioma survived 3 months from progression.", "individual"],
  "p101-gd-survival-1-infusion": ["overall-survival", "The child with progressive pontine glioma survived 3 months from the first infusion.", "individual"],
  "p101-gd-survival-2-diagnosis": ["overall-survival", "The young adult with progressive pontine glioma survived 26 months from diagnosis.", "individual"],
  "p101-gd-survival-2-progression": ["overall-survival", "The young adult with progressive pontine glioma survived 12 months from progression.", "individual"],
  "p101-gd-survival-2-infusion": ["overall-survival", "The young adult with progressive pontine glioma survived 10 months from the first infusion.", "individual"],
  "p101-gd-survival-3-diagnosis": ["overall-survival", "The child with pontine glioma enrolled before progression survived 20 months from diagnosis.", "individual"],
  "p101-gd-survival-3-progression": ["overall-survival", "The child with pontine glioma enrolled before progression survived 4 months from progression.", "individual"],
  "p101-gd-survival-3-infusion": ["overall-survival", "The child with pontine glioma enrolled before progression survived 7 months from the first infusion.", "individual"],
  "p101-gd-survival-4-diagnosis": ["overall-survival", "The young adult with spinal diffuse midline glioma treated on compassionate use survived 20 months from diagnosis.", "spine"],
  "p101-gd-survival-4-progression": ["overall-survival", "The young adult with spinal diffuse midline glioma treated on compassionate use survived 14 months from progression.", "spine"],
  "p101-gd-survival-4-infusion": ["overall-survival", "The young adult with spinal diffuse midline glioma treated on compassionate use survived 11 months from the first infusion.", "spine"],
  "p101-gd-volume-first": ["objective-response", "The pontine tumour grew by about 20% a month after intravenous treatment.", "individual"],
  "p101-gd-volume-second": ["objective-response", "The pontine tumour shrank by about 17% a month after intravenous treatment.", "individual"],
  "p101-gd-volume-second-repeat": ["objective-response", "The pontine tumour shrank by 27% two weeks after ventricular treatment.", "individual"],
  "p101-gd-volume-spinal": ["objective-response", "The spinal tumour shrank by more than 90% by day 32 after intravenous treatment.", "spine"],
  "p101-gd-volume-spinal-repeat": ["objective-response", "The spinal tumour shrank by more than 80% over three weeks after ventricular treatment.", "spine"],
  "p101-gd-pressure": ["adverse-event", "Pressure inside the skull rose to 22 mmHg in a child who developed new neurological symptoms.", "neuro"],
  "p101-gd-hydrocephalus": ["adverse-event", "The young adult with pontine disease developed obstructive hydrocephalus with intracranial pressure of 34 mmHg.", "neuro"],
  "p101-gd-return": ["quality-of-life", "Two weeks after ventricular dosing, the young adult could again walk long distances independently.", "selected"],
  "p101-gd-haemorrhage": ["treatment-discontinuation", "The young adult died from bleeding in the tumour before a planned sixth infusion.", "bleed"],
  "p101-gd-motor": ["quality-of-life", "A child began using her right hand spontaneously within two weeks of intravenous treatment.", "individual"],
  "p101-gd-mixed": ["quality-of-life", "Within a week of retreatment, right-sided movement improved in a child whose left-sided coordination worsened.", "selected"],
  "p101-gd-crs": ["adverse-event", "The adult treated on compassionate use developed grade 3 cytokine release syndrome with low blood pressure requiring support.", "spine"],
  "p101-gd-pain": ["quality-of-life", "The adult with spinal disease stopped all pain medicines by two months, although the brain metastasis did not improve.", "spine"],
  "p101-gd-progression": ["clinical-progression", "Both brain and spinal disease had progressed by day 75.", "spine"],
  "p101-gd-encephalopathy": ["adverse-event", "The adult with spinal disease developed grade 3 encephalopathy after ventricular infusion.", "icans"],
  "p101-gd-recovery": ["adverse-event", "The encephalopathy resolved within four days.", "icans"],
  "p101-gd-stop": ["treatment-discontinuation", "Brain and spinal disease progressed by two months after ventricular dosing and infusions stopped.", "spine"],
  "p101-gd-icans": ["adverse-event", "The spinal case had grade 4 immune effector cell-associated neurotoxicity, a second grading of the encephalopathy episode.", "icans"],

  "p101-ptc-events-overall": ["second-primary", "The registry recorded 2820 second cancers overall among people with papillary thyroid cancer.", "registry"],
  "p101-ptc-events-women": ["second-primary", "Among women with papillary thyroid cancer, the registry recorded 2204 second cancers.", "registry"],
  "p101-ptc-events-men": ["second-primary", "Among men with papillary thyroid cancer, the registry recorded 616 second cancers.", "registry"],
  "p101-ptc-sir-lip-oral-cavity-and-pharynx-women": ["second-primary", "The standardised incidence ratio for cancer of the lip, oral cavity and pharynx as a second primary was 1.72 in women.", "sex"],
  "p101-ptc-sir-lip-oral-cavity-and-pharynx-overall": ["second-primary", "The standardised incidence ratio for cancer of the lip, oral cavity and pharynx as a second primary was 1.45 overall.", "dose"],
  "p101-ptc-sir-digestive-organs-women": ["second-primary", "The standardised incidence ratio for cancer of the digestive organs as a second primary was 1.31 in women.", "sex"],
  "p101-ptc-sir-digestive-organs-men": ["second-primary", "The standardised incidence ratio for cancer of the digestive organs as a second primary was 1.34 in men.", "sex"],
  "p101-ptc-sir-digestive-organs-overall": ["second-primary", "The standardised incidence ratio for cancer of the digestive organs as a second primary was 1.32 overall.", "dose"],
  "p101-ptc-sir-respiratory-and-intrathoracic-organs-women": ["second-primary", "The standardised incidence ratio for cancer of the respiratory and intrathoracic organs as a second primary was 2.23 in women.", "sex"],
  "p101-ptc-sir-respiratory-and-intrathoracic-organs-overall": ["second-primary", "The standardised incidence ratio for cancer of the respiratory and intrathoracic organs as a second primary was 1.49 overall.", "dose"],
  "p101-ptc-sir-mesothelium-and-soft-tissues-women": ["second-primary", "The standardised incidence ratio for cancer of the mesothelium and soft tissues as a second primary was 2.44 in women.", "sex"],
  "p101-ptc-sir-mesothelium-and-soft-tissues-overall": ["second-primary", "The standardised incidence ratio for cancer of the mesothelium and soft tissues as a second primary was 2.43 overall.", "rare"],
  "p101-ptc-sir-breast-women": ["second-primary", "The standardised incidence ratio for cancer of the breast as a second primary was 1.72 in women.", "sex"],
  "p101-ptc-sir-reproductive-organs-women": ["second-primary", "The standardised incidence ratio for cancer of the reproductive organs as a second primary was 1.12 in women.", "sex"],
  "p101-ptc-sir-reproductive-organs-men": ["second-primary", "The standardised incidence ratio for cancer of the reproductive organs as a second primary was 1.95 in men.", "sex"],
  "p101-ptc-sir-urinary-tract-women": ["second-primary", "The standardised incidence ratio for cancer of the urinary tract as a second primary was 2.47 in women.", "sex"],
  "p101-ptc-sir-urinary-tract-men": ["second-primary", "The standardised incidence ratio for cancer of the urinary tract as a second primary was 2.04 in men.", "sex"],
  "p101-ptc-sir-kidney-overall": ["second-primary", "The standardised incidence ratio for cancer of the kidney as a second primary was 2.79 overall.", "dose"],
  "p101-ptc-sir-lymphoid-and-blood-forming-tissues-overall": ["second-primary", "The standardised incidence ratio for cancer of the lymphoid and blood-forming tissues as a second primary was 2.24 overall.", "dose"],
  "p101-ptc-sir-melanoma-overall": ["second-primary", "The standardised incidence ratio for melanoma as a second primary was 2.21 overall.", "dose"],
  "p101-ptc-sir-melanoma-men": ["second-primary", "The standardised incidence ratio for melanoma as a second primary was 3.16 in men.", "rare"],
  "p101-ptc-sir-melanoma-women": ["second-primary", "The standardised incidence ratio for melanoma as a second primary was 2.07 in women.", "sex"],
  "p101-ptc-sir-kaposi-sarcoma-women": ["second-primary", "The standardised incidence ratio for Kaposi sarcoma as a second primary was 6.26 in women.", "rare"],
  "p101-ptc-sir-other-connective-and-soft-tissue-neoplasms-women": ["second-primary", "The standardised incidence ratio for other connective and soft tissue neoplasms as a second primary was 2.9 in women.", "rare"],
  "p101-ptc-sir-eye-and-adnexa-overall": ["second-primary", "The standardised incidence ratio for cancer of the eye and adnexa as a second primary was 2.26 overall.", "dose"],
  "p101-ptc-sir-meninges-women": ["second-primary", "The standardised incidence ratio for cancer of the meninges as a second primary was 3.65 in women.", "rare"],
  "p101-ptc-sir-brain-men": ["second-primary", "The standardised incidence ratio for cancer of the brain as a second primary was 2.27 in men.", "rare"],
  "p101-ptc-sir-brain-overall": ["second-primary", "The standardised incidence ratio for cancer of the brain as a second primary was 1.43 overall.", "dose"],
  "p101-ptc-sir-spinal-cord-and-cranial-nerves-overall": ["second-primary", "The standardised incidence ratio for cancer of the spinal cord and cranial nerves as a second primary was 4 overall.", "rare"],
  "p101-ptc-sir-other-endocrine-glands-and-related-structures-women": ["second-primary", "The standardised incidence ratio for cancer of other endocrine glands and related structures as a second primary was 17.77 in women.", "rare"],
  "p101-ptc-sir-adrenal-glands-overall": ["second-primary", "The standardised incidence ratio for cancer of the adrenal glands as a second primary was 3.17 overall.", "rare"],
  "p101-ptc-sir-other-endocrine-glands-and-related-structures-overall": ["second-primary", "The standardised incidence ratio for cancer of other endocrine glands and related structures as a second primary was 14.69 overall.", "rare"],
  "p101-ptc-site-digestive-women": ["second-primary", "The registry counted 466 second cancers of the digestive tract in women (21.1% of second cancers in this group).", "registry"],
  "p101-ptc-site-genital-women": ["second-primary", "The registry counted 376 second cancers of the genital organs in women (17.1% of second cancers in this group).", "registry"],
  "p101-ptc-site-breast-women": ["second-primary", "The registry counted 603 second cancers of the breast in women (27.4% of second cancers in this group).", "registry"],
  "p101-ptc-site-gi-men": ["second-primary", "The registry counted 146 second cancers of the gastrointestinal tract in men.", "shares"],
  "p101-ptc-site-gu-men": ["second-primary", "The registry counted 139 second cancers of the genitourinary system in men (22.6% of second cancers in this group).", "registry"],
  "p101-ptc-site-urinary-men": ["second-primary", "The registry counted 139 second cancers of the urinary tract in men (22.6% of second cancers in this group).", "registry"],
  "p101-ptc-site-urinary-overall": ["second-primary", "The registry counted 307 second cancers of the urinary tract overall (10.9% of second cancers in this group).", "registry"],
  "p101-ptc-site-gi-overall": ["second-primary", "The registry counted 612 second cancers of the gastrointestinal tract overall.", "shares"],
  "p101-ptc-first-age-all": ["second-primary", "For all malignancies, mean age at the first diagnosis was 53.3 years in women and 56.2 years in men.", "age"],
  "p101-ptc-first-age-solid": ["second-primary", "For solid tumours, mean age at the first diagnosis was 53.3 years in women and 56.4 years in men.", "age"],
  "p101-ptc-first-age-leukaemia": ["second-primary", "For leukaemias, mean age at the first diagnosis was 53.5 years in women and 53.1 years in men.", "age"],
  "p101-ptc-second-age-all": ["second-primary", "For all malignancies, mean age at the second diagnosis was 61.2 years in women and 62.6 years in men.", "age"],
  "p101-ptc-second-age-solid": ["second-primary", "For solid tumours, mean age at the second diagnosis was 61.2 years in women and 62.8 years in men.", "age"],
  "p101-ptc-second-age-leukaemia": ["second-primary", "For leukaemias, mean age at the second diagnosis was 61.4 years in women and 58.3 years in men.", "age"],
  "p101-ptc-latency-digestive": ["second-primary", "For second tumours of the digestive organs, the mean time between diagnoses was 8.9 years.", "latency"],
  "p101-ptc-latency-other": ["second-primary", "For second tumours at ill-defined, secondary and unspecified sites, the mean time between diagnoses was 8 years.", "latency"],
  "p101-ptc-latency-endocrine": ["second-primary", "For second tumours of the endocrine glands, the mean time between diagnoses was 1.7 years.", "latency"],
  "p101-ptc-latency-chest": ["second-primary", "For second tumours of the respiratory and intrathoracic organs, the mean time between diagnoses was 5.6 years.", "latency"],
  "p101-ptc-age-other": ["second-primary", "For second tumours at ill-defined, secondary and unspecified sites, the mean age at second diagnosis was 67.7 years.", "latency"],
  "p101-ptc-age-digestive": ["second-primary", "For second tumours of the digestive organs, the mean age at second diagnosis was 65 years.", "latency"],
};

type Clinical = Extract<PaperResultInput, { endpoint: string }>;

export function appendPool101(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
  for (const [pmid, rows] of Object.entries(results)) {
    const study = studies[pmid];
    if (study.slice !== name) continue;
    extra.cohorts.push(...study.cohorts);
    const { situation, intervention, regimen, assay } = study;
    const contrast = { intervention, comparator: [], regimen, assay };
    for (const row of rows as Clinical[]) {
      const result = row.id!;
      const [endpoint, statement, limit] = readings[result];
      const id = result + "-claim";
      const association = row.groupBasis !== "single-group"
        && (endpoint === "overall-survival" || endpoint === "progression-free-survival" || endpoint === "event-free-survival");
      const singleArm = pmid === "35130560";
      const applicability: Record<string, string> = {};
      if (row.subgroup) applicability.subgroup = limits[limit];
      extra.bindings.push({ result, population: situation, ...contrast, comparatorKind: "none", endpoint });
      extra.claims.push({
        id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: row.timeOrigin },
        kind: row.endpointType === "safety" ? "safety" : association ? "prognosis" : "rate",
        evidence: [{
          result, direction: "supports", applicability,
          inference: association ? "prognostic-association" : singleArm ? "single-arm" : "observational-rate",
        }],
      });
      extra.defeaters.push({
        id: result + (association ? "-confounding" : "-no-control"),
        kind: "undercutting", status: "open", target: { claim: id }, basis: { result },
        statement: (singleArm ? "There was no concurrent control group. " : "") + limits[limit],
      });
    }
  }
  if (!extra.bindings.length) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
