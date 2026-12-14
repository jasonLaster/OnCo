import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Benin: the hospital and papers behind /countries/bj/ (wave 14) that the corpus did not hold. The hospital record was
 * written from the Government of Benin's own pages of 2 November 2025 and 25 April 2026, read raw on 16 November 2026;
 * the papers' DOIs were resolved through Europe PMC that day and the original figures came from the abstracts.
 * Both breast cancer studies were checked against the full papers on 13 December 2026.
 * The ministry, the regulator, the two registries and the two teaching hospitals already exist in
 * src/data/institutions/countries-2026-11-west-central-africa.ts and are linked, not rewritten.
 *
 * Inbound links: the Schantz paper names chic-abomey-calavi, which links the ministry; the papers list each other
 * under `related`. Coordinates for the hospital are an approximate Abomey-Calavi point, not the building.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P, reviewed = asOf): PaperInput => ({ kind: "paper", asOf: reviewed, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const CHIC_APR_2026 = "https://www.gouv.bj/article/3490/renforcement-offre-soins-chic-radiotherapie-chirurgie-coelioscopique-hospitalisations-conventionnelles-desormais-effectives-benin/";
const CHIC_NOV_2025 = "https://www.gouv.bj/article/3330/centre-hospitalier-international-calavi-joyau-medical-redefinit-soins-benin/";
const BJ_PLAN = "https://www.iccp-portal.org/sites/default/files/2025-11/B%C3%A9nin_PNLC_2024_2028.pdf";

const institutions: InstitutionInput[] = [
  i({ id: "chic-abomey-calavi", name: "Centre Hospitalier International de Calavi (CHIC)", aka: ["CHIC", "Calavi International Hospital Centre", "Centre Hospitalier International de Calavi"],
    city: "Abomey-Calavi", country: "BJ", lat: 6.45, lng: 2.35, institutionType: "hospital",
    tldr: "A public hospital at Abomey-Calavi, inaugurated in June 2025 with 434 beds. The Government of Benin reports that its radiotherapy service opened on 1 April 2026, where the national cancer plan of 2024 had recorded no radiotherapy in the country.",
    summary: "The Government of Benin's page of 2 November 2025 describes the Centre Hospitalier International de Calavi as a public hospital inaugurated in June 2025 with 434 beds, already offering medical oncology with chemotherapy, dialysis, a laboratory, imaging by X-ray, ultrasound, CT and MRI, and digestive surgery, with radiotherapy and endoscopy units to open next. Its page of 25 April 2026 reports that the radiotherapy service has been open since 1 April 2026 and that the first patient was treated on 15 April 2026, and says the service reduces medical evacuations abroad. Neither page gives the number or type of machines or what treatment costs a patient.\n\nThe national cancer plan for 2024 to 2028 had recorded a cancer centre with nuclear medicine, radiotherapy, surgery and oncology under construction at Abomey-Calavi. IAEA's DIRAC directory, read on 16 November 2026, listed no radiotherapy centre in Benin. Both government pages are the state describing its own hospital, and OnCo found no independent report of the service's activity. The coordinates are an approximate Abomey-Calavi point, not the building.",
    programs: ["Radiotherapy (reported open since 1 April 2026)", "Medical oncology with chemotherapy", "Imaging: CT and MRI", "Digestive surgery"],
    institutions: ["benin-ministry-of-health", "iaea"],
    keyPapers: ["paper-schantz-oncology-access-benin-bmc-cancer-2025"],
    links: [
      { label: "Gouvernement du Bénin: radiotherapy now effective at CHIC (25 April 2026)", url: CHIC_APR_2026 },
      { label: "Gouvernement du Bénin: Centre Hospitalier International de Calavi (2 November 2025)", url: CHIC_NOV_2025 },
      { label: "Plan national de lutte contre les cancers au Bénin 2024 to 2028 (PDF via ICCP)", url: BJ_PLAN },
    ] }),
];

const papers: PaperInput[] = [
  p({ id: "paper-egue-cotonou-cancer-incidence-canep-2019", name: "Cancer incidence in Cotonou, Benin, 2014 to 2016: first results from the Cotonou cancer registry",
    journal: "Cancer Epidemiology", year: 2019, doi: "10.1016/j.canep.2019.01.006", pmid: "30685574", authors: "Egue M, Gnangnon FHR, Akele-Akpo MT, Parkin DM.", paperType: "observational", participants: 1086,
    tldr: "The Cotonou population registry recorded 1,086 cancers in its first three years, with age-standardised incidence of 78.4 per 100,000 in women and 91.8 in men. Breast and cervical cancer were half of women's cancers and prostate cancer a quarter of men's.",
    summary: "Incidence data from the population-based cancer registry of Cotonou for the three years 2014 to 2016, which the authors present as the first data on cancer incidence in Benin.",
    findings: ["1,086 cancers were recorded: 608 (56.0%) in women, an age-standardised rate of 78.4 per 100,000, and 478 (44.0%) in men, a rate of 91.8.", "Breast and cervical cancer together were 49.2% of cancers in women; breast cancer (22.6 per 100,000) was more common than cervical cancer (14.9).", "Prostate cancer was one quarter of cancers in men, with an incidence of 30.5 per 100,000, similar to other West African registries.", "Cancers of the liver and digestive tract were relatively common in both sexes."],
    whatItMeans: "Benin has had measured cancer rates for its largest city since 2014, which the authors expected to serve the national cancer control plan; the plan for 2024 to 2028 does cite them.",
    caveats: ["One city and three years; the national cancer plan describes the registry's data as not exhaustive.", "The registry's network page notes that there is no death registry in Benin, so deaths cannot be matched."],
    cancers: ["breast-cancer", "cervical", "prostate", "hcc"], institutions: ["cotonou-cancer-registry"], related: ["paper-gnangnon-breast-cancer-cotonou-registry-aso-2026", "cancer-registries-surveillance"],
    links: [doi("10.1016/j.canep.2019.01.006", "DOI"), pubmed("30685574")] }),

  p({ id: "paper-gnangnon-breast-cancer-cotonou-registry-aso-2026", name: "Epidemiology and clinical features of breast cancer in Cotonou, 2014 to 2019: a population-based registry study",
    journal: "Annals of Surgical Oncology", year: 2026, doi: "10.1245/s10434-025-18976-1", pmid: "41521374", authors: "Gnangnon FHR, Parenté A, Allayambaye TE, et al.", paperType: "observational", participants: 277,
    tldr: "Researchers found medical records for 277 of 528 women with breast cancer in the Cotonou registry. At diagnosis, 91 had stage III disease and 65 had stage IV. The records gave no stage for 69 women.",
    summary: "The registry counted breast cancers diagnosed among women living in Cotonou from 2014 to 2019. The researchers used the records they could trace to describe the women and their care. They checked whether women were still alive through records, phone calls and home visits.",
    findings: [
      "The city recorded 16.8 new cases per 100,000 women in 2014 and 24.7 in 2019, with a peak of 38.9 in 2018.",
      "Among the 277 women whose records were found, the mean age at diagnosis was 49.6 years. The most common tumour category was T4, recorded for 115 women.",
      "Of 144 women with tumour staining results, 49 had triple-negative breast cancer, the most common subtype in that group. The records gave no subtype for 133 women.",
      "The researchers estimated that 57% of women were alive at one year and 37% at five years.",
    ],
    whatItMeans: "Many women in this study already had advanced breast cancer when they were diagnosed. The authors call for earlier detection in Cotonou.",
    caveats: [
      "Women whose records could be found may differ from those whose records were missing. The results describe one city and cannot establish rates for all of Benin.",
      "Table 3 includes women with missing stage in the total. The text describes the percentages as if they applied only to women with a known stage.",
      "The study stopped counting follow-up for women whose vital status was unknown. It does not specify when the survival clock began. The reported median of 37 months is hard to reconcile with only 44% alive at three years.",
    ],
    cancers: ["breast-cancer", "tnbc"], institutions: ["cotonou-cancer-registry"], related: ["paper-egue-cotonou-cancer-incidence-canep-2019", "paper-schantz-oncology-access-benin-bmc-cancer-2025"],
    links: [doi("10.1245/s10434-025-18976-1", "DOI"), pubmed("41521374"), { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13083357/" }] }, "2026-12-13"),

  p({ id: "paper-schantz-oncology-access-benin-bmc-cancer-2025", name: "Barriers and opportunities related to access to oncology care in Benin: a qualitative study on breast cancer",
    journal: "BMC Cancer", year: 2025, doi: "10.1186/s12885-025-14325-3", pmid: "40426065", authors: "Schantz C, Gnangnon FHR, Aboubakar M, et al.", paperType: "observational", participants: 51,
    tldr: "Women in Benin described delays in getting a breast cancer diagnosis and the cost of travelling for care. Some went without tests or had to interrupt treatment because they could not pay.",
    summary: "From December 2022 to April 2024, researchers interviewed 51 people about breast cancer care in Benin. Five health professionals gave a second interview six months later, bringing the total to 56 interviews. The team also spent 18 days observing care in Cotonou, in October and November 2022 and again from February to April 2024.",
    cohorts: [
      { name: "Health professionals", role: "study-cohort", n: 26, description: "31 interviews, including five repeat interviews." },
      { name: "Women with breast cancer", role: "study-cohort", n: 23, description: "A surgeon in Cotonou helped recruit 20 women. The team met three others in oncology wards." },
      { name: "Association representatives", role: "study-cohort", n: 2, description: "The associations worked on breast cancer and palliative care." },
    ],
    findings: [
      "Women described delays in diagnosis, uneven access to information and fears about mastectomy. Some turned to traditional medicine.",
      "Most specialist services were in Cotonou. During the study, women who needed radiotherapy had to travel abroad.",
      "Some women went without tests to identify the type of breast cancer. Others missed chemotherapy visits while they tried to raise the money to continue.",
      "The authors estimated a minimum of 1,257,000 CFA francs for diagnosis, surgery and chemotherapy. With radiotherapy in Abidjan, travel and accommodation, the estimate rose to 3,982,000 CFA francs.",
      "The researchers also described growing palliative care services, specialist training in gynaecological and breast oncology and plans for the hospital at Calavi.",
    ],
    whatItMeans: "Where women lived and what their families could pay affected which tests and treatments they could get.",
    caveats: [
      "The researchers chose people for their experience of cancer care. The interviews cannot tell us how common each barrier was.",
      "Table 1 counts 51 people and 56 interviews. The counts listed by interviewer add up to 57. The paper does not explain that difference.",
      "The cost estimates illustrate what care could cost at the time. They come from interviews and observation, and prices can vary by place and date.",
      "The study took place before the government reported the opening of radiotherapy services at Calavi in April 2026.",
    ],
    cancers: ["breast-cancer"], institutions: ["chic-abomey-calavi"], related: ["paper-gnangnon-breast-cancer-cotonou-registry-aso-2026"],
    links: [doi("10.1186/s12885-025-14325-3", "DOI"), pubmed("40426065"), { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12107913/" }] }, "2026-12-13"),
];

/** Records behind /countries/bj/ (wave 14). */
export const recordsBJ: EntityInput[] = [...institutions, ...papers];
