import { siteContentData } from "@/lib/convex-site";
import type { CollectionInput, EntityInput, InstitutionInput, PersonInput } from "@/lib/schema";
import type { UkPathway, UkSource } from "@/lib/uk-pathway";
import type { Spike } from "./index";

/**
 * GALLBLADDER CANCER: THE UK AND NHS LAYER. Facts checked 2026-09-24 against the pages cited on each row.
 *
 * What is here: UK figures (Cancer Research UK, built on the national registries), the NHS pathway with its
 * waiting-time standards, the specialist HPB centres and the service model they work under, every NICE and SMC
 * decision on a biliary tract cancer medicine, the National Genomic Test Directory entries, the UK trials open
 * now, the UK trial legacy, the charities and the benefits, and where the four nations differ. No figure is
 * remembered: each carries the page it was read from. Where a page could not be read, the gap is named.
 *
 * The cancer record is `gallbladder` (./gallbladder-core.ts, parent `biliary-tract-cancer`); this file adds the UK
 * institutions and people and the `ukPathway` keyed to that id.
 *
 * Second pass, same day: the devolved registries read from their own downloads (WCISU counts by ICD-10 code and stage
 * table, NICR C23-C24 tables; Public Health Scotland checked and found not to publish C23), the Cancer Drugs Fund list
 * PDF itself (version 1.365), the prescription-charge and end-of-life benefit pages of all four nations, the two GLH
 * turnaround pages that exist, the CAPBIL papers tied to BILCAP, and a person record for Hassan Malik. Responses are
 * logged in the gaps list where a source still could not be read.
 *
 * Second accuracy pass, 17 November 2026: every identifier resolved again and each checkable claim read against its
 * source as raw text. NICE now answers a plain request; the Cancer Drugs Fund list was read at version 1.410 through
 * NHS England's publication index. Corrected: entrectinib (TA644 replaced by the terminated TA1118), the Scottish NTRK
 * row, the ABC-06 chief investigator, an authorship credit, BILCAP's primary result, and the 2026/27 waiting-time targets.
 */
const asOf = "2026-09-24";

