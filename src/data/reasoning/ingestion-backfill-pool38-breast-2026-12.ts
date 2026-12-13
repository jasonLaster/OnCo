import { paperResults } from "../paper-results";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const makeSlice = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, claims: [], bindings: [], defeaters: [] });
const metastatic = makeSlice([
  { id: "p38-match-all", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy", n: 75 },
  { id: "p38-match-response", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable for response", n: 70, containedIn: "p38-match-all" },
  { id: "p38-match-brca", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable patients with a germline or somatic BRCA1/2 mutation", n: 13, containedIn: "p38-match-response" },
  { id: "p38-match-germline", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable patients with a germline BRCA1/2 mutation", n: 10, containedIn: "p38-match-brca" },
  { id: "p38-match-wild", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable patients with no germline or somatic BRCA1/2 mutation", n: 55, containedIn: "p38-match-response" },
  { id: "p38-match-hrr", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable patients with a pathogenic alteration in another repair gene and no BRCA mutation", n: 6, containedIn: "p38-match-wild" },
  { id: "p38-match-neither", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, evaluable patients with neither a BRCA mutation nor another homologous recombination repair mutation", n: 48, containedIn: "p38-match-wild" },
  { id: "p38-match-safety", trial: "plasmamatch", description: "plasmaMATCH cohort E, advanced triple-negative breast cancer on the most recent biopsy, patients who started treatment", n: 72, containedIn: "p38-match-all" },
]);
const endocrine = makeSlice([
  { id: "p38-kat-mono", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, PF-07248144 alone", n: 35 },
  { id: "p38-kat-combo", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, PF-07248144 plus fulvestrant", n: 43 },
  { id: "p38-kat-second", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, combination group with second-line therapy", n: 23, containedIn: "p38-kat-combo" },
  { id: "p38-kat-later", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, combination group with third-line or later therapy", n: 20, containedIn: "p38-kat-combo" },
  { id: "p38-kat-mut", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, combination group with an ESR1 mutation", n: 24, containedIn: "p38-kat-combo" },
  { id: "p38-kat-wt", trial: "nct04606446", description: "Phase 1 study in ER-positive, HER2-negative metastatic breast cancer after a CDK4/6 inhibitor, combination group with wild-type ESR1", n: 18, containedIn: "p38-kat-combo" },
  { id: "p38-db-er-low-group", trial: "destiny-breast04", description: "DESTINY-Breast04, previously treated HER2-low advanced breast cancer, ER staining of 1% to 10%", containedIn: "mhrpos-db04" },
  { id: "p38-db-er-high-group", trial: "destiny-breast04", description: "DESTINY-Breast04, previously treated HER2-low advanced breast cancer, ER staining above 10%", containedIn: "mhrpos-db04" },
  { id: "p38-db-safety", trial: "destiny-breast04", description: "DESTINY-Breast04, previously treated HER2-low advanced breast cancer, patients receiving at least one dose", containedIn: "mhrpos-db04" },
]);
const early = makeSlice([
  { id: "p38-ip-positive", trial: "impassion031", description: "IMpassion031, untreated stage II or III triple-negative breast cancer, PD-L1 positive", containedIn: "impassion-follow-up-efs-cohort" },
  { id: "p38-ip-surgery", trial: "impassion031", description: "IMpassion031, untreated stage II or III triple-negative breast cancer, PD-L1 positive and underwent surgery", containedIn: "p38-ip-positive" },
  { id: "p38-ip-negative", trial: "impassion031", description: "IMpassion031, untreated stage II or III triple-negative breast cancer, PD-L1 negative", containedIn: "impassion-follow-up-efs-cohort" },
  { id: "p38-ip-safety", trial: "impassion031", description: "IMpassion031, untreated stage II or III triple-negative breast cancer, patients who started neoadjuvant therapy", containedIn: "impassion-follow-up-efs-cohort" },
]);

// Both phase 1 dose groups were uncontrolled. The combination pooled parts 1B and 2B.
const kat: Situation = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-later-line"] };
const low: Situation = { cancer: "breast-cancer", her2LowStatus: ["her2-low"] };
const breast04 = {
  slice: endocrine, intervention: ["trastuzumab-deruxtecan"], comparatorKind: "active" as const,
  regimen: "Trastuzumab deruxtecan versus physician’s choice of chemotherapy after prior chemotherapy",
  assay: "VENTANA HER2/neu (4B5) assay (Roche Diagnostics) with INFORM HER2 Dual ISH DNA Probe Cocktail for IHC 2+",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparatorKind" | "regimen" | "assay"> & {
  situation: Situation;
  slice: SliceAddition;
};
const designs = {
  match: {
    slice: metastatic, situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"] },
    intervention: ["olaparib", "ceralasertib"], comparatorKind: "none",
    regimen: "Olaparib plus ceralasertib for advanced triple-negative disease on the most recent biopsy",
  },
  mono: {
    slice: endocrine, situation: kat, intervention: ["pf-07248144"], comparatorKind: "none",
    regimen: "PF-07248144 monotherapy at the expansion dose",
  },
  combo: {
    slice: endocrine, situation: kat, intervention: ["pf-07248144", "fulvestrant"], comparatorKind: "none",
    regimen: "PF-07248144 at the expansion dose with fulvestrant",
  },
  ip: {
    slice: early, situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II", "III"], phase: ["neoadjuvant"] },
    intervention: ["atezolizumab"], comparatorKind: "placebo",
    regimen: "Atezolizumab or placebo with neoadjuvant chemotherapy, with atezolizumab continued after surgery in the experimental group",
    assay: "VENTANA SP142 immunohistochemistry assay (immune cells, 1% threshold)",
  },
  db: { ...breast04, situation: low },
  dbPos: { ...breast04, situation: { ...low, receptorStatus: ["hr-positive-her2-negative"] } },
  dbNeg: { ...breast04, slice: metastatic, situation: { ...low, receptorStatus: ["triple-negative"] } },
} satisfies Record<string, Design>;

const limits = {
  threshold: "The trial required at least 13 responses among the first 69 evaluable patients. The combination fell short of that threshold.",
  diagnosis: "This post hoc comparison grouped patients by diagnosis. The Fisher test compares response rates within one treatment group and cannot show a treatment interaction.",
  brca: "These planned subgroups were small. The germline group also contributes to the combined mutation group, and the trial made no formal comparison between them.",
  repair: "The analysis excluded patients with BRCA mutations and required other repair gene results. Few responses make these estimates uncertain.",
  censor: "The study censored progression that did not meet RECIST criteria. That choice can affect the estimated time without progression.",
  deaths: "This is a count of deaths at the analysis date. Follow-up varied, so the proportion cannot be read as survival at a fixed time.",
  matchToxicity: "Only patients who started treatment contributed to safety. Events during treatment may have other causes.",
  matchDose: "Dose changes were allowed for toxicity. These counts cannot show whether changing the dose affected tumour response.",
  matchStop: "The reasons for stopping included infection as well as other adverse effects. The report cannot isolate the contribution of either drug.",
  katResponse: "Tumour response was exploratory during dose escalation and secondary during expansion. The groups differed in prior therapy and cannot establish the added effect of fulvestrant.",
  katTime: "The investigators assessed progression. The report describes when scans began but does not explicitly define the starting point for progression-free survival.",
  katBlood: "The trial required adequate blood counts at entry. These rates may differ for people with impaired bone marrow function.",
  katSafety: "The investigators attributed these events to treatment. They counted all events during treatment separately, regardless of cause.",
  katDose: "Neutropenia contributed to dose changes. This observation cannot show how dose reductions affect tumour control.",
  katLines: "This exploratory comparison by treatment line involved small groups with different treatment histories.",
  katGene: "This post hoc analysis required a baseline circulating DNA result. The study did not test whether mutation status changed the treatment effect.",
  ipPrimary: "The follow-up paper restates the primary analysis. A complete response at surgery cannot by itself establish longer survival.",
  ipMarker: "PD-L1 status was a stratification factor. The report gives no interaction test showing that the effect of atezolizumab differed by PD-L1 status.",
  ipTime: "The trial was powered for response at surgery. The final event-free survival analysis was descriptive and included outcomes after further treatment.",
  ipSurvival: "Survival was a secondary endpoint in a subgroup. The wide confidence interval allows both benefit and harm, and no interaction test establishes a different effect by PD-L1 status.",
  ipFirst: "The table counts first events in the event-free survival analysis. A recurrence after another event does not contribute to this count.",
  ipBefore: "Both groups received chemotherapy before surgery. Events during this phase cannot be attributed to one drug alone.",
  ipAfter: "Only the atezolizumab group continued study immunotherapy after surgery. Overall safety counts cover different durations of treatment.",
  ipFatal: "These deaths occurred during the study. The authors report no treatment-related deaths with atezolizumab.",
  ipSpecial: "Events of special interest include several diagnoses. Counts overlap with other adverse event categories and should not be added to them.",
  ipStop: "Stopping any treatment component could qualify. This outcome does not isolate discontinuation of atezolizumab itself.",
  dbRead: "Investigators knew treatment assignment. Independent central review ended after the primary analysis, so this update uses a different assessment.",
  dbNext: "Progression on the next treatment also depends on which therapy patients received after leaving the study regimen.",
  dbHr: "This secondary outcome concerns the hormone receptor-positive subgroup. Some patients had been assigned to the wrong receptor stratum at randomisation.",
  dbNeg: "The hormone receptor-negative analysis was exploratory. The small subgroup and wide survival interval leave the size of any benefit uncertain.",
  dbEr: "The oestrogen receptor analysis was exploratory. Separate estimates cannot establish different treatment effects without an interaction test.",
  dbExposure: "The groups spent different lengths of time on therapy. These patient counts do not adjust for the longer exposure to trastuzumab deruxtecan.",
  dbFatal: "These events were associated with death. Investigators attributed only some deaths to the study treatment.",
  dbLung: "The trial excluded suspected lung inflammation and prior noninfectious lung inflammation treated with steroids. The updated review reclassified one severe case as fatal.",
  dbBlood: "The control group received several different chemotherapy drugs. The pooled rate need not apply to any particular drug.",
  dbMarker: "The authors described consistency across HER2 staining categories without reporting an interaction test in this update.",
};

const rows: [string, keyof typeof designs, Endpoint, string, keyof typeof limits][] = [
  ["p38-match-pfs", "match", "progression-free-survival", "Median progression-free survival from cohort entry was 4.3 months with olaparib plus ceralasertib.", "censor"],
  ["p38-match-deaths", "match", "overall-survival", "At a median follow-up of 18.3 months, 45 of 75 participants in plasmaMATCH cohort E had died.", "deaths"],
  ["p38-match-orr", "match", "objective-response", "In plasmaMATCH, 12 of 70 evaluable patients responded to olaparib plus ceralasertib, below the study’s activity threshold.", "threshold"],
  ["p38-match-adjusted", "match", "objective-response", "The two-stage analysis estimated a response rate of 18.1% with olaparib plus ceralasertib.", "threshold"],
  ["p38-match-diagnosis", "match", "objective-response", "Response occurred in 1 of 16 patients with other breast cancer subtypes at diagnosis and 10 of 52 with triple-negative disease at diagnosis.", "diagnosis"],
  ["p38-match-brca", "match", "objective-response", "With olaparib plus ceralasertib, 3 of 13 patients with a germline or somatic BRCA1/2 mutation responded.", "brca"],
  ["p38-match-germline", "match", "objective-response", "With olaparib plus ceralasertib, 3 of 10 patients with a germline BRCA1/2 mutation responded.", "brca"],
  ["p38-match-wild", "match", "objective-response", "With olaparib plus ceralasertib, 9 of 55 patients with no germline or somatic BRCA1/2 mutation responded.", "brca"],
  ["p38-match-hrr", "match", "objective-response", "With olaparib plus ceralasertib, 2 of 6 patients with a pathogenic alteration in another repair gene and no BRCA mutation responded.", "repair"],
  ["p38-match-neither", "match", "objective-response", "With olaparib plus ceralasertib, 7 of 48 patients with neither a BRCA mutation nor another homologous recombination repair mutation responded.", "repair"],
  ["p38-match-any", "match", "adverse-event", "Treatment-emergent adverse events occurred in 69 of 72 patients treated in plasmaMATCH cohort E.", "matchToxicity"],
  ["p38-match-severe", "match", "adverse-event", "Grade 3 or higher treatment-emergent adverse events occurred in 32 of 72 patients treated in plasmaMATCH cohort E.", "matchToxicity"],
  ["p38-match-hypertension", "match", "adverse-event", "Grade 3 hypertension occurred in 14% of patients treated in plasmaMATCH cohort E.", "matchToxicity"],
  ["p38-match-anaemia", "match", "adverse-event", "Grade 3 anaemia occurred in 13% of patients treated in plasmaMATCH cohort E.", "matchToxicity"],
  ["p38-match-olaparib", "match", "treatment-received", "19 of 72 patients had their olaparib dose reduced.", "matchDose"],
  ["p38-match-ceralasertib", "match", "treatment-received", "14 of 72 patients had their ceralasertib dose reduced.", "matchDose"],
  ["p38-match-stop", "match", "treatment-discontinuation", "6 of 72 patients stopped treatment permanently because of adverse effects.", "matchStop"],

  ["p38-kat-mono-orr", "mono", "objective-response", "4 of 35 patients had a confirmed partial response with PF-07248144 alone.", "katResponse"],
  ["p38-kat-mono-pfs", "mono", "progression-free-survival", "Median progression-free survival was 3.3 months with PF-07248144 alone.", "katTime"],
  ["p38-kat-mono-severe", "mono", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 19 of 35 patients receiving PF-07248144 alone.", "katSafety"],
  ["p38-kat-mono-neutro", "mono", "adverse-event", "Grade 3 treatment-related neutropenia occurred in 12 of 35 patients receiving PF-07248144 alone.", "katBlood"],
  ["p38-kat-mono-neutro-four", "mono", "adverse-event", "Grade 4 treatment-related neutropenia occurred in 2 of 35 patients receiving PF-07248144 alone.", "katBlood"],
  ["p38-kat-mono-leukopenia", "mono", "adverse-event", "Grade 3 treatment-related leukopenia occurred in 4 of 35 patients receiving PF-07248144 alone.", "katBlood"],
  ["p38-kat-mono-anaemia", "mono", "adverse-event", "Grade 3 treatment-related anaemia occurred in 3 of 35 patients receiving PF-07248144 alone.", "katBlood"],
  ["p38-kat-mono-reduce", "mono", "treatment-received", "Treatment-related adverse events led to dose reductions in 45.7% of patients on PF-07248144 alone.", "katDose"],
  ["p38-kat-combo-orr", "combo", "objective-response", "13 of 43 patients had a confirmed partial response with PF-07248144 plus fulvestrant.", "katResponse"],
  ["p38-kat-combo-pfs", "combo", "progression-free-survival", "Median progression-free survival was 10.7 months with PF-07248144 plus fulvestrant.", "katTime"],
  ["p38-kat-combo-severe", "combo", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 25 of 43 patients receiving PF-07248144 plus fulvestrant.", "katSafety"],
  ["p38-kat-combo-neutro", "combo", "adverse-event", "Grade 3 treatment-related neutropenia occurred in 18 of 43 patients receiving PF-07248144 plus fulvestrant.", "katBlood"],
  ["p38-kat-combo-neutro-four", "combo", "adverse-event", "Grade 4 treatment-related neutropenia occurred in 1 of 43 patients receiving PF-07248144 plus fulvestrant.", "katBlood"],
  ["p38-kat-combo-leukopenia", "combo", "adverse-event", "Grade 3 treatment-related leukopenia occurred in 5 of 43 patients receiving PF-07248144 plus fulvestrant.", "katBlood"],
  ["p38-kat-combo-anaemia", "combo", "adverse-event", "Grade 3 treatment-related anaemia occurred in 4 of 43 patients receiving PF-07248144 plus fulvestrant.", "katBlood"],
  ["p38-kat-combo-reduce", "combo", "treatment-received", "Treatment-related adverse events led to dose reductions in 53.5% of patients on PF-07248144 plus fulvestrant.", "katDose"],
  ["p38-kat-second", "combo", "objective-response", "With PF-07248144 plus fulvestrant, 5 of 23 patients receiving second-line therapy responded.", "katLines"],
  ["p38-kat-later", "combo", "objective-response", "With PF-07248144 plus fulvestrant, 8 of 20 patients receiving third-line or later therapy responded.", "katLines"],
  ["p38-kat-mut", "combo", "objective-response", "With PF-07248144 plus fulvestrant, 8 of 24 patients with an ESR1 mutation responded.", "katGene"],
  ["p38-kat-wt", "combo", "objective-response", "With PF-07248144 plus fulvestrant, 5 of 18 patients with wild-type ESR1 responded.", "katGene"],

  ["p38-ip-pcr", "ip", "pathologic-complete-response", "In IMpassion031, 58% had a pathological complete response with atezolizumab plus chemotherapy and 41% with placebo plus chemotherapy.", "ipPrimary"],
  ["p38-ip-efs", "ip", "event-free-survival", "At two years, event-free survival was 85% with atezolizumab and 80% with placebo in IMpassion031.", "ipTime"],
  ["p38-ip-consistency", "ip", "event-free-survival", "The authors reported the same direction of the event-free survival estimate in both PD-L1 groups.", "ipMarker"],
  ["p38-ip-progress", "ip", "clinical-progression", "Primary tumour progression before surgery was the first event for 0 of 165 patients assigned atezolizumab and 4 of 168 assigned placebo.", "ipFirst"],
  ["p38-ip-local", "ip", "local-recurrence", "Local recurrence after surgery was the first event for 7 of 165 patients assigned atezolizumab and 2 of 168 assigned placebo.", "ipFirst"],
  ["p38-ip-regional", "ip", "locoregional-recurrence", "Regional recurrence after surgery was the first event for 3 of 165 patients assigned atezolizumab and 4 of 168 assigned placebo.", "ipFirst"],
  ["p38-ip-distant", "ip", "distant-metastasis", "Distant recurrence after surgery was the first event for 13 of 165 patients assigned atezolizumab and 19 of 168 assigned placebo.", "ipFirst"],
  ["p38-ip-pcr-positive", "ip", "pathologic-complete-response", "In PD-L1-positive disease, pathological complete response was 69% with atezolizumab and 49% with placebo.", "ipMarker"],
  ["p38-ip-os-positive", "ip", "overall-survival", "In PD-L1-positive disease, the overall survival hazard ratio for atezolizumab versus placebo was 0.71 with a 95% confidence interval of 0.26 to 1.91.", "ipSurvival"],
  ["p38-ip-dfs-positive", "ip", "disease-free-survival", "Among patients with PD-L1-positive disease who had surgery, the disease-free survival hazard ratio was 0.57 with a 95% confidence interval of 0.23 to 1.43.", "ipSurvival"],
  ["p38-ip-pcr-negative", "ip", "pathologic-complete-response", "In PD-L1-negative disease, pathological complete response was 48% with atezolizumab and 34% with placebo.", "ipMarker"],
  ["p38-ip-severe-pre", "ip", "adverse-event", "Grade 3 or 4 adverse events occurred in 103 of 164 patients on atezolizumab and 101 of 167 on placebo before surgery.", "ipBefore"],
  ["p38-ip-severe", "ip", "adverse-event", "Grade 3 or 4 adverse events occurred in 114 of 164 patients on atezolizumab and 104 of 167 on placebo across the study.", "ipAfter"],
  ["p38-ip-related-pre", "ip", "adverse-event", "Grade 3 or 4 treatment-related adverse events occurred in 93 of 164 patients on atezolizumab and 89 of 167 on placebo before surgery.", "ipBefore"],
  ["p38-ip-related", "ip", "adverse-event", "Grade 3 or 4 treatment-related adverse events occurred in 97 of 164 patients on atezolizumab and 90 of 167 on placebo across the study.", "ipAfter"],
  ["p38-ip-fatal", "ip", "adverse-event", "Grade 5 adverse events occurred in 1 of 164 patients on atezolizumab and 2 of 167 on placebo across the study.", "ipFatal"],
  ["p38-ip-stop", "ip", "treatment-discontinuation", "Adverse events leading to treatment discontinuation occurred in 41 of 164 patients on atezolizumab and 33 of 167 on placebo across the study.", "ipStop"],
  ["p38-ip-special-pre", "ip", "adverse-event", "Grade 3 or 4 adverse events of special interest occurred in 25 of 164 patients on atezolizumab and 20 of 167 on placebo before surgery.", "ipSpecial"],
  ["p38-ip-special", "ip", "adverse-event", "Grade 3 or 4 adverse events of special interest occurred in 28 of 164 patients on atezolizumab and 21 of 167 on placebo across the study.", "ipSpecial"],
  ["p38-ip-steroids", "ip", "adverse-event", "Adverse events of special interest requiring steroids occurred in 27 of 164 patients on atezolizumab and 17 of 167 on placebo across the study.", "ipSpecial"],

  ["p38-db-pfs", "db", "progression-free-survival", "In DESTINY-Breast04, investigators reported median progression-free survival of 8.8 months with trastuzumab deruxtecan and 4.2 months with chemotherapy.", "dbRead"],
  ["p38-db-pfs-hr", "db", "progression-free-survival", "The investigator-assessed hazard ratio for progression or death with trastuzumab deruxtecan versus chemotherapy was 0.36.", "dbRead"],
  ["p38-db-ihc", "db", "overall-survival", "The authors reported consistent efficacy across HER2 staining categories in the overall DESTINY-Breast04 cohort.", "dbMarker"],
  ["p38-db-next", "db", "progression-free-survival", "Median time from randomisation to progression on the next treatment or death was 15.4 months with trastuzumab deruxtecan and 9.7 months with chemotherapy.", "dbNext"],
  ["p38-db-positive-os", "dbPos", "overall-survival", "In hormone receptor-positive disease, median overall survival was 23.9 months with trastuzumab deruxtecan and 17.6 months with chemotherapy.", "dbHr"],
  ["p38-db-positive-pfs", "dbPos", "progression-free-survival", "In hormone receptor-positive disease, investigator-assessed median progression-free survival was 9.6 months with trastuzumab deruxtecan and 4.2 months with chemotherapy.", "dbRead"],
  ["p38-db-positive-pfs-hr", "dbPos", "progression-free-survival", "In hormone receptor-positive disease, investigators reported a progression or death hazard ratio of 0.37 for trastuzumab deruxtecan versus chemotherapy.", "dbRead"],
  ["p38-db-negative-os", "dbNeg", "overall-survival", "In hormone receptor-negative disease, median overall survival was 17.1 months with trastuzumab deruxtecan and 8.3 months with chemotherapy.", "dbNeg"],
  ["p38-db-negative-pfs", "dbNeg", "progression-free-survival", "In hormone receptor-negative disease, investigator-assessed median progression-free survival was 6.3 months with trastuzumab deruxtecan and 2.9 months with chemotherapy.", "dbRead"],
  ["p38-db-er-low-os", "dbPos", "overall-survival", "For tumours with ER staining of 1% to 10%, the death hazard ratio with trastuzumab deruxtecan versus chemotherapy was 0.40.", "dbEr"],
  ["p38-db-er-low-pfs", "dbPos", "progression-free-survival", "For tumours with ER staining of 1% to 10%, the progression or death hazard ratio with trastuzumab deruxtecan versus chemotherapy was 0.27.", "dbEr"],
  ["p38-db-er-high-os", "dbPos", "overall-survival", "For tumours with ER staining above 10%, the death hazard ratio with trastuzumab deruxtecan versus chemotherapy was 0.72.", "dbEr"],
  ["p38-db-er-high-pfs", "dbPos", "progression-free-survival", "For tumours with ER staining above 10%, the progression or death hazard ratio with trastuzumab deruxtecan versus chemotherapy was 0.37.", "dbEr"],
  ["p38-db-severe", "db", "adverse-event", "Grade 3 or higher adverse events occurred in 202 of 371 patients on trastuzumab deruxtecan and 116 of 172 on chemotherapy.", "dbExposure"],
  ["p38-db-serious", "db", "adverse-event", "Serious adverse events occurred in 108 of 371 patients on trastuzumab deruxtecan and 44 of 172 on chemotherapy.", "dbExposure"],
  ["p38-db-stop", "db", "treatment-discontinuation", "Adverse events leading to discontinuation occurred in 62 of 371 patients on trastuzumab deruxtecan and 14 of 172 on chemotherapy.", "dbExposure"],
  ["p38-db-pause", "db", "adverse-event", "Adverse events leading to treatment interruption occurred in 155 of 371 patients on trastuzumab deruxtecan and 73 of 172 on chemotherapy.", "dbExposure"],
  ["p38-db-reduce", "db", "adverse-event", "Adverse events leading to dose reduction occurred in 89 of 371 patients on trastuzumab deruxtecan and 65 of 172 on chemotherapy.", "dbExposure"],
  ["p38-db-fatal", "db", "adverse-event", "Adverse events associated with death occurred in 15 of 371 patients on trastuzumab deruxtecan and 5 of 172 on chemotherapy.", "dbFatal"],
  ["p38-db-neutro", "db", "adverse-event", "Grade 3 or higher drug-related neutropenia occurred in 14.6% on trastuzumab deruxtecan and 42.4% on chemotherapy.", "dbBlood"],
  ["p38-db-leuko", "db", "adverse-event", "Grade 3 or higher drug-related leukopenia occurred in 7.0% on trastuzumab deruxtecan and 19.2% on chemotherapy.", "dbBlood"],
  ["p38-db-ild", "db", "adverse-event", "Adjudicators identified drug-related lung inflammation in 45 of 371 patients on trastuzumab deruxtecan and 1 of 172 on chemotherapy.", "dbLung"],
  ["p38-db-ild-fatal", "db", "adverse-event", "Four of 371 patients on trastuzumab deruxtecan had fatal lung inflammation attributed to treatment.", "dbLung"],
];

const results = new Map(["37773077", "38824244", "40467898", "41062831"]
  .flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p38-") ? [[r.id, r] as const] : []));

for (const [result, design, endpoint, statement, key] of rows) {
  const r = results.get(result);
  if (!r || !("endpointType" in r)) throw new Error("Missing Pool 38 result " + result);
  const { slice, situation: base, comparatorKind, ...treatment }: Design = designs[design];
  const situation: Situation = { ...base };
  if (r.cohort === "p38-kat-mut") situation.esr1Mutation = ["mutated"];
  if (r.cohort === "p38-kat-wt") situation.esr1Mutation = ["wild-type"];
  const single = comparatorKind === "none";
  const safety = r.endpointType === "safety";
  const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
  const limit = limits[key];
  const applicability: Record<string, string> = {};
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const claim = result + "-claim";
  slice.bindings.push({ result, endpoint, population: situation, comparatorKind, ...treatment });
  slice.claims.push({
    id: claim, statement, situation, ...treatment, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : single || rate ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : safety ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  slice.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    status: single ? "open" : "residual", kind: "undercutting",
    statement: single ? "There was no concurrent control group. " + limit : limit,
  });
  if (!single && ["progression-free-survival", "pathologic-complete-response", "event-free-survival", "disease-free-survival"].includes(endpoint)) {
    slice.defeaters.push({
      id: result + "-surrogate", target: { claim }, basis: { result }, kind: "undermining", status: "open",
      statement: "This outcome alone cannot establish whether the treatment prolongs life.",
    });
  }
}

const additions: Record<string, SliceAddition> = {
  "metastatic-tnbc": metastatic,
  "metastatic-hrpos": endocrine,
  "tnbc-residual": early,
};

export function registerPool38([name, slice]: readonly [string, SliceAddition]) {
  const extra = additions[name];
  if (!extra) return;
  slice.cohorts.push(...extra.cohorts);
  slice.bindings.push(...extra.bindings);
  slice.claims.push(...extra.claims);
  slice.defeaters.push(...extra.defeaters);
}
