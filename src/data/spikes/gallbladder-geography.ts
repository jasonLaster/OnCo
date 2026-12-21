import { siteContentData } from "@/lib/convex-site";
import type { CancerGeography, GeoSource } from "@/lib/cancer-geography";
import type { Spike } from "./index";

/**
 * GALLBLADDER CANCER: THE GEOGRAPHY LAYER. Facts checked 2026-09-24 against the pages cited on each row.
 *
 * Gallbladder cancer has the most uneven map of any common cancer: rare in western Europe and most of the United
 * States, common along the Ganges, in the Andes, in Pakistan, Nepal and Bangladesh, in Korea and Japan, among Native
 * American and Hispanic populations of the Americas and, historically, in central and eastern Europe. This file holds
 * the country rates by sex (GLOBOCAN 2022 when the layer was written; GLOBOCAN 2024 since 3 November 2026, read from the
 * IARC Cancer Today API and written to
 * public/globocan/sites/12-gallbladder-by-sex.json), the regions with the papers that describe them, Chile's GES
 * prophylactic cholecystectomy programme, India's registry figures, Japan's registry and guideline practice, and the
 * prevention evidence. Abstracts were read through Europe PMC; the Indian registry figures come from the NCRP report
 * chapters themselves; the Japanese figures from the National Cancer Center's statistics page. No figure is remembered.
 *
 * The spike adds no entities: the map and the cards render from `gallbladderGeography` (registered in
 * src/lib/cancer-geography.ts), and the patch and supplements tie the layer to records other files own.
 */
const asOf = "2026-09-24";
const GB = "gallbladder";

const doi = (label: string, d: string, date?: string): GeoSource => ({ label, url: `https://doi.org/${d}`, date });
const epmc = (label: string, pmid: string, date?: string): GeoSource => ({ label, url: `https://europepmc.org/article/MED/${pmid}`, date });

