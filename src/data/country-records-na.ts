import type { EntityInput, PaperInput } from "@/lib/schema";

/**
 * Namibia: the papers behind /countries/na/ (wave 15) that the corpus did not hold. The institutions the page relies
 * on already exist (src/data/institutions/countries-2026-11-east-southern-africa.ts) and are linked, not repeated.
 * Each DOI was resolved through Europe PMC on 16 November 2026 using the indexed abstracts. The Boucheron, Korn, Stefan and
 * Kaholongo records were checked against the full papers on 13 December 2026.
 *
 * Inbound links: the four papers list each other in `related`. No existing record links to them yet; the Namibian
 * registry, Windhoek Central Hospital's cancer centre and the ministry could carry them in `keyPapers`.
 */
const asOf = "2026-11-16";
type P = Omit<PaperInput, "kind" | "asOf"> & Partial<Pick<PaperInput, "asOf">>;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const BOUCHERON = "paper-boucheron-breast-cancer-journey-namibia-jamanetwopen-2023";
const KORN = "paper-korn-cervical-screen-and-treat-namibia-plosone-2022";
const KAHOLONGO = "paper-kaholongo-paediatric-cancer-windhoek-plosone-2023";
const STEFAN = "paper-stefan-childhood-cancer-incidence-namibia-pamj-2014";

