import { siteContentData } from "@/lib/convex-site";
import type { EntityInput, InstitutionInput, PersonInput, TrialInput } from "@/lib/schema";
import type { UkPathway, UkSource } from "@/lib/uk-pathway";
import type { Spike } from "./index";

/**
 * TRIPLE-NEGATIVE BREAST CANCER: THE UK AND NHS LAYER. Facts checked 2026-09-24 against the pages cited on each row.
 *
 * What is here: the UK breast cancer figures (Cancer Research UK on the four registries, Public Health Scotland's open
 * data, the Welsh Cancer Intelligence and Surveillance Unit's tables and the Northern Ireland Cancer Registry's tables,
 * each read from its own download) and the share that is triple-negative with the source that gives it; the NHS route
 * from screening or a symptomatic referral through the one-stop clinic, the breast MDT, surgery and reconstruction to
 * genomic testing; every NICE and SMC decision on a medicine used for triple-negative disease, with the refusal (TA992) and its reversal (TA1197)
 * and the appraisals still awaiting development; the National Genomic Test Directory entries a patient can ask about;
 * the trials open in the UK with their sites; the UK trial legacy (TNT, POSH and OlympiA, PARTNER); the breast units
 * as institution records; UK researchers from their public professional pages; the charities, the costs and the
 * benefits; and where the four nations differ. No figure is remembered: each carries the page it was read from. Where
 * a page could not be read, the gap is named with the response the server gave.
 *
 * The cancer record is `tnbc` (src/data/cancers.ts) with the subtype records `tnbc-early` and `tnbc-metastatic` as
 * aliases; this file adds the UK institutions, people and two UK-led trial records, and the `ukPathway` keyed to `tnbc`.
 */
const asOf = "2026-09-24";

