import { siteContentData } from "@/lib/convex-site";
import type { EntityInput, InstitutionInput, PersonInput, TrialInput } from "@/lib/schema";
import type { UkPathway, UkSource } from "@/lib/uk-pathway";
import type { Spike } from "./index";

/**
 * PANCREATIC CANCER: THE UK AND NHS LAYER. Facts checked 2026-09-24 against the pages cited on each row; re-read against
 * their sources on 2026-11-17 (second accuracy pass), with the corrections dated in the text.
 *
 * What is here: the UK figures by nation (Cancer Research UK on the four registries; Public Health Scotland's open data
 * CSV, the Welsh Cancer Intelligence and Surveillance Unit's count, stage and mortality spreadsheets and the Northern
 * Ireland Cancer Registry's tables, each read from its own download; NDRS pages answered 403), the National Pancreatic
 * Cancer Audit's 2026 State of the Nation report with its headline findings and dates, the NHS route from the NG12
 * referral rules (including the over-60 weight loss with new-onset diabetes rule) through the 28, 31 and 62 day standards,
 * the specialist HPB MDT and the 23 English surgical hubs, Pancreatic Cancer UK's Optimal Care Pathway, PERT, dietetic
 * and diabetes input and germline testing; every NICE decision on a pancreatic cancer medicine, verified on nice.org.uk
 * (one recommendation, one refusal, two terminated appraisals), NG85's chemotherapy recommendations and the SMC's four
 * decisions; the tests a patient can ask about; the UK trials open with their ISRCTN sites; the UK trial legacy (ESPAC,
 * EUROPAC, Precision-Panc); UK researchers from their public university pages; the charities, the costs and the benefits;
 * and where the four nations differ. No figure is remembered: each carries the page it was read from. Where a page could
 * not be read, the gap is named with the response the server gave.
 *
 * The cancer record is `pancreatic` (src/data/cancers.ts, "Pancreatic ductal adenocarcinoma"); the resectability and
 * molecular subtype records in src/data/pancreatic-subtypes.ts are aliases. This file adds the HPB units the gallbladder
 * pass did not record (Hull, Stoke, Coventry, Guildford, Blackburn, Dundee, Aberdeen, Inverness), the two pancreatic
 * charities, the Glasgow research centre, five researchers, the EUROPAC and Precision-Panc records, and the `ukPathway`.
 */
const asOf = "2026-09-24";

