import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, claims, gogCisplatinUrl } from "./claims";
import { vul } from "./cohorts";

function open(claim: string, issue: string, statement: string, basis: Defeater["basis"],
  kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: claim + "-" + issue, kind, status: "open", target: { claim }, statement, basis };
}

const abstract = (label: string, pmid: string, text: string) =>
  ({ quote: { label, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn, text } });

/** Claims measured in one group, with nobody to compare against. Prognostic splits are not treatment effects. */
const uncontrolled = claims.filter(c => c.kind !== "prognosis" && !c.comparator?.length);

export const defeaters: Defeater[] = [
  ...uncontrolled.map(c =>
    open(c.id, "no-control", c.kind === "safety"
      ? "There was no control group. The study cannot measure how much the treatment changed this risk."
      : "There was no control group. Who entered the study and how the disease would have behaved anyway can affect the result.",
    c.evidence?.[0]?.result ? { result: c.evidence[0].result } : abstract(
      "Thigpen and colleagues, study design", "3754234",
      "Thirty-eight patients with advanced or recurrent squamous cell carcinoma of the vulva no longer amenable to control with surgery and/or radiotherapy were entered onto one of two phase II studies."),
    "undermining")),
  ...uncontrolled.filter(c => c.kind === "rate" && c.outcome?.endpoint !== "locoregional-recurrence"
    && c.outcome?.endpoint !== "overall-survival").map(c =>
    open(c.id, "surrogate", "A response on examination, on scans or under the microscope does not establish longer survival.",
      c.evidence?.[0]?.result ? { result: c.evidence[0].result } : { quote: {
        label: "Thigpen and colleagues, response results", url: gogCisplatinUrl, checkedOn,
        text: "Ten had stable disease, while the remaining 12 had increasing disease.",
      } })),
  open(vul("groinss-v-groin"), "selected-centres",
    "These results come from selected people treated by teams with quality control. They may not carry over to every hospital.",
    abstract("GROINSS-V I, authors' conclusion", "18281661",
      "We suggest that sentinel node dissection, performed by a quality-controlled multidisciplinary team, should be part of the standard treatment in selected patients with early-stage vulvar cancer.")),
  open(vul("groinss-v-lymphoedema"), "selection",
    "This was not a randomised comparison. The people who had more groin surgery were those whose sentinel node held cancer.",
    abstract("GROINSS-V I, groups compared", "18281661",
      "Short-term morbidity was decreased in patients after sentinel node dissection only when compared with patients with a positive sentinel node who underwent inguinofemoral lymphadenectomy (wound breakdown in groin: 11.7% v 34.0%, respectively; P < .0001; and cellulitis: 4.5% v 21.3%, respectively; P < .0001).")),
  open(vul("v2-micro"), "per-protocol",
    "This figure is for the 126 of 160 people with a small deposit who did receive radiotherapy.",
    abstract("GROINSS-V II, micrometastases", "34432481",
      "Among 160 patients with SN micrometastases, 126 received inguinofemoral radiotherapy, with an ipsilateral isolated groin recurrence rate at 2 years of 1.6%.")),
  open(vul("v2-macro"), "selection",
    "The study was not randomised. The protocol changed partway, after groin recurrences with radiotherapy alone.",
    abstract("GROINSS-V II, protocol amendment", "34432481",
      "In June 2010, with 91 SN-positive patients included, the stopping rule was activated because the isolated groin recurrence rate in this group went above our predefined threshold.")),
  open(vul("v2-lymphoedema"), "selection",
    "People were not assigned to these groin treatments by chance, so other differences may affect swelling.",
    abstract("GROINSS-V II, study design", "34432481",
      "GROINSS-V-II was a prospective multicenter phase-II single-arm treatment trial, including patients with early-stage vulvar cancer (diameter < 4 cm) without signs of lymph node involvement at imaging, who had primary surgical treatment (local excision with SN biopsy).")),
  open(vul("gog37-two-year"), "comparator",
    "The comparison was with removal of the pelvic nodes, using older radiotherapy methods. It was not a comparison with no further treatment.",
    abstract("GOG randomised trial, treatments given", "3785783",
      "Fifty-three of the 59 patients randomized to radiation therapy received a 4500- to 5000-rad tumor dose in five to 6.5 weeks bilaterally to the groins and to the midplane of the pelvis even if only unilateral positive groin nodes had been detected; no radiation was given to the central vulvar area.")),
  open(vul("gog37-two-year"), "subgroup",
    "The clearest benefit was with fixed or suspicious groin nodes, or two or more positive nodes. For others the authors called it uncertain.",
    abstract("GOG randomised trial, who benefited", "3785783",
      "The most dramatic survival advantage for radiation therapy was in patients who had either of the two major poor prognostic factors present; at this time, the benefit of radiation therapy for the remaining patients is uncertain.")),
  open(vul("ago-pfs"), "selection",
    "This was a look back at records. Case selection, missing data and different primary treatment can all affect the result.",
    { quote: { label: "AGO-CaRE-1, limitations", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4356703/", checkedOn,
      text: "Because of the retrospective design of our study, several limitations, especially the potential bias in case selection, missing data, and variations in primary management have to be acknowledged." } }),
  open(vul("ago-os"), "selection",
    "People given radiotherapy tended to be younger and fitter. Statistical adjustment cannot remove every such difference.",
    { quote: { label: "AGO-CaRE-1, who received treatment", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4356703/", checkedOn,
      text: "However, a consistent difference in age and performance status between treatment groups could be observed across subgroups revealing that patients of younger age and better constitution were more likely to receive adjuvant treatment than not." } }),
  open(vul("gog205-pcr"), "counts",
    "The paper prints 78% beside 29 of 34, which do not match. This page reports the counts.",
    abstract("GOG weekly cisplatin study, pathological response", "22079361",
      "Among these women there were 34 who underwent surgical biopsy and 29 (78%) who also had a complete pathological response.")),
  open(vul("kn158-survival"), "selected-patients",
    "The trial took people who were well enough to join and had tumours that could be measured. Survival in others may differ.",
    abstract("KEYNOTE-158 vulvar cohort, eligibility", "35361487",
      "Eligible patients had histologically or cytologically documented advanced vulvar SCC with prior treatment failure, measurable disease per RECIST v1.1, ECOG performance status 0-1, and a tumor sample available for biomarker analysis.")),
  open(vul("kn158-pdl1"), "assay-source",
    "The trial abstract does not name the PD-L1 test. A later review reports that it was the 22C3 pharmDx assay.",
    { quote: { label: "Maiorano and colleagues, systematic review of immunotherapy in vulvar cancer",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12294087/", checkedOn,
      text: "PD-L1 expression was assessed using the PD-L1 IHC 22C3 pharmDx assay, with PD-L1 positivity defined as a combined positive score (CPS) ≥ 1, and 83.2% of patients had PD-L1-positive tumors." } }),
  open(vul("cm358-orr"), "hpv-selection",
    "People whose tumour was known to be HPV-negative could not join. The result may not apply to HPV-negative cancer.",
    abstract("CheckMate 358, eligibility", "31487218",
      "Although patients with unknown human papillomavirus status were enrolled, patients known to have human papillomavirus-negative tumors were ineligible.")),
  open(vul("paclitaxel-response"), "cell-type",
    "The abstract does not say that every tumour was a squamous cell carcinoma.",
    abstract("EORTC paclitaxel study, population", "19487487",
      "In this phase II study, patients with advanced vulvar cancer received paclitaxel (Taxol) every 3 weeks for up to 10 cycles.")),
  open(vul("cormio-response"), "small-series",
    "Only a small group was assessed, so the true response rate is very uncertain. The abstract does not say every tumour was squamous.",
    abstract("Cormio and colleagues, population", "19923866",
      "Sixteen women with a median age of 65 years (range 43-79) with recurrent vulvar carcinoma were enrolled in the study.")),
];
