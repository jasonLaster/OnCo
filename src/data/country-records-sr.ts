import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Suriname: the public bodies and papers behind /countries/sr/ (wave 16) that the corpus did not hold. The two
 * institutions were written from the Ministry of Health's National Cancer Control Plan Suriname 2019-2028 (PDF text,
 * ICCP portal copy), the Netherlands Enterprise Agency's page on export rules for Suriname, the State Health
 * Insurance Fund's home page and the Ministry's own pages on gov.sr (all read in Dutch), all read raw on 16 November 2026. DOIs were resolved through Europe
 * PMC and the original findings came from indexed abstracts. The screening study was checked against PMC13075976 and the linkage study against PMC11552060.
 *
 * Inbound links: the Ministry and the Fund list each other and the existing record for the Academic Hospital
 * Paramaribo; the Ministry lists the five papers through keyPapers and each paper lists the Ministry or the hospital.
 * Coordinates are approximate Paramaribo city points, not building positions.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const NCCP = "https://www.iccp-portal.org/system/files/plans/SUR_B5_s21_NCCP%20Suriname%202019-2028.pdf";
const RVO = "https://www.rvo.nl/onderwerpen/landen-en-gebieden/suriname/exportregels";
const SZF = "https://www.szf.sr/";
// The older address /ministeries/ministerie-van-volksgezondheid/ redirected to an unrelated news item on 16 November 2026.
const MOH = "https://gov.sr/ministeries/ministerie-van-volksgezondheid-welzijn-arbeid/";
const MOH_RC = "https://gov.sr/ministeries/ministerie-van-volksgezondheid-welzijn-arbeid/de-registratie-commissie/";
const MANS = "paper-mans-cancer-incidence-suriname-tumori-2003";
const BISHESHAR = "paper-bisheshar-head-neck-cancer-suriname-jcogo-2025";
const WIELZEN = "paper-wielzen-prostate-cancer-suriname-jcogo-2026";
const STIJNBERG = "paper-stijnberg-hiv-cervical-suriname-rpsp-2024";
const WOITTIEZ = "paper-woittiez-cervical-screening-hiv-suriname-cureus-2026";

