import {
  AuthoredProtocolSpecSchema, type ProtocolSpec, type ProtocolSpecInput, type ProtocolSource,
} from "@/lib/reasoning/protocol-spec";

/**
 * THE TEN STUDIES OF THE RETIRED scripts/eval-agent-ablation/protocols.ts, encoded as `ProtocolSpec`s (schema v3,
 * workstream 1D).
 *
 * `protocols.ts` held one paragraph of prose per study for the clinical judgment snapshot; protocol-spec.test.ts pins a
 * hash of those paragraphs as they stood before it was deleted. Each paragraph is here
 * three ways at once: as `summary` (the paragraph, unchanged, so `methodsFromSpecs` is a drop-in replacement), as typed
 * fields that a program can read (gates, rules, arms with their calendar durations), and as verbatim quotations
 * with the place each was read (`sources`). `PILOT_LEGACY_PARITY` lists every sentence of every paragraph beside the
 * spec paths that carry it, and the test file checks that each path holds a value.
 *
 * SOURCES. docs/evals/JUDGMENT.md names the paper or registry record behind each study. Where a paper's methods were
 * available, we used them alongside registry criteria. For CREATE-X and the Wu cohort we used abstracts.
 * The source labels distinguish paper methods, abstracts and registry fields from
 * the legacy summaries. Every quotation was matched on 20 December 2026
 * against the text retrieved that day (markdown escapes removed, spaces collapsed).
 *
 * CREATE-X bounds beyond the abstract and the conflicting ASCENT-05 age fields are flagged separately.
 *
 * Arm boundary: these specs are `origin: "authored"` and reach the eval's graph arm only when the run opts into study
 * notes (`--protocols`), with the prose. Study-lineage reads without that flag carry the adapted envelopes alone.
 */

const CHECKED_ON = "2026-12-20";

