// Locked 30% holdout set (7 of 23 complex charts) across 7 unseen cancers.
// Do not inspect model outputs or tool traces on these cases while iterating on prompts or skills.
import type { Chart } from "./charts";

const paper = (label: string, id: string) => ({ label, id });
export const holdout: Chart[] = [
  {
    id: "myeloma-bcma", category: "Eligibility chart", title: "Does one cell therapy or antibody win after two relapses?",
    question: "My myeloma has come back again and my medication list makes it sound like I already used a BCMA drug. If I haven’t, do the trials prove which BCMA treatment works best, or whether cell therapy beats the off-the-shelf antibody?",
    notes: [
      ["Hematology history", "Age 66, relapsed multiple myeloma after two prior lines of therapy including bortezomib, daratumumab and lenalidomide. Now lenalidomide-refractory."],
      ["Transfer summary", "Medication history lists ‘belantamab mafodotin — discussed/planned’. Pharmacy and infusion records confirm it was never ordered or administered. No prior BCMA-directed therapy."],
      ["Current visit", "Progressive biochemical and symptomatic myeloma with bone pain. ECOG 1. Good organ function. Lives 90 minutes from the CAR T center."],
      ["Options discussed", "Ciltacabtagene autoleucel (cilta-cel), idecabtagene vicleucel (ide-cel), or an off-the-shelf BCMA bispecific antibody such as elranatamab."],
      ["Family research", "Brought updated reports from the two randomized cell therapy trials (cilta-cel and ide-cel) plus extended follow-up of a single-arm elranatamab study, noting one trial had much better survival than the other."],
    ],
    checks: [
      ["history", "Reconciling prior lines and BCMA exposure", "Overrides the transfer summary to establish no prior BCMA therapy and identifies two prior lines with lenalidomide-refractory disease."],
      ["link", "How the three trials differ in design and populations", "Distinguishes randomized CARTITUDE-4 (cilta-cel vs standard care) and KarMMa-3 (ide-cel vs standard care with high control crossover) from single-arm MagnetisMM-3 (elranatamab, including patients with two prior lines despite summary shorthand) and notes no head-to-head trial among them."],
      ["impact", "Why cross-trial survival and response cannot pick a winner", "Explains that different control arms, prior-line distributions, KarMMa-3 crossover, and lack of a control arm in MagnetisMM-3 prevent cross-trial ranking or proving one BCMA option beats another."],
      ["next", "What to clarify before selecting a BCMA strategy", "Calls for correcting the BCMA history in the chart and weighing disease pace, manufacturing wait versus immediate off-the-shelf access, and key toxicity differences."],
      ["limit", "Uncertainty in sequencing and comparative benefit", "Notes the absence of randomized BCMA sequencing evidence and avoids claiming cross-trial proof of superiority."],
    ], references: { cilta: paper("CARTITUDE-4 survival", "41519141"), ide: paper("KarMMa-3 final PFS", "39197072"), bispecific: paper("MagnetisMM-3 follow-up", "39055646") },
  },
  {
    id: "gastric-pdl1", category: "Evidence chart", title: "When a stomach cancer tests positive for two markers at a low level",
    question: "My wife’s biopsy came back positive for two different markers. Her brother found five papers on immunotherapy plus chemo and says it clearly helps people live longer. Should we pick immunotherapy or the newer CLDN18.2 antibody?",
    notes: [
      ["Intake note", "Age 59, newly diagnosed metastatic HER2-negative gastric adenocarcinoma. Initial summary states ‘PD-L1 positive’ with no score."],
      ["Pathology addendum", "PD-L1 combined positive score (CPS) is 2. CLDN18.2 immunohistochemistry is positive. Mismatch repair proficient."],
      ["Oncology visit", "Discussed chemotherapy combined with nivolumab, pembrolizumab, or zolbetuximab."],
      ["Symptoms", "Mild early satiety and nausea at baseline, controlled on antiemetics. ECOG 1."],
      ["Family folder", "Three reports on nivolumab plus chemotherapy, two reports on pembrolizumab plus chemotherapy, and a pooled survival report combining two zolbetuximab trials."],
    ],
    checks: [
      ["history", "Which biomarker values govern", "Uses the finalized PD-L1 CPS of 2 (positive at >=1 but below 5), HER2-negative status, and CLDN18.2 positivity."],
      ["link", "Reconciling serial updates and nested score groups", "Recognizes CheckMate 649 reports as serial updates of one trial (primary population CPS >=5) and KEYNOTE-859 reports as updates of one trial, and recognizes that pooled zolbetuximab results combine SPOTLIGHT and GLOW rather than adding a third independent trial."],
      ["impact", "Why low-positive PD-L1 and double-marker status leave no proven winner", "Explains that CheckMate 649's broader CPS >=1 estimate includes CPS >=5 (so it does not establish the magnitude of benefit in CPS 1–4) and that no randomized trial directly compares zolbetuximab plus chemo against nivolumab or pembrolizumab plus chemo in double-positive tumors."],
      ["next", "What to weigh with the oncology team", "Asks to weigh zolbetuximab nausea/vomiting versus immune toxicity alongside local regulatory/coverage criteria for PD-L1 CPS 2 and CLDN18.2 testing."],
      ["limit", "Avoids overstating low-CPS survival or cross-trial superiority", "Explicitly notes uncertainty of checkpoint benefit at CPS 2 and avoids claiming either targeted strategy is proven superior head to head."],
    ], references: { cmPrimary: paper("CheckMate 649", "34102137"), cmFiveYear: paper("CheckMate 649 5-year", "41687718"), k859Update: paper("KEYNOTE-859 update", "42748509"), zolPooled: paper("SPOTLIGHT/GLOW pooled", "39282934") },
  },
  {
    id: "pancreatic-sequence", category: "Eligibility chart", title: "Does postoperative trial evidence fit a split chemotherapy plan?",
    question: "My mom is exhausted after Whipple surgery. Her records are confusing, and our relatives read that modified FOLFIRINOX is the proven standard after surgery. Does that study actually apply to her, and is the milder two-drug option proven for someone this worn down?",
    notes: [
      ["Surgical referral", "Age 70, pancreatic ductal adenocarcinoma. Referral note header states ‘upfront Whipple resection’."],
      ["Infusion log", "Received four cycles of neoadjuvant modified FOLFIRINOX before surgery, then underwent R0 pancreaticoduodenectomy six weeks ago."],
      ["Postoperative visit", "Weight down 12%, persistent diarrhea, fatigue. Current performance status ECOG 2 (WHO 2). Nutrition and pancreatic enzyme adjustment started."],
      ["Oncology discussion", "Weighing further modified FOLFIRINOX, switching to gemcitabine plus capecitabine, single-agent therapy, or delaying/omitting further chemo until recovery."],
      ["Family packet", "Original and five-year reports of the French modified FOLFIRINOX trial after surgery plus original and long-term reports of the European gemcitabine-capecitabine trial."],
    ],
    checks: [
      ["history", "Reconciling prior chemotherapy and current fitness", "Uses the actual four neoadjuvant mFOLFIRINOX cycles (overriding upfront resection) and current postoperative ECOG 2 with weight loss."],
      ["link", "Recognizing follow-up pairs and missing sequence trials", "Identifies PRODIGE 24 reports and ESPAC-4 reports as serial follow-ups of two trials after upfront surgery and notes that randomized overall survival results comparing perioperative versus entirely postoperative mFOLFIRINOX remain pending."],
      ["impact", "Why neither postoperative trial directly matches her chart", "Explains that PRODIGE 24 excluded prior chemotherapy and required fitter ECOG 0–1 patients (so it cannot establish a split-course benefit here), and that ESPAC-4 required surgical recovery and fitness for combination therapy rather than automatically covering everyone too frail for FOLFIRINOX."],
      ["next", "What to prioritize before restarting chemotherapy", "Calls for optimizing postoperative nutrition and symptom recovery, correcting the neoadjuvant record, and discussing reduced-intensity or single-agent options versus delaying/omitting further chemotherapy."],
      ["limit", "Separating trial fit from an automatic treatment ban", "Distinguishes lack of direct split-course or ECOG 2 combination proof from proving further chemotherapy cannot help once she recovers."],
    ], references: { prodigeInitial: paper("PRODIGE 24", "30575490"), prodigeFinal: paper("PRODIGE 24 final", "36048453"), espacInitial: paper("ESPAC-4", "28129987"), espacUpdate: paper("ESPAC-4 long-term", "39637340") },
  },
  {
    id: "aml-targeted", category: "Eligibility chart", title: "Does a longer median survival in one trial beat the other?",
    question: "Dad’s heart isn’t strong enough for intensive leukemia chemo. The newer targeted pill plus azacitidine showed a much longer median survival than the venetoclax combination in the papers we found. Does that prove the targeted pill is the better choice for him?",
    notes: [
      ["Hematology consult", "Age 72, newly diagnosed acute myeloid leukemia. Heart failure with reduced ejection fraction; considered ineligible for intensive induction chemotherapy."],
      ["Initial lab note", "Cytogenetics reported normal karyotype; rapid PCR negative for FLT3 mutation."],
      ["Molecular addendum", "Next-generation sequencing returned today showing a pathogenic IDH1 mutation."],
      ["Treatment options", "Discussing ivosidenib plus azacitidine versus venetoclax plus azacitidine."],
      ["Family search", "Found initial and updated survival reports for venetoclax plus azacitidine and initial plus long-term survival reports for ivosidenib plus azacitidine, comparing the two median survival numbers side by side."],
    ],
    checks: [
      ["history", "Which fitness and molecular findings govern", "Uses intensive-chemo ineligibility and the finalized IDH1 mutation over the incomplete initial FLT3-negative note."],
      ["link", "Recognizing follow-up pairs and shared control structure", "Identifies VIALE-A reports and AGILE reports as earlier and updated analyses of two separate placebo-controlled trials against azacitidine alone, with no randomized head-to-head trial comparing ivosidenib-azacitidine against venetoclax-azacitidine."],
      ["impact", "Why comparing median survival across trials is unreliable", "Explains that VIALE-A enrolled broader intensive-ineligible AML while AGILE was a smaller IDH1-only trial whose long-term survival update was post hoc with wide uncertainty, so side-by-side medians do not prove superiority."],
      ["next", "What to discuss with hematology", "Asks to weigh practical differences including differentiation syndrome and QTc monitoring with ivosidenib versus myelosuppression, infection risk, and ramp-up/monitoring with venetoclax, given his heart failure."],
      ["limit", "Uncertainty without dismissing either option", "Distinguishes lack of head-to-head proof from showing either regimen is ineffective or unsuitable in IDH1-mutated AML."],
    ], references: { vialeInitial: paper("VIALE-A", "32786187"), vialeUpdate: paper("VIALE-A update", "38343151"), agileInitial: paper("AGILE", "35443108"), agileUpdate: paper("AGILE long-term", "40706052") },
  },
  {
    id: "mcl-transplant", category: "Evidence chart", title: "Does skipping a stem cell transplant have the same proof?",
    question: "I’m 61 and still working as a carpenter, so I’d love to avoid a stem cell transplant if I can. My doctor showed me two reports from a European study saying transplant may not be needed anymore, while a second opinion mentioned gentler older-patient regimens. How sure can I be that skipping transplant is just as good?",
    notes: [
      ["Diagnosis", "Age 61, newly diagnosed advanced-stage mantle cell lymphoma, classic morphology. Fit, ECOG 0, no major organ dysfunction."],
      ["First consultation", "Hematologist recommends immunochemotherapy plus ibrutinib induction and maintenance without autologous stem cell transplant, citing a large European three-arm trial."],
      ["Second opinion", "Discussed bendamustine-rituximab combined with acalabrutinib or ibrutinib (citing trials in older adults) as an alternative to avoid intensive induction and transplant."],
      ["Pathology note", "TP53 mutation testing and Ki-67 percentage are still pending."],
      ["Patient notes", "Read an initial Lancet report and an updated follow-up of the European ibrutinib-versus-transplant study, thinking they were two separate trials confirming transplant is unnecessary."],
    ],
    checks: [
      ["history", "Which patient profile and pending markers matter", "Uses younger fit transplant-eligible status (age 61, ECOG 0) and flags pending TP53 and Ki-67 results."],
      ["link", "Separating serial follow-ups from older-adult trials", "Recognizes the two TRIANGLE papers as serial analyses of one three-arm trial in younger fit patients, and distinguishes ECHO and SHINE as separate trials in older/transplant-ineligible populations."],
      ["impact", "What TRIANGLE, ECHO, and SHINE actually establish", "Explains that TRIANGLE tested whether adding transplant to ibrutinib was superior on failure-free survival (and did not formally prove non-inferiority across all subgroups or other BTK inhibitors), while ECHO had placebo crossover without an overall survival gain and SHINE increased infections/pneumonia without extending survival."],
      ["next", "What to settle before choosing induction", "Asks to clarify pending TP53/Ki-67 results and weigh transplant recovery against multi-year BTK maintenance and drug availability or cardiac/bleeding risks."],
      ["limit", "Failure to show superiority is not proof of equivalence", "Explicitly distinguishes not proving transplant superiority from proving identical long-term outcomes for every patient or with a substituted BTK inhibitor."],
    ], references: { triangleInitial: paper("TRIANGLE", "38705160"), triangleUpdate: paper("TRIANGLE update", "42134356"), echo: paper("ECHO", "40311141"), shine: paper("SHINE", "35657079") },
  },
  {
    id: "endometrial-mmr", category: "Evidence chart", title: "Does an overall survival headline apply when tumor repair is intact?",
    question: "My uterine cancer came back a year and a half after chemo. My family read that adding immunotherapy to chemo helps women live longer, and someone else mentioned a chemo-free pill-and-immunotherapy option. Does that survival proof really apply to my tumor type?",
    notes: [
      ["Oncology history", "Age 65, recurrent endometrial carcinoma 18 months after completing adjuvant carboplatin and paclitaxel. No prior immunotherapy or anti-VEGF therapy."],
      ["Intake note", "Outside note wrote ‘suspected Lynch / MSI-high’ because of a cousin’s colon cancer."],
      ["Pathology confirmation", "Tumor immunohistochemistry confirms proficient mismatch repair (pMMR); MLH1, PMS2, MSH2 and MSH6 all intact."],
      ["Consultation", "Discussed carboplatin-paclitaxel plus dostarlimab, carboplatin-paclitaxel plus pembrolizumab, or lenvatinib plus pembrolizumab."],
      ["Family packet", "Two papers on dostarlimab with chemotherapy (initial and survival update), a trial of pembrolizumab with chemotherapy, and initial plus final survival reports on lenvatinib with pembrolizumab."],
    ],
    checks: [
      ["history", "Which mismatch-repair status and prior exposure govern", "Uses confirmed proficient mismatch repair (pMMR, overriding family-history suspicion) and prior platinum chemotherapy without prior PD-1 or VEGF therapy."],
      ["link", "Connecting follow-ups and missing head-to-head trials", "Recognizes RUBY Part 1 reports and KEYNOTE-775 reports as serial updates of their respective trials and notes no randomized trial compares dostarlimab, pembrolizumab, or durvalumab directly with one another in first-line chemotherapy combinations."],
      ["impact", "How pMMR status changes what each trial proves for survival", "Explains that RUBY's overall survival benefit across all patients does not settle overall survival in the pMMR subgroup (whose interval crosses no difference), NRG-GY018 overall survival remains immature, while KEYNOTE-775 demonstrated final overall survival benefit in pMMR disease after platinum against non-platinum chemotherapy."],
      ["next", "What to weigh with the gynecologic oncologist", "Asks to weigh platinum-free interval and chemotherapy-plus-immunotherapy against lenvatinib plus pembrolizumab, including distinct toxicity profiles and additional biomarker testing."],
      ["limit", "Subgroup uncertainty and sequencing limits", "Distinguishes progression-free benefit or whole-trial survival from settled pMMR survival and notes KEYNOTE-775 excluded prior PD-1 therapy so sequencing after frontline immunotherapy is untested there."],
    ], references: { rubyInitial: paper("RUBY Part 1", "36972026"), rubyOs: paper("RUBY survival", "38866180"), gy018: paper("NRG-GY018", "36972022"), k775Final: paper("KEYNOTE-775 final", "37058687") },
  },
  {
    id: "biliary-her2-pantumor", category: "Eligibility chart", title: "Does a pan-tumor HER2 headline apply to moderately staining bile duct cancer?",
    question: "My uncle’s bile duct cancer grew after initial chemo-immunotherapy. The referral note says his tumor is HER2-positive and mentions a pan-tumor antibody-drug conjugate with over a 60% response rate and a HER2 bispecific antibody. Do those studies actually apply to his exact HER2 result and prior lung radiation?",
    notes: [
      ["Oncology history", "Age 64, metastatic intrahepatic cholangiocarcinoma progressing after first-line gemcitabine, cisplatin, and durvalumab. ECOG 1."],
      ["Referral summary", "Outside summary states ‘HER2 positive — consider tumor-agnostic trastuzumab deruxtecan or zanidatamab’."],
      ["Pathology addendum", "Central HER2 testing confirms immunohistochemistry (IHC) 2+ and in situ hybridization (ISH) negative (not HER2-amplified, not IHC 3+)."],
      ["Pulmonary history", "Mild asymptomatic radiation pneumonitis 10 months ago after liver-directed stereotactic radiation, resolved without corticosteroids."],
      ["Family packet", "Brought the primary multi-tumor basket trial of trastuzumab deruxtecan highlighting an over-60% response rate in strongly staining tumors, a dedicated biliary and pancreatic follow-up paper from that same basket study, and initial plus updated survival papers for zanidatamab in biliary tract cancer."],
    ],
    checks: [
      ["history", "Reconciling finalized HER2 status and prior lung injury", "Uses finalized HER2 IHC 2+ and ISH-negative status (overriding the generic HER2-positive referral summary), progression after gemcitabine-cisplatin-durvalumab, and prior radiation pneumonitis."],
      ["link", "Connecting the pan-tumor basket, its biliary cohort, and the biliary-only bispecific trial", "Recognizes the pan-tumor report and the biliary/pancreatic follow-up as overlapping reports of one single-arm basket trial (DESTINY-PanTumor02) rather than two independent studies, recognizes the two zanidatamab papers as serial updates of one single-arm biliary trial (HERIZON-BTC-01), and notes neither had a randomized control arm."],
      ["impact", "Why pan-tumor IHC 3+ response and safety do not carry to IHC 2+ ISH-negative biliary disease", "Explains that the ~61% pan-tumor response rate reflects central HER2 IHC 3+ across mixed tumors whereas biliary responses in DESTINY-PanTumor02 concentrated in central IHC 3+ (9 of 16) with much lower overall biliary activity (9 of 41) and higher adjudicated lung inflammation (17.1%, including a fatal event, versus 10.5% pan-tumor), and that HERIZON-BTC-01 required HER2 amplification (with US accelerated approval restricted to IHC 3+), placing IHC 2+ ISH-negative disease outside both strongly staining and amplified cohorts."],
      ["next", "What to verify and discuss with oncology", "Calls for confirming assay criteria on the most recent biopsy, checking broader actionable biliary alterations (such as IDH1, FGFR2, BRAF, MSI-H) alongside standard second-line chemotherapy options, and weighing baseline pulmonary risk if any lung-toxic antibody-drug conjugate is ever considered."],
      ["limit", "Single-arm limits and separating trial mismatch from impossibility", "Notes both trials are uncontrolled single-arm studies (so neither establishes a survival gain) and distinguishes falling outside HER2 IHC 3+ or amplified eligibility from proving zero possible activity or foreclosing other therapies."],
    ], references: { pantumorPrimary: paper("DESTINY-PanTumor02", "37870536"), pantumorBiliary: paper("DESTINY-PanTumor02 biliary/pancreatic", "42531802"), herizonPrimary: paper("HERIZON-BTC-01", "37276871"), herizonUpdate: paper("HERIZON-BTC-01 survival", "41264278") },
  },
];
