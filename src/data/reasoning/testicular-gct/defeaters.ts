import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims-absence";
import { tgctId } from "./cohorts";

const pm = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const quote = (label: string, pmid: string, text: string) => ({ quote: { label, url: pm(pmid), text, checkedOn } });

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string,
  status: Defeater["status"] = "residual", kind: Defeater["kind"] = "undercutting"): Defeater {
  return { id: tgctId(id), kind, status, target: { claim: tgctId(claim) }, statement, basis };
}

const noControl = (claim: string, basis: Defeater["basis"]) => limit(claim + "-no-control", claim, basis,
  "There was no control group, so the figure cannot show how this compares with any other choice.", "open");

const surveillanceDesign = quote("Surveillance series design", "25135991",
  "Retrospective study including data from 2,483 clinical stage I (CSI) patients, 1,139 CSI nonseminoma and 1,344 CSI seminoma managed with active surveillance, with the majority treated between 1998 and 2010.");
const oneCycleDesign = quote("111 study design", "31901440",
  "A total of 246 patients with vascular invasion-positive stage 1 NSGCTT or combined seminoma + NSGCTT were centrally registered in a single-arm prospective study.");
const semsDesign = quote("SEMS design", "36913642",
  "Surgery in early metastatic seminoma is a prospective phase II single-arm, multi-institutional trial of RPLND as first-line treatment for testicular seminoma with clinically low-volume retroperitoneal lymphadenopathy.");
const sakkDesign = quote("SAKK 01/10 design", "36228644",
  "In the single-arm, multicentre, phase 2 SAKK 01/10 trial, patients with stage IIA or IIB classic seminoma (either at primary diagnosis or at relapse during active surveillance for stage I) were enrolled at ten centres of the Swiss Group for Clinical Cancer Research and ten centres of the German Testicular Cancer Study Group.");
const tipDesign = quote("Second-line TIP design", "16170162",
  "Forty-six patients with progressive metastatic GCTs were treated with paclitaxel and ifosfamide plus cisplatin (TIP) as second-line therapy.");

export const defeaters: Defeater[] = [
  noControl("surv-seminoma-relapse", surveillanceDesign),
  noControl("surv-nsgct-relapse", surveillanceDesign),
  noControl("surv-dss-5y", surveillanceDesign),
  noControl("111-recurrence-2y", oneCycleDesign),
  noControl("sems-rfs-2y", semsDesign),
  limit("sems-anejaculation", "sems-short-complications", quote("SEMS longer-term complications", "36913642",
    "Four patients (7%) experienced short-term complications, and four patients experienced long-term complications including incisional hernia (1) and anejaculation (3)."),
  "The short-term figure leaves out lasting complications. Three people could no longer ejaculate after surgery."),
  noControl("sakk-pfs-3y", sakkDesign),
  noControl("tip-cr", tipDesign),
  noControl("tip-pfs-2y", tipDesign),

  limit("sakk-target", "sakk-pfs-3y", quote("SAKK 01/10 primary endpoint", "36228644",
    "With a target progression-free survival of 95% at 3 years, the primary endpoint was not met."),
  "The trial did not reach the target it had set for itself.", "open", "rebutting"),

  limit("te19-dose", "te19-rfr-hr", quote("MRC TE19 carboplatin dose", "21282539",
    "Patients receiving at least 99% of the 7 × AUC dose had a 5-year RFR of 96.1% (95% CI, 93.4% to 97.7%) compared with 92.6% (95% CI, 88.0% to 95.5%) in those who received lower doses (HR, 0.51; 95% CI, 0.24 to 1.07; P = .08)."),
  "People who received the full calculated dose tended to relapse less often than people who received less, so the way the dose is worked out matters."),

  limit("dewit-bound", "dewit-pfs-2y", quote("BEP cycles equivalence rule", "11250991",
    "Equivalence for three versus four cycles is claimed because both the upper and lower bounds of the 80% CL are less than 5%."),
  "The trial used 80% confidence limits. A higher confidence level would make equivalence harder to establish."),

  limit("culine-power", "culine-os", quote("GETUG T93BP power", "17351252",
    "As the trial was underpowered for survival analyses, conclusive data would require a larger randomized trial."),
  "The trial was too small to compare survival reliably.", "open", "undermining"),
  limit("culine-nsgct-only", "culine-efs-4y", quote("GETUG T93BP population", "17351252",
    "High cure rates are expected in good-risk metastatic nonseminomatous germ-cell tumor (NSGCT) patients with bleomycin, etoposide and cisplatin."),
  "Only people with non-seminoma were enrolled, so using the four-cycle regimen for seminoma rests on other knowledge."),

  limit("getug13-survival", "getug13-pfs-5y-hr", { result: tgctId("getug13-os-hr") },
    "The delay in progression has not been shown to lengthen life: the survival difference could be chance.", "open"),

  limit("igcccg-ns-era", "igcccg-ns-poor-os", quote("IGCCCG Update non-seminoma data", "33822655",
    "Data on 9,728 men with metastatic nonseminomatous germ cell tumors treated with cisplatin- and etoposide-based first-line chemotherapy between 1990 and 2013 were collected from 30 institutions or collaborative groups in Europe, North America, and Australia."),
  "The figures pool people treated over many years with different regimens, so they are a benchmark and not the effect of any one regimen."),
  limit("igcccg-ns-erratum", "igcccg-ns-good-os", { result: tgctId("igcccg-ns-good-os") },
    "The journal published an erratum to this report. Its text was not retrieved for this record, so check it before quoting a figure."),
];