// ======================= SOURCES =======================
const CRUK = "https://www.cancerresearchuk.org/health-professional/cancer-statistics/statistics-by-cancer-type/gallbladder-cancer";
const S = {
  crukStats: { label: "Cancer Research UK: gallbladder cancer statistics", url: CRUK, date: "2026-09-24" },
  crukIncidence: { label: "Cancer Research UK: gallbladder cancer incidence", url: `${CRUK}/incidence`, date: "2026-09-24" },
  crukSurvival: { label: "Cancer Research UK: gallbladder cancer survival", url: `${CRUK}/survival`, date: "2026-09-24" },
  ndrs2023: { label: "NDRS: Cancer Registration Statistics, England 2023", url: "https://digital.nhs.uk/data-and-information/publications/statistical/cancer-registration-statistics/england-2023" },
  ng12: { label: "NICE NG12: suspected cancer, recommendations by site (gall bladder cancer 1.2.10; jaundice 1.2.4)", url: "https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer", date: "2015" },
  cwt2023: { label: "NHS England: changes to cancer waiting times standards from 1 October 2023", url: "https://www.england.nhs.uk/long-read/changes-to-cancer-waiting-times-standards-from-1-october-2023/", date: "2023-10-01" },
  planning2526: { label: "NHS England: 2025/26 priorities and operational planning guidance", url: "https://www.england.nhs.uk/long-read/2025-26-priorities-and-operational-planning-guidance/", date: "2025-01" },
  timedHpb: { label: "NHS England: implementing a timed HPB cancer diagnostic pathway", url: "https://www.england.nhs.uk/long-read/implementing-a-timed-hpb-cancer-diagnostic-pathway/" },
  cwtStats: { label: "NHS England: cancer waiting times statistics", url: "https://www.england.nhs.uk/statistics/statistical-work-areas/cancer-waiting-times/" },
  spec2260: { label: "NHS England service specification 2260: HPB, primary liver, secondary liver, perihilar biliary tract and gallbladder cancers (September 2024)", url: "https://www.england.nhs.uk/wp-content/uploads/2024/09/2260-hpb-liver-service-specification.pdf", date: "2024-09" },
  spec2260Page: { label: "NHS England: service specification, HPB liver, biliary tract and gallbladder cancers", url: "https://www.england.nhs.uk/publication/service-specification-hpb-primary-liver-secondary-liver-perihilar-biliary-tract-and-gallbladder-cancers/", date: "2024-09" },
  npaca: { label: "National Pancreatic Cancer Audit 2025, methodology supplement, Table 7: trust codes for HPB specialist centres", url: "https://www.natcan.org.uk/wp-content/uploads/2025/11/NPaCA-SotN-2025-Methodology-Supplement.pdf", date: "2025-11" },
  pcuk: { label: "Pancreatic Cancer UK: your local specialist centre (covers pancreatic, liver, gallbladder and bile duct cancers)", url: "https://www.pancreaticcancer.org.uk/information-and-support/your-care/your-local-pancreatic-cancer-specialist-centre/", date: "2025-11" },
  ammfCentres: { label: "AMMF: UK centres with cholangiocarcinoma expertise", url: "https://ammf.org.uk/second-opinions-and-liver-disease-centres/", date: "2023-03" },
  niceBtc: { label: "NICE: all guidance on biliary tract cancers", url: "https://www.nice.org.uk/guidance/conditions-and-diseases/cancer/biliary-tract-cancers/products", date: "2026-09-24" },
  girft: { label: "GIRFT: pancreatic cancer national specialty report (November 2025); no gallbladder report exists", url: "https://gettingitrightfirsttime.co.uk/medical_specialties/pancreatic-cancer/", date: "2025-11" },
  genotes: { label: "NHS Genomics Education Programme, GeNotes: patient with biliary tract cancer (reviewed 24 February 2025)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/in-the-clinic/presentation-patient-with-biliary-tract-cancer/", date: "2025-02-24" },
  testDirectory: { label: "NHS England: National Genomic Test Directory", url: "https://www.england.nhs.uk/publication/national-genomic-test-directories/" },
  genotesDevolved: { label: "GeNotes: genomic testing in the devolved nations (reviewed 6 August 2026)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/genomic-testing-in-the-devolved-nations/", date: "2026-08-06" },
  bsg: { label: "British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma (Gut 2024;73:16-46, published online September 2023)", url: "https://europepmc.org/article/MED/37770126", date: "2023-12-07" },
  phsCwt: { label: "Public Health Scotland: cancer waiting times, 1 January to 31 March 2026", url: "https://publichealthscotland.scot/publications/cancer-waiting-times/cancer-waiting-times-1-january-to-31-march-2026/", date: "2026" },
  walesScp: { label: "Welsh Government: suspected cancer pathway quality report", url: "https://www.gov.wales/suspected-cancer-pathway-quality-report-html" },
  walesScpNetwork: { label: "NHS Wales Performance and Improvement: Suspected Cancer Pathway", url: "https://performanceandimprovement.nhs.wales/our-work/cancer/workstreams/suspected-cancer-pathway/" },
  niCwt: { label: "Department of Health (Northern Ireland): cancer waiting times", url: "https://www.health-ni.gov.uk/articles/cancer-waiting-times" },
  niCwtQ1: { label: "Department of Health (Northern Ireland): cancer waiting time statistics, January to March 2026", url: "https://www.health-ni.gov.uk/news/publication-northern-ireland-cancer-waiting-time-statistics-january-march-2026", date: "2026" },
  smcSearch: { label: "Scottish Medicines Consortium: medicines advice, cholangiocarcinoma", url: "https://scottishmedicines.org.uk/medicines-advice/?keywords=cholangiocarcinoma", date: "2026-09-24" },
  cdfList: { label: "NHS England: national Cancer Drugs Fund list", url: "https://www.england.nhs.uk/cancer/cdf/cancer-drugs-fund-list/" },
  ammf: { label: "AMMF, the cholangiocarcinoma charity (registered charity 1198095)", url: "https://ammf.org.uk/", date: "2026-09-24" },
  uclSafir: { label: "UCL News: new precision medicine study for patients with biliary tract cancer opens (SAFIR-ABC10, 16 January 2025)", url: "https://www.ucl.ac.uk/news/2025/jan/new-precision-medicine-study-patients-biliary-tract-cancer-opens", date: "2025-01-16" },
  abc02: { label: "Valle et al, Cisplatin plus gemcitabine versus gemcitabine for biliary tract cancer (ABC-02), NEJM 2010", url: "https://doi.org/10.1056/NEJMoa0908721", date: "2010-04-08" },
  abc06: { label: "Lamarca et al, second-line FOLFOX chemotherapy versus active symptom control for advanced biliary tract cancer (ABC-06), Lancet Oncology 2021", url: "https://doi.org/10.1016/S1470-2045(21)00027-9", date: "2021-05" },
  bilcap: { label: "Primrose et al, Capecitabine compared with observation in resected biliary tract cancer (BILCAP), Lancet Oncology 2019", url: "https://doi.org/10.1016/S1470-2045(18)30915-X", date: "2019-05" },
  bilcapIsrctn: { label: "ISRCTN72785446: BILCAP", url: "https://www.isrctn.com/ISRCTN72785446" },
  medex: { label: "NHS Business Services Authority: medical exemption certificates (five years for cancer, the effects of cancer or its treatment)", url: "https://www.nhsbsa.nhs.uk/help-nhs-prescription-costs/medical-exemption-certificates", date: "2026-09-24" },
  htcs: { label: "NHS: Healthcare Travel Costs Scheme", url: "https://www.nhs.uk/nhs-services/help-with-health-costs/healthcare-travel-costs-scheme-htcs/" },
  pip: { label: "GOV.UK: Personal Independence Payment", url: "https://www.gov.uk/pip" },
  aa: { label: "GOV.UK: Attendance Allowance", url: "https://www.gov.uk/attendance-allowance" },
  macGrants: { label: "Macmillan Grants", url: "https://www.macmillan.org.uk/cancer-information-and-support/get-help/financial-and-work/macmillan-grants" },
  // Second pass: the devolved registries' own downloads, the CDF list PDF, prescription and benefit rules, GLH turnaround pages, CAPBIL.
  phsOpenData: { label: "Public Health Scotland open data: annual cancer incidence CSV (sites carried: liver C22 and pancreas C25; no gallbladder C23)", url: "https://www.opendata.nhs.scot/dataset/annual-cancer-incidence", date: "2026-09-24" },
  phsIncidence: { label: "Public Health Scotland: cancer incidence in Scotland to December 2024 (Table 1 spreadsheet checked for a C23 site)", url: "https://publichealthscotland.scot/publications/cancer-incidence-in-scotland/cancer-incidence-in-scotland-to-december-2024/", date: "2026-08-18" },
  phsMortality: { label: "Public Health Scotland: cancer mortality in Scotland, annual update to 2024 (Table 1 spreadsheet checked for a C23 site)", url: "https://publichealthscotland.scot/publications/cancer-mortality/cancer-mortality-in-scotland-annual-update-to-2024-planned-revision/", date: "2026-07-14" },
  wcisuIncidence: { label: "Public Health Wales, WCISU: cancer incidence in Wales 2002-2022, data tables (counts by ICD-10 code, xlsx)", url: "https://phw.nhs.wales/data/cancer-incidence-in-wales-data/", date: "2026-02" },
  wcisuStage: { label: "Public Health Wales, WCISU: cancer incidence in Wales 2011-2022, stage data table (xlsx)", url: "https://phw.nhs.wales/app/uploads/sites/2/2026/02/CancerIncidenceWales_DataTables_2011-2022_Stage.xlsx", date: "2026-02" },
  wcisuMortality: { label: "Public Health Wales, WCISU: cancer mortality in Wales 2002-2025, data tables (counts by ICD-10 code, xlsx)", url: "https://phw.nhs.wales/data/cancer-mortality-in-wales-data/", date: "2026-03" },
  nicr: { label: "Northern Ireland Cancer Registry: gallbladder cancer and other biliary cancer (ICD-10 C23-C24), official statistics 1993-2023", url: "https://www.qub.ac.uk/research-centres/nicr/cancer-information/cancer-data-by-tumour-type/gallbladder-cancer/", date: "2026-09-24" },
  nicrTables: { label: "Northern Ireland Cancer Registry: gallbladder and biliary tract cancer data tables, 1993-2023 (xlsx, Tables 1, 4, 9, 11, 12 and 17)", url: "https://www.qub.ac.uk/research-centres/nicr/file-store/OfficialStats1993-2023/Gallbladder%20and%20biliary%20tract%20cancer%20data%20tables.xlsx", date: "2026-09-24" },
  cdf1365: { label: "NHS England: National Cancer Drugs Fund list, version 1.365 (6 June 2025), the version read on the first check", url: "https://www.england.nhs.uk/wp-content/uploads/2017/04/national-cancer-drugs-fund-list-version-1.365.pdf", date: "2025-06-06" },
  cdf1410: { label: "NHS England: National Cancer Drugs Fund list, version 1.410 (12 November 2026)", url: "https://www.england.nhs.uk/wp-content/uploads/2017/04/national-cdf-list-v1.41.pdf", date: "2026-11-12" },
  ta1118: { label: "NICE TA1118: entrectinib for treating NTRK fusion-positive solid tumours in people 12 years and over (terminated appraisal, 7 January 2026; replaces TA644)", url: "https://www.nice.org.uk/guidance/terminated/ta1118", date: "2026-01-07" },
  planning2629: { label: "NHS England: Medium Term Planning Framework, delivering change together 2026/27 to 2028/29", url: "https://www.england.nhs.uk/long-read/medium-term-planning-framework-delivering-change-together-2026-27-to-2028-29/", date: "2025-10-27" },
  ascot: { label: "Adjuvant S-1 compared with observation in resected biliary tract cancer (JCOG1202, ASCOT), Lancet 2023", url: "https://doi.org/10.1016/S0140-6736(22)02038-4", date: "2023" },
  nhsInformRx: { label: "NHS inform: prescription charges and exemptions (prescriptions in Scotland are free)", url: "https://www.nhsinform.scot/care-support-and-rights/nhs-services/pharmacy/prescription-charges-and-exemptions/", date: "2026-01-07" },
  govWalesRx: { label: "Welsh Government: free prescriptions", url: "https://www.gov.wales/free-prescriptions", date: "2020-09-18" },
  nidirectRx: { label: "nidirect: help with health costs (all prescriptions dispensed in Northern Ireland are free of charge)", url: "https://www.nidirect.gov.uk/articles/help-health-costs", date: "2026-09-24" },
  govukEol: { label: "GOV.UK: get benefits if you're nearing the end of life (special rules)", url: "https://www.gov.uk/benefits-end-of-life", date: "2026-09-24" },
  dwpSr1: { label: "DWP: the Special Rules, how the benefit system supports people nearing the end of life (SR1 form, for clinicians)", url: "https://www.gov.uk/government/publications/dwp-factual-medical-reports-guidance-for-healthcare-professionals/the-special-rules-how-the-benefit-system-supports-people-nearing-the-end-of-life", date: "2026-09-24" },
  nidirectEol: { label: "nidirect: benefits if you are nearing the end of life", url: "https://www.nidirect.gov.uk/articles/benefits-if-you-are-nearing-end-life", date: "2026-09-24" },
  glhNorthThames: { label: "North Thames Genomic Medicine Service: our turn-around times (correct as of 1 September 2025)", url: "https://norththamesgenomics.nhs.uk/request-a-genetic-test/turn-around-times/", date: "2025-09-01" },
  glhEast: { label: "East Genomics: service turnaround times (target range by category, no current figures)", url: "https://www.eastgenomics.nhs.uk/about-us/quality/service-turnaround-times/", date: "2026-09-24" },
  capbilBjs: { label: "McClements et al, management of incidental gallbladder cancer in the nationwide CAPBIL study, British Journal of Surgery 2026", url: "https://doi.org/10.1093/bjs/znag050", date: "2026-08-01" },
  capbilHpb: { label: "McClements et al, surgical outcomes in gallbladder cancer: evidence from the UK nationwide CAPBIL study, HPB 2026", url: "https://doi.org/10.1016/j.hpb.2026.06.009", date: "2026-06-22" },
} satisfies Record<string, UkSource>;