// ======================= SOURCES =======================
const CRUK = "https://www.cancerresearchuk.org/health-professional/cancer-statistics/statistics-by-cancer-type/breast-cancer";
const nice = (ta: number) => `https://www.nice.org.uk/guidance/ta${ta}`;
const smc = (slug: string) => `https://scottishmedicines.org.uk/medicines-advice/${slug}/`;
const bpor = (nct: string) => `https://bepartofresearch.nihr.ac.uk/trial-details/trial-detail?trialId=${nct}`;
const S = {
  ta851: { label: "NICE TA851: pembrolizumab for neoadjuvant and adjuvant treatment of triple-negative early or locally advanced breast cancer", url: nice(851), date: "2022-12-14" },
  ta801: { label: "NICE TA801: pembrolizumab plus chemotherapy for untreated triple-negative locally recurrent unresectable or metastatic breast cancer (CPS 10 or more, IC under 1 percent)", url: nice(801), date: "2022-06-29" },
  ta639: { label: "NICE TA639: atezolizumab with nab-paclitaxel for untreated PD-L1-positive locally advanced or metastatic triple-negative breast cancer", url: nice(639), date: "2020-07-01" },
  ta992: { label: "NICE TA992: trastuzumab deruxtecan for HER2-low metastatic or unresectable breast cancer after chemotherapy (not recommended; replaced by TA1197)", url: nice(992), date: "2024-07-29" },
  ta1197: { label: "NICE TA1197: trastuzumab deruxtecan for HER2-low metastatic or unresectable breast cancer after chemotherapy (recommended)", url: nice(1197), date: "2026-10-07" },
  // Be Part of Research records for the trials whose site lists name a centre (the sites themselves were read from ClinicalTrials.gov).
  bporPhoenix: { label: "Be Part of Research: PHOENIX (NCT03740893, ISRCTN47127434)", url: bpor("NCT03740893"), date: "2026-09-24" },
  bporPartner: { label: "Be Part of Research: PARTNER (NCT03150576)", url: bpor("NCT03150576"), date: "2026-09-24" },
  bporAscent05: { label: "Be Part of Research: ASCENT-05 / OptimICE-RD (NCT05633654)", url: bpor("NCT05633654"), date: "2026-09-24" },
  bporTb05: { label: "Be Part of Research: TROPION-Breast05 (NCT06103864)", url: bpor("NCT06103864"), date: "2026-09-24" },
  bporTrofuse: { label: "Be Part of Research: TroFuse-012 (NCT06393374)", url: bpor("NCT06393374"), date: "2026-09-24" },
  bporRosetta: { label: "Be Part of Research: ROSETTA Breast-01 (NCT07173751)", url: bpor("NCT07173751"), date: "2026-09-24" },
  bporDiamond: { label: "Be Part of Research: DIAMOND (NCT06954480)", url: bpor("NCT06954480"), date: "2026-09-24" },
  bporIzabright: { label: "Be Part of Research: IZABRIGHT-Breast01 (NCT06926868)", url: bpor("NCT06926868"), date: "2026-09-24" },
  crukStats: { label: "Cancer Research UK: breast cancer statistics (key stats, stage, routes to diagnosis and treatment by nation)", url: CRUK, date: "2026-09-24" },
  crukIncidence: { label: "Cancer Research UK: breast cancer incidence (invasive)", url: `${CRUK}/incidence-invasive`, date: "2026-09-24" },
  crukSurvival: { label: "Cancer Research UK: breast cancer survival", url: `${CRUK}/survival`, date: "2026-09-24" },
  crukMortality: { label: "Cancer Research UK: breast cancer mortality", url: `${CRUK}/mortality`, date: "2026-09-24" },
  crukTnbc: { label: "Cancer Research UK: triple negative breast cancer (patient information, last reviewed 12 May 2026)", url: "https://www.cancerresearchuk.org/about-cancer/breast-cancer/types/triple-negative-breast-cancer", date: "2026-05-12" },
  bcnTnbc: { label: "Breast Cancer Now: triple negative breast cancer", url: "https://breastcancernow.org/about-breast-cancer/diagnosis/types-of-breast-cancer/triple-negative-breast-cancer", date: "2026-09-24" },
  bcnBlog: { label: "Breast Cancer Now: triple negative breast cancer explained (blog, 18 September 2026)", url: "https://breastcancernow.org/about-us/blogs/triple-negative-breast-cancer-explained", date: "2026-09-18" },
  macTnbc: { label: "Macmillan Cancer Support: triple negative breast cancer (reviewed 1 October 2023)", url: "https://www.macmillan.org.uk/cancer-information-and-support/breast-cancer/triple-negative-breast-cancer", date: "2023-10-01" },
  gathani: { label: "Gathani et al, Ethnicity and the tumour characteristics of invasive breast cancer in over 116,500 women in England (NCRAS data, 2013-2018), British Journal of Cancer 2021", url: "https://doi.org/10.1038/s41416-021-01409-7", date: "2021-05-26" },
  moller: { label: "Møller et al, Short-term breast cancer survival in relation to ethnicity, stage, grade and receptor status: national cohort study in England (86,852 women, 2012-2013), British Journal of Cancer 2016", url: "https://doi.org/10.1038/bjc.2016.335", date: "2016-10-25" },
  ndrs2023: { label: "NDRS: Cancer Registration Statistics, England 2023 (the page answered 403 to OnCo on 24 September 2026)", url: "https://digital.nhs.uk/data-and-information/publications/statistical/cancer-registration-statistics/england-2023" },
  phsOpenData: { label: "Public Health Scotland open data: annual cancer incidence, Scotland-level CSV (opendata_inc0024_scotland.csv, modified 18 August 2026)", url: "https://www.opendata.nhs.scot/dataset/annual-cancer-incidence", date: "2026-08-18" },
  phsIncidence: { label: "Public Health Scotland: cancer incidence in Scotland to December 2024", url: "https://publichealthscotland.scot/publications/cancer-incidence-in-scotland/cancer-incidence-in-scotland-to-december-2024/", date: "2026-08-18" },
  wcisuIncidence: { label: "Public Health Wales, WCISU: cancer incidence in Wales 2002-2022, geography data table (xlsx, February 2026)", url: "https://phw.nhs.wales/data/cancer-incidence-in-wales-data/", date: "2026-02" },
  nicrBreast: { label: "Northern Ireland Cancer Registry: female breast cancer, official statistics 1993-2023", url: "https://www.qub.ac.uk/research-centres/nicr/cancer-information/cancer-data-by-tumour-type/breast-cancer/", date: "2026-09-24" },
  nicrTables: { label: "Northern Ireland Cancer Registry: female breast cancer data tables 1993-2023 (xlsx, Tables 1, 7 and 12)", url: "https://www.qub.ac.uk/research-centres/nicr/file-store/OfficialStats1993-2023/Female%20breast%20cancer%20data%20tables.xlsx", date: "2026-09-24" },
  ng12: { label: "NICE NG12: suspected cancer, recommendations by site (breast cancer 1.4)", url: "https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer", date: "2015" },
  ng101: { label: "NICE NG101: early and locally advanced breast cancer, diagnosis and management (published 18 July 2018, last updated 14 April 2025)", url: "https://www.nice.org.uk/guidance/ng101/chapter/Recommendations", date: "2025-04-14" },
  govukScreening: { label: "GOV.UK: NHS breast screening programme overview (England; last updated 18 May 2026)", url: "https://www.gov.uk/guidance/breast-screening-programme-overview", date: "2026-05-18" },
  nhsScreening: { label: "NHS: breast screening (mammogram)", url: "https://www.nhs.uk/tests-and-treatments/breast-screening-mammogram/", date: "2026-09-24" },
  phsScreening: { label: "Public Health Scotland: Scottish breast screening programme statistics, annual update to 31 March 2023 (women aged 50-70)", url: "https://publichealthscotland.scot/publications/scottish-breast-screening-programme-statistics/scottish-breast-screening-programme-statistics-annual-update-to-31-march-2023/", date: "2026-09-24" },
  btw: { label: "Public Health Wales: breast screening (Breast Test Wales)", url: "https://phw.nhs.wales/topic/screening/breast-screening/", date: "2026-09-24" },
  niScreening: { label: "nidirect: breast screening overview (Northern Ireland)", url: "https://www.nidirect.gov.uk/articles/breast-screening-overview", date: "2026-09-24" },
  cwt2023: { label: "NHS England: changes to cancer waiting times standards from 1 October 2023 (read through NHS England's content API on 17 November 2026)", url: "https://www.england.nhs.uk/long-read/changes-to-cancer-waiting-times-standards-from-1-october-2023/", date: "2023-10-01" },
  planning2526: { label: "NHS England: 2025/26 priorities and operational planning guidance (read through NHS England's content API on 17 November 2026)", url: "https://www.england.nhs.uk/long-read/2025-26-priorities-and-operational-planning-guidance/", date: "2025-01" },
  planning2627: { label: "NHS England: Medium Term Planning Framework, delivering change together 2026/27 to 2028/29 (cancer targets for 2026/27; read through NHS England's content API on 17 November 2026)", url: "https://www.england.nhs.uk/long-read/medium-term-planning-framework-delivering-change-together-2026-27-to-2028-29/", date: "2025-10-27" },
  cwtStats: { label: "NHS England: cancer waiting times statistics", url: "https://www.england.nhs.uk/statistics/statistical-work-areas/cancer-waiting-times/" },
  scotStandard: { label: "Scottish Government: NHSScotland performance against LDP standards, cancer waiting times (31 and 62 days, 95%)", url: "https://www.gov.scot/publications/nhsscotland-performance-against-ldp-standards/pages/cancer-waiting-times/", date: "2026-09-24" },
  phsCwt: { label: "Public Health Scotland: cancer waiting times, 1 January to 31 March 2026", url: "https://publichealthscotland.scot/publications/cancer-waiting-times/cancer-waiting-times-1-january-to-31-march-2026/", date: "2026" },
  walesScp: { label: "Welsh Government: suspected cancer pathway quality report", url: "https://www.gov.wales/suspected-cancer-pathway-quality-report-html", date: "2026-09-24" },
  niCwt: { label: "Department of Health (Northern Ireland): cancer waiting times", url: "https://www.health-ni.gov.uk/articles/cancer-waiting-times", date: "2026-09-24" },
  niCwtQ1: { label: "Department of Health (Northern Ireland): cancer waiting time statistics, January to March 2026 (14-day breast, 31-day and 62-day targets)", url: "https://www.health-ni.gov.uk/news/publication-northern-ireland-cancer-waiting-time-statistics-january-march-2026", date: "2026" },
  genotesBreast: { label: "NHS Genomics Education Programme, GeNotes: patient with breast cancer (R208 criteria, TP53 R216, WGS pilot M234; last reviewed 5 February 2024)", url: "https://www.genomicseducation.hee.nhs.uk/genotes/in-the-clinic/presentation-patient-with-breast-cancer/", date: "2024-02-05" },
  testDirectory: { label: "NHS England: National Genomic Test Directory (rare and inherited disease eligibility criteria version 9.2, 9 November 2026, and cancer directory version 16.0, 16 July 2026; files read on 17 November 2026)", url: "https://www.england.nhs.uk/publication/national-genomic-test-directories/", date: "2026-11-09" },
  genotesDevolved: { label: "GeNotes: genomic testing in the devolved nations", url: "https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/genomic-testing-in-the-devolved-nations/", date: "2026-09-24" },
  her2Uk: { label: "Rakha et al, UK recommendations for HER2 assessment in breast cancer: an update (covers HER2-low reporting), Journal of Clinical Pathology 2023", url: "https://doi.org/10.1136/jcp-2022-208632", date: "2023" },
  cdfList: { label: "NHS England: national Cancer Drugs Fund list (version 1.41, updated 12 November 2026; the PDF was read on 17 November 2026)", url: "https://www.england.nhs.uk/publication/national-cancer-drugs-fund-list/", date: "2026-11-12" },
  gidDato: { label: "NICE ID6435: datopotamab deruxtecan for previously untreated locally recurrent inoperable or metastatic triple-negative breast cancer (awaiting development, expected publication TBC)", url: "https://www.nice.org.uk/guidance/awaiting-development/gid-ta11535", date: "2026-09-24" },
  gidDatoDurva: { label: "NICE ID6643: datopotamab deruxtecan with durvalumab for triple-negative breast cancer with residual invasive disease after neoadjuvant treatment and surgery (awaiting development)", url: "https://www.nice.org.uk/guidance/awaiting-development/gid-ta11835", date: "2026-09-24" },
  gidSaci: { label: "NICE ID6433: sacituzumab govitecan for untreated PD-L1-negative triple-negative advanced breast cancer (awaiting development, expected publication TBC)", url: "https://www.nice.org.uk/guidance/awaiting-development/gid-ta11489", date: "2026-11-17" },
  gidPembroAdj: { label: "NICE ID6546: pembrolizumab for adjuvant treatment of triple-negative breast cancer after neoadjuvant chemotherapy (awaiting development, expected publication TBC)", url: "https://www.nice.org.uk/guidance/awaiting-development/gid-ta11724", date: "2026-11-17" },
  smcSearch: { label: "Scottish Medicines Consortium: medicines advice, triple negative", url: "https://scottishmedicines.org.uk/medicines-advice/?keywords=triple+negative", date: "2026-09-24" },
  awmsgNice: { label: "All Wales Therapeutics and Toxicology Centre: how medicines are approved for use in NHS Wales. NICE's guidance applies in England and Wales, and the AWMSG usually assesses medicines NICE has not assessed or selected for a future assessment. The centre's earlier page on the AWMSG in relation to NICE, cited here before, answered page not found on 17 November 2026", url: "https://awttc.nhs.wales/accessing-medicines/how-medicines-are-approved-for-use-in-nhs-wales/", date: "2026-11-17" },
  ntf: { label: "Welsh Government: the New Treatment Fund (medicines recommended by NICE and the AWMSG made available within 60 days)", url: "https://www.gov.wales/new-treatment-fund-improving-and-prolonging-lives-across-wales-0" },
  tnt: { label: "Tutt et al, Carboplatin in BRCA1/2-mutated and triple-negative breast cancer BRCAness subgroups: the TNT Trial, Nature Medicine 2018", url: "https://doi.org/10.1038/s41591-018-0009-7", date: "2018" },
  partner: { label: "Abraham et al, The PARTNER trial of neoadjuvant olaparib with chemotherapy in triple-negative breast cancer, Nature 2024", url: "https://doi.org/10.1038/s41586-024-07384-2", date: "2024" },
  partnerNews: { label: "University of Cambridge: new approach to treating aggressive breast cancers shows significant improvement in survival (PARTNER germline BRCA cohort, 13 May 2025)", url: "https://www.cam.ac.uk/research/news/new-approach-to-treating-aggressive-breast-cancers-shows-significant-improvement-in-survival", date: "2025-05-13" },
  partnerBrca: { label: "Abraham et al, Neoadjuvant PARP inhibitor scheduling in BRCA1 and BRCA2 related breast cancer: PARTNER, a randomized phase II/III trial, Nature Communications 2025", url: "https://doi.org/10.1038/s41467-025-59151-0", date: "2025-05-13" },
  posh: { label: "Copson et al, Germline BRCA mutation and outcome in young-onset breast cancer (POSH): a prospective cohort study, Lancet Oncology 2018", url: "https://doi.org/10.1016/s1470-2045(17)30891-4", date: "2018" },
  olympia: { label: "Tutt et al, Adjuvant olaparib for patients with BRCA1- or BRCA2-mutated breast cancer (OlympiA), NEJM 2021", url: "https://doi.org/10.1056/NEJMoa2105215", date: "2021" },
  olympiaOs: { label: "Geyer et al, Overall survival in the OlympiA phase III trial of adjuvant olaparib in patients with germline pathogenic variants in BRCA1/2 and high-risk, early breast cancer, Annals of Oncology 2022", url: "https://doi.org/10.1016/j.annonc.2022.09.159", date: "2022" },
  bcnServices: { label: "Breast Cancer Now: services and information (nurse helpline 0808 800 6000, Someone Like Me, Moving Forward, forum)", url: "https://breastcancernow.org/all-services/services-and-information-at-breast-cancer-now", date: "2026-09-24" },
  bcnProsthesis: { label: "Breast Cancer Now: breast prosthesis (NHS patients do not pay; last reviewed September 2026)", url: "https://breastcancernow.org/about-breast-cancer/life-after-treatment/your-body-after-breast-cancer-treatment/breast-prosthesis", date: "2026-09" },
  bcnRecon: { label: "Breast Cancer Now: breast reconstruction", url: "https://breastcancernow.org/about-breast-cancer/treatment/surgery-for-primary-breast-cancer/breast-reconstruction", date: "2026-09-24" },
  nhsWigs: { label: "NHS: wigs and fabric supports on the NHS (England charges and exemptions)", url: "https://www.nhs.uk/nhs-services/help-with-health-costs/wigs-and-fabric-supports-on-the-nhs/", date: "2026-09-24" },
  medex: { label: "NHS Business Services Authority: medical exemption certificates (five years for cancer, the effects of cancer or its treatment)", url: "https://www.nhsbsa.nhs.uk/help-nhs-prescription-costs/medical-exemption-certificates", date: "2026-09-24" },
  htcs: { label: "NHS: Healthcare Travel Costs Scheme", url: "https://www.nhs.uk/nhs-services/help-with-health-costs/healthcare-travel-costs-scheme-htcs/", date: "2026-09-24" },
  pip: { label: "GOV.UK: Personal Independence Payment", url: "https://www.gov.uk/pip", date: "2026-09-24" },
  govukEol: { label: "GOV.UK: get benefits if you're nearing the end of life (special rules, 12 months or less)", url: "https://www.gov.uk/benefits-end-of-life", date: "2026-09-24" },
  macGrants: { label: "Macmillan Grants", url: "https://www.macmillan.org.uk/cancer-information-and-support/get-help/financial-and-work/macmillan-grants", date: "2026-09-24" },
  nhsInformRx: { label: "NHS inform: prescription charges and exemptions (prescriptions in Scotland are free)", url: "https://www.nhsinform.scot/care-support-and-rights/nhs-services/pharmacy/prescription-charges-and-exemptions/", date: "2026-01-07" },
  govWalesRx: { label: "Welsh Government: free prescriptions", url: "https://www.gov.wales/free-prescriptions", date: "2020-09-18" },
  nidirectRx: { label: "nidirect: help with health costs (prescriptions in Northern Ireland are free)", url: "https://www.nidirect.gov.uk/articles/help-health-costs", date: "2026-09-24" },
  nidirectEol: { label: "nidirect: benefits if you are nearing the end of life", url: "https://www.nidirect.gov.uk/articles/benefits-if-you-are-nearing-end-life", date: "2026-09-24" },
  tnbcf: { label: "Triple Negative Breast Cancer Foundation (United States; helpline and research grants)", url: "https://tnbcfoundation.org/", date: "2026-09-24" },
  // Breast units and researchers (public professional pages).
  beatson: { label: "Beatson West of Scotland Cancer Centre", url: "https://www.beatson.scot.nhs.uk/", date: "2026-09-24" },
  rmBreast: { label: "The Royal Marsden: breast cancer (Sutton and Chelsea clinics, secondary breast cancer clinics, trials)", url: "https://www.royalmarsden.nhs.uk/your-care/cancer-types/breast-cancer", date: "2026-09-24" },
  gstBreast: { label: "Guy's and St Thomas': breast cancer (one-stop clinics, reconstruction at the time of surgery)", url: "https://www.guysandstthomas.nhs.uk/our-services/breast-cancer", date: "2026-09-24" },
  christieBreast: { label: "The Christie: meet the clinical oncology teams, breast", url: "https://www.christie.nhs.uk/your-treatment-and-care/services/clinical-oncology/meet-the-clinical-oncology-teams/breast", date: "2026-09-24" },
  cuhBreast: { label: "Cambridge University Hospitals: breast cancer (the Cambridge Breast Unit)", url: "https://www.cuh.nhs.uk/our-services/cancer-services/cancer-and-types-of-treatment/cancer-types-a-z/breast-cancer/", date: "2026-09-24" },
  edinBreast: { label: "NHS Lothian: breast imaging (the regional breast unit at the Western General Hospital)", url: "https://services.nhslothian.scot/radiology/breast-imaging/", date: "2026-09-24" },
  belfastBreast: { label: "Belfast Trust: breast cancers (one-stop breast clinic at Belfast City Hospital)", url: "https://belfasttrust.hscni.net/services/cancer/types/breast-cancers/", date: "2026-09-24" },
  niCancerCentre: { label: "Belfast Trust: the Northern Ireland Cancer Centre", url: "https://belfasttrust.hscni.net/services/cancer/treatments/the-northern-ireland-cancer-centre/", date: "2026-09-24" },
  abraham: { label: "University of Cambridge Department of Oncology: Professor Jean Abraham", url: "https://www.oncology.cam.ac.uk/directory/j-abraham", date: "2026-09-24" },
  copsonUhs: { label: "University Hospital Southampton: Dr Ellen Copson (consultant page)", url: "https://www.uhs.nhs.uk/for-patients/find-your-consultant/dr-ellen-copson", date: "2026-09-24" },
  copsonSoton: { label: "University of Southampton: Professor Ellen Copson", url: "https://www.southampton.ac.uk/people/5x2clr/professor-ellen-copson", date: "2026-09-24" },
  armstrong: { label: "The Christie: Dr Anne Armstrong (consultant page)", url: "https://www.christie.nhs.uk/your-treatment-and-care/find-your-consultant/armstrong-anne", date: "2026-09-24" },
} satisfies Record<string, UkSource>;

