import { siteContentData } from "@/lib/convex-site";
import type { CollectionInput, EntityInput, InstitutionInput } from "@/lib/schema";
import type { UkDecision, UkFundingRow, UkPathway, UkSource } from "@/lib/uk-pathway";
import type { Spike } from "./index";

/**
 * LYMPHOMA: THE UK AND NHS LAYER. Facts checked 1 October 2026 against the pages cited on each row.
 *
 * Lymphoma carries more NICE technology appraisals than any other cancer in this corpus: sixty of them are read
 * here, each opened at its recommendation chapter rather than its title, because three appraisal numbers were wrong
 * in an earlier round and one funding row was simply untrue. Every row below carries the number, the publication
 * date, the wording of recommendation 1.1 and the population it applies to, including the refusals, the appraisals
 * terminated because a company did not submit evidence, and the guidance that has been superseded.
 *
 * The pathway is keyed to `non-hodgkin-lymphoma`, with `hodgkin-lymphoma`, the family id `lymphoma` and every
 * subtype in the corpus as aliases: the referral rules, the biopsy, the PET-CT, the waiting-time standards and the
 * multidisciplinary team are the same whichever histology comes back, and it is the histology report that tells a
 * person which of the eighty-odd diseases they have.
 *
 * Nothing here is remembered. NICE pages were read from nice.org.uk/guidance/<ta>/chapter/1-Recommendations, SMC
 * advice from scottishmedicines.org.uk, and the comparisons with United States labelling from the FDA's own
 * structured product labels. Where a source could not be reached, it is named in `gaps` rather than guessed at.
 */
const asOf = "2026-10-01";

const nice = (ta: string) => `https://www.nice.org.uk/guidance/${ta.toLowerCase()}`;
const smc = (slug: string) => `https://www.scottishmedicines.org.uk/medicines-advice/${slug}/`;