const registry = (nct: string, field: string, supports: string[], text: string): ProtocolSource => ({
  label: `ClinicalTrials.gov ${nct}, ${field}`, url: `https://clinicaltrials.gov/study/${nct}`, text, checkedOn: CHECKED_ON, supports,
  ...(/inclusion criteria/.test(field) ? { section: "inclusion" } : /exclusion criteria/.test(field) ? { section: "exclusion" } : {}),
});
const pmc = (id: string, label: string, supports: string[], text: string): ProtocolSource => ({
  label, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`, text, checkedOn: CHECKED_ON, supports,
});
const pubmed = (pmid: string, label: string, supports: string[], text: string): ProtocolSource => ({
  label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text, checkedOn: CHECKED_ON, supports,
});

// ---------------------------------------------------------------------------------------------------------------------
// OPBC consensus, 30182349
// ---------------------------------------------------------------------------------------------------------------------
const opbc: ProtocolSpecInput = {
  specId: "pilot:opbc-nsm-consensus", origin: "authored", pmid: "30182349",
  studyLabel: "Oncoplastic Breast Consortium consensus conference on nipple-sparing mastectomy (OPBC)",
  summary: "OPBC voting. Skin preservation was opposed for inflammatory carcinoma even after complete response. A majority opposed it with enhancing edema without redness. Nodal status alone was not a bar to nipple preservation. Clinical nipple involvement and an R1 nipple margin were contraindications. No consensus on equivocal frozen atypia or excising the areola along with the nipple. Most opposed radiation alone for a positive margin.",
  authorityKind: "consensus-vote", gateStrength: "consensus-recommendation",
  // One level cannot describe a panel that voted statement by statement.
  consensusStatements: [
    { statement: "Inflammatory breast cancer is an absolute contraindication to skin preservation even with complete remission of all skin changes after neoadjuvant chemotherapy", level: "consensus" },
    { statement: "Skin oedema with enhancement on imaging is a contraindication to skin preservation even without redness", level: "majority" },
    { statement: "Nipple-sparing mastectomy can be performed for any tumour size that does not involve the skin or nipple-areola complex, independent of axillary status", level: "consensus" },
    { statement: "Clinical signs of nipple involvement and any R1 resection at the nipple margin are contraindications to nipple preservation", level: "consensus" },
    { statement: "Whether the nipple can be excised without the areola in patients with positive retroareolar margins", level: "no-consensus" },
    { statement: "Radiotherapy without excision should not be offered for a positive retroareolar margin", level: "majority" },
    { statement: "Atypia in the margin on frozen section that is not 100% consistent with the diagnosis of DCIS or invasive cancer", level: "no-consensus" },
  ],
  notes: { consensusLevel: "Simple majority was pre-defined by agreement among 51–75% of the panelists and consensus by agreement above 75%." },
  sources: [
    pmc("PMC6245050", "OPBC consensus conference on nipple-sparing mastectomy, methods", ["notes.consensusLevel"],
      "Simple majority was pre-defined by agreement among 51–75% of the panelists and consensus by agreement above 75%."),
    pmc("PMC6245050", "OPBC consensus conference on nipple-sparing mastectomy, oncological contraindications to preservation of the skin", ["consensusStatements[0]", "consensusStatements[1]"],
      "A clear majority of the panel felt that edema of the skin with enhancement on imaging should be a contraindication even without redness. The panel reached consensus that inflammatory breast cancer is an absolute contraindication even with complete remission of all skin changes after NACT."),
    pmc("PMC6245050", "OPBC consensus conference on nipple-sparing mastectomy, oncological safety", ["consensusStatements[2]"],
      "There was consensus that NSM can be performed for any tumor size that does not involve the skin or nipple areola complex (NAC) independent of axillary status"),
    pmc("PMC6245050", "OPBC consensus conference on nipple-sparing mastectomy, oncological contraindications to preservation of the nipple", ["consensusStatements[3]", "consensusStatements[4]", "consensusStatements[5]", "consensusStatements[6]"],
      "There was strong consensus that clinical signs of nipple involvement and any R1 resection at the nipple margin are contra-indications to nipple preservation (Fig. 3 and Supplementary Appendix 6). When the panel was asked if the nipple can be excised without the areola in patients with positive retroareolar margins, no consensus was reached. A majority felt that radiotherapy without excision should not be offered. Finally, no consensus was achieved concerning atypia in the margin on frozen section that is not 100% consistent with the diagnosis of DCIS or invasive cancer."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// Wu matched cohort, 33423119
// ---------------------------------------------------------------------------------------------------------------------
const wu: ProtocolSpecInput = {
  specId: "pilot:wu-tnd-matched-cohort", origin: "authored", pmid: "33423119",
  studyLabel: "Oncologic Safety of Nipple-Sparing Mastectomy in Patients with Breast Cancer and Tumor-to-Nipple Distance ≤ 1 cm: A Matched Cohort Study",
  summary: "Matched distance cohorts after nipple-sparing mastectomy and immediate reconstruction. The authors conditioned their conclusion on clinical and imaging absence of nipple involvement and negative retroareolar margins.",
  authorityKind: "observational-cohort", gateStrength: "conclusion-condition",
  diseaseGates: {
    otherCriteria: [
      { criterion: "Involvement of the nipple-areola complex, clinically or on imaging", requirement: "excluded" },
      { criterion: "Retroareolar margins confirmed negative for tumour cells", requirement: "required" },
    ],
  },
  sources: [
    pubmed("33423119", "Wu et al., Ann Surg Oncol 2021, abstract, methods", ["studyLabel"],
      "Overall, 1369 patients with primary breast cancer who underwent NSM with immediate reconstruction from March 2003 to December 2015 were included for analysis. After propensity score matching, 495 patients with a TND ≤ 1 cm (group A) and 495 patients with a TND > 1 cm (group B) on imaging were selected to compare long-term oncologic outcomes."),
    pubmed("33423119", "Wu et al., Ann Surg Oncol 2021, abstract, conclusion", ["diseaseGates.otherCriteria[0]", "diseaseGates.otherCriteria[1]"],
      "A preoperative TND ≤ 1 cm on imaging should not be contraindicated to NSM as long as there is no involvement of NAC clinically or on imaging and if retroareolar margins are confirmed to be negative for tumor cells."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// ACOSOG Z11102, 36977292
// ---------------------------------------------------------------------------------------------------------------------
const z11102: ProtocolSpecInput = {
  specId: "pilot:acosog-z11102", origin: "authored", pmid: "36977292", nctId: "NCT01556243",
  studyLabel: "ACOSOG Z11102 (Alliance): breast-conserving therapy for multiple ipsilateral breast cancer",
  summary: "Z11102 as amended. Age at least 40, two or three biopsy-proven ipsilateral sites in up to two quadrants, at least one invasive and others invasive or DCIS. Largest single lesion up to 5 cm, at least 2 cm normal tissue between sites. cN0–1. No known BRCA mutation, current implant, contralateral disease or neoadjuvant systemic treatment. MRI became optional. Whole-breast irradiation with boosts to each bed. Single arm with exploratory MRI analysis.",
  authorityKind: "single-arm-protocol", gateStrength: "trial-eligibility",
  amendments: [
    { label: "MRI optional", change: "Preoperative MRI became optional in May 2015.", affects: ["diseaseGates.imagingSelection[0].requirement"] },
    { label: "Separation on imaging", change: "In September 2013 the protocol reduced the separation from 3 cm to 2 cm.", affects: ["diseaseGates.otherCriteria[1]"] },
  ],
  notes: { mriAnalysis: "The analysis by preoperative MRI use was exploratory." },
  fitness: { ageMin: 40, ecogMax: 2 },
  diseaseGates: {
    stageAtEntry: { basis: "clinical", stages: ["cN0", "cN1"], text: "cN0 or cN1 disease" },
    histologyRequired: {
      histologies: ["invasive breast carcinoma (at least one focus)", "invasive breast carcinoma or DCIS (the other focus)"],
    },
    imagingSelection: [{ modality: "MRI", requirement: "optional", text: "mammogram +/- MRI" }],
    otherCriteria: [
      { criterion: "Two or three biopsy-proven foci in no more than two quadrants", requirement: "required" },
      { criterion: "The amended protocol describes 2 cm between sites on imaging. The registry specifies more than 2 cm before surgery and at least 2 cm on final pathology.", requirement: "required" },
      { criterion: "Largest single focus over 5 cm on preoperative imaging", requirement: "excluded" },
      { criterion: "Breast implants at the time of diagnosis", requirement: "excluded" },
      { criterion: "Lobular carcinoma in situ, DCIS or invasive cancer in the opposite breast", requirement: "excluded" },
    ],
  },
  biomarkerGates: [{ marker: "Known BRCA mutation", requirement: "excluded", requiredConfirmed: false }],
  therapyRules: [
    { agentOrClass: "Radiation, chemotherapy, biotherapy or hormonal therapy for this cancer before surgery (any neoadjuvant systemic treatment)", phase: "neoadjuvant", rule: "excluded" },
    { agentOrClass: "Planned partial breast radiation", phase: "adjuvant", rule: "excluded" },
    { agentOrClass: "Whole-breast irradiation with a boost to every lumpectomy bed", phase: "adjuvant", rule: "required" },
  ],
  arms: [{
    key: "bct-wbi", label: "Breast conservation surgery and radiation therapy", role: "single-arm",
    regimen: "Lumpectomies with negative margins followed by whole breast radiation with boost to all lumpectomy beds",
  }],

  sources: [
    registry("NCT01556243", "inclusion criteria", ["fitness.ageMin"], "Age ≥ 40 years per National Comprehensive Cancer Network (NCCN) recommendations for breast conservation."),
    registry("NCT01556243", "inclusion criteria", ["fitness.ecogMax"], "ECOG Performance Status (PS) - 0, 1, or 2."),
    registry("NCT01556243", "inclusion criteria", ["diseaseGates.stageAtEntry"], "Staging of Cancer - cN0 or cN1 disease"),
    registry("NCT01556243", "inclusion criteria", ["diseaseGates.imagingSelection[0]", "diseaseGates.otherCriteria[0]", "diseaseGates.otherCriteria[1]"],
      "Upon clinical exam and pre-operative imaging by mammogram +/- MRI, two or three foci of biopsy proven breast cancer separated by > 2 cm of normal breast tissue."),
    registry("NCT01556243", "inclusion criteria", ["diseaseGates.histologyRequired"],
      "Foci must include at least one focus of invasive breast carcinoma with another focus of either invasive breast carcinoma or ductal carcinoma in situ (DCIS)."),
    registry("NCT01556243", "inclusion criteria", ["diseaseGates.otherCriteria[0]"], "No more than 2 quadrants with biopsy proven breast cancer."),
    registry("NCT01556243", "inclusion criteria", ["diseaseGates.otherCriteria[1]"],
      "Patient underwent resection of two or three foci of malignancy by breast conservation surgery with a minimum of one invasive focus of breast cancer and a minimum of 2 cm of normal breast tissue between the lesions on final pathology."),
    registry("NCT01556243", "exclusion criteria", ["diseaseGates.otherCriteria[2]"],
      "Size of Single Focus of Disease on Preoperative Imaging - Largest single focus of disease > 5 centimeters by either mammogram or MRI or both."),
    registry("NCT01556243", "exclusion criteria", ["diseaseGates.otherCriteria[3]"], "Breast Implants - Breast implants at time of diagnosis."),
    registry("NCT01556243", "exclusion criteria", ["diseaseGates.otherCriteria[4]"],
      "Bilateral Breast Cancer - Prior or current LCIS, DCIS or invasive breast cancer in the opposite breast (i.e., bilateral disease is not allowed)."),
    registry("NCT01556243", "exclusion criteria", ["therapyRules[0]"],
      "Disallowed Prior Treatments - Treatment including radiation therapy, chemotherapy, biotherapy, hormonal therapy for this cancer prior to surgery (i.e., any neoadjuvant chemotherapy or endocrine therapy is not allowed)."),
    registry("NCT01556243", "exclusion criteria", ["therapyRules[1]"], "Partial Breast Radiation - Planned partial breast radiation."),
    registry("NCT01556243", "exclusion criteria", ["biomarkerGates[0]"],
      "Known BRCA Mutations - Patients with known BRCA mutations. Patients who are not tested or whose testing result is not returned at the time of registration are not excluded from registering to this study."),
    pmc("PMC10256355", "Boughey et al., J Clin Oncol 2023 (ACOSOG Z11102), abstract", ["authorityKind", "arms[0]"],
      "ACOSOG Z11102 (Alliance) is a phase II, single-arm, prospective trial designed to evaluate oncologic outcomes in patients undergoing BCT for MIBC."),
    pmc("PMC10256355", "Boughey et al., J Clin Oncol 2023 (ACOSOG Z11102), abstract", ["therapyRules[2]", "arms[0]"],
      "Patients underwent lumpectomies with negative margins followed by whole breast radiation with boost to all lumpectomy beds."),
    pmc("PMC10256355", "Boughey et al., ACOSOG Z11102, Patients and Methods", ["amendments[1]", "diseaseGates.otherCriteria[1]"],
      "The original Protocol (online only) required 3 cm of normal tissue between the sites of disease on imaging, and this was decreased to 2 cm with an amendment in September 2013."),
    pmc("PMC10256355", "Boughey et al., ACOSOG Z11102, Patients and Methods", ["amendments[0]", "diseaseGates.imagingSelection[0]"],
      "The preoperative breast MRI was made optional with an amendment in May 2015 to enhance accrual."),
    pmc("PMC10256355", "Boughey et al., J Clin Oncol 2023 (ACOSOG Z11102), abstract", ["notes.mriAnalysis"],
      "Exploratory analysis showed that the 5-year LR rate in patients without preoperative magnetic resonance imaging (MRI; n = 15) was 22.6% compared with 1.7% in patients with a preoperative MRI (n = 189; P = .002)."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// SSO–ASTRO–ASCO DCIS margin guideline, 27528719
// ---------------------------------------------------------------------------------------------------------------------
const dcis: ProtocolSpecInput = {
  specId: "pilot:sso-astro-asco-dcis-margins", origin: "authored", pmid: "27528719",
  studyLabel: "Society of Surgical Oncology–American Society for Radiation Oncology–American Society of Clinical Oncology Consensus Guideline on Margins for Breast-Conserving Surgery With Whole-Breast Irradiation in Ductal Carcinoma In Situ",
  summary: "Joint guideline, whole-breast irradiation. DCIS including microinvasion (no individual invasive focus over 1 mm) uses a 2 mm standard. Weigh extent, remaining tissue at the close margin, residual calcifications and cosmesis for narrower negative margins. Ink on DCIS remains positive. For invasive carcinoma with DCIS, invasive guidance (no ink on tumor) applies also to the DCIS component.",
  authorityKind: "guideline", gateStrength: "consensus-recommendation",
  diseaseGates: {
    histologyRequired: {
      histologies: ["DCIS treated with breast-conserving surgery and whole-breast irradiation", "DCIS with microinvasion (no invasive focus over 1 mm), treated as DCIS for margin width"],
    },
    marginRule: { rule: "minimum-negative-width", minWidthMm: 2, appliesTo: "DCIS treated with breast-conserving surgery and whole-breast irradiation" },
    otherCriteria: [
      { criterion: "Ink on DCIS is a positive margin", requirement: "excluded" },
      { criterion: "Negative margins under 2 mm are not on their own an indication for mastectomy; weigh residual calcifications, extent of DCIS near the margin, remaining breast tissue, cosmetic impact and life expectancy when considering re-excision", requirement: "permitted" },
      { criterion: "Invasive carcinoma with a DCIS component, regardless of extent: the invasive cancer margin guideline applies (no ink on tumor)", requirement: "required" },
    ],
  },

  sources: [
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, conclusion", ["diseaseGates.marginRule"],
      "The use of a 2 mm margin as the standard for an adequate margin in DCIS treated with WBRT is associated with low rates of IBTR and has the potential to decrease re-excision rates, improve cosmetic outcome, and decrease health care costs."),
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, key points", ["diseaseGates.otherCriteria[1]"],
      "Negative margins less than 2 mm alone are not an indication for mastectomy, and factors known to impact rates of IBTR should be considered in determining the need for re-excision."),
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, discussion", ["diseaseGates.otherCriteria[1]"],
      "Factors felt to be important to consider include assessment of IBTR risk (residual calcifications on postexcision mammography, extent of DCIS in proximity to margin, which margin is close [i.e., anterior excised to skin or posterior excised to pectoral fascia v margins associated with residual breast tissue]), cosmetic impact of re-excision, and overall life expectancy."),
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, key points", ["diseaseGates.otherCriteria[0]"],
      "Negative margins halve the risk of IBTR compared with positive margins defined as ink on DCIS."),
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, DCIS in the presence of invasive breast cancer", ["diseaseGates.histologyRequired"],
      "DCIS with microinvasion, defined as no invasive focus > 1 mm in size, should be considered as DCIS when considering the optimal margin width."),
    pmc("PMC4790083", "SSO-ASTRO invasive breast cancer margin guideline, recommendations", ["diseaseGates.otherCriteria[2]"],
      "Negative margins (no ink on tumor) minimize the risk of IBTR."),
    // The source prints reference 33 as a superscript after "guideline"; plain-text extraction glued it on as
    // "guideline33". The marker is left out, as docs/PROTOCOLS.md asks for a superscript that mangles.
    pmc("PMC5477830", "SSO–ASTRO–ASCO DCIS margin guideline, discussion (superscript reference 33 after \"guideline\" omitted)", ["diseaseGates.otherCriteria[2]"],
      "when considering margin width for an invasive cancer with a DCIS component, regardless of extent, the MP felt that the invasive cancer guideline was applicable"),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// NSABP B-51, 40466065
// ---------------------------------------------------------------------------------------------------------------------
const b51: ProtocolSpecInput = {
  specId: "pilot:nsabp-b51", origin: "authored", pmid: "40466065", nctId: "NCT01872975", cohortIds: ["axrt-b51"],
  studyLabel: "NSABP B-51 (NRG Oncology): regional nodal irradiation for patients whose axillary nodes converted to pathologically negative after neoadjuvant chemotherapy",
  summary: "B-51. Biopsy-proven cT1–3 N1 M0 to ypN0 after neoadjuvant chemotherapy. At least two sentinel nodes or axillary dissection. Breast complete response not required. ypN0(i+) allowed but status not collected separately. Omission arm received whole-breast irradiation after lumpectomy and no irradiation after mastectomy.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  diseaseGates: {
    stageAtEntry: {
      basis: "clinical", stages: ["cT1", "cT2", "cT3", "cN1", "M0"],
      text: "Clinical stage T1 to T3, N1, M0, with pathological confirmation of axillary node involvement by fine-needle aspiration or core-needle biopsy",
    },
    operability: { requirement: "operable", text: "operable at diagnosis" },
    residualDiseaseRule: {
      requirement: "not-required", after: "neoadjuvant chemotherapy", allowedFindings: ["ypN0(i+)", "ypN0(mol+)"],
      text: "Eligible whether there is residual invasive carcinoma in the breast specimen or a pathologic complete response",
    },
    otherCriteria: [
      { criterion: "After neoadjuvant chemotherapy: sentinel lymph node biopsy with at least two nodes removed, or axillary dissection, with every removed node pathologically negative (ypN0)", requirement: "required" },
    ],
  },
  therapyRules: [
    { agentOrClass: "Standard neoadjuvant chemotherapy with an anthracycline and/or taxane-based regimen, for at least 8 weeks", phase: "neoadjuvant", rule: "required" },
  ],
  arms: [
    {
      key: "omit-rni", label: "Omit regional nodal irradiation", role: "control",
      regimen: "Whole-breast irradiation after lumpectomy; no irradiation after mastectomy",
      schedules: [
        { fractions: 25, calendarDuration: { value: 5, unit: "weeks" }, description: "Whole-breast irradiation after lumpectomy: a total of 50 Gy in 25 fractions" },
        { calendarDuration: { value: 1.5, unit: "weeks" }, description: "Boost to the lumpectomy cavity: boosts totaling 12 to 14 Gy in 6 to 7 fractions" },
      ],
    },
    {
      key: "rni", label: "Regional nodal irradiation", role: "experimental",
      regimen: "Chest-wall plus regional nodal irradiation after mastectomy, or regional nodal irradiation added to whole-breast irradiation after lumpectomy",
      schedules: [
        { fractions: 25, calendarDuration: { value: 5, unit: "weeks" }, description: "50 Gy in 25 fractions" },
        { calendarDuration: { value: 1.5, unit: "weeks" }, description: "Boost to the lumpectomy cavity after lumpectomy" },
      ],
    },
  ],
  notes: { residualDiseaseRule: "ypN0(i+) status was not collected at enrolment, so the share of such patients and their outcomes are not known." },
  sources: [
    registry("NCT01872975", "inclusion criteria", ["fitness.ecogMax"], "The patient must have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), methods, eligibility", ["diseaseGates.stageAtEntry", "diseaseGates.operability"],
      "Eligible patients had breast cancer that was clinical stage T1 to T3 (tumor size, T1, ≤2 cm; T2, >2 cm but ≤5 cm; T3, >5 cm), N1, and M0 (indicating spread to movable, ipsilateral level I and II axillary lymph nodes but no distant metastasis) and operable at diagnosis, with pathological confirmation of the involvement of axillary nodes by either fine-needle aspiration or core-needle biopsy."),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), methods, eligibility", ["therapyRules[0]"],
      "Patients must have completed ≥8 weeks of standard neoadjuvant chemotherapy with an anthracycline and/or taxane-based regimen."),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), methods, eligibility", ["diseaseGates.otherCriteria[0]"],
      "After neoadjuvant chemotherapy, patients had either lumpectomy or mastectomy plus pathologic axillary lymph node assessment with either sentinel lymph node biopsy (SLNB) with ≥2 SLNs removed, or axillary lymph node dissection (ALND) +/− prior SLNB. At surgery, all removed axillary nodes had to be pathologically negative (ypN0)."),
    registry("NCT01872975", "inclusion criteria", ["diseaseGates.residualDiseaseRule"],
      "Patients are eligible whether there is residual invasive carcinoma in the surgical breast specimen or whether there is evidence of pathologic complete response"),
    registry("NCT01872975", "inclusion criteria", ["diseaseGates.residualDiseaseRule.allowedFindings"],
      "Patients with pathologic staging of ypN0(i+) or ypN0(mol+) are eligible"),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), discussion, limitations", ["notes.residualDiseaseRule"],
      "However, we did not collect this information upon trial enrollment, so we do not know the proportion of patients with ypN0i+ status or the specific outcomes in these patients."),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), methods, radiotherapy", ["arms[0]"],
      "Patients assigned to omit regional nodal irradiation received no radiation therapy after mastectomy or received whole-breast irradiation after lumpectomy (a total of 50 Gy in 25 fractions followed by boosts totaling 12 to 14 Gy in 6 to 7 fractions delivered to the surgery site)."),
    registry("NCT01872975", "arm group 1A", ["arms[0].schedules[0]", "arms[0].schedules[1]"],
      "Lumpectomy patients undergo whole breast radiation therapy using IMRT or 3D-CRT once daily 5 days a week for 5 weeks followed by a radiation therapy boost to the lumpectomy cavity once daily 5 days a week for 1-1/2 weeks."),
    pmc("PMC12269788", "NSABP B-51 (Mamounas et al.), methods, radiotherapy", ["arms[1]"],
      "Patients assigned to receive regional nodal irradiation received 50 Gy in 25 fractions delivered to the retained portion of level I to III axillary nodes after sentinel-lymph-node biopsy or axillary-lymph-node dissection, supraclavicular nodes, and internal mammary nodes within the first three to four intercostal spaces, along with the chest wall after mastectomy or the whole breast after lumpectomy."),
    registry("NCT01872975", "arm group 2A", ["arms[1].schedules[0]", "arms[1].schedules[1]"],
      "Lumpectomy patients undergo regional nodal radiation therapy with whole breast radiation therapy using IMRT or 3D-CRT once daily 5 days a week for 5 weeks followed by a radiation therapy boost to the lumpectomy cavity once daily 5 days a week for 1-1/2 weeks."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// OlympiA, 34081848
// ---------------------------------------------------------------------------------------------------------------------
const olympia: ProtocolSpecInput = {
  specId: "pilot:olympia", origin: "authored", pmid: "34081848", nctId: "NCT02032823", cohortIds: ["olympia-itt"],
  studyLabel: "OlympiA: adjuvant olaparib for HER2-negative early breast cancer with germline BRCA1 or BRCA2 pathogenic or likely pathogenic variants",
  summary: "OlympiA. Germline pathogenic or likely pathogenic BRCA1/2, HER2 negative. ER or PR at least 1% counted as positive. After neoadjuvant chemotherapy, residual invasive cancer in breast or resected nodes, also CPS+EG at least 3 if hormone receptor positive. At least six cycles containing anthracycline or taxane or both. Platinum permitted. No postoperative chemotherapy after neoadjuvant chemotherapy. All local therapy including indicated radiation completed 2–12 weeks before trial entry. Olaparib vs placebo.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  biomarkerGates: [
    {
      marker: "Germline BRCA1 or BRCA2 pathogenic or likely pathogenic variant", requirement: "required-positive",
      assay: "local or central testing; a local laboratory's eligible result was used to establish eligibility", requiredConfirmed: false,
    },
    { marker: "HER2", requirement: "required-negative" },
    {
      marker: "ER or PR (hormone-receptor status)", requirement: "permitted",
      positivityRule: { text: "Hormone-receptor positivity cutoff, local results", comparator: ">=", thresholdPercent: 1, classifiesAs: "positive" },
    },
  ],
  diseaseGates: {
    residualDiseaseRule: {
      requirement: "required", after: "neoadjuvant chemotherapy",
      text: "Residual invasive breast cancer in the breast or resected lymph nodes (no pathological complete response from neoadjuvant therapy)",
    },
    otherCriteria: [
      { criterion: "Hormone-receptor-positive disease after neoadjuvant chemotherapy: no pathological complete response with a CPS+EG score of 3 or higher", requirement: "required" },
      // The adjuvant entry path: no residual-disease rule applies, so the bar is the pathological stage at surgery.
      { criterion: "Triple-negative disease treated with adjuvant chemotherapy: axillary node-positive disease or an invasive primary tumour measuring at least 2 cm on pathological analysis", requirement: "required" },
      { criterion: "Hormone-receptor-positive, HER2-negative disease treated with adjuvant chemotherapy: at least four pathologically confirmed positive lymph nodes", requirement: "required" },
    ],
  },
  therapyRules: [
    {
      agentOrClass: "All local therapy, including radiotherapy", phase: "prior", rule: "required",
      timeWindow: { min: 2, max: 12, unit: "weeks", measures: "completion", direction: "before", relativeTo: "trial entry" },
      note: "Completed at least 2 weeks and not more than 12 weeks before trial entry.",
    },
    { agentOrClass: "At least six cycles of neoadjuvant or adjuvant chemotherapy containing anthracyclines, taxanes, or both", phase: "prior", rule: "required" },
    { agentOrClass: "Platinum chemotherapy", phase: "prior", rule: "permitted" },
    { agentOrClass: "Chemotherapy after surgery in patients who received neoadjuvant chemotherapy", phase: "adjuvant", rule: "excluded" },
    { agentOrClass: "Postneoadjuvant capecitabine", phase: "adjuvant", rule: "excluded", note: "Not the standard of care when the trial was designed." },
  ],
  arms: [
    { key: "olaparib", label: "Olaparib", role: "experimental", regimen: "Olaparib 300 mg orally twice daily", schedules: [{ calendarDuration: { value: 52, unit: "weeks" } }] },
    { key: "placebo", label: "Placebo", role: "control", regimen: "Matching placebo tablets orally twice daily", schedules: [{ calendarDuration: { value: 52, unit: "weeks" } }] },
  ],
  sources: [
    registry("NCT02032823", "inclusion criteria", ["fitness.ecogMax"], "ECOG 0-1."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["biomarkerGates[0]", "biomarkerGates[1]"],
      "Patients who were eligible had a germline BRCA1 or BRCA2 pathogenic or likely pathogenic variant defined by local or central testing and had high-risk, HER2-negative primary breast cancer after definitive local treatment and neoadjuvant or adjuvant chemotherapy. If a local laboratory had reported an eligible variant, this was used for establishing eligibility."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["biomarkerGates[2]"],
      "Local results of estrogen-receptor, progesterone-receptor, and HER2 testing were used for determination of the hormone-receptor status (cutoff point for positivity, ≥1%) for stratification and for hormone-receptor–positive specific stage criteria for eligibility."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["therapyRules[0]"],
      "Patients were required to have completed all local therapy — including radiotherapy, which interacts with PARP inhibition — at least 2 weeks and not more than 12 weeks before trial entry."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["therapyRules[1]", "therapyRules[2]"],
      "Patients had completed at least six cycles of neoadjuvant or adjuvant chemotherapy containing anthracyclines, taxanes, or both agents. Platinum chemotherapy was allowed."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["therapyRules[3]"],
      "No chemotherapy after surgery was allowed in patients who received neoadjuvant chemotherapy."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["diseaseGates.residualDiseaseRule"],
      "Patients who were treated with neoadjuvant chemotherapy were required to have residual invasive breast cancer in the breast or resected lymph nodes (i.e., no pathological complete response from neoadjuvant therapy)."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["diseaseGates.otherCriteria[1]"],
      "Patients with triple-negative breast cancer who were treated with adjuvant chemotherapy were required to have axillary node–positive disease or an invasive primary tumor measuring at least 2 cm on pathological analysis."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, patients and eligibility criteria", ["diseaseGates.otherCriteria[0]", "diseaseGates.otherCriteria[2]"],
      "Patients who were treated with adjuvant chemotherapy for hormone-receptor–positive, HER2negative breast cancer were required to have at least four pathologically confirmed positive lymph nodes. Those who were treated with neoadjuvant chemotherapy were required to have not had a pathological complete response with a CPS+EG score of 3 or higher."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), discussion", ["therapyRules[4]"], "Postneoadjuvant capecitabine was not permitted in the OlympiA trial, because this therapy was not the standard of care when the trial was designed."),
    pmc("PMC9126186", "OlympiA (Tutt et al.), methods, randomization and treatment", ["arms[0]", "arms[1]"],
      "Patients were randomly assigned in a 1:1 ratio to receive olaparib (300 mg) or matching placebo tablets taken orally twice daily for 52 weeks."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// CREATE-X, 28564564
// ---------------------------------------------------------------------------------------------------------------------
const createX: ProtocolSpecInput = {
  specId: "pilot:create-x", origin: "authored", pmid: "28564564", cohortIds: ["create-x-itt"],
  studyLabel: "Adjuvant Capecitabine for Breast Cancer after Preoperative Chemotherapy (CREATE-X)",
  summary: "CREATE-X. Residual invasive HER2-negative disease after neoadjuvant anthracycline, taxane or both. Standard postsurgical care with or without capecitabine.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  biomarkerGates: [{ marker: "HER2", requirement: "required-negative" }],
  diseaseGates: {
    residualDiseaseRule: { requirement: "required", after: "neoadjuvant chemotherapy containing anthracycline, taxane, or both", text: "Residual invasive breast cancer after neoadjuvant chemotherapy" },
  },
  therapyRules: [{ agentOrClass: "Neoadjuvant chemotherapy containing anthracycline, taxane, or both", phase: "neoadjuvant", rule: "required" }],
  arms: [
    { key: "capecitabine", label: "Standard postsurgical treatment with capecitabine", role: "experimental" },
    { key: "control", label: "Standard postsurgical treatment without capecitabine", role: "control" },
  ],
  unverified: {
    entryBeyondAbstract: "Only the open abstract was read for this entry. Age, performance status and clearance bounds are carried by the create-x-itt cohort protocol, not re-read here.",
  },
  sources: [
    pubmed("28564564", "Masuda et al., N Engl J Med 2017 (CREATE-X), abstract", ["biomarkerGates[0]", "diseaseGates.residualDiseaseRule", "therapyRules[0]", "arms[0]", "arms[1]"],
      "We randomly assigned 910 patients with HER2-negative residual invasive breast cancer after neoadjuvant chemotherapy (containing anthracycline, taxane, or both) to receive standard postsurgical treatment either with capecitabine or without (control)."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// ECOG-ACRIN EA1131, 34092112
// ---------------------------------------------------------------------------------------------------------------------
const ea1131: ProtocolSpecInput = {
  specId: "pilot:ea1131", origin: "authored", pmid: "34092112", nctId: "NCT02445391", cohortIds: ["ea1131-efficacy"],
  studyLabel: "ECOG-ACRIN EA1131: platinum-based chemotherapy versus capecitabine in residual triple-negative breast cancer after neoadjuvant chemotherapy",
  summary: "EA1131. Stage II–III TNBC after taxane-based treatment, no preoperative platinum or capecitabine, no postoperative chemotherapy before entry. Required a contiguous residual invasive breast focus at least 1 cm with over 20% of nucleated cells malignant, regardless of nodes. Primary platinum vs capecitabine analysis in PAM50 basal disease, nonbasal exploratory.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  renal: { minCrCl: 50, exclusive: true },
  diseaseGates: {
    stageAtEntry: { basis: "clinical", stages: ["II", "III"], text: "Clinical stage II-III (AJCC 7th edition) at diagnosis, no metastatic disease" },
    residualDiseaseRule: {
      requirement: "required", after: "neoadjuvant chemotherapy", minInvasiveSizeCm: 1, excludedFindings: ["ductal carcinoma in situ without invasion"],
      minCellularityPercent: 20, cellularityExclusive: true,
      text: "A contiguous focus of residual invasive cancer in the breast measuring at least 1 cm, whatever the nodal status",
    },
  },
  biomarkerGates: [
    {
      marker: "ER and PR", requirement: "required-negative",
      positivityRule: { text: "≤10% of cells staining positive with weak intensity, or ≤1% with weak or intermediate intensity" },
    },
    { marker: "HER2", requirement: "required-negative" },
    {
      marker: "PAM50 subtype (basal or nonbasal) of the residual disease", requirement: "testing-required", specimen: "tumour-tissue", collectionTiming: "post-neoadjuvant",
      assay: "PAM50 analysis by digital mRNA quantitation on the formalin-fixed paraffin-embedded residual tumour",
    },
  ],
  therapyRules: [
    { agentOrClass: "Neoadjuvant taxane with or without anthracycline", phase: "neoadjuvant", rule: "required" },
    { agentOrClass: "Cisplatin, carboplatin or capecitabine in the neoadjuvant regimen", phase: "neoadjuvant", rule: "excluded" },
    { agentOrClass: "Adjuvant chemotherapy after surgery other than that specified in the protocol", phase: "adjuvant", rule: "excluded" },
  ],
  arms: [
    { key: "observation", label: "Observation (closed to accrual 05/16/2016)", role: "control" },
    {
      key: "platinum", label: "Platinum (cisplatin or carboplatin)", role: "experimental", regimen: "Cisplatin or carboplatin on day 1, repeated every 3 weeks",
      schedules: [{ cycles: 4, description: "Every 3 weeks for 4 courses" }],
    },
    {
      key: "capecitabine", label: "Capecitabine", role: "control", regimen: "Capecitabine orally twice daily on days 1-14, repeated every 3 weeks",
      schedules: [{ cycles: 6, description: "Every 3 weeks for up to 6 courses" }],
    },
  ],
  notes: {
    analysis: "The platinum versus capecitabine comparison of invasive disease-free survival was primary in residual basal-like disease and exploratory in residual non-basal-like disease.",
  },
  sources: [
    registry("NCT02445391", "inclusion criteria", ["fitness.ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1 within 2 weeks prior to screening"),
    registry("NCT02445391", "inclusion criteria", ["renal.minCrCl", "renal.exclusive"], "Calculated creatinine clearance of > 50 mL/min using the Cockcroft-Gault formula"),
    registry("NCT02445391", "inclusion criteria", ["diseaseGates.stageAtEntry"],
      "Clinical stage II-III (American Joint Committee on Cancer [AJCC] 7th edition) at diagnosis, based on initial evaluation by clinical examination and/or breast imaging; no metastatic disease allowed"),
    registry("NCT02445391", "inclusion criteria", ["biomarkerGates[0]"],
      "=< 10% cells stain positive, with weak intensity score (equivalent to Allred score =< 3)"),
    registry("NCT02445391", "inclusion criteria", ["biomarkerGates[0]"],
      "=< 1% cells stain positive, with weak or intermediate intensity score (equivalent to Allred score =< 3)"),
    registry("NCT02445391", "inclusion criteria", ["biomarkerGates[1]"], "HER2 negative (not eligible for anti-HER2 therapy) will be defined as:"),
    registry("NCT02445391", "inclusion criteria", ["therapyRules[0]", "therapyRules[1]"],
      "Patients must have completed neoadjuvant taxane +/- anthracycline; patients must NOT have received cisplatin or carboplatin or capecitabine as part of their neoadjuvant therapy regimen"),
    pmc("PMC8577688", "Mayer et al., EA1131, eligibility", ["diseaseGates.residualDiseaseRule", "diseaseGates.residualDiseaseRule.minCellularityPercent", "diseaseGates.residualDiseaseRule.cellularityExclusive"],
      "with > 20% of nucleated cells being malignant, regardless of nodal disease."),
    registry("NCT02445391", "inclusion criteria", ["diseaseGates.residualDiseaseRule"],
      "Post neoadjuvant chemotherapy, patients must be found to have residual invasive cancer in the breast at the time of definitive surgery; residual cancer is defined as a contiguous focus of residual invasive cancer, in the breast, measuring >= 1 cm in diameter, and with more than minimal cellularity, as per local pathologist determination; this is required due to constraints in deoxyribonucleic acid (DNA) extraction for PAM50 analysis"),
    registry("NCT02445391", "inclusion criteria", ["diseaseGates.residualDiseaseRule"], "NOTE: The presence of ductal carcinoma in situ (DCIS) without invasion does not qualify as residual invasive disease in the breast"),
    registry("NCT02445391", "inclusion criteria", ["diseaseGates.residualDiseaseRule"],
      "NOTE: Despite lymph node involvement if residual invasive cancer in the breast is < 1 cm in diameter patients are not eligible for participation"),
    registry("NCT02445391", "inclusion criteria", ["therapyRules[2]"],
      "Adjuvant chemotherapy after surgery other than that specified in this protocol is not allowed; luteinizing hormone-releasing hormone (LHRH) agonists and adjuvant bisphosphonate or denosumab use is allowed"),
    registry("NCT02445391", "inclusion criteria", ["biomarkerGates[2]"],
      "Must have PAM50 analysis by digital mRNA quantitation on the formalin-fixed paraffin-embedded tumor tissue specimen (FFPE) of the residual disease in the breast or axilla resected at the time of definitive surgery completed"),
    registry("NCT02445391", "arm groups", ["arms[0]"], "Arm A (observation) (closed to accrual 05/16/2016)"),
    registry("NCT02445391", "arm groups", ["arms[1]"], "Patients receive cisplatin IV or carboplatin IV on day 1. Treatment repeats every 3 weeks for 4 courses in the absence of disease progression or unacceptable toxicity."),
    registry("NCT02445391", "arm groups", ["arms[2]"], "Patients receive capecitabine PO BID on days 1-14. Treatment repeats every 3 weeks for up to 6 courses in the absence of disease progression or unacceptable toxicity."),
    registry("NCT02445391", "detailed description", ["notes.analysis", "arms[1]", "arms[2]", "authorityKind"],
      "PRIMARY OBJECTIVES: I. To compare the invasive disease-free survival (IDFS) in triple-negative breast cancer (TNBC) patients with residual basal-like disease after neoadjuvant chemotherapy who are randomized to post-preoperative platinum based chemotherapy with those who are randomized to capecitabine."),
    registry("NCT02445391", "detailed description", ["notes.analysis", "arms[1]", "arms[2]"],
      "EXPLORATORY OBJECTIVES: I. To compare the IDFS in TNBC patients with residual non-basal-like disease after neoadjuvant chemotherapy who are randomized to post-preoperative platinum based chemotherapy with those who are randomized to capecitabine."),
    pmc("PMC8577688", "Mayer et al., EA1131, eligibility", ["therapyRules[1]", "therapyRules[2]"],
      "No chemotherapy or investigational agents after surgery and no capecitabine or platinum chemotherapy before surgery was allowed."),
    pmc("PMC8577688", "Mayer et al., J Clin Oncol 2021 (EA1131), abstract", ["biomarkerGates[2]"],
      "TNBC subtype (basal v nonbasal) was determined by PAM50 in the residual disease."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// ASPRIA, NCT04434040
// ---------------------------------------------------------------------------------------------------------------------
const asp: ProtocolSpecInput = {
  specId: "pilot:aspria", origin: "authored", nctId: "NCT04434040",
  studyLabel: "A Single Arm Phase 2 Trial of Atezolizumab With Sacituzumab Govitecan to Prevent Recurrence in Triple Negative Breast Cancer (ASPRIA)",
  summary: "ASPRIA. Single arm sacituzumab govitecan with atezolizumab. Pretreatment ER and PR each below 10%, HER2 negative. Residual invasion after neoadjuvant chemotherapy, if absent in breast require at least 2 mm in node, exclude pT0N1mic and pT0N0i. No ink. Within four months of last local therapy. Central ctDNA detection in blood collected after all local therapy including radiation. Neoadjuvant checkpoint therapy permitted. Excludes adjuvant chemotherapy, prior idiopathic or drug pneumonitis and active pneumonitis. Radiation field fibrosis permitted.",
  authorityKind: "single-arm-protocol", gateStrength: "trial-eligibility",
  fitness: { ageMin: 18, ecogMax: 1 },
  renal: { minCrCl: 30 },
  pulmonary: { priorIldPneumonitis: "excluded", radiationFibrosisAllowed: true, note: "Idiopathic pulmonary fibrosis, organizing pneumonia, drug-induced or idiopathic pneumonitis, or active pneumonitis on screening CT excluded; radiation pneumonitis in the radiation field (fibrosis) permitted." },
  diseaseGates: {
    residualDiseaseRule: {
      requirement: "required", after: "neoadjuvant chemotherapy", minNodalDepositMm: 2,
      excludedFindings: ["residual DCIS or LCIS alone without invasive cancer", "pT0N0i", "pT0N1mic"],
      text: "Residual invasive cancer in the breast and/or lymph node(s); with none in the breast, the lymph node must contain at least 2 mm of invasive disease",
    },
    marginRule: { rule: "no-ink-on-tumour", appliesTo: "definitive breast surgery (lumpectomy or mastectomy)" },
    otherCriteria: [{ criterion: "Clinical or radiographic evidence of metastatic disease", requirement: "excluded" }],
  },
  biomarkerGates: [
    {
      marker: "ER and PR", requirement: "required-negative", specimen: "tumour-tissue", collectionTiming: "pretreatment", assay: "IHC, local laboratory assessment",
      positivityRule: { text: "Negative is fewer than 10% of cells expressing hormonal receptors", comparator: "<", thresholdPercent: 10, classifiesAs: "negative" }, requiredConfirmed: false,
    },
    {
      marker: "HER2", requirement: "required-negative", specimen: "tumour-tissue", collectionTiming: "pretreatment",
      assay: "Local pathology per ASCO/CAP: in situ hybridization non-amplified, or IHC 0 or 1+", requiredConfirmed: false,
    },
    {
      marker: "ctDNA (any tumour-specific mutation)", requirement: "required-positive", specimen: "blood-ctdna", collectionTiming: "post-all-local-therapy",
      assay: "Blood sample after completion of all local and systemic neoadjuvant therapy (preoperative chemotherapy, surgery and radiation); detection of any tumour-specific mutation is positive",
      requiredConfirmed: true,
    },
  ],
  therapyRules: [
    { agentOrClass: "Neoadjuvant chemotherapy before breast surgery", phase: "neoadjuvant", rule: "required" },
    { agentOrClass: "Adjuvant chemotherapy", phase: "adjuvant", rule: "excluded", note: "All chemotherapy before registration must have occurred in the preoperative setting." },
    { agentOrClass: "Immune checkpoint inhibitor in the neoadjuvant setting", phase: "neoadjuvant", rule: "permitted" },
    { agentOrClass: "Sacituzumab govitecan, irinotecan or any topoisomerase I-containing antibody-drug conjugate for early stage disease", phase: "prior", rule: "excluded" },
    {
      agentOrClass: "Locoregional therapy (last surgery or last dose of radiation, whichever is later)", phase: "prior", rule: "required",
      timeWindow: { max: 4, unit: "months", measures: "completion", direction: "before", relativeTo: "registration" },
      note: "Registration must be within 4 months of completion.",
    },
  ],
  arms: [{
    key: "sg-atezolizumab", label: "Atezolizumab and Sacituzumab govitecan", role: "single-arm",
    regimen: "Atezolizumab on day 1 and sacituzumab govitecan on days 1 and 8 of a 21-day cycle",
    schedules: [{ cycles: 6, calendarDuration: { value: 18, unit: "weeks" } }],
  }],
  sources: [
    registry("NCT04434040", "official title", ["studyLabel", "authorityKind"], "A Single Arm Phase 2 Trial of Atezolizumab With Sacituzumab Govitecan to Prevent Recurrence in Triple Negative Breast Cancer (ASPRIA)"),
    registry("NCT04434040", "inclusion criteria", ["fitness.ageMin"], "Men and women, age ≥ 18 years"),
    registry("NCT04434040", "inclusion criteria", ["fitness.ecogMax"], "ECOG Performance Status of 0 or 1"),
    registry("NCT04434040", "inclusion criteria", ["renal.minCrCl"], "Creatinine clearance ≥30 mL/min as assessed by the Cockcroft-Gault equation"),
    registry("NCT04434040", "inclusion criteria", ["diseaseGates.residualDiseaseRule"],
      "Pathologically confirmed residual invasive breast cancer, in the breast and/or lymph node(s), following neoadjuvant chemotherapy. In the absence of residual invasive disease in the breast, lymph node must contain at least 2mm of invasive disease."),
    registry("NCT04434040", "exclusion criteria", ["diseaseGates.residualDiseaseRule"], "Residual DCIS or LCIS alone without invasive cancer OR pT0N0i and pT0N1mic residual disease"),
    registry("NCT04434040", "inclusion criteria", ["biomarkerGates[0]"],
      "ER and PR negative in primary tumor pre-treatment defined as < 10% of cells expressing hormonal receptors via IHC analysis by local laboratory assessment."),
    registry("NCT04434040", "inclusion criteria", ["biomarkerGates[1]"], "HER2 negative in primary tumor pre-treatment by local pathology assessed according to current ASCO/CAP guidelines:"),
    registry("NCT04434040", "inclusion criteria", ["biomarkerGates[1]"], "In situ hybridization non-amplified (ratio of HER2 to CEP17 < 2.0 or single probe average HER2 gene copy number < 4 signals/cell), OR"),
    registry("NCT04434040", "inclusion criteria", ["biomarkerGates[1]"], "Immunohistochemistry (IHC) 0 or IHC 1+."),
    registry("NCT04434040", "inclusion criteria", ["therapyRules[0]"], "Patients must have received neoadjuvant chemotherapy prior to breast surgery."),
    registry("NCT04434040", "inclusion criteria", ["therapyRules[4]", "diseaseGates.marginRule"],
      "Patients must be within 4 months of completion of all locoregional therapy (either last surgery or last dose of radiation, whichever is later) . Definitive breast surgery must have been performed and includes lumpectomy or mastectomy with pathologically clear margins (i.e. no ink on tumor)."),
    registry("NCT04434040", "inclusion criteria", ["biomarkerGates[2]"],
      "Evidence of ctDNA in blood sample collected after completion of all local and systemic neoadjuvant therapy (preoperative chemotherapy, surgery and radiation), confirmed by central testing. Detection of any tumor specific mutations (TSMs) within the sample will be considered positive for purposes of study eligibility."),
    registry("NCT04434040", "inclusion criteria", ["therapyRules[2]"], "Prior treatment with an immune checkpoint inhibitor in the neoadjuvant setting is permitted."),
    registry("NCT04434040", "exclusion criteria", ["therapyRules[1]"], "Receipt of adjuvant chemotherapy (all chemotherapy prior to registration must have occurred in the preoperative setting)"),
    registry("NCT04434040", "exclusion criteria", ["therapyRules[3]"],
      "Prior therapy with sacituzumab govitecan, irinotecan, or any topoisomerase I-containing antibody-drug conjugates at any time for early stage disease."),
    registry("NCT04434040", "exclusion criteria", ["diseaseGates.otherCriteria[0]"], "Clinical or radiographic evidence of metastatic disease"),
    registry("NCT04434040", "exclusion criteria", ["pulmonary"],
      "History of idiopathic pulmonary fibrosis, organizing pneumonia (e.g., bronchiolitis obliterans), drug-induced pneumonitis, or idiopathic pneumonitis, or evidence of active pneumonitis on screening chest computed tomography scan. History of radiation pneumonitis in the radiation field (fibrosis) is permitted."),
    registry("NCT04434040", "arm groups", ["arms[0].regimen"], "Atezolizumab intravenously (IV) at a pre-determined dose on day 1 in a 21-day cycle"),
    registry("NCT04434040", "arm groups", ["arms[0].regimen"], "Sacituzumab govitecan: intravenously (IV) at a pre-determined dose on days 1 and 8 in a 21-day cycle"),
    registry("NCT04434040", "arm groups", ["arms[0]"], "Atezolizumab and Sacituzumab govitecan treatment will continue for 6 cycles (18 total weeks)."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// ASCENT-05, NCT05633654
// ---------------------------------------------------------------------------------------------------------------------
const ascent05: ProtocolSpecInput = {
  specId: "pilot:ascent-05", origin: "authored", nctId: "NCT05633654",
  studyLabel: "A Randomized, Open-label, Phase 3 Study of Adjuvant Sacituzumab Govitecan and Pembrolizumab Versus Treatment of Physician's Choice in Patients With Triple Negative Breast Cancer Who Have Residual Invasive Disease After Surgery and Neoadjuvant Therapy (ASCENT-05)",
  summary: "ASCENT-05. Randomized sacituzumab govitecan plus pembrolizumab vs pembrolizumab with or without capecitabine. ER and PR each at most 10%, HER2 negative. Excised residual invasive breast or nodal disease after neoadjuvant treatment. Submit both diagnostic and residual tissue. Appropriate radiation and recovery. Excludes germline BRCA mutations and prior topoisomerase I inhibitors or ADCs containing a topoisomerase inhibitor.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  cardiac: { lvefMin: 50 },
  unverified: { ageMin: "The registry minimum age is 18 years, but the inclusion text says over 18. The boundary is unresolved." },
  diseaseGates: {
    residualDiseaseRule: {
      requirement: "required", after: "neoadjuvant therapy and surgery",
      text: "Residual invasive triple negative breast cancer in the breast or lymph nodes after neoadjuvant therapy and surgery",
    },
    otherCriteria: [
      { criterion: "Adequate excision and surgical removal of all clinically evident disease in the breast and/or lymph nodes, with adequate recovery from surgery", requirement: "required" },
      { criterion: "Submission of both the pre-neoadjuvant diagnostic biopsy and the resected residual invasive disease tissue", requirement: "required" },
      { criterion: "Stage IV (metastatic) breast cancer, or any prior ipsilateral or contralateral invasive breast cancer", requirement: "excluded" },
    ],
  },
  biomarkerGates: [
    {
      marker: "ER and PR", requirement: "required-negative",
      positivityRule: { text: "Triple negative defined as ER and PR ≤ 10%", comparator: "<=", thresholdPercent: 10, classifiesAs: "negative" },
    },
    { marker: "HER2", requirement: "required-negative", assay: "Per ASCO/CAP guidelines, IHC and/or in situ hybridization" },
    { marker: "Germline BRCA mutation", requirement: "excluded" },
  ],
  therapyRules: [
    { agentOrClass: "Appropriate radiotherapy aligned with local or institutional practice, with recovery before study treatment", phase: "prior", rule: "required" },
    { agentOrClass: "Topoisomerase 1 inhibitors or antibody-drug conjugates containing a topoisomerase inhibitor", phase: "prior", rule: "excluded" },
  ],
  arms: [
    {
      key: "sg-pembrolizumab", label: "Sacituzumab govitecan-hziy (SG) + Pembrolizumab", role: "experimental",
      regimen: "SG 10 mg/kg intravenously on Days 1 and 8 and pembrolizumab 200 mg intravenously on Day 1 of 21-day cycles",
      schedules: [{ cycles: 8 }],
    },
    {
      key: "tpc", label: "Treatment of Physician's Choice (TPC): Pembrolizumab or Pembrolizumab + Capecitabine", role: "control",
      regimen: "Pembrolizumab 200 mg on Day 1 of 21-day cycles, or pembrolizumab with capecitabine 1000 mg/m^2 orally twice daily on Days 1 through 14 of 21-day cycles; the regimen is determined before randomization",
      schedules: [{ cycles: 8 }],
    },
  ],
  sources: [
    registry("NCT05633654", "official title", ["studyLabel", "authorityKind"],
      "A Randomized, Open-label, Phase 3 Study of Adjuvant Sacituzumab Govitecan and Pembrolizumab Versus Treatment of Physician's Choice in Patients With Triple Negative Breast Cancer Who Have Residual Invasive Disease After Surgery and Neoadjuvant Therapy"),
    registry("NCT05633654", "minimum age field", ["unverified.ageMin"], "18 Years"),
    registry("NCT05633654", "key inclusion criteria", ["diseaseGates.residualDiseaseRule", "unverified.ageMin"],
      "Age > 18 years, with residual invasive triple negative breast cancer (TNBC) in the breast or lymph nodes after neoadjuvant therapy and surgery:"),
    registry("NCT05633654", "key inclusion criteria", ["biomarkerGates[0]", "biomarkerGates[1]"],
      "TNBC criteria for the study is defined as estrogen receptor (ER) and progesterone receptor (PR) ≤ 10%, human epidermal growth factor receptor 2 (HER2)-negative per American Society of Clinical Oncology and College of American Pathologists (ASCO/CAP) guidelines (immunohistochemistry (IHC) and/or in situ hybridization (ISH))."),
    registry("NCT05633654", "key inclusion criteria", ["diseaseGates.otherCriteria[0]"],
      "Adequate excision and surgical removal of all clinically evident of disease in the breast and/or lymph nodes and have adequately recovered from surgery."),
    registry("NCT05633654", "key inclusion criteria", ["diseaseGates.otherCriteria[1]"],
      "Submission of both pre-neoadjuvant treatment diagnostic biopsy and resected residual invasive disease tissue."),
    registry("NCT05633654", "key inclusion criteria", ["fitness.ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0-1."),
    registry("NCT05633654", "key inclusion criteria", ["therapyRules[0]"],
      "Individuals must have received appropriate radiotherapy aligned with local/institutional practice and have recovered prior to starting study treatment."),
    registry("NCT05633654", "key exclusion criteria", ["diseaseGates.otherCriteria[2]"],
      "Stage IV (metastatic) breast cancer as well as history of any prior (ipsi- or contralateral) invasive breast cancer."),
    registry("NCT05633654", "key exclusion criteria", ["therapyRules[1]"],
      "Prior treatment with topoisomerase 1 inhibitors or antibody-drug conjugates (ADCs) containing a topoisomerase inhibitor."),
    registry("NCT05633654", "key exclusion criteria", ["biomarkerGates[2]"], "Individuals with germline breast cancer gene (BRCA) mutations."),
    registry("NCT05633654", "key exclusion criteria", ["cardiac.lvefMin"],
      "Myocardial infarction or unstable angina pectoris within 6 months of enrollment or history of serious ventricular arrhythmia (ie, ventricular tachycardia or ventricular fibrillation), high-grade atrioventricular block, or other cardiac arrhythmias or Left ventricular ejection fraction (LVEF) of < 50%"),
    registry("NCT05633654", "arm groups", ["arms[0]"],
      "Participants will receive SG 10 mg/kg intravenously on Days 1 and 8 of 21-day cycles and pembrolizumab 200 mg intravenously on Day 1 of 21-day cycles for 8 cycles."),
    registry("NCT05633654", "arm groups", ["arms[1]"], "Participants will receive one of the following TPC regimens determined prior to randomization:"),
    registry("NCT05633654", "arm groups", ["arms[1]"], "Pembrolizumab 200 mg intravenously on Day 1 of 21-day cycles for 8 cycles OR"),
    registry("NCT05633654", "arm groups", ["arms[1]"],
      "Pembrolizumab 200 mg intravenously on Day 1 of 21-day cycles and capecitabine 1000 mg/m^2 orally twice daily on Days 1 through 14 of 21-day cycles for 8 cycles."),
  ],
};

const specInputs: ProtocolSpecInput[] = [opbc, wu, z11102, dcis, b51, olympia, createX, ea1131, asp, ascent05];

/** The ten studies, each validated by `AuthoredProtocolSpecSchema` at import. */
export const protocolSpecsPilot: ProtocolSpec[] = specInputs.map(s => AuthoredProtocolSpecSchema.parse(s));

// ---------------------------------------------------------------------------------------------------------------------
// Parity with the retired protocols.ts paragraphs
// ---------------------------------------------------------------------------------------------------------------------

/** A sentence of a legacy paragraph and the spec paths that carry it. */
export type LegacyClause = { clause: string; coveredBy: string[] };
const clause = (text: string, ...coveredBy: string[]): LegacyClause => ({ clause: text, coveredBy });

/** How `protocols.ts` paragraphs are cut into the sentences below: a full stop followed by a space. */
export const splitLegacyClauses = (paragraph: string): string[] => paragraph.split(/(?<=\.)\s+(?=[A-Za-z0-9])/);

/**
 * Every sentence of every paragraph of `protocols.ts` against the spec paths that carry it. A path under `unverified.`
 * carries the sentence's claim as stated in the paragraph, flagged as not confirmed in a source.
 */
export const PILOT_LEGACY_PARITY: Readonly<Record<string, readonly LegacyClause[]>> = {
  "30182349": [
    clause("OPBC voting.", "studyLabel", "authorityKind", "consensusStatements"),
    clause("Skin preservation was opposed for inflammatory carcinoma even after complete response.", "consensusStatements[0]"),
    clause("A majority opposed it with enhancing edema without redness.", "consensusStatements[1]"),
    clause("Nodal status alone was not a bar to nipple preservation.", "consensusStatements[2]"),
    clause("Clinical nipple involvement and an R1 nipple margin were contraindications.", "consensusStatements[3]"),
    clause("No consensus on equivocal frozen atypia or excising the areola along with the nipple.", "consensusStatements[4]", "consensusStatements[6]"),
    clause("Most opposed radiation alone for a positive margin.", "consensusStatements[5]"),
  ],
  "33423119": [
    clause("Matched distance cohorts after nipple-sparing mastectomy and immediate reconstruction.", "studyLabel", "sources[0]"),
    clause("The authors conditioned their conclusion on clinical and imaging absence of nipple involvement and negative retroareolar margins.", "diseaseGates.otherCriteria[0]", "diseaseGates.otherCriteria[1]", "gateStrength"),
  ],
  "36977292": [
    clause("Z11102 as amended.", "studyLabel", "amendments[0]"),
    clause("Age at least 40, two or three biopsy-proven ipsilateral sites in up to two quadrants, at least one invasive and others invasive or DCIS.", "fitness.ageMin", "diseaseGates.histologyRequired", "diseaseGates.otherCriteria[0]"),
    clause("Largest single lesion up to 5 cm, at least 2 cm normal tissue between sites.", "diseaseGates.otherCriteria[1]", "amendments[1]", "diseaseGates.otherCriteria[2]"),
    clause("cN0–1.", "diseaseGates.stageAtEntry"),
    clause("No known BRCA mutation, current implant, contralateral disease or neoadjuvant systemic treatment.", "biomarkerGates[0]", "diseaseGates.otherCriteria[3]", "diseaseGates.otherCriteria[4]", "therapyRules[0]"),
    clause("MRI became optional.", "amendments[0]", "diseaseGates.imagingSelection[0]"),
    clause("Whole-breast irradiation with boosts to each bed.", "therapyRules[2]", "arms[0]"),
    clause("Single arm with exploratory MRI analysis.", "authorityKind", "notes.mriAnalysis"),
  ],
  "27528719": [
    clause("Joint guideline, whole-breast irradiation.", "studyLabel", "authorityKind"),
    clause("DCIS including microinvasion (no individual invasive focus over 1 mm) uses a 2 mm standard.", "diseaseGates.marginRule", "diseaseGates.histologyRequired"),
    clause("Weigh extent, remaining tissue at the close margin, residual calcifications and cosmesis for narrower negative margins.", "diseaseGates.otherCriteria[1]"),
    clause("Ink on DCIS remains positive.", "diseaseGates.otherCriteria[0]"),
    clause("For invasive carcinoma with DCIS, invasive guidance (no ink on tumor) applies also to the DCIS component.", "diseaseGates.otherCriteria[2]"),
  ],
  "40466065": [
    clause("B-51.", "studyLabel"),
    clause("Biopsy-proven cT1–3 N1 M0 to ypN0 after neoadjuvant chemotherapy.", "diseaseGates.stageAtEntry", "diseaseGates.operability", "diseaseGates.otherCriteria[0]"),
    clause("At least two sentinel nodes or axillary dissection.", "diseaseGates.otherCriteria[0]"),
    clause("Breast complete response not required.", "diseaseGates.residualDiseaseRule.requirement"),
    clause("ypN0(i+) allowed but status not collected separately.", "diseaseGates.residualDiseaseRule.allowedFindings", "notes.residualDiseaseRule"),
    clause("Omission arm received whole-breast irradiation after lumpectomy and no irradiation after mastectomy.", "arms[0].regimen", "arms[0].schedules[0]"),
  ],
  "34081848": [
    clause("OlympiA.", "studyLabel"),
    clause("Germline pathogenic or likely pathogenic BRCA1/2, HER2 negative.", "biomarkerGates[0]", "biomarkerGates[1]"),
    clause("ER or PR at least 1% counted as positive.", "biomarkerGates[2].positivityRule"),
    clause("After neoadjuvant chemotherapy, residual invasive cancer in breast or resected nodes, also CPS+EG at least 3 if hormone receptor positive.", "diseaseGates.residualDiseaseRule", "diseaseGates.otherCriteria[0]"),
    clause("At least six cycles containing anthracycline or taxane or both.", "therapyRules[1]"),
    clause("Platinum permitted.", "therapyRules[2]"),
    clause("No postoperative chemotherapy after neoadjuvant chemotherapy.", "therapyRules[3]"),
    clause("All local therapy including indicated radiation completed 2–12 weeks before trial entry.", "therapyRules[0].timeWindow"),
    clause("Olaparib vs placebo.", "arms[0]", "arms[1]"),
  ],
  "28564564": [
    clause("CREATE-X.", "studyLabel"),
    clause("Residual invasive HER2-negative disease after neoadjuvant anthracycline, taxane or both.", "biomarkerGates[0]", "diseaseGates.residualDiseaseRule", "therapyRules[0]"),
    clause("Standard postsurgical care with or without capecitabine.", "arms[0]", "arms[1]"),
  ],
  "34092112": [
    clause("EA1131.", "studyLabel"),
    clause("Stage II–III TNBC after taxane-based treatment, no preoperative platinum or capecitabine, no postoperative chemotherapy before entry.", "diseaseGates.stageAtEntry", "biomarkerGates[0]", "biomarkerGates[1]", "therapyRules[0]", "therapyRules[1]", "therapyRules[2]"),
    clause("Required a contiguous residual invasive breast focus at least 1 cm with over 20% of nucleated cells malignant, regardless of nodes.", "diseaseGates.residualDiseaseRule.minInvasiveSizeCm", "diseaseGates.residualDiseaseRule.text", "diseaseGates.residualDiseaseRule.minCellularityPercent", "diseaseGates.residualDiseaseRule.cellularityExclusive"),
    clause("Primary platinum vs capecitabine analysis in PAM50 basal disease, nonbasal exploratory.", "biomarkerGates[2]", "arms[1]", "arms[2]", "notes.analysis"),
  ],
  NCT04434040: [
    clause("ASPRIA.", "studyLabel"),
    clause("Single arm sacituzumab govitecan with atezolizumab.", "authorityKind", "arms[0]"),
    clause("Pretreatment ER and PR each below 10%, HER2 negative.", "biomarkerGates[0]", "biomarkerGates[1]"),
    clause("Residual invasion after neoadjuvant chemotherapy, if absent in breast require at least 2 mm in node, exclude pT0N1mic and pT0N0i.", "diseaseGates.residualDiseaseRule.minNodalDepositMm", "diseaseGates.residualDiseaseRule.excludedFindings"),
    clause("No ink.", "diseaseGates.marginRule"),
    clause("Within four months of last local therapy.", "therapyRules[4].timeWindow"),
    clause("Central ctDNA detection in blood collected after all local therapy including radiation.", "biomarkerGates[2]"),
    clause("Neoadjuvant checkpoint therapy permitted.", "therapyRules[2]"),
    clause("Excludes adjuvant chemotherapy, prior idiopathic or drug pneumonitis and active pneumonitis.", "therapyRules[1]", "pulmonary.priorIldPneumonitis"),
    clause("Radiation field fibrosis permitted.", "pulmonary.radiationFibrosisAllowed"),
  ],
  NCT05633654: [
    clause("ASCENT-05.", "studyLabel"),
    clause("Randomized sacituzumab govitecan plus pembrolizumab vs pembrolizumab with or without capecitabine.", "arms[0]", "arms[1]"),
    clause("ER and PR each at most 10%, HER2 negative.", "biomarkerGates[0]", "biomarkerGates[1]"),
    clause("Excised residual invasive breast or nodal disease after neoadjuvant treatment.", "diseaseGates.residualDiseaseRule", "diseaseGates.otherCriteria[0]"),
    clause("Submit both diagnostic and residual tissue.", "diseaseGates.otherCriteria[1]"),
    clause("Appropriate radiation and recovery.", "therapyRules[0]"),
    clause("Excludes germline BRCA mutations and prior topoisomerase I inhibitors or ADCs containing a topoisomerase inhibitor.", "biomarkerGates[2]", "therapyRules[1]"),
  ],
};