// ======================= INSTITUTIONS =======================
type I = Omit<InstitutionInput, "kind" | "asOf">;
const inst = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });

const institutions: InstitutionInput[] = [
  inst({ id: "breast-cancer-now", name: "Breast Cancer Now", aka: ["Breast Cancer Care", "Breakthrough Breast Cancer"], city: "London", country: "GB", lat: 51.507, lng: -0.128, institutionType: "consortium", website: "https://breastcancernow.org/",
    tldr: "The UK's breast cancer research and support charity: a free nurse helpline, the Someone Like Me peer service, Moving Forward courses, an online forum and patient information on triple-negative disease, alongside funding of the Toby Robins Research Centre at the ICR.",
    summary: "Breast Cancer Now is the UK charity formed from Breast Cancer Care and Breakthrough Breast Cancer. Its services page lists a free nurse helpline (0808 800 6000), Someone Like Me (peer support from someone who has had a similar diagnosis), Moving Forward courses for people finishing treatment and an online forum. Its information pages cover triple negative breast cancer (around 15 percent of breast cancers; more common in women with an altered BRCA1 gene and in Black women), olaparib, breast prostheses and reconstruction. It funds the Breast Cancer Now Toby Robins Research Centre at The Institute of Cancer Research, directed by Andrew Tutt.",
    programs: ["Nurse helpline 0808 800 6000", "Someone Like Me peer support", "Moving Forward courses", "Online forum", "Patient information on triple negative breast cancer", "Toby Robins Research Centre at the ICR"],
    cancers: ["tnbc", "breast-cancer"], institutions: ["icr-london", "macmillan-cancer-support"], people: ["andrew-tutt"], tags: ["charity", "uk", "breast"],
    links: [{ label: "Breast Cancer Now", url: "https://breastcancernow.org/" }, { label: "Services and information", url: S.bcnServices.url }, { label: "Triple negative breast cancer", url: S.bcnTnbc.url }] }),
];