// ======================= SOURCES =======================
const CRUK = "https://www.cancerresearchuk.org/health-professional/cancer-statistics/statistics-by-cancer-type";
const S = {
  crukNhl: { label: "Cancer Research UK: non-Hodgkin lymphoma statistics", url: `${CRUK}/non-hodgkin-lymphoma`, date: asOf },
  crukNhlIncidence: { label: "Cancer Research UK: non-Hodgkin lymphoma incidence", url: `${CRUK}/non-hodgkin-lymphoma/incidence`, date: asOf },
  crukNhlMortality: { label: "Cancer Research UK: non-Hodgkin lymphoma mortality", url: `${CRUK}/non-hodgkin-lymphoma/mortality`, date: asOf },
  crukNhlSurvival: { label: "Cancer Research UK: non-Hodgkin lymphoma survival", url: `${CRUK}/non-hodgkin-lymphoma/survival`, date: asOf },
  crukHl: { label: "Cancer Research UK: Hodgkin lymphoma statistics", url: `${CRUK}/hodgkin-lymphoma`, date: asOf },
  crukHlIncidence: { label: "Cancer Research UK: Hodgkin lymphoma incidence", url: `${CRUK}/hodgkin-lymphoma/incidence`, date: asOf },
  crukHlSurvival: { label: "Cancer Research UK: Hodgkin lymphoma survival", url: `${CRUK}/hodgkin-lymphoma/survival`, date: asOf },

  ng12: { label: "NICE NG12: suspected cancer, recognition and referral, recommendations organised by site of cancer. The haematological cancers are section 1.10, recommendations 1.10.1 to 1.10.9. Published 23 June 2015, last updated 15 April 2026", url: "https://www.nice.org.uk/guidance/ng12/chapter/Recommendations-organised-by-site-of-cancer", date: "2026-04-15" },
  ng52: { label: "NICE NG52: non-Hodgkin's lymphoma, diagnosis and management", url: "https://www.nice.org.uk/guidance/ng52", date: "2016-07-20" },
  ng52Rec: { label: "NICE NG52 recommendations, chapter 1", url: "https://www.nice.org.uk/guidance/ng52/chapter/Recommendations", date: "2016-07-20" },
  ng47: { label: "NICE NG47: haematological cancers, improving outcomes", url: "https://www.nice.org.uk/guidance/ng47", date: "2016-05-25" },
  ng47Rec: { label: "NICE NG47 recommendations, chapter 1 (the specialist integrated haematological malignancy diagnostic service, and the levels of multidisciplinary team)", url: "https://www.nice.org.uk/guidance/ng47/chapter/Recommendations", date: "2016-05-25" },
  niceLymphoma: { label: "NICE: all published guidance on lymphoma (blood and bone marrow cancers)", url: "https://www.nice.org.uk/guidance/conditions-and-diseases/cancer/blood-and-bone-marrow-cancers", date: asOf },

  cwt2023: { label: "NHS England: changes to cancer waiting times standards from 1 October 2023", url: "https://www.england.nhs.uk/long-read/changes-to-cancer-waiting-times-standards-from-1-october-2023/", date: "2023-10-01" },
  cwtStats: { label: "NHS England: cancer waiting times statistics", url: "https://www.england.nhs.uk/statistics/statistical-work-areas/cancer-waiting-times/" },
  cwtJuly2026: { label: "NHS England: cancer waiting times monthly time series, July 2026 (provisional), sheet 'System Level Performance'. The lymphoma and suspected haematological rows were read from the published cells, not from the commentary", url: "https://www.england.nhs.uk/statistics/wp-content/uploads/sites/2/2026/09/July-2026-Monthly-Time-Series-Provisional.xlsx", date: "2026-09-10" },
  cwtSept2026: { label: "NHS England: cancer waiting times monthly time series, September 2026 (provisional), sheet 'System Level Performance', published 12 November 2026", url: "https://www.england.nhs.uk/statistics/wp-content/uploads/sites/2/2026/11/September-2026-Monthly-Time-Series-Provisional.xlsx", date: "2026-11-12" },
  cwtNational: { label: "NHS England: cancer waiting times statistical release, July 2026 (provisional, provider based), published 10 September 2026", url: "https://www.england.nhs.uk/statistics/wp-content/uploads/sites/2/2026/09/Cancer-Waiting-Times-Statistical-Release-July-2026-Provider-based-Provisional.pdf", date: "2026-09-10" },
  cwtTimeSeries: { label: "NHS England: cancer waiting times national time series October 2009 to July 2026 (provisional); the operational standards are stated in the sheet itself, including '80% from Q1 2026/27' for the 28-day standard", url: "https://www.england.nhs.uk/statistics/wp-content/uploads/sites/2/2026/09/CWT-CRS-National-Time-Series-Oct-2009-Jul-2026-Provisional.xlsx", date: "2026-09-10" },
  phsCwt: { label: "Public Health Scotland: cancer waiting times, 1 April to 30 June 2026", url: "https://publichealthscotland.scot/publications/cancer-waiting-times/cancer-waiting-times-1-april-to-30-june-2026/", date: "2026-09-29" },
  phsCwtTable: { label: "Public Health Scotland: cancer waiting times, Table 1, compliance to standard (lymphoma is one of the ten cancer types Scotland reports by name)", url: "https://publichealthscotland.scot/media/40508/2026-09-29-cwt-table-1-compliance-to-standard.xlsx", date: "2026-09-29" },
  walesNhsPerf: { label: "Welsh Government: NHS activity and performance summary, July and August 2026", url: "https://www.gov.wales/nhs-activity-and-performance-summary-july-and-august-2026-html", date: "2026-09-17" },
  statsWales: { label: "StatsWales: cancer waiting times, patients starting treatment and patients informed they do not have cancer, June 2019 onwards. The finest haematology grain Wales publishes is 'Haematological (excluding acute leukaemia)'", url: "https://stats.gov.wales/en-GB/394da9f2-b879-4994-94de-577d8f863247", date: "2026-09-17" },
  niCwtQ1: { label: "Department of Health (Northern Ireland): cancer waiting time statistics, April to June 2026", url: "https://www.health-ni.gov.uk/publications/northern-ireland-waiting-time-statistics-cancer-waiting-times-april-june-2026", date: "2026-10-01" },
  niCwtWorkbook: { label: "Department of Health (Northern Ireland): cancer waiting times workbook, quarter ending June 2026. Table 5 gives monthly 62-day counts by tumour site: 16 people with haematological cancers started treatment in the quarter, 9 of them within 62 days. The 20-patient threshold in its notes applies to the 95th percentile wait", url: "https://www.health-ni.gov.uk/sites/default/files/2026-09/hs-niwts-cwt-q1-26-27.xlsx", date: "2026-10-01" },
  cartSpec2026: { label: "NHS England: Chimeric Antigen Receptor T Cell (CAR-T) therapy service specification, number 2101, published 14 April 2026. The specification itself names no providers", url: "https://www.england.nhs.uk/wp-content/uploads/2026/04/cart-service-specification-2026-1.pdf", date: "2026-04-14" },
  cartGuidance: { label: "NHS England: commissioning guidance to support the implementation of the CAR-T therapy service specification (all indications, all ages), 12 November 2025 version 3, Appendix 1: the 21 named providers", url: "https://www.england.nhs.uk/wp-content/uploads/2026/04/cart-service-specification-commissioning-guidance-v1.0-1.pdf", date: "2026-04-14" },
  cartBriefing: { label: "NHS England: CAR-T service specification briefing note, which says there are now 23 CAR-T centres, a third count that does not match the other two", url: "https://www.england.nhs.uk/wp-content/uploads/2026/04/cart-service-specification-briefing-note.pdf", date: "2026-04-14" },
  cartEngagement: { label: "NHS England: CAR-T service specification engagement report, which names the National CAR-T Clinical Panels for acute lymphoblastic leukaemia and lymphoma and the paediatric panel", url: "https://www.england.nhs.uk/wp-content/uploads/2026/04/cart-services-specification-engagement-report.pdf", date: "2026-04-14" },
  cartNhse: { label: "NHS England: CAR-T therapy. The old Cancer Drugs Fund page at /cancer/cdf/car-t-therapy/ is retired and the current page is under specialised commissioning", url: "https://www.england.nhs.uk/commissioning/spec-services/advanced-therapy-medicinal-products/car-t-therapy/", date: asOf },
  cartGlasgow: { label: "NHS Greater Glasgow and Clyde, Haemopoietic Stem Cell Transplantation Services: CAR-T cells patient information sheet, which names the BMT Unit at the Queen Elizabeth University Hospital as the treating centre", url: "https://www.rightdecisions.scot.nhs.uk/media/ioee4wam/car-t-patient-info-sheet.pdf", date: "2025-05-14" },
  phsCart: { label: "Public Health Scotland, Cancer Medicines Outcomes Programme: chimeric antigen receptor therapy (CAR-T) report, official statistics in development", url: "https://publichealthscotland.scot/publications/cancer-medicines-outcomes-programme-cmop-phs-clinical-reports/cancer-medicines-outcomes-programme-phs-cmop-phs-chimeric-antigen-receptor-therapy-car-t-report/", date: "2026-04-06" },
  phsCartPdf: { label: "Public Health Scotland: CAR-T official statistics in development report (full PDF), page 36, on the age split between the Scottish adult service and referral to England", url: "https://publichealthscotland.scot/media/32946/car-t-official-statistics-in-development-report-final.pdf", date: "2025-05-27" },
  nssGlasgow: { label: "NHS National Services Scotland: the adult allogeneic stem cell transplantation service is provided by NHS Greater Glasgow and Clyde at the Queen Elizabeth University Hospital", url: "https://www.nss.nhs.scot/specialist-healthcare/specialist-services/adult-allogeneic-stem-cell-transplantation-service/", date: asOf },
  whsscCart: { label: "NHS Wales Joint Commissioning Committee: specialised services policy position PP185, chimeric antigen receptor (CAR) T-cell therapy, April 2023, version 2.1", url: "https://jcc.nhs.wales/policies-resources/policies/cancer-and-blood/chimeric-antigen-receptor-t-cell-car-t-therapy-policy-position-statement-pp185-april-2023-pdf/", date: "2023-04" },
  niStrategy: { label: "Department of Health (Northern Ireland): a cancer strategy for Northern Ireland 2022 to 2032, page 56 on CAR-T and the travel burden", url: "https://www.health-ni.gov.uk/sites/default/files/publications/health/doh-cancer-strategy-march-2022.pdf", date: "2022-03-22" },
  niProgress: { label: "Department of Health (Northern Ireland): cancer strategy progress report, March 2022 to March 2026, page 32 on the planned Belfast CAR-T service", url: "https://www.health-ni.gov.uk/sites/default/files/2026-07/Cancer%20Strategy%20for%20Northern%20Ireland%20Progress%20Report%20March%202022%20-%20March%202026.pdf", date: "2026-07" },
  cdfList: { label: "NHS England: national Cancer Drugs Fund list", url: "https://www.england.nhs.uk/cancer/cdf/cancer-drugs-fund-list/" },
  testDirectory: { label: "NHS England: National Genomic Test Directory", url: "https://www.england.nhs.uk/publication/national-genomic-test-directories/" },
  haemOncDirectory: { label: "NHS England: National Genomic Test Directory for cancer, haematological oncology, version 1.1 (16 July 2026). Lymphoma sits in test packages TP377 Mature B Cell Neoplasms, TP58 Mature T Cell Neoplasms and TP62 Clonality Testing", url: "https://www.england.nhs.uk/wp-content/uploads/2018/08/haematological-oncology-national-genomic-test-directory-version-1.1.xlsx", date: "2026-07-16" },
  haemOncEligibility: { label: "NHS England: National Genomic Test Directory haematological oncology eligibility criteria, version 1.1", url: "https://www.england.nhs.uk/wp-content/uploads/2018/08/haematological-oncology-eligibility-criteria-version-1.1.pdf", date: "2026-07-16" },
  glhList: { label: "NHS England: genomic laboratory hubs. The test directory tells patients to ask their local hub about the testing available in their area", url: "https://www.england.nhs.uk/genomics/genomic-laboratory-hubs/", date: asOf },
  lymphomaActionCart: { label: "Lymphoma Action: CAR T-cell therapy, including the requirement to stay near the treating hospital and to have someone stay with you", url: "https://lymphoma-action.org.uk/information-and-support/lymphoma-treatment/car-t-cell-therapy", date: asOf },
  isrctnFort: { label: "ISRCTN65687030: FoRT, a phase III multi-centre randomised controlled trial of low-dose palliative radiotherapy for follicular lymphoma", url: "https://www.isrctn.com/ISRCTN65687030", date: asOf },
  isrctnPetrea: { label: "ISRCTN86739591: PETReA, phase III evaluation of PET-guided, response-adapted therapy in patients with previously untreated, high tumour burden follicular lymphoma", url: "https://www.isrctn.com/ISRCTN86739591", date: asOf },
  isrctnPetreaPlus: { label: "ISRCTN80351925: PETReA Plus, a prospective observational study of treatment and outcomes for patients with newly diagnosed follicular lymphoma", url: "https://www.isrctn.com/ISRCTN80351925", date: asOf },
  isrctnSearch: { label: "ISRCTN11668189: SEARCH, screening for early detection of second cancers after radiotherapy and chemotherapy for Hodgkin lymphoma, inside the NHS national lung cancer screening programme", url: "https://www.isrctn.com/ISRCTN11668189", date: asOf },
  isrctnPrizm: { label: "ISRCTN90634455: PRiZM+, a phase II platform study of zanubrutinib monotherapy and combination therapy for relapsed and refractory primary central nervous system lymphoma", url: "https://www.isrctn.com/ISRCTN90634455", date: asOf },
  isrctnMicroCart: { label: "ISRCTN89448306: Micro-CART, investigating molecular microbiology and infectious disease in blood cancer patients following CD19 CAR-T therapy", url: "https://www.isrctn.com/ISRCTN89448306", date: asOf },
  isrctnRemodlb: { label: "ISRCTN51837425: REMoDL-B, a randomised evaluation of molecular guided therapy for diffuse large B-cell lymphoma with bortezomib, sponsored by University Hospital Southampton NHS Foundation Trust", url: "https://www.isrctn.com/ISRCTN51837425", date: asOf },
  isrctnBrevity: { label: "ISRCTN77650947: BREVITY, brentuximab vedotin using a response adapted design in patients with Hodgkin lymphoma unsuitable for chemotherapy because of age, frailty or co-morbidity", url: "https://www.isrctn.com/ISRCTN77650947", date: asOf },
  isrctnDtp3: { label: "ISRCTN13777452: DTP3, treating multiple myeloma and diffuse large B-cell lymphoma by targeting the NF-kappa-B pathway with the first-in-class GADD45-beta/MKK7 inhibitor DTP3", url: "https://www.isrctn.com/ISRCTN13777452", date: asOf },
  isrctnNvg222: { label: "ISRCTN14974342: a Cancer Research UK phase I/IIa first-in-human trial of NVG-222, an autoregulating half-life extended bispecific ROR1-directed CD3 T-cell engager, in haematological malignancies", url: "https://www.isrctn.com/ISRCTN14974342", date: asOf },
  nihrRadar: { label: "NIHR Be Part of Research: Brentuximab Vedotin in Early Stage Hodgkin Lymphoma (the RADAR trial), listed as recruiting in 27 UK cities", url: "https://bepartofresearch.nihr.ac.uk/", date: "2026-07-06" },
  nihrSearch: { label: "NIHR Be Part of Research: 695 studies match 'lymphoma', of which 95 carry the status Recruiting", url: "https://bepartofresearch.nihr.ac.uk/results/search-results?query=lymphoma", date: asOf },

  awttcHow: { label: "All Wales Therapeutics and Toxicology Centre: how medicines are approved for use in NHS Wales. NICE guidance applies in England and Wales, and health boards and the NHS Wales Joint Commissioning Committee are usually expected to make a NICE-recommended medicine available within 60 days of final draft guidance", url: "https://awttc.nhs.wales/accessing-medicines/how-medicines-are-approved-for-use-in-nhs-wales/", date: asOf },
  awttcRecs: { label: "All Wales Therapeutics and Toxicology Centre: medicine recommendations (the search returns its results in the browser and gave a script nothing)", url: "https://awttc.nhs.wales/accessing-medicines/medicine-recommendations/", date: asOf },
  smcSearch: { label: "Scottish Medicines Consortium: medicines advice, lymphoma", url: "https://www.scottishmedicines.org.uk/medicines-advice/?keywords=lymphoma", date: asOf },

  lymphomaAction: { label: "Lymphoma Action: the UK's only charity dedicated to lymphoma, registered charity 1068395 (England and Wales) and SC045850 (Scotland)", url: "https://lymphoma-action.org.uk/about-us", date: asOf },
  lymphomaActionHelpline: { label: "Lymphoma Action: freephone helpline 0808 808 5555, live chat and email", url: "https://lymphoma-action.org.uk/information-and-support/support-you/helpline-services", date: asOf },
  bloodCancerUk: { label: "Blood Cancer UK: registered charity 216032 (England and Wales) and SC037529 (Scotland)", url: "https://bloodcancer.org.uk/about-us/", date: asOf },
  anthonyNolan: { label: "Anthony Nolan: registered charity 803716 and SC038827, registered company 2379280, registered address Royal Free Hospital, Pond Street, Hampstead", url: "https://www.anthonynolan.org/about-us", date: asOf },
  macmillan: { label: "Macmillan Cancer Support", url: "https://www.macmillan.org.uk/" },
  macSupportLine: { label: "Macmillan Support Line: free on 0808 808 00 00, seven days a week 8am to 8pm; money advisers Monday to Friday 8am to 6pm", url: "https://www.macmillan.org.uk/cancer-information-and-support/get-help/macmillan-support-line", date: asOf },
  macGrants: { label: "Macmillan Grants: the page states that Macmillan's grant service is no longer nationally available, and describes a local trial focused on the highest areas of deprivation across the UK", url: "https://www.macmillan.org.uk/cancer-information-and-support/get-help/financial-help/macmillan-grants", date: asOf },
  maggiesApproach: { label: "Maggie's: our approach. All support is free, with no appointment or referral and no time limit", url: "https://www.maggies.org/about-us/approach/", date: asOf },
  maggies: { label: "Maggie's centres: 30 centres listed across the UK on 17 November 2026, open Monday to Friday 9am to 5pm", url: "https://www.maggies.org/our-centres/", date: asOf },
  medex: { label: "NHS Business Services Authority: medical exemption certificates (five years for cancer, the effects of cancer or its treatment)", url: "https://www.nhsbsa.nhs.uk/help-nhs-prescription-costs/medical-exemption-certificates", date: asOf },
  htcs: { label: "NHS: Healthcare Travel Costs Scheme", url: "https://www.nhs.uk/nhs-services/help-with-health-costs/healthcare-travel-costs-scheme-htcs/" },
  pip: { label: "GOV.UK: Personal Independence Payment", url: "https://www.gov.uk/pip" },
  govukEol: { label: "GOV.UK: get benefits if you are nearing the end of life (the Special Rules)", url: "https://www.gov.uk/benefits-end-of-life", date: asOf },
  nhsInformRx: { label: "NHS inform: prescription charges and exemptions (prescriptions in Scotland are free)", url: "https://www.nhsinform.scot/care-support-and-rights/nhs-services/pharmacy/prescription-charges-and-exemptions/", date: "2026-01-07" },
  govWalesRx: { label: "Welsh Government: free prescriptions", url: "https://www.gov.wales/free-prescriptions", date: "2020-09-18" },
  nidirectRx: { label: "nidirect: help with health costs (all prescriptions dispensed in Northern Ireland are free of charge)", url: "https://www.nidirect.gov.uk/articles/help-health-costs", date: asOf },
} satisfies Record<string, UkSource>;

