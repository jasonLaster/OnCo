import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims-absence";
import { accId } from "./cohorts";

const pm = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const quote = (label: string, pmid: string, text: string) => ({ quote: { label, url: pm(pmid), text, checkedOn } });
const result = (id: string) => ({ result: accId(id) });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  status: Defeater["status"] = "residual", kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: accId(id), kind, status, target: { claim: accId(claim) }, statement, basis };
}

const noControl = (claim: string, basis: Defeater["basis"]) => limit(claim + "-no-control", claim, basis,
  "There was no control group, so the figure cannot show how this compares with any other choice, or that it changes overall survival.", "open");

const confounded = (claim: string, basis: Defeater["basis"]) => limit(claim + "-confounded", claim, basis,
  "This looks back at records, so confounding is possible: people given mitotane may have differed from those not given it. A delay in recurrence is not proof of better overall survival.",
  "open", "undermining");

const cabozantinibDesign = quote("Cabozantinib trial design", "38608694",
  "This investigator-initiated, single-arm, phase 2 trial in adult patients (aged ≥18 years) with advanced adrenocortical carcinoma was done at the University of Texas MD Anderson Cancer Center (Houston, TX, USA).");
const pembrolizumabDesign = quote("Pembrolizumab trial design", "31533818",
  "This is a pre-specified cohort of a single-center, investigator-initiated, phase II clinical trial using pembrolizumab monotherapy in patients with rare malignancies.");
const nivolumabDesign = quote("Nivolumab trial design", "31276163", "Single-arm, multicenter, phase 2 clinical trial with two-stage design.");
const avelumabDesign = quote("Avelumab trial treatment", "30348224", "Fifty patients received avelumab and were followed for a median of 16.5 months.");
const henningDesign = quote("Gemcitabine series design", "29092062",
  "A total of 145 patients with advanced ACC were treated with GEM-based chemotherapy (132 with concomitant capecitabine).");
const sperone = quote("Gemcitabine trial enrolment", "20410174",
  "From 1998 to 2008, 28 patients with advanced ACC progressing after mitotane plus one or two systemic chemotherapy lines were enrolled.");
const terzoloDesign = quote("Italian and German series design", "17554118",
  "We performed a retrospective analysis involving 177 patients with adrenocortical cancer who had undergone radical surgery at 8 centers in Italy and 47 centers in Germany between 1985 and 2005.");
const berrutiLimit = quote("Long-term series limitation", "28324035", "The retrospective nature of the study is a major limitation.");
const calabreseDesign = quote("Single-centre series design", "30991359",
  "We retrospectively reviewed data from 152 non-metastatic ACC patients followed at the San Luigi Gonzaga Hospital: 100 patients were treated with adjuvant mitotane and 52 patients were left untreated following surgery.");

const marginGap = (claim: string, basis: Defeater["basis"]) => limit(claim + "-margin", claim, basis,
  "The people counted had complete or radical surgery. The result does not show what happens after an R1 resection or when the margin is unknown (RX).");

export const defeaters: Defeater[] = [
  noControl("cabo-pfs-4m", cabozantinibDesign),
  noControl("cabo-mpfs", cabozantinibDesign),
  noControl("cabo-trae", cabozantinibDesign),
  noControl("pembro-npr-27w", pembrolizumabDesign),
  noControl("pembro-orr", pembrolizumabDesign),
  noControl("pembro-trae", pembrolizumabDesign),
  noControl("nivo-mpfs", nivolumabDesign),
  noControl("avel-orr", avelumabDesign),
  noControl("avel-mpfs", avelumabDesign),
  noControl("avel-mos", avelumabDesign),
  noControl("henning-mpfs", henningDesign),
  noControl("henning-pr", henningDesign),
  noControl("henning-toxicity", henningDesign),
  noControl("sperone-nonprogression-4m", sperone),
  noControl("sperone-ttp", sperone),

  confounded("terzolo-hr-italy", terzoloDesign),
  confounded("berruti-rfs-italy", berrutiLimit),
  confounded("berruti-os-italy", berrutiLimit),
  confounded("calabrese-recurrence", calabreseDesign),
  confounded("calabrese-os", calabreseDesign),
  confounded("calabrese-os-ki67", calabreseDesign),
  marginGap("terzolo-hr-italy", terzoloDesign),
  marginGap("berruti-rfs-italy", berrutiLimit),
  marginGap("calabrese-recurrence", calabreseDesign),

  limit("guideline-rx", "ese-adjuvant-high-risk", { claim: accId("adiuvo-rfs-hr") },
    "The guideline words this as a suggestion and names an R1 resection. It does not say what to do when the margin is unknown (RX)."),
  limit("guideline-stage-iii-overlap", "ese-adjuvant-high-risk", result("adiuvo-rfs-hr"),
    "A stage III tumour removed completely with a Ki-67 of 10% or less also met the entry rules of the randomised trial, which found no significant gain, so the two point different ways for that group."),

  limit("adiuvo-early-stop", "adiuvo-rfs-hr", quote("ADIUVO interpretation", "37619579",
    "However, the study was discontinued prematurely due to slow recruitment and cannot rule out an efficacy of treatment."),
  "The trial stopped early for slow recruitment, so a benefit too small or too rare for it to detect cannot be ruled out.", "open", "undermining"),
  limit("adiuvo-os-few-deaths", "adiuvo-os-5y", result("adiuvo-os-5y"),
    "With very few deaths, this overall survival comparison says little either way."),

  limit("firmact-pfs-not-survival", "firmact-pfs-hr", result("firmact-os-hr"),
    "The delay in progression was not matched by a significant difference in overall survival.", "open"),
  limit("firmact-orr-not-survival", "firmact-orr", result("firmact-os-hr"),
    "More tumour shrinkage did not come with a significant difference in overall survival.", "open"),
  limit("firmact-crossover", "firmact-os-hr", quote("FIRM-ACT second-line treatment", "22551107",
    "Patients with disease progression received the alternative regimen as second-line therapy."),
  "People whose cancer progressed were given the other regimen, which may blur a difference in survival."),

  limit("cabozantinib-mitotane-level", "cabo-pfs-4m", quote("Cabozantinib trial mitotane rule", "38608694",
    "Patients who had used mitotane within 6 months of study participation were required to have a serum mitotane level of less than 2 mg/L."),
  "Anyone who had recently taken mitotane needed a blood level under 2 mg/L to join, so people with higher levels were not studied."),
  limit("nivolumab-stopped", "nivo-mpfs", { quote: { label: "ClinicalTrials.gov NCT02720484, why stopped", url: "https://clinicaltrials.gov/study/NCT02720484",
    text: "Study did not meet first stage requirements of interim analysis", checkedOn } },
  "The trial stopped after its first stage."),
  limit("avelumab-mitotane", "avel-orr", quote("Avelumab trial mitotane", "30348224",
    "Continuation of mitotane was permitted; however, mitotane levels during the study were not recorded."),
  "Some people stayed on mitotane and its blood levels were not recorded."),
  limit("sperone-fluorouracil", "sperone-nonprogression-4m", quote("Gemcitabine trial regimen", "20410174",
    "Mitotane administration was maintained in all cases."),
  "Everyone stayed on mitotane, and the first few had infused fluorouracil rather than capecitabine, so the figure is for the combination."),
];