// ======================= SOURCES =======================
const S = {
  gco: { label: "IARC Global Cancer Observatory, Cancer Today: GLOBOCAN 2024 estimates (gallbladder, C23), read through the Cancer Today API", url: "https://gco.iarc.who.int/today", date: "2026-11-03" },
  gcoApi: { label: "IARC Cancer Today API v3, GLOBOCAN 2024 factsheet endpoint (one request per population, all sexes)", url: "https://gco-api.iarc.fr/api/globocan/v3/2024/meta/populations/all/", date: "2026-11-03" },
  randi: epmc("Randi, Franceschi and La Vecchia, Gallbladder cancer worldwide: geographical distribution and risk factors, Int J Cancer 2006", "16397865", "2006"),
  hundal: epmc("Hundal and Shaffer, Gallbladder cancer: epidemiology and outcome, Clin Epidemiol 2014", "24634588", "2014"),
  lazcano: epmc("Lazcano-Ponce et al, Epidemiology and molecular pathology of gallbladder cancer, CA Cancer J Clin 2001", "11760569", "2001"),
  roa: doi("Roa et al, Gallbladder cancer, Nature Reviews Disease Primers 2022", "10.1038/s41572-022-00398-y", "2022"),
  are2017: epmc("Are et al, Global epidemiological trends and variations in the burden of gallbladder cancer (GLOBOCAN 2012), J Surg Oncol 2017", "28138977", "2017"),
  vuthaluru: epmc("Vuthaluru et al, Global epidemiological trends and variations in the burden of gallbladder cancer (GLOBOCAN 2020), J Surg Oncol 2023", "37818916", "2023"),
  torre: epmc("Torre et al, Worldwide burden of and trends in mortality from gallbladder and other biliary tract cancers, Clin Gastroenterol Hepatol 2018", "28826679", "2018"),
  // India
  ncrpCh5: { label: "ICMR-NCDIR, Report of National Cancer Registry Programme 2020 (2012-2016), Chapter 5, Fig. 5.12: gall bladder (C23-C24), comparison of age-adjusted incidence rates of 28 PBCRs", url: "https://ncdirindia.org/All_Reports/Report_2020/resources/Chapter5ComparisonofcancerincidenceandpatternsofallPopulationBasedCancerRegistries.pdf", date: "2020" },
  ncrpCh13: { label: "ICMR-NCDIR, Report of National Cancer Registry Programme 2020 (2012-2016), Chapter 13: trends in cancer incidence (Delhi, Dibrugarh)", url: "https://ncdirindia.org/All_Reports/Report_2020/resources/Chapter13TrendsinCancerIncidence.pdf", date: "2020" },
  ncrpReport: { label: "ICMR-NCDIR, Report of National Cancer Registry Programme 2020: report page and chapter downloads", url: "https://ncdirindia.org/All_Reports/Report_2020/default.aspx", date: asOf },
  mathur: epmc("Mathur et al, Cancer Statistics, 2020: report from National Cancer Registry Programme, India, JCO Global Oncology 2020", "32673076", "2020"),
  shanker: epmc("Shanker et al, Cancer scenario in North-East India and need for an appropriate research agenda, Indian J Med Res 2021", "34782528", "2021"),
  dutta: epmc("Dutta et al, Epidemiology of gallbladder cancer in India, Chin Clin Oncol 2019", "31484488", "2019"),
  malhotraDelhi: epmc("Malhotra et al, Gallbladder cancer incidence in Delhi urban: a 25-year trend analysis, Indian J Cancer 2017", "30082556", "2017"),
  malhotra2024: epmc("Malhotra et al, Demographical and epidemiological contribution to cancer incidence in Delhi and its trends from 1991-2015, Asian Pac J Cancer Prev 2024", "38679980", "2024"),
  mhatreBirth: epmc("Mhatre et al, Place of birth and risk of gallbladder cancer in India, Indian J Cancer 2016", "28071634", "2016"),
  mhatreOil: epmc("Mhatre et al, Mustard oil consumption, cooking method, diet and gallbladder cancer risk in high- and low-risk regions of India, Int J Cancer 2020", "32142159", "2020"),
  mishra: epmc("Mishra et al, Risk factors for gallbladder cancer development in northern India: a gallstones-matched case-control study, Indian J Med Res 2021", "35532588", "2021"),
  thomasNe: epmc("Thomas et al, Gallbladder cancer risk factors in Northeast India: population attributable fractions with global evidence, J Clin Exp Hepatol 2026", "41684861", "2026"),
  saikia: epmc("Saikia et al, Trend analysis of gallbladder cancer for Dibrugarh district, Assam, 2003-2016, Indian J Surg Oncol 2022", "35782802", "2022"),
  // Chile, Bolivia and the Andes
  supersalud: { label: "Superintendencia de Salud (Chile): the GES problems of health, number 26, Colecistectomía preventiva del cáncer de vesícula en personas de 35 a 49 años", url: "https://www.supersalud.gob.cl/difusion/665/w3-propertyvalue-1962.html", date: asOf },
  samaniego: doi("Samaniego et al, Gallbladder cancer: is it time to modify the Explicit Health Guarantees (GES) programme?, Rev Med Chile 2024", "10.4067/s0034-98872024001001028", "2024"),
  mardones: doi("Mardones and Frenz, Changes in gallbladder cancer mortality and hospital discharges after the GES guarantee, Rev Med Chile 2019", "10.4067/s0034-98872019000700860", "2019"),
  cid: epmc("Cid et al, Gallbladder cancer mortality in Chile: has the government programme targeting young gallstone patients had an impact?, Am J Epidemiol 2024", "38576158", "2024"),
  boekstegers2023: epmc("Boekstegers et al, Development and internal validation of a multifactorial risk prediction model for gallbladder cancer in a high-incidence country, Int J Cancer 2023", "37260300", "2023"),
  boekstegers2025: epmc("Boekstegers et al, Gallbladder cancer and dysplasia in cholecystectomy specimens: a large study in high-incidence regions of South America, Clin Gastroenterol Hepatol 2025", "40015496", "2025"),
  izarzugaza: epmc("Izarzugaza et al, Burden of gallbladder cancer in Central and South America, Cancer Epidemiol 2016", "27678326", "2016"),
  mirandaFilho: epmc("Miranda-Filho et al, Gallbladder and extrahepatic bile duct cancers in the Americas: incidence and mortality patterns and trends, Int J Cancer 2020", "31922259", "2020"),
  strom: epmc("Strom et al, Risk factors for gallbladder cancer: an international collaborative case-control study (La Paz and Mexico City), Cancer 1995", "8625043", "1995"),
  bermejo: doi("Lorenzo Bermejo et al, Subtypes of Native American ancestry and leading causes of death: Mapuche ancestry-specific associations with gallbladder cancer risk in Chile, PLoS Genetics 2017", "10.1371/journal.pgen.1006756", "2017"),
  salazar: epmc("Salazar et al, Gallbladder cancer in South America: epidemiology and prevention, Chin Clin Oncol 2019", "31431040", "2019"),
  // Pakistan, Nepal, Bangladesh
  alvi: epmc("Alvi, Siddiqui and Zafar, Risk factors of gallbladder cancer in Karachi: a case-control study, World J Surg Oncol 2011", "22151791", "2011"),
  qureshi: epmc("Qureshi et al, The frequency and associated factors of typhoid carriage in patients undergoing cholecystectomy for gallbladder disease in Pakistan, PLoS Negl Trop Dis 2024", "38865361", "2024"),
  thakur: epmc("Thakur et al, Risk factors of gallbladder cancer in Nepal: a case-control study, PLoS One 2025", "39841771", "2025"),
  tamrakar: epmc("Tamrakar et al, Risk factors for gallbladder cancer in Nepal: a case-control study, Asian Pac J Cancer Prev 2016", "27509990", "2016"),
  // Korea and Japan
  wi: epmc("Wi et al, Trends in gallbladder cancer incidence and survival in Korea (Korea Central Cancer Registry, 1999-2013), Cancer Res Treat 2018", "29370591", "2018"),
  kang2025: epmc("Kang et al, Incidence, mortality and survival of gallbladder, extrahepatic bile duct and pancreatic cancers in Korea: a population-based study from 1999 to 2022, Ann Hepatobiliary Pancreat Surg 2025", "40717397", "2025"),
  parkKorea: epmc("Park et al, Cancer statistics in Korea: incidence, mortality, survival and prevalence in 2022, Cancer Res Treat 2025", "40083085", "2025"),
  ganjoho: { label: "National Cancer Center Japan, Cancer Information Service: gallbladder and bile duct cancer statistics (胆のう・胆管), national cancer registry 2023 and vital statistics 2024", url: "https://ganjoho.jp/reg_stat/statistics/stat/cancer/9_gallbladder.html", date: asOf },
  makiuchi: epmc("Makiuchi and Sobue, Descriptive epidemiology of biliary tract cancer incidence and geographic variation in Japan (national cancer registry 2016-2017), Eur J Cancer Prev 2023", "35485392", "2023"),
  ishihara: epmc("Ishihara et al, Biliary tract cancer registry in Japan from 2008 to 2013, J Hepatobiliary Pancreat Sci 2016", "26699688", "2016"),
  kayahara: epmc("Kayahara and Nagakawa, Recent trends of gallbladder cancer in Japan: an analysis of 4,770 patients, Cancer 2007", "17594719", "2007"),
  nagino: epmc("Nagino et al, Clinical practice guidelines for the management of biliary tract cancers 2019: the 3rd English edition (Japanese Society of Hepato-Biliary-Pancreatic Surgery), J Hepatobiliary Pancreat Sci 2021", "33259690", "2021"),
  // The Americas
  henley: epmc("Henley et al, Gallbladder cancer incidence and mortality, United States 1999-2011, Cancer Epidemiol Biomarkers Prev 2015", "26070529", "2015"),
  lemrow: epmc("Lemrow et al, Gallbladder cancer incidence among American Indians and Alaska Natives, US, 1999-2004, Cancer 2008", "18720382", "2008"),
  kosuru: epmc("Kosuru et al, Persistently higher ratio of gallbladder cancer incidence in Native American people than in non-Hispanic Whites: selected United States regions, 1962-2021, J Racial Ethn Health Disparities 2026", "42024224", "2026"),
  nemunaitis: epmc("Nemunaitis et al, Gallbladder cancer: review of a rare orphan gastrointestinal cancer with a focus on populations of New Mexico, BMC Cancer 2018", "29914418", "2018"),
  abboud: epmc("Abboud et al, Racial and ethnic disparities in gallbladder cancer: a two-decade analysis of incidence and mortality rates in the US, Cancer Medicine 2024", "38963040", "2024"),
  // Europe
  levi: epmc("Levi et al, The recent decline in gallbladder cancer mortality in Europe, Eur J Cancer Prev 2003", "12883377", "2003"),
  // Prevention
  diehl: epmc("Diehl, Gallstone size and the risk of gallbladder cancer, JAMA 1983", "6632129", "1983"),
  moerman: epmc("Moerman et al, Gallstone size and the risk of gallbladder cancer (Dutch case-control study), Scand J Gastroenterol 1993", "8322023", "1993"),
  sheth: epmc("Sheth, Bedford and Chopra, Primary gallbladder cancer: recognition of risk factors and the role of prophylactic cholecystectomy, Am J Gastroenterol 2000", "10894571", "2000"),
  nagaraja: doi("Nagaraja and Eslick, Systematic review with meta-analysis: the relationship between chronic Salmonella typhi carrier status and gall-bladder cancer, Aliment Pharmacol Ther 2014", "10.1111/apt.12655", "2014"),
  koshiolTyphi: doi("Koshiol et al, Salmonella enterica serovar Typhi and gallbladder cancer: a case-control study and meta-analysis, Cancer Medicine 2016", "10.1002/cam4.915", "2016"),
  koshiolAflatoxin: epmc("Koshiol et al, Association of aflatoxin and gallbladder cancer (Shanghai case-control study), Gastroenterology 2017", "28428144", "2017"),
  nogueira: epmc("Nogueira et al, Association of aflatoxin with gallbladder cancer in Chile, JAMA 2015 (research letter; no abstract indexed)", "26010638", "2015"),
  koshiolAflatoxinChina: doi("Koshiol et al, Association of aflatoxin with gallbladder cancer in a case-control study nested within a Chinese cohort, Int J Cancer 2024", "10.1002/ijc.34755", "2024"),
} satisfies Record<string, GeoSource>;

