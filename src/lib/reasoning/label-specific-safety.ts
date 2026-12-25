import type { SafetyAlert } from "./patient-safety";
import { topicalDrugs } from "./safety-fitness";
import {
  compare, LABEL_SPECIFIC_SAFETY_RULES as templates, type LabelSpecificSafetyRule as TemplateRule, type SafetyCondition,
} from "./safety-rules-compiled";
import type { AtomicValues } from "./situation";

type LabelRule = {
  gate: string;
  drugs: readonly string[];
  severity: "contraindicated" | "hold" | "warning";
  anyOf: Extract<SafetyCondition, { kind: "any-of" }>["conditions"];
  detail: string;
  basis: string;
  /** With another drug the option may give in its place, only a warning. */
  replaceable?: boolean;
};

// Arterial thromboembolic / occlusive event conditions (DailyMed SPLs read 2026-12-24).
const SIX_MONTHS_DAYS = 180;
const TWELVE_MONTHS_DAYS = 365;
const recentAte6m = [
  { atom: "daysSinceArterialEvent", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceStroke", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "arterialEventHistory", values: ["recent"] },
] as const;
const anyAteHistory = [
  { atom: "daysSinceArterialEvent", comparator: ">=", cutoff: 0, unit: "days" },
  { atom: "daysSinceStroke", comparator: ">=", cutoff: 0, unit: "days" },
  { atom: "daysSinceMyocardialInfarction", comparator: ">=", cutoff: 0, unit: "days" },
  { atom: "arterialEventHistory", values: ["recent", "history-of-arterial-event"] },
] as const;
const remoteAteHistory = [
  { atom: "daysSinceArterialEvent", comparator: ">=", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceStroke", comparator: ">=", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceMyocardialInfarction", comparator: ">=", cutoff: SIX_MONTHS_DAYS, unit: "days" },
  { atom: "arterialEventHistory", values: ["history-of-arterial-event"] },
] as const;
const recentAte12m = [
  { atom: "daysSinceArterialEvent", comparator: "<", cutoff: TWELVE_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceStroke", comparator: "<", cutoff: TWELVE_MONTHS_DAYS, unit: "days" },
  { atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: TWELVE_MONTHS_DAYS, unit: "days" },
  { atom: "arterialEventHistory", values: ["recent"] },
] as const;

const holds = [
  {
    gate: "capivasertib-hyperglycaemia", drugs: ["capivasertib"], severity: "hold",
    anyOf: [{ atom: "fastingGlucoseMgDl", comparator: ">", cutoff: 160, unit: "mg/dL" }],
    detail: "Hold capivasertib until fasting glucose falls to 160 mg/dL or below. Review severity and time to recovery before restarting.",
    basis: "Truqap, section 2.5 (DailyMed setid d698c106-2322-401e-b738-cbd83c843ecf).",
  },
  {
    gate: "ponatinib-thrombocytopenia", drugs: ["ponatinib"], severity: "hold",
    anyOf: [{ atom: "platelets", comparator: "<", cutoff: 50_000, unit: "/µL" }],
    detail: "Interrupt ponatinib for platelets below 50,000/µL. Restart requires platelets of at least 75,000/µL and an absolute neutrophil count of at least 1,500/µL.",
    basis: "Iclusig, sections 2.2 and 5.13 (DailyMed setid 16d804b6-4957-43ee-b18c-3b36ec37c5ac).",
  },
  {
    gate: "sunitinib-proteinuria", drugs: ["sunitinib"], severity: "hold",
    anyOf: [{ atom: "urineProteinG24h", comparator: ">=", cutoff: 3, unit: "g/24 h" }],
    detail: "Withhold sunitinib for urine protein of 3 g or more in 24 hours. Discontinue for nephrotic syndrome or if this recurs despite dose reductions.",
    basis: "Sutent, section 5.8 (DailyMed setid 43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c).",
  },
  {
    gate: "trametinib-dabrafenib-pyrexia", drugs: ["dabrafenib", "trametinib"], severity: "hold",
    anyOf: [{ atom: "temperatureF", comparator: ">=", cutoff: 100.4, unit: "°F" }],
    detail: "At a temperature of 100.4°F or higher, hold trametinib or dabrafenib if used alone. Hold both drugs if used together. Check for infection.",
    basis: "Mekinist, section 5.8 (DailyMed setid 0002ad27-779d-42ab-83b5-bc65453412a1). Tafinlar, section 5.6 (DailyMed setid fee1e6b1-e1a5-4254-9f2e-a70e0f8dbdea).",
  },
  {
    gate: "alectinib-cpk", drugs: ["alectinib"], severity: "hold",
    anyOf: [{ atom: "cpkTimesUln", comparator: ">", cutoff: 5, unit: "× ULN" }],
    detail: "Hold alectinib for “CPK elevation greater than 5 times ULN”.",
    basis: "ALECENSA, section 2.4, Table 3 (DailyMed setid 42c49deb-713b-427a-9670-08af08adcffb).",
  },
  {
    gate: "talazoparib-hemoglobin", drugs: ["talazoparib"], severity: "hold",
    anyOf: [{ atom: "hemoglobinGdl", comparator: "<", cutoff: 8, unit: "g/dL" }],
    detail: "Hold talazoparib for “Hemoglobin <8 g/dL” until haemoglobin reaches at least 9 g/dL.",
    basis: "TALZENNA, section 2.5, Table 3 (DailyMed setid f2423edd-6d24-495c-aec1-c2f457f08d9a).",
  },
  {
    gate: "imatinib-transaminases", drugs: ["imatinib"], severity: "hold",
    anyOf: [
      { atom: "altTimesUln", comparator: ">", cutoff: 5, unit: "× IULN" },
      { atom: "astTimesUln", comparator: ">", cutoff: 5, unit: "× IULN" },
    ],
    detail: "Hold imatinib for “liver transaminases greater than 5 times the IULN”.",
    basis: "GLEEVEC, section 2.13 (DailyMed setid 211ef2da-2868-4a77-8055-1cb2cd78e24b).",
  },
  {
    gate: "asciminib-pancreatic-enzymes", drugs: ["asciminib"], severity: "hold",
    anyOf: [
      { atom: "lipaseTimesUln", comparator: ">", cutoff: 2, unit: "× ULN" },
      { atom: "amylaseTimesUln", comparator: ">", cutoff: 2, unit: "× ULN" },
    ],
    detail: "For asymptomatic amylase or lipase above 2 x ULN on asciminib, “Withhold SCEMBLIX until resolved to less than 1.5 x ULN.” With abdominal symptoms, evaluate for pancreatitis.",
    basis: "SCEMBLIX, sections 2.4 (Table 2) and 5.2 (DailyMed setid e33001e7-3650-42b1-ae56-cddb5c43aa2b).",
  },
  // Arterial occlusive and arterial thromboembolic event rules (DailyMed US prescribing information read 2026-12-24).
  {
    gate: "ponatinib-arterial-occlusive-event", drugs: ["ponatinib"], severity: "hold",
    anyOf: anyAteHistory,
    detail: "Hold ponatinib pending vascular and cardiology benefit-risk review after any recent or prior arterial occlusive event (stroke, myocardial infarction, or peripheral arterial occlusion).",
    basis: "Iclusig, boxed warning and section 5.1 (DailyMed setid 16d804b6-4957-43ee-b18c-3b36ec37c5ac, effective 2026-08-14, read 2026-12-24): \"Arterial occlusive events (AOEs), including fatalities, have occurred in ICLUSIG-treated patients. AOEs included fatal myocardial infarction, stroke, stenosis of large arterial vessels of the brain, severe peripheral vascular disease, and the need for urgent revascularization procedures.\" PhALLCON excluded clinically significant or active cardiovascular disease within 6 months prior to the first dose, OPTIC excluded any history of myocardial infarction or peripheral vascular infarction, PACE excluded MI within 3 months, and in PACE \"AOEs were more frequent with increasing age [see Use in Specific Populations (8.5)] and in patients with history of ischemia, hypertension, diabetes, or hypercholesterolemia.\" \"Consider whether the benefits of ICLUSIG are expected to exceed the risks.\"",
  },
  {
    gate: "danazol-thromboembolic-history", drugs: ["danazol"], severity: "contraindicated",
    anyOf: anyAteHistory,
    detail: "Danazol is contraindicated in patients with active thrombosis or thromboembolic disease or a history of such events.",
    basis: "Danazol capsules, Contraindications (DailyMed setid 55ad6325-16f6-4f0c-a1dc-734847052d0b, effective 2026-12-09, read 2026-12-24): \"Danazol capsules should not be administered to patients with: ... Active thrombosis or thromboembolic disease and history of such events.\"",
  },
  {
    gate: "ropeginterferon-recent-arterial-event", drugs: ["ropeginterferon-alfa-2b"], severity: "hold",
    anyOf: recentAte6m,
    detail: "Hold ropeginterferon alfa-2b after a recent stroke or myocardial infarction (OnCo 180-day screening window); the label advises avoiding use.",
    basis: "BESREMi, section 5.3 (DailyMed setid 9583405d-53a0-49dc-88eb-5e6384ebabcb, effective 2026-08-25, read 2026-12-24): \"Avoid use of BESREMi in patients with severe or unstable cardiovascular disease (e.g., uncontrolled hypertension, congestive heart failure (≥ NYHA class 2), serious cardiac arrhythmia, significant coronary artery stenosis, unstable angina) or recent stroke or myocardial infarction.\" OnCo uses a 180-day screening window for \"recent\".",
  },
  {
    gate: "ropeginterferon-arterial-history", drugs: ["ropeginterferon-alfa-2b"], severity: "warning",
    anyOf: remoteAteHistory,
    detail: "Closely monitor for cardiovascular toxicity and thrombotic events during ropeginterferon alfa-2b therapy in patients with a history of cardiovascular disorders or thrombotic events.",
    basis: "BESREMi, section 5.3 (DailyMed setid 9583405d-53a0-49dc-88eb-5e6384ebabcb, effective 2026-08-25, read 2026-12-24): \"Patients with a history of cardiovascular disorders and/or thrombotic events should be closely monitored for cardiovascular toxicity and/or thrombotic events during BESREMi therapy.\"",
  },
  {
    gate: "ribociclib-recent-mi", drugs: ["ribociclib"], severity: "hold",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Hold ribociclib after a recent myocardial infarction (OnCo 180-day screening window); the label advises avoiding use because of Torsades de Pointes risk.",
    basis: "Kisqali, section 5.3 (DailyMed setid aaeaef94-f3f5-4367-8ea2-b181d7be2da8, effective 2026-07-01, read 2026-12-24): \"Avoid KISQALI in patients who are at significant risk of developing Torsades de Pointes (TdP), including those with: congenital long QT syndrome; uncontrolled or significant cardiac disease, recent myocardial infarction, heart failure, unstable angina, bradyarrhythmias, uncontrolled hypertension, high degree atrioventricular block, severe aortic stenosis, or uncontrolled hypothyroidism\". OnCo uses a 180-day screening window for \"recent\".",
  },
  {
    gate: "quizartinib-recent-mi", drugs: ["quizartinib"], severity: "hold",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Hold quizartinib after a recent myocardial infarction (OnCo 180-day screening window); the label advises avoiding use because of torsades de pointes risk.",
    basis: "Vanflyta, section 5.1 (DailyMed setid 29cdbcfe-497d-4e78-bb7b-2d4acafe8e86, effective 2026-04-16, read 2026-12-24): \"Therefore, avoid use in patients who are at significant risk of developing torsades de pointes, including uncontrolled or significant cardiac disease, recent myocardial infarction, heart failure, unstable angina, bradyarrhythmias, tachyarrhythmias, uncontrolled hypertension, high-degree atrioventricular block, severe aortic stenosis, or uncontrolled hypothyroidism.\" OnCo uses a 180-day screening window for \"recent\".",
  },
  {
    gate: "selpercatinib-recent-mi", drugs: ["selpercatinib"], severity: "hold",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Hold selpercatinib pending cardiology review after a recent myocardial infarction (OnCo 180-day screening window); selpercatinib has not been studied in this setting.",
    basis: "Retevmo, section 5.4 (DailyMed setid 7fa848ba-a59c-4144-9f52-64d090f4d828, effective 2026-11-16, read 2026-12-24): \"RETEVMO has not been studied in patients with clinically significant active cardiovascular disease or recent myocardial infarction.\" OnCo uses a 180-day screening window for \"recent\".",
  },
  {
    gate: "nilotinib-arterial-occlusive-event", drugs: ["nilotinib"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Evaluate cardiovascular status and actively manage cardiovascular risk factors before and during nilotinib therapy in patients with a history of arterial vascular occlusive events.",
    basis: "Tasigna, section 5.4 (DailyMed setid 6093952a-5248-45cb-ad17-33716a411146, effective 2026-12-03, read 2026-12-24): \"Cardiovascular events, including arterial vascular occlusive events, were reported in a randomized, clinical trial in newly diagnosed CML patients and observed in the postmarketing reports of patients receiving Tasigna therapy [see Adverse Reactions (6.1)].\" (9% and 15% vs 3.2% with imatinib, including ischemic heart disease, peripheral arterial occlusive disease, and ischemic cerebrovascular events). \"The cardiovascular status of patients should be evaluated and cardiovascular risk factors should be monitored and actively managed during Tasigna therapy according to standard guidelines [see Dosage and Administration (2.4)].\"",
  },
  {
    gate: "lenvatinib-recent-arterial-event", drugs: ["lenvatinib"], severity: "hold",
    anyOf: recentAte6m,
    detail: "Hold lenvatinib after an arterial thromboembolic event within the previous 6 months; lenvatinib has not been studied in this setting.",
    basis: "Lenvima, section 5.3 (DailyMed setid f4bedd21-efde-44c6-9d9c-b48b78d7ed1e, effective 2026-10-14, read 2026-12-24): \"The safety of resuming LENVIMA after an arterial thromboembolic event has not been established and LENVIMA has not been studied in patients who have had an arterial thromboembolic event within the previous 6 months.\"",
  },
  {
    gate: "axitinib-recent-arterial-event", drugs: ["axitinib"], severity: "hold",
    anyOf: recentAte12m,
    detail: "Hold axitinib after an arterial thromboembolic event within the previous 12 months; axitinib has not been studied in this setting.",
    basis: "Inlyta, section 5.2 (DailyMed setid 84137882-e000-47da-bd5b-fa76ab3c76f9, effective 2025-02-19, read 2026-12-24): \"In clinical trials, arterial thromboembolic events have been reported, including deaths.\" \"INLYTA has not been studied in patients who had an arterial thromboembolic event within the previous 12 months.\"",
  },
  {
    gate: "pazopanib-recent-arterial-event", drugs: ["pazopanib"], severity: "hold",
    anyOf: recentAte6m,
    detail: "Hold pazopanib after an arterial thromboembolic event within the previous 6 months; pazopanib has not been studied in this setting.",
    basis: "Votrient, section 5.5 (DailyMed setid eeaaaf38-fb86-4d9f-a19d-0f61daac2fd7, effective 2026-11-20, read 2026-12-24): \"In the RCC trials, fatal arterial thromboembolic events occurred in 0.3% of 586 patients.\" \"VOTRIENT has not been studied in patients who have had an arterial thromboembolic event within the previous 6 months.\"",
  },
  {
    gate: "fruquintinib-recent-arterial-event", drugs: ["fruquintinib"], severity: "hold",
    anyOf: recentAte6m,
    detail: "Hold fruquintinib pending cardiovascular benefit-risk review after a thromboembolic event within the prior 6 months.",
    basis: "Fruzaqla, section 5.10 (DailyMed setid 186d786e-dc8a-45f2-b5e1-01ac0201879f, effective 2026-07-31, read 2026-12-24): \"FRUZAQLA studies excluded patients with clinically significant cardiovascular disease, uncontrolled hypertension, or with thromboembolic events within the prior 6 months. Initiation of FRUZAQLA in patients with a recent history of thromboembolic events should be carefully considered.\"",
  },
  {
    gate: "sunitinib-recent-arterial-event", drugs: ["sunitinib"], severity: "hold",
    anyOf: recentAte12m,
    detail: "Hold sunitinib pending cardiovascular review after a myocardial infarction, stroke, or transient ischemic attack within the prior 12 months.",
    basis: "Sutent, section 5.2 (DailyMed setid 43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c, effective 2026-02-20, read 2026-12-24): \"Patients who presented with cardiac events within 12 months prior to SUTENT administration, such as myocardial infarction (including severe/unstable angina), coronary/peripheral artery bypass graft, symptomatic CHF, cerebrovascular accident or transient ischemic attack, or pulmonary embolism were excluded from SUTENT clinical studies.\"",
  },
  {
    gate: "apalutamide-recent-arterial-event", drugs: ["apalutamide"], severity: "hold",
    anyOf: recentAte6m,
    detail: "Hold apalutamide pending cardiovascular and cerebrovascular review after a stroke, transient ischemic attack, or myocardial infarction within the prior 6 months.",
    basis: "Erleada, section 5.1 (DailyMed setid d1cda4f7-cb33-46ea-b9ac-431f6452b1a5, effective 2026-07-02, read 2026-12-24): \"Cerebrovascular and ischemic cardiovascular events, including events leading to death, occurred in patients receiving ERLEADA.\" \"Patients with history of unstable angina, myocardial infarction, congestive heart failure, stroke, or transient ischemic attack within six months of randomization were excluded from the SPARTAN and TITAN studies.\"",
  },
  {
    gate: "bevacizumab-arterial-event", drugs: ["bevacizumab", "bevacizumab-glioma"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Review vascular benefit-risk before starting bevacizumab in a patient with a history of arterial thromboembolism (stroke, transient ischemic attack, or myocardial infarction).",
    basis: "Avastin, section 5.4 (DailyMed setid 939b5d1f-9fb2-4499-80ef-0607aa6b114e, effective 2026-10-06, read 2026-12-24): \"Serious, sometimes fatal, arterial thromboembolic events (ATE) including cerebral infarction, transient ischemic attacks, myocardial infarction, and angina, occurred at a higher incidence in patients receiving Avastin compared to patients receiving chemotherapy.\" \"The risk of developing ATE was increased in patients with a history of arterial thromboembolism, diabetes, or >65 years [see Use in Specific Populations (8.5)].\"",
  },
  {
    gate: "ramucirumab-recent-arterial-event", drugs: ["ramucirumab"], severity: "warning",
    anyOf: recentAte6m,
    detail: "Review vascular benefit-risk before starting ramucirumab after a recent arterial thromboembolic event (OnCo 180-day screening window).",
    basis: "Cyramza, section 5.4 (DailyMed setid c6080942-dee6-423e-b688-1272c2ae90d4, effective 2026-06-09, read 2026-12-24): \"Serious, sometimes fatal, arterial thromboembolic events (ATEs), including myocardial infarction, cardiac arrest, cerebrovascular accident, and cerebral ischemia, occurred across clinical trials.\" \"Permanently discontinue CYRAMZA in patients who experience an ATE [see Dosage and Administration (2.6)].\" The label sets no pre-treatment window; OnCo applies a 180-day screening window.",
  },
  {
    gate: "cabozantinib-recent-arterial-event", drugs: ["cabozantinib"], severity: "warning",
    anyOf: recentAte6m,
    detail: "Review vascular benefit-risk before starting cabozantinib after a recent arterial thromboembolic event (OnCo 180-day screening window).",
    basis: "Cabometyx, section 5.3 (DailyMed setid 3850cce2-6137-42e5-a792-d318c4a4b3b5, effective 2026-11-30, read 2026-12-24): \"CABOMETYX can cause arterial or venous thromboembolic events.\" \"Fatal thromboembolic events occurred in CABOMETYX-treated patients [see Adverse Reactions (6.1)].\" \"Discontinue CABOMETYX in patients who develop an acute myocardial infarction or serious arterial or venous thromboembolic events that require medical intervention [see Dosage and Administration (2.3)].\" The label sets no pre-treatment window; OnCo applies a 180-day screening window.",
  },
  {
    gate: "vandetanib-cerebrovascular-event", drugs: ["vandetanib"], severity: "hold",
    anyOf: [{ atom: "daysSinceStroke", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Hold vandetanib pending cerebrovascular review after a recent ischemic stroke or cerebrovascular event (OnCo 180-day screening window).",
    basis: "Caprelsa, section 5.4 (DailyMed setid e5721cb8-4185-47b9-bbb3-1c587e558a03, effective 2026-10-30, read 2026-12-24): \"Ischemic cerebrovascular events, including fatalities, occurred in patients treated with CAPRELSA.\" \"The safety of resumption of CAPRELSA therapy after resolution of an ischemic cerebrovascular event has not been studied. Discontinue CAPRELSA in patients who experience a severe ischemic cerebrovascular event.\" The label sets no pre-treatment window; OnCo applies a 180-day screening window.",
  },
  {
    gate: "sorafenib-recent-mi", drugs: ["sorafenib"], severity: "hold",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Hold sorafenib pending cardiology review after a recent myocardial infarction (OnCo 180-day screening window).",
    basis: "Nexavar, section 5.1 (DailyMed setid b50667e4-5ebc-4968-a646-d605058dbef0, effective 2023-08-28, read 2026-12-24): \"Patients with unstable coronary artery disease or recent myocardial infarction were excluded from this study.\" \"Consider temporary or permanent discontinuation of NEXAVAR in patients who develop cardiovascular events [see Dosage and Administration (2.2)].\" OnCo uses a 180-day screening window for \"recent\".",
  },
  {
    gate: "regorafenib-cardiac-ischemia", drugs: ["regorafenib"], severity: "warning",
    anyOf: [{ atom: "daysSinceMyocardialInfarction", comparator: "<", cutoff: SIX_MONTHS_DAYS, unit: "days" }],
    detail: "Review cardiac risk before starting regorafenib after a recent myocardial infarction (OnCo 180-day screening window) and monitor for cardiac ischemia.",
    basis: "Stivarga, section 5.7 (DailyMed setid 824f19c9-0546-4a8a-8d8f-c4055c04f7c7, effective 2026-02-09, read 2026-12-24): \"STIVARGA increased the incidence of myocardial ischemia and infarction (0.9% vs 0.2%) in randomized placebo-controlled trials [see Adverse Reactions (6.1)].\" \"Withhold STIVARGA in patients who develop new or acute onset cardiac ischemia or infarction.\" The label sets no pre-treatment window; OnCo applies a 180-day screening window.",
  },
  {
    gate: "lenalidomide-arterial-thromboembolism", drugs: ["lenalidomide"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Lenalidomide carries a boxed warning for venous and arterial thromboembolism (myocardial infarction and stroke); review antithrombotic prophylaxis and cardiovascular risk factors before starting.",
    basis: "Revlimid, boxed warning and section 5.4 (DailyMed setid 5fa97bf5-28a2-48f1-8955-f56012d296be, effective 2023-03-24, read 2026-12-24): \"Venous thromboembolic events (VTE [DVT and PE]) and arterial thromboembolic events (ATE, myocardial infarction and stroke) are increased in patients treated with REVLIMID.\" \"Patients with known risk factors, including prior thrombosis, may be at greater risk and actions should be taken to try to minimize all modifiable factors (e.g. hyperlipidemia, hypertension, smoking).\" \"Thromboprophylaxis is recommended.\"",
  },
  {
    gate: "pomalidomide-arterial-thromboembolism", drugs: ["pomalidomide"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Pomalidomide carries a boxed warning for venous and arterial thromboembolism (myocardial infarction and stroke); review antithrombotic prophylaxis and cardiovascular risk factors before starting.",
    basis: "Pomalyst, boxed warning and section 5.3 (DailyMed setid 2b25ef01-5c9e-11e1-b86c-0800200c9a66, effective 2025-02-26, read 2026-12-24): \"Deep venous thrombosis (DVT), pulmonary embolism (PE), myocardial infarction, and stroke occur in patients with multiple myeloma treated with POMALYST. Antithrombotic prophylaxis is recommended (5.3).\" \"Patients with known risk factors, including prior thrombosis, may be at greater risk, and actions should be taken to try to minimize all modifiable factors (e.g., hyperlipidemia, hypertension, smoking).\"",
  },
  {
    gate: "tamoxifen-thromboembolic-event", drugs: ["tamoxifen"], severity: "warning",
    anyOf: [
      { atom: "daysSinceStroke", comparator: ">=", cutoff: 0, unit: "days" },
      { atom: "daysSinceArterialEvent", comparator: ">=", cutoff: 0, unit: "days" },
      { atom: "arterialEventHistory", values: ["recent", "history-of-arterial-event"] },
    ],
    detail: "Tamoxifen carries a boxed warning for stroke and pulmonary embolism; carefully weigh risks and benefits in patients with a history of thromboembolic events (confirm event type if untyped).",
    basis: "Soltamox, boxed warning and section 5.2 (DailyMed setid 1e6ff055-590c-41e6-9530-1fdf04cdbd02, effective 2021-11-29, read 2026-12-24): \"Serious and life-threatening events from the use of SOLTAMOX include uterine malignancies, stroke, and pulmonary embolism [see Warnings and Precautions (5.1, 5.2)].\" and \"For treatment of breast cancer, carefully consider the risks and benefits of tamoxifen in women with a history of thromboembolic events.\"",
  },
  {
    gate: "asciminib-cardiovascular-risk", drugs: ["asciminib"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Monitor for cardiovascular signs and symptoms when starting asciminib in a patient with a history of arterial or cardiovascular disease, and optimize cardiovascular risk factors.",
    basis: "Scemblix, section 5.5 (DailyMed setid e33001e7-3650-42b1-ae56-cddb5c43aa2b, effective 2026-09-22, read 2026-12-24): \"Cardiovascular toxicity (including ischemic cardiac and CNS conditions, arterial thrombotic and embolic conditions) and cardiac failure occurred in 65 (12%) and in 13 (2.3%) of 556 patients receiving SCEMBLIX, respectively [see Adverse Reactions (6.1)].\" \"In the majority of patients, cardiovascular toxicity occurred in patients with preexisting cardiovascular conditions or risk factors, and/or prior exposure to multiple TKIs.\" \"Monitor patients with history of cardiovascular risk factors for cardiovascular signs and symptoms.\"",
  },
  {
    gate: "bosutinib-cardiovascular-risk", drugs: ["bosutinib"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Monitor for signs and symptoms of cardiac ischemia and cardiac failure when starting bosutinib in a patient with vascular disorders or prior arterial events.",
    basis: "Bosulif, section 5.4 (DailyMed setid d5929f91-6496-4c0e-97e8-0bd524e15763, effective 2026-05-28, read 2026-12-24): \"BOSULIF can cause cardiovascular toxicity including cardiac failure, left ventricular dysfunction, and cardiac ischemic events.\" \"Cardiac ischemic events occurred in both previously treated patients and in patients with newly diagnosed CML and were more common in patients with coronary artery disease risk factors, including history of diabetes, body mass index greater than 30, hypertension, and vascular disorders.\" \"Monitor patients for signs and symptoms consistent with cardiac failure and cardiac ischemia and treat as clinically indicated.\"",
  },
  {
    gate: "dasatinib-cardiovascular-risk", drugs: ["dasatinib"], severity: "warning",
    anyOf: anyAteHistory,
    detail: "Monitor for signs and symptoms of cardiac dysfunction and ischemic events when starting dasatinib in a patient with prior arterial or cardiovascular events.",
    basis: "Sprycel, section 5.4 (DailyMed setid 4764f37b-c9e6-4ede-bcc2-8a03b7c521df, effective 2026-10-16, read 2026-12-24): \"SPRYCEL can cause cardiac dysfunction [see Adverse Reactions (6.1)].\" In the 5-year newly diagnosed CML trial, \"cardiac ischemic events (3.9% dasatinib vs 1.6% imatinib)\" and \"2 (0.8%) transient ischemic attacks occurred with dasatinib.\" \"Monitor patients for signs or symptoms consistent with cardiac dysfunction and treat appropriately.\"",
  },
] as const satisfies readonly LabelRule[];

export type LabelSpecificSafetyRule = TemplateRule | typeof holds[number];
// The compiler types its input as the literal dictionary rows, but accepts any
// structurally valid label rule. Keep the dictionary stable and send new rows as deltas.
export const LABEL_SPECIFIC_SAFETY_RULES = [...templates, ...holds] as readonly LabelSpecificSafetyRule[] & readonly TemplateRule[];

type Condition = LabelSpecificSafetyRule["anyOf"][number];
export type LabelSpecificGateId = LabelSpecificSafetyRule["gate"];
export type LabelSpecificDimension = Condition["atom"];
export type LabelSpecificSafetyAlert = Omit<SafetyAlert, "gate" | "dimension"> & {
  gate: LabelSpecificGateId;
  dimension: LabelSpecificDimension;
};

type Facts = Readonly<Record<string, string | readonly string[] | undefined>>;

function matchingValues(condition: Condition, atoms: AtomicValues, situation: Facts): readonly string[] | undefined {
  const value = atoms[condition.atom];
  if ("values" in condition) {
    const stated = value ?? situation[condition.atom];
    if (stated === undefined || typeof stated === "number") return;
    const values = typeof stated === "string" ? [stated] : stated;
    if (values.length && values.every(v => condition.values.some(x => x === v))) return values;
    return;
  }
  // Zero days is a real observation. Never turn a blank field into day zero.
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return;
  if (compare(n, condition.comparator, condition.cutoff)) return [String(n)];
}

type Drugs = readonly string[] | readonly (readonly string[])[];
function singleRegimen(drugs: Drugs): drugs is readonly string[] {
  return typeof drugs[0] === "string";
}

/** Pass expanded drug ids for a single regimen, or safetyRegimens(o)
 * (safetyRegimensLite in the browser) to preserve alternatives. A drug that
 * can be omitted prompts a warning about that regimen only. */
export function labelSpecificSafetyAlerts(
  optionId: string, drugs: Drugs, atoms: AtomicValues = {}, situation: Facts = {},
  rules: readonly LabelSpecificSafetyRule[] = LABEL_SPECIFIC_SAFETY_RULES, alternatives: readonly (readonly string[])[] = [],
): LabelSpecificSafetyAlert[] {
  const regimens = singleRegimen(drugs) ? [drugs] : drugs;
  const topical = topicalDrugs({ id: optionId });
  const alerts: LabelSpecificSafetyAlert[] = [];
  for (const rule of rules) {
    for (const condition of rule.anyOf) {
      const values = matchingValues(condition, atoms, situation);
      if (!values) continue;
      const found = rule.drugs.filter(d => !topical.includes(d) && regimens.some(r => r.includes(d)));
      if (!found.length) break;
      const mandatory = regimens.every(r => found.some(d => r.includes(d)));
      const swap = "replaceable" in rule && rule.replaceable
        ? [...new Set(alternatives.filter(group => found.every(d => group.includes(d))).flat())].filter(d => !found.some(x => x === d)) : [];
      const check = rule.gate === "qtc-conflict" ? `Hold ${found.join(", ")}. ${rule.detail}` : rule.detail;
      const detail = (mandatory ? check : `Only some regimens include this drug. ${check}`)
        + (swap.length ? ` The option also allows ${swap.join(" or ")} in place of ${found.join(", ")}.` : "");
      alerts.push({
        option: optionId, gate: rule.gate, kind: "contraindication", severity: mandatory && !swap.length ? rule.severity : "warning",
        dimension: condition.atom, values, drugs: found, deferredToModel: false, detail, basis: `${detail} ${rule.basis}`,
      });
      break;
    }
  }
  return alerts;
}
