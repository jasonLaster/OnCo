import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function limit(key: string, suffix: string, statement: string, status: Defeater["status"] = "open",
  basis: Defeater["basis"] = { result: id(key) }): Defeater {
  return { id: id(key + "-" + suffix), target: { claim: id(key) }, kind: "undercutting", status, statement, basis };
}

function abstract(pmid: string, label: string, text: string) {
  return { quote: { label, url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/", text, checkedOn: "2026-12-12" } };
}

export const defeaters: Defeater[] = [
  limit("mapie-efs", "os", "The relative hazard changed over time. A lack of event-free survival benefit does not prove equal overall survival."),
  limit("ifn-efs", "os", "This analysis cannot establish an overall survival benefit. Many people assigned to interferon never started it or stopped early.", "open",
    abstract("26033801", "EURAMOS-1 good response", "A considerable proportion of patients never started IFN-α-2b or stopped prematurely. Long-term follow-up for events and survival continues.")),
  limit("mtp-os", "age", "The European assessment covers ages two to 30 at diagnosis. The survival result does not establish benefit for people diagnosed after age 30.", "open",
    { claim: "bone-reg-eu-mifamurtide" }),
  limit("mtp-os", "factorial", "The analysis pooled chemotherapy groups with and without ifosfamide. Event-free survival showed only a trend. The result cannot establish the benefit with MAP alone.", "open",
    abstract("18235123", "INT-0133 factorial analysis", "In the current analysis, there was no evidence of interaction, and we were able to examine each intervention separately. The chemotherapy regimens resulted in similar EFS and overall survival. There was a trend toward better EFS with the addition of MTP (P = .08).")),
  limit("rego-control", "os", "REGOBONE was a non-comparative phase II study despite random allocation. Short-term control cannot establish an overall survival benefit.", "open",
    abstract("30477937", "REGOBONE primary endpoint", "The primary endpoint was the proportion of patients without disease progression at 8 weeks.")),
  limit("sarc-pfs", "os", "People on placebo could switch to regorafenib at progression. SARC024 did not establish an overall survival benefit.", "open",
    abstract("31013172", "SARC024 survival analysis", "In the context of the crossover design, there was no statistically significant difference in overall survival.")),
  ...["cabo-osteo", "cabo-ewing"].flatMap(key => [
    limit(key + "-orr", "no-control", "CABONE had no control group. Responses cannot establish a comparative benefit or an improvement in overall survival."),
    limit(key + "-lung", "no-control", "Without a control group the study cannot estimate the excess risk of a collapsed lung from cabozantinib."),
  ]),
  limit("int-efs", "scope", "The older regimen included dactinomycin. The metastatic subgroup did not show the same event-free survival benefit.", "residual",
    abstract("12594313", "INT-0091 metastatic subgroup", "There was no significant difference in five-year event-free survival between the treatment groups (P=0.81).")),
  limit("interval-efs", "os", "The interval comparison concerned localised disease. Event-free survival alone does not establish an overall survival advantage."),
  limit("euro-efs", "os", "The trial compared whole strategies across stages. The event-free survival rates cannot isolate the induction drugs or establish an overall survival benefit."),
  limit("vtc-efs", "os", "Similar event-free survival rates do not prove equivalence. The trial assessed overall survival separately.", "residual"),
  ...["vtc-efs", "vtc-os"].map(key => limit(key, "erratum",
    "The journal published a correction to the AEWS1031 report. The PubMed notice does not say what changed. Check the corrected report before quoting these rates.", "residual",
    abstract("35839523", "AEWS1031 correction, PubMed ErratumFor reference", "J Clin Oncol. 2021 Dec 20;39(36):4029-4038. doi: 10.1200/JCO.21.00358."))),
  limit("high-risk-os", "scope", "This result applies to selected high-risk patients after VIDE. It does not establish the benefit of high-dose treatment after interval-compressed VDC/IE.", "open",
    abstract("30188789", "Localised high-risk consolidation", "BuMel improved EFS and OS when given after vincristine, ifosfamide, doxorubicin, and etoposide induction in localized ES with predefined high-risk factors.")),
  limit("pulmonary-os", "radiation", "Only the standard group had whole-lung irradiation. The trial also excluded some people needing radiation to the primary tumour because of the risk with busulfan.", "residual",
    abstract("31553693", "R2Pulm radiotherapy restrictions", "Selected patients requiring radiotherapy to an axial primary site were excluded from randomization to avoid excess organ toxicity from interaction between radiotherapy and busulfan.")),
];