// ======================= THE LAYER =======================
export const gallbladderGeography: CancerGeography = siteContentData<CancerGeography>("cancer-geography/gallbladder");

// ======================= SPIKE =======================
const spike: Spike = {
  cancerId: GB,
  entities: [],
  // The three Chilean evaluations cite each other; the prevention terms gain the geography sources; the Indian trials
  // and the NCRP record gain their place on the map.
  supplements: [
    { id: "paper-samaniego-chile-ges-programme-evaluation-rev-med-chile-2024", related: ["paper-mardones-frenz-chile-ges-mortality-rev-med-chile-2019", "paper-cid-chile-programme-gallbladder-cancer-mortality-am-j-epidemiol-2024"], links: [{ label: "Superintendencia de Salud: GES problem 26, preventive cholecystectomy at 35 to 49", url: S.supersalud.url }] },
    { id: "paper-mardones-frenz-chile-ges-mortality-rev-med-chile-2019", related: ["paper-samaniego-chile-ges-programme-evaluation-rev-med-chile-2024"] },
    { id: "prophylactic-cholecystectomy", links: [{ label: "Superintendencia de Salud: GES problem 26, preventive cholecystectomy at 35 to 49", url: S.supersalud.url }, { label: S.boekstegers2023.label, url: S.boekstegers2023.url }, { label: S.diehl.label, url: S.diehl.url }] },
    { id: "salmonella-typhi-gallbladder-cancer", links: [{ label: S.qureshi.label, url: S.qureshi.url }, { label: S.strom.label, url: S.strom.url }] },
    { id: "icmr-ncrp", cancers: [GB], links: [{ label: S.ncrpCh5.label, url: S.ncrpCh5.url }] },
    { id: "polcagb", tags: ["india"] },
    { id: "neogb", tags: ["india"] },
    { id: "rugb", tags: ["india"] },
  ],
  patch: {
    links: [
      { label: "IARC Cancer Today: GLOBOCAN 2024 (gallbladder, C23) by country and sex", url: S.gco.url },
      { label: "ICMR-NCDIR: National Cancer Registry Programme report 2020, gall bladder (C23-C24) by registry", url: S.ncrpCh5.url },
      { label: "Superintendencia de Salud (Chile): GES problem 26, preventive cholecystectomy at 35 to 49", url: S.supersalud.url },
      { label: "National Cancer Center Japan: gallbladder and bile duct cancer statistics", url: S.ganjoho.url },
    ],
    openProblems: [
      "Why the map looks as it does: gallstones explain much of the excess in the Andes, the Gangetic belt and Pakistan but not the sex ratio of Korea and Japan, nor why India's south is spared; ancestry (Mapuche, Aymara, Native American), typhoid carriage, aflatoxin, mustard oil and water contamination are each supported by case-control studies and none by a prevention trial.",
    ],
  },
};

export default spike;