// ======================= PEOPLE (public professional pages only) =======================
type P = Omit<PersonInput, "kind" | "asOf">;
const person = (x: P): PersonInput => ({ kind: "person", asOf, links: x.profiles, ...x });

const people: PersonInput[] = [
  person({ id: "jean-abraham", name: "Jean Abraham", role: "Professor of Precision Breast Cancer Medicine and Honorary Consultant in Medical Oncology, University of Cambridge; Director, Precision Breast Cancer Institute; Consultant, Addenbrooke's Hospital", institutionId: "addenbrookes-cambridge", institutions: ["addenbrookes-cambridge", "cruk-cambridge-centre"], related: ["andrew-tutt"],
    specialisms: ["Triple-negative breast cancer", "Hereditary (BRCA) breast cancer", "Neoadjuvant trials", "Precision breast cancer medicine"],
    tldr: "Chief investigator of PARTNER, the UK trial of neoadjuvant olaparib with platinum chemotherapy in triple-negative and BRCA-associated breast cancer, run from Addenbrooke's across 23 NHS sites (30 on the ClinicalTrials.gov record).",
    summary: "Jean Abraham is Professor of Precision Breast Cancer Medicine and an honorary consultant in medical oncology at the University of Cambridge, where she directs the Precision Breast Cancer Institute and co-leads the Breast Programme of the Cancer Research UK Cambridge Centre. Her department page lists the development of clinical trials in high-risk and hereditary early breast cancer as a research aim. She was chief investigator of PARTNER, the Cambridge-sponsored phase 2/3 trial that added olaparib to platinum-based neoadjuvant chemotherapy in triple-negative and germline BRCA breast cancer. In the 559 patients without a germline BRCA mutation (Nature 2024) olaparib did not improve pathological complete response, event-free survival or overall survival. In the separate germline BRCA cohort (Nature Communications 2025) the response rate was not improved either, but the University's news release of 13 May 2025 reports 100 percent three-year survival in the 39 patients given chemotherapy followed by olaparib after a 48-hour gap, against 88 percent in the 45 control patients, a result the authors say needs confirmation in larger trials. She was also a co-author of the TNT trial and of the Neo-tAnGo and ARTemis neoadjuvant trials.",
    profiles: [{ label: "University of Cambridge Department of Oncology profile", url: S.abraham.url }, { label: "University of Cambridge news: PARTNER germline BRCA results (13 May 2025)", url: S.partnerNews.url }],
    cancers: ["tnbc", "tnbc-early"], trials: ["partner", "tnt"], drugs: ["olaparib", "carboplatin"], targets: ["brca"], technologies: ["parp-inhibitor", "platinum"], tags: ["breast", "trialist", "uk"],
    papers: [{ title: "The PARTNER trial of neoadjuvant olaparib with chemotherapy in triple-negative breast cancer", journal: "Nature", year: 2024, doi: "10.1038/s41586-024-07384-2" }, { title: "Neoadjuvant PARP inhibitor scheduling in BRCA1 and BRCA2 related breast cancer: PARTNER, a randomized phase II/III trial", journal: "Nature Communications", year: 2025, doi: "10.1038/s41467-025-59151-0" }, { title: "Carboplatin in BRCA1/2-mutated and triple-negative breast cancer BRCAness subgroups: the TNT Trial", journal: "Nature Medicine", year: 2018, doi: "10.1038/s41591-018-0009-7" }] }),
  person({ id: "ellen-copson", name: "Ellen Copson", role: "Professor of Medical Oncology, University of Southampton; Consultant Medical Oncologist (breast), University Hospital Southampton", institutionId: "southampton-cancer", institutions: ["southampton-cancer"], related: ["jean-abraham"],
    specialisms: ["Early and metastatic breast cancer", "Familial and young-onset breast cancer", "Oncogenetics", "Host factors and treatment response"],
    tldr: "First author of POSH, the UK prospective cohort of young-onset breast cancer that showed germline BRCA carriers did no worse than non-carriers, and the ones with triple-negative disease did better in the first two years.",
    summary: "Ellen Copson qualified from the United Medical and Dental Schools of Guy's and St Thomas' in 1996, began specialist registrar training in medical oncology in Southampton in 2001 and has worked at University Hospital Southampton since June 2009, specialising in the medical management of early and metastatic breast cancer; the University of Southampton lists her as Professor Ellen Copson. Her consultant page describes a particular interest in familial breast cancer and its diagnosis and management. She was first author of POSH (Lancet Oncology 2018), the prospective cohort of 2,733 women diagnosed with breast cancer at 40 or under across 127 UK hospitals, which found no difference in overall survival between germline BRCA carriers and non-carriers, and a survival advantage for carriers with triple-negative disease in the first two years, evidence that informs the timing of risk-reducing surgery after a triple-negative diagnosis.",
    profiles: [{ label: "University Hospital Southampton consultant page", url: S.copsonUhs.url }, { label: "University of Southampton profile", url: S.copsonSoton.url }],
    cancers: ["tnbc", "breast-cancer"], targets: ["brca"], tags: ["breast", "oncogenetics", "uk"],
    papers: [{ title: "Germline BRCA mutation and outcome in young-onset breast cancer (POSH): a prospective cohort study", journal: "Lancet Oncology", year: 2018, doi: "10.1016/s1470-2045(17)30891-4" }] }),
  person({ id: "anne-armstrong", name: "Anne Armstrong", role: "Consultant in Medical Oncology and Honorary Senior Lecturer, The Christie; Co-Chair of the Breast Disease Group", institutionId: "the-christie", institutions: ["the-christie"],
    specialisms: ["Breast cancer", "Triple-negative breast cancer", "Immunotherapy window trials", "Early-phase trials"],
    tldr: "Medical oncologist who co-chairs the breast disease group at The Christie, the Manchester cancer centre that is a site of the PHOENIX, PARTNER and ASCENT-05 trials for triple-negative disease.",
    summary: "Anne Armstrong is a consultant in medical oncology and honorary senior lecturer at The Christie NHS Foundation Trust in Manchester, where her consultant page lists breast cancer as her specialty and names her co-chair of the trust's Breast Disease Group. The Christie's breast clinical oncology team provides radiotherapy, systemic anti-cancer treatment and specialised surgery for the region, and the trust is a UK site of the PHOENIX window-of-opportunity trial in residual triple-negative disease, of PARTNER and of ASCENT-05. Her consultant page describes her as principal investigator for a portfolio of phase 1 to 3 studies in the breast disease group and lead for investigational agents in triple-negative trials.",
    profiles: [{ label: "The Christie consultant page", url: S.armstrong.url }, { label: "The Christie breast clinical oncology team", url: S.christieBreast.url }],
    cancers: ["tnbc", "breast-cancer"], tags: ["breast", "uk"] }),
];

