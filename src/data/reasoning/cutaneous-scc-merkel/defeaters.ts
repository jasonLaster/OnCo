import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims-absence";
import { csccm } from "./cohorts";

const pm = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const ct = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
const quote = (label: string, url: string, text: string) => ({ quote: { label, url, text, checkedOn } });
const result = (id: string) => ({ result: csccm(id) });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  status: Defeater["status"] = "residual", kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: csccm(id), kind, status, target: { claim: csccm(claim) }, statement, basis };
}

const noControlText = "This was a single-arm study with no control group, so the figure cannot show how much of it is due to the drug.";
const noControl = (claim: string, basis: Defeater["basis"]) => limit(claim + "-no-control", claim, basis, noControlText, "open");

const emp = quote("EMPOWER-CSCC-1 final analysis", pm("39245360"), "Nonrandomized study, nonsurvival primary end point.");
const kn629 = quote("KEYNOTE-629 design", pm("34293460"), "KEYNOTE-629 was a global, open-label, nonrandomized, phase II trial");
const neo = quote("Neoadjuvant cemiplimab design", pm("36094839"), "We conducted a phase 2, confirmatory, multicenter, nonrandomized study");
const javA = quote("JAVELIN Merkel 200 Part A design", pm("27592805"), "In this multicentre, international, prospective, single-group, open-label, phase 2 trial");
const javB = quote("JAVELIN Merkel 200 Part B design", pm("38744102"), "In part B of JAVELIN Merkel 200, a single-arm, open-label, phase II study");
const kn17 = quote("KEYNOTE-017 design", pm("27093365"), "In this multicenter, phase 2, noncontrolled study");
const pod = quote("POD1UM-201 design", pm("40796223"), "POD1UM-201, an open-label, single-arm, phase II multiregional study");
const pooled = quote("Transplant meta-analysis study selection", pm("40545616"),
  "Case reports and series, observational studies, and clinical trials that described the treatment of advanced-stage cancers using ICIs in SOTRs were included.");

