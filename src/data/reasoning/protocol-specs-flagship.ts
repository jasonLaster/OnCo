import {
  AuthoredProtocolSpecSchema, type ProtocolSpec, type ProtocolSpecInput, type ProtocolSource,
} from "@/lib/reasoning/protocol-spec";
import { DecisionGateSchema, type DecisionGate } from "@/lib/reasoning/decision-gate";

/**
 * FLAGSHIP BACKFILL (schema v3, Wave 3C): the protocol and label records that the paired before/after ablation showed
 * missing for two flagship cases, encoded as `ProtocolSpec`s beside, not inside, the ten-study pilot (the pilot's test
 * pins its ten studies and the legacy paragraphs they replace).
 *
 *  - `seizure` (core-24): the graph held no label text for enzalutamide seizure, so the agent answered from memory. The
 *    XTANDI label and the ARCHES entry criteria are here.
 *  - `adjuvant-io-rechallenge` (complex): the graph held the translation claims but not what the sources set as entry
 *    bars and phases. The pembrolizumab label's hepatitis rows, and the KEYNOTE-522, GeparDouze and GeparNuevo registry
 *    records (phases as the registry lists them, the neoadjuvant-only design of GeparNuevo), are here.
 *
 * SOURCES. Every quotation was matched on 21 December 2026 against the raw text retrieved that day: the DailyMed SPL
 * (XTANDI set b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf, version 24, effective 2026-07-28; KEYTRUDA set
 * 9333c79b-d487-4538-a9f0-71b91a02b287, version 229, effective 2026-10-16) and the ClinicalTrials.gov v2 API records
 * (markdown escapes removed, spaces collapsed). A label table cell is quoted as the cell text in reading order.
 *
 * Gates are authored here and checked against the edition in `protocol-specs-flagship.test.ts`. Attaching them to claims
 * is a content change to the Convex edition, not made here.
 */

const CHECKED_ON = "2026-12-21";