// ======================= TRIALS (the two UK-led trials without a record) =======================
const trials: TrialInput[] = [
  { kind: "trial", asOf, id: "tnt", name: "TNT (Triple Negative Trial)", aka: ["TNT trial", "NCT00532727"], nct: "NCT00532727", phase: "3", status: "mixed", yearReported: 2018, sponsor: "The Institute of Cancer Research (ICR-CTSU), funded by Cancer Research UK and Breast Cancer Now",
    setting: "Metastatic or recurrent locally advanced triple-negative or BRCA1/2 breast cancer: carboplatin versus docetaxel, with crossover at progression",
    tldr: "The UK phase 3 trial that showed carboplatin is not better than docetaxel for triple-negative breast cancer as a whole, but is for the germline BRCA1/2 subgroup, and that gave the NHS its evidence for platinum in BRCA carriers.",
    summary: "TNT randomised women with metastatic or recurrent locally advanced triple-negative or BRCA1/2-associated breast cancer to carboplatin or docetaxel, crossing over at progression. Reported in Nature Medicine in 2018 with Andrew Tutt as first author, it found no advantage for carboplatin in the unselected triple-negative population but a doubling of response for germline BRCA1/2 carriers, and no benefit from BRCAness signatures in predicting platinum response. It was run by the Cancer Research UK funded Clinical Trials and Statistics Unit at the ICR.",
    result: "No superiority of carboplatin over docetaxel in unselected triple-negative disease; higher response to carboplatin in the germline BRCA1/2 subgroup (Nature Medicine 2018).",
    drugs: ["carboplatin"], cancers: ["tnbc", "tnbc-metastatic"], targets: ["brca"], technologies: ["platinum"], institutions: ["icr-london", "royal-marsden", "breast-cancer-now"], people: ["andrew-tutt", "jean-abraham"], tags: ["uk", "breast", "platinum"],
    links: [{ label: "Nature Medicine 2018 (DOI)", url: S.tnt.url }, { label: "Be Part of Research record", url: bpor("NCT00532727") }] },
  { kind: "trial",  id: "partner", keyPapers: ["paper-partner-olaparib-2024"], name: "PARTNER", aka: ["PARTNER trial", "NCT03150576"], nct: "NCT03150576", phase: "2/3", status: "recruiting", yearReported: 2024, sponsor: "Cambridge University Hospitals NHS Foundation Trust",
    setting: "Randomised, Phase II/III, 3 Stage Trial to Evaluate the Safety and Efficacy of the Addition of Olaparib to Platinum-based Neoadjuvant Chemotherapy in Breast Cancer Patients With TNBC and/or gBRCA.",
    tldr: "Adding olaparib to this neoadjuvant chemotherapy schedule did not improve response or survival in germline-BRCA-wild-type TNBC.",
    summary: "The registry lists NCT03150576 as recruiting, last updated 2022-11-14. Enrolment is 780 planned participants, an estimate. Interventions: Olaparib, Paclitaxel and Carboplatin. Primary measures include Stage 1 - Number of participants with treatment-related adverse events as assessed by NCI CTCAE v4.03.; Stage 2 - pCR rate and completion rate of Olaparib treatment as per protocol.. No results are posted in the registry; this does not exclude separate publications. The 2024 germline-BRCA-wild-type randomised cohort included 559 participants. Pathological complete response was 51% versus 52% (p=0.753); three-year event-free survival was 80% versus 79% (p>0.9), and overall survival was 90% versus 87.2% (p=0.8). The separate 2025 germline-BRCA-positive cohort reported no pCR improvement (64.1% versus 69.8%, p=0.59), but estimated three-year EFS of 96.4% versus 80.1% and OS of 100% versus 88.2% (both p=0.04). The authors state that the result needs confirmation in larger trials. This is not a positive result in the wild-type population.",
    result: "Germline-BRCA-wild-type cohort (Nature 2024): no pCR, EFS or OS improvement. Separate germline-BRCA cohort (Nature Communications 2025): primary pCR endpoint not improved; three-year survival signal needs confirmation.",
    drugs: ["olaparib", "carboplatin", "paclitaxel"], cancers: ["tnbc", "tnbc-early"], targets: ["brca", "parp"], technologies: ["parp-inhibitor", "platinum"], institutions: ["addenbrookes-cambridge", "cruk-cambridge-centre"], people: ["jean-abraham"], tags: ["uk", "breast", "neoadjuvant"],
    links: [{"label": "Nature 2024 (DOI)", "url": "https://doi.org/10.1038/s41586-024-07384-2"}, {"label": "University of Cambridge news release", "url": "https://www.cam.ac.uk/research/news/new-approach-to-treating-aggressive-breast-cancers-shows-significant-improvement-in-survival"}, {"label": "Be Part of Research record", "url": "https://bepartofresearch.nihr.ac.uk/trial-details/trial-detail?trialId=NCT03150576"}, {"label": "PARTNER wild-type primary paper", "url": "https://doi.org/10.1038/s41586-024-07384-2"}, {"label": "Separate germline-BRCA cohort", "url": "https://doi.org/10.1038/s41467-025-59151-0"}],
    asOf: "2026-10-06",
    started: "2016-05",

    enrolledBasis: "registry",

  },
];