// ======================= THE APPRAISALS =======================
/**
 * Every NICE technology appraisal on a lymphoma medicine, read at its recommendation chapter on 1 October 2026.
 * `ta` is the reference, `date` the publication date printed on the page, `decision` the wording of 1.1 reduced to
 * a sentence a reader can act on. `cdf` is set only where recommendation 1.1 itself says "within the Cancer Drugs
 * Fund". The superseded and terminated appraisals are kept because a reader who was treated under one needs to
 * know what happened to it.
 */
const ta = (ref: string, date: string, decision: string, cdf?: boolean): UkDecision => ({ body: "NICE", ref, date, decision, url: nice(ref), ...(cdf ? { cdf: true } : {}) });
const smcAdvice = (ref: string, date: string, decision: string, slug: string): UkDecision => ({ body: "SMC", ref, date, decision, url: smc(slug) });
/**
 * Advice published before the Scottish Medicines Consortium moved to its SMC#### identifiers still carries a
 * legacy number of the form 1138/16. It is quoted inside the decision text rather than in `ref`, which the tests
 * hold to the modern form.
 */
const smcLegacy = (date: string, decision: string, slug: string): UkDecision => ({ body: "SMC", date, decision, url: smc(slug) });

const W_FOLLOWS = "NICE guidance applies in England and Wales. Health boards and the NHS Wales Joint Commissioning Committee are usually expected to make a NICE-recommended medicine available within 60 days of final draft guidance; no separate All Wales Medicines Strategy Group appraisal of this medicine in this indication could be found.";
const NI_FOLLOWS = "Northern Ireland reviews NICE technology appraisals through the Department of Health and normally endorses them for health and social care trusts; no Northern Ireland decision specific to this medicine could be found.";
const W_NO = "NICE guidance applies in England and Wales, so this medicine is not routinely funded in Wales either. Access would need an individual patient funding request.";
const NI_NO = "Not routinely funded, on the same NICE guidance. Access would need an individual funding request to the trust.";