const registry = (nct: string, field: string, supports: string[], text: string): ProtocolSource => ({
  label: `ClinicalTrials.gov ${nct}, ${field}`, url: `https://clinicaltrials.gov/study/${nct}`, text, checkedOn: CHECKED_ON, supports,
  ...(/inclusion criteria/.test(field) ? { section: "inclusion" } : /exclusion criteria/.test(field) ? { section: "exclusion" } : {}),
});
const dailymed = (setid: string, label: string, supports: string[], text: string): ProtocolSource => ({
  label, url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`, text, checkedOn: CHECKED_ON, supports,
});

const pubmed = (pmid: string, label: string, supports: string[], text: string): ProtocolSource => ({
  label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text, checkedOn: CHECKED_ON, supports,
});

const ENZA_SPL = "b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf";
const PEMBRO_SPL = "9333c79b-d487-4538-a9f0-71b91a02b287";

// ---------------------------------------------------------------------------------------------------------------------
// XTANDI (enzalutamide) label, seizure
// ---------------------------------------------------------------------------------------------------------------------
const xtandi: ProtocolSpecInput = {
  specId: "flagship:xtandi-label-seizure", origin: "authored",
  studyLabel: "XTANDI (enzalutamide) US prescribing information: seizure",
  summary: "XTANDI label. Permanently discontinue XTANDI in patients who develop a seizure during treatment. In the single-arm seizure-risk trial, three of eight patients who had a seizure had a second one on continued treatment after the first resolved.",
  authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
  therapyRules: [{
    agentOrClass: "Enzalutamide (XTANDI) in a patient who developed a seizure during treatment", phase: "subsequent", rule: "excluded",
    note: "The label states permanent discontinuation. It states no resolution or grade condition that lifts it.",
  }],
  notes: {
    recurrence: "In a single-arm trial of patients with predisposing factors, a second seizure occurred on continued treatment after the first resolved.",
  },
  sources: [
    dailymed(ENZA_SPL, "XTANDI label, 5.1 Seizure", ["therapyRules[0]"],
      "Permanently discontinue XTANDI in patients who develop a seizure during treatment."),
    dailymed(ENZA_SPL, "XTANDI label, 5.1 Seizure", ["notes.recurrence"],
      "Three of the 8 patients experienced a second seizure during continued treatment with XTANDI after their first seizure resolved."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// ARCHES (NCT02677896), 31329516
// ---------------------------------------------------------------------------------------------------------------------
const arches: ProtocolSpecInput = {
  specId: "flagship:arches", origin: "authored", pmid: "31329516", nctId: "NCT02677896",
  studyLabel: "ARCHES: enzalutamide or placebo with androgen deprivation therapy in metastatic hormone-sensitive prostate cancer",
  summary: "ARCHES. ECOG 0 or 1. Known or suspected brain metastasis, or active leptomeningeal disease, excluded. A history of seizure or any condition that may predispose to seizure excluded. Androgen deprivation (an LHRH agonist or antagonist, or bilateral orchiectomy) maintained. Enzalutamide 160 mg once daily or placebo, each with androgen deprivation.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  // `leptomeningeal` is left unset: the criterion excludes only ACTIVE leptomeningeal disease, which the enum cannot say.
  cns: { policy: "excluded" },
  diseaseGates: {
    otherCriteria: [{ criterion: "History of seizure or any condition that may predispose to seizure", requirement: "excluded" }],
  },
  therapyRules: [{
    agentOrClass: "Androgen deprivation therapy (an LHRH agonist or antagonist, or a history of bilateral orchiectomy)", phase: "concurrent", rule: "required",
    note: "Maintained during study treatment once randomized.",
  }],
  arms: [
    {
      key: "enzalutamide", label: "Enzalutamide plus androgen deprivation therapy", role: "experimental",
      regimen: "Enzalutamide 160 mg orally once daily with androgen deprivation therapy (bilateral orchiectomy or an LHRH agonist or antagonist)",
    },
    {
      key: "placebo", label: "Placebo plus androgen deprivation therapy", role: "control",
      regimen: "Matching placebo orally once daily with androgen deprivation therapy (bilateral orchiectomy or an LHRH agonist or antagonist)",
    },
  ],
  notes: {
    cns: "The registry excludes known or suspected brain metastasis and active leptomeningeal disease. It says active for the leptomeningeal criterion only.",
  },
  sources: [
    registry("NCT02677896", "inclusion criteria", ["fitness.ecogMax"],
      "Subject has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
    registry("NCT02677896", "exclusion criteria", ["cns.policy", "notes.cns"],
      "Subject has known or suspected brain metastasis or active leptomeningeal disease."),
    registry("NCT02677896", "exclusion criteria", ["diseaseGates.otherCriteria[0]"],
      "Subject has a history of seizure or any condition that may predispose to seizure."),
    registry("NCT02677896", "arm groups", ["arms[0]"],
      "Participants received 160 mg enzalutamide orally once daily during double-blind treatment period until radiographic progression was documented"),
    registry("NCT02677896", "inclusion criteria", ["therapyRules[0]"],
      "Once randomized at day 1, subject must maintain ADT with an LHRH agonist or antagonist during study treatment or have a history of bilateral orchiectomy (i.e., medical or surgical castration)."),
    registry("NCT02677896", "arm groups", ["arms[0]"],
      "ADT (either bilateral orchiectomy or Luteinizing hormone-releasing hormone (LHRH) agonist/antagonist) was maintained during study treatment as per standard of care and provided by the site's pharmacy stock."),
    registry("NCT02677896", "arm groups", ["arms[1]"],
      "Participants received matching placebo orally once daily during double-blind treatment period until radiographic progression was documented"),
    registry("NCT02677896", "arm groups", ["arms[1]"],
      "ADT (either bilateral orchiectomy or LHRH agonist/antagonist) was maintained during study treatment as per standard of care and provided by the site's pharmacy stock."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// KEYTRUDA (pembrolizumab) label, immune-mediated hepatitis
// ---------------------------------------------------------------------------------------------------------------------
const keytruda: ProtocolSpecInput = {
  specId: "flagship:keytruda-label-hepatitis", origin: "authored",
  studyLabel: "KEYTRUDA (pembrolizumab) US prescribing information: immune-mediated hepatitis",
  summary: "KEYTRUDA label, Table 2 (hepatitis rows, with the label's two footnotes), for KEYTRUDA not given in combination with axitinib; liver enzyme elevations in patients treated with axitinib follow the label's Table 3, which this record does not model, and where Table 3 has no row this record makes no recommendation. Hepatitis with no tumor involvement of the liver, and, by the label's footnote, hepatitis with tumor involvement of the liver when AST and ALT are at or below ULN at baseline: AST or ALT more than 3 and up to 8 times ULN, or total bilirubin more than 1.5 and up to 3 times ULN, withhold; AST or ALT more than 8 times ULN, or total bilirubin more than 3 times ULN, permanently discontinue (this takes precedence over the withhold row, and either measure alone is enough). Hepatitis with tumor involvement of the liver and baseline AST or ALT above ULN: baseline more than 1 and up to 3 times ULN rising to more than 5 and up to 10 times ULN, or baseline more than 3 and up to 5 times ULN rising to more than 8 and up to 10 times ULN, withhold, reading each enzyme against its own baseline and with permanent discontinuation taking precedence whenever either enzyme is more than 10 times ULN or total bilirubin is more than 3 times ULN; ALT or AST more than 10 times ULN, or total bilirubin more than 3 times ULN, permanently discontinue. Only after a Table 2 withhold (not given with axitinib), resume on complete or partial resolution (Grades 0 to 1) after corticosteroid taper; the drug remains withheld until those resumption criteria are met, and there is no mandatory 12-week wait. Permanently discontinue if there is no complete or partial resolution within 12 weeks of initiating steroids, or if prednisone cannot be reduced to 10 mg per day or less (or equivalent) within 12 weeks of initiating steroids. Permanently discontinue also for a Grade 4 immune-mediated reaction or a recurrent Grade 3 reaction needing systemic immunosuppression.",
  authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
  therapyRules: [
    // The baseline exception is encoded in the first two rules themselves: the label's footnote sends hepatitis with
    // tumor involvement of the liver and AST and ALT at or below ULN at baseline to the no-involvement recommendations.
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, during hepatitis with no tumor involvement of the liver, or with tumor involvement of the liver when AST and ALT are less than or equal to ULN at baseline, AST or ALT more than 3 and up to 8 times ULN or total bilirubin more than 1.5 and up to 3 times ULN",
      phase: "concurrent", rule: "excluded",
      note: "Withhold, not permanent discontinuation. Applies only below the permanent-discontinuation row: AST or ALT above 8 times ULN, or bilirubin above 3 times ULN, is permanent discontinuation. Resumption follows the footnote in rule 2. With tumor involvement of the liver and baseline AST or ALT above ULN, rules 3 and 4 apply instead. Liver enzyme elevations in patients treated with axitinib follow the label's Table 3, which this record does not model.",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, during hepatitis with no tumor involvement of the liver, or with tumor involvement of the liver when AST and ALT are less than or equal to ULN at baseline, AST or ALT more than 8 times ULN or total bilirubin more than 3 times ULN",
      phase: "concurrent", rule: "excluded",
      note: "Permanently discontinue. This row takes precedence over the withhold row, either measure alone is enough, and it has no resumption footnote. With tumor involvement of the liver and baseline AST and ALT at or below ULN, AST or ALT above 8 times ULN is already a permanent stop, below the 10 times ULN of rule 4. Liver enzyme elevations in patients treated with axitinib follow the label's Table 3, which this record does not model.",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, resumed after a Table 2 withhold (not after permanent discontinuation) for an immune-mediated adverse reaction", phase: "subsequent", rule: "permitted",
      note: "Resume on complete or partial resolution (Grades 0 to 1) after corticosteroid taper. The label attaches this footnote to its Withhold cells only. Until the resumption criteria are met the drug remains withheld, and a qualifying recovery earlier than 12 weeks permits resumption earlier. The 12-week conditions in rules 6 and 7 decide permanent discontinuation. This is the Table 2 footnote: it does not govern liver enzyme elevations in patients treated with axitinib, which follow the label's Table 3 (not modelled here).",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, during hepatitis with tumor involvement of the liver and baseline AST or ALT above ULN: baseline AST or ALT more than 1 and up to 3 times ULN rising to more than 5 and up to 10 times ULN, or baseline more than 3 and up to 5 times ULN rising to more than 8 and up to 10 times ULN",
      phase: "concurrent", rule: "excluded", note: "Withhold, not permanent discontinuation. Applies only when baseline AST or ALT is above ULN; at or below ULN at baseline, rules 0 and 1 apply instead. Rule 4 takes precedence whenever either enzyme exceeds 10 times ULN or total bilirubin exceeds 3 times ULN, so a case inside a withhold band with bilirubin above 3 times ULN is a permanent discontinuation, not a withhold. A rise outside these two bands has no row in the label, which has no intermediate withholding row, so the label gives no authorization to continue for it. Resumption follows the footnote in rule 2. Axitinib combinations follow Table 3 (not modelled here).",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, during hepatitis with tumor involvement of the liver and baseline AST or ALT above ULN, ALT or AST more than 10 times ULN or total bilirubin more than 3 times ULN",
      phase: "concurrent", rule: "excluded", note: "Permanently discontinue. Either measure alone is enough. With baseline AST and ALT at or below ULN, rules 0 and 1 apply instead, with their lower 8 times ULN threshold. Axitinib combinations follow Table 3 (not modelled here).",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA) after a life-threatening (Grade 4) immune-mediated reaction, a recurrent severe (Grade 3) immune-mediated reaction that requires systemic immunosuppressive treatment, or inability to reduce corticosteroid to 10 mg or less of prednisone or equivalent per day within 12 weeks of initiating steroids",
      phase: "subsequent", rule: "excluded", note: "Permanently discontinue.",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, after a Table 2 withhold when there is no complete or partial resolution within 12 weeks of initiating steroids",
      phase: "subsequent", rule: "excluded", note: "Permanently discontinue once the 12 weeks have passed without this condition being met. Within the 12 weeks the drug remains withheld only until the resumption criteria in rule 2 are met; a qualifying recovery sooner permits resumption sooner.",
    },
    {
      agentOrClass: "Pembrolizumab (KEYTRUDA), not given in combination with axitinib, after a Table 2 withhold when prednisone cannot be reduced to 10 mg per day or less (or equivalent) within 12 weeks of initiating steroids",
      phase: "subsequent", rule: "excluded", note: "Permanently discontinue once the 12 weeks have passed without this condition being met. Within the 12 weeks the drug remains withheld only until the resumption criteria in rule 2 are met; a qualifying recovery sooner permits resumption sooner.",
    },
  ],
  notes: {
    reinitiation: "In the label's pooled single-agent data, all patients withheld for hepatitis reinitiated after symptom improvement, and none had recurrence of hepatitis.",
  },
  sources: [
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 (Recommended Dosage Modifications for Adverse Reactions)", ["therapyRules[0]"],
      "Hepatitis with no tumor involvement of the liver AST or ALT increases to more than 3 and up to 8 times ULN or Total bilirubin increases to more than 1.5 and up to 3 times ULN Withhold"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 (Recommended Dosage Modifications for Adverse Reactions)", ["therapyRules[1]"],
      "AST or ALT increases to more than 8 times ULN or Total bilirubin increases to more than 3 times ULN Permanently discontinue"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 footnote", ["therapyRules[2]"],
      "Resume in patients with complete or partial resolution (Grades 0 to 1) after corticosteroid taper. Permanently discontinue if no complete or partial resolution within 12 weeks of initiating steroids or inability to reduce prednisone to 10 mg per day or less (or equivalent) within 12 weeks of initiating steroids."),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 (Recommended Dosage Modifications for Adverse Reactions)", ["therapyRules[3]"],
      "Hepatitis with tumor involvement of the liver If AST and ALT are less than or equal to ULN at baseline, withhold or permanently discontinue KEYTRUDA based on recommendations for hepatitis with no liver involvement. Baseline AST or ALT is more than 1 and up to 3 times ULN and increases to more than 5 and up to 10 times ULN or Baseline AST or ALT is more than 3 and up to 5 times ULN and increases to more than 8 and up to 10 times ULN Withhold"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 (Recommended Dosage Modifications for Adverse Reactions)", ["therapyRules[4]"],
      "ALT or AST increases to more than 10 times ULN or Total bilirubin increases to more than 3 times ULN Permanently discontinue"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 (hepatitis row, axitinib pointer)", ["therapyRules[0]", "therapyRules[1]"],
      "For liver enzyme elevations in patients treated with combination therapy with axitinib, see Table 3 ."),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 3 (KEYTRUDA in combination with axitinib)", ["therapyRules[3]", "therapyRules[4]"],
      "KEYTRUDA in combination with axitinib Liver enzyme elevations"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, 2.3 Dose Modifications", ["therapyRules[5]"],
      "Permanently discontinue KEYTRUDA for Life-threatening (Grade 4) immune-mediated adverse reactions, recurrent severe (Grade 3) immune-mediated reactions that require systemic immunosuppressive treatment, or an inability to reduce corticosteroid dose to 10 mg or less of prednisone or equivalent per day within 12 weeks of initiating steroids."),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 footnote (hepatitis with tumor involvement of the liver)", ["therapyRules[0]", "therapyRules[1]", "therapyRules[3]", "therapyRules[4]"],
      "If AST and ALT are less than or equal to ULN at baseline, withhold or permanently discontinue KEYTRUDA based on recommendations for hepatitis with no liver involvement."),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 footnote (resumption)", ["therapyRules[6]"],
      "Permanently discontinue if no complete or partial resolution within 12 weeks of initiating steroids"),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, Table 2 footnote (resumption)", ["therapyRules[7]"],
      "or inability to reduce prednisone to 10 mg per day or less (or equivalent) within 12 weeks of initiating steroids."),
    dailymed(PEMBRO_SPL, "KEYTRUDA label, 5.1 Hepatotoxicity and Immune-Mediated Hepatitis", ["notes.reinitiation"],
      "All patients who were withheld reinitiated KEYTRUDA after symptom improvement; of these, none had recurrence of hepatitis."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// KEYNOTE-522 (NCT03036488), 32101663
// ---------------------------------------------------------------------------------------------------------------------
const kn522: ProtocolSpecInput = {
  specId: "flagship:keynote-522", origin: "authored", pmid: "32101663", nctId: "NCT03036488",
  studyLabel: "KEYNOTE-522: pembrolizumab or placebo with chemotherapy as neoadjuvant therapy, then pembrolizumab or placebo as adjuvant therapy, in triple-negative breast cancer",
  summary: "KEYNOTE-522. ECOG 0 or 1. Prior anti-PD-1, anti-PD-L1 or anti-PD-L2 therapy excluded. Active autoimmune disease needing systemic treatment in the past 2 years excluded. The registry lists the neoadjuvant and the nine-cycle adjuvant phase inside one arm group per assignment.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 },
  diseaseGates: {
    otherCriteria: [{ criterion: "Active autoimmune disease that has required systemic treatment in the past 2 years (disease modifying agents, corticosteroids or immunosuppressive drugs)", requirement: "excluded" }],
  },
  therapyRules: [{
    agentOrClass: "Prior anti-PD-1, anti-PD-L1 or anti-PD-L2 therapy", phase: "prior", rule: "excluded",
  }],
  arms: [
    {
      key: "pembrolizumab", label: "Pembrolizumab plus chemotherapy, then pembrolizumab", role: "experimental",
      regimen: "Pembrolizumab 200 mg every 3 weeks with paclitaxel 80 mg/m² weekly and carboplatin (AUC1.5 weekly or AUC5 every 3 weeks) for 4 cycles, then pembrolizumab 200 mg every 3 weeks with doxorubicin or epirubicin and cyclophosphamide for 4 cycles, as neoadjuvant therapy; then 9 cycles of pembrolizumab 200 mg every 3 weeks as adjuvant therapy",
      schedules: [
        { cycles: 4, description: "Neoadjuvant: pembrolizumab 200 mg every 3 weeks with paclitaxel 80 mg/m² weekly and carboplatin (AUC1.5 weekly or AUC5 every 3 weeks)" },
        { cycles: 4, description: "Neoadjuvant: pembrolizumab 200 mg every 3 weeks with doxorubicin or epirubicin and cyclophosphamide every 3 weeks" },
        { cycles: 9, description: "Adjuvant, after surgery: pembrolizumab 200 mg every 3 weeks, each cycle 21 days" },
      ],
    },
    {
      key: "placebo", label: "Placebo plus chemotherapy, then placebo", role: "control",
      regimen: "Placebo every 3 weeks with paclitaxel 80 mg/m² weekly and carboplatin (AUC1.5 weekly or AUC5 every 3 weeks) for 4 cycles, then placebo every 3 weeks with doxorubicin or epirubicin and cyclophosphamide for 4 cycles, as neoadjuvant therapy; then 9 cycles of placebo every 3 weeks as adjuvant therapy",
      schedules: [
        { cycles: 4, description: "Neoadjuvant: placebo every 3 weeks with paclitaxel 80 mg/m² weekly and carboplatin (AUC1.5 weekly or AUC5 every 3 weeks)" },
        { cycles: 4, description: "Neoadjuvant: placebo every 3 weeks with doxorubicin or epirubicin and cyclophosphamide every 3 weeks" },
        { cycles: 9, description: "Adjuvant, after surgery: placebo every 3 weeks, each cycle 21 days" },
      ],
    },
  ],
  notes: {
    phases: "ClinicalTrials.gov lists the neoadjuvant and adjuvant phases within a single arm group for each assignment.",
  },
  sources: [
    registry("NCT03036488", "inclusion criteria", ["fitness.ecogMax"],
      "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of treatment initiation."),
    registry("NCT03036488", "exclusion criteria", ["therapyRules[0]"],
      "Has received prior therapy with an anti-programmed cell death protein 1 (anti-PD-1), anti-programmed death - ligand 1 (anti-PD-L1), or anti-PD-L2 agent"),
    registry("NCT03036488", "exclusion criteria", ["diseaseGates.otherCriteria[0]"],
      "Has an active autoimmune disease that has required systemic treatment in past 2 years (i.e., with use of disease modifying agents, corticosteroids or immunosuppressive drugs)."),
    registry("NCT03036488", "arm groups", ["arms[0]", "arms[0].schedules[0]", "arms[0].schedules[1]", "arms[0].schedules[2]", "notes.phases"],
      "Participants receive 200 mg pembrolizumab every 3 weeks (Q3W) + 80 mg/m^2 paclitaxel weekly + carboplatin (Area Under the Curve [AUC]1.5 weekly or AUC5 Q3W) x 4 cycles, followed by 200 mg pembrolizumab Q3W + (60 mg/m^2 doxorubicin OR 90 mg/m^2 epirubicin) + 600 mg/m^2 cyclophosphamide Q3W x 4 cycles as neoadjuvant therapy prior to surgery; followed by 9 cycles of 200 mg pembrolizumab Q3W as adjuvant therapy post-surgery. Each cycle is 21 days."),
    registry("NCT03036488", "arm groups", ["arms[1]", "arms[1].schedules[0]", "arms[1].schedules[1]", "arms[1].schedules[2]"],
      "Participants receive placebo (normal saline solution) Q3W + 80 mg/m^2 paclitaxel weekly + carboplatin (AUC1.5 weekly or AUC5 Q3W) x 4 cycles, followed by placebo + (60 mg/m^2 doxorubicin OR 90 mg/m^2 epirubicin) + 600 mg/m^2 cyclophosphamide Q3W x 4 cycles as neoadjuvant therapy prior to surgery; followed by 9 cycles of placebo Q3W as adjuvant therapy post-surgery. Each cycle is 21 days."),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// NSABP B-59/GeparDouze (NCT03281954), 42680950
// ---------------------------------------------------------------------------------------------------------------------
const gepardouze: ProtocolSpecInput = {
  specId: "flagship:gepardouze", origin: "authored", pmid: "42680950", nctId: "NCT03281954", cohortIds: ["gepardouze-itt"],
  studyLabel: "NSABP B-59/GeparDouze: neoadjuvant chemotherapy with atezolizumab or placebo followed after surgery by atezolizumab or placebo in triple-negative breast cancer",
  summary: "NSABP B-59/GeparDouze. ER-, PgR- and HER2-negative breast cancer. ECOG 0 or 1. Age at least 18. Atezolizumab 1200 mg every 3 weeks before surgery and after surgery for 1 year after the first dose, or placebo.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1, ageMin: 18 },
  biomarkerGates: [
    { marker: "ER", requirement: "required-negative" },
    { marker: "PgR", requirement: "required-negative" },
    { marker: "HER2", requirement: "required-negative" },
  ],
  arms: [
    {
      key: "atezolizumab", label: "Atezolizumab", role: "experimental",
      regimen: "Atezolizumab 1200 mg intravenously every 3 weeks before and after surgery",
      schedules: [{ calendarDuration: { value: 1, unit: "years" }, description: "Once every 3 weeks after surgery for 1 year after the first dose" }],
    },
    {
      key: "placebo", label: "Placebo", role: "control", regimen: "Placebo intravenously every 3 weeks before and after surgery",
      schedules: [{ calendarDuration: { value: 1, unit: "years" }, description: "Once every 3 weeks after surgery for 1 year after the first dose" }],
    },
  ],
  sources: [
    registry("NCT03281954", "inclusion criteria", ["biomarkerGates[0]", "biomarkerGates[1]", "biomarkerGates[2]"],
      "Local testing on the diagnostic core must have determined the tumor to be ER-negative, PgR-negative, and HER2-negative by current ASCO/CAP guidelines."),
    registry("NCT03281954", "inclusion criteria", ["fitness.ageMin"], "Patients must be ≥ 18 years old."),
    registry("NCT03281954", "inclusion criteria", ["fitness.ecogMax"], "The ECOG performance status must be 0-1."),
    registry("NCT03281954", "arm groups", ["arms[0]", "arms[0].schedules[0]"],
      "IV infusion, 1200mg, once every 3 weeks for 4 doses (Cycle 1), once every 3 weeks for 4 doses (Cycle 2) and once every 3 weeks after surgery for 1 year after first dose"),
    registry("NCT03281954", "arm groups", ["arms[1]", "arms[1].schedules[0]"],
      "IV infusion once every 3 weeks for 4 doses (Cycle 1), once every 3 weeks for 4 doses (Cycle 2) and once every 3 weeks after surgery for 1 year after first dose"),
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// GeparNuevo (NCT02685059), 35961599 and its 2026 update 42008768
// ---------------------------------------------------------------------------------------------------------------------
const geparnuevo: ProtocolSpecInput = {
  specId: "flagship:geparnuevo", origin: "authored", pmid: "35961599", nctId: "NCT02685059", cohortIds: ["geparnuevo-itt"],
  studyLabel: "GeparNuevo: durvalumab or placebo added to neoadjuvant nab-paclitaxel then epirubicin and cyclophosphamide in early triple-negative breast cancer",
  summary: "GeparNuevo. ECOG 0 or 1. Age at least 18. Durvalumab (MEDI4736) 1.5 g total intravenously every 4 weeks, or placebo: monotherapy for the first two weeks (0.75 g absolute; the window phase, which 117 of the 174 randomised patients took part in), then with nab-paclitaxel weekly for 12 weeks, then with epirubicin plus cyclophosphamide every 2 weeks for 4 cycles.",
  authorityKind: "randomized-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1, ageMin: 18 },
  arms: [
    {
      key: "durvalumab", label: "MEDI4736 (durvalumab)", role: "experimental",
      regimen: "MEDI4736 1.5 g total intravenously every 4 weeks; as monotherapy for the first two weeks (0.75 g absolute, part 1, the window phase); with nab-paclitaxel 125 mg/m² every week for 12 weeks (part 2); with epirubicin 90 mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks for 4 cycles (part 3)",
      schedules: [
        { calendarDuration: { value: 2, unit: "weeks" }, description: "Part 1, the window phase: monotherapy for the first two weeks (0.75 g absolute). Only a subset of the randomised patients took part." },
        { calendarDuration: { value: 12, unit: "weeks" }, description: "Part 2: with nab-paclitaxel 125 mg/m² every week" },
        { cycles: 4, description: "Part 3: with epirubicin 90 mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks" },
      ],
    },
    {
      key: "placebo", label: "Placebo", role: "control",
      regimen: "Placebo intravenously every 4 weeks; as monotherapy for the first two weeks (0.75 g absolute, part 1, the window phase); with nab-paclitaxel 125 mg/m² every week for 12 weeks (part 2); with epirubicin 90 mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks for 4 cycles (part 3)",
      schedules: [
        { calendarDuration: { value: 2, unit: "weeks" }, description: "Part 1, the window phase: monotherapy for the first two weeks (0.75 g absolute). Only a subset of the randomised patients took part." },
        { calendarDuration: { value: 12, unit: "weeks" }, description: "Part 2: with nab-paclitaxel 125 mg/m² every week" },
        { cycles: 4, description: "Part 3: with epirubicin 90 mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks" },
      ],
    },
  ],
  notes: {
    windowPhase: "The window phase (study drug alone for 2 weeks before nab-paclitaxel) was taken part in by 117 of the 174 randomised patients, not all of them.",
  },
  sources: [
    registry("NCT02685059", "inclusion criteria", ["fitness.ageMin"], "Age >=18 years."),
    registry("NCT02685059", "inclusion criteria", ["fitness.ecogMax"], "ECOG Performance status 0-1."),
    registry("NCT02685059", "intervention descriptions", ["arms[0]", "arms[0].schedules[0]", "arms[0].schedules[1]", "arms[0].schedules[2]"],
      "MEDI4736 1.5g total i.v. every 4 weeks As monotherapy for the first two weeks (0.75g absolute) (part 1) followed by: MEDI4736 in combination with nab-paclitaxel 125 mg/m² every week for 12 weeks (part 2) followed by MEDI4736 in combination with epirubicin 90mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks for 4 cycles (part 3)."),
    registry("NCT02685059", "intervention descriptions", ["arms[1]", "arms[1].schedules[0]", "arms[1].schedules[1]", "arms[1].schedules[2]"],
      "Placebo i.v. every 4 weeks As monotherapy for the first two weeks (0.75g absolute) (part 1) followed by: Placebo in combination with nab-paclitaxel 125 mg/m² every week for 12 weeks (part 2) followed by MEDI4736/Placebo in combination with epirubicin 90mg/m² plus cyclophosphamide 600 mg/m² every 2 weeks for 4 cycles (part 3)."),
    pubmed("31095287", "GeparNuevo primary report (PMID 31095287), abstract, patients and methods", ["notes.windowPhase"],
      "In the window-phase durvalumab/placebo alone was given 2 weeks before start of nab-paclitaxel."),
    pubmed("31095287", "GeparNuevo primary report (PMID 31095287), abstract, results", ["notes.windowPhase", "arms[0].schedules[0]", "arms[1].schedules[0]"],
      "A total of 174 patients were randomised, 117 participated in the window-phase."),
  ],
};

const specInputs: ProtocolSpecInput[] = [xtandi, arches, keytruda, kn522, gepardouze, geparnuevo];

/** The six flagship records, each validated by `AuthoredProtocolSpecSchema` at import. */
export const protocolSpecsFlagship: ProtocolSpec[] = specInputs.map(s => AuthoredProtocolSpecSchema.parse(s));

// ---------------------------------------------------------------------------------------------------------------------
// Decision gates
// ---------------------------------------------------------------------------------------------------------------------

const gateInputs = [
  {
    id: "enzalutamide-seizure-permanent-stop",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:xtandi-label-seizure"],
    branches: { met: "Seizure on enzalutamide: the label requires permanent discontinuation", unmet: "No seizure on enzalutamide: the label's seizure rule does not apply" },
    reversalTriggers: [{
      factKind: "prior-exposure",
      condition: { kind: "protocol", specId: "flagship:xtandi-label-seizure", path: "therapyRules[0]" },
      specimenOrVerification: "Treating-team record of a seizure while on enzalutamide, whatever its grade or resolution",
    }],
  },
  // Hepatitis, whole of the label's Table 2, for KEYTRUDA not given with axitinib. Scope is exclusive and written into the
  // gates' own text, not left to trigger order:
  //   axitinib combination: Table 3 (not modelled; every gate below excludes it)
  //   no tumour involvement, or tumour involvement with AST and ALT at or below ULN at baseline: rules 0 and 1
  //   tumour involvement with baseline AST or ALT above ULN: rules 3 and 4, and no ordinary stop threshold applies
  //   after a withhold: rule 2, with the 12-week conditions in rules 6 and 7
  // The permanent-stop rows take precedence over the withhold rows inside each scope.
  {
    id: "pembrolizumab-hepatitis-permanent-stop",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["pembro-adjuvant-continuation-translated-across-io-settings", "ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "Hepatitis, not in combination with axitinib, with no liver tumour involvement or with liver tumour involvement and AST and ALT at or below ULN at baseline, and AST or ALT above 8 times ULN, or total bilirubin above 3 times ULN (either one alone): permanently discontinue (no resumption)",
      unmet: "In combination with axitinib: Table 3 governs, which this record does not model, and where Table 3 has no row (for example an isolated bilirubin rise) this record makes no recommendation. Liver tumour involvement with baseline AST or ALT above ULN: the tumour-involvement gates govern exclusively, and the 8 times ULN threshold does not apply to it. Otherwise, with neither AST or ALT above 8 times ULN nor total bilirubin above 3 times ULN: the withhold gate governs, or, below its band, the label has no row for it (no intermediate withholding row), so it gives no authorization to continue",
    },
    reversalTriggers: [{
      factKind: "organ-fitness",
      condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[1]" },
      specimenOrVerification: "Whether axitinib is given; peak AST, ALT and total bilirubin during the event, against the ULN of the reporting laboratory; whether the liver holds tumour; and, if it does, baseline AST and ALT against ULN",
    }],
  },
  {
    id: "pembrolizumab-hepatitis-withhold-band",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["pembro-adjuvant-continuation-translated-across-io-settings", "ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "Hepatitis, not in combination with axitinib, with no liver tumour involvement or with liver tumour involvement and AST and ALT at or below ULN at baseline, AST or ALT above 3 and up to 8 times ULN or total bilirubin above 1.5 and up to 3 times ULN, with neither AST or ALT above 8 times ULN nor total bilirubin above 3 times ULN: withhold",
      unmet: "In combination with axitinib: Table 3 governs, which this record does not model, and where Table 3 has no row (for example an isolated bilirubin rise) this record makes no recommendation. Liver tumour involvement with baseline AST or ALT above ULN: the tumour-involvement gates govern exclusively. Otherwise AST or ALT above 8 times ULN, or total bilirubin above 3 times ULN (either one alone): the permanent-stop gate governs. Otherwise, below the withhold band, the label has no row for it (no intermediate withholding row), so it gives no authorization to continue",
    },
    reversalTriggers: [
      {
        factKind: "organ-fitness",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[0]" },
        specimenOrVerification: "Whether axitinib is given; peak AST, ALT and total bilirubin against ULN; and, with liver tumour involvement, baseline AST and ALT against ULN",
      },
      {
        factKind: "organ-fitness",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[1]" },
        specimenOrVerification: "Whether AST or ALT crossed 8 times ULN, or total bilirubin 3 times ULN, which takes the case out of the withhold band",
      },
    ],
  },
  {
    id: "pembrolizumab-hepatitis-liver-tumour-withhold-band",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["pembro-adjuvant-continuation-translated-across-io-settings", "ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "Hepatitis, not in combination with axitinib, with liver tumour involvement, baseline AST or ALT above ULN, and either baseline more than 1 and up to 3 times ULN rising to more than 5 and up to 10 times ULN, or baseline more than 3 and up to 5 times ULN rising to more than 8 and up to 10 times ULN, with ALT or AST not above 10 times ULN and total bilirubin not above 3 times ULN, reading each enzyme against its own baseline (the enzyme that rises is the enzyme whose baseline is in the band): withhold",
      unmet: "In combination with axitinib: Table 3 governs, which this record does not model, and where Table 3 has no row (for example an isolated bilirubin rise) this record makes no recommendation. No liver tumour involvement, or liver tumour involvement with baseline AST and ALT both at or below ULN: the complete no-involvement rows govern exclusively (withhold at AST or ALT more than 3 and up to 8 times ULN or total bilirubin more than 1.5 and up to 3 times ULN; permanently discontinue above 8 times ULN or bilirubin above 3 times ULN). Otherwise ALT or AST above 10 times ULN, or total bilirubin above 3 times ULN (either one alone): the tumour permanent-stop gate governs. Otherwise, where one enzyme's rise falls in the band that matches only the other enzyme's baseline, the label's rows read only on the same enzyme and no row covers that cross-enzyme combination, so this record makes no recommendation and nothing here authorizes continuing. Otherwise, for a rise outside the two tumour bands (including a baseline above 5 times ULN, and total bilirubin above 1.5 and up to 3 times ULN with a raised baseline), the label has no row for it (no intermediate withholding row), so it gives no authorization to continue",
    },
    reversalTriggers: [
      {
        factKind: "organ-fitness",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[3]" },
        specimenOrVerification: "Whether axitinib is given; imaging or pathology showing tumour in the liver, baseline AST and ALT against ULN, and the peak AST and ALT",
      },
      {
        factKind: "organ-fitness",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[4]" },
        specimenOrVerification: "Whether ALT or AST crossed 10 times ULN, or total bilirubin 3 times ULN, which takes the case out of the withhold band",
      },
    ],
  },
  {
    id: "pembrolizumab-hepatitis-liver-tumour-permanent-stop",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["pembro-adjuvant-continuation-translated-across-io-settings", "ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "Hepatitis, not in combination with axitinib, with liver tumour involvement, baseline AST or ALT above ULN, and ALT or AST above 10 times ULN, or total bilirubin above 3 times ULN (either one alone): permanently discontinue (no resumption)",
      unmet: "In combination with axitinib: Table 3 governs, which this record does not model, and where Table 3 has no row (for example an isolated bilirubin rise) this record makes no recommendation. No liver tumour involvement, or liver tumour involvement with baseline AST and ALT both at or below ULN: the complete no-involvement rows govern exclusively (permanently discontinue at AST or ALT above 8 times ULN or bilirubin above 3 times ULN; withhold at AST or ALT more than 3 and up to 8 times ULN or bilirubin more than 1.5 and up to 3 times ULN). Otherwise, with ALT and AST not above 10 times ULN and total bilirubin not above 3 times ULN: the tumour withhold gate governs, or the label has no row for it (no intermediate withholding row), so it gives no authorization to continue",
    },
    reversalTriggers: [{
      factKind: "organ-fitness",
      condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[4]" },
      specimenOrVerification: "Whether axitinib is given; imaging or pathology showing tumour in the liver, baseline AST and ALT against ULN, and peak AST, ALT and total bilirubin",
    }],
  },
  // Resumption and its 12-week deadline. Three states: resumption, still withheld inside the 12 weeks, and permanent
  // discontinuation once the 12 weeks have passed with either condition unmet. The label attaches the footnote to its
  // Withhold cells only, so a permanent stop never reaches these gates.
  {
    id: "pembrolizumab-resumption-after-withhold",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "After a Table 2 withhold only, not in combination with axitinib: complete or partial resolution (Grades 0 to 1) after corticosteroid taper, with prednisone at 10 mg per day or less, both achieved within 12 weeks of initiating steroids: resumption permitted as soon as these are met, with no mandatory wait for the 12 weeks",
      unmet: "In combination with axitinib: the Table 3 rechallenge instructions govern (KEYTRUDA in combination with axitinib, after the applicable liver-enzyme withholding row), which this record does not model. Any other withhold that is not a Table 2 withhold: this record makes no recommendation; see the label. Otherwise resolution, taper or the reduction to prednisone 10 mg per day or less not yet achieved: remain withheld until the resumption criteria are met; if the 12 weeks of initiating steroids pass with either condition unmet, the deadline gate requires permanent discontinuation",
    },
    reversalTriggers: [
      {
        factKind: "organ-fitness",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[2]" },
        specimenOrVerification: "Grade of the hepatitis after the corticosteroid taper, against the label's Grades 0 to 1",
      },
      {
        factKind: "timing-schedule",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[6]" },
        specimenOrVerification: "Date steroids were initiated and date of complete or partial resolution",
      },
      {
        factKind: "timing-schedule",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[7]" },
        specimenOrVerification: "Date steroids were initiated and date prednisone reached 10 mg per day or less (or equivalent)",
      },
    ],
  },
  {
    id: "pembrolizumab-withhold-12-week-deadline",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "After a Table 2 withhold, not in combination with axitinib, both conditions achieved within 12 weeks of initiating steroids (complete or partial resolution, and prednisone at 10 mg per day or less): no permanent discontinuation under this rule",
      unmet: "In combination with axitinib: the Table 3 rechallenge instructions govern (KEYTRUDA in combination with axitinib, after the applicable liver-enzyme withholding row), which this record does not model. Any other withhold that is not a Table 2 withhold: this record makes no recommendation; see the label. Otherwise the 12 weeks of initiating steroids have passed and either complete or partial resolution, or the reduction to prednisone 10 mg per day or less (or equivalent), is not achieved: permanently discontinue",
    },
    reversalTriggers: [
      {
        factKind: "timing-schedule",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[6]" },
        specimenOrVerification: "Date steroids were initiated and whether resolution had occurred by 12 weeks",
      },
      {
        factKind: "timing-schedule",
        condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[7]" },
        specimenOrVerification: "Date steroids were initiated and the prednisone-equivalent dose reached by 12 weeks",
      },
    ],
  },
  {
    id: "pembrolizumab-recurrent-severe-irae-permanent-stop",
    authorityKind: "regulatory-label", gateStrength: "safety-contraindication",
    specIds: ["flagship:keytruda-label-hepatitis"],
    claimIds: ["ici-rechallenge-toxicity-translated-to-tnbc"],
    branches: {
      met: "A Grade 4 immune-mediated reaction, a recurrent Grade 3 reaction that needs systemic immunosuppression, or steroids not reduced to prednisone 10 mg per day or less within 12 weeks: permanently discontinue",
      unmet: "None of these: the reaction-specific rows govern",
    },
    reversalTriggers: [{
      factKind: "prior-exposure",
      condition: { kind: "protocol", specId: "flagship:keytruda-label-hepatitis", path: "therapyRules[5]" },
      specimenOrVerification: "Graded record of each immune-mediated reaction, whether it recurred on rechallenge and the steroid course",
    }],
  },
] as const;

/** Eight gates, each parsed by `DecisionGateSchema`; the test file resolves them against the edition. */
export const flagshipDecisionGates: DecisionGate[] = gateInputs.map(g => DecisionGateSchema.parse(g));