// ======================= SOURCES =======================
const CRUK = "https://www.cancerresearchuk.org/health-professional/cancer-statistics/statistics-by-cancer-type/pancreatic-cancer";
const nice = (ta: number) => `https://www.nice.org.uk/guidance/ta${ta}`;
const smc = (slug: string) => `https://scottishmedicines.org.uk/medicines-advice/${slug}/`;
const isrctn = (n: string) => `https://www.isrctn.com/ISRCTN${n}`;
const epmc = (pmid: string) => `https://europepmc.org/article/MED/${pmid}`;
const bpor = (q: string) => `https://bepartofresearch.nihr.ac.uk/results/search-results?query=${encodeURIComponent(q)}`;
const S = {
  // Cancer Research UK, on the four registries.
  crukStats: { label: "Cancer Research UK: pancreatic cancer statistics (key stats, stage and routes to diagnosis by nation)", url: CRUK, date: "2026-09-24" },
  crukIncidence: { label: "Cancer Research UK: pancreatic cancer incidence", url: `${CRUK}/incidence`, date: "2026-09-24" },
  crukSurvival: { label: "Cancer Research UK: pancreatic cancer survival", url: `${CRUK}/survival`, date: "2026-09-24" },
  crukMortality: { label: "Cancer Research UK: pancreatic cancer mortality", url: `${CRUK}/mortality`, date: "2026-09-24" },
  // NICE.
  ng85: { label: "NICE NG85: pancreatic cancer in adults, diagnosis and management, recommendations (published 7 February 2018; metastatic section updated September 2025 and January 2026)", url: "https://www.nice.org.uk/guidance/ng85/chapter/Recommendations", date: "2026-01" },
  ng85Update: { label: "NICE NG85: update information (September 2025 links to TA476 and TA440; January 2026 entrectinib link removed because that guidance was withdrawn)", url: "https://www.nice.org.uk/guidance/ng85/chapter/Update-information", date: "2026-01" },
  ng12: { label: "NICE NG12: suspected cancer, recommendations by site (pancreatic cancer 1.2.4 and 1.2.5; unexplained weight loss 1.13.2), last updated 15 April 2026", url: "https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer", date: "2026-04-15" },
  qs177: { label: "NICE QS177: pancreatic cancer quality standard, statements 1 to 5 (20 December 2018)", url: "https://www.nice.org.uk/guidance/qs177/chapter/Quality-statements", date: "2018-12-20" },
  niceProducts: { label: "NICE: all products on pancreatic cancer (19 products on the check date)", url: "https://www.nice.org.uk/guidance/conditions-and-diseases/cancer/pancreatic-cancer/products", date: "2026-09-24" },
  ta476: { label: "NICE TA476: paclitaxel as albumin-bound nanoparticles with gemcitabine for untreated metastatic pancreatic cancer (6 September 2017; replaces TA360)", url: nice(476), date: "2017-09-06" },
  ta440: { label: "NICE TA440: pegylated liposomal irinotecan for treating pancreatic cancer after gemcitabine (26 April 2017, not recommended; reviewed 9 December 2020, no change)", url: nice(440), date: "2017-04-26" },
  ta750: { label: "NICE TA750: olaparib for maintenance treatment of BRCA mutation-positive metastatic pancreatic cancer (terminated 8 December 2021, no evidence submission from AstraZeneca)", url: "https://www.nice.org.uk/guidance/terminated/ta750", date: "2021-12-08" },
  ta1052: { label: "NICE TA1052: pegylated liposomal irinotecan in combination (NALIRIFOX) for untreated metastatic pancreatic cancer (terminated 2 April 2025, no evidence submission)", url: "https://www.nice.org.uk/guidance/terminated/ta1052", date: "2025-04-02" },
  ta630: { label: "NICE TA630: larotrectinib for NTRK fusion-positive solid tumours (27 May 2020, Cancer Drugs Fund)", url: nice(630), date: "2020-05-27" },
  ta914: { label: "NICE TA914: pembrolizumab for previously treated MSI-high or dMMR solid tumours (20 September 2023; endometrial, gastric, small intestine, biliary and colorectal cancers, not pancreatic)", url: nice(914), date: "2023-09-20" },
  htg437: { label: "NICE HTG437: irreversible electroporation for treating pancreatic cancer (3 May 2017)", url: "https://www.nice.org.uk/guidance/htg437", date: "2017-05-03" },
  // Scottish Medicines Consortium.
  smcAbraxane: { label: "SMC 968/14: paclitaxel albumin (Abraxane) with gemcitabine, first-line metastatic pancreatic adenocarcinoma, accepted after resubmission under the end of life and orphan process (9 February 2015)", url: smc("paclitaxel-albumin-abraxane-resubmission-96814"), date: "2015-02-09" },
  smcOnivyde2017: { label: "SMC 1217/17: liposomal irinotecan (Onivyde) with 5-FU and leucovorin after gemcitabine, not recommended (13 March 2017)", url: smc("liposomal-irinotecan-onivyde-fullsubmission-121717"), date: "2017-03-13" },
  smcOlaparib: { label: "SMC2435: olaparib (Lynparza) maintenance for germline BRCA metastatic pancreatic adenocarcinoma, non-submission, not recommended (8 November 2021)", url: smc("olaparib-lynparza-nonsub-smc2435"), date: "2021-11-08" },
  smcOnivyde2025: { label: "SMC2812: pegylated liposomal irinotecan (Onivyde) with oxaliplatin, 5-FU and leucovorin first line (NALIRIFOX), non-submission, not recommended (9 June 2025)", url: smc("pegylated-liposomal-irinotecan-onivyde-nonsub-smc2812"), date: "2025-06-09" },
  smcSearch: { label: "Scottish Medicines Consortium: medicines advice, keyword pancreas (five entries on the check date)", url: "https://scottishmedicines.org.uk/medicines-advice/?keywords=pancreas", date: "2026-09-24" },
  smcLarotrectinib: { label: "Scottish Medicines Consortium: medicines advice, larotrectinib", url: "https://scottishmedicines.org.uk/medicines-advice/?keywords=larotrectinib", date: "2026-09-24" },
  // The National Pancreatic Cancer Audit (NATCAN, HQIP).
  npaca: { label: "NATCAN: National Pancreatic Cancer Audit (NPaCA)", url: "https://www.natcan.org.uk/audits/pancreatic/", date: "2026-09-24" },
  npaca2026: { label: "NPaCA State of the Nation report 2026 (published September 2026; England diagnoses 2022-2023, Wales 2023-2024)", url: "https://www.natcan.org.uk/reports/npaca-state-of-the-nation-report-2026/", date: "2026-09" },
  npaca2026Pdf: { label: "NPaCA State of the Nation report 2026, full report (PDF)", url: "https://www.natcan.org.uk/wp-content/uploads/2026/09/NPaCA-SoTN-2026.pdf", date: "2026-09" },
  npacaInfographic: { label: "NPaCA State of the Nation 2026 infographic (PDF)", url: "https://www.natcan.org.uk/wp-content/uploads/2026/09/NPaCA-infographic-2026.pdf", date: "2026-09" },
  npacaMethods: { label: "NPaCA State of the Nation 2026 methodology supplement, Table 7: trust codes for the 23 HPB specialist centres (PDF)", url: "https://www.natcan.org.uk/wp-content/uploads/2026/09/NPaCA-SotN-2026-Methodology-Supplement.pdf", date: "2026-09" },
  // Pancreatic Cancer UK.
  pcukCentres: { label: "Pancreatic Cancer UK: your local pancreatic cancer specialist centre", url: "https://www.pancreaticcancer.org.uk/information-and-support/your-care/your-local-pancreatic-cancer-specialist-centre/", date: "2026-09-24" },
  pcukOcp: { label: "Pancreatic Cancer UK: Optimal Care Pathway hub (launched 2021; six recommendations, 21 days to diagnosis, 21 days to treatment)", url: "https://www.pancreaticcancer.org.uk/health-professionals/resources-for-health-professionals/optimal-care-pathway-hub/", date: "2026-09-24" },
  pcukStats: { label: "Pancreatic Cancer UK: pancreatic cancer statistics (treatment shares and the four nations)", url: "https://www.pancreaticcancer.org.uk/about-us/who-we-are/media-centre/pancreatic-cancer-statistics/", date: "2026-09-24" },
  pcukPert: { label: "Pancreatic Cancer UK: pancreatic enzyme replacement therapy (PERT), updated May 2026", url: "https://www.pancreaticcancer.org.uk/information-and-support/managing-symptoms-and-side-effects/diet-and-pancreatic-cancer/pancreatic-enzyme-replacement-therapy-pert/", date: "2026-05" },
  pcukCampaigns: { label: "Pancreatic Cancer UK: join our campaigns (an end to PERT shortages, affecting at least 61,000 people)", url: "https://www.pancreaticcancer.org.uk/get-involved/take-action/campaign-with-us/", date: "2026-09-24" },
  pcukFamily: { label: "Pancreatic Cancer UK: family history of pancreatic cancer (the EUROPAC study)", url: "https://www.pancreaticcancer.org.uk/information-and-support/family-history-of-pancreatic-cancer/", date: "2026-09-24" },
  pcukNurses: { label: "Pancreatic Cancer UK: specialist nurse Support Line, 0808 801 0707", url: "https://www.pancreaticcancer.org.uk/information-and-support/support-for-you/specialist-nurse-support-line/", date: "2026-09-24" },
  pcukTrials: { label: "Pancreatic Cancer UK: clinical trial finder", url: "https://www.pancreaticcancer.org.uk/information-and-support/treatments-for-pancreatic-cancer/clinical-trials/clinical-trial-finder/", date: "2026-09-24" },
  pcukHome: { label: "Pancreatic Cancer UK (registered charity 1112708 in England and Wales, SC046392 in Scotland)", url: "https://www.pancreaticcancer.org.uk/", date: "2026-09-24" },
  pcaAbout: { label: "Pancreatic Cancer Action: about us (registered charity 1137689 and SC049777, Guildford)", url: "https://pancreaticcanceraction.org/about-us/", date: "2026-09-24" },
  macmillanPanc: { label: "Macmillan Cancer Support: pancreatic cancer", url: "https://www.macmillan.org.uk/cancer-information-and-support/pancreatic-cancer", date: "2026-09-24" },
  // GIRFT.
  girft: { label: "GIRFT: pancreatic cancer workstream (joint clinical leads Daniel Palmer and Ganesh Radhakrishna; national report November 2025)", url: "https://gettingitrightfirsttime.co.uk/medical_specialties/pancreatic-cancer/", date: "2026-09-24" },
  girftExec: { label: "GIRFT: pancreatic cancer national specialty report, executive summary (November 2025, PDF)", url: "https://gettingitrightfirsttime.co.uk/wp-content/uploads/2025/11/GIRFT-Pancreatic-Cancer-National-Report-November-2025-Exec-summary.pdf", date: "2025-11" },
  // Genomics.
  genotesBrca: { label: "GeNotes: patient with pancreatic cancer and a constitutional (germline) pathogenic BRCA variant (reviewed 5 October 2025)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/in-the-clinic/results-patient-with-pancreatic-cancer-and-a-constitutional-germline-pathogenic-brca-variant/", date: "2025-10-05" },
  genotesNtrk: { label: "GeNotes: patient with pancreatic cancer and a somatic (tumour) NTRK rearrangement (reviewed 5 October 2025)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/in-the-clinic/results-patient-with-pancreatic-cancer-and-a-somatic-tumour-ntrk-rearrangement/", date: "2025-10-05" },
  genotesDpyd: { label: "GeNotes: patient with pancreatic cancer and a constitutional (germline) DPYD variant (reviewed 15 September 2025)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/in-the-clinic/results-patient-with-pancreatic-cancer-and-a-constitutional-germline-dpyd-variant/", date: "2025-09-15" },
  genotesKh: { label: "GeNotes knowledge hub: pancreatic cancer (reviewed 27 December 2023)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/pancreatic-cancer/", date: "2023-12-27" },
  testDirectory: { label: "NHS England: National Genomic Test Directory (the page answered HTTP 202 with an empty body to OnCo on 24 September 2026)", url: "https://www.england.nhs.uk/publication/national-genomic-test-directories/" },
  genotesDevolved: { label: "GeNotes: genomic testing in the devolved nations (reviewed 6 August 2026)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/genomic-testing-in-the-devolved-nations/", date: "2026-08-06" },
  // NHS England standards (the pages answer HTTP 202 to scripts; quoted as the gallbladder pass recorded them the same day).
  cwt2023: { label: "NHS England: changes to cancer waiting times standards from 1 October 2023", url: "https://www.england.nhs.uk/long-read/changes-to-cancer-waiting-times-standards-from-1-october-2023/", date: "2023-10-01" },
  planning2526: { label: "NHS England: 2025/26 priorities and operational planning guidance", url: "https://www.england.nhs.uk/long-read/2025-26-priorities-and-operational-planning-guidance/", date: "2025-01" },
  mtpf: { label: "NHS England: Medium Term Planning Framework, delivering change together 2026/27 to 2028/29 (cancer targets for 2026/27 and 2028/29; read through NHS England's content API on 17 November 2026)", url: "https://www.england.nhs.uk/long-read/medium-term-planning-framework-delivering-change-together-2026-27-to-2028-29/", date: "2025-10-27" },
  timedHpb: { label: "NHS England: implementing a timed HPB cancer diagnostic pathway (the 21-day best practice timed pathway; HTTP 202 to OnCo)", url: "https://www.england.nhs.uk/long-read/implementing-a-timed-hpb-cancer-diagnostic-pathway/" },
  cwtStats: { label: "NHS England: cancer waiting times statistics", url: "https://www.england.nhs.uk/statistics/statistical-work-areas/cancer-waiting-times/" },
  spec2260: { label: "NHS England service specification 2260: HPB, primary liver, secondary liver, perihilar biliary tract and gallbladder cancers (September 2024)", url: "https://www.england.nhs.uk/wp-content/uploads/2024/09/2260-hpb-liver-service-specification.pdf", date: "2024-09" },
  cdfList: { label: "NHS England: national Cancer Drugs Fund list (HTTP 202 to OnCo)", url: "https://www.england.nhs.uk/cancer/cdf/cancer-drugs-fund-list/" },
  cdf1365: { label: "NHS England: National Cancer Drugs Fund list, version 1.365 (6 June 2025), read in full: no pancreatic adenocarcinoma medicine; larotrectinib form LAR1a; belzutifan for VHL pancreatic neuroendocrine tumours", url: "https://www.england.nhs.uk/wp-content/uploads/2017/04/national-cancer-drugs-fund-list-version-1.365.pdf", date: "2025-06-06" },
  // The devolved nations: standards.
  phsCwt: { label: "Public Health Scotland: cancer waiting times, 1 January to 31 March 2026", url: "https://publichealthscotland.scot/publications/cancer-waiting-times/cancer-waiting-times-1-january-to-31-march-2026/", date: "2026" },
  walesScp: { label: "Welsh Government: suspected cancer pathway quality report", url: "https://www.gov.wales/suspected-cancer-pathway-quality-report-html" },
  walesScpNetwork: { label: "NHS Wales Performance and Improvement: Suspected Cancer Pathway", url: "https://performanceandimprovement.nhs.wales/our-work/cancer/workstreams/suspected-cancer-pathway/" },
  niCwt: { label: "Department of Health (Northern Ireland): cancer waiting times", url: "https://www.health-ni.gov.uk/articles/cancer-waiting-times" },
  niCwtQ1: { label: "Department of Health (Northern Ireland): cancer waiting time statistics, January to March 2026", url: "https://www.health-ni.gov.uk/news/publication-northern-ireland-cancer-waiting-time-statistics-january-march-2026", date: "2026" },
  // The devolved nations: registries, read from their own downloads.
  ndrs2023: { label: "NDRS: Cancer Registration Statistics, England 2023 (the page answered HTTP 403 to OnCo on 24 September 2026)", url: "https://digital.nhs.uk/data-and-information/publications/statistical/cancer-registration-statistics/england-2023" },
  phsIncidence: { label: "Public Health Scotland: cancer incidence in Scotland to December 2024 (published 18 August 2026)", url: "https://publichealthscotland.scot/publications/cancer-incidence-in-scotland/cancer-incidence-in-scotland-to-december-2024/", date: "2026-08-18" },
  phsOpenData: { label: "Public Health Scotland open data: annual cancer incidence, Scotland-level CSV (opendata_inc0024_scotland.csv; site Pancreas, ICD-10 C25)", url: "https://www.opendata.nhs.scot/dataset/annual-cancer-incidence", date: "2026-08-18" },
  wcisuIncidence: { label: "Public Health Wales, WCISU: cancer incidence in Wales 2002-2022, counts by ICD-10 code (xlsx, February 2026)", url: "https://phw.nhs.wales/data/cancer-incidence-in-wales-data/", date: "2026-02" },
  wcisuStage: { label: "Public Health Wales, WCISU: cancer incidence in Wales 2011-2022, stage data table (xlsx)", url: "https://phw.nhs.wales/app/uploads/sites/2/2026/02/CancerIncidenceWales_DataTables_2011-2022_Stage.xlsx", date: "2026-02" },
  wcisuMortality: { label: "Public Health Wales, WCISU: cancer mortality in Wales 2002-2025, counts by ICD-10 code (xlsx, March 2026)", url: "https://phw.nhs.wales/data/cancer-mortality-in-wales-data/", date: "2026-03" },
  nicr: { label: "Northern Ireland Cancer Registry: pancreatic cancer (ICD-10 C25), official statistics 1993-2023", url: "https://www.qub.ac.uk/research-centres/nicr/cancer-information/cancer-data-by-tumour-type/pancreatic-cancer/", date: "2026-09-24" },
  nicrTables: { label: "Northern Ireland Cancer Registry: pancreatic cancer data tables 1993-2023 (xlsx, Tables 1, 3, 4, 9, 11 and 12)", url: "https://www.qub.ac.uk/research-centres/nicr/file-store/OfficialStats1993-2023/Pancreatic%20cancer%20data%20tables.xlsx", date: "2026-09-24" },
  nicrFactsheet: { label: "Northern Ireland Cancer Registry: pancreatic cancer factsheet 2019-2023 (PDF)", url: "https://www.qub.ac.uk/research-centres/nicr/file-store/OfficialStats1993-2023/Pancreatic%20cancer%20factsheet.pdf", date: "2026-09-24" },
  // Costs and benefits.
  medex: { label: "NHS Business Services Authority: medical exemption certificates (five years for cancer, the effects of cancer or its treatment)", url: "https://www.nhsbsa.nhs.uk/help-nhs-prescription-costs/medical-exemption-certificates", date: "2026-09-24" },
  htcs: { label: "NHS: Healthcare Travel Costs Scheme", url: "https://www.nhs.uk/nhs-services/help-with-health-costs/healthcare-travel-costs-scheme-htcs/" },
  pip: { label: "GOV.UK: Personal Independence Payment", url: "https://www.gov.uk/pip" },
  aa: { label: "GOV.UK: Attendance Allowance", url: "https://www.gov.uk/attendance-allowance" },
  macGrants: { label: "Macmillan Grants", url: "https://www.macmillan.org.uk/cancer-information-and-support/get-help/financial-and-work/macmillan-grants" },
  nhsInformRx: { label: "NHS inform: prescription charges and exemptions (prescriptions in Scotland are free)", url: "https://www.nhsinform.scot/care-support-and-rights/nhs-services/pharmacy/prescription-charges-and-exemptions/", date: "2026-01-07" },
  govWalesRx: { label: "Welsh Government: free prescriptions", url: "https://www.gov.wales/free-prescriptions", date: "2020-09-18" },
  nidirectRx: { label: "nidirect: help with health costs (all prescriptions dispensed in Northern Ireland are free of charge)", url: "https://www.nidirect.gov.uk/articles/help-health-costs", date: "2026-09-24" },
  govukEol: { label: "GOV.UK: get benefits if you're nearing the end of life (special rules)", url: "https://www.gov.uk/benefits-end-of-life", date: "2026-09-24" },
  dwpSr1: { label: "DWP: the Special Rules, how the benefit system supports people nearing the end of life (SR1 form, for clinicians)", url: "https://www.gov.uk/government/publications/dwp-factual-medical-reports-guidance-for-healthcare-professionals/the-special-rules-how-the-benefit-system-supports-people-nearing-the-end-of-life", date: "2026-09-24" },
  nidirectEol: { label: "nidirect: benefits if you are nearing the end of life", url: "https://www.nidirect.gov.uk/articles/benefits-if-you-are-nearing-end-life", date: "2026-09-24" },
  // Trials: ISRCTN records (read through the registry API) and the primary papers on Europe PMC.
  isrctnEuropac: { label: "ISRCTN62546421: EUROPAC, the European registry of familial pancreatic cancer and hereditary pancreatitis (University of Liverpool; recruiting to July 2039; ten UK sites)", url: isrctn("62546421"), date: "2026-09-24" },
  isrctnCristal: { label: "ISRCTN16463547: CRISTAL-APC (Cambridge Clinical Trials Unit; recruiting April 2025 to January 2028)", url: isrctn("16463547"), date: "2026-09-24" },
  isrctnStarpac2: { label: "ISRCTN11503604: STARPAC2 (Queen Mary University of London; the registry lists recruitment to December 2026, ClinicalTrials.gov NCT04241276 shows active, not recruiting)", url: isrctn("11503604"), date: "2026-09-24" },
  isrctnGinisortamab: { label: "ISRCTN63154609: phase 2 trial of ginisortamab in metastatic pancreatic ductal adenocarcinoma (Cancer Research UK; recruiting to October 2028)", url: isrctn("63154609"), date: "2026-09-24" },
  isrctnSafeD: { label: "ISRCTN35242058: SAFE-D, the Avantect blood test in people newly diagnosed with diabetes (University Hospital Southampton; recruiting to February 2028)", url: isrctn("35242058"), date: "2026-09-24" },
  isrctnTaycan: { label: "ISRCTN93548632: TAYCAN, liquid biopsy in NHS Tayside (recruiting to May 2027)", url: isrctn("93548632"), date: "2026-09-24" },
  isrctnPacops: { label: "ISRCTN90934212: PACOPS, observing current practice in potentially resectable pancreatic cancer (University of Birmingham; recruiting to October 2027)", url: isrctn("90934212"), date: "2026-09-24" },
  isrctnPrecisionPanc: { label: "ISRCTN14879538: Precision Panc master protocol (NHS Greater Glasgow and Clyde; recruitment 14 December 2017 to 29 March 2022, 27 UK sites; listed as suspended)", url: isrctn("14879538"), date: "2026-09-24" },
  isrctnEspac4: { label: "ISRCTN96397434: ESPAC-4 (recruited 13 October 2008 to 31 October 2017 at 106 hospitals in the UK, France, Germany and Sweden)", url: isrctn("96397434"), date: "2026-09-24" },
  isrctnSearch: { label: "ISRCTN registry search: pancreatic cancer", url: "https://www.isrctn.com/search?q=pancreatic+cancer", date: "2026-09-24" },
  espac1: { label: "Neoptolemos et al, A randomized trial of chemoradiotherapy and chemotherapy after resection of pancreatic cancer (ESPAC-1), NEJM 2004", url: epmc("15028824"), date: "2004-03-18" },
  espac3: { label: "Neoptolemos et al, Adjuvant chemotherapy with fluorouracil plus folinic acid vs gemcitabine following pancreatic cancer resection (ESPAC-3), JAMA 2010", url: epmc("20823433"), date: "2010-09-08" },
  espac4: { label: "Neoptolemos, Palmer, Ghaneh et al, Comparison of adjuvant gemcitabine and capecitabine with gemcitabine monotherapy in patients with resected pancreatic cancer (ESPAC-4), Lancet 2017", url: epmc("28129987"), date: "2017-01-24" },
  espac5: { label: "Ghaneh, Palmer et al, Immediate surgery compared with short-course neoadjuvant gemcitabine plus capecitabine, FOLFIRINOX, or chemoradiotherapy in borderline resectable pancreatic cancer (ESPAC5), Lancet Gastroenterology and Hepatology 2023", url: epmc("36521500"), date: "2023-02" },
  europacOutcomes: { label: "Hopley et al, Risk-stratified surveillance for individuals in the UK at high risk of developing pancreatic cancer: outcomes from EUROPAC, European Journal of Cancer 2026", url: epmc("41740463"), date: "2026" },
  europacProtocol: { label: "European Registry of Hereditary Pancreatic Diseases (EUROPAC): protocol for primary and secondary screening, BMJ Open 2025", url: epmc("40180412"), date: "2025" },
  starpac2Protocol: { label: "Kocher et al, STARPAC2 study protocol (Barts Cancer Institute with the Precision-Panc team), BMC Cancer 2025", url: epmc("39833722"), date: "2025-01" },
} satisfies Record<string, UkSource>;

