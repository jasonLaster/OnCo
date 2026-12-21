import { siteContentData } from "@/lib/convex-site";
import type { CancerGeography, GeoSource } from "@/lib/cancer-geography";
import type { Spike } from "./index";

/**
 * LYMPHOMA: THE GEOGRAPHY LAYER. Facts checked 1 October 2026 against the pages cited on each row.
 *
 * Lymphoma's map is not one map. The country rates here are for non-Hodgkin lymphoma as GLOBOCAN reports it,
 * ICD-10 C82 to C86 and C88, one site covering sixty-odd diseases, read from the IARC Cancer Today factsheet API
 * and written to public/globocan/sites/34-non-hodgkin-lymphoma-by-sex.json. Read as a whole, the incidence map
 * mostly tracks how well a country registers cancer: in GLOBOCAN 2024 the highest recorded rates are in Israel,
 * Australia, Canada, Portugal and Austria. The honest signal is the ratio of mortality to incidence, which is two
 * to three times higher in east Africa than in western Europe and North America. (Moved from GLOBOCAN 2022 to 2024
 * on 3 November 2026; the 2022 claim that no high-income country was in the mortality top fifteen was already
 * untrue of Brunei, and in 2024 six are.)
 *
 * Underneath the single site sit the subtypes whose geography is real rather than an artefact of counting:
 * endemic Burkitt lymphoma in the malaria belt, extranodal NK/T-cell lymphoma in east Asia and Latin America,
 * adult T-cell leukaemia/lymphoma where HTLV-1 is endemic, gastric MALT lymphoma where Helicobacter pylori is
 * common, and HIV-associated lymphoma where antiretroviral coverage is thin. Those are the regions below.
 *
 * Five things would make this page confidently wrong, and none of them is done here. Countries are not ranked by
 * Hodgkin lymphoma incidence, because half the GLOBOCAN top ten are modelled from mortality and the ranking
 * reshuffles between vintages. Relative survival, net survival and GBD estimates are never mixed in one
 * comparison. No DLBCL or adult Hodgkin survival figure is attributed to CONCORD-3, which reports neither: it
 * bundles every lymphoid malignancy, including myeloma and chronic lymphocytic leukaemia, into one number. The
 * t(11;18) translocation is not described as a reason to skip Helicobacter eradication, because both landmark
 * papers found translocation-positive responders. And a high-income five-year cure rate is never set against an
 * African one-year survival figure as though they were the same endpoint.
 *
 * The spike adds no entities: the map and the cards render from `lymphomaGeography`, registered in
 * src/lib/cancer-geography.ts.
 */
const asOf = "2026-10-01";

const epmc = (label: string, pmid: string, date: string): GeoSource => ({ label, url: `https://europepmc.org/article/MED/${pmid}`, date });