const funding: UkFundingRow[] = [
  // ---------- Diffuse large B-cell and high-grade B-cell lymphoma ----------
  {
    line: "DLBCL, first line",
    treatment: "Polatuzumab vedotin with rituximab, cyclophosphamide, doxorubicin and prednisolone (Pola-R-CHP)",
    refs: ["polatuzumab-vedotin", "rituximab"],
    england: ta("TA874", "2023-03-01", "Recommended for untreated diffuse large B-cell lymphoma in adults with an International Prognostic Index score of 2 to 5, if the company provides it under the commercial arrangement."),
    scotland: smcAdvice("SMC2525", "2023-06-12", "Accepted for restricted use: with R-CHP for previously untreated DLBCL, restricted to an International Prognostic Index score of 2 to 5.", "polatuzumab-vedotin-polivy-full-smc2525"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "The two nations drew the same line in the same place. People with an IPI of 0 or 1 get R-CHOP, which has no appraisal of its own: NICE withdrew TA65, its 2003 appraisal of rituximab in aggressive non-Hodgkin's lymphoma, saying it was no longer relevant to clinical practice because rituximab is now routinely used outside its licensed indication.",
  },
  {
    line: "DLBCL, second line, autologous transplant suitable",
    treatment: "Axicabtagene ciloleucel, or lisocabtagene maraleucel, instead of salvage chemotherapy and transplant",
    refs: ["axicabtagene-ciloleucel", "lisocabtagene-maraleucel"],
    england: ta("TA895", "2023-06-07", "Axicabtagene ciloleucel recommended for use within the Cancer Drugs Fund for DLBCL relapsing within 12 months of, or refractory to, first-line chemoimmunotherapy when an autologous stem cell transplant is suitable, under the managed access agreement.", true),
    scotland: smcAdvice("SMC2695", "2024-11-11", "Accepted for DLBCL and high-grade B-cell lymphoma relapsing within 12 months of, or refractory to, first-line chemoimmunotherapy.", "axicabtagene-ciloleucel-yescarta-resub-smc2695"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Lisocabtagene maraleucel reached the same place by routine commissioning rather than through the Cancer Drugs Fund: NICE TA1048 (26 March 2025) recommends it outright for large B-cell lymphoma refractory to, or relapsing within 12 months of, first-line chemoimmunotherapy when a transplant would be suitable, naming DLBCL, high-grade B-cell lymphoma, primary mediastinal large B-cell lymphoma and grade 3B follicular lymphoma. The Scottish Medicines Consortium accepted it for the same four lymphomas on 9 November 2026 (SMC2909).",
  },
  {
    line: "DLBCL, second line, autologous transplant unsuitable",
    treatment: "Glofitamab with gemcitabine and oxaliplatin",
    refs: ["glofitamab"],
    england: ta("TA1113", "2025-12-03", "Can be used for relapsed or refractory DLBCL not otherwise specified in adults who have had 1 line of treatment only and are not eligible for an autologous stem cell transplant."),
    scotland: smcAdvice("SMC2846", "2026-07-13", "Accepted for restricted use with gemcitabine and oxaliplatin for relapsed or refractory DLBCL not otherwise specified in adults ineligible for an autologous stem cell transplant.", "glofitamab-columvi-full-smc2846"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "This is the clearest case on the page of NHS access running ahead of the United States label. The Food and Drug Administration's current label for glofitamab (Columvi, structured product label effective 25 June 2026) carries one lymphoma indication, as a single agent after two or more lines of systemic therapy, and that indication is an accelerated approval based on response rate. NICE and the SMC both fund the combination a line earlier.",
  },
  {
    line: "DLBCL, second line or later, transplant unsuitable",
    treatment: "Polatuzumab vedotin with bendamustine and rituximab",
    refs: ["polatuzumab-vedotin", "bendamustine", "rituximab"],
    england: ta("TA649", "2020-09-23", "Recommended, within its marketing authorisation, for relapsed or refractory DLBCL in adults who cannot have a haematopoietic stem cell transplant."),
    scotland: smcAdvice("SMC2524", "2023-07-10", "Accepted following a reassessment under the end of life and orphan equivalent medicine process, for relapsed or refractory DLBCL in adults who are not candidates for a haematopoietic stem cell transplant.", "polatuzumab-vedotin-polivy-reassessment-smc2524"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Routine commissioning in England, not the Cancer Drugs Fund: recommendation 1.1 says plainly that it is recommended within its marketing authorisation. Having had polatuzumab is now the gate for two of the third-line options below.",
  },
  {
    line: "DLBCL, third line and beyond: CAR-T",
    treatment: "Axicabtagene ciloleucel, or lisocabtagene maraleucel",
    refs: ["axicabtagene-ciloleucel", "lisocabtagene-maraleucel"],
    england: ta("TA872", "2023-02-28", "Axicabtagene ciloleucel recommended, within its marketing authorisation, for relapsed or refractory DLBCL or primary mediastinal large B-cell lymphoma after 2 or more systemic therapies. This appraisal reviewed the evidence collected under the Cancer Drugs Fund managed access agreement of TA559 and moved the treatment into routine commissioning."),
    scotland: smcAdvice("SMC2189", "2019-10-07", "Accepted for relapsed or refractory DLBCL and primary mediastinal large B-cell lymphoma after two or more lines of systemic therapy.", "axicabtagene-ciloleucel-yescarta-resubmission-smc2189"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Lisocabtagene maraleucel joined it at this line through NICE TA1159 (3 June 2026), which recommends it for relapsed or refractory DLBCL or primary mediastinal large B-cell lymphoma after 2 or more lines and tells teams to use the least expensive suitable option. Tisagenlecleucel left: TA567 (13 March 2019) had funded it through the Cancer Drugs Fund, and TA933 (terminated 29 November 2023) replaced that guidance because Novartis did not provide a complete evidence submission. People already on it could continue.",
  },
  {
    line: "DLBCL, third line and beyond: bispecific antibodies",
    treatment: "Glofitamab, or epcoritamab",
    refs: ["glofitamab", "epcoritamab"],
    england: ta("TA927", "2023-10-17", "Glofitamab recommended, within its marketing authorisation, for relapsed or refractory DLBCL in adults after 2 or more systemic treatments."),
    scotland: smcAdvice("SMC2614", "2024-06-10", "Accepted as monotherapy for relapsed or refractory DLBCL after two or more lines of systemic therapy.", "glofitamab-columvi-full-smc2614"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Epcoritamab sits beside it under NICE TA954 (6 March 2024), but with a sequencing condition glofitamab does not carry: it is recommended only if the person has already had polatuzumab vedotin, or polatuzumab is contraindicated or not tolerated. The Scottish Medicines Consortium accepted epcoritamab on the same day as glofitamab (SMC2632, 10 June 2024) without that condition.",
  },
  {
    line: "DLBCL and high-grade B-cell lymphoma, third line and beyond: antibody-drug conjugate",
    treatment: "Loncastuximab tesirine",
    refs: [],
    england: ta("TA947", "2024-01-31", "Recommended for relapsed or refractory DLBCL and high-grade B-cell lymphoma after 2 or more systemic treatments, only if the person has previously had polatuzumab vedotin, or polatuzumab is contraindicated or not tolerated."),
    scotland: smcAdvice("SMC2609", "2024-02-12", "Accepted for restricted use as monotherapy for relapsed or refractory DLBCL and high-grade B-cell lymphoma after two or more lines of systemic therapy.", "loncastuximab-tesirine-zynlonta-full-smc2609"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Loncastuximab tesirine has no drug record in this corpus yet, so this row carries no pills. The United States label (Zynlonta, effective 11 November 2026) has no prior-polatuzumab condition: it is an accelerated approval for large B-cell lymphoma after two or more lines, full stop. The NHS condition is a sequencing rule, not a licensing one.",
  },
  {
    line: "DLBCL, relapsed or refractory, transplant unsuitable: refused",
    treatment: "Tafasitamab with lenalidomide",
    refs: ["tafasitamab", "lenalidomide"],
    england: ta("TA883", "2023-05-03", "Not recommended, within its marketing authorisation, for relapsed or refractory DLBCL in adults who cannot have an autologous stem cell transplant."),
    scotland: smcAdvice("SMC2522", "2023-05-09", "Not recommended following a full submission under the end of life and orphan equivalent medicine process, for relapsed or refractory DLBCL in adults not eligible for an autologous stem cell transplant.", "tafasitamab-minjuvi-full-smc2522"),
    wales: W_NO,
    northernIreland: NI_NO,
    note: "Both UK bodies refused it within six days of each other, and the refusal has since widened: SMC2943 (8 June 2026) also said no to tafasitamab with lenalidomide and rituximab in relapsed or refractory follicular lymphoma, in the absence of a submission. In the United States the same drug holds an accelerated approval with lenalidomide in DLBCL and a full approval with lenalidomide and rituximab in follicular lymphoma (Monjuvi label, effective 23 June 2025). Neither is funded anywhere in the UK.",
  },
  {
    line: "Aggressive B-cell non-Hodgkin lymphoma, third or fourth line: guidance withdrawn",
    treatment: "Pixantrone monotherapy",
    refs: ["pixantrone"],
    england: ta("TA306", "2014-02-26", "Withdrawn. NICE recommended pixantrone in 2014 for multiply relapsed or refractory aggressive non-Hodgkin's B-cell lymphoma at third or fourth line after rituximab. The TA306 page now reads: 'This guidance has been withdrawn because pixantrone (Pixuvri) no longer has a marketing authorisation.'"),
    scotland: smcLegacy("2016-02-07", "Advice 1138/16: not recommended, in the absence of a submission from the holder of the marketing authorisation, as monotherapy for multiply relapsed or refractory aggressive non-Hodgkin B-cell lymphoma.", "pixantrone-pixuvri-nonsubmission-113816"),
    wales: "NICE has withdrawn TA306, so there is no current guidance for Welsh health boards to implement.",
    northernIreland: "NICE has withdrawn TA306, so there is no current guidance to endorse.",
    note: "For years this was a drug England funded and Scotland did not, because no company asked Scotland. That split has closed from the other side: NICE has withdrawn TA306 because pixantrone no longer has a marketing authorisation. The withdrawal notice was on the NICE page when it was read on 17 November 2026; an archived copy of 29 May 2026 still showed the recommendation, and NICE does not print the date it changed. The Scottish Medicines Consortium identifier on that page is a legacy number (1138/16) rather than the modern SMC-four-digit form.",
  },

  // ---------- Follicular lymphoma ----------
  {
    line: "Follicular lymphoma, first line",
    treatment: "Rituximab with chemotherapy, then rituximab maintenance",
    refs: ["rituximab"],
    england: ta("TA243", "2012-01-25", "Rituximab with CVP, CHOP, MCP, CHVPi or chlorambucil recommended for symptomatic stage 3 and 4 follicular lymphoma in previously untreated people. TA226 (22 June 2011) recommends rituximab maintenance after a response to first-line rituximab with chemotherapy."),
    scotland: smcLegacy("2014-07-07", "Advice 975/14: subcutaneous rituximab accepted for restricted use in non-Hodgkin's lymphoma, including previously untreated stage 3 to 4 follicular lymphoma with chemotherapy, maintenance after a response to induction, and CD20-positive DLBCL with CHOP.", "rituximab-subcutaneous-mabthera-fullsubmission-97514"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Two appraisals, fourteen and fifteen years old, still govern the commonest treatment for the second commonest lymphoma. TA110 (2006) was replaced by TA243. The SMC identifier shown is the legacy form (975/14).",
  },
  {
    line: "Follicular lymphoma, first line: the alternative antibody",
    treatment: "Obinutuzumab with chemotherapy, then obinutuzumab maintenance",
    refs: ["obinutuzumab"],
    england: ta("TA513", "2018-03-21", "Recommended for untreated advanced follicular lymphoma in adults, as induction with chemotherapy then maintenance alone, only if the Follicular Lymphoma International Prognostic Index score is 2 or more."),
    scotland: smcAdvice("SMC2015", "2018-09-10", "Not recommended, following a resubmission, for previously untreated advanced follicular lymphoma with chemotherapy followed by obinutuzumab maintenance.", "obinutuzumab-gazyvaro-resubmission-smc2015"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "A straightforward split: England and Wales fund first-line obinutuzumab for higher-risk follicular lymphoma, Scotland does not. A person in Glasgow with a FLIPI of 3 gets rituximab.",
  },
  {
    line: "Follicular lymphoma refractory to rituximab",
    treatment: "Obinutuzumab with bendamustine, then obinutuzumab maintenance",
    refs: ["obinutuzumab", "bendamustine"],
    england: ta("TA629", "2020-05-13", "Recommended, within its marketing authorisation, for follicular lymphoma that did not respond or progressed up to 6 months after rituximab or a rituximab-containing regimen."),
    scotland: smcLegacy("2017-03-13", "Advice 1219/17: obinutuzumab accepted, with bendamustine followed by obinutuzumab maintenance for follicular lymphoma that did not respond or progressed during or up to six months after rituximab or a rituximab-containing regimen.", "obinutuzumab-gazyvaro-fullsubmission-121917"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "TA629 replaced TA472 (30 August 2017) after data collected in the Cancer Drugs Fund. Here Scotland got there first, in 2017. The SMC identifier shown is the legacy form (1219/17).",
  },
  {
    line: "Follicular lymphoma, previously treated: the chemotherapy-free option",
    treatment: "Lenalidomide with rituximab",
    refs: ["lenalidomide", "rituximab"],
    england: ta("TA627", "2020-04-07", "Recommended, within its marketing authorisation, for previously treated follicular lymphoma (grade 1 to 3A) in adults."),
    scotland: smcAdvice("SMC2281", "2020-10-12", "Accepted with rituximab for previously treated follicular lymphoma (grade 1 to 3a).", "lenalidomide-revlimid-full-smc2281"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "NICE's reasoning names what the drug is for: lenalidomide is the first approved targeted treatment for follicular lymphoma that is not an anti-CD20 antibody, and it is taken by mouth.",
  },
  {
    line: "Follicular lymphoma after 2 or more lines",
    treatment: "Epcoritamab",
    refs: ["epcoritamab"],
    england: ta("TA1139", "2026-03-11", "Can be used for relapsed or refractory follicular lymphoma in adults after 2 or more lines of systemic treatment, only if it is stopped after 3 years of treatment or earlier on progression."),
    scotland: smcAdvice("SMC2881", "2026-09-07", "Accepted as monotherapy for relapsed or refractory follicular lymphoma after two or more lines of systemic therapy.", "epcoritamab-tepkinly-full-smc2881"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "A stopping rule, not a licence condition: the three-year cap is NICE's, written into recommendation 1.1. Epcoritamab with lenalidomide and rituximab in follicular lymphoma is a separate question, still under assessment in Scotland as SMC2980.",
  },
  {
    line: "Follicular lymphoma after 2 or more lines: the refusals",
    treatment: "Mosunetuzumab, axicabtagene ciloleucel and tisagenlecleucel",
    refs: ["mosunetuzumab", "axicabtagene-ciloleucel", "tisagenlecleucel"],
    england: ta("TA892", "2023-05-31", "Mosunetuzumab is not recommended, within its marketing authorisation, for relapsed or refractory follicular lymphoma in adults who have had 2 or more systemic therapies."),
    scotland: smcAdvice("SMC2542", "2023-09-11", "Not recommended as monotherapy for relapsed or refractory follicular lymphoma after at least two prior systemic therapies.", "mosunetuzumab-lunsumio-full-smc2542"),
    wales: W_NO,
    northernIreland: NI_NO,
    note: "Three refusals in one line of treatment. Axicabtagene ciloleucel for follicular lymphoma after 3 or more systemic treatments, which is its United Kingdom licence, was refused by NICE in TA894 (7 June 2023), and the SMC did not recommend it in SMC2646 (15 January 2024) because the company made no submission. Tisagenlecleucel never reached a decision: NICE TA842 was terminated on 22 November 2022 because Novartis did not provide an evidence submission, and SMC2566 said no on 16 January 2023. NICE TA1186 was terminated on 20 August 2026 for the same reason, this time for lisocabtagene maraleucel. Mosunetuzumab and axicabtagene ciloleucel both hold accelerated approvals in the United States for relapsed or refractory follicular lymphoma after two or more lines of systemic therapy (Lunsumio label effective 29 June 2026, Yescarta label effective 6 August 2026).",
  },
  {
    line: "Follicular lymphoma refractory to 2 prior lines: the opposite split",
    treatment: "Idelalisib",
    refs: ["idelalisib"],
    england: ta("TA604", "2019-10-02", "Not recommended, within its marketing authorisation, for follicular lymphoma that has not responded to 2 prior lines of treatment in adults."),
    scotland: smcLegacy("2015-05-11", "Advice 1039/15: accepted as monotherapy for follicular lymphoma refractory to two prior lines of treatment.", "idelalisib-zydelig-fullsubmission-103915"),
    wales: W_NO,
    northernIreland: NI_NO,
    note: "The mirror image of the obinutuzumab row: Scotland accepted idelalisib in 2015 and NICE refused it in 2019, having first terminated an earlier appraisal, TA328, in December 2014. Duvelisib, the other PI3K inhibitor, never got a decision at all: NICE TA717 was terminated on 21 July 2021 because Secura Bio did not submit. The SMC identifier shown is the legacy form (1039/15).",
  },

  // ---------- Mantle cell lymphoma ----------
  {
    line: "Mantle cell lymphoma, untreated, transplant suitable",
    treatment: "Ibrutinib with R-CHOP alternating with R-DHAP or R-DHAOx, then ibrutinib maintenance",
    refs: ["ibrutinib", "rituximab"],
    england: ta("TA1193", "2026-09-23", "Can be used, within its marketing authorisation, for untreated mantle cell lymphoma in adults when an autologous stem cell transplant is suitable."),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "The newest appraisal on this page, published a week before it was written. The Scottish Medicines Consortium had not published: SMC2950 was listed as a full submission with no publication date.",
  },
  {
    line: "Mantle cell lymphoma, untreated, transplant unsuitable",
    treatment: "Acalabrutinib with bendamustine and rituximab; or bortezomib with R-CAP",
    refs: ["acalabrutinib", "bendamustine", "rituximab", "bortezomib"],
    england: ta("TA1184", "2026-08-19", "Acalabrutinib plus bendamustine and rituximab can be used, within its marketing authorisation, for untreated mantle cell lymphoma in adults who are not eligible for an autologous stem cell transplant."),
    scotland: smcLegacy("2015-09-07", "Advice 1075/15: bortezomib accepted with rituximab, cyclophosphamide, doxorubicin and prednisone for previously untreated mantle cell lymphoma in adults unsuitable for haematopoietic stem cell transplantation.", "bortezomib-velcade-fullsubmission-107515"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Bortezomib has held this ground since NICE TA370 (16 December 2015) and SMC advice of September 2015. Acalabrutinib arrived eleven years later. The Scottish submission for acalabrutinib in this indication, SMC2929, is listed for a committee meeting on 12 January 2027 with a publication due date of 8 February 2027. The SMC identifier shown for bortezomib is the legacy form (1075/15).",
  },
  {
    line: "Mantle cell lymphoma, relapsed after 1 line",
    treatment: "Zanubrutinib, or ibrutinib",
    refs: ["zanubrutinib", "ibrutinib"],
    england: ta("TA1081", "2025-07-10", "Zanubrutinib can be used for relapsed or refractory mantle cell lymphoma in adults who have had 1 line of treatment only, and teams should use the least expensive of the suitable treatments, which includes ibrutinib."),
    scotland: smcAdvice("SMC2819", "2025-08-11", "Accepted through an abbreviated submission as monotherapy for mantle cell lymphoma in adults who have received at least one prior therapy.", "zanubrutinib-brukinsa-abbreviated-smc2819"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Ibrutinib has been funded here since NICE TA502 (31 January 2018), which restricted it to people who have had only 1 previous line of therapy; the SMC accepted it for relapsed or refractory mantle cell lymphoma in August 2016 without that restriction. NICE now treats the two BTK inhibitors as interchangeable and tells teams to pick on price.",
  },
  {
    line: "Mantle cell lymphoma after a BTK inhibitor",
    treatment: "Brexucabtagene autoleucel",
    refs: ["brexucabtagene-autoleucel"],
    england: ta("TA677", "2021-02-24", "Recommended for use within the Cancer Drugs Fund for relapsed or refractory mantle cell lymphoma in adults who have previously had a Bruton's tyrosine kinase inhibitor, under the managed access agreement.", true),
    scotland: smcAdvice("SMC2351", "2021-08-09", "Interim acceptance for relapsed or refractory mantle cell lymphoma after two or more lines of systemic therapy including a Bruton's tyrosine kinase inhibitor.", "autologous-anti-cd19-transduced-cd3plus-cells-kte-x19-tecartus-full-smc2351"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Both decisions are conditional: England's through the Cancer Drugs Fund managed access agreement, Scotland's through the interim acceptance decision option. This is the only CAR-T with a NICE or SMC decision for mantle cell lymphoma on this page. In the United States lisocabtagene maraleucel is also licensed for relapsed or refractory mantle cell lymphoma after at least two lines including a BTK inhibitor (Breyanzi label, effective 20 February 2026).",
  },
  {
    line: "Mantle cell lymphoma after a BTK inhibitor: the gap",
    treatment: "Pirtobrutinib",
    refs: ["pirtobrutinib"],
    england: ta("TA1173", "2026-07-01", "There is no published NICE appraisal of pirtobrutinib in mantle cell lymphoma. Two evaluations are listed on NICE's site as in development (GID-TA10858, first committee meeting provisionally 11 May 2027) and awaiting development, both with no expected publication date. The reference quoted here, TA1173 of 1 July 2026, is NICE's only published pirtobrutinib appraisal and it is for chronic lymphocytic leukaemia after a BTK inhibitor, a different disease."),
    scotland: smcAdvice("SMC2897", "2026-01-19", "Not recommended, in the absence of a submission from the holder of the marketing authorisation, as monotherapy for relapsed or refractory mantle cell lymphoma previously treated with a Bruton's tyrosine kinase inhibitor.", "pirtobrutinib-jaypirca-non-sub-smc2897"),
    wales: "No All Wales Medicines Strategy Group decision could be found, and with no NICE appraisal there is nothing for Welsh health boards to implement.",
    northernIreland: "No decision could be found.",
    note: "A person whose mantle cell lymphoma has come back after a covalent BTK inhibitor and who cannot have CAR-T has a drug licensed for exactly that situation in the United States and no route to it on the NHS. The Food and Drug Administration label for pirtobrutinib (Jaypirca, effective 2 October 2026) carries an accelerated approval for relapsed or refractory mantle cell lymphoma after at least two lines of systemic therapy including a BTK inhibitor. Acalabrutinib monotherapy in the same setting is in the same position: NICE lists it as awaiting development (GID-TA11470) with no published appraisal. Lenalidomide never got one either, NICE TA774 having been terminated on 9 March 2022 because Celgene did not submit evidence.",
  },

  // ---------- Marginal zone lymphoma and Waldenstrom macroglobulinaemia ----------
  {
    line: "Marginal zone lymphoma after anti-CD20 treatment",
    treatment: "Zanubrutinib",
    refs: ["zanubrutinib"],
    england: ta("TA1001", "2024-09-04", "Recommended, within its marketing authorisation, for marginal zone lymphoma in adults who have had at least 1 anti-CD20-based treatment."),
    scotland: smcAdvice("SMC2684", "2024-12-09", "Accepted following a full submission under the orphan medicine process, as monotherapy for marginal zone lymphoma in adults who have received at least one prior anti-CD20-based therapy.", "zanubrutinib-brukinsa-full-smc2684"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "A targeted option for marginal zone lymphoma funded across the UK; NICE's committee acknowledged the limited treatment options for relapsed or refractory disease and a high unmet need. Gastric MALT lymphoma, the commonest marginal zone lymphoma, is usually treated first by eradicating Helicobacter pylori with antibiotics, which no technology appraisal covers.",
  },
  {
    line: "Waldenstrom macroglobulinaemia after at least 1 treatment",
    treatment: "Zanubrutinib, or ibrutinib",
    refs: ["zanubrutinib", "ibrutinib"],
    england: ta("TA833", "2022-10-19", "Zanubrutinib recommended for Waldenstrom's macroglobulinaemia in adults who have had at least 1 treatment, only if bendamustine plus rituximab is also suitable."),
    scotland: smcAdvice("SMC2528", "2022-11-07", "Accepted following a resubmission, as monotherapy for Waldenstrom's macroglobulinaemia in adults who have received at least one prior therapy, or first line in people unsuitable for chemo-immunotherapy.", "zanubrutinib-brukinsa-resub-smc2528"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Ibrutinib is the sharper split. NICE TA795 (8 June 2022) does not recommend ibrutinib for Waldenstrom's macroglobulinaemia after at least one previous therapy, replacing TA491 (2017), which had funded it through the Cancer Drugs Fund; people whose Cancer Drugs Fund funding ended were to be funded by the company. The SMC accepted it for restricted use in December 2021 (SMC2387) and still does. Ibrutinib with rituximab never got an appraisal: NICE TA608 was terminated on 30 October 2019 because Janssen did not provide an evidence submission.",
  },

  // ---------- Hodgkin lymphoma ----------
  {
    line: "Hodgkin lymphoma, untreated stage 3 or 4",
    treatment: "Brentuximab vedotin with doxorubicin, vinblastine and dacarbazine (A-AVD)",
    refs: ["brentuximab-vedotin"],
    england: ta("TA1059", "2025-05-07", "Recommended, within its marketing authorisation, for untreated stage 3 or 4 CD30-positive Hodgkin lymphoma in adults, with doxorubicin, dacarbazine and vinblastine."),
    scotland: smcAdvice("SMC2762", "2025-08-11", "Accepted for adults with previously untreated CD30-positive stage 3 or 4 Hodgkin lymphoma, with doxorubicin, vinblastine and dacarbazine.", "brentuximab-vedotin-adcetris-full-smc2762"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "TA594 had been terminated in August 2019 for this indication and TA1059 replaced it six years later. Brentuximab vedotin in the BrECADD regimen, a different combination for untreated stage 2B with risk factors and stage 3 or 4 disease, was refused by the SMC on 11 May 2026 (SMC2925) in the absence of a submission; NICE lists it as in development (GID-TA11516), with publication expected on 6 May 2027.",
  },
  {
    line: "Hodgkin lymphoma, relapsed or refractory: brentuximab vedotin",
    treatment: "Brentuximab vedotin monotherapy",
    refs: ["brentuximab-vedotin"],
    england: ta("TA524", "2018-06-13", "Recommended for CD30-positive Hodgkin lymphoma in adults with relapsed or refractory disease, only if they have already had an autologous stem cell transplant, or have already had at least 2 previous therapies when transplant or multi-agent chemotherapy are not suitable."),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "TA524 replaced TA446 (28 June 2017). In Scotland the same two relapsed or refractory groups have been covered since 13 October 2014 by legacy advice 845/12, accepted for restricted use, which also covers relapsed or refractory systemic anaplastic large cell lymphoma. NICE has never appraised brentuximab vedotin as consolidation after an autologous transplant for people at high risk of relapse, which is a licensed indication in the United States (Adcetris label, effective 11 November 2025), and which the SMC did not recommend on 7 May 2018 (SMC2085) because the company made no submission; nor has it appraised the paediatric first-line indication the same label carries for children aged 2 and over.",
  },
  {
    line: "Hodgkin lymphoma, relapsed or refractory: checkpoint inhibitors",
    treatment: "Nivolumab, or pembrolizumab",
    refs: ["nivolumab", "pembrolizumab"],
    england: ta("TA462", "2017-07-26", "Nivolumab recommended, within its marketing authorisation, for relapsed or refractory classical Hodgkin lymphoma in adults after an autologous stem cell transplant and treatment with brentuximab vedotin."),
    scotland: smcLegacy("2017-07-10", "Advice 1240/17: nivolumab accepted for relapsed or refractory classical Hodgkin lymphoma in adults after an autologous stem cell transplant and brentuximab vedotin.", "nivolumab-opdivo-fullsubmission-124017"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Pembrolizumab took three appraisals to settle. TA540 (3 September 2018) refused it for people who had had a transplant and brentuximab vedotin. TA772 (23 February 2022) recommended it from the age of 3 for people who have not had brentuximab vedotin. TA967 (1 May 2024) then recommended it for people aged 3 and over who have had at least 2 previous treatments, cannot have a transplant and have already had brentuximab vedotin, with a two-year stopping rule, and replaced TA540. The SMC accepted pembrolizumab for restricted use in March 2018 (legacy identifier 1296/18) and again as SMC2380 on 8 November 2021. The SMC identifier shown for nivolumab is the legacy form (1240/17).",
  },

  // ---------- T-cell lymphomas ----------
  {
    line: "Systemic anaplastic large cell lymphoma, untreated",
    treatment: "Brentuximab vedotin with cyclophosphamide, doxorubicin and prednisone (A-CHP)",
    refs: ["brentuximab-vedotin"],
    england: ta("TA641", "2020-08-12", "Recommended, within its marketing authorisation, for untreated systemic anaplastic large cell lymphoma in adults, with cyclophosphamide, doxorubicin and prednisone."),
    scotland: smcAdvice("SMC2310", "2021-01-18", "Accepted with cyclophosphamide, doxorubicin and prednisone for adults with previously untreated systemic anaplastic large cell lymphoma.", "brentuximab-vedotin-adcetris-full-smc2310"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "The NHS funds this combination only for systemic anaplastic large cell lymphoma. The United States label covers untreated systemic ALCL or other CD30-expressing peripheral T-cell lymphomas, including angioimmunoblastic T-cell lymphoma: a person in England with CD30-positive angioimmunoblastic T-cell lymphoma is outside the appraisal, and the Scottish advice (SMC2310, 18 January 2021) is likewise for systemic anaplastic large cell lymphoma only.",
  },
  {
    line: "Systemic anaplastic large cell lymphoma, relapsed or refractory",
    treatment: "Brentuximab vedotin monotherapy",
    refs: ["brentuximab-vedotin"],
    england: ta("TA478", "2017-10-04", "Recommended for relapsed or refractory systemic anaplastic large cell lymphoma in adults only if they have an Eastern Cooperative Oncology Group performance status of 0 or 1, with an instruction to make adjustments for physical, sensory or learning disabilities and communication difficulties."),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "One of the few appraisals in this corpus that writes a performance-status threshold into the recommendation itself, and then tells clinicians to adjust it for disability.",
  },
  {
    line: "CD30-positive cutaneous T-cell lymphoma after at least 1 systemic therapy",
    treatment: "Brentuximab vedotin",
    refs: ["brentuximab-vedotin"],
    england: ta("TA577", "2019-04-24", "Recommended for CD30-positive cutaneous T-cell lymphoma after at least 1 systemic therapy in adults, only if they have mycosis fungoides stage 2B or over, primary cutaneous anaplastic large cell lymphoma, or Sezary syndrome."),
    scotland: smcAdvice("SMC2229", "2020-01-13", "Accepted for restricted use for CD30-positive cutaneous T-cell lymphoma in adults after at least one prior systemic therapy.", "brentuximab-adcetris-full-smc2229"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "The cutaneous appraisal is TA577, not TA524: TA524 is the Hodgkin one, and the two are easy to confuse because both are brentuximab vedotin in CD30-positive disease.",
  },
  {
    line: "Mycosis fungoides and Sezary syndrome, previously treated",
    treatment: "Mogamulizumab",
    refs: ["mogamulizumab"],
    england: ta("TA754", "2021-12-15", "Recommended, within its marketing authorisation, for Sezary syndrome in adults who have had at least 1 systemic treatment, and for mycosis fungoides only if the disease is stage 2B or above and the person has had at least 2 systemic treatments."),
    scotland: smcAdvice("SMC2336", "2021-06-07", "Accepted for restricted use for mycosis fungoides or Sezary syndrome in adults who have received at least one prior systemic therapy.", "mogamulizumab-poteligeo-full-smc2336"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "Two different bars for the two diseases in England: one previous systemic treatment for Sezary syndrome, two and stage 2B for mycosis fungoides. Scotland set one bar for both.",
  },
  {
    line: "Early-stage mycosis fungoides",
    treatment: "Chlormethine gel",
    refs: ["mechlorethamine"],
    england: ta("TA720", "2021-08-18", "Recommended for early-stage (1A, 1B and 2A) mycosis fungoides-type cutaneous T-cell lymphoma in adults."),
    scotland: smcAdvice("SMC2318", "2021-05-10", "Accepted for the topical treatment of mycosis fungoides-type cutaneous T-cell lymphoma in adults.", "chlormethine-hydrochloride-ledaga-full-smc2318"),
    wales: W_FOLLOWS,
    northernIreland: NI_FOLLOWS,
    note: "A skin gel rather than a drip: the only appraisal on this page for a treatment a person applies at home. The drug record here is mechlorethamine, the other name for chlormethine.",
  },
];

export const sources = S;
export const pathwayAsOf = asOf;

// ======================= INSTITUTIONS (the UK lymphoma charities) =======================
type I = Omit<InstitutionInput, "kind" | "asOf">;
const inst = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
const lymphomaCancers = ["non-hodgkin-lymphoma", "hodgkin-lymphoma", "dlbcl", "follicular-lymphoma", "mantle-cell-lymphoma", "marginal-zone-lymphoma", "cutaneous-t-cell-lymphoma", "burkitt-lymphoma", "primary-cns-lymphoma", "peripheral-t-cell-lymphoma", "waldenstrom"];

const institutions: InstitutionInput[] = [
  inst({
    id: "lymphoma-action", name: "Lymphoma Action", aka: ["Lymphoma Association", "Lymphoma Action (registered charity 1068395 and SC045850)"],
    city: "Aylesbury", country: "GB", lat: 51.816, lng: -0.813, institutionType: "consortium", website: "https://lymphoma-action.org.uk/",
    tldr: "The United Kingdom's only charity dedicated to lymphoma: a freephone helpline, support groups, a buddy scheme, a lymphoma trials database and a seat at the table when NICE and the Scottish Medicines Consortium appraise a lymphoma medicine.",
    summary: "Lymphoma Action is a registered charity in England and Wales (1068395) and in Scotland (SC045850) and describes itself as the UK's only charity dedicated to lymphoma, the most common blood cancer. It runs a freephone helpline on 0808 808 5555 with live chat and email, support groups and a buddy scheme, a Preparing for Treatment Service and Live your Life workshops for people on active monitoring or finishing treatment, and Lymphoma TrialsLink, a lymphoma clinical trial database and information service. For professionals it runs an education and training programme and an interactive map of specialist cutaneous T-cell lymphoma centres in the UK. Its advocacy work includes submitting the patient perspective to health technology assessments of lymphoma medicines.",
    programs: ["Freephone helpline 0808 808 5555, live chat and email", "Support groups and the buddy scheme", "Lymphoma TrialsLink: a UK lymphoma trial database", "Preparing for Treatment Service", "Live your Life workshops", "Find a CTCL treatment centre map", "Education and training for healthcare professionals"],
    cancers: lymphomaCancers, tags: ["charity", "uk", "lymphoma", "patient-support"],
    links: [{ label: "Lymphoma Action", url: "https://lymphoma-action.org.uk/" }, { label: "About us", url: "https://lymphoma-action.org.uk/about-us" }, { label: "Helpline", url: "https://lymphoma-action.org.uk/information-and-support/support-you/helpline-services" }, { label: "Find a CTCL treatment centre", url: "https://lymphoma-action.org.uk/healthcare-professionals/find-ctcl-treatment-centre" }],
  }),
  inst({
    id: "blood-cancer-uk", name: "Blood Cancer UK", aka: ["Bloodwise", "Leukaemia and Lymphoma Research", "Leukaemia Research Fund"],
    city: "London", country: "GB", lat: 51.526, lng: -0.109, institutionType: "consortium", website: "https://bloodcancer.org.uk/",
    tldr: "The UK's blood cancer research charity and support line, covering lymphoma alongside leukaemia and myeloma.",
    summary: "Blood Cancer UK is a registered charity in England and Wales (216032) and in Scotland (SC037529). It funds blood cancer research and runs an information and support service covering every blood cancer, including the lymphomas. It was previously called Bloodwise and, before that, Leukaemia and Lymphoma Research.",
    programs: ["Blood cancer research funding", "Support line and online information", "Campaigning on blood cancer care"],
    cancers: [...lymphomaCancers, "aml", "cll", "all-leukemia", "multiple-myeloma"], tags: ["charity", "uk", "blood-cancer"],
    links: [{ label: "Blood Cancer UK", url: "https://bloodcancer.org.uk/" }, { label: "About us", url: "https://bloodcancer.org.uk/about-us/" }],
  }),
  inst({
    id: "anthony-nolan", name: "Anthony Nolan", aka: ["Anthony Nolan Trust", "Anthony Nolan Bone Marrow Trust"],
    city: "London", country: "GB", lat: 51.553, lng: -0.165, institutionType: "consortium", website: "https://www.anthonynolan.org/",
    tldr: "The UK stem cell register, founded in 1974, and the charity behind the clinical nurse specialists who look after transplant patients in NHS centres.",
    summary: "Anthony Nolan is a registered charity (803716 in England and Wales, SC038827 in Scotland) and a registered company (2379280), with its registered address at the Royal Free Hospital in Hampstead. It runs the UK stem cell register that matches unrelated donors to people who need an allogeneic transplant, funds Anthony Nolan clinical nurse specialists placed in NHS transplant centres, runs cell therapy and laboratory services, and hosts a patients and families forum. For people with lymphoma it matters at the point where an allogeneic transplant becomes the option after CAR-T or chemotherapy has failed.",
    programs: ["The UK stem cell register", "Anthony Nolan clinical nurse specialists in NHS transplant centres", "Cell therapy and laboratory services", "Patients and families forum", "Research into transplant outcomes"],
    cancers: [...lymphomaCancers, "aml", "all-leukemia", "cll"], tags: ["charity", "uk", "transplant", "stem-cell"],
    links: [{ label: "Anthony Nolan", url: "https://www.anthonynolan.org/" }, { label: "About us", url: "https://www.anthonynolan.org/about-us" }],
  }),
];

const collections: CollectionInput[] = [];
const entities: EntityInput[] = [...institutions, ...collections];

export const lymphomaUkPathway: UkPathway = siteContentData<UkPathway>("uk-pathway/non-hodgkin-lymphoma");

const spike: Spike = {
  cancerId: "non-hodgkin-lymphoma",
  entities,
  patch: {
    institutions: ["lymphoma-action", "blood-cancer-uk", "anthony-nolan"],
    links: [
      { label: "NICE NG12: suspected cancer, haematological cancers (1.10.1 to 1.10.9)", url: S.ng12.url },
      { label: "NICE NG52: non-Hodgkin's lymphoma, diagnosis and management", url: S.ng52.url },
      { label: "NICE NG47: haematological cancers, improving outcomes", url: S.ng47.url },
      { label: "Lymphoma Action: the UK lymphoma charity", url: "https://lymphoma-action.org.uk/" },
      { label: "Cancer Research UK: non-Hodgkin lymphoma statistics", url: S.crukNhl.url },
    ],
  },
};

export default spike;