// ======================= INSTITUTIONS (HPB units not yet on record, the charities, the Glasgow centre) =======================
type I = Omit<InstitutionInput, "kind" | "asOf">;
const inst = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
const hpbCommon = { cancers: ["pancreatic", "gallbladder", "biliary-tract-cancer", "cholangiocarcinoma", "hcc"], sections: ["surgery"], technologies: ["whipple"], tags: ["hpb", "nhs", "uk"] };

const institutions: InstitutionInput[] = [
  inst({ id: "pancreatic-cancer-uk", name: "Pancreatic Cancer UK", aka: ["PCUK"], city: "London", country: "GB", lat: 51.492, lng: -0.122, institutionType: "consortium", website: "https://www.pancreaticcancer.org.uk/",
    tldr: "The UK's pancreatic cancer charity: a specialist nurse Support Line, the list of NHS specialist centres, the Optimal Care Pathway that GIRFT and the national audit measure against, research funding and the campaign to end PERT shortages.",
    summary: "Pancreatic Cancer UK (registered charity 1112708 in England and Wales and SC046392 in Scotland) runs a free Support Line staffed by specialist nurses (0808 801 0707, also by email and WhatsApp), publishes patient information including the fact sheet on pancreatic enzyme replacement therapy, keeps the list of UK specialist centres that the National Pancreatic Cancer Audit uses to define its HPB centres, and funds research into early detection and treatment. In 2021 it launched the Optimal Care Pathway initiative, bringing together 300 health professionals and people with lived experience to agree six recommendations: dedicated expert support from diagnosis, a 24/7 rapid access enhanced care service, an HPB or upper GI clinical nurse specialist as lead contact, diagnosis within 21 days of referral, standardised treatment pathways by stage, and treatment within 21 days of diagnosis (42 days from referral). Its current campaign calls for an end to shortages of PERT, which it says affect at least 61,000 people; its past Don't Write Me Off campaign pressed governments on treatment rates.",
    programs: ["Specialist nurse Support Line", "Your local specialist centre list", "Optimal Care Pathway (2021)", "PERT shortage campaign", "Research funding: early detection and treatment", "Clinical trial finder", "Pancreatic Cancer Awareness Month (November)"],
    cancers: ["pancreatic"], institutions: ["macmillan-cancer-support"], related: ["uk-hpb-specialist-centres", "pancreatic-cancer-research-fund"], tags: ["charity", "uk", "pancreatic"],
    links: [{ label: "Pancreatic Cancer UK", url: S.pcukHome.url }, { label: "Optimal Care Pathway hub", url: S.pcukOcp.url }, { label: "Your local specialist centre", url: S.pcukCentres.url }, { label: "Statistics", url: S.pcukStats.url }] }),
  inst({ id: "pancreatic-cancer-action", name: "Pancreatic Cancer Action", city: "Guildford", country: "GB", lat: 51.236, lng: -0.573, institutionType: "consortium", website: "https://pancreaticcanceraction.org/",
    tldr: "A UK charity founded by a pancreatic cancer survivor that works on early diagnosis: symptom awareness campaigns and education for GPs and the public.",
    summary: "Pancreatic Cancer Action (registered charity 1137689 in England and Wales and SC049777 in Scotland, registered office in Guildford) describes itself as the only UK charity focused specifically on improving pancreatic cancer survival through early diagnosis. Founded by a survivor, it runs symptom and risk factor awareness campaigns through the year and education for health professionals, and publishes news for people affected by the disease.",
    programs: ["Symptom awareness campaigns", "Early diagnosis education", "Support and information"],
    cancers: ["pancreatic"], sections: ["early-detection"], tags: ["charity", "uk", "pancreatic", "early-detection"],
    links: [{ label: "Pancreatic Cancer Action: about us", url: S.pcaAbout.url }] }),
  inst({ id: "wolfson-wohl-cancer-research-centre", name: "Wolfson Wohl Cancer Research Centre, University of Glasgow", aka: ["Institute of Cancer Sciences, Glasgow", "Glasgow Precision Oncology Laboratory"], city: "Glasgow", country: "GB", lat: 55.905, lng: -4.321, institutionType: "research-institute", website: "https://www.gla.ac.uk/schools/cancersciences/", university: "University of Glasgow",
    tldr: "The University of Glasgow's cancer research centre on the Garscube estate, home to Andrew Biankin's pancreatic cancer genomics group and the Precision-Panc programme that ran the PRIMUS trials through NHS Greater Glasgow and Clyde.",
    summary: "The Wolfson Wohl Cancer Research Centre houses the University of Glasgow's Institute of Cancer Sciences at Garscube, Bearsden. Andrew Biankin, Regius Chair of Surgery, leads pancreatic cancer genomics there and directs ICGC-ARGO; the Precision-Panc master protocol (ISRCTN14879538), sponsored by NHS Greater Glasgow and Clyde, profiled pancreatic tumours at 27 UK sites between December 2017 and March 2022 to route patients into the PRIMUS trials, and its team co-authored the STARPAC2 protocol. Clinical care for the West of Scotland is at Glasgow Royal Infirmary and the Beatson.",
    programs: ["Pancreatic cancer genomics", "Precision-Panc and the PRIMUS trials", "ICGC-ARGO"],
    cancers: ["pancreatic"], sections: ["targeted-therapy", "diagnostics"], terms: ["genomic-profiling"], institutions: ["glasgow-royal-infirmary", "beatson-glasgow"], people: ["andrew-biankin"], trials: ["precision-panc"], tags: ["research", "uk", "pancreatic", "genomics"],
    links: [{ label: "School of Cancer Sciences: Andrew Biankin", url: "https://www.gla.ac.uk/schools/cancersciences/staff/andrewbiankin/" }, { label: "ISRCTN14879538: Precision Panc", url: S.isrctnPrecisionPanc.url }] }),
  inst({ id: "hull-castle-hill", name: "Castle Hill Hospital, Hull (Queen's Centre)", aka: ["Hull University Teaching Hospitals NHS Trust", "Hull and East Yorkshire Hospitals"], city: "Cottingham", country: "GB", lat: 53.784, lng: -0.427, institutionType: "hospital", website: "https://www.hull.nhs.uk/",
    tldr: "The HPB specialist centre for Hull and East Yorkshire, one of the 23 English surgical hubs in the National Pancreatic Cancer Audit and a Precision-Panc site.",
    summary: "Hull University Teaching Hospitals NHS Trust (trust code RWA) is one of the 23 trusts the National Pancreatic Cancer Audit's 2026 methodology supplement lists as HPB specialist centres; Pancreatic Cancer UK lists the Queen's Centre at Castle Hill Hospital for Yorkshire. Castle Hill was a recruiting site for the Precision Panc master protocol.",
    programs: ["HPB surgery", "Specialist HPB MDT"], ...hpbCommon, trials: ["precision-panc"],
    links: [{ label: "Hull University Teaching Hospitals: HPB", url: "https://www.hull.nhs.uk/" }, { label: "NPaCA 2026 methodology supplement, Table 7", url: S.npacaMethods.url }] }),
  inst({ id: "royal-stoke-uhnm", name: "Royal Stoke University Hospital", aka: ["University Hospitals of North Midlands NHS Trust", "UHNM"], city: "Stoke-on-Trent", country: "GB", lat: 53.003, lng: -2.213, institutionType: "hospital", website: "https://www.uhnm.nhs.uk/",
    tldr: "The HPB specialist centre for Staffordshire, Shropshire (including part of mid Wales) and Wolverhampton.",
    summary: "University Hospitals of North Midlands NHS Trust (trust code RJE) is one of the 23 HPB specialist centres in the National Pancreatic Cancer Audit. Pancreatic Cancer UK lists Royal Stoke University Hospital as covering Staffordshire, Shropshire including part of mid Wales, and Wolverhampton, and notes that some patients from mid Wales are referred to Stoke-on-Trent.",
    programs: ["HPB surgery", "Specialist HPB MDT", "Cross-border care for mid Wales"], ...hpbCommon,
    links: [{ label: "University Hospitals of North Midlands", url: "https://www.uhnm.nhs.uk/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcukCentres.url }] }),
  inst({ id: "uhcw-coventry", name: "University Hospital Coventry", aka: ["University Hospitals Coventry and Warwickshire NHS Trust", "UHCW"], city: "Coventry", country: "GB", lat: 52.421, lng: -1.438, institutionType: "hospital", website: "https://www.uhcw.nhs.uk/",
    tldr: "The HPB specialist centre for Coventry and Warwickshire; its Macmillan HPB clinical nurse specialist sits on the GIRFT pancreatic cancer team.",
    summary: "University Hospitals Coventry and Warwickshire NHS Trust (trust code RKB) is one of the 23 HPB specialist centres in the National Pancreatic Cancer Audit and is listed by Pancreatic Cancer UK for the West Midlands. Claire Pearce, a Macmillan hepatobiliary and pancreatic clinical nurse specialist at the trust, is the clinical nurse specialist on the GIRFT pancreatic cancer workstream and deputy chair of the West Midlands HPB expert advisory group.",
    programs: ["HPB surgery", "Specialist HPB MDT", "HPB clinical nurse specialists"], ...hpbCommon,
    links: [{ label: "University Hospitals Coventry and Warwickshire", url: "https://www.uhcw.nhs.uk/" }, { label: "GIRFT pancreatic cancer workstream", url: S.girft.url }] }),
  inst({ id: "royal-surrey-guildford", name: "Royal Surrey County Hospital, Guildford", aka: ["Royal Surrey NHS Foundation Trust", "Regional HPB Unit, Guildford"], city: "Guildford", country: "GB", lat: 51.241, lng: -0.608, institutionType: "hospital", website: "https://www.royalsurrey.nhs.uk/",
    tldr: "The regional hepato-pancreato-biliary unit for Surrey and its neighbours, one of the 23 English HPB specialist centres.",
    summary: "Royal Surrey County Hospital NHS Foundation Trust (trust code RA2) is one of the 23 HPB specialist centres in the National Pancreatic Cancer Audit; Pancreatic Cancer UK lists its Regional Hepato-pancreato-biliary Unit for the South East. The trust's HPB service page describes diagnosis, treatment and management of complex disorders of the liver, pancreas and biliary tract.",
    programs: ["HPB surgery", "Specialist HPB MDT"], ...hpbCommon,
    links: [{ label: "Royal Surrey: HPB service", url: "https://www.royalsurrey.nhs.uk/hpb" }, { label: "Pancreatic Cancer UK centres list", url: S.pcukCentres.url }] }),
  inst({ id: "royal-blackburn-elht", name: "Royal Blackburn Hospital (East Lancashire HPB MDT)", aka: ["East Lancashire Hospitals NHS Trust", "ELHT"], city: "Blackburn", country: "GB", lat: 53.736, lng: -2.460, institutionType: "hospital", website: "https://elht.nhs.uk/",
    tldr: "The East Lancashire specialist HPB cancer MDT, one of the 23 English HPB specialist centres; the trust site blocks automated readers, so its listing rests on the audit and Pancreatic Cancer UK.",
    summary: "East Lancashire Hospitals NHS Trust (trust code RXR) is one of the 23 HPB specialist centres in the National Pancreatic Cancer Audit; Pancreatic Cancer UK lists the East Lancashire Specialist HPB Cancer MDT at Royal Blackburn Hospital for the North West. The trust website answered OnCo with an Incapsula block page on the check date, so no service page is quoted.",
    programs: ["HPB surgery", "East Lancashire HPB MDT"], ...hpbCommon,
    links: [{ label: "Pancreatic Cancer UK centres list", url: S.pcukCentres.url }, { label: "NPaCA 2026 methodology supplement, Table 7", url: S.npacaMethods.url }] }),
  inst({ id: "ninewells-dundee", name: "Ninewells Hospital, Dundee", aka: ["NHS Tayside", "Tayside HPB unit"], city: "Dundee", country: "GB", lat: 56.462, lng: -3.037, institutionType: "hospital", website: "https://www.nhstayside.scot.nhs.uk/", university: "University of Dundee",
    tldr: "A surgical centre for NHS Scotland North; a Precision-Panc and ginisortamab trial site and home of the TAYCAN liquid biopsy study.",
    summary: "Pancreatic Cancer UK lists Ninewells Hospital as one of the surgical centres for NHS Scotland North, which covers NHS Grampian, NHS Highland and NHS Tayside and serves Orkney, Shetland and the Western Isles. Ninewells recruited to the Precision Panc master protocol and is a site of the phase 2 ginisortamab trial; NHS Tayside sponsors TAYCAN (ISRCTN93548632), a liquid biopsy study in pancreatic and colorectal cancer recruiting to May 2027.",
    programs: ["HPB surgery", "North of Scotland HPB MDT", "Liquid biopsy research"], ...hpbCommon, technologies: ["whipple", "liquid-biopsy"], trials: ["precision-panc"],
    links: [{ label: "NHS Tayside: hepatobiliary and pancreatic surgery", url: "https://www.nhstayside.scot.nhs.uk/" }, { label: "ISRCTN93548632: TAYCAN", url: S.isrctnTaycan.url }] }),
  inst({ id: "aberdeen-royal-infirmary", name: "Aberdeen Royal Infirmary", aka: ["NHS Grampian"], city: "Aberdeen", country: "GB", lat: 57.153, lng: -2.135, institutionType: "hospital", website: "https://www.nhsgrampian.org/", university: "University of Aberdeen",
    tldr: "A surgical centre for NHS Scotland North, serving Grampian and the islands; a Precision-Panc and ginisortamab trial site.",
    summary: "Pancreatic Cancer UK lists Aberdeen Royal Infirmary with Ninewells as the surgical centres for NHS Scotland North. It recruited to the Precision Panc master protocol and is a site of the phase 2 ginisortamab trial in metastatic pancreatic ductal adenocarcinoma.",
    programs: ["HPB surgery", "North of Scotland HPB MDT"], ...hpbCommon, trials: ["precision-panc"],
    links: [{ label: "NHS Grampian", url: "https://www.nhsgrampian.org/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcukCentres.url }] }),
  inst({ id: "raigmore-inverness", name: "Raigmore Hospital, Inverness", aka: ["NHS Highland"], city: "Inverness", country: "GB", lat: 57.464, lng: -4.196, institutionType: "hospital", website: "https://www.nhshighland.scot.nhs.uk/",
    tldr: "The surgical centre for the Highland area of NHS Scotland North.",
    summary: "Pancreatic Cancer UK lists Raigmore Hospital, NHS Highland, as the surgical centre for NHS Scotland North in the Highland area.",
    programs: ["Pancreatic surgery", "North of Scotland HPB MDT"], ...hpbCommon,
    links: [{ label: "NHS Highland", url: "https://www.nhshighland.scot.nhs.uk/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcukCentres.url }] }),
];

// ======================= PEOPLE (public university pages only) =======================
type P = Omit<PersonInput, "kind" | "asOf">;
const person = (x: P): PersonInput => ({ kind: "person", asOf, links: x.profiles, ...x });

const people: PersonInput[] = [
  person({ id: "andrew-biankin", name: "Andrew Biankin", orcid: "0000-0002-0362-5597", role: "Regius Professor of Surgery, University of Glasgow; Executive Director, ICGC-ARGO", institutionId: "wolfson-wohl-cancer-research-centre", institutions: ["wolfson-wohl-cancer-research-centre", "glasgow-royal-infirmary"], related: ["paula-ghaneh"],
    specialisms: ["Pancreatic cancer genomics", "Precision oncology", "Molecular subtyping", "Therapeutic development"],
    tldr: "The Glasgow surgeon-scientist who mapped the genomic subtypes of pancreatic cancer and built Precision-Panc, the UK programme that profiled tumours to route patients into the PRIMUS trials.",
    summary: "Andrew Biankin holds the Regius Chair of Surgery at the University of Glasgow, is a Cancer Research UK Clinician Scientist and Wellcome Trust Senior Investigator, a Fellow of the Royal Society of Edinburgh and of the Academy of Medical Sciences, and Executive Director of ICGC-ARGO, the International Cancer Genome Consortium's Accelerating Research in Genomic Oncology programme. His university page says he has authored over 160 articles including seminal works on cancer genomics and precision medicine, and that his work now focuses on implementing precision oncology in health systems. He leads the Precision-Panc programme, whose master protocol (ISRCTN14879538, sponsored by NHS Greater Glasgow and Clyde) took extra tissue at diagnostic biopsy from patients at 27 UK sites to match them to the PRIMUS trials; the STARPAC2 protocol lists the Precision-Panc team as a group author and thanks him for his part in developing the protocol.",
    profiles: [{ label: "University of Glasgow staff page", url: "https://www.gla.ac.uk/schools/cancersciences/staff/andrewbiankin/" }, { label: "ORCID", url: "https://orcid.org/0000-0002-0362-5597" }],
    cancers: ["pancreatic"], trials: ["precision-panc"], targets: ["kras"], terms: ["genomic-profiling"], tags: ["pancreatic", "genomics", "uk", "surgeon"],
    papers: [{ title: "Molecular subtyping and precision medicine for pancreatic cancer", journal: "Journal of Clinical Medicine", year: 2021, doi: "10.3390/jcm10010149" }] }),
  person({ id: "paula-ghaneh", name: "Paula Ghaneh", role: "Professor of Surgery, Molecular and Clinical Cancer Medicine, University of Liverpool", institutionId: "liverpool-hpb-centre", institutions: ["liverpool-hpb-centre"], related: ["daniel-palmer", "chris-halloran"],
    specialisms: ["Pancreatic surgery", "Adjuvant and neoadjuvant trials", "Surgical oncology"],
    tldr: "Liverpool pancreatic surgeon, first author of ESPAC5, the UK-led trial of short-course neoadjuvant treatment for borderline resectable pancreatic cancer, and a co-author of ESPAC-3 and ESPAC-4.",
    summary: "Paula Ghaneh is Professor of Surgery in the Department of Molecular and Clinical Cancer Medicine at the University of Liverpool (Institute of Systems, Molecular and Integrative Biology). She was first author of ESPAC5 (Lancet Gastroenterology and Hepatology 2023), the four-arm phase 2 trial that compared immediate surgery with short-course neoadjuvant gemcitabine plus capecitabine, FOLFIRINOX or chemoradiotherapy in borderline resectable pancreatic cancer, and a co-author of ESPAC-3 (JAMA 2010) and ESPAC-4 (Lancet 2017), the Liverpool-led adjuvant trials whose result, gemcitabine plus capecitabine after resection, is NICE NG85's adjuvant recommendation.",
    profiles: [{ label: "University of Liverpool staff page", url: "https://www.liverpool.ac.uk/people/paula-ghaneh" }],
    cancers: ["pancreatic", "borderline-resectable-pdac", "resectable-pdac"], trials: ["espac-3", "espac-4", "espac-5"], drugs: ["gemcitabine", "capecitabine", "folfirinox"], tags: ["pancreatic", "trialist", "uk", "surgeon"],
    papers: [{ title: "Immediate surgery compared with short-course neoadjuvant gemcitabine plus capecitabine, FOLFIRINOX, or chemoradiotherapy in patients with borderline resectable pancreatic cancer (ESPAC5)", journal: "Lancet Gastroenterology and Hepatology", year: 2023, doi: "10.1016/S2468-1253(22)00348-X" }, { title: "Comparison of adjuvant gemcitabine and capecitabine with gemcitabine monotherapy in patients with resected pancreatic cancer (ESPAC-4)", journal: "Lancet", year: 2017, doi: "10.1016/S0140-6736(16)32409-6" }, { title: "Adjuvant chemotherapy with fluorouracil plus folinic acid vs gemcitabine following pancreatic cancer resection (ESPAC-3)", journal: "JAMA", year: 2010, doi: "10.1001/jama.2010.1275" }] }),
  person({ id: "daniel-palmer", name: "Daniel Palmer", role: "Professor of Medical Oncology, University of Liverpool; Director, CRUK and NIHR Liverpool Experimental Cancer Medicine Centre; GIRFT joint clinical lead for pancreatic cancer", institutionId: "liverpool-hpb-centre", institutions: ["liverpool-hpb-centre", "clatterbridge"], related: ["paula-ghaneh"],
    specialisms: ["Pancreatic and hepatobiliary oncology", "Early-phase trials", "Adjuvant chemotherapy"],
    tldr: "Liverpool medical oncologist, second author of ESPAC-4 and of ESPAC5, who directs the Liverpool Experimental Cancer Medicine Centre and leads the national GIRFT review of pancreatic cancer services.",
    summary: "Daniel Palmer is Professor in Molecular and Clinical Cancer Medicine at the University of Liverpool. GIRFT's workstream page says he has been the North West Cancer Research chair and honorary consultant in medical oncology at Liverpool since 2011, sits on the UK National Cancer Research Network upper GI group and its hepatobiliary and pancreatic subgroups, directs the Cancer Research UK and NIHR Liverpool Experimental Cancer Medicine Centre with a portfolio of early-phase trials for pancreatic cancer, and is joint clinical lead of the GIRFT pancreatic cancer review whose national report was published in November 2025. He was second author of both ESPAC-4 and ESPAC5.",
    profiles: [{ label: "University of Liverpool staff page", url: "https://www.liverpool.ac.uk/people/daniel-palmer" }, { label: "GIRFT pancreatic cancer workstream (clinical lead biography)", url: S.girft.url }],
    cancers: ["pancreatic", "hcc", "biliary-tract-cancer"], trials: ["espac-4", "espac-5"], drugs: ["gemcitabine", "capecitabine"], tags: ["pancreatic", "trialist", "uk", "girft"],
    papers: [{ title: "Comparison of adjuvant gemcitabine and capecitabine with gemcitabine monotherapy in patients with resected pancreatic cancer (ESPAC-4)", journal: "Lancet", year: 2017, doi: "10.1016/S0140-6736(16)32409-6" }, { title: "Immediate surgery compared with short-course neoadjuvant gemcitabine plus capecitabine, FOLFIRINOX, or chemoradiotherapy in patients with borderline resectable pancreatic cancer (ESPAC5)", journal: "Lancet Gastroenterology and Hepatology", year: 2023, doi: "10.1016/S2468-1253(22)00348-X" }] }),
  person({ id: "chris-halloran", name: "Chris Halloran", role: "Professor of Pancreatic Surgery, University of Liverpool; Clinical Lead, EUROPAC", institutionId: "liverpool-hpb-centre", institutions: ["liverpool-hpb-centre"], related: ["bill-greenhalf", "paula-ghaneh"],
    specialisms: ["Pancreatic surgery", "Familial pancreatic cancer surveillance", "Surgical trial methodology", "Acute pancreatitis"],
    tldr: "Liverpool pancreatic surgeon who leads EUROPAC, the UK registry and surveillance programme for families with inherited pancreatic cancer risk and hereditary pancreatitis.",
    summary: "Chris Halloran is Professor of Pancreatic Surgery at the University of Liverpool. His university page records a Liverpool medical degree (1994), FRCS (Eng) in 1998, research with Eithne Costello and John Neoptolemos on combination chemo-gene therapy for pancreatic cancer, recognition as a surgical trials methodologist, the European Pancreatic Club Gold Medal (2016) and an honorary FRCSEd (2024). He is clinical lead of EUROPAC, the European registry of familial pancreatic cancer and hereditary pancreatitis (ISRCTN62546421, sponsored by the University of Liverpool), whose scientific arm Europac-PLUS and surveillance arm Europac-PRIME study secondary screening; the 2026 European Journal of Cancer outcomes paper reports 893 individuals under UK surveillance since 2000. He was a co-author of ESPAC5.",
    profiles: [{ label: "University of Liverpool staff page", url: "https://www.liverpool.ac.uk/people/christopher-halloran" }],
    cancers: ["pancreatic"], trials: ["europac", "espac-5"], sections: ["early-detection", "surgery"], tags: ["pancreatic", "surgeon", "uk", "surveillance"],
    papers: [{ title: "Risk-stratified surveillance for individuals in the UK at high risk of developing pancreatic cancer: outcomes from the European Registry of Hereditary Pancreatic Diseases (EUROPAC)", journal: "European Journal of Cancer", year: 2026, doi: "10.1016/j.ejca.2026.116592" }, { title: "European Registry of Hereditary Pancreatic Diseases (EUROPAC): protocol for primary and secondary screening in individuals with inherited pancreatic disease syndromes for pancreatic ductal adenocarcinoma and complications of other pancreatic diseases", journal: "BMJ Open", year: 2025, doi: "10.1136/bmjopen-2025-100027" }, { title: "Immediate surgery compared with short-course neoadjuvant gemcitabine plus capecitabine, FOLFIRINOX, or chemoradiotherapy in patients with borderline resectable pancreatic cancer (ESPAC5)", journal: "Lancet Gastroenterology and Hepatology", year: 2023, doi: "10.1016/S2468-1253(22)00348-X" }] }),
  person({ id: "bill-greenhalf", name: "Bill Greenhalf", role: "Reader, Molecular and Clinical Cancer Medicine, University of Liverpool", institutionId: "liverpool-hpb-centre", institutions: ["liverpool-hpb-centre"], related: ["chris-halloran"],
    specialisms: ["Familial pancreatic cancer", "Hereditary pancreatitis", "Biomarkers", "Molecular pathology of ESPAC samples"],
    tldr: "Liverpool molecular scientist behind the EUROPAC registry's laboratory work and the biomarker analyses of the ESPAC trial samples.",
    summary: "Bill Greenhalf is a Reader in Molecular and Clinical Cancer Medicine at the University of Liverpool (Institute of Systems, Molecular and Integrative Biology). He works on the molecular side of the EUROPAC registry of familial pancreatic cancer and hereditary pancreatitis and on biomarker studies from the ESPAC trials, including the ESPAC-3 analysis of tumour hENT1 expression and survival from gemcitabine (Journal of the National Cancer Institute 2014) and the Liverpool Experimental Cancer Medicine Centre biomarker discovery programme (ISRCTN74588872).",
    profiles: [{ label: "University of Liverpool staff page", url: "https://www.liverpool.ac.uk/people/william-greenhalf" }],
    cancers: ["pancreatic"], trials: ["europac", "espac-3"], sections: ["early-detection"], tags: ["pancreatic", "uk", "biomarkers"],
    papers: [{ title: "Pancreatic cancer hENT1 expression and survival from gemcitabine in patients from the ESPAC-3 trial", journal: "Journal of the National Cancer Institute", year: 2014, doi: "10.1093/jnci/djt347" }, { title: "European Registry of Hereditary Pancreatic Diseases (EUROPAC): protocol for primary and secondary screening in individuals with inherited pancreatic disease syndromes for pancreatic ductal adenocarcinoma and complications of other pancreatic diseases", journal: "BMJ Open", year: 2025, doi: "10.1136/bmjopen-2025-100027" }] }),
];

// ======================= TRIALS (two UK programmes without records) =======================
const trials: TrialInput[] = [
  { kind: "trial", asOf, id: "europac", name: "EUROPAC", aka: ["European Registry of Familial Pancreatic Cancer and Hereditary Pancreatitis", "Europac-PRIME", "Europac-PLUS", "ISRCTN62546421"], nct: "ISRCTN62546421", phase: "observational", status: "active", sponsor: "University of Liverpool", enrolled: 10000,
    setting: "Registry and surveillance programme for people at inherited risk of pancreatic cancer (familial pancreatic cancer, hereditary pancreatitis, BRCA2, PALB2, CDKN2A and other predisposition variants) at ten UK sites; the registry record gives recruitment from July 2019 to July 2039 with a target of 10,000, but Pancreatic Cancer UK says EUROPAC stopped accepting new people from 1 January 2026",
    tldr: "The UK's registry and screening programme for families with inherited pancreatic cancer risk, run from Liverpool since 2000; its 2026 outcomes paper shows risk-stratified surveillance finds four times more actionable lesions.",
    summary: "EUROPAC registers people with a family history of pancreatic cancer or with hereditary pancreatitis and offers imaging surveillance through its Europac-PRIME arm, with research on secondary screening through Europac-PLUS. The current ISRCTN record (62546421) lists the University of Liverpool as sponsor, recruitment from 1 July 2019 to 1 July 2039, a target of 10,000 and ten UK sites: Royal Liverpool, Glasgow Royal Infirmary, the Freeman in Newcastle, Leeds, Nottingham City, Morriston in Swansea, Bristol Royal Infirmary, Plymouth, Southampton and UCLH. The 2026 European Journal of Cancer outcomes paper reports that 893 asymptomatic individuals started surveillance between January 2000 and April 2025 (median age 52); after Family Risk stratification was introduced in 2020, actionable pancreatic findings rose from 0.8 percent (4 of 508) to 3.6 percent (14 of 385), and operable lesions from 0.6 to 3 percent. NICE NG85 recommends surveillance for hereditary pancreatitis with PRSS1, for BRCA1, BRCA2, PALB2 or CDKN2A carriers with a first-degree relative affected, and for Peutz-Jeghers syndrome. Pancreatic Cancer UK names EUROPAC as the study behind that surveillance, but its family history page, read on 17 November 2026, says EUROPAC stopped accepting new people from 1 January 2026 and advises asking a GP about referral to a genetics clinic; the registry record, last edited in April 2025, does not show this.",
    result: "Risk-stratified surveillance (2020 onwards) found actionable pancreatic lesions in 3.6 percent of participants against 0.8 percent before stratification (p = 0.001), and operable lesions in 3 percent against 0.6 percent (European Journal of Cancer 2026).",
    cancers: ["pancreatic", "ipmn-cystic-precursors"], targets: ["brca", "palb2"], sections: ["early-detection"], institutions: ["liverpool-hpb-centre", "glasgow-royal-infirmary", "newcastle-cancer-centre", "leeds-cancer-centre", "nottingham-cancer-centre", "morriston-swansea", "bristol-haematology-oncology-centre", "derriford-plymouth", "southampton-cancer", "uclh", "pancreatic-cancer-uk"], people: ["chris-halloran", "bill-greenhalf"], tags: ["uk", "surveillance", "familial", "pancreatic"],
    links: [{ label: "ISRCTN62546421", url: S.isrctnEuropac.url }, { label: "Outcomes paper, European Journal of Cancer 2026", url: S.europacOutcomes.url }, { label: "Protocol, BMJ Open 2025", url: S.europacProtocol.url }, { label: "Pancreatic Cancer UK: family history", url: S.pcukFamily.url }] },
  { kind: "trial", asOf, id: "precision-panc", name: "Precision-Panc", aka: ["Precision Panc master protocol", "PRIMUS trials", "ISRCTN14879538"], nct: "ISRCTN14879538", phase: "platform", status: "completed", sponsor: "NHS Greater Glasgow and Clyde", enrolled: 5000,
    setting: "Master protocol taking extra tissue at diagnostic biopsy or a dedicated research biopsy from people with pancreatic cancer at 27 UK sites, for molecular profiling and allocation to the PRIMUS treatment trials; recruitment 14 December 2017 to 29 March 2022, target 5,000",
    tldr: "The UK precision medicine platform for pancreatic cancer, led from Glasgow: profile the tumour at diagnosis, then route the patient to a matching PRIMUS trial.",
    summary: "Precision-Panc, led by Andrew Biankin and sponsored by NHS Greater Glasgow and Clyde, opened its master protocol in December 2017. The ISRCTN record lists 27 recruiting sites from Glasgow Royal Infirmary and Aberdeen to the Royal Marsden, UCLH, Addenbrooke's, The Christie, Weston Park, Bristol, Imperial, Nottingham, the Royal Free, Ninewells, St George's, Southampton, Queen Elizabeth Birmingham, King's, the Churchill, Castle Hill, Poole, the Freeman and Bournemouth, a target of 5,000 and an end of recruitment on 29 March 2022; the registry shows it as suspended. Its PRIMUS trials (ISRCTN75002153 PRIMUS 001 first-line, ISRCTN34129115 PRIMUS 002 neoadjuvant, ISRCTN16004234 PRIMUS 004 second-line platform, ISRCTN53212600 PRIMUS 006, and STARPAC2 as PRIMUS 005) tested treatments matched to molecular subtype; PRIMUS 002, 004 and 006 are recorded as stopped and PRIMUS 001 as no longer recruiting. The programme's legacy is a UK network of centres able to take research biopsies and run molecular profiling at diagnosis.",
    cancers: ["pancreatic", "metastatic-pdac"], targets: ["kras", "brca"], sections: ["targeted-therapy", "diagnostics"], terms: ["genomic-profiling"], institutions: ["wolfson-wohl-cancer-research-centre", "glasgow-royal-infirmary", "beatson-glasgow", "aberdeen-royal-infirmary", "ninewells-dundee", "hull-castle-hill", "royal-marsden", "uclh", "addenbrookes-cambridge", "the-christie", "weston-park-sheffield", "imperial-cancer-centre", "nottingham-cancer-centre", "royal-free-hospital", "southampton-cancer", "birmingham-cancer-centre", "kings-college-hospital-london", "oxford-cancer", "newcastle-cancer-centre"], people: ["andrew-biankin"], tags: ["uk", "precision-medicine", "platform", "pancreatic"],
    links: [{ label: "ISRCTN14879538: Precision Panc", url: S.isrctnPrecisionPanc.url }, { label: "STARPAC2 protocol (PRIMUS 005), BMC Cancer 2025", url: S.starpac2Protocol.url }] },
];

// ======================= THE PATHWAY =======================
export const pancreaticUkPathway: UkPathway = siteContentData<UkPathway>("uk-pathway/pancreatic");

// ======================= SPIKE =======================
const entities: EntityInput[] = [...institutions, ...people, ...trials];

const spike: Spike = {
  cancerId: "pancreatic",
  entities,
  // The ESPAC trial records (owned by trials-soc-wave.ts) gain their Liverpool investigators; the existing centres gain the pancreatic trials they host.
  supplements: [
    { id: "espac-3", people: ["paula-ghaneh", "bill-greenhalf"], institutions: ["liverpool-hpb-centre"] },
    { id: "espac-4", people: ["paula-ghaneh", "daniel-palmer"], institutions: ["liverpool-hpb-centre"] },
    { id: "espac-5", people: ["paula-ghaneh", "daniel-palmer", "chris-halloran"], institutions: ["liverpool-hpb-centre"] },
    { id: "liverpool-hpb-centre", cancers: ["pancreatic"], people: ["paula-ghaneh", "daniel-palmer", "chris-halloran", "bill-greenhalf"], trials: ["espac-3", "espac-4", "espac-5", "europac"] },
    { id: "glasgow-royal-infirmary", trials: ["precision-panc", "europac"], people: ["andrew-biankin"] },
    // HPB centres in the UK collection that carried pancreatic trials but no pancreatic link of their own (backlink check, 24 Sept 2026).
    ...["royal-free-hospital", "imperial-cancer-centre", "uclh", "birmingham-cancer-centre", "leeds-cancer-centre", "newcastle-cancer-centre", "southampton-cancer", "oxford-cancer", "nottingham-cancer-centre", "leicester-cancer-research-centre", "weston-park-sheffield", "bristol-haematology-oncology-centre"].map((id) => ({ id, cancers: ["pancreatic"] })),
    { id: "uk-hpb-specialist-centres", institutions: ["hull-castle-hill", "royal-stoke-uhnm", "uhcw-coventry", "royal-surrey-guildford", "royal-blackburn-elht", "ninewells-dundee", "aberdeen-royal-infirmary", "raigmore-inverness", "pancreatic-cancer-uk"] },
  ],
  patch: {
    institutions: ["pancreatic-cancer-uk", "pancreatic-cancer-action", "wolfson-wohl-cancer-research-centre", "liverpool-hpb-centre", "glasgow-royal-infirmary", "hull-castle-hill", "royal-stoke-uhnm", "uhcw-coventry", "royal-surrey-guildford", "royal-blackburn-elht", "ninewells-dundee", "aberdeen-royal-infirmary", "raigmore-inverness"],
    people: ["andrew-biankin", "paula-ghaneh", "daniel-palmer", "chris-halloran", "bill-greenhalf"],
    trials: ["europac", "precision-panc"],
    links: [
      { label: "NICE NG85: pancreatic cancer in adults", url: S.ng85.url },
      { label: "National Pancreatic Cancer Audit: State of the Nation 2026", url: S.npaca2026.url },
      { label: "Pancreatic Cancer UK", url: S.pcukHome.url },
    ],
  },
};

export default spike;