const institutions: InstitutionInput[] = [
  i({ id: "moh-suriname", name: "Ministry of Health, Suriname", aka: ["Ministerie van Volksgezondheid", "Ministerie van Volksgezondheid, Welzijn & Arbeid", "MOH Suriname"],
    city: "Paramaribo", country: "SR", lat: 5.85, lng: -55.2, institutionType: "government", website: MOH,
    tldr: "Suriname's Ministry of Health, which published the National Cancer Control Plan 2019 to 2028. The plan says the country has no cancer registry and no national screening programme, and that the government pays for radiotherapy and for treatment in Colombia when care is not available at home.",
    summary: "The National Cancer Control Plan Suriname 2019-2028, with a foreword by the Minister of Health, sets goals for prevention, screening and early detection, diagnosis and treatment, palliative care and surveillance. Its situational analysis says cancer incidence is known only from the pathology department of the Academic Hospital Paramaribo (133 histologically confirmed cases per 100,000 a year in 2013 and 2014), that there is no national cancer registry or screening programme, that radiotherapy was introduced in 2012 and was funded by the government, with patients and insurers not yet charged, and that patients needing services not available in Suriname can be sent to Colombia under a regulation named ARMU-LOV, for which the plan cites a Ministry of Health document of 2004, with treatment and housing at government expense. The Ministry and its Inspectorate set standards and inspect; a steering committee appointed by the Ministry draws up the national medicines list, and a Dutch government guide says a medicine must be on that list to be imported. The Ministry's website says its Registration Committee (Registratiecommissie) assesses medicines before they are admitted to the Surinamese market and keeps the register of packaged medicines. The government's website lists the ministry as the Ministerie van Volksgezondheid, Welzijn & Arbeid. The plan dates from 2019, and OnCo found no published review of its progress. The coordinates are an approximate Paramaribo city point.",
    programs: ["National Cancer Control Plan 2019 to 2028", "ARMU-LOV scheme for treatment abroad (Colombia)", "National medicines list (Nationale Geneesmiddelen Klapper)", "HPV vaccination (since 2013)"],
    institutions: ["azp-suriname", "szf-suriname"],
    keyPapers: [MANS, BISHESHAR, WIELZEN, STIJNBERG, WOITTIEZ],
    cancers: ["cervical", "breast-cancer", "prostate", "colorectal"],
    links: [
      { label: "Ministry of Health: National Cancer Control Plan Suriname 2019-2028 (PDF, ICCP portal)", url: NCCP },
      { label: "Government of Suriname: Ministerie van Volksgezondheid, Welzijn & Arbeid (in Dutch)", url: MOH },
      { label: "Ministry of Health: the Registration Committee for medicines (in Dutch)", url: MOH_RC },
      { label: "Netherlands Enterprise Agency: export rules for Suriname (in Dutch)", url: RVO },
    ] }),

  i({ id: "szf-suriname", name: "Staatsziekenfonds (State Health Insurance Fund, Suriname)", aka: ["SZF", "Stichting Staatsziekenfonds", "State Health Insurance Fund"],
    city: "Paramaribo", country: "SR", lat: 5.85, lng: -55.2, institutionType: "government", website: SZF,
    tldr: "Suriname's State Health Insurance Fund, which has run the country's compulsory basic health insurance since 2016. At the end of 2016 it insured about three quarters of the people who had health insurance.",
    summary: "The National Cancer Control Plan Suriname 2019-2028 says the fund, known as SZF, originally insured civil servants and a small group of voluntary members, financed by wage tax contributions, subsidies and premiums. The National Basic Health Insurance Act of 2014 made insurance for a basic package compulsory, with children up to 16 and adults over 60 of Surinamese nationality exempt from the premium; implementation began with a private insurer and passed to the fund in 2016. At the end of 2016 an estimated 78% of the population had health insurance, 75% of it provided by the fund. The plan says anticancer medicines on the national list are covered under the Act up to US$800 a year. The fund's own home page describes itself as the largest purchaser of care in Suriname, with more than 40 years of experience. OnCo did not find a current benefits list that mentions cancer care. The coordinates are an approximate Paramaribo city point.",
    programs: ["Basic health insurance under the National Basic Health Insurance Act 2014 (since 2016)", "Insurance for civil servants and voluntary members"],
    institutions: ["moh-suriname", "azp-suriname"],
    links: [
      { label: "Staatsziekenfonds: home page (in Dutch)", url: SZF },
      { label: "Ministry of Health: National Cancer Control Plan Suriname 2019-2028, health system (PDF, ICCP portal)", url: NCCP },
    ] }),
];

