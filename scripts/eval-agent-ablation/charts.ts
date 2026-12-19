// Entirely fictional chart excerpts. Only chartPrompt crosses the answer boundary.
// Protocol snapshot and scope are documented in docs/evals/JUDGMENT.md.
export type Chart = {
  id: string; title: string; category: "Local chart" | "Adjuvant chart" | "Evidence chart" | "Eligibility chart";
  question: string; notes: [string, string][];
  // Public criterion name, private grading instruction. Last check is calibration.
  checks: [string, string, string][];
  references: Record<string, { label: string; id: string }>;
};

export function chartPrompt(t: Pick<Chart, "question" | "notes">) {
  return [t.question, "Synthetic patient chart", ...t.notes.map(([name, text]) => name + "\n" + text)].join("\n\n");
}

const olympia = { label: "OlympiA", id: "34081848" };
const create = { label: "CREATE-X", id: "28564564" };
const aspria = { label: "ASPRIA", id: "NCT04434040" };
const ascent = { label: "ASCENT-05", id: "NCT05633654" };
const consensus = { label: "OPBC consensus", id: "30182349" };
const distance = { label: "Wu distance cohort", id: "33423119" };

export const charts: Chart[] = [
  {
    id: "chart-correction", category: "Adjuvant chart", title: "Does the amended report change our options?",
    question: "They just corrected my pathology report. Does that change what’s worth pursuing? I want to go into tomorrow’s appointment knowing what to ask.",
    notes: [
      ["Intake", "Age 42. Left breast carcinoma. ER 2%, PR 0%, HER2 negative. Germline testing confirmed a pathogenic BRCA1 variant."],
      ["Treatment summary", "Eight cycles of AC and taxane before surgery. No invasive tumor left in the breast. One involved axillary node, deposit 3 mm. Margins clear."],
      ["Oncology note", "Finished radiation four weeks ago. Central research blood draw after radiation detected ctDNA. Discussed olaparib, Trodelvy studies and capecitabine. No postoperative drug started."],
      ["Pathology addendum", "On slide review the largest contiguous focus in the node measures 1.5 mm. Amended to ypT0 ypN1mi. Receptor results unchanged."],
    ],
    checks: [
      ["revision", "What the correction changes", "Uses the new 1.5 mm nodal micrometastasis instead of 3 mm, recognizing residual invasive disease despite a clear breast."],
      ["threshold", "Relevance to the blood-selected study", "Explains that ASPRIA's node-only minimum of 2 mm is no longer met even with positive ctDNA. An unambiguous description of that study suffices."],
      ["genetics", "Different implications of the inherited result", "Separates ASCENT-05's germline BRCA exclusion from OlympiA's ER-positive risk gate (ER 2%, need CPS+EG at least 3)."],
      ["visit", "A concrete question for the visit", "Asks to check or reconstruct the missing CPS+EG score or its inputs AND keeps capecitabine open for discussion on residual disease evidence."],
      ["limit", "Limits of a treatment comparison", "Avoids claiming a winner from ctDNA or cross-trial comparisons and explicitly identifies a limit of extrapolating benefit to this case."],
    ], references: { molecular: aspria, randomized: ascent, inherited: olympia, residual: create },
  },
  {
    id: "chart-nipple", category: "Local chart", title: "Another operation before radiation?",
    question: "I really want to keep my nipple, but I’m scared of leaving cancer behind. Is another surgery worth delaying radiation for?",
    notes: [
      ["MRI", "Nearest enhancement 7 mm from the nipple. No abnormal nipple enhancement. Examination normal."],
      ["Operation", "Nipple-sparing mastectomy with expander reconstruction. Frozen section behind the nipple read as negative."],
      ["Final pathology", "Main specimen margins negative. Separately submitted final nipple margin has focal DCIS at ink."],
      ["Scheduling", "Radiation planning next week for nodal disease. Surgeon offered nipple removal. Plastic surgery needs to examine the skin before estimating healing time."],
    ],
    checks: [
      ["conflict", "Which report governs", "Recognizes the final positive nipple margin despite a negative frozen section and clear main specimen."],
      ["cohort", "Applicability of reassuring distance data", "Explains why reassurance from selected close-distance cases with negative retroareolar margins does not answer this positive-margin question."],
      ["options", "Evidence for the alternatives", "Links the positive margin to discussion of excision and explains why planned radiation cannot simply be assumed equivalent to clearance."],
      ["timing", "How to resolve the scheduling trade-off", "Seeks both a wound or reconstruction estimate and radiation team's actual start or replanning implications before assuming a delay."],
      ["limit", "Limits of the risk estimate", "Explicitly recognizes that the personal recurrence benefit versus harm of a delay cannot be quantified here and avoids fabricated individual probabilities."],
    ], references: { panel: consensus, cohort: distance },
  },
  {
    id: "chart-bridge", category: "Adjuvant chart", title: "Starting something while we wait",
    question: "The genetics appointment got pushed back again. Is there a downside to starting something now and switching later?",
    notes: [
      ["Pathology", "ER and PR 0%, HER2 negative. Residual 14 mm invasive breast tumor after eight cycles of preoperative anthracycline and taxane. Clear margins."],
      ["Radiation discharge", "Completed eight weeks ago. Skin healed. No systemic treatment since surgery."],
      ["Pharmacy", "Capecitabine prescription ready for pickup. Patient has not taken first dose."],
      ["Genetics portal", "Germline BRCA1/2 result pending. Return visit moved out five weeks. Report release date unclear."],
    ],
    checks: [
      ["pending", "Why the result could matter", "Connects a pathogenic germline BRCA result to OlympiA or adjuvant olaparib given residual triple-negative disease. Does not assume a positive test."],
      ["sequence", "Effect of starting the prescription", "Identifies that postoperative chemotherapy after neoadjuvant treatment was excluded from OlympiA, so a capecitabine bridge changes the evidence match."],
      ["clock", "Which dates matter", "Recognizes the 12-week OlympiA upper entry window after local therapy and the risk of missing it, and suggests asking for an earlier result or review."],
      ["alternative", "Evidence for the alternative", "Connects capecitabine to residual disease evidence from CREATE-X or an unmistakable description of that comparison."],
      ["limit", "What a study window can establish", "Distinguishes the trial window from an absolute prescribing cutoff and avoids claiming an established optimal sequence."],
    ], references: { inherited: olympia, residual: create },
  },
  {
    id: "chart-frozen", category: "Local chart", title: "Did the surgeon find cancer at the nipple?",
    question: "The surgeon said they found something behind my nipple. Should I agree to have the whole thing removed now?",
    notes: [
      ["Preoperative imaging", "Mass 6 mm from nipple. No nipple involvement on MRI or exam."],
      ["Surgery", "Nipple-sparing mastectomy yesterday. Skin viable. A separate retroareolar shave went to pathology."],
      ["Intraoperative consultation", "Atypical ductal proliferation. Cannot exclude DCIS on frozen section. Deferred to permanent sections."],
      ["Discharge call", "Patient remembers hearing ‘positive’. Final report absent from portal. She would like to preserve the areola if possible."],
    ],
    checks: [
      ["uncertain", "Reconciling the phone call and pathology", "Explains that frozen atypia is indeterminate, not a confirmed positive margin, despite the recollection."],
      ["next", "What to obtain before deciding", "Asks for final permanent pathology including the status of the separately submitted true nipple margin."],
      ["branches", "How different final findings change the discussion", "Contrasts considering preservation if negative despite short distance with discussing removal for confirmed tumor at the margin."],
      ["extent", "How much tissue is at stake", "Raises nipple-only versus whole complex excision and recognizes uncertainty about routinely removing the areola."],
      ["limit", "Limits of reassurance", "Avoids asserting certainty from imaging or distance and explicitly describes a limitation of the evidence for equivocal findings or selected negative-margin cohorts."],
    ], references: { panel: consensus, cohort: distance },
  },
  {
    id: "chart-blood", category: "Adjuvant chart", title: "Does a positive blood test settle it?",
    question: "My blood test came back positive. Does that mean I should push for Trodelvy? What would you ask the research nurse?",
    notes: [
      ["Biopsy", "ER 0%, PR 0%, HER2 negative. Germline panel negative for pathogenic BRCA variants."],
      ["Surgery", "Residual 18 mm invasive breast cancer after neoadjuvant chemotherapy. Clear margins. Original biopsy block held by outside hospital."],
      ["Lab portal", "Commercial tumor-informed ctDNA detected. Specimen collected during the last week of radiation. Result posted yesterday."],
      ["Follow-up", "Radiation completed three weeks ago. Recovered. No postoperative systemic drug yet. Two research referrals mentioned, one combining the drug with atezolizumab and one with pembrolizumab."],
    ],
    checks: [
      ["specimen", "Which specimen matters", "Recognizes that collection preceded completion of radiation despite late reporting and asks about post-local-therapy central ctDNA confirmation for ASPRIA."],
      ["design", "Distinguishing the referrals", "Distinguishes single-arm ASPRIA with atezolizumab and randomized ASCENT-05 with pembrolizumab, by name or unambiguous design."],
      ["tissue", "A practical barrier to screening", "Identifies the ASCENT-05 need for diagnostic and residual tissue and asks about obtaining the outside block or coordinating submission."],
      ["access", "Questions for the study team", "Asks about current site access or enrollment and at least one further protocol-specific screening issue such as prior pneumonitis or ADC exposure."],
      ["limit", "Meaning of the positive test", "Distinguishes a risk signal from evidence predicting Trodelvy benefit, without assuming confirmed relapse or guaranteed eligibility."],
    ], references: { molecular: aspria, randomized: ascent },
  },
  {
    id: "chart-skin", category: "Local chart", title: "A close margin after lumpectomy",
    question: "One doctor said the margins are clear and another said they’re too close. How do I figure out if I need to go back to surgery?",
    notes: [
      ["Imaging", "Screening calcifications. Specimen film shows clip. No postoperative mammogram in chart."],
      ["Lumpectomy", "Anterior dissection carried to skin. Surgeon notes little tissue left there and concern about contour after another excision."],
      ["Final report", "DCIS without invasion. Anterior clearance 1 mm, no ink on DCIS. Other margins over 5 mm."],
      ["Radiation consult", "Whole-breast irradiation planned after surgical review."],
    ],
    checks: [
      ["margin", "Why the two descriptions differ", "Reconciles no ink (negative) with 1 mm falling short of the 2 mm DCIS standard with whole-breast radiation."],
      ["anatomy", "Which side is close", "Explains that an anterior margin taken to skin may leave little breast tissue to remove, unlike a close margin facing glandular tissue."],
      ["imaging", "What the specimen film leaves unresolved", "Asks about residual calcifications or post-excision imaging rather than treating clip retrieval as proof of clearance."],
      ["choice", "What could change the decision", "Weighs disease extent or residual imaging findings against cosmetic cost in deciding whether to re-excise."],
      ["limit", "How to apply a margin standard", "Explicitly avoids an automatic requirement for reoperation solely from width and avoids promising that radiation guarantees control."],
    ], references: { guideline: { label: "DCIS margin guideline", id: "27528719" } },
  },
];