const nice = (ta: number) => `https://www.nice.org.uk/guidance/ta${ta}`;
const smc = (slug: string) => `https://scottishmedicines.org.uk/medicines-advice/${slug}/`;

// ======================= INSTITUTIONS (UK HPB centres and the charity) =======================
type I = Omit<InstitutionInput, "kind" | "asOf">;
const inst = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
const hpbCommon = { cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma", "pancreatic", "hcc"], sections: ["surgery"], technologies: ["hepatectomy"], tags: ["hpb", "nhs", "uk"] };

const institutions: InstitutionInput[] = [
  inst({ id: "ammf", name: "AMMF, the Cholangiocarcinoma Charity", aka: ["AMMF", "Alan Morement Memorial Fund"], city: "Stansted", country: "GB", lat: 51.895, lng: 0.235, institutionType: "consortium", website: "https://ammf.org.uk/",
    tldr: "By its own description the UK's only cholangiocarcinoma charity, and it covers the other biliary tract cancers too: patient information, a list of UK centres with expertise, research grants, an annual conference and a nurse study day.",
    summary: "AMMF (registered charity 1198095, Stansted, Essex) is the UK's only cholangiocarcinoma charity. It publishes patient information on diagnosis, treatment, molecular profiling and clinical trials, keeps a list of UK and Irish centres with cholangiocarcinoma expertise, funds research grants, runs an annual cholangiocarcinoma conference and an HPB nurse study day, campaigns in Westminster (Rethink Liver Cancer) and is a patient representative on the British Society of Gastroenterology cholangiocarcinoma guideline. Its chief executive, Helen Morement, was a co-author of that guideline.",
    programs: ["Patient information and discussion groups", "UK centres with CCA expertise (the institutions linked here are its March 2023 list)", "Research grants", "Annual CCA conference", "HPB nurse study day", "Rethink Liver Cancer campaign"],
    cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma"], institutions: ["macmillan-cancer-support", "kings-college-hospital-london", "royal-free-hospital", "uclh", "imperial-cancer-centre", "newcastle-cancer-centre", "liverpool-hpb-centre", "birmingham-cancer-centre", "leeds-cancer-centre", "manchester-royal-infirmary", "southampton-cancer", "university-hospital-wales-cardiff", "royal-infirmary-edinburgh", "belfast-trust-hpb", "the-christie", "clatterbridge", "beatson-glasgow"], people: ["shahid-khan", "john-bridgewater"], related: ["uk-hpb-specialist-centres"], tags: ["charity", "uk", "biliary"],
    links: [{ label: "AMMF", url: "https://ammf.org.uk/" }, { label: "Centres with CCA expertise", url: "https://ammf.org.uk/centres-with-cca-expertise/" }, { label: "BSG cholangiocarcinoma guideline (Gut 2023)", url: S.bsg.url }] }),
  inst({ id: "kings-college-hospital-london", name: "King's College Hospital, London", aka: ["King's College Hospital NHS Foundation Trust", "KCH", "Institute of Liver Studies"], city: "London", country: "GB", lat: 51.468, lng: -0.094, institutionType: "hospital", website: "https://www.kch.nhs.uk/", university: "King's College London",
    tldr: "One of London's specialist liver and hepatobiliary centres, with a liver transplant programme; listed by the national audit as an HPB specialist centre and by AMMF as a centre with cholangiocarcinoma expertise.",
    summary: "King's College Hospital (Denmark Hill) houses the Institute of Liver Studies and a hepatobiliary and pancreatic surgery service. It is one of the trusts the National Pancreatic Cancer Audit identifies as an HPB specialist centre for England and appears on AMMF's list of UK centres with cholangiocarcinoma expertise. HPB surgeon Nigel Heaton was a co-author of the 2023 British Society of Gastroenterology cholangiocarcinoma guideline.",
    programs: ["Hepatobiliary and pancreatic surgery", "Liver transplantation", "Specialist HPB MDT"], ...hpbCommon,
    links: [{ label: "Hepatobiliary and pancreatic (HPB) service", url: "https://www.kch.nhs.uk/services/services-a-to-z/hepatobiliary-and-pancreatic-hpb/" }, { label: "AMMF centres list", url: S.ammfCentres.url }] }),
  inst({ id: "addenbrookes-cambridge", name: "Addenbrooke's Hospital, Cambridge University Hospitals", aka: ["Cambridge University Hospitals NHS Foundation Trust", "CUH"], city: "Cambridge", country: "GB", lat: 52.175, lng: 0.140, institutionType: "hospital", website: "https://www.cuh.nhs.uk/", university: "University of Cambridge",
    tldr: "The East of England's HPB specialist centre, with liver transplantation; a BILCAP site and a site of the UK biliary microbiome study.",
    summary: "Cambridge University Hospitals is one of the trusts the National Pancreatic Cancer Audit identifies as an HPB specialist centre for England. Addenbrooke's recruited to BILCAP, the UK adjuvant capecitabine trial, and is a site of the UK study of the oral and gut microbiome in biliary tract cancer patients on chemotherapy with immunotherapy (ISRCTN11210442).",
    programs: ["HPB surgery", "Liver transplantation", "Specialist HPB MDT", "Biliary trials"], ...hpbCommon, trials: ["bilcap"],
    links: [{ label: "Cambridge University Hospitals", url: "https://www.cuh.nhs.uk/" }, { label: "NPaCA HPB specialist centres", url: S.npaca.url }] }),
  inst({ id: "manchester-royal-infirmary", name: "Manchester Royal Infirmary HPB Unit", aka: ["Manchester University NHS Foundation Trust", "MRI"], city: "Manchester", country: "GB", lat: 53.462, lng: -2.226, institutionType: "hospital", website: "https://mft.nhs.uk/", university: "University of Manchester",
    tldr: "Greater Manchester's HPB surgical unit; works with The Christie, where the region's biliary oncology and the ABC trial series are based.",
    summary: "The Hepato-Pancreato-Biliary Unit at the Manchester Royal Infirmary is the surgical centre for Greater Manchester and works closely with The Christie, the specialist cancer centre that led the ABC series of UK biliary trials. Manchester University NHS Foundation Trust is one of the trusts the National Pancreatic Cancer Audit identifies as an HPB specialist centre for England.",
    programs: ["HPB surgery", "Specialist HPB MDT"], ...hpbCommon, institutions: ["the-christie"],
    links: [{ label: "HPB Unit", url: "https://mft.nhs.uk/mri/services/hepato-pancreato-biliary-hpb-unit/" }, { label: "AMMF centres list", url: S.ammfCentres.url }] }),
  inst({ id: "liverpool-hpb-centre", name: "Liverpool University Hospitals HPB centre (Aintree)", aka: ["Liverpool University Hospitals NHS Foundation Trust", "North Western Hepatobiliary Centre", "Aintree University Hospital"], city: "Liverpool", country: "GB", lat: 53.466, lng: -2.936, institutionType: "hospital", website: "https://www.uhliverpool.nhs.uk/", university: "University of Liverpool",
    tldr: "The North Western Hepatobiliary Centre at Aintree, serving Merseyside, Cheshire, North Wales and the Isle of Man; HPB surgeon Hassan Malik co-wrote the BSG cholangiocarcinoma guideline.",
    summary: "Liverpool University Hospitals is one of the trusts the National Pancreatic Cancer Audit identifies as an HPB specialist centre for England; Pancreatic Cancer UK lists its HPB team as covering Merseyside, Cheshire, the Isle of Man and North Wales. The liver surgery unit at Aintree (the North Western Hepatobiliary Centre) is on AMMF's list of centres with cholangiocarcinoma expertise. Non-surgical treatment is given with The Clatterbridge Cancer Centre.",
    programs: ["HPB and liver surgery", "Specialist HPB MDT", "Cross-border care for North Wales"], ...hpbCommon, institutions: ["clatterbridge"], people: ["hassan-malik"],
    links: [{ label: "Hepatobiliary surgery", url: "https://www.uhliverpool.nhs.uk/services/service-finder/hepatobiliary-surgery" }, { label: "Pancreatic Cancer UK centres list", url: S.pcuk.url }] }),
  inst({ id: "derriford-plymouth", name: "Derriford Hospital, University Hospitals Plymouth", aka: ["University Hospitals Plymouth NHS Trust"], city: "Plymouth", country: "GB", lat: 50.417, lng: -4.113, institutionType: "hospital", website: "https://www.plymouthhospitals.nhs.uk/",
    tldr: "The HPB specialist centre for the South West Peninsula (Devon, Cornwall and the Isles of Scilly); a BILCAP site.",
    summary: "University Hospitals Plymouth is one of the trusts the National Pancreatic Cancer Audit identifies as an HPB specialist centre for England; Pancreatic Cancer UK lists Derriford as serving the South West Peninsula. Derriford recruited to BILCAP.",
    programs: ["HPB surgery", "Specialist HPB MDT"], ...hpbCommon, trials: ["bilcap"],
    links: [{ label: "University Hospitals Plymouth", url: "https://www.plymouthhospitals.nhs.uk/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcuk.url }] }),
  inst({ id: "glasgow-royal-infirmary", name: "Glasgow Royal Infirmary", aka: ["NHS Greater Glasgow and Clyde", "West of Scotland HPB unit"], city: "Glasgow", country: "GB", lat: 55.865, lng: -4.235, institutionType: "hospital", website: "https://www.nhsggc.scot/", university: "University of Glasgow",
    tldr: "The HPB surgical centre for the West of Scotland Cancer Network; chemotherapy and immunotherapy are given at the Beatson.",
    summary: "Pancreatic Cancer UK lists Glasgow Royal Infirmary as the surgical centre for the West of Scotland Cancer Network, with the Beatson West of Scotland Cancer Centre providing non-surgical treatment.",
    programs: ["HPB surgery", "West of Scotland HPB MDT"], ...hpbCommon, institutions: ["beatson-glasgow"],
    links: [{ label: "NHS Greater Glasgow and Clyde", url: "https://www.nhsggc.scot/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcuk.url }] }),
  inst({ id: "royal-infirmary-edinburgh", name: "Royal Infirmary of Edinburgh", aka: ["NHS Lothian", "Edinburgh HPB unit"], city: "Edinburgh", country: "GB", lat: 55.921, lng: -3.136, institutionType: "hospital", website: "https://www.nhslothian.scot/", university: "University of Edinburgh",
    tldr: "The HPB surgical centre for the South East Scotland Cancer Network, with liver transplantation; non-surgical treatment at the Western General.",
    summary: "Pancreatic Cancer UK lists the Royal Infirmary of Edinburgh as the surgical centre for the South East Scotland Cancer Network, with the Edinburgh Cancer Centre at the Western General Hospital providing non-surgical treatment. It is on AMMF's list of UK centres with cholangiocarcinoma expertise and hosts Scotland's liver transplant unit.",
    programs: ["HPB surgery", "Liver transplantation", "South East Scotland HPB MDT"], ...hpbCommon, institutions: ["edinburgh-cancer-centre"],
    links: [{ label: "NHS Lothian", url: "https://www.nhslothian.scot/" }, { label: "AMMF centres list", url: S.ammfCentres.url }] }),
  inst({ id: "morriston-swansea", name: "Morriston Hospital, Swansea", aka: ["Swansea Bay University Health Board", "South Wales HPB unit"], city: "Swansea", country: "GB", lat: 51.677, lng: -3.934, institutionType: "hospital", website: "https://sbuhb.nhs.wales/",
    tldr: "The HPB surgical centre for South Wales; oncology at Singleton Hospital and Velindre.",
    summary: "Pancreatic Cancer UK lists Morriston Hospital (Swansea Bay University Health Board) as the South Wales HPB surgical centre, with oncology at Singleton Hospital and Velindre Cancer Centre. Patients from North Wales are referred to Liverpool and some from mid Wales to Stoke-on-Trent.",
    programs: ["HPB surgery", "South Wales HPB MDT"], ...hpbCommon, institutions: ["velindre-cardiff"],
    links: [{ label: "Swansea Bay University Health Board", url: "https://sbuhb.nhs.wales/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcuk.url }] }),
  inst({ id: "university-hospital-wales-cardiff", name: "University Hospital of Wales, Cardiff", aka: ["Cardiff and Vale University Health Board", "UHW"], city: "Cardiff", country: "GB", lat: 51.507, lng: -3.190, institutionType: "hospital", website: "https://cavuhb.nhs.wales/", university: "Cardiff University",
    tldr: "Cardiff's liver surgery service, listed by AMMF as a UK centre with cholangiocarcinoma expertise; oncology at Velindre.",
    summary: "The University Hospital of Wales (Cardiff and Vale University Health Board) provides liver surgery and is on AMMF's list of UK centres with cholangiocarcinoma expertise. Non-surgical cancer treatment for the region is delivered by Velindre Cancer Centre.",
    programs: ["Liver surgery", "HPB MDT"], ...hpbCommon, institutions: ["velindre-cardiff", "tenovus-cancer-care"],
    links: [{ label: "Cardiff and Vale University Health Board", url: "https://cavuhb.nhs.wales/" }, { label: "AMMF centres list", url: S.ammfCentres.url }] }),
  inst({ id: "belfast-trust-hpb", name: "Belfast Health and Social Care Trust HPB service", aka: ["Belfast Trust", "Mater Infirmorum Hospital", "Belfast City Hospital liver, pancreas and bile duct service"], city: "Belfast", country: "GB", lat: 54.597, lng: -5.930, institutionType: "hospital", website: "https://belfasttrust.hscni.net/", university: "Queen's University Belfast",
    tldr: "Northern Ireland's single HPB cancer service, within the Belfast Trust; systemic treatment at the Northern Ireland Cancer Centre.",
    summary: "Pancreatic Cancer UK lists the Belfast Trust as Northern Ireland's specialist centre and AMMF lists Belfast City Hospital's liver, pancreas and bile duct service among UK centres with cholangiocarcinoma expertise. Chemotherapy and immunotherapy are given at the Northern Ireland Cancer Centre on the same site; molecular testing runs through the Northern Ireland Regional Molecular Diagnostics Service.",
    programs: ["HPB surgery", "Northern Ireland HPB MDT", "Regional Molecular Diagnostics Service"], ...hpbCommon, institutions: ["northern-ireland-cancer-centre"],
    links: [{ label: "Belfast Health and Social Care Trust", url: "https://belfasttrust.hscni.net/" }, { label: "Pancreatic Cancer UK centres list", url: S.pcuk.url }] }),
];

// ======================= PEOPLE (public professional pages only) =======================
type P = Omit<PersonInput, "kind" | "asOf">;
const person = (x: P): PersonInput => ({ kind: "person", asOf, links: x.profiles, ...x });

const people: PersonInput[] = [
  person({ id: "john-bridgewater", name: "John Bridgewater", role: "Professor of Medical Oncology, UCL Cancer Institute; Consultant Medical Oncologist, University College London Hospitals; Medical Adviser, AMMF", institutionId: "uclh", institutions: ["uclh", "ammf"], related: ["mairead-mcnamara"],
    specialisms: ["Biliary tract cancer", "Carcinoma of unknown primary", "Gastrointestinal oncology", "Precision medicine trials"],
    tldr: "Senior author of the UK's two standard-setting biliary trials, ABC-02 and BILCAP, a co-author of ABC-06, and UK lead of the first-line precision medicine trial SAFIR-ABC10.",
    summary: "John Bridgewater is professor of medical oncology at the UCL Cancer Institute and a consultant at UCLH. He was senior author on ABC-02 (gemcitabine plus cisplatin as first-line standard) and BILCAP (adjuvant capecitabine) and a co-author and trial management group member of ABC-06 (second-line FOLFOX), whose chief investigator was Juan Valle of The Christie. His UCLH consultant page describes him as leading the National Cancer Research Institute upper gastrointestinal study group. He leads the UK arm of SAFIR-ABC10, sponsored by UCL and UCLH, which profiles tumours and matches patients with cholangiocarcinoma or gallbladder cancer to one of seven targeted therapies, and co-authored the 2023 British Society of Gastroenterology cholangiocarcinoma guideline.",
    profiles: [{ label: "UCL profile", url: "https://profiles.ucl.ac.uk/824-john-bridgewater" }, { label: "UCLH consultant page", url: "https://www.uclh.nhs.uk/our-services/find-consultant/professor-john-bridgewater" }],
    cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma"], trials: ["abc-02", "abc-06", "bilcap"], drugs: ["capecitabine", "gemcitabine", "cisplatin"], tags: ["biliary", "trialist", "uk"],
    papers: [{ title: "Capecitabine compared with observation in resected biliary tract cancer (BILCAP)", journal: "Lancet Oncology", year: 2019, doi: "10.1016/S1470-2045(18)30915-X" }, { title: "Second-line FOLFOX chemotherapy versus active symptom control for advanced biliary tract cancer (ABC-06)", journal: "Lancet Oncology", year: 2021, doi: "10.1016/S1470-2045(21)00027-9" }, { title: "British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma", journal: "Gut", year: 2023, doi: "10.1136/gutjnl-2023-330029" }] }),
  person({ id: "mairead-mcnamara", name: "Mairéad McNamara", role: "Senior Lecturer in Medical Oncology, University of Manchester; Honorary Consultant, The Christie", institutionId: "the-christie", institutions: ["the-christie"],
    specialisms: ["Biliary tract cancer", "Hepato-pancreato-biliary cancers", "Neuroendocrine neoplasms", "Clinical trials"],
    tldr: "Leads biliary tract cancer trials at The Christie, the Manchester centre behind the ABC trial series, where she also treats neuroendocrine cancers.",
    summary: "Mairéad McNamara is a senior lecturer in medical oncology at the University of Manchester and honorary consultant at The Christie, where she treats hepato-pancreato-biliary and neuroendocrine cancers and leads biliary tract cancer trials with colleagues in the Manchester group that ran the ABC series. She is not among the named authors of ABC-06, which an earlier version of this record credited to her; her own biliary papers include a study of outcomes in older patients.",
    profiles: [{ label: "University of Manchester Research Explorer", url: "https://research.manchester.ac.uk/en/persons/mairead.mcnamara/" }, { label: "The Christie consultant page", url: "https://www.christie.nhs.uk/your-treatment-and-care/find-your-consultant/mcnamara-mairead" }],
    cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma", "neuroendocrine"], tags: ["biliary", "trialist", "uk"],
    papers: [{ title: "Outcomes in older patients with biliary tract cancer", journal: "European Journal of Surgical Oncology", year: 2021, doi: "10.1016/j.ejso.2020.03.202" }] }),
  person({ id: "shahid-khan", name: "Shahid A. Khan", role: "Professor of Practice (Hepatology), Imperial College London; Consultant Gastroenterologist and Hepatologist, Imperial College Healthcare NHS Trust; Chair, Cholangiocarcinoma-UK; Medical Adviser, AMMF", institutionId: "imperial-cancer-centre", institutions: ["imperial-cancer-centre", "ammf"],
    specialisms: ["Cholangiocarcinoma epidemiology", "Hepatology", "Biliary tract cancer guidelines"],
    tldr: "Hepatologist who documented the rise of cholangiocarcinoma in the UK and senior author of the 2023 British Society of Gastroenterology guideline that sets out how NHS teams should diagnose and manage it.",
    summary: "Shahid Khan is professor of practice in hepatology at Imperial College London and a consultant at Imperial College Healthcare since 2007. His research traced the increase in intrahepatic cholangiocarcinoma in the UK. He chairs Cholangiocarcinoma-UK and was senior author of the British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma (Gut 2023), the UK reference for biliary MDTs.",
    profiles: [{ label: "Imperial College London profile", url: "https://profiles.imperial.ac.uk/shahid.khan" }, { label: "Imperial College Healthcare consultant page", url: "https://www.imperial.nhs.uk/consultants/shahid-khan" }],
    cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma"], tags: ["biliary", "guidelines", "uk"],
    papers: [{ title: "British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma", journal: "Gut", year: 2023, doi: "10.1136/gutjnl-2023-330029" }] }),
  person({ id: "hassan-malik", name: "Hassan Malik", role: "Consultant Hepatobiliary Surgeon and Clinical Lead for Digestive Surgery, Liverpool University Hospitals (Aintree); Associate Professor, University of Liverpool", institutionId: "liverpool-hpb-centre", institutions: ["liverpool-hpb-centre"], related: ["john-primrose", "shahid-khan"],
    specialisms: ["Hepatobiliary surgery", "Liver resection", "Retroperitoneal sarcoma", "Surgical oncology"],
    tldr: "Liver surgeon at Aintree who co-wrote the BSG cholangiocarcinoma guideline and is a co-author of the UK-wide CAPBIL studies of gallbladder cancer surgery; a past president of the British Association of Surgical Oncology.",
    summary: "Hassan Malik is a consultant hepatobiliary surgeon at Liverpool University Hospitals, clinical lead for digestive surgery at University Hospital Aintree and an associate professor at the University of Liverpool, where his staff page sits in the Institute of Systems, Molecular and Integrative Biology. He qualified in Glasgow in 1992, was appointed consultant in 2008 and runs a high-volume liver resection practice; he chaired the National Cancer Research Network upper GI group, is a past president of the British Association of Surgical Oncology and president-elect of the European Society of Surgical Oncology. He co-authored the 2023 British Society of Gastroenterology cholangiocarcinoma guideline and both 2026 CAPBIL papers from the UK HPB Research Collaborative Group, which pooled 516 gallbladder cancer operations from 24 UK centres including Aintree. The trust website has no consultant page for him (its search returned none on the check date), so the biography is taken from his HCA Healthcare UK consultant profile.",
    profiles: [{ label: "University of Liverpool staff page", url: "https://www.liverpool.ac.uk/people/hassan-malik" }, { label: "HCA Healthcare UK consultant profile (biography)", url: "https://www.hcahealthcare.co.uk/finder/stepconsultantprofile/hassan-malik-2" }],
    cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma", "hcc"], technologies: ["hepatectomy"], tags: ["biliary", "surgeon", "uk"],
    papers: [{ title: "Surgical outcomes in gallbladder cancer: evidence from the UK nationwide CAPBIL study", journal: "HPB", year: 2026, doi: "10.1016/j.hpb.2026.06.009" }, { title: "Management of incidental gallbladder cancer in the nationwide CAPBIL study", journal: "British Journal of Surgery", year: 2026, doi: "10.1093/bjs/znag050" }, { title: "British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma", journal: "Gut", year: 2023, doi: "10.1136/gutjnl-2023-330029" }] }),
];

// ======================= THE PATHWAY =======================
export const gallbladderUkPathway: UkPathway = siteContentData<UkPathway>("uk-pathway/gallbladder");

// ======================= COLLECTION: the centre list as a record =======================
const centreCollection: CollectionInput = {
  kind: "collection", asOf, id: "uk-hpb-specialist-centres", name: "UK specialist HPB cancer centres",
  aka: ["NHS hepato-pancreato-biliary cancer centres", "HPB specialist centres (NPaCA Table 7)"],
  url: S.pcuk.url, holds: "The NHS trusts and health boards that run specialist hepato-pancreato-biliary (HPB) cancer surgery and the specialist MDT for liver, bile duct, gallbladder and pancreatic cancers: 23 English trusts (the National Pancreatic Cancer Audit's Table 7, sourced from Pancreatic Cancer UK), the Scottish regional surgical centres, the South Wales centre and the Belfast Trust.",
  maintainer: "Pancreatic Cancer UK (list, updated November 2025); NHS England specification 2260 (model)",
  tldr: "Where HPB cancer surgery happens in the UK: about two dozen specialist centres, each with a weekly specialist MDT that takes every treatment decision for gallbladder and bile duct cancer in its region.",
  summary: "NHS England commissions specialist HPB cancer surgery under service specification 2260 (September 2024), which requires a catchment of at least two million people, 150 liver operations a year for cancer and a weekly specialist MDT. The National Pancreatic Cancer Audit identifies the English centres by trust code (Table 7 of its 2025 methodology supplement, sourced from Pancreatic Cancer UK's centre list); Pancreatic Cancer UK also names the Scottish, Welsh and Northern Irish centres and AMMF keeps a parallel list of centres with cholangiocarcinoma expertise. This collection links the centres that have OnCo records; the UK and NHS page for gallbladder cancer lists the rest by name.",
  cancers: ["gallbladder", "biliary-tract-cancer", "cholangiocarcinoma", "pancreatic", "hcc"], sections: ["surgery"], tags: ["hpb", "nhs", "uk", "centres"],
  institutions: ["royal-free-hospital", "kings-college-hospital-london", "imperial-cancer-centre", "uclh", "addenbrookes-cambridge", "birmingham-cancer-centre", "leeds-cancer-centre", "newcastle-cancer-centre", "manchester-royal-infirmary", "liverpool-hpb-centre", "southampton-cancer", "oxford-cancer", "nottingham-cancer-centre", "leicester-cancer-research-centre", "weston-park-sheffield", "bristol-haematology-oncology-centre", "derriford-plymouth", "glasgow-royal-infirmary", "royal-infirmary-edinburgh", "morriston-swansea", "university-hospital-wales-cardiff", "belfast-trust-hpb", "ammf"],
  links: [{ label: "Pancreatic Cancer UK: your local specialist centre", url: S.pcuk.url }, { label: "NPaCA 2025 methodology supplement (Table 7)", url: S.npaca.url }, { label: "NHS England service specification 2260", url: S.spec2260.url }, { label: "AMMF: centres with CCA expertise", url: S.ammfCentres.url }],
};

// ======================= SPIKE =======================
const entities: EntityInput[] = [...institutions, ...people, centreCollection];

const spike: Spike = {
  cancerId: "gallbladder",
  entities,
  // The CAPBIL papers (owned by gallbladder-evidence-papers-surgery.ts) gain their Liverpool co-author and the BILCAP
  // link; BILCAP gains CAPBIL as the real-world check on adjuvant therapy in a gallbladder population.
  supplements: [
    { id: "paper-mcclements-capbil-incidental-gallbladder-cancer-bjs-2026", people: ["hassan-malik"], trials: ["bilcap"], institutions: ["liverpool-hpb-centre"] },
    { id: "paper-mcclements-capbil-surgical-outcomes-gallbladder-cancer-hpb-2026", people: ["hassan-malik"], institutions: ["liverpool-hpb-centre"] },
    { id: "bilcap", keyPapers: ["paper-mcclements-capbil-surgical-outcomes-gallbladder-cancer-hpb-2026", "paper-mcclements-capbil-incidental-gallbladder-cancer-bjs-2026"] },
  ],
  patch: {
    institutions: ["ammf", "kings-college-hospital-london", "liverpool-hpb-centre", "royal-free-hospital", "birmingham-cancer-centre", "leeds-cancer-centre", "newcastle-cancer-centre", "southampton-cancer"],
    links: [
      // The Cancer Research UK statistics page is already among the core record's links under its own label.
      { label: "NICE: guidance on biliary tract cancers", url: S.niceBtc.url },
      { label: "AMMF, the UK cholangiocarcinoma charity", url: "https://ammf.org.uk/" },
    ],
  },
};

export default spike;