const papers: PaperInput[] = [
  p({ id: BOUCHERON, asOf: "2026-12-13", name: "The breast cancer journey in Namibia: stage, treatment and three-year survival at Windhoek Central Hospital",
    journal: "JAMA Network Open", year: 2023, doi: "10.1001/jamanetworkopen.2023.41402", pmid: "37921764", authors: "Boucheron P, Zietsman A, Pontac J, et al.", paperType: "observational", participants: 405,
    tldr: "Among 405 women with breast cancer seen at Windhoek Central Hospital, estimated survival three years after diagnosis was 60% for Black women, 80% for women of mixed ancestry and 89% for White women. Black women were also less likely to have an early diagnosis.",
    summary: "The study recruited 504 women with newly diagnosed breast cancer at the public cancer centre from September 2014 to October 2016. The researchers followed the 405 Namibian residents in this analysis through medical records and phone calls. They grouped women by self-reported ethnicity and looked at stage, delays in care, treatment and survival.",
    findings: [
      "By three years after diagnosis, 135 women had died. Follow-up ended earlier for five others. The researchers estimated that 66.5% of the women were alive at three years.",
      "Three-year survival was 60.2% among 300 Black women, 79.6% among 49 women of mixed ancestry and 89.1% among 56 White women. The corresponding 95% confidence intervals were 54.4% to 65.5%, 65.4% to 88.5% and 77.3% to 94.9%.",
      "Doctors diagnosed stage I or II disease in 110 of 300 Black women, 37 of 49 women of mixed ancestry and 42 of 56 White women.",
      "From the first visit to a health worker to diagnosis, the median wait was 31 days for Black women, 23 days for women of mixed ancestry and 8 days for White women. The researchers excluded six women because the dates of their first visits were incorrect.",
      "Within 60 days of their first visit, 178 Black women (60.1%), 35 women of mixed ancestry (71.4%) and 45 White women (83.3%) received a diagnosis (Table 3).",
      "The authors assessed treatment in women without distant spread who were alive six months after diagnosis. Among those who received at least one of the two recommended treatments, 112 of 212 Black women, 22 of 36 women of mixed ancestry and 23 of 37 White women had surgery and completed chemotherapy.",
      "When the authors included everyone for whom both treatments were recommended, the same counts became 112 of 236, 22 of 39 and 23 of 38, respectively (Supplement 1, eTable 7).",
    ],
    whatItMeans: "The authors call for earlier diagnosis for Black women and more support for women in all three groups to start and complete treatment.",
    caveats: [
      "The study excluded women treated privately and those unable to reach the centre. The study cannot establish what caused the differences in survival.",
      "Survival included deaths from any cause. The researchers measured survival from diagnosis. They started counting time at risk at diagnosis or the first study interview, whichever came later.",
      "Among the six-month survivors without distant spread, the researchers knew the treatment status of 240 of 247 Black women, 45 of 46 women of mixed ancestry and all 52 White women.",
      "The abstract gives a combined completion figure of 63% for women of mixed ancestry and White women. Table 4 gives 61.1% and 62.2% separately, so the combined figure does not agree with the table. Completion was unknown for four Black women, one woman of mixed ancestry and one White woman.",
    ],
    institutions: ["windhoek-central-hospital-oncology", "cancer-association-of-namibia", "iarc"], cancers: ["breast-cancer"], related: [KORN, KAHOLONGO],
    links: [doi("10.1001/jamanetworkopen.2023.41402", "JAMA Network Open 2023"), pubmed("37921764")] }),

  p({ id: KORN, asOf: "2026-12-13", name: "Cervical screen-and-treat by visual inspection in seven regions of Namibia, 2018 to 2020",
    journal: "PLoS One", year: 2022, doi: "10.1371/journal.pone.0263920", pmid: "35171941", authors: "Korn AK, Muzingwani L, O'Bryan G, et al.", paperType: "real-world",
    tldr: "Namibia's health ministry introduced a screen-and-treat approach to cervical screening by visual inspection in 2018, with a focus on women living with HIV. From October 2018 to March 2020, in seven of the 14 regions, the programme carried out 14,786 screenings.",
    summary: "The authors compared screening and treatment records by age and HIV status at 50 public facilities. Staff inspected the cervix after applying acetic acid. For eligible lesions they offered treatment by freezing or heat, either at that visit or later. They referred suspected cancers separately.",
    findings: [
      "Of 8,150 first screenings, 802 of 4,805 among women living with HIV were positive (17%), compared with 475 of 3,202 among HIV-negative women (15%, p = 0.02). HIV status was unknown for 143 first screenings.",
      "Of 1,308 positive first screens, 437 (33%) were ineligible for treatment by freezing or heat.",
      "Across all visits, the programme recorded 733 treatments for 855 eligible screens among women living with HIV (86%) and 426 for 553 among HIV-negative women (77%, p < 0.01).",
      "Same-day treatments accounted for 583 of 855 eligible screens (68%) and 311 of 553 (56%), respectively. The registers recorded 6 complications after 733 treatments and 2 after 426.",
      "For women referred for loop excision, the programme recorded 621 treatments for 804 referrals (77%).",
    ],
    whatItMeans: "The programme could offer treatment during the screening visit. The registers cannot show how many cancers this prevented or how often women received treatment they did not need.",
    caveats: [
      "The registers count visits and procedures across seven regions. The authors could not identify unique women, link an individual positive screen to treatment or track one-year follow-up.",
      "The abstract places 1,159 treatments (82%) alongside 2,272 positive screens. Table 2 uses only screens eligible for treatment by freezing or heat as the denominator.",
      "The abstract assigns an HIV prevalence of 11.5% to women aged 15 to 49. The introduction gives 11.5% for everyone in that age group and 14.8% for women.",
    ],
    institutions: ["namibia-ministry-of-health"], cancers: ["cervical"], related: [BOUCHERON, STEFAN],
    links: [doi("10.1371/journal.pone.0263920", "PLoS One 2022"), pubmed("35171941")] }),

  p({ id: KAHOLONGO, asOf: "2026-12-13", name: "Childhood cancers admitted to Windhoek Central Hospital, 2011 to 2020",
    journal: "PLoS One", year: 2023, doi: "10.1371/journal.pone.0292794", pmid: "37972109", authors: "Kaholongo NO, Mashingaidze-Mano R", paperType: "observational", participants: 174,
    tldr: "Blood cancers were the most common diagnoses in the 174 childhood cancer files that researchers could analyse at Windhoek Central Hospital. The records tell us what happened up to discharge or death. They cannot tell us how many children survived in the years that followed.",
    summary: "Researchers reviewed files from the paediatric oncology unit for children aged 0 to 16 admitted between January 2011 and December 2020. Of 1,000 available files, 463 fell outside the admission period and 363 had poor documentation. Only 174 met the study criteria.",
    findings: [
      "Blood cancers accounted for 78 of 174 diagnoses (44.8%), including 59 leukaemias. Another 66 children had embryonal cancers (37.9%). Soft tissue and bone sarcomas accounted for 13.8% and brain or central nervous system cancers for 3.4%.",
      "The main results give a median age of 5 years at diagnosis and a mean of 5.13 years. Of the 174 children, 104 were aged 5 or younger.",
      "The median hospital stay was 185.5 days. The authors recorded death before discharge for 17.2% of the children. Deaths occurred before, during or after treatment.",
      "Among the children who died, 46.7% had embryonal tumours. This tells us the share of deaths in that group. It does not tell us the chance of dying for a child with an embryonal tumour.",
    ],
    whatItMeans: "These figures describe the children admitted to this unit whose records were usable. The authors recommend following children prospectively so that fewer cases are lost to incomplete records.",
    caveats: [
      "Children who never reached the unit and those with incomplete records may have had different diagnoses and outcomes. This study cannot measure national incidence or survival after discharge. It did not report cancer stage.",
      "The abstract calls 5.13 years the median. The main results identify it as the mean and give a different minimum age. The age table also gives 3.5% for brain and central nervous system cancers, while the results text and Table 5 give 3.4%.",
      "The paper reports unknown HIV status for 10.3% in Table 5 and 0.6% in Table 1. The tables use different categories and the paper does not explain the discrepancy.",
    ],
    institutions: ["windhoek-central-hospital-oncology"], cancers: ["childhood-cancers"], related: [STEFAN, BOUCHERON],
    links: [doi("10.1371/journal.pone.0292794", "PLoS One 2023"), pubmed("37972109")] }),

  p({ id: STEFAN, asOf: "2026-12-13", name: "Childhood cancer incidence recorded at Windhoek Central Hospital, 2003 to 2010",
    journal: "Pan African Medical Journal", year: 2014, doi: "10.11604/pamj.2014.17.191.3830", pmid: "25396017", authors: "Stefan DC, Baadjes B, Kruger M", paperType: "observational",
    participants: 191,
    tldr: "Windhoek Central Hospital recorded 191 children under 15 with cancer from 2003 to 2010. The authors estimated 29.4 cases per million. Many children with cancer may have been missed.",
    summary: "The researchers reviewed records from the paediatric oncology ward between January 2003 and December 2010. They compared the recorded incidence with an earlier study in Namibia. The rate was lower, but the records could not show whether fewer children actually developed cancer.",
    findings: [
      "Of 191 children, 43 had leukaemia (22.5%) and 31 had retinoblastoma (16.2%). Acute lymphoblastic leukaemia accounted for 88.4% of the leukaemias.",
      "Kidney tumours and soft tissue sarcomas each accounted for 26 cases (13.6%). There were 23 lymphomas (12.0%).",
      "The authors estimated that 6.8% of children with cancer had HIV. Testing became more common during the study.",
    ],
    whatItMeans: "The authors called for a cancer registry to capture children missed by hospital records. Some children received care privately, in South Africa or in other departments, including children with brain or bone tumours and Kaposi sarcoma.",
    caveats: [
      "The percentages describe the mix of cancers seen on this ward. The authors give a rough estimate of the number of children in Namibia but do not show how they calculated the rate per million.",
      "Missing records and loss to follow-up prevented the researchers from assessing stage or survival in these children.",
      "The results date compulsory HIV testing to 2008 and the discussion dates routine testing to 2009. The paper gives no count of children tested over the whole period.",
    ],
    institutions: ["windhoek-central-hospital-oncology"], cancers: ["childhood-cancers"], related: [KAHOLONGO, KORN],
    links: [doi("10.11604/pamj.2014.17.191.3830", "Pan African Medical Journal 2014"), pubmed("25396017"), { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4228996/" }] }),
];

/** Records behind /countries/na/ (wave 15). */
export const recordsNA: EntityInput[] = [...papers];