// ======================= SOURCES =======================
const S = {
  gco: { label: "IARC Global Cancer Observatory, Cancer Today: GLOBOCAN estimates for non-Hodgkin lymphoma (C82-86, C88) and Hodgkin lymphoma (C81)", url: "https://gco.iarc.who.int/today", date: asOf },
  gcoApi: { label: "IARC Cancer Today API v3, GLOBOCAN 2024 factsheet endpoint, one request per population; incidence rows are type 0 and mortality rows type 1, and the 186 country rows in this file were read from it", url: "https://gco-api.iarc.fr/api/globocan/v3/2024/meta/populations/all/", date: "2026-11-03" },
  gco2024Nhl: { label: "IARC Global Cancer Observatory: GLOBOCAN 2024 non-Hodgkin lymphoma fact sheet (562,793 cases, ASR 5.4; 234,903 deaths, ASR 2.1)", url: "https://gco.iarc.who.int/media/globocan/factsheets/cancers/34-non-hodgkin-lymphoma-fact-sheet.pdf", date: "2026-07-08" },
  gco2024Hl: { label: "IARC Global Cancer Observatory: GLOBOCAN 2024 Hodgkin lymphoma fact sheet (84,495 cases, ASR 0.96; 19,515 deaths, ASR 0.19)", url: "https://gco.iarc.who.int/media/globocan/factsheets/cancers/33-hodgkin-lymphoma-fact-sheet.pdf", date: "2026-07-08" },

  // Burkitt lymphoma and malaria
  burkitt1958: epmc("Burkitt D, A sarcoma involving the jaws in African children, British Journal of Surgery 1958. The citation is verified; Europe PMC carries no abstract and nothing is quoted from it here", "13628987", "1958"),
  burkitt1962: epmc("Burkitt D, Determining the climatic limitations of a children's cancer common in Africa, BMJ 1962", "14017064", "1962"),
  cookMozaffari: epmc("Cook-Mozaffari P, Newton R, Beral V and Burkitt DP, The geographical distribution of Kaposi's sarcoma and of lymphomas in Africa before the AIDS epidemic, British Journal of Cancer 1998", "9836488", "1998"),
  rochford: epmc("Rochford R and Mbulaiteye SM, The complex interplay of malaria and EBV in Burkitt lymphoma, Cancers 2026", "42449688", "2026"),
  moormann: epmc("Moormann AM, Bailey JA and Rochford R, Burkitt Lymphoma, Current Topics in Microbiology and Immunology 2025", "41128782", "2025"),
  bednets: epmc("Schmit N, Kaur J and Aglago EK, Mosquito bed net use and Burkitt lymphoma incidence in sub-Saharan Africa: a systematic review and meta-analysis, JAMA Network Open 2024", "38635267", "2024"),
  ogwang: epmc("Ogwang MD, Bhatia K, Biggar RJ and Mbulaiteye SM, Incidence and geographic distribution of endemic Burkitt lymphoma in northern Uganda revisited, International Journal of Cancer 2008", "18767045", "2008"),
  mozambique: epmc("O'Callaghan-Gordo C et al, Incidence of endemic Burkitt lymphoma in three regions of Mozambique, American Journal of Tropical Medicine and Hygiene 2016", "27799648", "2016"),
  png: epmc("Lavu E et al, Burkitt lymphoma in Papua New Guinea, 40 years on, Annals of Tropical Paediatrics 2005. The newest Papua New Guinea figures that could be found", "16156984", "2005"),
  seerBurkitt: epmc("Mburu W, Devesa SS, Check D, Shiels MS and Mbulaiteye SM, Incidence of Burkitt lymphoma in the United States during 2000 to 2019, International Journal of Cancer 2023", "37278097", "2023"),
  saBurkitt: epmc("Metekoua C et al, Patterns of incident Burkitt lymphoma during the HIV epidemic among the Black African and White population in South Africa, British Journal of Cancer 2025", "39809970", "2025"),
  cameroon: epmc("Hesseling PB et al, Burkitt lymphoma: the effect of age, sex and delay to diagnosis on treatment completion and outcome of treatment in 934 patients in Cameroon, PLoS One 2024", "38466670", "2024"),
  tanzaniaBl: epmc("Nkya H et al, Childhood Burkitt lymphoma: treatment outcomes, survival, and mortality predictors at two tertiary hospitals in Tanzania, BMC Pediatrics 2026", "42265661", "2026"),
  rituximabEa: epmc("Mawalla WF et al, Rituximab for children with EBV-positive Burkitt lymphoma in East Africa, Blood Advances 2025", "39983056", "2025"),
  burkittHic: epmc("Lap CJ and Dunleavy K, Novel molecular insights and evolution of less toxic therapeutic strategies in Burkitt lymphoma, Cancers 2025", "41154426", "2025"),
  tlsIndia: epmc("Nirmal G et al, Resource-adapted strategies in the management of paediatric Burkitt lymphoma in a low- and middle-income country setting and outcomes: an Indian centre experience, British Journal of Haematology 2025", "40260587", "2025"),
  childhoodSubtypes: epmc("Wang M et al, Global incidence of childhood cancer by subtype in 2022: a population-based registry study, EClinicalMedicine 2025", "41146926", "2025"),

  // Extranodal NK/T-cell lymphoma
  vose: epmc("Vose J, Armitage J and Weisenburger D, International peripheral T-cell and natural killer/T-cell lymphoma study: pathology findings and clinical outcomes, Journal of Clinical Oncology 2008", "18626005", "2008"),
  au: epmc("Au WY et al, Clinical differences between nasal and extranasal natural killer/T-cell lymphoma: a study of 136 cases from the International Peripheral T-Cell Lymphoma Project, Blood 2009", "19029440", "2009"),
  perry: epmc("Perry AM et al, Non-Hodgkin lymphoma in the developing world: review of 4,539 cases from the International Non-Hodgkin Lymphoma Classification Project, Haematologica 2016", "27354024", "2016"),
  sunChina: epmc("Sun J et al, Distribution of lymphoid neoplasms in China: analysis of 4,638 cases according to the World Health Organization classification, American Journal of Clinical Pathology 2012", "22912361", "2012"),
  taiwanTrend: epmc("Yeh SA et al, Trends in the incidence of the Epstein-Barr virus-associated malignancies extranodal NK/T-cell lymphoma and nasopharyngeal carcinoma in Taiwan, PLoS One 2024", "39739673", "2024"),
  zhaoSeer: epmc("Zhao Y et al, Incidence, prognostic factors, and treatment impact on survival in natural killer/T-cell lymphoma: a population-based study in the United States, JMIR Formative Research 2025", "40373215", "2025"),
  haverkos: epmc("Haverkos BM et al, Extranodal NK/T-cell lymphoma, nasal type: an update on epidemiology, clinical presentation and natural history in North American and European cases, Current Hematologic Malignancy Reports 2016", "27778143", "2016"),
  ebvFraction: epmc("Hirabayashi M, Georges D, Combes JD and Clifford GM, Attributable fraction of Epstein-Barr virus in subtypes of lymphoma: a systematic review and global meta-analysis, International Journal of Cancer 2026", "41947331", "2026"),
  ebvGeographic: epmc("Briercheck EL et al, Geographic EBV variants confound disease-specific variant interpretation and predict variable immune therapy responses, Blood Advances 2024", "38815238", "2024"),
  malpicaPtcl: epmc("Malpica L et al, Epidemiology, clinical features, and outcomes of peripheral T-cell lymphoma in Latin America: an international, retrospective, cohort study, Lancet Haematology 2025", "40056928", "2025"),
  montesMojarro: epmc("Montes-Mojarro IA et al, Mutational profile and EBV strains of extranodal NK/T-cell lymphoma, nasal type, in Latin America, Modern Pathology 2020", "31822801", "2020"),
  rialCyted: epmc("Chabay P et al, Lymphotropic viruses EBV, KSHV and HTLV in Latin America: epidemiology and associated malignancies, a literature-based study by the RIAL-CYTED, Cancers 2020", "32759793", "2020"),
  smile: epmc("Yamaguchi M et al, Phase II study of SMILE chemotherapy for newly diagnosed stage IV, relapsed or refractory extranodal natural killer/T-cell lymphoma, nasal type: the NK-Cell Tumor Study Group study, Journal of Clinical Oncology 2011", "21990393", "2011"),
  ddgp: epmc("Li X et al, DDGP versus SMILE in newly diagnosed advanced natural killer/T-cell lymphoma: a randomized controlled, multicenter, open-label study in China (42 patients)", "27060152", "2016"),
  pgemox: epmc("Wang JH et al, Analysis of the efficacy and safety of a combined gemcitabine, oxaliplatin and pegaspargase regimen for NK/T-cell lymphoma, Oncotarget 2016", "27072578", "2016"),
  clcgAsp: epmc("Zheng X et al, Association of improved overall survival with decreased distant metastasis following asparaginase-based chemotherapy and radiotherapy for intermediate- and high-risk early-stage extranodal nasal-type NK/T-cell lymphoma: a CLCG study, ESMO Open 2021", "34242966", "2021"),
  nkeaNext: epmc("Fujimoto A et al, Improved prognosis of advanced-stage extranodal NK/T-cell lymphoma: results of the NKEA-Next study, Leukemia 2025", "39962328", "2025"),
  whoEml: { label: "World Health Organization: the selection and use of essential medicines 2025, WHO Model List of Essential Medicines, 24th list. Asparaginase and pegaspargase are listed on the complementary list for acute lymphoblastic leukaemia only; the words NK/T and natural killer appear nowhere in the document", url: "https://iris.who.int/handle/10665/382243", date: "2025" },
  asparaginaseCost: epmc("Hughes TM et al, Forecasting asparaginase need and cost for childhood cancer using ACCESS FORxECAST, JCO Global Oncology 2025", "39883893", "2025"),
  denburg: epmc("Denburg AE et al, Defining essential childhood cancer medicines to inform prioritization and access: results from an international, cross-sectional survey, JCO Global Oncology 2022", "35749676", "2022"),

  // HTLV-1 and adult T-cell leukaemia/lymphoma
  gessain: epmc("Gessain A and Cassar O, Epidemiological aspects and world distribution of HTLV-1 infection, Frontiers in Microbiology 2012", "23162541", "2012"),
  noori: epmc("Noori B et al, Epidemiology and clinical outcomes of HTLV-1: a comprehensive narrative review of endemic and non-endemic regions, Canadian Journal of Infectious Diseases and Medical Microbiology 2026. A narrative review: its regional figures are its collation of other people's numbers, and are labelled as such here", "41737026", "2026"),
  iwanaga: epmc("Iwanaga M, Epidemiology of HTLV-1 infection and ATL in Japan: an update, Frontiers in Microbiology 2020", "32547527", "2020"),
  itoJapan: epmc("Ito S et al, Epidemiology of adult T-cell leukemia-lymphoma in Japan: an updated analysis, 2012 to 2013, Cancer Science 2021", "34355480", "2021"),
  itabashi: epmc("Itabashi K, Miyazawa T and Uchimaru K, How can we prevent mother-to-child transmission of HTLV-1?, International Journal of Molecular Sciences 2023", "37108125", "2023"),
  ogoyama: epmc("Ogoyama M et al, Decline in human T-cell leukemia virus type 1 pregnant carriers and emerging concerns about horizontal transmission: a nationwide survey in Japan, Journal of Obstetrics and Gynaecology Research 2025", "41267583", "2025"),
  rosadas: epmc("Rosadas C and Taylor GP, Current interventions to prevent HTLV-1 mother-to-child transmission and their effectiveness: a systematic review and meta-analysis, Microorganisms 2022", "36363819", "2022"),
  shimoyama: epmc("Shimoyama M, Diagnostic criteria and classification of clinical subtypes of adult T-cell leukaemia-lymphoma: a report from the Lymphoma Study Group (1984 to 1987), British Journal of Haematology 1991", "1751370", "1991"),
  katsuya: epmc("Katsuya H et al, Treatment and survival among 1,594 patients with ATL, Blood 2015", "26361794", "2015"),
  malpicaUs: epmc("Malpica L et al, Epidemiology, clinical features, and outcome of HTLV-1-related ATLL in an area of prevalence in the United States, Blood Advances 2018", "29545256", "2018"),
  valcarcel: epmc("Valcarcel B et al, Prevalence and survival outcomes of adult T-cell leukemia/lymphoma in Latin America: a multicenter cohort study and recommendations to improve diagnosis and outcomes, Cancer Epidemiology 2025", "40716284", "2025"),
  peruAtl: epmc("Garrido-Pinzas G et al, Epidemiology of adult T-cell leukemia/lymphoma in people living with HTLV-1: a 30-year study in Peru, PLOS Neglected Tropical Diseases 2026", "41729993", "2026"),
  frenchGuiana: epmc("Ramassamy JL et al, Adult T-cell leukemia/lymphoma in French Guiana 1990 to 2019: epidemiology, clinical features, and HTLV-1 genetic diversity in the two main ethnic populations, International Journal of Cancer 2026", "40985869", "2026"),
  centralAustralia: epmc("Talukder MR et al, High human T-cell leukemia virus type 1c proviral loads are associated with diabetes and chronic kidney disease: results of a cross-sectional community survey in Central Australia, Clinical Infectious Diseases 2023", "35903021", "2023"),
  iranHtlv: epmc("Mahdifar M et al, Immigrating and vicinity are not risk factors in the prevalence and transmission rate of human T-lymphotropic virus type 1: a survey in an endemic region of Iran and Afghan refugees, PLOS Global Public Health 2023", "36962855", "2023"),
  romania: epmc("Cassar O et al, Southern African origin of HTLV-1 in Romania, PLOS Neglected Tropical Diseases 2024. The abstract calls Romania the only genuine endemic region for HTLV-1 in Europe", "39106239", "2024"),
  ishidaMoga: epmc("Ishida T et al, Mogamulizumab for relapsed adult T-cell leukemia-lymphoma: updated follow-up analysis of phase I and II studies, Cancer Science 2017. Mogamulizumab was approved in Japan for relapsed or refractory ATL in 2012 and for peripheral and cutaneous T-cell lymphoma in 2014", "28776876", "2017"),
  mogaFda: { label: "DailyMed: POTELIGEO (mogamulizumab-kpkc) prescribing information. The United States indication is relapsed or refractory mycosis fungoides or Sezary syndrome after at least one prior systemic therapy; adult T-cell leukaemia/lymphoma, the disease the drug was developed for in Japan, is not a United States indication", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e53960ab-42a1-40d1-9c7d-eb013fe7f18f", date: asOf },

  // Helicobacter pylori and gastric MALT lymphoma
  hooi: epmc("Hooi JKY et al, Global prevalence of Helicobacter pylori infection: systematic review and meta-analysis, Gastroenterology 2017", "28456631", "2017"),
  liTrend: epmc("Li Y et al, Global prevalence of Helicobacter pylori infection between 1980 and 2022: a systematic review and meta-analysis, Lancet Gastroenterology and Hepatology 2023", "37086739", "2023"),
  wotherspoon: epmc("Wotherspoon AC et al, Regression of primary low-grade B-cell gastric lymphoma of mucosa-associated lymphoid tissue type after eradication of Helicobacter pylori, Lancet 1993", "8102719", "1993"),
  lemos: epmc("Lemos FFB et al, Effectiveness of Helicobacter pylori eradication in the treatment of early-stage gastric mucosa-associated lymphoid tissue lymphoma: an up-to-date meta-analysis, World Journal of Gastroenterology 2023", "37122607", "2023"),
  nakamura: epmc("Nakamura S et al, Long-term clinical outcome of gastric MALT lymphoma after eradication of Helicobacter pylori: a multicentre cohort follow-up study of 420 patients in Japan, Gut 2012", "21890816", "2012"),
  liu2001: epmc("Liu H et al, Resistance of t(11;18) positive gastric mucosa-associated lymphoid tissue lymphoma to Helicobacter pylori eradication therapy, Lancet 2001", "11197361", "2001"),
  liu2002: epmc("Liu H et al, T(11;18) is a marker for all stage gastric MALT lymphomas that will not respond to H. pylori eradication, Gastroenterology 2002", "11984515", "2002"),
  raderer: epmc("Raderer M, Kiesewetter B and Du MQ, Clinical relevance of molecular aspects in extranodal marginal zone lymphoma: a critical appraisal, Therapeutic Advances in Medical Oncology 2023. Antibiotic eradication is the recommended therapy of choice irrespective of genetic findings", "37389189", "2023"),
  doglioni: epmc("Doglioni C et al, High incidence of primary gastric lymphoma in northeastern Italy, Lancet 1992", "1347858", "1992"),
  capelle: epmc("Capelle LG et al, Gastric MALT lymphoma: epidemiology and high adenocarcinoma risk in a nation-wide study, European Journal of Cancer 2008", "18707866", "2008"),
  luminari: epmc("Luminari S et al, Decreasing incidence of gastric MALT lymphomas in the era of anti-Helicobacter pylori interventions: results from a population-based study on extranodal marginal zone lymphomas, Annals of Oncology 2010", "19850642", "2010"),

  // HIV-associated lymphoma
  hernandezRamirez: epmc("Hernandez-Ramirez RU et al, Cancer risk in HIV-infected people in the USA from 1996 to 2012: a population-based, registry-linkage study, Lancet HIV 2017", "28803888", "2017"),
  engels: epmc("Engels EA et al, Trends in cancer risk among people with AIDS in the United States 1980 to 2002, AIDS 2006", "16868446", "2006"),
  gopal: epmc("Gopal S et al, Temporal trends in presentation and survival for HIV-associated lymphoma in the antiretroviral therapy era, Journal of the National Cancer Institute 2013", "23892362", "2013"),
  fiveContinents: epmc("AIDS-defining Cancer Project Working Group of IeDEA and COHERE in EuroCoord, Non-Hodgkin lymphoma risk in adults living with HIV across five continents, AIDS 2018", "30234606", "2018"),
  malawiDlbcl: epmc("Kimani S et al, Safety and efficacy of rituximab in patients with diffuse large B-cell lymphoma in Malawi: a prospective, single-arm, non-randomised phase 1/2 clinical trial, Lancet Global Health 2021", "34022150", "2021"),
  pel: epmc("Volesky-Avellaneda KD et al, Primary effusion lymphoma in people with and without HIV infection in the United States, AIDS 2025", "39945621", "2025"),
  castlemanNhl: epmc("Oksenhendler E et al, High incidence of Kaposi sarcoma-associated herpesvirus-related non-Hodgkin lymphoma in patients with HIV infection and multicentric Castleman disease, Blood 2002", "11895764", "2002"),
  kshvAfrica: epmc("Dollard SC et al, Substantial regional differences in human herpesvirus 8 seroprevalence in sub-Saharan Africa, International Journal of Cancer 2010", "20143397", "2010"),
  kshvGap: epmc("Etta EM et al, Human herpesvirus 8 seroprevalence and genotypes in Africa: almost half the countries have no data at all", "30150604", "2018"),
  unaids: { label: "UNAIDS global HIV statistics fact sheet, 2025 data. The HTML fact sheet page carries no regional numbers; these were read from the PDF", url: "https://www.unaids.org/sites/default/files/2026-07/2026_UNAIDS_Global_HIV_Factsheet_en.pdf", date: "2026-07" },

  // Global burden and survival
  gbdNhl: epmc("Li T et al, The global, regional and national burden of non-Hodgkin lymphoma in 204 countries and territories and 811 subnational locations, 1990 to 2021, Annals of Hematology 2025", "40848052", "2025"),
  gbdSdi: epmc("Li D et al, Global, regional, and national burden of Hodgkin lymphoma, 1990 to 2021, and predictions for 2050: an analysis of the Global Burden of Disease Study 2021, Expert Review of Hematology 2025", "40917004", "2025"),
  gbdHl: epmc("Pu H, Zhang J and Song Y, Global burden of Hodgkin lymphoma, Annals of Hematology 2026", "41591457", "2026"),
  concord3: epmc("Allemani C et al, Global surveillance of trends in cancer survival 2000 to 2014 (CONCORD-3). Adults are analysed in two broad groups, lymphoid and myeloid malignancies, so the lymphoid figure bundles Hodgkin lymphoma, every non-Hodgkin subtype, myeloma and chronic lymphocytic leukaemia into one number", "29395269", "2018"),
  seerNhl: { label: "SEER Cancer Stat Facts: non-Hodgkin lymphoma", url: "https://seer.cancer.gov/statfacts/html/nhl.html", date: asOf },
  seerHl: { label: "SEER Cancer Stat Facts: Hodgkin lymphoma", url: "https://seer.cancer.gov/statfacts/html/hodg.html", date: asOf },
  ganjohoInc: { label: "National Cancer Center Japan, Cancer Information Service: cancer incidence from the national cancer registry, 2016 to 2023 (Excel). Japan publishes malignant lymphoma as one line, C81 to C85 and C96, with components by ICD code; it publishes no single non-Hodgkin lymphoma row", url: "https://ganjoho.jp/reg_stat/statistics/data/dl/excel/cancer_incidenceNCR(2016-2023)E.xlsx", date: "2026" },
  ganjohoMort: { label: "National Cancer Center Japan: cancer mortality 1958 to 2024 (Excel). Malignant lymphoma deaths are reported without a Hodgkin and non-Hodgkin split", url: "https://ganjoho.jp/reg_stat/statistics/data/dl/excel/cancer_mortality(1958-2024)E.xlsx", date: "2026" },
  korea: epmc("Park EH et al, Cancer statistics in Korea: incidence, mortality, survival and prevalence in 2023, Cancer Research and Treatment 2026", "41881851", "2026"),
  southAfrica: { label: "National Cancer Registry, National Institute for Communicable Diseases (South Africa): pathology-based cancer report 2024. The table's own title says these are cancers diagnosed histologically, so cases never reaching a laboratory are not counted", url: "https://www.nicd.ac.za/wp-content/uploads/2026/04/NCR_Pathology_2024_Report.pdf", date: "2026-04" },
} satisfies Record<string, GeoSource>;

export const lymphomaGeography: CancerGeography = siteContentData<CancerGeography>("cancer-geography/non-hodgkin-lymphoma");

const spike: Spike = { cancerId: "non-hodgkin-lymphoma", entities: [], patch: {} };

export default spike;