// ======================= THE PATHWAY =======================
export const tnbcUkPathway: UkPathway = siteContentData<UkPathway>("uk-pathway/tnbc");

// ======================= SPIKE =======================
const entities: EntityInput[] = [...institutions, ...people, ...trials];

const spike: Spike = {
  cancerId: "tnbc",
  entities,
  supplements: [
    { id: "andrew-tutt", trials: ["tnt"], institutions: ["breast-cancer-now"] },
    { id: "addenbrookes-cambridge", cancers: ["tnbc"], trials: ["partner"], people: ["jean-abraham"] },
    { id: "southampton-cancer", cancers: ["tnbc"], people: ["ellen-copson"] },
    { id: "the-christie", cancers: ["tnbc"], people: ["anne-armstrong"] },
    { id: "olympia", people: ["andrew-tutt"] },
  ],
  patch: {
    institutions: ["breast-cancer-now", "royal-marsden", "guys-st-thomas", "barts-cancer-institute", "the-christie", "addenbrookes-cambridge"],
    people: ["jean-abraham", "ellen-copson", "anne-armstrong"],
    trials: ["tnt", "partner"],
    // No links are patched onto the cancer record: the model-review example in src/lib/model-reviews.test.ts pins
    // `tnbc` to its single Wikipedia link, and the UK page is reached through the cancer page's "UK and NHS" pill.
  },
};

export default spike;
