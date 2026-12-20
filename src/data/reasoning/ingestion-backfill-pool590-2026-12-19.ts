import batch from "../paper-results-fulltext-pool590-2026-12-19.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const gynPop = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const gbmPop = {
  cancer: "glioblastoma",
  mgmtMethylation: ["unmethylated"],
  gbmSetting: ["initial"],
} as const satisfies Situation;

const cipnPop = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant", "adjuvant-after-primary-surgery"],
} as const satisfies Situation;

const additions = {
  "cup-treatment": {
    cohorts: [
      { id: "p590-38471508-safety", n: 23, description: "Knisely, all patients with recurrent gynaecological malignancies and peritoneal carcinomatosis who received at least one dose of intraperitoneal nivolumab alone or with ipilimumab" },
      { id: "p590-38471508-eval", n: 16, description: "Knisely, efficacy-evaluable patients with recurrent gynaecological malignancies completing the dose-limiting toxicity window" },
      { id: "p590-38471508-rp2d", n: 6, description: "Knisely, efficacy-evaluable patients treated at the highest combination dose of intraperitoneal nivolumab plus ipilimumab" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      { id: "p590-30568305-enrolled", n: 10, description: "Keskin, enrolled patients with newly diagnosed MGMT-unmethylated glioblastoma planned for personalised neoantigen vaccination after surgery and radiotherapy" },
      { id: "p590-30568305-vax", n: 8, description: "Keskin, vaccinated patients with newly diagnosed MGMT-unmethylated glioblastoma receiving personalised neoantigen peptide vaccine with poly-ICLC" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "breast-survivorship": {
    cohorts: [
      { id: "p590-38060077-stop", n: 51, description: "CONTRoL, first seventeen randomised triplets evaluated when the adaptive stopping criterion was met" },
      { id: "p590-38060077-all", n: 63, description: "CONTRoL, all patients with early breast cancer randomised to compression therapy, cryotherapy or loose placebo garments during taxane chemotherapy" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  gynAll: {
    slice: "cup-treatment",
    population: gynPop,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Intraperitoneal nivolumab monotherapy lead-in or combination intraperitoneal nivolumab plus ipilimumab in recurrent gynaecological malignancies with peritoneal carcinomatosis",
  },
  gynRp2d: {
    slice: "cup-treatment",
    population: gynPop,
    intervention: ["nivolumab", "ipilimumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Recommended combination dose of intraperitoneal nivolumab plus ipilimumab in recurrent gynaecological malignancies with peritoneal carcinomatosis",
  },
  gbmVax: {
    slice: "glioblastoma-mgmt",
    population: gbmPop,
    intervention: ["neovax"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Personalised neoantigen peptide vaccine (NeoVax) with poly-ICLC after surgery and conventional radiotherapy without temozolomide",
  },
  cipnComp: {
    slice: "breast-survivorship",
    population: cipnPop,
    intervention: [{ kind: "strategy", id: "compression-therapy" }],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Compression gloves and socks during taxane chemotherapy in early breast cancer",
  },
  cipnCryo: {
    slice: "breast-survivorship",
    population: cipnPop,
    intervention: [{ kind: "strategy", id: "cryotherapy" }],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Frozen-glove and sock cryotherapy during taxane chemotherapy in early breast cancer",
  },
  cipnPlac: {
    slice: "breast-survivorship",
    population: cipnPop,
    intervention: [{ kind: "strategy", id: "loose-placebo-garments" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Loose non-compressive placebo gloves and socks during taxane chemotherapy in early breast cancer",
  },
  cipnAll: {
    slice: "breast-survivorship",
    population: cipnPop,
    intervention: [{ kind: "strategy", id: "compression-therapy" }, { kind: "strategy", id: "cryotherapy" }],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Compression garments, frozen-glove cryotherapy, or loose placebo garments during taxane chemotherapy in early breast cancer",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  gynSafety: "Small single-centre dose-finding study pooling single-agent intraperitoneal nivolumab and combination cohorts across ovarian, uterine and cervical cancers; a planned ovarian expansion cohort was not completed owing to funding changes.",
  gynEff: "Small single-centre dose-finding study pooling single-agent and combination cohorts across ovarian, uterine and cervical cancers; patients who stopped during the first cycle for rapid progression or death were excluded from the efficacy-evaluable set, and the text does not state separately whether survival curves included non-evaluable patients.",
  gynRp2d: "Exploratory dose-cohort subset from a small single-centre study across mixed gynaecological cancers; the planned expansion cohort was not completed owing to funding changes.",
  gbmFeas: "Very small single-centre early study without temozolomide; manufacturing and delivery took longer than the protocol feasibility target, and most vaccinated patients required dexamethasone during priming.",
  gbmSurv: "Very small single-centre early study without temozolomide and with no comparison group; cannot establish whether vaccination changed progression or survival.",
  cipnStop: "Unblinded single-centre adaptive selection trial designed to pick a leading intervention for a larger trial rather than to test formal superiority; participants knew when assigned to loose placebo garments, pandemic disruptions reduced adherence across arms, and the advantage narrowed once overrun patients were included.",
  cipnAll: "Unblinded single-centre adaptive selection trial not powered for formal superiority testing; participants knew when assigned to loose placebo garments, pandemic disruptions affected adherence across arms, and follow-up ended after six months.",
  cipnSec: "Secondary outcome from a small unblinded single-centre trial with missing data among patients who did not complete follow-up assessments and pandemic-related adherence disruptions.",
} as const;

const gynSet = "In Knisely’s study of intraperitoneal nivolumab alone or with ipilimumab for recurrent gynaecological malignancies with peritoneal carcinomatosis, ";
const gbmSet = "In Keskin’s study of personalised neoantigen vaccination (NeoVax) after surgery and radiotherapy for newly diagnosed MGMT-unmethylated glioblastoma, ";
const cipnSet = "In CONTRoL (Accordino) among patients with early breast cancer receiving taxane chemotherapy, ";

export const pool590 = definePool({
  pool: 590,
  prefix: "p590-",
  results: batch,
  additions,
  designs,
  limits,
  complete: true,
  rules: {
    kind: r => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: r => (r.id.startsWith("p590-38060077-") ? "rate-description" : "single-arm"),
    uncontrolled: {
      when: r => r.id.startsWith("p590-38471508-") || r.id.startsWith("p590-30568305-"),
      note: "This single-arm study had no concurrent control group. ",
    },
  },
  readings: [
    // PMID 38471508 — Knisely et al., Med 2024
    ["38471508-dlt", "gynAll", "adverse-event", "gynSafety",
      gynSet + "no dose-limiting toxicities occurred among 23 treated patients."],
    ["38471508-trae-any", "gynAll", "adverse-event", "gynSafety",
      gynSet + "treatment-related adverse events of any grade occurred in 13 of 23 safety-evaluable patients (56.5%)."],
    ["38471508-trae-g3", "gynAll", "adverse-event", "gynSafety",
      gynSet + "grade 3 or higher treatment-related and immune-related adverse events occurred in 2 of 23 safety-evaluable patients (8.7%)."],
    ["38471508-sae", "gynAll", "adverse-event", "gynSafety",
      gynSet + "serious adverse events occurred in 7 of 23 safety-evaluable patients (30.4%, 9 events total, including 1 possibly related grade 3 acute kidney injury)."],
    ["38471508-disc-tox", "gynAll", "treatment-discontinuation", "gynSafety",
      gynSet + "1 of 23 safety-evaluable patients discontinued study treatment because of symptomatic pancreatitis."],
    ["38471508-orr-eval", "gynAll", "objective-response", "gynEff",
      gynSet + "the objective response rate among 16 efficacy-evaluable patients was 18.8% (95% CI 4.0 to 45.6%), with 1 complete response (6.3%) and 2 partial responses (12.5%)."],
    ["38471508-orr-all", "gynAll", "objective-response", "gynEff",
      gynSet + "the objective response rate across all 23 treated patients was 13.0%."],
    ["38471508-orr-rp2d", "gynRp2d", "objective-response", "gynRp2d",
      gynSet + "the objective response rate among 6 efficacy-evaluable patients given the highest combination dose (nivolumab 3.0 mg/kg plus ipilimumab 1.0 mg/kg) was 33.3%."],
    ["38471508-pfs-median", "gynAll", "progression-free-survival", "gynEff",
      gynSet + "median progression-free survival among 16 efficacy-evaluable patients was 2.7 months (95% CI 2.6 to 3.0) at a median follow-up of 16.9 months."],
    ["38471508-pfs-1y", "gynAll", "progression-free-survival", "gynEff",
      gynSet + "the 1-year progression-free survival estimate among 16 efficacy-evaluable patients was 0.13 (95% CI 0.02 to 0.33)."],
    ["38471508-os-median", "gynAll", "overall-survival", "gynEff",
      gynSet + "median overall survival among 16 efficacy-evaluable patients was not reached at a median follow-up of 16.9 months (range 6.7 to 42.0 months)."],
    ["38471508-os-1y", "gynAll", "overall-survival", "gynEff",
      gynSet + "the 1-year overall survival estimate among 16 efficacy-evaluable patients was 0.77 (95% CI 0.62 to 0.86)."],
    ["38471508-os-2y", "gynAll", "overall-survival", "gynEff",
      gynSet + "the 2-year overall survival estimate among 16 efficacy-evaluable patients was 0.68 (95% CI 0.52 to 0.79)."],

    // PMID 30568305 — Keskin et al., Nature 2019
    ["30568305-boosters", "gbmVax", "treatment-received", "gbmFeas",
      gbmSet + "3 of 8 vaccinated patients completed both planned booster vaccinations after all 8 received the 5 priming doses."],
    ["30568305-disc-pd", "gbmVax", "treatment-discontinuation", "gbmFeas",
      gbmSet + "5 of 8 vaccinated patients discontinued vaccine therapy because of disease progression."],
    ["30568305-vaccinated", "gbmVax", "treatment-received", "gbmFeas",
      gbmSet + "8 of 10 enrolled patients received personalised neoantigen vaccination after 2 withdrew for insufficient actionable neoepitopes or disease progression after radiotherapy."],
    ["30568305-time-to-vax", "gbmVax", "time-to-treatment", "gbmFeas",
      gbmSet + "median time from surgery to first vaccination among 8 vaccinated patients was 19.9 weeks (range 17.1 to 24.7 weeks)."],
    ["30568305-pfs-median", "gbmVax", "progression-free-survival", "gbmSurv",
      gbmSet + "median progression-free survival among 8 vaccinated patients was 7.6 months from surgery."],
    ["30568305-os-median", "gbmVax", "overall-survival", "gbmSurv",
      gbmSet + "median overall survival among 8 vaccinated patients was 16.8 months from surgery, and all 8 died from progressive disease."],

    // PMID 38060077 — Accordino et al., Breast Cancer Res Treat 2024 (CONTRoL)
    ["38060077-success-stop-comp", "cipnComp", "adverse-event", "cipnStop",
      cipnSet + "neuropathy prevention success at twelve weeks in the stopping-rule cohort occurred in 11 of 17 patients (0.65, 95% CI 0.38 to 0.86) assigned to compression therapy."],
    ["38060077-success-stop-cryo", "cipnCryo", "adverse-event", "cipnStop",
      cipnSet + "neuropathy prevention success at twelve weeks in the stopping-rule cohort occurred in 7 of 17 patients (0.41, 95% CI 0.18 to 0.67) assigned to cryotherapy."],
    ["38060077-success-stop-plac", "cipnPlac", "adverse-event", "cipnStop",
      cipnSet + "neuropathy prevention success at twelve weeks in the stopping-rule cohort occurred in 7 of 17 patients (0.41, 95% CI 0.18 to 0.67) assigned to loose placebo garments."],
    ["38060077-success-all-comp", "cipnComp", "adverse-event", "cipnAll",
      cipnSet + "neuropathy prevention success at twelve weeks across all randomised patients including overrun occurred in 13 of 22 patients (0.59, 95% CI 0.36 to 0.79) assigned to compression therapy."],
    ["38060077-success-all-cryo", "cipnCryo", "adverse-event", "cipnAll",
      cipnSet + "neuropathy prevention success at twelve weeks across all randomised patients including overrun occurred in 9 of 20 patients (0.45, 95% CI 0.23 to 0.68) assigned to cryotherapy."],
    ["38060077-success-all-plac", "cipnPlac", "adverse-event", "cipnAll",
      cipnSet + "neuropathy prevention success at twelve weeks across all randomised patients including overrun occurred in 11 of 21 patients (0.52, 95% CI 0.30 to 0.74) assigned to loose placebo garments."],
    ["38060077-adherence", "cipnAll", "treatment-received", "cipnSec",
      cipnSet + "adherence to wearing assigned garments for at least 80% of infusions was 72.7% with compression (22 patients), 35.0% with cryotherapy (20 patients), and 76.2% with placebo (21 patients)."],
    ["38060077-ae-garment", "cipnCryo", "adverse-event", "cipnSec",
      cipnSet + "grade 1 intervention-related toxicity occurred in 2 of 20 patients assigned to cryotherapy, with no frostbite or cutaneous toxicity in any of the 63 randomised patients."],
    ["38060077-nail-12w", "cipnAll", "adverse-event", "cipnSec",
      cipnSet + "worsened nail toxicity at 12 weeks was reported by 46.7% with compression, 71.4% with cryotherapy, and 62.5% with placebo."],
    ["38060077-nail-24w", "cipnAll", "adverse-event", "cipnSec",
      cipnSet + "worsened nail toxicity at 24 weeks was reported by 53.8% with compression, 87.5% with cryotherapy, and 73.3% with placebo."],
  ],
});
