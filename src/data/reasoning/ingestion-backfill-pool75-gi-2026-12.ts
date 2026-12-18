import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./oesophageal-treatment/bindings";
import { first, escc, cpsOne, stained, highAdeno, highSq, lowSq, positiveSq } from "./oesophageal-treatment/situations";

// Europe PMC fullTextXML, SHA-256 before parsing. Table blocks read across rows in XML order.
// PMC12670541 c4c92a86f5434285bd45f20361a09147ed79ecf20b9b3253428b5c6ea1f85f4e
// PMC11077338 13eeafdd432dfdd0aa3e547e78f3ba392bf4b72006ee787fd8bbeb220f871c0e
// PMC7290945 26025eeaed59689ab05123da03f5d1b7a4fd75110f2765548acfdd15141bf12d
// PMC5119987 b09d7506fe61eed05d7dfb637b6cbbf5bb72eca6abe75653338d764b68b756cb

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

// Table 1 in PMC7290945 lists no total for four series and prints “11,4951” for Horkoff.
// The review-wide sample size belongs to the parent. Only unambiguous study counts enter rates.
const oes = addition([
  { id: "p75-k-one", description: "KEYNOTE-590, PD-L1 combined positive score (CPS) of at least one across histologies.", containedIn: "oes-key", trial: "keynote-590" },
  { id: "p75-k-ad", description: "KEYNOTE-590, adenocarcinoma.", containedIn: "oes-key", trial: "keynote-590" },
  { id: "p75-k-adone", description: "KEYNOTE-590, EAC PD-L1 CPS ≥1.", containedIn: ["p75-k-ad", "p75-k-one"], trial: "keynote-590" },
  { id: "p75-k-highadeno", description: "KEYNOTE-590, EAC PD-L1 CPS ≥10.", containedIn: ["p75-k-adone", "oes-key-high"], trial: "keynote-590" },
  { id: "p75-k-adlow", description: "KEYNOTE-590, EAC PD-L1 CPS <1.", containedIn: "p75-k-ad", trial: "keynote-590" },
  { id: "p75-k-squnderten", description: "KEYNOTE-590, ESCC PD-L1 CPS <10.", containedIn: "oes-key-sq", trial: "keynote-590" },
  { id: "p75-k-adunderten", description: "KEYNOTE-590, EAC PD-L1 CPS <10.", containedIn: "p75-k-ad", trial: "keynote-590" },
  { id: "p75-k-responders", description: "KEYNOTE-590, participants with an objective response.", containedIn: "oes-key", trial: "keynote-590" },
  { id: "p75-k-lesion", description: "KEYNOTE-590, participants with target lesion measurements.", containedIn: "oes-key", trial: "keynote-590" },
  { id: "p75-k-survivors", description: "KEYNOTE-590, observed survivors at five years.", containedIn: "oes-key", n: 17, trial: "keynote-590" },
  { id: "p75-k-surv-pem", description: "Five-year survivors assigned pembrolizumab plus chemotherapy.", containedIn: "p75-k-survivors", n: 12, trial: "keynote-590" },
  { id: "p75-cm-low", description: "CheckMate 648, tumour-cell PD-L1 below 1%.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-table-positive", description: "CheckMate 648 Table 2 response population with tumour-cell PD-L1 ≥1%. The chemotherapy header lists 157 people, whereas Table 1 lists 156.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-all-responders", description: "CheckMate 648, objective responders in the overall population group.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-pos-responders", description: "CheckMate 648, objective responders in the tumour-cell PD-L1 ≥1% group.", containedIn: ["p75-cm-table-positive", "p75-cm-all-responders"], trial: "checkmate-648" },
  { id: "p75-cm-low-responders", description: "CheckMate 648, objective responders in the tumour-cell PD-L1 <1% group.", containedIn: ["p75-cm-low", "p75-cm-all-responders"], trial: "checkmate-648" },
  { id: "p75-cm-young", description: "CheckMate 648, treated participants below age 65.", containedIn: "oes-cm-safety", trial: "checkmate-648" },
  { id: "p75-cm-older", description: "CheckMate 648, treated participants aged 65 or older.", containedIn: "oes-cm-safety", trial: "checkmate-648" },
  { id: "p75-cm-safety-0", description: "CheckMate 648, treated with nivolumab plus chemotherapy.", containedIn: "oes-cm-safety", n: 310, trial: "checkmate-648" },
  { id: "p75-cm-week-pos-0", description: "Response status at week 18 with nivolumab plus chemotherapy, tumour-cell PD-L1 ≥1%.", containedIn: "oes-cm-pos", trial: "checkmate-648" },
  { id: "p75-cm-week-all-0", description: "Response status at week 18 with nivolumab plus chemotherapy, overall population.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-week-low-0", description: "Response status at week 18 with nivolumab plus chemotherapy, tumour-cell PD-L1 <1%.", containedIn: "p75-cm-low", trial: "checkmate-648" },
  { id: "p75-cm-safety-1", description: "CheckMate 648, treated with nivolumab plus ipilimumab.", containedIn: "oes-cm-safety", n: 322, trial: "checkmate-648" },
  { id: "p75-cm-week-pos-1", description: "Response status at week 18 with nivolumab plus ipilimumab, tumour-cell PD-L1 ≥1%.", containedIn: "oes-cm-pos", trial: "checkmate-648" },
  { id: "p75-cm-week-all-1", description: "Response status at week 18 with nivolumab plus ipilimumab, overall population.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-week-low-1", description: "Response status at week 18 with nivolumab plus ipilimumab, tumour-cell PD-L1 <1%.", containedIn: "p75-cm-low", trial: "checkmate-648" },
  { id: "p75-cm-safety-2", description: "CheckMate 648, treated with chemotherapy alone.", containedIn: "oes-cm-safety", n: 304, trial: "checkmate-648" },
  { id: "p75-cm-week-pos-2", description: "Response status at week 18 with chemotherapy alone, tumour-cell PD-L1 ≥1%.", containedIn: "oes-cm-pos", trial: "checkmate-648" },
  { id: "p75-cm-week-all-2", description: "Response status at week 18 with chemotherapy alone, overall population.", containedIn: "oes-cm", trial: "checkmate-648" },
  { id: "p75-cm-week-low-2", description: "Response status at week 18 with chemotherapy alone, tumour-cell PD-L1 <1%.", containedIn: "p75-cm-low", trial: "checkmate-648" },
  { id: "p75-k-one-pem", description: "KEYNOTE-590, CPS ≥1 assigned pembrolizumab plus chemotherapy.", trial: "keynote-590", containedIn: "p75-k-one" },
  { id: "p75-k-placebo", description: "KEYNOTE-590, treated placebo recipients.", containedIn: "oes-key-safety", n: 370, trial: "keynote-590" },
]);
const gall = addition([
  { id: "p75-g", description: "Pyo and colleagues, cholecystectomy for presumed benign disease across 51 studies.", n: 436636 },
  { id: "p75-g-detection", description: "The 47 subsets reporting incidental cancer detection.", containedIn: "p75-g" },
  { id: "p75-g-rate-1", description: "Laparoscopic surgery in the detection analysis (21 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-rate-2", description: "Registry studies in the detection analysis (4 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-rate-3", description: "Individual hospitals in the detection analysis (43 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-rate-4", description: "Studies including the 1990s in the detection analysis (19 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-rate-5", description: "Studies including the 2000s in the detection analysis (21 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-rate-6", description: "Studies after 2010 in the detection analysis (6 subsets).", containedIn: "p75-g-detection" },
  { id: "p75-g-series-2", description: "Ahn 2016, Korea, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4629 },
  { id: "p75-g-series-3", description: "Aoki 2002, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 990 },
  { id: "p75-g-series-4", description: "Apodaca-Rueda 2017, Brazil, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 893 },
  { id: "p75-g-series-5", description: "Basak 2016, Turkey, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1747 },
  { id: "p75-g-series-6", description: "Braghetto 1999, Chile, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 6500 },
  { id: "p75-g-series-7", description: "Cavallaro 2012, Italy, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1480 },
  { id: "p75-g-series-8", description: "Chan 2003, Taiwan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1825 },
  { id: "p75-g-series-9", description: "Charfi 2018, Tunisia, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 20584 },
  { id: "p75-g-series-10", description: "Choi 2009, Korea, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 3145 },
  { id: "p75-g-series-13", description: "Dorobisz 2016, Poland, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 7314 },
  { id: "p75-g-series-14", description: "Duzkoylu 2015, Turkey, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 8698 },
  { id: "p75-g-series-15", description: "Ferrarese 2013, Italy, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 508 },
  { id: "p75-g-series-16", description: "Firat 2019, Turkey, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1112 },
  { id: "p75-g-series-17", description: "Genc 2011, Turkey, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 5164 },
  { id: "p75-g-series-18", description: "Geramizadeh 2018, Iran, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4872 },
  { id: "p75-g-series-19", description: "Glauser 2011, Switzerland, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 30960 },
  { id: "p75-g-series-20", description: "Goussous 2018, USA, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 5796 },
  { id: "p75-g-series-21", description: "Gulwani 2015, India, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 2926 },
  { id: "p75-g-series-23", description: "Ioannidis 2013, Greece, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1536 },
  { id: "p75-g-series-24", description: "Jha2018, India, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4800 },
  { id: "p75-g-series-25", description: "Kalita 2013, India, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4107 },
  { id: "p75-g-series-26", description: "Kim 2010, Korea, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 2607 },
  { id: "p75-g-series-27", description: "Koppatz 2018, Finland, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 2034 },
  { id: "p75-g-series-28", description: "Kwon 1997, Korea, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 527 },
  { id: "p75-g-series-29", description: "Kwon 2008, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1793 },
  { id: "p75-g-series-30", description: "Lundgren 2018, Sweden, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 36010 },
  { id: "p75-g-series-31", description: "Martins-Filho 2015, Brazil, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 2018 },
  { id: "p75-g-series-33", description: "Mitrovic 2010, Bosnia et al., cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 3007 },
  { id: "p75-g-series-34", description: "Mori 1997, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 456 },
  { id: "p75-g-series-35", description: "Nitta 2018, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 529 },
  { id: "p75-g-series-36", description: "Panebianco 2013, Italy, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1188 },
  { id: "p75-g-series-37", description: "Patel 2016, UK, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4027 },
  { id: "p75-g-series-38", description: "Pitt 2014, USA, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 91260 },
  { id: "p75-g-series-39", description: "Sarli 2000, Italy, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 2300 },
  { id: "p75-g-series-40", description: "Shimizu 2006, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1195 },
  { id: "p75-g-series-41", description: "Solaini 2014, UK, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 864 },
  { id: "p75-g-series-42", description: "Talreja 2016, Pakistan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 964 },
  { id: "p75-g-series-43", description: "Tantia 2009, India, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 3205 },
  { id: "p75-g-series-44", description: "Tatli 2017, Italy, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 341 },
  { id: "p75-g-series-45", description: "Tian 2015, China, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 7582 },
  { id: "p75-g-series-46", description: "Utsumi 2017, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 352 },
  { id: "p75-g-series-48", description: "Xu 2013, China, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 8005 },
  { id: "p75-g-series-49", description: "Yamamoto 2005, Japan, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 1663 },
  { id: "p75-g-series-50", description: "Yi 2013, China, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 14073 },
  { id: "p75-g-series-51", description: "Zhang 2015, China, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 11574 },
  { id: "p75-g-series-52", description: "Zhu 2015, China, cholecystectomies in Table 1.", containedIn: "p75-g-detection", n: 4014 },
  { id: "p75-g-cases", description: "Incidentally detected gallbladder cancers contributing stage or demographic data.", containedIn: "p75-g" },
  { id: "p75-g-ptis", description: "Studies reporting pTis (17 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-pt1", description: "Studies reporting pT1 (34 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-pt2", description: "Studies reporting pT2 (37 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-pt3", description: "Studies reporting pT3 (27 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-pt4", description: "Studies reporting pT4 (8 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-2", description: "Mean age at detection, Incidental cases (41 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-3", description: "Mean age at detection, Incidental cases, laparoscopic surgery (19 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-4", description: "Mean age at detection, Incidental cases, registry data (3 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-5", description: "Mean age at detection, Incidental cases, individual hospitals (38 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-6", description: "Mean age at detection, Overall group (17 subsets).", containedIn: "p75-g" },
  { id: "p75-g-demog-7", description: "Mean age at detection, Overall group, laparoscopic surgery (4 subsets).", containedIn: "p75-g" },
  { id: "p75-g-demog-8", description: "Mean age at detection, Overall group, individual hospitals (17 subsets).", containedIn: "p75-g" },
  { id: "p75-g-demog-10", description: "Female proportion at detection, Incidental cases (41 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-11", description: "Female proportion at detection, Incidental cases, laparoscopic surgery (19 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-12", description: "Female proportion at detection, Incidental cases, registry data (3 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-13", description: "Female proportion at detection, Incidental cases, individual hospitals (38 subsets).", containedIn: "p75-g-cases" },
  { id: "p75-g-demog-14", description: "Female proportion at detection, Overall group (23 subsets).", containedIn: "p75-g" },
  { id: "p75-g-demog-15", description: "Female proportion at detection, Overall group, laparoscopic surgery (6 subsets).", containedIn: "p75-g" },
  { id: "p75-g-demog-16", description: "Female proportion at detection, Overall group, individual hospitals (23 subsets).", containedIn: "p75-g" },
  { id: "p75-g-compare-0", description: "Age meta-regression across study groups.", containedIn: "p75-g" },
  { id: "p75-g-compare-1", description: "Female proportion meta-regression across study groups.", containedIn: "p75-g" },
  { id: "p75-g-survival", description: "Patients with incidental and non-incidental gallbladder cancer in the prognostic studies." },
  { id: "p75-g-prog-0", description: "Studies contributing overall survival.", containedIn: "p75-g-survival" },
  { id: "p75-g-prog-1", description: "The single study contributing pT2 and pT3 disease-free survival.", containedIn: "p75-g-survival" },
  { id: "p75-s", description: "Koshiol and colleagues, review of Salmonella exposure and gallbladder cancer, including the Chilean study." },
  { id: "p75-s-chile", description: "Chilean study, 39 cases, 40 gallstone controls and 39 population controls.", containedIn: "p75-s", n: 118 },
  { id: "p75-s-stone", description: "Gallbladder cancer cases compared with gallstone controls.", containedIn: "p75-s-chile", n: 79 },
  { id: "p75-s-population", description: "Gallbladder cancer cases compared with population controls.", containedIn: "p75-s-chile", n: 78 },
  { id: "p75-s-controls", description: "Gallstone controls compared with population controls.", containedIn: "p75-s-chile", n: 79 },
  { id: "p75-s-independent", description: "Initial meta-analysis of 16 independent study populations with 1109 cases.", containedIn: "p75-s" },
  { id: "p75-s-reduced", description: "Fourteen studies retained after excluding two outliers.", containedIn: "p75-s-independent" },
  { id: "p75-s-culture", description: "Combined bile or stool culture analyses.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-3", description: "VI antibody seropositivity (7 studies), grouped by detection method.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-4", description: "Bile culture (5 studies), grouped by detection method.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-5", description: "Stool culture (2 studies), grouped by detection method.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-6", description: "Self‐report (2 studies), grouped by detection method.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-8", description: "Stones (gallstones and/or bile duct) (10 studies), grouped by referent group.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-9", description: "General populationb (6 studies), grouped by referent group.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-10", description: "Hepatobiliary patients (4 studies), grouped by referent group.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-11", description: "Nonhepatobiliary patients and cadavers (6 studies), grouped by referent group.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-13", description: "Case–control (12 studies), grouped by study design.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-14", description: "Cohort (2 studies), grouped by study design.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-16", description: "Asia (8 studies), grouped by region.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-17", description: "Central/South America (4 studies), grouped by region.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-19", description: "Hospital (9 studies), grouped by population.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-20", description: "General (5 studies), grouped by population.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-22", description: "Crude/hand‐calculated (8 studies), grouped by statistical adjustment.", containedIn: "p75-s-reduced" },
  { id: "p75-s-stratum-23", description: "Adjusted (6 studies), grouped by statistical adjustment.", containedIn: "p75-s-reduced" },
  { id: "p75-s-samples-stools", description: "Chilean study subset providing stools for direct detection.", containedIn: "p75-s-chile" },
  { id: "p75-s-samples-tissue", description: "Chilean study subset providing tissue for direct detection.", containedIn: "p75-s-chile" },
  { id: "p75-s-samples-gallstones", description: "Chilean study subset providing gallstones for direct detection.", containedIn: "p75-s-chile" },
  { id: "p75-s-samples-bile", description: "Chilean study subset providing bile for direct detection.", containedIn: "p75-s-chile" },
  { id: "p75-s-nontyphi-tissue", description: "Chilean gallbladder cancer cases providing tissue.", containedIn: "p75-s-samples-tissue", n: 10 },
  { id: "p75-s-nontyphi-bile", description: "Chilean gallstone controls providing bile.", containedIn: "p75-s-samples-bile", n: 7 },
]);

const gallbladder: Situation = { cancer: "gallbladder" };
const igbc: Situation = { cancer: "incidental-gallbladder-cancer" };
const adenocarcinoma: Situation = { ...first, oesophagealHistology: ["adenocarcinoma"] };
const adOne: Situation = { ...adenocarcinoma, oesophagealCps: cpsOne.oesophagealCps };
const adLow: Situation = { ...adenocarcinoma, oesophagealCps: ["below-1"] };
const adUnderTen: Situation = { ...adenocarcinoma, oesophagealCps: ["below-1", "1-to-9"] };
const sqUnderTen: Situation = { ...escc, oesophagealCps: ["below-1", "1-to-9"] };
const below: Situation = { ...escc, pdl1TumourCells: ["below-1"] };

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay" | "regimen">;
const key: Arms = { ...arms.key, comparatorKind: "placebo" };
const scored: Arms = { ...key, assay: "PD-L1 IHC 22C3 pharmDx (CPS)" };
const nc: Arms = { ...arms.nc, comparatorKind: "active" };
const ni: Arms = { ...arms.ni, comparatorKind: "active" };
const alone = (intervention: Arms["intervention"]): Arms => ({ intervention, comparator: [], comparatorKind: "none" });
const keyAlone = alone(arms.key.intervention);
const placeboOnly = alone(arms.key.comparator);
const ncOnly = alone(arms.nc.intervention);
const niOnly = alone(arms.ni.intervention);
const chemoOnly = alone(arms.nc.comparator);
const observation = (id: string, qualifier?: string) => ({ kind: "observation" as const, id, qualifier });
const compare = (a: string, b: string, assay?: string): Arms => ({
  intervention: [observation(a)], comparator: [observation(b)], comparatorKind: "observation", assay,
});
const survival = alone([observation("five-year-survivors")]);
const histology = compare("adenocarcinoma", "squamous-cell-carcinoma");
const response = (regimen: string) => ({ ...compare("week-18-response", "week-18-nonresponse"), regimen });
const response0 = response("nivolumab plus chemotherapy");
const response1 = response("nivolumab plus ipilimumab");
const response2 = response("chemotherapy alone");
const chole = alone([{ kind: "procedure", id: "cholecystectomy" }]);
const registry = compare("registry", "individual-hospital");
const era = compare("earlier-studies", "later-studies");
const overall = compare("incidental-cancer", "overall-study-population");
const diagnosis = compare("incidental-cancer", "non-incidental-cancer");
const vi = "Serum anti-Vi IgG by ELISA";
const casesControls = compare("gallbladder-cancer-cases", "combined-controls", vi);
const stones = compare("gallbladder-cancer-cases", "gallstone-controls", vi);
const population = compare("gallbladder-cancer-cases", "population-controls", vi);
const controls = compare("gallstone-controls", "population-controls", vi);
const specimen = alone([observation("available-specimens")]);
const exposure = (assay?: string) => compare("salmonella-exposure", "reference-without-exposure", assay);
const salmonella = exposure();
const viAssay = exposure("Vi antibodies");
const culture = exposure("Bile or stool culture");
const bile = exposure("Bile culture");
const stool = exposure("Stool culture");
const history = exposure("Self-reported history");
const strata = (group: string, ref: string): Arms => ({
  intervention: [observation("study-stratum", group)], comparator: [observation("study-stratum", ref)],
  comparatorKind: "observation",
});

const limits = {
  longTerm: "The earlier analysis completed formal testing. This extended follow-up is descriptive and includes the same participants.",
  cps: "Histology and PD-L1 comparisons were post hoc. The score bands overlap and a difference between estimates does not establish an interaction.",
  cpsLate: "The authors describe the placebo estimate as not reached. It cannot be treated as zero or used to calculate a difference.",
  histology: "The discussion gives the two estimates without an explicit arm denominator. Histology was not assigned at random.",
  survivors: "The denominator includes only observed long-term survivors. These counts cannot estimate the chance of surviving five years.",
  exposure: "Exposure depends on progression and tolerability. Later treatment was not assigned at random and may affect survival.",
  responders: "Only people who responded enter this analysis. Selection during treatment can change the balance between groups.",
  shrink: "Only participants with usable lesion measurements contributed. Shrinkage alone does not establish a confirmed response.",
  cmTrial: "These are updated observations in the original trial. Both comparisons share the same chemotherapy arm and cannot establish which nivolumab regimen works better.",
  cmSub: "The trial could not compare the two nivolumab regimens directly. The subgroup estimates do not establish that benefit differs between groups.",
  cmResponse: "Table 2 gives a different chemotherapy denominator from Table 1 for PD-L1-positive disease. These counts use the response table.",
  landmark: "Response was assessed at week 18 within each arm. Survival to assessment and underlying prognosis can influence the association.",
  tox: "The safety analysis includes only treated participants. Attribution depends on investigator judgement and participants can have several events.",
  anaemia: "The printed percentage for anaemia does not agree with the count for nivolumab plus chemotherapy. The claim uses the printed count.",
  immune: "The immune-mediated and infusion reaction category has a different definition from the investigator-attributed treatment-related category. Counts can overlap.",
  allCause: "The investigators counted events regardless of cause. The report describes all pembrolizumab recipients in words.",
  fatal: "The safety window and the reporting period for treatment-related deaths differ. Deaths attributed to treatment were reported regardless of timing.",
  immuneBound: "The paper gives an upper bound for individual organ categories. It cannot be read as the total frequency of severe immune toxicity.",
  age: "This descriptive age split includes treated patients only. Differences between age groups may reflect underlying health or time on treatment.",
  series: "This individual study contributes to the pooled review. It does not supply an independent confirmation of the pooled rate.",
  incidence: "These are study-level estimates. The authors used random effects for interpretation and had no separate estimate for open operations alone.",
  registry: "Hospital case mix and referral patterns can affect detection. The comparison between studies cannot establish the effect of an operation.",
  stage: "The stages draw on different subsets of studies. The separate pooled rates are not shares of a single total.",
  demog: "The paper uses inconsistent labels for the overall group. The study subsets vary and these characteristics cannot predict an individual diagnosis.",
  prognosis: "Differences in stage at diagnosis may explain the association. Some survival estimates were reconstructed from published curves.",
  dfs: "Only one study contributed the two stage groups. The interval allows both a higher and a lower hazard.",
  vi: "The Chilean study was small. Antibody levels cannot distinguish previous exposure from chronic carriage, and control selection affects the association.",
  sal: "The review excluded two outlying studies. Exposure methods, reference groups and cancer definitions varied, and reverse causation remains possible.",
  metaContrast: "This ratio compares study-level associations. It cannot estimate an individual’s cancer risk or establish causality.",
  specimen: "Only a subset had specimens available. Failure to detect the organism does not exclude past exposure.",
};

type Options = {
  subgroup?: boolean;
  exploratory?: boolean;
  imprecise?: boolean;
  single?: boolean;
  timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"];
};

function record(slice: SliceAddition, result: string, situation: Situation, contrast: Arms,
  endpoint: Endpoint, statement: string, limit: keyof typeof limits, options: Options = {}) {
  const { intervention, comparator, regimen } = contrast;
  const assay = situation.pdl1TumourCells ? "PD-L1 IHC 28-8 pharmDx (tumour cells)"
    : situation.oesophagealCps ? scored.assay : contrast.assay;
  const id = result + "-claim";
  const safety = endpoint === "adverse-event" || (endpoint === "treatment-discontinuation" && limit !== "exposure");
  const prognosis = limit === "landmark" || limit === "histology" || limit === "prognosis" || limit === "dfs";
  const rate = safety || options.single || limit === "exposure" || limit === "responders" || limit === "shrink";
  const reviewInference = limit === "vi" ? "observational-comparison"
    : limit === "specimen" || limit === "series" ? "observational-rate" : "systematic-review";
  const inference = slice === gall ? reviewInference
    : options.single ? "single-arm"
    : prognosis ? "prognostic-association" : rate ? "rate-description" : options.subgroup ? "randomized-subgroup" : "randomized-comparison";
  const applicability: Record<string, string> = {};
  if (options.subgroup) applicability.subgroup = limits[limit];
  if (options.exploratory) applicability.analysis = limits[limit];
  if (options.imprecise && !prognosis && slice !== gall) applicability.imprecise = "The confidence interval includes one, so a difference in either direction remains possible.";
  slice.bindings.push({ result, population: situation, endpoint, ...contrast, assay });
  slice.claims.push({
    id, statement, situation, intervention, comparator, regimen, assay, outcome: { endpoint, timeOrigin: options.timeOrigin },
    kind: safety ? "safety" : prognosis ? "prognosis" : rate || slice === gall ? "rate" : "effect",
    evidence: [{ result, inference, direction: "supports", applicability }],
  });
  const noControl = options.single || limit === "landmark";
  slice.defeaters.push({
    id: result + (noControl ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: noControl ? "open" : "residual",
    statement: (options.single ? "This estimate describes one group without a control comparison. "
      : limit === "landmark" ? "There is no treatment control in this within-arm comparison. " : "") + limits[limit]
      + (safety ? " Exposure and observation time can differ between treatment groups." : "")
      + (options.imprecise && (prognosis || slice === gall) ? " The interval includes no difference." : ""),
  });
}

// PMC12670541 (PMID 41259897)
record(oes, "p75-k-all-os-median", first, key, "overall-survival",
  "Median overall survival was 12.3 months with pembrolizumab plus chemotherapy versus 9.8 months with placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-all-os-hr", first, key, "overall-survival",
  "The hazard ratio for death was 0.72 (95% CI 0.62 to 0.84) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-all-os-five", first, key, "overall-survival",
  "Five-year OS was 10.6% with pembrolizumab plus chemotherapy versus 3% with placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-all-pfs-median", first, key, "progression-free-survival",
  "Median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 5.8 months with placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-all-pfs-hr", first, key, "progression-free-survival",
  "The hazard ratio for progression or death was 0.64 (95% CI 0.54 to 0.75) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-all-pfs-five", first, key, "progression-free-survival",
  "Five-year PFS was 5.5% with pembrolizumab plus chemotherapy versus 0% with placebo plus chemotherapy.", "longTerm", { timeOrigin: "randomization" });
record(oes, "p75-k-one-os-median", cpsOne, scored, "overall-survival",
  "Among participants with PD-L1 CPS ≥1, median overall survival was 12.7 months with pembrolizumab plus chemotherapy versus 9.9 months with placebo plus chemotherapy.", "cps", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-k-one-os-hr", cpsOne, scored, "overall-survival",
  "Among participants with PD-L1 CPS ≥1, the hazard ratio for death was 0.7 (95% CI 0.6 to 0.83) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-k-one-os-five", cpsOne, scored, "overall-survival",
  "Among participants with PD-L1 CPS ≥1, five-year OS was 10.9% with pembrolizumab plus chemotherapy versus 3.1% with placebo plus chemotherapy.", "cps", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-k-one-pfs-median", cpsOne, scored, "progression-free-survival",
  "Among participants with PD-L1 CPS ≥1, median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 5.7 months with placebo plus chemotherapy.", "cps", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-k-one-pfs-hr", cpsOne, scored, "progression-free-survival",
  "Among participants with PD-L1 CPS ≥1, the hazard ratio for progression or death was 0.61 (95% CI 0.51 to 0.72) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-k-one-pfs-five", cpsOne, keyAlone, "progression-free-survival",
  "At five years, progression-free survival with pembrolizumab plus chemotherapy was 6.1% in the CPS ≥1 group. The authors describe the placebo estimate as not reached.", "cpsLate", { subgroup: true, single: true, timeOrigin: "randomization" });
record(oes, "p75-k-positivesq-os-median", positiveSq, scored, "overall-survival",
  "ESCC PD-L1 CPS ≥1 — Median overall survival was 12.6 months with pembrolizumab plus chemotherapy versus 9.8 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-positivesq-pfs-median", positiveSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS ≥1 — Median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 5.7 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-positivesq-pfs-hr", positiveSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS ≥1 — The hazard ratio for progression or death was 0.62 (95% CI 0.51 to 0.75) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adone-os-median", adOne, scored, "overall-survival",
  "EAC PD-L1 CPS ≥1 — Median overall survival was 12.7 months with pembrolizumab plus chemotherapy versus 10.1 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adone-os-hr", adOne, scored, "overall-survival",
  "EAC PD-L1 CPS ≥1 — The hazard ratio for death was 0.73 (95% CI 0.53 to 1.0) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adone-pfs-median", adOne, scored, "progression-free-survival",
  "EAC PD-L1 CPS ≥1 — Median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 5.9 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adone-pfs-hr", adOne, scored, "progression-free-survival",
  "EAC PD-L1 CPS ≥1 — The hazard ratio for progression or death was 0.6 (95% CI 0.42 to 0.85) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highsq-os-median", highSq, scored, "overall-survival",
  "ESCC PD-L1 CPS ≥10 — Median overall survival was 13.9 months with pembrolizumab plus chemotherapy versus 8.8 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highsq-pfs-median", highSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS ≥10 — Median progression-free survival was 7.3 months with pembrolizumab plus chemotherapy versus 5.4 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highsq-pfs-hr", highSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS ≥10 — The hazard ratio for progression or death was 0.53 (95% CI 0.41 to 0.69) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highadeno-os-median", highAdeno, scored, "overall-survival",
  "EAC PD-L1 CPS ≥10 — Median overall survival was 12.1 months with pembrolizumab plus chemotherapy versus 10.7 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highadeno-os-hr", highAdeno, scored, "overall-survival",
  "EAC PD-L1 CPS ≥10 — The hazard ratio for death was 0.86 (95% CI 0.56 to 1.31) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-highadeno-pfs-median", highAdeno, scored, "progression-free-survival",
  "EAC PD-L1 CPS ≥10 — Median progression-free survival was 8.0 months with pembrolizumab plus chemotherapy versus 6.0 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-highadeno-pfs-hr", highAdeno, scored, "progression-free-survival",
  "EAC PD-L1 CPS ≥10 — The hazard ratio for progression or death was 0.49 (95% CI 0.3 to 0.81) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-lowsq-os-median", lowSq, scored, "overall-survival",
  "ESCC PD-L1 CPS <1 — Median overall survival was 11.4 months with pembrolizumab plus chemotherapy versus 11.4 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-lowsq-pfs-median", lowSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS <1 — Median progression-free survival was 6.1 months with pembrolizumab plus chemotherapy versus 7.9 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-lowsq-pfs-hr", lowSq, scored, "progression-free-survival",
  "ESCC PD-L1 CPS <1 — The hazard ratio for progression or death was 0.97 (95% CI 0.54 to 1.77) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-adlow-os-median", adLow, scored, "overall-survival",
  "EAC PD-L1 CPS <1 — Median overall survival was 10.5 months with pembrolizumab plus chemotherapy versus 7.2 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adlow-os-hr", adLow, scored, "overall-survival",
  "EAC PD-L1 CPS <1 — The hazard ratio for death was 0.73 (95% CI 0.32 to 1.67) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-adlow-pfs-median", adLow, scored, "progression-free-survival",
  "EAC PD-L1 CPS <1 — Median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 6.0 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adlow-pfs-hr", adLow, scored, "progression-free-survival",
  "EAC PD-L1 CPS <1 — The hazard ratio for progression or death was 0.58 (95% CI 0.23 to 1.44) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-squnderten-os-median", sqUnderTen, scored, "overall-survival",
  "ESCC PD-L1 CPS <10 — Median overall survival was 10.5 months with pembrolizumab plus chemotherapy versus 11.1 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-squnderten-os-hr", sqUnderTen, scored, "overall-survival",
  "ESCC PD-L1 CPS <10 — The hazard ratio for death was 0.9 (95% CI 0.69 to 1.18) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-squnderten-pfs-median", sqUnderTen, scored, "progression-free-survival",
  "ESCC PD-L1 CPS <10 — Median progression-free survival was 6.2 months with pembrolizumab plus chemotherapy versus 6.0 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-squnderten-pfs-hr", sqUnderTen, scored, "progression-free-survival",
  "ESCC PD-L1 CPS <10 — The hazard ratio for progression or death was 0.84 (95% CI 0.64 to 1.1) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-adunderten-os-median", adUnderTen, scored, "overall-survival",
  "EAC PD-L1 CPS <10 — Median overall survival was 11.6 months with pembrolizumab plus chemotherapy versus 8.4 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adunderten-os-hr", adUnderTen, scored, "overall-survival",
  "EAC PD-L1 CPS <10 — The hazard ratio for death was 0.64 (95% CI 0.42 to 0.99) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adunderten-pfs-median", adUnderTen, scored, "progression-free-survival",
  "EAC PD-L1 CPS <10 — Median progression-free survival was 6.3 months with pembrolizumab plus chemotherapy versus 5.7 months with placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-k-adunderten-pfs-hr", adUnderTen, scored, "progression-free-survival",
  "EAC PD-L1 CPS <10 — The hazard ratio for progression or death was 0.72 (95% CI 0.47 to 1.12) with pembrolizumab plus chemotherapy versus placebo plus chemotherapy.", "cps", { subgroup: true, exploratory: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-k-consistent-os", first, key, "overall-survival",
  "The authors reported that overall survival generally favoured pembrolizumab plus chemotherapy across prespecified subgroups.", "cps");
record(oes, "p75-k-consistent-pfs", first, key, "progression-free-survival",
  "The authors reported that progression-free survival generally favoured pembrolizumab plus chemotherapy across prespecified subgroups.", "cps");
record(oes, "p75-k-cps-benefit", first, scored, "overall-survival",
  "The authors described a survival benefit with pembrolizumab at PD-L1 CPS ≥1 and no apparent benefit below one.", "cps");
record(oes, "p75-k-orr", first, key, "objective-response",
  "The objective response rate was 45.0% with pembrolizumab plus chemotherapy versus 29.3% with placebo plus chemotherapy.", "longTerm");
record(oes, "p75-k-dor", first, key, "objective-response",
  "Median duration of response among responders was 8.3 months with pembrolizumab plus chemotherapy versus 6 months with placebo plus chemotherapy.", "responders", { subgroup: true });
record(oes, "p75-k-dor-24", first, key, "objective-response",
  "Among responders, an estimated 20.4% versus 5.8% remained in response for at least 24 months with pembrolizumab versus placebo plus chemotherapy.", "responders", { subgroup: true });
record(oes, "p75-k-shrink", first, key, "objective-response",
  "Target lesions shrank by at least half in 158 of 339 participants with pembrolizumab plus chemotherapy versus 88 of 337 with placebo plus chemotherapy.", "shrink");
record(oes, "p75-k-survivors", first, survival, "overall-survival",
  "Of the 17 participants observed to survive at least five years, 12 had been assigned pembrolizumab plus chemotherapy.", "survivors", { subgroup: true, single: true });
record(oes, "p75-k-survivors-liver", first, keyAlone, "overall-survival",
  "A quarter of the observed five-year survivors assigned pembrolizumab had liver metastases at baseline.", "survivors", { subgroup: true, single: true });
record(oes, "p75-k-histology", first, histology, "overall-survival",
  "The discussion gives five-year survival of 7.1% for adenocarcinoma and 11.8% for squamous cancer.", "histology", { timeOrigin: "randomization" });
record(oes, "p75-k-later-0", first, key, "treatment-received",
  "After study treatment, 48.6% in the pembrolizumab group and 50.8% in the placebo group received subsequent anticancer treatment.", "exposure");
record(oes, "p75-k-later-1", first, key, "treatment-received",
  "After study treatment, 9.2% in the pembrolizumab group and 13.2% in the placebo group received subsequent immunotherapy.", "exposure");
record(oes, "p75-k-exposure-0", first, key, "treatment-received",
  "Median duration of treatment was 5.7 months in the pembrolizumab group versus 5.1 months in the placebo group.", "exposure");
record(oes, "p75-k-exposure-1", first, key, "treatment-received",
  "Median exposure to pembrolizumab or placebo was 8 cycles in the pembrolizumab group versus 7 cycles in the placebo group.", "exposure");
record(oes, "p75-k-exposure-2", first, key, "treatment-received",
  "Median exposure to cisplatin was 6 cycles in the pembrolizumab group versus 6 cycles in the placebo group.", "exposure");
record(oes, "p75-k-exposure-3", first, key, "treatment-received",
  "Median exposure to fluorouracil was 6 cycles in the pembrolizumab group versus 6 cycles in the placebo group.", "exposure");
record(oes, "p75-k-fatal", first, key, "adverse-event",
  "Death attributed to treatment occurred in 2.4% with pembrolizumab plus chemotherapy versus 1.4% with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-pneumonitis", first, key, "adverse-event",
  "Death attributed to immune-mediated pneumonitis occurred in 0.5% with pembrolizumab plus chemotherapy versus 0.3% with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-ae-all", first, placeboOnly, "adverse-event",
  "All pembrolizumab recipients had an adverse event of some cause. In the placebo group 368 participants (99.5%) had an event.", "allCause", { single: true });
record(oes, "p75-k-ae-any-event", first, key, "adverse-event",
  "Treatment-related adverse events of any grade occurred in 364 of 370 with pembrolizumab plus chemotherapy versus 360 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-any-event-severe", first, key, "adverse-event",
  "Treatment-related adverse events of grade ≥3 occurred in 266 of 370 with pembrolizumab plus chemotherapy versus 250 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-nausea", first, key, "adverse-event",
  "Treatment-related nausea (any grade) occurred in 233 of 370 with pembrolizumab plus chemotherapy versus 220 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-nausea-severe", first, key, "adverse-event",
  "Treatment-related nausea (grade ≥3) occurred in 26 of 370 with pembrolizumab plus chemotherapy versus 24 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-appetite", first, key, "adverse-event",
  "Treatment-related decreased appetite (any grade) occurred in 146 of 370 with pembrolizumab plus chemotherapy versus 119 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-appetite-severe", first, key, "adverse-event",
  "Treatment-related decreased appetite (grade ≥3) occurred in 13 of 370 with pembrolizumab plus chemotherapy versus 16 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-anemia", first, key, "adverse-event",
  "Treatment-related anaemia (any grade) occurred in 143 of 370 with pembrolizumab plus chemotherapy versus 162 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-anemia-severe", first, key, "adverse-event",
  "Treatment-related anaemia (grade ≥3) occurred in 47 of 370 with pembrolizumab plus chemotherapy versus 54 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-neutrophil-count", first, key, "adverse-event",
  "Treatment-related decreased neutrophil count (any grade) occurred in 136 of 370 with pembrolizumab plus chemotherapy versus 109 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-neutrophil-count-severe", first, key, "adverse-event",
  "Treatment-related decreased neutrophil count (grade ≥3) occurred in 84 of 370 with pembrolizumab plus chemotherapy versus 62 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-fatigue", first, key, "adverse-event",
  "Treatment-related fatigue (any grade) occurred in 135 of 370 with pembrolizumab plus chemotherapy versus 106 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-fatigue-severe", first, key, "adverse-event",
  "Treatment-related fatigue (grade ≥3) occurred in 23 of 370 with pembrolizumab plus chemotherapy versus 20 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-vomiting", first, key, "adverse-event",
  "Treatment-related vomiting (any grade) occurred in 111 of 370 with pembrolizumab plus chemotherapy versus 99 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-vomiting-severe", first, key, "adverse-event",
  "Treatment-related vomiting (grade ≥3) occurred in 23 of 370 with pembrolizumab plus chemotherapy versus 18 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-diarrhea", first, key, "adverse-event",
  "Treatment-related diarrhoea (any grade) occurred in 97 of 370 with pembrolizumab plus chemotherapy versus 85 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-diarrhea-severe", first, key, "adverse-event",
  "Treatment-related diarrhoea (grade ≥3) occurred in 12 of 370 with pembrolizumab plus chemotherapy versus 7 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-neutropenia", first, key, "adverse-event",
  "Treatment-related neutropenia (any grade) occurred in 97 of 370 with pembrolizumab plus chemotherapy versus 88 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-neutropenia-severe", first, key, "adverse-event",
  "Treatment-related neutropenia (grade ≥3) occurred in 53 of 370 with pembrolizumab plus chemotherapy versus 60 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-stomatitis", first, key, "adverse-event",
  "Treatment-related stomatitis (any grade) occurred in 96 of 370 with pembrolizumab plus chemotherapy versus 94 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-stomatitis-severe", first, key, "adverse-event",
  "Treatment-related stomatitis (grade ≥3) occurred in 21 of 370 with pembrolizumab plus chemotherapy versus 14 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-white-blood-cell-count", first, key, "adverse-event",
  "Treatment-related decreased white blood cell count (any grade) occurred in 90 of 370 with pembrolizumab plus chemotherapy versus 69 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-white-blood-cell-count-severe", first, key, "adverse-event",
  "Treatment-related decreased white blood cell count (grade ≥3) occurred in 32 of 370 with pembrolizumab plus chemotherapy versus 18 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-increased-blood-creatinine", first, key, "adverse-event",
  "Treatment-related increased blood creatinine (any grade) occurred in 67 of 370 with pembrolizumab plus chemotherapy versus 70 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-increased-blood-creatinine-severe", first, key, "adverse-event",
  "Treatment-related increased blood creatinine (grade ≥3) occurred in 5 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-platelet-count", first, key, "adverse-event",
  "Treatment-related decreased platelet count (any grade) occurred in 61 of 370 with pembrolizumab plus chemotherapy versus 56 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-platelet-count-severe", first, key, "adverse-event",
  "Treatment-related decreased platelet count (grade ≥3) occurred in 7 of 370 with pembrolizumab plus chemotherapy versus 17 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-mucosal-inflammation", first, key, "adverse-event",
  "Treatment-related mucosal inflammation (any grade) occurred in 60 of 370 with pembrolizumab plus chemotherapy versus 65 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-mucosal-inflammation-severe", first, key, "adverse-event",
  "Treatment-related mucosal inflammation (grade ≥3) occurred in 13 of 370 with pembrolizumab plus chemotherapy versus 13 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-alopecia", first, key, "adverse-event",
  "Treatment-related alopecia (any grade) occurred in 51 of 370 with pembrolizumab plus chemotherapy versus 39 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-alopecia-severe", first, key, "adverse-event",
  "Treatment-related alopecia (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-constipation", first, key, "adverse-event",
  "Treatment-related constipation (any grade) occurred in 51 of 370 with pembrolizumab plus chemotherapy versus 64 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-constipation-severe", first, key, "adverse-event",
  "Treatment-related constipation (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-asthenia", first, key, "adverse-event",
  "Treatment-related asthenia (any grade) occurred in 45 of 370 with pembrolizumab plus chemotherapy versus 35 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-asthenia-severe", first, key, "adverse-event",
  "Treatment-related asthenia (grade ≥3) occurred in 12 of 370 with pembrolizumab plus chemotherapy versus 4 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-weight", first, key, "adverse-event",
  "Treatment-related decreased weight (any grade) occurred in 42 of 370 with pembrolizumab plus chemotherapy versus 49 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-weight-severe", first, key, "adverse-event",
  "Treatment-related decreased weight (grade ≥3) occurred in 4 of 370 with pembrolizumab plus chemotherapy versus 8 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-malaise", first, key, "adverse-event",
  "Treatment-related malaise (any grade) occurred in 41 of 370 with pembrolizumab plus chemotherapy versus 38 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-malaise-severe", first, key, "adverse-event",
  "Treatment-related malaise (grade ≥3) occurred in 2 of 370 with pembrolizumab plus chemotherapy versus 3 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hiccups", first, key, "adverse-event",
  "Treatment-related hiccups (any grade) occurred in 40 of 370 with pembrolizumab plus chemotherapy versus 33 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hiccups-severe", first, key, "adverse-event",
  "Treatment-related hiccups (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypothyroidism", first, key, "adverse-event",
  "Treatment-related hypothyroidism (any grade) occurred in 38 of 370 with pembrolizumab plus chemotherapy versus 22 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypothyroidism-severe", first, key, "adverse-event",
  "Treatment-related hypothyroidism (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-dysgeusia", first, key, "adverse-event",
  "Treatment-related dysgeusia (any grade) occurred in 35 of 370 with pembrolizumab plus chemotherapy versus 32 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-dysgeusia-severe", first, key, "adverse-event",
  "Treatment-related dysgeusia (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypokalemia", first, key, "adverse-event",
  "Treatment-related hypokalemia (any grade) occurred in 34 of 370 with pembrolizumab plus chemotherapy versus 41 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypokalemia-severe", first, key, "adverse-event",
  "Treatment-related hypokalemia (grade ≥3) occurred in 17 of 370 with pembrolizumab plus chemotherapy versus 19 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-peripheral-sensory-neuropathy", first, key, "adverse-event",
  "Treatment-related peripheral sensory neuropathy (any grade) occurred in 34 of 370 with pembrolizumab plus chemotherapy versus 29 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-peripheral-sensory-neuropathy-severe", first, key, "adverse-event",
  "Treatment-related peripheral sensory neuropathy (grade ≥3) occurred in 1 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-tinnitus", first, key, "adverse-event",
  "Treatment-related tinnitus (any grade) occurred in 33 of 370 with pembrolizumab plus chemotherapy versus 25 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-tinnitus-severe", first, key, "adverse-event",
  "Treatment-related tinnitus (grade ≥3) occurred in 2 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hyponatremia", first, key, "adverse-event",
  "Treatment-related hyponatremia (any grade) occurred in 32 of 370 with pembrolizumab plus chemotherapy versus 40 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hyponatremia-severe", first, key, "adverse-event",
  "Treatment-related hyponatremia (grade ≥3) occurred in 20 of 370 with pembrolizumab plus chemotherapy versus 20 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-neuropathy-peripheral", first, key, "adverse-event",
  "Treatment-related peripheral neuropathy (any grade) occurred in 32 of 370 with pembrolizumab plus chemotherapy versus 32 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-neuropathy-peripheral-severe", first, key, "adverse-event",
  "Treatment-related peripheral neuropathy (grade ≥3) occurred in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-rash", first, key, "adverse-event",
  "Treatment-related rash (any grade) occurred in 29 of 370 with pembrolizumab plus chemotherapy versus 18 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-rash-severe", first, key, "adverse-event",
  "Treatment-related rash (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-leukopenia", first, key, "adverse-event",
  "Treatment-related leucopenia (any grade) occurred in 25 of 370 with pembrolizumab plus chemotherapy versus 28 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-leukopenia-severe", first, key, "adverse-event",
  "Treatment-related leucopenia (grade ≥3) occurred in 6 of 370 with pembrolizumab plus chemotherapy versus 11 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-thrombocytopenia", first, key, "adverse-event",
  "Treatment-related thrombocytopenia (any grade) occurred in 25 of 370 with pembrolizumab plus chemotherapy versus 33 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-thrombocytopenia-severe", first, key, "adverse-event",
  "Treatment-related thrombocytopenia (grade ≥3) occurred in 5 of 370 with pembrolizumab plus chemotherapy versus 10 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-pruritus", first, key, "adverse-event",
  "Treatment-related pruritus (any grade) occurred in 23 of 370 with pembrolizumab plus chemotherapy versus 8 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-pruritus-severe", first, key, "adverse-event",
  "Treatment-related pruritus (grade ≥3) occurred in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypomagnesemia", first, key, "adverse-event",
  "Treatment-related hypomagnesemia (any grade) occurred in 21 of 370 with pembrolizumab plus chemotherapy versus 14 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hypomagnesemia-severe", first, key, "adverse-event",
  "Treatment-related hypomagnesemia (grade ≥3) occurred in 2 of 370 with pembrolizumab plus chemotherapy versus 3 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-lymphocyte-count", first, key, "adverse-event",
  "Treatment-related decreased lymphocyte count (any grade) occurred in 21 of 370 with pembrolizumab plus chemotherapy versus 20 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-decreased-lymphocyte-count-severe", first, key, "adverse-event",
  "Treatment-related decreased lymphocyte count (grade ≥3) occurred in 8 of 370 with pembrolizumab plus chemotherapy versus 5 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-dehydration", first, key, "adverse-event",
  "Treatment-related dehydration (any grade) occurred in 20 of 370 with pembrolizumab plus chemotherapy versus 16 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-dehydration-severe", first, key, "adverse-event",
  "Treatment-related dehydration (grade ≥3) occurred in 8 of 370 with pembrolizumab plus chemotherapy versus 8 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-pneumonitis", first, key, "adverse-event",
  "Treatment-related pneumonitis (any grade) occurred in 21 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-pneumonitis-severe", first, key, "adverse-event",
  "Treatment-related pneumonitis (grade ≥3) occurred in 7 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hyperthyroidism", first, key, "adverse-event",
  "Treatment-related hyperthyroidism (any grade) occurred in 19 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-hyperthyroidism-severe", first, key, "adverse-event",
  "Treatment-related hyperthyroidism (grade ≥3) occurred in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-increased-aspartate-aminotransferase", first, key, "adverse-event",
  "Treatment-related increases in aspartate aminotransferase (any grade) occurred in 18 of 370 with pembrolizumab plus chemotherapy versus 19 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-ae-increased-aspartate-aminotransferase-severe", first, key, "adverse-event",
  "Treatment-related increases in aspartate aminotransferase (grade ≥3) occurred in 3 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "tox");
record(oes, "p75-k-immune-any-event", first, key, "adverse-event",
  "Immune-mediated events and infusion reactions of any grade occurred in 101 of 370 with pembrolizumab plus chemotherapy versus 58 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-any-event-severe", first, key, "adverse-event",
  "Immune-mediated events and infusion reactions of grade ≥3 occurred in 26 of 370 with pembrolizumab plus chemotherapy versus 8 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hypothyroidism", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hypothyroidism (any grade) was reported in 40 of 370 with pembrolizumab plus chemotherapy versus 24 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hypothyroidism-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hypothyroidism (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-pneumonitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, pneumonitis (any grade) was reported in 23 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-pneumonitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, pneumonitis (grade ≥3) was reported in 9 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hyperthyroidism", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hyperthyroidism (any grade) was reported in 21 of 370 with pembrolizumab plus chemotherapy versus 3 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hyperthyroidism-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hyperthyroidism (grade ≥3) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-colitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, colitis (any grade) was reported in 8 of 370 with pembrolizumab plus chemotherapy versus 6 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-colitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, colitis (grade ≥3) was reported in 4 of 370 with pembrolizumab plus chemotherapy versus 3 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-vasculitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, vasculitis (any grade) was reported in 6 of 370 with pembrolizumab plus chemotherapy versus 8 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-vasculitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, vasculitis (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-infusion-reactions", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, infusion reactions (any grade) were reported in 6 of 370 with pembrolizumab plus chemotherapy versus 4 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-infusion-reactions-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, infusion reactions (grade ≥3) were reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-adrenal-insufficiency", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, adrenal insufficiency (any grade) was reported in 5 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-adrenal-insufficiency-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, adrenal insufficiency (grade ≥3) was reported in 2 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hepatitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hepatitis (any grade) was reported in 5 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hepatitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hepatitis (grade ≥3) was reported in 5 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-severe-skin-reactions", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, severe skin reactions (any grade) were reported in 4 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-severe-skin-reactions-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, severe skin reactions (grade ≥3) were reported in 4 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-pancreatitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, pancreatitis (any grade) was reported in 2 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-pancreatitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, pancreatitis (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hypophysitis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hypophysitis (any grade) was reported in 3 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-hypophysitis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, hypophysitis (grade ≥3) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-gastritis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, gastritis (any grade) was reported in 3 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-gastritis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, gastritis (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-thyroiditis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, thyroiditis (any grade) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-thyroiditis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, thyroiditis (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-type-1-diabetes-mellitus", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, type 1 diabetes mellitus (any grade) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-type-1-diabetes-mellitus-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, type 1 diabetes mellitus (grade ≥3) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-nephritis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, nephritis (any grade) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 2 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-nephritis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, nephritis (grade ≥3) was reported in 0 of 370 with pembrolizumab plus chemotherapy versus 1 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-myositis", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, myositis (any grade) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");
record(oes, "p75-k-immune-myositis-severe", first, key, "adverse-event",
  "In the immune-mediated and infusion reaction category, myositis (grade ≥3) was reported in 1 of 370 with pembrolizumab plus chemotherapy versus 0 of 370 with placebo plus chemotherapy.", "immune");

// PMC11077338 (PMID 38716626)
record(oes, "p75-nc-pos-os-median", stained, nc, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, median overall survival was 15.0 months with nivolumab plus chemotherapy versus 9.1 months with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-os-hr", stained, nc, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, the hazard ratio for death was 0.59 (95% CI 0.46 to 0.76) with nivolumab plus chemotherapy versus chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-os-24", stained, nc, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, overall survival at 24 months was 31% with nivolumab plus chemotherapy versus 12% with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-pfs-median", stained, nc, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, median progression-free survival was 6.8 months with nivolumab plus chemotherapy versus 4.4 months with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-pfs-hr", stained, nc, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, the hazard ratio for progression or death was 0.67 (95% CI 0.51 to 0.89) with nivolumab plus chemotherapy versus chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-pfs-24", stained, nc, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, progression-free survival at 24 months was 12% with nivolumab plus chemotherapy versus 3% with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-nc-pos-orr", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, objective response was recorded for 83 of 158 with nivolumab plus chemotherapy versus 31 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-cr", stained, nc, "complete-response",
  "For tumour-cell PD-L1 ≥1%, complete response was recorded for 27 of 158 with nivolumab plus chemotherapy versus 7 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-pr", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, partial response was recorded for 56 of 158 with nivolumab plus chemotherapy versus 24 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-sd", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, stable disease was recorded for 40 of 158 with nivolumab plus chemotherapy versus 72 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-pd", stained, nc, "clinical-progression",
  "For tumour-cell PD-L1 ≥1%, progressive disease was recorded for 23 of 158 with nivolumab plus chemotherapy versus 25 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-ne", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, response not evaluable was recorded for 12 of 158 with nivolumab plus chemotherapy versus 29 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-nc-pos-ttr", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, median time to response among responders was 1.5 months with nivolumab plus chemotherapy versus 1.5 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-pos-dor", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, median response duration among responders was 8.4 months with nivolumab plus chemotherapy versus 5.7 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-pos-dor-24", stained, nc, "objective-response",
  "For tumour-cell PD-L1 ≥1%, at 24 months, 22% of responders with nivolumab plus chemotherapy versus 13% with chemotherapy alone remained in response.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-all-os-median", escc, nc, "overall-survival",
  "Median overall survival was 12.8 months with nivolumab plus chemotherapy versus 10.7 months with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-os-hr", escc, nc, "overall-survival",
  "The hazard ratio for death was 0.78 (95% CI 0.65 to 0.93) with nivolumab plus chemotherapy versus chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-os-24", escc, nc, "overall-survival",
  "overall survival at 24 months was 29% with nivolumab plus chemotherapy versus 19% with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-pfs-median", escc, nc, "progression-free-survival",
  "Median progression-free survival was 5.8 months with nivolumab plus chemotherapy versus 5.6 months with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-pfs-hr", escc, nc, "progression-free-survival",
  "The hazard ratio for progression or death was 0.83 (95% CI 0.68 to 1.0) with nivolumab plus chemotherapy versus chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-pfs-24", escc, nc, "progression-free-survival",
  "progression-free survival at 24 months was 11% with nivolumab plus chemotherapy versus 4% with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-nc-all-orr", escc, nc, "objective-response",
  "Objective response was recorded for 152 of 321 with nivolumab plus chemotherapy versus 86 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-cr", escc, nc, "complete-response",
  "Complete response was recorded for 47 of 321 with nivolumab plus chemotherapy versus 19 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-pr", escc, nc, "objective-response",
  "Partial response was recorded for 105 of 321 with nivolumab plus chemotherapy versus 67 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-sd", escc, nc, "objective-response",
  "Stable disease was recorded for 102 of 321 with nivolumab plus chemotherapy versus 149 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-pd", escc, nc, "clinical-progression",
  "Progressive disease was recorded for 43 of 321 with nivolumab plus chemotherapy versus 39 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-ne", escc, nc, "objective-response",
  "Response not evaluable was recorded for 24 of 321 with nivolumab plus chemotherapy versus 50 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-nc-all-ttr", escc, nc, "objective-response",
  "Median time to response among responders was 1.5 months with nivolumab plus chemotherapy versus 1.5 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-all-dor", escc, nc, "objective-response",
  "Median response duration among responders was 8.2 months with nivolumab plus chemotherapy versus 7.1 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-all-dor-24", escc, nc, "objective-response",
  "At 24 months, 21% of responders with nivolumab plus chemotherapy versus 13% with chemotherapy alone remained in response.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-low-os-median", below, nc, "overall-survival",
  "For tumour-cell PD-L1 <1%, median overall survival was 12.0 months with nivolumab plus chemotherapy versus 12.2 months with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-nc-low-pfs-median", below, nc, "progression-free-survival",
  "For tumour-cell PD-L1 <1%, median progression-free survival was 5.6 months with nivolumab plus chemotherapy versus 5.7 months with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-nc-low-orr", below, nc, "objective-response",
  "For tumour-cell PD-L1 <1%, objective response was 42% with nivolumab plus chemotherapy versus 33% with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true });
record(oes, "p75-nc-low-dor-24", below, nc, "objective-response",
  "For tumour-cell PD-L1 <1%, 21% of responders with nivolumab plus chemotherapy versus 13% with chemotherapy alone remained in response at least 24 months.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-pos-os-median", stained, ni, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, median overall survival was 13.1 months with nivolumab plus ipilimumab versus 9.1 months with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-ni-pos-os-hr", stained, ni, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, the hazard ratio for death was 0.62 (95% CI 0.48 to 0.8) with nivolumab plus ipilimumab versus chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-ni-pos-os-24", stained, ni, "overall-survival",
  "For tumour-cell PD-L1 ≥1%, overall survival at 24 months was 34% with nivolumab plus ipilimumab versus 12% with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-ni-pos-pfs-median", stained, ni, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, median progression-free survival was 4.0 months with nivolumab plus ipilimumab versus 4.4 months with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-ni-pos-pfs-hr", stained, ni, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, the hazard ratio for progression or death was 1.04 (95% CI 0.79 to 1.36) with nivolumab plus ipilimumab versus chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization", imprecise: true });
record(oes, "p75-ni-pos-pfs-24", stained, ni, "progression-free-survival",
  "For tumour-cell PD-L1 ≥1%, progression-free survival at 24 months was 15% with nivolumab plus ipilimumab versus 3% with chemotherapy alone.", "cmSub", { subgroup: true, timeOrigin: "randomization" });
record(oes, "p75-ni-pos-orr", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, objective response was recorded for 55 of 158 with nivolumab plus ipilimumab versus 31 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-cr", stained, ni, "complete-response",
  "For tumour-cell PD-L1 ≥1%, complete response was recorded for 26 of 158 with nivolumab plus ipilimumab versus 7 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-pr", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, partial response was recorded for 29 of 158 with nivolumab plus ipilimumab versus 24 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-sd", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, stable disease was recorded for 43 of 158 with nivolumab plus ipilimumab versus 72 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-pd", stained, ni, "clinical-progression",
  "For tumour-cell PD-L1 ≥1%, progressive disease was recorded for 49 of 158 with nivolumab plus ipilimumab versus 25 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-ne", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, response not evaluable was recorded for 11 of 158 with nivolumab plus ipilimumab versus 29 of 157 with chemotherapy alone.", "cmResponse", { subgroup: true });
record(oes, "p75-ni-pos-ttr", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, median time to response among responders was 1.5 months with nivolumab plus ipilimumab versus 1.5 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-pos-dor", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, median response duration among responders was 11.8 months with nivolumab plus ipilimumab versus 5.7 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-pos-dor-24", stained, ni, "objective-response",
  "For tumour-cell PD-L1 ≥1%, at 24 months, 36% of responders with nivolumab plus ipilimumab versus 13% with chemotherapy alone remained in response.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-all-os-median", escc, ni, "overall-survival",
  "Median overall survival was 12.7 months with nivolumab plus ipilimumab versus 10.7 months with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-os-hr", escc, ni, "overall-survival",
  "The hazard ratio for death was 0.77 (95% CI 0.65 to 0.92) with nivolumab plus ipilimumab versus chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-os-24", escc, ni, "overall-survival",
  "overall survival at 24 months was 32% with nivolumab plus ipilimumab versus 19% with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-pfs-median", escc, ni, "progression-free-survival",
  "Median progression-free survival was 2.9 months with nivolumab plus ipilimumab versus 5.6 months with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-pfs-hr", escc, ni, "progression-free-survival",
  "The hazard ratio for progression or death was 1.26 (95% CI 1.04 to 1.51) with nivolumab plus ipilimumab versus chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-pfs-24", escc, ni, "progression-free-survival",
  "progression-free survival at 24 months was 12% with nivolumab plus ipilimumab versus 4% with chemotherapy alone.", "cmTrial", { timeOrigin: "randomization" });
record(oes, "p75-ni-all-orr", escc, ni, "objective-response",
  "Objective response was recorded for 89 of 325 with nivolumab plus ipilimumab versus 86 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-cr", escc, ni, "complete-response",
  "Complete response was recorded for 36 of 325 with nivolumab plus ipilimumab versus 19 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-pr", escc, ni, "objective-response",
  "Partial response was recorded for 53 of 325 with nivolumab plus ipilimumab versus 67 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-sd", escc, ni, "objective-response",
  "Stable disease was recorded for 103 of 325 with nivolumab plus ipilimumab versus 149 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-pd", escc, ni, "clinical-progression",
  "Progressive disease was recorded for 104 of 325 with nivolumab plus ipilimumab versus 39 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-ne", escc, ni, "objective-response",
  "Response not evaluable was recorded for 29 of 325 with nivolumab plus ipilimumab versus 50 of 324 with chemotherapy alone.", "cmTrial");
record(oes, "p75-ni-all-ttr", escc, ni, "objective-response",
  "Median time to response among responders was 1.5 months with nivolumab plus ipilimumab versus 1.5 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-all-dor", escc, ni, "objective-response",
  "Median response duration among responders was 11.1 months with nivolumab plus ipilimumab versus 7.1 months with chemotherapy alone.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-all-dor-24", escc, ni, "objective-response",
  "At 24 months, 29% of responders with nivolumab plus ipilimumab versus 13% with chemotherapy alone remained in response.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-ni-low-os-median", below, ni, "overall-survival",
  "For tumour-cell PD-L1 <1%, median overall survival was 11.9 months with nivolumab plus ipilimumab versus 12.2 months with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-ni-low-pfs-median", below, ni, "progression-free-survival",
  "For tumour-cell PD-L1 <1%, median progression-free survival was 2.8 months with nivolumab plus ipilimumab versus 5.7 months with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true, timeOrigin: "randomization" });
record(oes, "p75-ni-low-orr", below, ni, "objective-response",
  "For tumour-cell PD-L1 <1%, objective response was 20% with nivolumab plus ipilimumab versus 33% with chemotherapy alone.", "cmSub", { subgroup: true, exploratory: true });
record(oes, "p75-ni-low-dor-24", below, ni, "objective-response",
  "For tumour-cell PD-L1 <1%, 20% of responders with nivolumab plus ipilimumab versus 13% with chemotherapy alone remained in response at least 24 months.", "responders", { subgroup: true, exploratory: true });
record(oes, "p75-nc-baseline", escc, nc, "overall-survival",
  "Survival generally favoured nivolumab plus chemotherapy over chemotherapy across the reported baseline groups.", "cmSub", { exploratory: true });
record(oes, "p75-nc-marker", escc, nc, "overall-survival",
  "The investigators saw no further increase in survival benefit with nivolumab plus chemotherapy above the 1% tumour-cell PD-L1 threshold.", "cmSub", { exploratory: true });
record(oes, "p75-nc-ae-any-event", escc, nc, "adverse-event",
  "Treatment-related adverse events of any grade occurred in 297 of 310 with nivolumab plus chemotherapy versus 275 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-any-event-severe", escc, nc, "adverse-event",
  "Treatment-related adverse events of grade 3–4 occurred in 151 of 310 with nivolumab plus chemotherapy versus 110 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-serious-events", escc, nc, "adverse-event",
  "Treatment-related serious events (any grade) occurred in 74 of 310 with nivolumab plus chemotherapy versus 49 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-serious-events-severe", escc, nc, "adverse-event",
  "Treatment-related serious events (grade 3–4) occurred in 58 of 310 with nivolumab plus chemotherapy versus 40 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-events-leading-to-discontinuation", escc, nc, "treatment-discontinuation",
  "Treatment-related events leading to discontinuation of any study drug (any grade) occurred in 107 of 310 with nivolumab plus chemotherapy versus 63 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-events-leading-to-discontinuation-severe", escc, nc, "treatment-discontinuation",
  "Treatment-related events leading to discontinuation of any study drug (grade 3–4) occurred in 30 of 310 with nivolumab plus chemotherapy versus 18 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-events-leading-to-death", escc, nc, "adverse-event",
  "Treatment-related deaths occurred in 5 of 310 with nivolumab plus chemotherapy versus 5 of 304 with chemotherapy alone.", "fatal", { exploratory: true });
record(oes, "p75-nc-ae-nausea", escc, nc, "adverse-event",
  "Treatment-related nausea (any grade) occurred in 183 of 310 with nivolumab plus chemotherapy versus 158 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-nausea-severe", escc, nc, "adverse-event",
  "Treatment-related nausea (grade 3–4) occurred in 11 of 310 with nivolumab plus chemotherapy versus 8 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-decreased-appetite", escc, nc, "adverse-event",
  "Treatment-related decreased appetite (any grade) occurred in 132 of 310 with nivolumab plus chemotherapy versus 130 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-decreased-appetite-severe", escc, nc, "adverse-event",
  "Treatment-related decreased appetite (grade 3–4) occurred in 13 of 310 with nivolumab plus chemotherapy versus 9 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-stomatitis", escc, nc, "adverse-event",
  "Treatment-related stomatitis (any grade) occurred in 99 of 310 with nivolumab plus chemotherapy versus 71 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-stomatitis-severe", escc, nc, "adverse-event",
  "Treatment-related stomatitis (grade 3–4) occurred in 20 of 310 with nivolumab plus chemotherapy versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-anemia", escc, nc, "adverse-event",
  "Treatment-related anaemia (any grade) occurred in 99 of 310 with nivolumab plus chemotherapy versus 67 of 304 with chemotherapy alone.", "anaemia", { exploratory: true });
record(oes, "p75-nc-ae-anemia-severe", escc, nc, "adverse-event",
  "Treatment-related anaemia (grade 3–4) occurred in 30 of 310 with nivolumab plus chemotherapy versus 17 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-neutrophil-count-decreased", escc, nc, "adverse-event",
  "Treatment-related decreases in neutrophil count (any grade) occurred in 65 of 310 with nivolumab plus chemotherapy versus 52 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-neutrophil-count-decreased-severe", escc, nc, "adverse-event",
  "Treatment-related decreases in neutrophil count (grade 3–4) occurred in 25 of 310 with nivolumab plus chemotherapy versus 24 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-fatigue", escc, nc, "adverse-event",
  "Treatment-related fatigue (any grade) occurred in 61 of 310 with nivolumab plus chemotherapy versus 50 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-fatigue-severe", escc, nc, "adverse-event",
  "Treatment-related fatigue (grade 3–4) occurred in 7 of 310 with nivolumab plus chemotherapy versus 11 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-constipation", escc, nc, "adverse-event",
  "Treatment-related constipation (any grade) occurred in 59 of 310 with nivolumab plus chemotherapy versus 66 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-constipation-severe", escc, nc, "adverse-event",
  "Treatment-related constipation (grade 3–4) occurred in 2 of 310 with nivolumab plus chemotherapy versus 1 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-diarrhea", escc, nc, "adverse-event",
  "Treatment-related diarrhoea (any grade) occurred in 59 of 310 with nivolumab plus chemotherapy versus 46 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-diarrhea-severe", escc, nc, "adverse-event",
  "Treatment-related diarrhoea (grade 3–4) occurred in 3 of 310 with nivolumab plus chemotherapy versus 6 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-vomiting", escc, nc, "adverse-event",
  "Treatment-related vomiting (any grade) occurred in 56 of 310 with nivolumab plus chemotherapy versus 49 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-vomiting-severe", escc, nc, "adverse-event",
  "Treatment-related vomiting (grade 3–4) occurred in 7 of 310 with nivolumab plus chemotherapy versus 9 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-malaise", escc, nc, "adverse-event",
  "Treatment-related malaise (any grade) occurred in 51 of 310 with nivolumab plus chemotherapy versus 45 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-malaise-severe", escc, nc, "adverse-event",
  "Treatment-related malaise (grade 3–4) occurred in 0 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-white-blood-cell-count-decreased", escc, nc, "adverse-event",
  "Treatment-related decreases in white blood cell count (any grade) occurred in 43 of 310 with nivolumab plus chemotherapy versus 28 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-white-blood-cell-count-decreased-severe", escc, nc, "adverse-event",
  "Treatment-related decreases in white blood cell count (grade 3–4) occurred in 11 of 310 with nivolumab plus chemotherapy versus 6 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-hiccups", escc, nc, "adverse-event",
  "Treatment-related hiccups (any grade) occurred in 42 of 310 with nivolumab plus chemotherapy versus 53 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-hiccups-severe", escc, nc, "adverse-event",
  "Treatment-related hiccups (grade 3–4) occurred in 0 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-blood-creatinine-increased", escc, nc, "adverse-event",
  "Treatment-related increases in blood creatinine (any grade) occurred in 38 of 310 with nivolumab plus chemotherapy versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-blood-creatinine-increased-severe", escc, nc, "adverse-event",
  "Treatment-related increases in blood creatinine (grade 3–4) occurred in 1 of 310 with nivolumab plus chemotherapy versus 1 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-platelet-count-decreased", escc, nc, "adverse-event",
  "Treatment-related decreases in platelet count (any grade) occurred in 36 of 310 with nivolumab plus chemotherapy versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-platelet-count-decreased-severe", escc, nc, "adverse-event",
  "Treatment-related decreases in platelet count (grade 3–4) occurred in 3 of 310 with nivolumab plus chemotherapy versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-mucosal-inflammation", escc, nc, "adverse-event",
  "Treatment-related mucosal inflammation (any grade) occurred in 34 of 310 with nivolumab plus chemotherapy versus 26 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-mucosal-inflammation-severe", escc, nc, "adverse-event",
  "Treatment-related mucosal inflammation (grade 3–4) occurred in 8 of 310 with nivolumab plus chemotherapy versus 4 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-alopecia", escc, nc, "adverse-event",
  "Treatment-related alopecia (any grade) occurred in 31 of 310 with nivolumab plus chemotherapy versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-alopecia-severe", escc, nc, "adverse-event",
  "Treatment-related alopecia (grade 3–4) occurred in 0 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-neutropenia", escc, nc, "adverse-event",
  "Treatment-related neutropenia (any grade) occurred in 30 of 310 with nivolumab plus chemotherapy versus 20 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-neutropenia-severe", escc, nc, "adverse-event",
  "Treatment-related neutropenia (grade 3–4) occurred in 9 of 310 with nivolumab plus chemotherapy versus 7 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-rash", escc, nc, "adverse-event",
  "Treatment-related rash (any grade) occurred in 24 of 310 with nivolumab plus chemotherapy versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-rash-severe", escc, nc, "adverse-event",
  "Treatment-related rash (grade 3–4) occurred in 1 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-pruritus", escc, nc, "adverse-event",
  "Treatment-related pruritus (any grade) occurred in 23 of 310 with nivolumab plus chemotherapy versus 3 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-pruritus-severe", escc, nc, "adverse-event",
  "Treatment-related pruritus (grade 3–4) occurred in 0 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-hypothyroidism", escc, nc, "adverse-event",
  "Treatment-related hypothyroidism (any grade) occurred in 20 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-ae-hypothyroidism-severe", escc, nc, "adverse-event",
  "Treatment-related hypothyroidism (grade 3–4) occurred in 0 of 310 with nivolumab plus chemotherapy versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-nc-younger-severe", escc, nc, "adverse-event",
  "Grade 3–4 treatment-related adverse events in participants younger than 65 occurred in 74 of 163 with nivolumab plus chemotherapy versus 44 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-younger-serious", escc, nc, "adverse-event",
  "Serious grade 3–4 treatment-related adverse events in participants younger than 65 occurred in 25 of 163 with nivolumab plus chemotherapy versus 16 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-younger-stop", escc, nc, "treatment-discontinuation",
  "Discontinuation of any study drug for treatment-related adverse events in participants younger than 65 occurred in 49 of 163 with nivolumab plus chemotherapy versus 27 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-older-severe", escc, nc, "adverse-event",
  "Grade 3–4 treatment-related adverse events in participants aged 65 or older occurred in 77 of 147 with nivolumab plus chemotherapy versus 66 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-older-serious", escc, nc, "adverse-event",
  "Serious grade 3–4 treatment-related adverse events in participants aged 65 or older occurred in 33 of 147 with nivolumab plus chemotherapy versus 24 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-older-stop", escc, nc, "treatment-discontinuation",
  "Discontinuation of any study drug for treatment-related adverse events in participants aged 65 or older occurred in 58 of 147 with nivolumab plus chemotherapy versus 36 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-nc-progression-stop", escc, nc, "treatment-discontinuation",
  "Progression prompted discontinuation for 61% with nivolumab plus chemotherapy versus 66% with chemotherapy.", "exposure", { exploratory: true });
record(oes, "p75-nc-duration", escc, nc, "treatment-received",
  "Median treatment duration was 5.7 months with nivolumab plus chemotherapy versus 3.4 months with chemotherapy.", "exposure", { exploratory: true });
record(oes, "p75-nc-subsequent", escc, nc, "treatment-received",
  "After nivolumab plus chemotherapy, 56% received subsequent therapy versus 63% after chemotherapy alone.", "exposure");
record(oes, "p75-nc-systemic", escc, nc, "treatment-received",
  "After nivolumab plus chemotherapy, 52% received subsequent systemic treatment versus 56% after chemotherapy alone.", "exposure");
record(oes, "p75-nc-immuno", escc, nc, "treatment-received",
  "After nivolumab plus chemotherapy, 9% received subsequent immunotherapy versus 18% after chemotherapy alone.", "exposure");
record(oes, "p75-ni-baseline", escc, ni, "overall-survival",
  "Survival generally favoured nivolumab plus ipilimumab over chemotherapy across the reported baseline groups.", "cmSub", { exploratory: true });
record(oes, "p75-ni-marker", escc, ni, "overall-survival",
  "The investigators saw no further increase in survival benefit with nivolumab plus ipilimumab above the 1% tumour-cell PD-L1 threshold.", "cmSub", { exploratory: true });
record(oes, "p75-ni-liver", escc, ni, "overall-survival",
  "The authors described less apparent survival benefit from nivolumab plus ipilimumab among people with liver metastases.", "cmSub", { exploratory: true });
record(oes, "p75-ni-ae-any-event", escc, ni, "adverse-event",
  "Treatment-related adverse events of any grade occurred in 256 of 322 with nivolumab plus ipilimumab versus 275 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-any-event-severe", escc, ni, "adverse-event",
  "Treatment-related adverse events of grade 3–4 occurred in 105 of 322 with nivolumab plus ipilimumab versus 110 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-serious-events", escc, ni, "adverse-event",
  "Treatment-related serious events (any grade) occurred in 105 of 322 with nivolumab plus ipilimumab versus 49 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-serious-events-severe", escc, ni, "adverse-event",
  "Treatment-related serious events (grade 3–4) occurred in 75 of 322 with nivolumab plus ipilimumab versus 40 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-events-leading-to-discontinuation", escc, ni, "treatment-discontinuation",
  "Treatment-related events leading to discontinuation of any study drug (any grade) occurred in 60 of 322 with nivolumab plus ipilimumab versus 63 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-events-leading-to-discontinuation-severe", escc, ni, "treatment-discontinuation",
  "Treatment-related events leading to discontinuation of any study drug (grade 3–4) occurred in 44 of 322 with nivolumab plus ipilimumab versus 18 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-events-leading-to-death", escc, ni, "adverse-event",
  "Treatment-related deaths occurred in 7 of 322 with nivolumab plus ipilimumab versus 5 of 304 with chemotherapy alone.", "fatal", { exploratory: true });
record(oes, "p75-ni-ae-nausea", escc, ni, "adverse-event",
  "Treatment-related nausea (any grade) occurred in 26 of 322 with nivolumab plus ipilimumab versus 158 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-nausea-severe", escc, ni, "adverse-event",
  "Treatment-related nausea (grade 3–4) occurred in 1 of 322 with nivolumab plus ipilimumab versus 8 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-decreased-appetite", escc, ni, "adverse-event",
  "Treatment-related decreased appetite (any grade) occurred in 19 of 322 with nivolumab plus ipilimumab versus 130 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-decreased-appetite-severe", escc, ni, "adverse-event",
  "Treatment-related decreased appetite (grade 3–4) occurred in 5 of 322 with nivolumab plus ipilimumab versus 9 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-stomatitis", escc, ni, "adverse-event",
  "Treatment-related stomatitis (any grade) occurred in 15 of 322 with nivolumab plus ipilimumab versus 71 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-stomatitis-severe", escc, ni, "adverse-event",
  "Treatment-related stomatitis (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-anemia", escc, ni, "adverse-event",
  "Treatment-related anaemia (any grade) occurred in 13 of 322 with nivolumab plus ipilimumab versus 67 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-anemia-severe", escc, ni, "adverse-event",
  "Treatment-related anaemia (grade 3–4) occurred in 2 of 322 with nivolumab plus ipilimumab versus 17 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-neutrophil-count-decreased", escc, ni, "adverse-event",
  "Treatment-related decreases in neutrophil count (any grade) occurred in 2 of 322 with nivolumab plus ipilimumab versus 52 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-neutrophil-count-decreased-severe", escc, ni, "adverse-event",
  "Treatment-related decreases in neutrophil count (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 24 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-fatigue", escc, ni, "adverse-event",
  "Treatment-related fatigue (any grade) occurred in 29 of 322 with nivolumab plus ipilimumab versus 50 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-fatigue-severe", escc, ni, "adverse-event",
  "Treatment-related fatigue (grade 3–4) occurred in 4 of 322 with nivolumab plus ipilimumab versus 11 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-constipation", escc, ni, "adverse-event",
  "Treatment-related constipation (any grade) occurred in 7 of 322 with nivolumab plus ipilimumab versus 66 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-constipation-severe", escc, ni, "adverse-event",
  "Treatment-related constipation (grade 3–4) occurred in 1 of 322 with nivolumab plus ipilimumab versus 1 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-diarrhea", escc, ni, "adverse-event",
  "Treatment-related diarrhoea (any grade) occurred in 32 of 322 with nivolumab plus ipilimumab versus 46 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-diarrhea-severe", escc, ni, "adverse-event",
  "Treatment-related diarrhoea (grade 3–4) occurred in 2 of 322 with nivolumab plus ipilimumab versus 6 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-vomiting", escc, ni, "adverse-event",
  "Treatment-related vomiting (any grade) occurred in 19 of 322 with nivolumab plus ipilimumab versus 49 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-vomiting-severe", escc, ni, "adverse-event",
  "Treatment-related vomiting (grade 3–4) occurred in 5 of 322 with nivolumab plus ipilimumab versus 9 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-malaise", escc, ni, "adverse-event",
  "Treatment-related malaise (any grade) occurred in 13 of 322 with nivolumab plus ipilimumab versus 45 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-malaise-severe", escc, ni, "adverse-event",
  "Treatment-related malaise (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-white-blood-cell-count-decreased", escc, ni, "adverse-event",
  "Treatment-related decreases in white blood cell count (any grade) occurred in 3 of 322 with nivolumab plus ipilimumab versus 28 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-white-blood-cell-count-decreased-severe", escc, ni, "adverse-event",
  "Treatment-related decreases in white blood cell count (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 6 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-hiccups", escc, ni, "adverse-event",
  "Treatment-related hiccups (any grade) occurred in 2 of 322 with nivolumab plus ipilimumab versus 53 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-hiccups-severe", escc, ni, "adverse-event",
  "Treatment-related hiccups (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-blood-creatinine-increased", escc, ni, "adverse-event",
  "Treatment-related increases in blood creatinine (any grade) occurred in 5 of 322 with nivolumab plus ipilimumab versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-blood-creatinine-increased-severe", escc, ni, "adverse-event",
  "Treatment-related increases in blood creatinine (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 1 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-platelet-count-decreased", escc, ni, "adverse-event",
  "Treatment-related decreases in platelet count (any grade) occurred in 6 of 322 with nivolumab plus ipilimumab versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-platelet-count-decreased-severe", escc, ni, "adverse-event",
  "Treatment-related decreases in platelet count (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-mucosal-inflammation", escc, ni, "adverse-event",
  "Treatment-related mucosal inflammation (any grade) occurred in 3 of 322 with nivolumab plus ipilimumab versus 26 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-mucosal-inflammation-severe", escc, ni, "adverse-event",
  "Treatment-related mucosal inflammation (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 4 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-alopecia", escc, ni, "adverse-event",
  "Treatment-related alopecia (any grade) occurred in 2 of 322 with nivolumab plus ipilimumab versus 32 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-alopecia-severe", escc, ni, "adverse-event",
  "Treatment-related alopecia (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-neutropenia", escc, ni, "adverse-event",
  "Treatment-related neutropenia (any grade) occurred in 0 of 322 with nivolumab plus ipilimumab versus 20 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-neutropenia-severe", escc, ni, "adverse-event",
  "Treatment-related neutropenia (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 7 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-rash", escc, ni, "adverse-event",
  "Treatment-related rash (any grade) occurred in 56 of 322 with nivolumab plus ipilimumab versus 5 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-rash-severe", escc, ni, "adverse-event",
  "Treatment-related rash (grade 3–4) occurred in 7 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-pruritus", escc, ni, "adverse-event",
  "Treatment-related pruritus (any grade) occurred in 43 of 322 with nivolumab plus ipilimumab versus 3 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-pruritus-severe", escc, ni, "adverse-event",
  "Treatment-related pruritus (grade 3–4) occurred in 3 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-hypothyroidism", escc, ni, "adverse-event",
  "Treatment-related hypothyroidism (any grade) occurred in 43 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-ae-hypothyroidism-severe", escc, ni, "adverse-event",
  "Treatment-related hypothyroidism (grade 3–4) occurred in 0 of 322 with nivolumab plus ipilimumab versus 0 of 304 with chemotherapy alone.", "tox", { exploratory: true });
record(oes, "p75-ni-younger-severe", escc, ni, "adverse-event",
  "Grade 3–4 treatment-related adverse events in participants younger than 65 occurred in 54 of 182 with nivolumab plus ipilimumab versus 44 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-younger-serious", escc, ni, "adverse-event",
  "Serious grade 3–4 treatment-related adverse events in participants younger than 65 occurred in 41 of 182 with nivolumab plus ipilimumab versus 16 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-younger-stop", escc, ni, "treatment-discontinuation",
  "Discontinuation of any study drug for treatment-related adverse events in participants younger than 65 occurred in 27 of 182 with nivolumab plus ipilimumab versus 27 of 155 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-older-severe", escc, ni, "adverse-event",
  "Grade 3–4 treatment-related adverse events in participants aged 65 or older occurred in 51 of 140 with nivolumab plus ipilimumab versus 66 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-older-serious", escc, ni, "adverse-event",
  "Serious grade 3–4 treatment-related adverse events in participants aged 65 or older occurred in 34 of 140 with nivolumab plus ipilimumab versus 24 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-older-stop", escc, ni, "treatment-discontinuation",
  "Discontinuation of any study drug for treatment-related adverse events in participants aged 65 or older occurred in 33 of 140 with nivolumab plus ipilimumab versus 36 of 149 with chemotherapy alone.", "age", { subgroup: true, exploratory: true });
record(oes, "p75-ni-progression-stop", escc, ni, "treatment-discontinuation",
  "Progression prompted discontinuation for 57% with nivolumab plus ipilimumab versus 66% with chemotherapy.", "exposure", { exploratory: true });
record(oes, "p75-ni-duration", escc, ni, "treatment-received",
  "Median treatment duration was 2.8 months with nivolumab plus ipilimumab versus 3.4 months with chemotherapy.", "exposure", { exploratory: true });
record(oes, "p75-ni-subsequent", escc, ni, "treatment-received",
  "After nivolumab plus ipilimumab, 56% received subsequent therapy versus 63% after chemotherapy alone.", "exposure");
record(oes, "p75-ni-systemic", escc, ni, "treatment-received",
  "After nivolumab plus ipilimumab, 51% received subsequent systemic treatment versus 56% after chemotherapy alone.", "exposure");
record(oes, "p75-ni-immuno", escc, ni, "treatment-received",
  "After nivolumab plus ipilimumab, 7% received subsequent immunotherapy versus 18% after chemotherapy alone.", "exposure");
record(oes, "p75-cm-immune-0", escc, ncOnly, "adverse-event",
  "Within each organ category, at most 3% on nivolumab plus chemotherapy had grade 3 or 4 events of possible immune origin.", "immuneBound", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-all-0", escc, ncOnly, "adverse-event",
  "The report lists no grade 5 treatment-related events with nivolumab plus chemotherapy.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-serious-0", escc, ncOnly, "adverse-event",
  "The report lists no serious grade 5 treatment-related events with nivolumab plus chemotherapy.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-week-pos-0-median", stained, response0, "overall-survival",
  "With nivolumab plus chemotherapy (tumour-cell PD-L1 ≥1%), median survival in the week 18 analysis was 27.7 months for responders and 11.4 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-pos-0-hr", stained, response0, "overall-survival",
  "With nivolumab plus chemotherapy (tumour-cell PD-L1 ≥1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.26 (CI 0.17 to 0.4).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-0-median", escc, response0, "overall-survival",
  "With nivolumab plus chemotherapy (overall population), median survival in the week 18 analysis was 25.0 months for responders and 10.2 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-0-hr", escc, response0, "overall-survival",
  "With nivolumab plus chemotherapy (overall population), the hazard ratio for death in responders versus non-responders at week 18 was 0.36 (CI 0.27 to 0.47).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-0-median", below, response0, "overall-survival",
  "With nivolumab plus chemotherapy (tumour-cell PD-L1 <1%), median survival in the week 18 analysis was 21.8 months for responders and 9.5 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-0-hr", below, response0, "overall-survival",
  "With nivolumab plus chemotherapy (tumour-cell PD-L1 <1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.42 (CI 0.28 to 0.62).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-immune-1", escc, niOnly, "adverse-event",
  "Within each organ category, at most 6% on nivolumab plus ipilimumab had grade 3 or 4 events of possible immune origin.", "immuneBound", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-all-1", escc, niOnly, "adverse-event",
  "The report lists two grade 5 treatment-related events with nivolumab plus ipilimumab.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-serious-1", escc, niOnly, "adverse-event",
  "The report lists two serious grade 5 treatment-related events with nivolumab plus ipilimumab.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-week-pos-1-median", stained, response1, "overall-survival",
  "With nivolumab plus ipilimumab (tumour-cell PD-L1 ≥1%), median survival in the week 18 analysis was 28.8 months for responders and 13.1 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-pos-1-hr", stained, response1, "overall-survival",
  "With nivolumab plus ipilimumab (tumour-cell PD-L1 ≥1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.4 (CI 0.26 to 0.62).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-1-median", escc, response1, "overall-survival",
  "With nivolumab plus ipilimumab (overall population), median survival in the week 18 analysis was 29.7 months for responders and 13.7 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-1-hr", escc, response1, "overall-survival",
  "With nivolumab plus ipilimumab (overall population), the hazard ratio for death in responders versus non-responders at week 18 was 0.41 (CI 0.29 to 0.57).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-1-median", below, response1, "overall-survival",
  "With nivolumab plus ipilimumab (tumour-cell PD-L1 <1%), median survival in the week 18 analysis was 36.0 months for responders and 15.0 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-1-hr", below, response1, "overall-survival",
  "With nivolumab plus ipilimumab (tumour-cell PD-L1 <1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.4 (CI 0.23 to 0.71).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-immune-2", escc, chemoOnly, "adverse-event",
  "Within each organ category, at most 2% on chemotherapy alone had grade 3 or 4 events of possible immune origin.", "immuneBound", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-all-2", escc, chemoOnly, "adverse-event",
  "The report lists one grade 5 treatment-related event with chemotherapy alone.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-grade-five-serious-2", escc, chemoOnly, "adverse-event",
  "The report lists one serious grade 5 treatment-related event with chemotherapy alone.", "fatal", { exploratory: true, single: true });
record(oes, "p75-cm-week-pos-2-median", stained, response2, "overall-survival",
  "With chemotherapy alone (tumour-cell PD-L1 ≥1%), median survival in the week 18 analysis was 16.1 months for responders and 9.4 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-pos-2-hr", stained, response2, "overall-survival",
  "With chemotherapy alone (tumour-cell PD-L1 ≥1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.47 (CI 0.28 to 0.77).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-2-median", escc, response2, "overall-survival",
  "With chemotherapy alone (overall population), median survival in the week 18 analysis was 20.9 months for responders and 10.0 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-all-2-hr", escc, response2, "overall-survival",
  "With chemotherapy alone (overall population), the hazard ratio for death in responders versus non-responders at week 18 was 0.42 (CI 0.31 to 0.57).", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-2-median", below, response2, "overall-survival",
  "With chemotherapy alone (tumour-cell PD-L1 <1%), median survival in the week 18 analysis was 21.8 months for responders and 9.5 months for non-responders.", "landmark", { subgroup: true, exploratory: true });
record(oes, "p75-cm-week-low-2-hr", below, response2, "overall-survival",
  "With chemotherapy alone (tumour-cell PD-L1 <1%), the hazard ratio for death in responders versus non-responders at week 18 was 0.42 (CI 0.28 to 0.62).", "landmark", { subgroup: true, exploratory: true });

// PMC7290945 (PMID 32423156)
record(gall, "p75-g-random-0", gallbladder, chole, "gallbladder-cancer-detection",
  "Incidental gallbladder cancer was found after 0.6% of operations (95% CI 0.5% to 0.8%) across studies.", "incidence", { single: true });
record(gall, "p75-g-fixed-0", gallbladder, chole, "gallbladder-cancer-detection",
  "All contributing studies had a pooled incidental cancer proportion of 0.005 (95% CI 0.005 to 0.005) in the fixed-effects model.", "incidence", { single: true });
record(gall, "p75-g-random-1", gallbladder, chole, "gallbladder-cancer-detection",
  "Incidental gallbladder cancer was found after 0.7% of operations (95% CI 0.5% to 0.9%) in the laparoscopic subgroup.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-1", gallbladder, chole, "gallbladder-cancer-detection",
  "Laparoscopic surgery had a pooled incidental cancer proportion of 0.007 (95% CI 0.007 to 0.008) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-random-2", gallbladder, chole, "gallbladder-cancer-detection",
  "Registry studies had a pooled incidental cancer proportion of 0.002 (95% CI 0.001 to 0.005) in the random-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-2", gallbladder, chole, "gallbladder-cancer-detection",
  "Registry studies had a pooled incidental cancer proportion of 0.003 (95% CI 0.002 to 0.003) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-random-3", gallbladder, chole, "gallbladder-cancer-detection",
  "Individual hospitals had a pooled incidental cancer proportion of 0.007 (95% CI 0.006 to 0.008) in the random-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-3", gallbladder, chole, "gallbladder-cancer-detection",
  "Individual hospitals had a pooled incidental cancer proportion of 0.007 (95% CI 0.007 to 0.008) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-random-4", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies including the 1990s had a pooled incidental cancer proportion of 0.007 (95% CI 0.004 to 0.01) in the random-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-4", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies including the 1990s had a pooled incidental cancer proportion of 0.007 (95% CI 0.006 to 0.007) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-random-5", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies including the 2000s had a pooled incidental cancer proportion of 0.006 (95% CI 0.004 to 0.008) in the random-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-5", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies including the 2000s had a pooled incidental cancer proportion of 0.004 (95% CI 0.004 to 0.004) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-random-6", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies after 2010 had a pooled incidental cancer proportion of 0.007 (95% CI 0.004 to 0.012) in the random-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-fixed-6", gallbladder, chole, "gallbladder-cancer-detection",
  "Studies after 2010 had a pooled incidental cancer proportion of 0.006 (95% CI 0.005 to 0.008) in the fixed-effects model.", "incidence", { subgroup: true, single: true });
record(gall, "p75-g-series-2", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Ahn and colleagues reported 73 incidental gallbladder cancers in 4629 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-3", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Aoki and colleagues reported 11 incidental gallbladder cancers in 990 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-4", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Apodaca-Rueda and colleagues reported 13 incidental gallbladder cancers in 893 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-5", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Basak and colleagues reported 4 incidental gallbladder cancers in 1747 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-6", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Braghetto and colleagues reported 15 incidental gallbladder cancers in 6500 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-7", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Cavallaro and colleagues reported 9 incidental gallbladder cancers in 1480 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-8", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Chan and colleagues reported 11 incidental gallbladder cancers in 1825 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-9", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Charfi and colleagues reported 155 incidental gallbladder cancers in 20584 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-10", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Choi and colleagues reported 33 incidental gallbladder cancers in 3145 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-13", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Dorobisz and colleagues reported 64 incidental gallbladder cancers in 7314 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-14", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Duzkoylu and colleagues reported 15 incidental gallbladder cancers in 8698 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-15", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Ferrarese and colleagues reported 7 incidental gallbladder cancers in 508 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-16", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Firat and colleagues reported 7 incidental gallbladder cancers in 1112 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-17", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Genc and colleagues reported 5 incidental gallbladder cancers in 5164 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-18", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Geramizadeh and colleagues reported 18 incidental gallbladder cancers in 4872 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-19", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Glauser and colleagues reported 69 incidental gallbladder cancers in 30960 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-20", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Goussous and colleagues reported 26 incidental gallbladder cancers in 5796 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-21", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Gulwani and colleagues reported 23 incidental gallbladder cancers in 2926 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-23", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Ioannidis and colleagues reported 14 incidental gallbladder cancers in 1536 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-24", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Jha and colleagues reported 20 incidental gallbladder cancers in 4800 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-25", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Kalita and colleagues reported 18 incidental gallbladder cancers in 4107 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-26", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Kim and colleagues reported 26 incidental gallbladder cancers in 2607 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-27", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Koppatz and colleagues reported 10 incidental gallbladder cancers in 2034 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-28", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Kwon and colleagues reported 10 incidental gallbladder cancers in 527 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-29", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Kwon and colleagues reported 38 incidental gallbladder cancers in 1793 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-30", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Lundgren and colleagues reported 213 incidental gallbladder cancers in 36010 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-31", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Martins-Filho and colleagues reported 10 incidental gallbladder cancers in 2018 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-33", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Mitrovic and colleagues reported 21 incidental gallbladder cancers in 3007 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-34", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Mori and colleagues reported 13 incidental gallbladder cancers in 456 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-35", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Nitta and colleagues reported 8 incidental gallbladder cancers in 529 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-36", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Panebianco and colleagues reported 6 incidental gallbladder cancers in 1188 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-37", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Patel and colleagues reported 7 incidental gallbladder cancers in 4027 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-38", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Pitt and colleagues reported 170 incidental gallbladder cancers in 91260 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-39", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Sarli and colleagues reported 20 incidental gallbladder cancers in 2300 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-40", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Shimizu and colleagues reported 10 incidental gallbladder cancers in 1195 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-41", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Solaini and colleagues reported 7 incidental gallbladder cancers in 864 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-42", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Talreja and colleagues reported 11 incidental gallbladder cancers in 964 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-43", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Tantia and colleagues reported 19 incidental gallbladder cancers in 3205 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-44", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Tatli and colleagues reported 7 incidental gallbladder cancers in 341 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-45", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Tian and colleagues reported 69 incidental gallbladder cancers in 7582 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-46", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Utsumi and colleagues reported 8 incidental gallbladder cancers in 352 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-48", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Xu and colleagues reported 36 incidental gallbladder cancers in 8005 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-49", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Yamamoto and colleagues reported 9 incidental gallbladder cancers in 1663 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-50", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Yi and colleagues reported 38 incidental gallbladder cancers in 14073 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-51", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Zhang and colleagues reported 28 incidental gallbladder cancers in 11574 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-series-52", gallbladder, chole, "gallbladder-cancer-detection",
  "The series by Zhu and colleagues reported 29 incidental gallbladder cancers in 4014 operations.", "series", { subgroup: true, single: true });
record(gall, "p75-g-registry", gallbladder, registry, "gallbladder-cancer-detection",
  "Incidental cancer was reported in 0.2% of registry cases versus 0.7% at individual hospitals (meta-regression p = 0.002).", "registry", { subgroup: true });
record(gall, "p75-g-era", gallbladder, era, "gallbladder-cancer-detection",
  "The review found no significant difference in incidental cancer rates by study year.", "registry", { subgroup: true });
record(gall, "p75-g-ptis-random", igbc, chole, "gallbladder-cancer-detection",
  "The random-effects estimate for pTis was 13.0% of incidental cancers (95% CI 7.9% to 20.6%).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-ptis-fixed", igbc, chole, "gallbladder-cancer-detection",
  "The fixed-effects estimate for the proportion of incidental cancers at pTis was 0.125 (95% CI 0.094 to 0.163).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt1-random", igbc, chole, "gallbladder-cancer-detection",
  "The random-effects estimate for pT1 was 34.1% of incidental cancers (95% CI 28.3% to 40.3%).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt1-fixed", igbc, chole, "gallbladder-cancer-detection",
  "The fixed-effects estimate for the proportion of incidental cancers at pT1 was 0.3 (95% CI 0.27 to 0.331).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt2-random", igbc, chole, "gallbladder-cancer-detection",
  "The random-effects estimate for pT2 was 39.7% of incidental cancers (95% CI 34.8% to 44.8%).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt2-fixed", igbc, chole, "gallbladder-cancer-detection",
  "The fixed-effects estimate for the proportion of incidental cancers at pT2 was 0.395 (95% CI 0.364 to 0.426).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt3-random", igbc, chole, "gallbladder-cancer-detection",
  "The random-effects estimate for pT3 was 22.7% of incidental cancers (95% CI 19.5% to 26.4%).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt3-fixed", igbc, chole, "gallbladder-cancer-detection",
  "The fixed-effects estimate for the proportion of incidental cancers at pT3 was 0.23 (95% CI 0.203 to 0.26).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt4-random", igbc, chole, "gallbladder-cancer-detection",
  "The random-effects estimate for pT4 was 12.5% of incidental cancers (95% CI 7.3% to 20.6%).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-pt4-fixed", igbc, chole, "gallbladder-cancer-detection",
  "The fixed-effects estimate for the proportion of incidental cancers at pT4 was 0.156 (95% CI 0.126 to 0.191).", "stage", { subgroup: true, single: true });
record(gall, "p75-g-demog-2-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases — mean age was 65.291 years (95% CI 63.867 to 66.715) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-2-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases — mean age was 70.239 years (95% CI 69.945 to 70.534) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-3-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, laparoscopic surgery — mean age was 64.179 years (95% CI 61.28 to 67.077) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-3-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, laparoscopic surgery — mean age was 69.234 years (95% CI 68.703 to 69.765) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-4-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, registry data — mean age was 71.149 years (95% CI 69.89 to 72.408) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-4-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, registry data — mean age was 71.613 years (95% CI 71.208 to 72.017) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-5-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, individual hospitals — mean age was 64.629 years (95% CI 62.801 to 66.458) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-5-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, individual hospitals — mean age was 68.695 years (95% CI 68.265 to 69.124) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-6-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group — mean age was 52.023 years (95% CI 49.208 to 54.839) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-6-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group — mean age was 49.797 years (95% CI 49.77 to 49.824) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-7-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, laparoscopic surgery — mean age was 49.014 years (95% CI 43.925 to 54.103) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-7-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, laparoscopic surgery — mean age was 48.289 years (95% CI 48.048 to 48.529) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-8-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, individual hospitals — mean age was 52.023 years (95% CI 49.208 to 54.839) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-8-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, individual hospitals — mean age was 49.797 years (95% CI 49.77 to 49.824) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-10-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases — female proportion was 0.694 (95% CI 0.66 to 0.727) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-10-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases — female proportion was 0.695 (95% CI 0.668 to 0.721) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-11-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, laparoscopic surgery — female proportion was 0.658 (95% CI 0.607 to 0.705) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-11-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, laparoscopic surgery — female proportion was 0.658 (95% CI 0.607 to 0.705) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-12-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, registry data — female proportion was 0.761 (95% CI 0.628 to 0.857) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-12-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, registry data — female proportion was 0.735 (95% CI 0.691 to 0.775) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-13-random", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, individual hospitals — female proportion was 0.673 (95% CI 0.638 to 0.706) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-13-fixed", igbc, chole, "gallbladder-cancer-detection",
  "Incidental cases, individual hospitals — female proportion was 0.673 (95% CI 0.638 to 0.706) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-14-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group — female proportion was 0.689 (95% CI 0.659 to 0.717) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-14-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group — female proportion was 0.683 (95% CI 0.681 to 0.685) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-15-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, laparoscopic surgery — female proportion was 0.635 (95% CI 0.584 to 0.683) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-15-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, laparoscopic surgery — female proportion was 0.661 (95% CI 0.652 to 0.669) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-16-random", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, individual hospitals — female proportion was 0.689 (95% CI 0.659 to 0.717) in the random-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-demog-16-fixed", gallbladder, chole, "gallbladder-cancer-detection",
  "Overall group, individual hospitals — female proportion was 0.683 (95% CI 0.681 to 0.685) in the fixed-effects analysis.", "demog", { subgroup: true, single: true });
record(gall, "p75-g-compare-0", gallbladder, overall, "gallbladder-cancer-detection",
  "The body reports older age in incidental cases than in the overall group (p < 0.001).", "demog");
record(gall, "p75-g-compare-1", gallbladder, overall, "gallbladder-cancer-detection",
  "The female proportion did not differ significantly between incidental cases and the overall group (p = 0.817).", "demog");
record(gall, "p75-g-prog-0", gallbladder, diagnosis, "overall-survival",
  "The hazard ratio for death with incidental versus non-incidental diagnosis was 0.574 (95% CI 0.445 to 0.739).", "prognosis");
record(gall, "p75-g-prog-1", gallbladder, diagnosis, "disease-free-survival",
  "The hazard ratio for a disease-free survival event with incidental versus non-incidental diagnosis was 0.931 (95% CI 0.618 to 1.402).", "dfs", { imprecise: true });

// PMC5119987 (PMID 27726295)
record(gall, "p75-s-antibody", gallbladder, casesControls, "gallbladder-cancer-detection",
  "High anti-Vi antibody levels were present in 15.4% of gallbladder cancer cases, 5% of gallstone controls and 2.6% of population controls.", "vi");
record(gall, "p75-s-chile-combined", gallbladder, casesControls, "gallbladder-cancer-detection",
  "The unadjusted odds ratio for high anti-Vi levels in gallbladder cancer cases versus combined controls was 4.6 (95% CI 1.1 to 19.5).", "vi");
record(gall, "p75-s-chile-adjusted", gallbladder, casesControls, "gallbladder-cancer-detection",
  "The adjusted odds ratio for high anti-Vi levels in gallbladder cancer cases versus combined controls was 4 (95% CI 0.9 to 18.3).", "vi", { imprecise: true });
record(gall, "p75-s-chile-stone", gallbladder, stones, "gallbladder-cancer-detection",
  "The adjusted odds ratio for high anti-Vi levels in gallbladder cancer cases versus gallstone controls was 3.1 (95% CI 0.6 to 17.7).", "vi", { subgroup: true, imprecise: true });
record(gall, "p75-s-chile-population", gallbladder, population, "gallbladder-cancer-detection",
  "The adjusted odds ratio for high anti-Vi levels in gallbladder cancer cases versus population controls was 5.6 (95% CI 0.6 to 52.8).", "vi", { subgroup: true, imprecise: true });
record(gall, "p75-s-chile-controls", gallbladder, controls, "gallbladder-cancer-detection",
  "The odds ratio for high anti-Vi levels in gallstone controls versus population controls was 1.8 (95% CI 0.1 to 21.9).", "vi", { subgroup: true, imprecise: true });
record(gall, "p75-s-reduced", gallbladder, salmonella, "gallbladder-cancer-detection",
  "After exclusion of two outliers, the summary relative risk for gallbladder cancer associated with Salmonella exposure was 4.3 (95% CI 3.2 to 5.8).", "sal");
record(gall, "p75-s-culture", gallbladder, culture, "gallbladder-cancer-detection",
  "The pooled relative risk of gallbladder cancer associated with positive bile or stool culture was 5.0 (95% CI 2.7 to 9.3).", "sal", { subgroup: true });
record(gall, "p75-s-rr-3", gallbladder, viAssay, "gallbladder-cancer-detection",
  "VI antibody seropositivity (detection method) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.6 (95% CI 3.1 to 6.8).", "sal", { subgroup: true });
record(gall, "p75-s-rr-4", gallbladder, bile, "gallbladder-cancer-detection",
  "Bile culture (detection method) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.7 (95% CI 1.5 to 14.6).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-4", gallbladder, strata("Bile culture", "VI antibody seropositivity"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 1.0 (95% CI 0.5 to 2.4) comparing bile culture with vi antibody seropositivity.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-5", gallbladder, stool, "gallbladder-cancer-detection",
  "Stool culture (detection method) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 5.5 (95% CI 3.0 to 10.4).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-5", gallbladder, strata("Stool culture", "VI antibody seropositivity"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 1.2 (95% CI 0.6 to 2.5) comparing stool culture with vi antibody seropositivity.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-6", gallbladder, history, "gallbladder-cancer-detection",
  "Self‐report (detection method) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 1.3 (95% CI 0.9 to 2.0).", "sal", { subgroup: true, imprecise: true });
record(gall, "p75-s-contrast-6", gallbladder, strata("Self‐report", "VI antibody seropositivity"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 0.3 (95% CI 0.2 to 0.5) comparing self‐report with vi antibody seropositivity.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-8", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Stones (gallstones and/or bile duct) (referent group) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 2.5 (95% CI 1.4 to 4.2).", "sal", { subgroup: true });
record(gall, "p75-s-rr-9", gallbladder, salmonella, "gallbladder-cancer-detection",
  "General populationb (referent group) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 5.1 (95% CI 3.4 to 7.6).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-9", gallbladder, strata("General populationb", "Stones (gallstones and/or bile duct)"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 1.9 (95% CI 0.7 to 4.8) comparing general populationb with stones (gallstones and/or bile duct).", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-10", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Hepatobiliary patients (referent group) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 2.1 (95% CI 0.4 to 11.0).", "sal", { subgroup: true, imprecise: true });
record(gall, "p75-s-contrast-10", gallbladder, strata("Hepatobiliary patients", "Stones (gallstones and/or bile duct)"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 0.9 (95% CI 0.3 to 2.9) comparing hepatobiliary patients with stones (gallstones and/or bile duct).", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-11", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Nonhepatobiliary patients and cadavers (referent group) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 5.5 (95% CI 2.2 to 13.9).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-11", gallbladder, strata("Nonhepatobiliary patients and cadavers", "Stones (gallstones and/or bile duct)"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 2.2 (95% CI 0.8 to 5.9) comparing nonhepatobiliary patients and cadavers with stones (gallstones and/or bile duct).", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-13", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Case–control (study design) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.6 (95% CI 3.3 to 6.4).", "sal", { subgroup: true });
record(gall, "p75-s-rr-14", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Cohort (study design) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 2.7 (95% CI 1.1 to 6.6).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-14", gallbladder, strata("Cohort", "Case–control"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 0.6 (95% CI 0.2 to 1.5) comparing cohort with case–control.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-16", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Asia (region) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.3 (95% CI 3.0 to 6.3).", "sal", { subgroup: true });
record(gall, "p75-s-rr-17", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Central/South America (region) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 2.5 (95% CI 1.0 to 6.3).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-17", gallbladder, strata("Central/South America", "Asia"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 0.6 (95% CI 0.2 to 1.6) comparing central/south america with asia.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-19", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Hospital (population) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.4 (95% CI 3.0 to 6.4).", "sal", { subgroup: true });
record(gall, "p75-s-rr-20", gallbladder, salmonella, "gallbladder-cancer-detection",
  "General (population) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 3.9 (95% CI 2.1 to 7.2).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-20", gallbladder, strata("General", "Hospital"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 1.0 (95% CI 0.5 to 1.8) comparing general with hospital.", "metaContrast", { subgroup: true });
record(gall, "p75-s-rr-22", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Crude/hand‐calculated (statistical adjustment) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 4.3 (95% CI 2.9 to 6.5).", "sal", { subgroup: true });
record(gall, "p75-s-rr-23", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Adjusted (statistical adjustment) — the pooled relative risk of gallbladder cancer associated with Salmonella exposure was 3.9 (95% CI 2.2 to 7.0).", "sal", { subgroup: true });
record(gall, "p75-s-contrast-23", gallbladder, strata("Adjusted", "Crude/hand‐calculated"), "gallbladder-cancer-detection",
  "The ratio of relative risks for the Salmonella association with gallbladder cancer was 0.9 (95% CI 0.4 to 1.7) comparing adjusted with crude/hand‐calculated.", "metaContrast", { subgroup: true });
record(gall, "p75-s-method", gallbladder, salmonella, "gallbladder-cancer-detection",
  "Studies using self-reported exposure found a weaker association with gallbladder cancer than studies using Vi antibody status.", "metaContrast");
record(gall, "p75-s-negative-stools", gallbladder, specimen, "gallbladder-cancer-detection",
  "The Chilean study found no S. Typhi in the 35 tested samples of stools.", "specimen", { single: true });
record(gall, "p75-s-negative-tissue", gallbladder, specimen, "gallbladder-cancer-detection",
  "The Chilean study found no S. Typhi in the 35 tested samples of tissue.", "specimen", { single: true });
record(gall, "p75-s-negative-gallstones", gallbladder, specimen, "gallbladder-cancer-detection",
  "The Chilean study found no S. Typhi in the 35 tested samples of gallstones.", "specimen", { single: true });
record(gall, "p75-s-negative-bile", gallbladder, specimen, "gallbladder-cancer-detection",
  "The Chilean study found no S. Typhi in the 10 tested samples of bile.", "specimen", { single: true });
record(gall, "p75-s-nontyphi-tissue", gallbladder, specimen, "gallbladder-cancer-detection",
  "Non-Typhi Salmonella was detected in one of 10 tissue specimens from gallbladder cancer cases.", "specimen", { subgroup: true, single: true });
record(gall, "p75-s-nontyphi-bile", gallbladder, specimen, "gallbladder-cancer-detection",
  "Non-Typhi Salmonella was detected in one of 7 bile specimens from gallstone controls.", "specimen", { subgroup: true, single: true });

const additions: Record<string, SliceAddition> = {
  "oesophageal-treatment": oes,
  "incidental-gallbladder": gall,
};

export function appendPool75(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