const papers: PaperInput[] = [
  p({ id: MANS, name: "Cancer incidence in Suriname from 1980 through 2000 a descriptive study",
    journal: "Tumori", year: 2003, doi: "10.1177/030089160308900404", pmid: "14606637", authors: "Mans DR, Mohamedradja RN, Hoeblal AR, et al.", paperType: "observational",
    tldr: "Using the records of Suriname's pathology laboratory for 1980 to 2000, this study found about 70 confirmed cancers per 100,000 people a year, more in women than in men, in large part because cervical cancer was the commonest cancer.",
    summary: "The authors took the numbers of histopathologically confirmed malignancies from the Pathology Laboratory and population figures from the General Bureau of Statistics, and calculated yearly crude and sex-specific incidence rates overall, by site, by age band and for the three largest ethnic groups (Hindustani, Creole and Javanese).",
    findings: ["Average yearly crude incidence was 70 per 100,000 (standard deviation 12): 59 in men and 83 in women.", "Cervical cancer led, at 22.1 per 100,000 women; other leading sites, at 2 to 17 per 100,000, were the gastrointestinal tract, breast, blood, prostate, head and neck, lung and liver.", "Cancer overall was two to six times more common in Creole than in Hindustani and Javanese people, but cervical cancer was seen as often in Hindustani as in Creole women.", "Most primary liver cancers were in Creole people of both sexes and Javanese men; thyroid cancer was more frequent in Hindustani women."],
    whatItMeans: "It is the baseline that later figures from Suriname are compared with, and it shows how much the count depends on what reaches the one laboratory.",
    caveats: ["Only cancers confirmed by histopathology were counted, so cancers diagnosed without a biopsy are missing.", "Crude rates, not age-standardised, and the data end in 2000."],
    cancers: ["cervical", "breast-cancer", "prostate", "hcc"], institutions: ["azp-suriname", "moh-suriname"], related: [BISHESHAR, WIELZEN],
    links: [doi("10.1177/030089160308900404", "DOI"), pubmed("14606637")] }),

  p({ id: BISHESHAR, name: "Head and Neck Cancer in Suriname: An Epidemiologic Review of Clinical and Pathologic Features of Patients Treated Between 2009 and 2021",
    journal: "JCO Global Oncology", year: 2025, doi: "10.1200/go-25-00045", pmid: "40768686", authors: "Bisheshar SK, Dams ETM, Chan M, et al.", paperType: "observational", participants: 364,
    tldr: "A review of 364 head and neck cancers diagnosed in Suriname from 2009 to 2021 found that 73% were at an advanced stage at diagnosis, and that the commonest site differed between ethnic groups.",
    summary: "Histologically confirmed head and neck cancers diagnosed between 2009 and 2021 were collected retrospectively from the Academic Hospital Paramaribo, described as the country's diagnostic pathology centre, with clinical data from three other hospitals. Incidence was expressed as crude and age-standardised rates, and HPV and Epstein-Barr virus status was tested on tissue from 263 patients.",
    findings: ["Of 364 patients, 279 (76.6%) were male.", "Incidence rose by 6.8% a year from 2012 to 2019, which the authors attribute to better diagnostics and more ear, nose and throat specialists.", "Oral cavity carcinoma was most common in the Hindustani population, nasopharyngeal carcinoma in the Maroon and Javanese populations, and laryngeal carcinoma in the Creole population.", "73.0% presented with advanced-stage disease; 21 of 60 oropharyngeal cancers (35.0%) were HPV positive and 43 of 47 nasopharyngeal cancers (91.4%) were Epstein-Barr virus positive."],
    whatItMeans: "Most head and neck cancers in Suriname are found late, and the authors call for awareness and earlier detection.",
    caveats: ["Retrospective, and limited to cancers confirmed by histology.", "Virus testing was possible in 263 of the 364 patients."],
    cancers: ["head-and-neck"], institutions: ["azp-suriname", "moh-suriname"], related: [MANS, WIELZEN],
    links: [doi("10.1200/go-25-00045", "DOI"), pubmed("40768686")] }),

  p({ id: WIELZEN, name: "Ethnic and Geographic Variation in Prostate Cancer Presentation in Suriname",
    journal: "JCO Global Oncology", year: 2026, doi: "10.1200/go-26-00274", pmid: "42814916", authors: "Wielzen HA, Sandel NJ, Ramsoekh A, et al.", paperType: "observational", participants: 570,
    tldr: "Among 570 men with prostate cancer confirmed in Suriname's national pathology database from 2018 to 2023, 41% had high-grade disease and the median PSA at diagnosis was 21 ng/mL.",
    summary: "A retrospective analysis of histologically confirmed prostate adenocarcinoma from the National Pathology Database of Suriname, 2018 to 2023, with age, ethnicity, PSA level, grade group and district of residence (remote or not). Multivariable logistic regression looked for factors associated with high-grade disease (grade groups 4 and 5).",
    findings: ["570 patients, median age 69 years; 40.9% had high-grade disease and the overall median PSA was 21.0 ng/mL (interquartile range 12.0 to 47.4).", "Median PSA did not differ between African-ancestry and Asian-ancestry groups (21.0 against 20.3 ng/mL).", "In the regression (331 patients), Javanese ethnicity was associated with high-grade disease compared with Creole ethnicity (adjusted odds ratio 3.31, 95% CI 1.31 to 8.39).", "Patients from remote districts had numerically higher PSA and more high-grade disease, without statistical significance."],
    whatItMeans: "Many men in Suriname are diagnosed with prostate cancer when it is already high grade; the authors describe the differences between groups as hypothesis generating.",
    caveats: ["Only biopsy-confirmed cases, so men never biopsied are missing.", "The regression used 331 of the 570 patients.", "No information on stage, treatment or outcome in the abstract."],
    cancers: ["prostate"], institutions: ["azp-suriname", "moh-suriname"], related: [MANS, BISHESHAR],
    links: [doi("10.1200/go-26-00274", "DOI"), pubmed("42814916")] }),

  { kind: "paper", asOf: "2026-12-13", id: STIJNBERG, name: "HIV prevalence among cervical (pre)cancer diagnoses in Suriname: a retrospective population study",
    journal: "Revista Panamericana de Salud Pública", year: 2024, doi: "10.26633/rpsp.2024.122", pmid: "39529690", authors: "Stijnberg D, Charles R, Mc Kee M, et al.", paperType: "observational", studyRole: "primary-report", participants: 2901,
    tldr: "In Suriname, 1,667 of 2,901 women diagnosed with cervical precancer or cancer had an HIV test on record. The researchers counted tests regardless of when they took place.",
    summary: "Researchers linked records from Suriname's only pathology laboratory to national HIV records. They included each woman once, using her most severe cervical diagnosis from 2010 to 2020. They counted any recorded HIV test and used the one closest to diagnosis when several were available. They followed contact with HIV care through 2022. At the time of the study, Suriname had no formal national cervical screening programme.",
    studyDesign: { allocation: { method: "non-randomized", designType: "cohort", country: "Suriname", sampling: "population-based", retrospective: true, period: "2010 to 2020" } },
    cohorts: [
      { name: "Women with cervical precancer or cancer", role: "study-cohort", n: 2901, subgroups: [
        { label: "CIN I", n: 1395 }, { label: "CIN II", n: 396 }, { label: "CIN III", n: 444 }, { label: "Cervical cancer", n: 666 },
      ] },
      { name: "HIV test on record", role: "study-cohort", n: 1667, from: "Table 2", subgroups: [
        { label: "CIN I", n: 778 }, { label: "CIN II", n: 224 }, { label: "CIN III", n: 263 }, { label: "Cervical cancer", n: 402 },
      ] },
      { name: "No HIV test on record", role: "study-cohort", n: 1234, from: "Table 2", subgroups: [
        { label: "CIN I", n: 617 }, { label: "CIN II", n: 172 }, { label: "CIN III", n: 181 }, { label: "Cervical cancer", n: 264 },
      ] },
      { name: "Women identified as having HIV", role: "study-cohort", n: 100, from: "Table 3", subgroups: [
        { label: "CIN I", n: 41 }, { label: "CIN II", n: 18 }, { label: "CIN III", n: 18 }, { label: "Cervical cancer", n: 23 },
      ] },
      { name: "Cervical cancer with known stage at diagnosis", role: "study-cohort", n: 317, from: "Women with cervical cancer" },
    ],
    endpoints: [
      { name: "HIV test coverage", assessmentWindow: "Any time in the linked records", definition: "A test on record, regardless of its date relative to cervical diagnosis." },
      { name: "HIV positivity", definition: "A positive test or a match in the HIV patient index. The analysis of previously unrecognised HIV excluded women already diagnosed with HIV." },
      { name: "Time in HIV care", clockStart: "Cervical diagnosis", assessmentWindow: "Through 2022", definition: "Time to the last contact in the HIV patient index." },
    ],
    findings: [
      "The authors reported 57.5% test coverage and 5.8% HIV positivity. They found no statistically significant difference by cervical diagnosis for either measure.",
      "After excluding women already known to have HIV, the authors reported HIV in 1.6% of women with precancer and 2.9% of women with cancer.",
      "Among women with HIV and cervical cancer, median time in HIV care was 4.3 years for those who started antiretroviral therapy and 8 months for those who did not. For precancer, the full text reports means of 10 and 5 years, respectively.",
    ],
    whatItMeans: "The authors recommend offering HIV testing when cervical precancer or cancer is diagnosed. The records cannot show why some women had no test recorded or stopped attending care.",
    caveats: [
      "The 100 women identified as having HIV and the 1,667 with a recorded test do not give the reported 5.8%. Table 3 also accounts for fewer test results than Table 2. Some subgroup percentages disagree with their counts.",
      "Women without a biopsy could be missed. Only 317 of 666 cancers had a recorded stage. Among the 23 women with cancer and HIV, 10 were missing from the radiotherapy database.",
      "Treatment was observational. Time in care measures recorded contact, and the comparison cannot establish how much treatment itself changed retention.",
    ],
    cancers: ["cervical"], institutions: ["azp-suriname", "moh-suriname"], related: [WOITTIEZ],
    links: [doi("10.26633/rpsp.2024.122", "DOI"), pubmed("39529690"), { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11552060/" }] },

  p({ id: WOITTIEZ, name: "Cervical Cancer Screening in Women Living With HIV in Suriname",
    journal: "Cureus", year: 2026, doi: "10.7759/cureus.105234", pmid: "41982595", authors: "Woittiez L, Soekdew A, Dams E, et al.", paperType: "observational", participants: 195,
    tldr: "At one HIV clinic in Paramaribo, 77 of 195 women (39.5%) said they had cervical screening less than three years before their visit. Another 57 reported earlier screening and 61 had never been screened.",
    summary: "From 5 September to 13 October 2023, researchers asked women aged 25 to 65 who had lived with HIV for at least six months when they last had cervical screening. Women who declined the longer questionnaire still reported their screening history. The researchers chose a three-year interval for international comparisons. They did not measure adherence to the annual schedule described in the national guidelines.",
    sampleFlow: [
      { stage: "Women attending the clinic who reported screening history", n: 195, unit: "patients" },
      { stage: "Women who took part in the questionnaire", n: 134, unit: "patients" },
      { stage: "Respondents who had never had cervical screening", n: 49, unit: "patients" },
      { stage: "Never screened and knew about screening", n: 34, unit: "patients" },
    ],
    cohorts: [
      { name: "Women attending the Academic Hospital Paramaribo HIV clinic", role: "study-cohort", n: 195, period: "5 September to 13 October 2023", subgroups: [
        { label: "Urban", n: 169 }, { label: "Rural coast", n: 16 }, { label: "Rural interior", n: 9 }, { label: "Residence unknown", n: 1 },
      ] },
      { name: "Questionnaire respondents", from: "Women attending the Academic Hospital Paramaribo HIV clinic", role: "study-cohort", n: 134, subgroups: [
        { label: "Screened less than three years ago", n: 45 }, { label: "Screened at least three years ago", n: 40 }, { label: "Never screened", n: 49 },
      ] },
      { name: "Never screened", from: "Questionnaire respondents", role: "study-cohort", n: 49, subgroups: [
        { label: "Had never heard of screening", n: 15 }, { label: "Knew about screening", n: 34 },
      ] },
    ],
    findings: [
      "Of all 195 women, 134 (68.7%) reported screening at least once. Among the 134 questionnaire respondents, 85 (63.4%) reported screening at least once and 45 (33.6%) within the past three years.",
      "Of the 134 respondents, 20 knew that women living with HIV have a higher risk of cervical cancer, 99 did not and 15 answers were unknown. Eleven said a doctor had mentioned screening, 51 said no and 72 answers were unknown.",
      "Of the 49 respondents who had never been screened, 15 had never heard of screening. Among the other 34, 16 did not know what the test was for, 7 doubted its usefulness and 7 feared the test or the result. No one cited cost or transport as the main reason.",
    ],
    whatItMeans: "Most women at this clinic had been screened at some point, but fewer than half reported screening in the previous three years. Some women who knew about screening still had questions about its purpose.",
    caveats: [
      "Women reported their own screening dates. The study did not collect screening results. Women who attended less regularly may have been missed during the six weeks, so screening could be less common outside this group.",
      "The questionnaire was voluntary. The reasons women gave for missing screening can overlap, and the researchers recorded many answers as unknown.",
    ],
    cancers: ["cervical"], institutions: ["azp-suriname"], related: [STIJNBERG],
    links: [doi("10.7759/cureus.105234", "DOI"), pubmed("41982595")] }),
];

/** Records behind /countries/sr/ (wave 16). */
export const recordsSR: EntityInput[] = [...institutions, ...papers];