export const defeaters: Defeater[] = [
  noControl("emp-mets-orr", emp),
  noControl("emp-la-orr", emp),
  noControl("emp-final-orr", emp),
  noControl("kn629-la-orr", kn629),
  noControl("kn629-rm-orr", kn629),
  noControl("kn629-rm-pfs", kn629),
  noControl("neo-pcr", neo),
  noControl("neo-mpr", neo),
  noControl("neo-orr", neo),
  noControl("neo-efs-54m", neo),
  noControl("neo-os-54m", neo),
  noControl("sot-cscc-orr", pooled),
  noControl("ktr-orr", result("ktr-orr")),
  noControl("jav-a-orr", javA),
  noControl("jav-a-os", javA),
  noControl("jav-b-orr", javB),
  noControl("jav-b-pfs", javB),
  noControl("jav-b-os", javB),
  noControl("kn17-orr", kn17),
  noControl("kn17-pfs", kn17),
  noControl("kn17-os-3y", kn17),
  noControl("pod-orr", pod),
  noControl("pod-pfs", pod),
  noControl("pod-os-3y", pod),

  limit("neo-pcr-surrogate", "neo-pcr", quote("Neoadjuvant cemiplimab primary endpoint", pm("36094839"),
    "The primary end point was a pathological complete response (the absence of viable tumor cells in the surgical specimen) on independent review at a central laboratory"),
  "Pathological response is a surrogate measure. This study cannot show that reaching it makes people live longer than they would with surgery first.", "open"),
  limit("neo-after-surgery", "neo-efs-54m", quote("Neoadjuvant cemiplimab follow-up methods", pm("37875144"),
    "After surgery, per investigator discretion, patients received either adjuvant cemiplimab for up to 48 weeks, radiotherapy, or observation alone."),
  "Treatment after surgery was chosen by each doctor, so long-term results do not isolate the drug given before surgery."),

  limit("cpost-survival", "cpost-dfs", quote("C-POST endpoints", pm("40454639"),
    "The primary end point was disease-free survival. Secondary end points included freedom from locoregional recurrence, freedom from distant recurrence, and safety."),
  "The published report does not give overall survival, so it has not shown that people live longer."),
  limit("cpost-selection", "cpost-dfs", quote("C-POST eligibility", pm("40454639"),
    "we enrolled patients with local or regional cutaneous squamous-cell carcinoma, after surgical resection and postoperative radiotherapy, at high risk for recurrence"),
  "The result applies after surgery and radiotherapy to disease with the high-risk features the trial listed. It does not speak to people who had no radiotherapy."),
  limit("cpost-transplant", "cpost-dfs", quote("Canadian reimbursement review of adjuvant cemiplimab", pm("43044006"),
    "Patients should also have good performance status and must not have received prior solid-organ transplant, stem cell transplant, or other immunotherapy for CSCC."),
  "A Canadian reimbursement review asks that coverage exclude people with an earlier organ or stem cell transplant. The trial result says nothing about safety for them."),
  limit("cpost-other-drug", "cpost-dfs", quote("Adjuvant pembrolizumab trial registry status", ct("NCT03833167"), "The study stopped due to futility"),
    "A placebo-controlled trial of adjuvant pembrolizumab in this setting was stopped for futility. The cemiplimab result should not be assumed to carry over to other antibodies."),

  limit("emp-exclusion", "emp-final-orr", quote("EMPOWER-CSCC-1 exclusions", ct("NCT02760498"), "Patients with a history of solid organ transplant"),
    "People with an organ transplant were excluded, so the response rate and side effects do not describe them."),
  limit("kn629-exclusion", "kn629-rm-orr", quote("KEYNOTE-629 exclusions", ct("NCT03284424"),
    "Has had any prior allogeneic solid organ or bone marrow transplantation."),
  "People with an organ or marrow transplant were excluded."),
  limit("kn629-correction", "kn629-rm-orr", result("kn629-rm-orr"),
    "The journal published a correction to this report. Its text was not retrieved, so the figure should be checked against it."),
  limit("javelin-exclusion", "jav-a-orr", quote("JAVELIN Merkel 200 eligibility", pm("27592805"),
    "immune-competent status (patients with HIV, immunosuppression, haematological malignancies, and previous organ transplantation were excluded)"),
  "The trial excluded people with a transplant, immune suppression or a blood cancer, who make up part of those who get this disease."),
  limit("kn17-exclusion", "kn17-orr", quote("KEYNOTE-017 exclusions", ct("NCT02267603"),
    "Prior organ allograft or allogeneic transplantation, if the transplanted tissue is still in place"),
  "People with a transplant still in place were excluded."),
  limit("pod-exclusion", "pod-orr", quote("POD1UM-201 exclusions", ct("NCT03599713"),
    "Clinically significant pulmonary, cardiac, gastrointestinal or autoimmune disorders."),
  "People with a significant autoimmune disorder were excluded."),

  limit("sot-pooled", "sot-rejection", pooled,
    "These rates pool several cancers, organs and drugs, much of it from case reports, which can over- or under-state the risk."),
  limit("sot-graft-pooled", "sot-graft-loss", pooled,
    "These rates pool several cancers, organs and drugs, much of it from case reports, which can over- or under-state the risk."),
  limit("ktr-scope", "ktr-orr", quote("Kidney transplant study safety", pm("38252908"),
    "One patient died of angioedema and anaphylaxis attributed to mTOR inhibitor cross-taper."),
  "The study was small, covered kidney recipients only, and changed their immune suppression first. That change itself caused a death."),

  limit("admec-interim", "admec-dfs", quote("ADMEC-O timing", pm("37451295"),
    "This planned interim analysis was triggered when the last-patient-in was followed up for more than 1 year."),
  "The report is an early look, the interval includes no difference, and survival data were not mature.", "open"),
  limit("admec-radiotherapy", "admec-dfs", quote("ADMEC-O baseline balance", pm("37451295"), "adjuvant radiotherapy was more common in the control group."),
    "Radiotherapy after surgery differed between the groups, which can change recurrence risk."),
  limit("admec-correction", "admec-dfs", result("admec-dfs"),
    "The journal published a correction to this report. Its text was not retrieved for this record."),
  limit("stamp-abstract", "adjuvant-merkel-pending", quote("STAMP meeting abstract, not a journal article",
    "https://doi.org/10.1200/jco.2026.44.17_suppl.lba9505",
    "Overall RFS (RFS_a) was numerically improved with pembro but not statistically significant between arms (p = 0.10)."),
  "A larger pembrolizumab trial has reported as a meeting abstract without a statistically significant gain in overall relapse-free survival."),
  limit("adam-abstract", "adjuvant-merkel-pending", quote("ADAM meeting abstract, not a journal article",
    "https://doi.org/10.1200/jco.2026.44.17_suppl.lba9504",
    "adjuvant avelumab was associated with reduced risk of MCC relapse in pts with LN mets."),
  "An avelumab trial has reported fewer relapses as a meeting abstract. Its primary measure was not statistically significant there, and it has not been peer reviewed."),
];
