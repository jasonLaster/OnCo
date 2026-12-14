import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Eswatini: the oncology unit and papers behind /countries/sz/ (wave 15) that the corpus did not hold. The corpus
 * already has the Ministry of Health (`eswatini-ministry-of-health`), the Eswatini National Cancer Registry
 * (`eswatini-national-cancer-registry`) and Mbabane Government Hospital (`mbabane-government-hospital`), in
 * src/data/institutions/countries-2026-11-east-southern-africa.ts; those are linked here, not repeated.
 *
 * Sources, read raw on 16 November 2026: the Ministry of Health's National Cancer Control Strategic Plan 2025 to 2029,
 * its cervical cancer elimination acceleration plan and a Ministry presentation of 17 July 2024 (PDF text on the ICCP
 * portal), the IAEA's country fact sheet, and Applied Radiation Oncology's report of 2 January 2025. DOIs were resolved
 * through Europe PMC. Both cost studies were checked against the full papers on 13 December 2026.
 *
 * Inbound links: the oncology unit lists the papers in keyPapers and the survival paper lists the unit in `related`.
 * The existing records `eswatini-ministry-of-health`, `eswatini-national-cancer-registry` and
 * `mbabane-government-hospital` should gain links to these (see the wave report). The unit's coordinates are an
 * approximate Manzini city point, not a building position.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf"> & Partial<Pick<PaperInput, "asOf">>;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const PLAN_2025 = "https://www.iccp-portal.org/sites/default/files/2026-03/Final%20NCCU%20Strategic%20Plan%20Document.pdf";
const CX_PLAN = "https://www.iccp-portal.org/sites/default/files/2025-07/Eswatini%20Cervical%20Cancer%20Elimination%20Acceleration%20Plan%202025-2030.pdf";
const ECHO_2024 = "https://www.iccp-portal.org/sites/default/files/resources/ICCP%20ECHO%202024%20session%207%20slides%20-%20presentation%20Eswatini.pdf";
const IAEA_TC = "https://www.iaea.org/sites/default/files/25/02/tc-eswatini.pdf";
const ARO_2025 = "https://www.appliedradiationoncology.com/news/eswatini-working-to-finalize-the-country-s-first-radiotherapy-center";

const P_SURVIVAL = "paper-msibi-cervical-cancer-survival-eswatini-pgph-2026";
const P_EARLY = "paper-vilakati-early-onset-cervical-cancer-eswatini-canep-2026";
const P_HPV = "paper-maseko-hpv-vaccine-introduction-eswatini-apjcp-2025";
const P_CX_COST = "paper-ngcamphalala-economic-burden-cervical-cancer-eswatini-plosone-2021";
const P_PR_COST = "paper-ngcamphalala-economic-burden-prostate-cancer-eswatini-bmchsr-2022";

const institutions: InstitutionInput[] = [
  i({ id: "manzini-oncology-unit", name: "Manzini Oncology Unit", aka: ["Manzini Hospital Oncology Unit", "Oncology unit, Manzini Government Hospital"],
    city: "Manzini", country: "SZ", lat: -26.49, lng: 31.37, institutionType: "hospital",
    tldr: "A public oncology unit in Manzini, Eswatini, established in 2022 with a 60-bed ward and an outpatient clinic, where chemotherapy is given. The Ministry of Health has identified the same hospital as the site for the country's first radiotherapy unit.",
    summary: "The Ministry of Health's National Cancer Control Strategic Plan 2025 to 2029 says cancer treatment capacity grew with the establishment of the Manzini Oncology Unit in 2022, and lists a 60-bed oncology ward and outpatient clinic at Manzini, with chemotherapy also available at Mbabane Hospital. A Ministry presentation of 17 July 2024 lists \"Manzini Hospital- Oncology Unit\" as a 2022 milestone, and Applied Radiation Oncology's report of 2 January 2025 on the IAEA-led review of August 2024 describes a 60-bed chemotherapy unit operating at Manzini Government Hospital.\n\nThe plan says the site for the country's first radiotherapy unit has been identified at Manzini Hospital, with 1 million US dollars allocated in the 2024 budget for initial works, and recommends a roadmap for children's cancer services there. The cervical cancer elimination acceleration plan describes the planned national radiotherapy centre as having two linear accelerators and one brachytherapy unit. Neither document gives an opening date. The cervical cancer elimination plan says there is no radiotherapy capacity in Eswatini, and Applied Radiation Oncology's report says no radiotherapy services were available within the country. The coordinates are an approximate city point for Manzini.",
    programs: ["Oncology ward (60 beds) and outpatient clinic (from 2022)", "Chemotherapy", "Site identified for the planned first radiotherapy unit"],
    institutions: ["eswatini-ministry-of-health", "mbabane-government-hospital", "eswatini-national-cancer-registry", "iaea"],
    keyPapers: [P_SURVIVAL, P_EARLY, P_HPV, P_CX_COST, P_PR_COST],
    links: [
      { label: "Ministry of Health, Eswatini: National Cancer Control Strategic Plan 2025 to 2029 (PDF, ICCP portal)", url: PLAN_2025 },
      { label: "Ministry of Health, Eswatini: use of data for monitoring the national cancer plan (ICCP ECHO slides, 17 July 2024, PDF)", url: ECHO_2024 },
      { label: "Kingdom of Eswatini: cervical cancer elimination acceleration plan (PDF, ICCP portal)", url: CX_PLAN },
      { label: "Applied Radiation Oncology: Eswatini working to finalize the country's first radiotherapy center (2 January 2025)", url: ARO_2025 },
      { label: "IAEA: Eswatini technical cooperation fact sheet (PDF)", url: IAEA_TC },
    ] }),
];

const papers: PaperInput[] = [
  p({ id: P_SURVIVAL, name: "Survival of women with cervical cancer in the Eswatini cancer registry, 2016 to 2024",
    journal: "PLOS Global Public Health", year: 2026, doi: "10.1371/journal.pgph.0006309", pmid: "41990049", authors: "Msibi SS, Lopez C, Khumalo FN, Su LJ.", paperType: "observational", participants: 2349,
    tldr: "Among 2,349 women with cervical cancer in Eswatini's registry from 2016 to 2024, 59% did not receive any treatment. Stage at diagnosis and whether a woman was treated were the strongest predictors of survival.",
    summary: "Published as \"Predictors of survival among cervical cancer patients in Swaziland (Eswatini): A population-based analysis in a resource-limited setting (2016-2024)\". The authors screened the Eswatini cancer registry for 2016 to 2024, found 2,349 women with cervical cancer, and analysed 603 deaths with a Cox proportional hazards model, adjusting for age, smoking, HIV status, treatment and basis of diagnosis. They describe it as the first survival analysis of cervical cancer in Eswatini.",
    findings: [
      "44.27% of the women were aged 50 or older at diagnosis, 31.42% were 40 to 49 and 24.31% were 39 or younger.",
      "59.05% did not receive any treatment.",
      "In this registry group (2016 to 2024), median survival was about 40 months for women diagnosed at stage 1 and about 10 months at stage 4. A median is the middle of a group: half lived longer. The abstract does not say whether the medians describe all 2,349 women or the 603 whose deaths were analysed.",
      "Treatment (chemotherapy, radiation or surgery) reduced the hazard of death by 30% (hazard ratio 0.70, 95% CI 0.59 to 0.84).",
    ],
    whatItMeans: "The registry now holds enough years of data to show where the losses are: late diagnosis and no treatment. Both are things screening, referral and a radiotherapy service inside the country are meant to change.",
    caveats: ["Registry data, in a country where the Ministry of Health says cancer is not legally notifiable and private-sector reporting is limited.", "The abstract reports 603 deaths analysed; follow-up of women who left care is not described there."],
    institutions: ["eswatini-national-cancer-registry", "eswatini-ministry-of-health"], cancers: ["cervical"], related: [P_EARLY, "manzini-oncology-unit"],
    links: [doi("10.1371/journal.pgph.0006309", "PLOS Glob Public Health 2026"), pubmed("41990049")] }),

  p({ id: P_EARLY, name: "Cervical cancer by age at diagnosis in the Eswatini National Cancer Registry, 2016 to 2022",
    journal: "Cancer Epidemiology", year: 2026, doi: "10.1016/j.canep.2026.103071", pmid: "41980368", authors: "Vilakati LN, Ndlela MG, Hlophe NP, Liu JJ.", paperType: "observational", participants: 2099,
    tldr: "A study of 2,099 women with cervical cancer in Eswatini's registry from 2016 to 2022 found the share diagnosed at an advanced stage was falling, and that women living with HIV were more often diagnosed after the cancer had spread.",
    summary: "Published as \"Comparison of early-onset and later-onset cervical cancer clinical characteristics and trends in Eswatini\". The authors studied women with invasive primary cervical cancer diagnosed from 2016 to 2022 in the Eswatini National Cancer Registry, comparing stage, tissue type and HIV status across three age groups (15 to 39, 40 to 49, and 50 and over), and used log-linear regression for trends. One author is at the registry.",
    findings: [
      "2,099 women were included; the mean age at diagnosis was 49.0 years.",
      "The distribution of tissue types differed by age at diagnosis.",
      "The proportion of advanced-stage cervical cancer was declining in both younger and older women, and HIV-positive women were more commonly diagnosed with metastatic cancer.",
    ],
    whatItMeans: "The trend in stage at diagnosis is moving the right way, and the authors say attention is warranted to reduce diagnoses of metastatic cancer in women living with HIV.",
    caveats: ["The indexed abstract is truncated and does not give the size of the trends.", "Registry data with the same limits on completeness as the registry itself."],
    institutions: ["eswatini-national-cancer-registry"], cancers: ["cervical"], related: [P_SURVIVAL],
    links: [doi("10.1016/j.canep.2026.103071", "Cancer Epidemiol 2026"), pubmed("41980368")] }),

  p({ id: P_HPV, asOf: "2026-12-13", name: "Introduction of the HPV vaccine in Eswatini: the June 2023 school campaign",
    journal: "Asian Pacific Journal of Cancer Prevention", year: 2025, doi: "10.31557/apjcp.2025.26.6.1891", pmid: "40542751", authors: "Maseko TN, Dlamini X, Okello V, et al.", paperType: "observational",
    tldr: "Eswatini recorded 46,512 girls aged 9 to 14 receiving an HPV vaccine during its school campaign in June 2023. Reported coverage was highest at age 11 and lowest at age 14.",
    summary: "The authors reviewed national electronic records for the ten school days from 12 to 23 June 2023. They included girls aged 9 to 14 who received the vaccine during the campaign, whether or not they attended school. They excluded vaccinations before and after the campaign. The programme planned a second dose six months later. This review cannot tell us how many girls completed both doses.",
    studyDesign: { allocation: { method: "non-randomized", country: "Eswatini", retrospective: true, period: "12 to 23 June 2023" } },
    cohorts: [{ name: "Girls vaccinated during the school campaign", role: "study-cohort", n: 46512, from: "Eswatini Central Medical Information System", period: "12 to 23 June 2023" }],
    endpoints: [{ name: "HPV vaccination during the campaign", assessmentWindow: "Ten school days from 12 to 23 June 2023", definition: "Vaccinations recorded in girls aged 9 to 14, including girls out of school." }],
    findings: [
      "The authors report a target of 82,400 girls, 46,512 vaccinated and national coverage of 55.9%. The count divided by the target gives a different percentage.",
      "Coverage ranged from 37.3% at age 14 to 66.2% at age 11. By region, it ranged from 48.2% in Shiselweni to 60.1% in Manzini.",
      "The campaign vaccinated 182 girls on launch day and 5,832 on the second day.",
      "The authors describe confusion about eligibility and misinformation as barriers to vaccination.",
    ],
    whatItMeans: "The review shows who the campaign reached. It did not measure subsequent HPV infections or cervical cancer rates.",
    caveats: ["Ministry of Health staff who helped run the campaign were among the authors.", "The paper does not explain the mismatch in national coverage. The text gives no denominators for the age or regional percentages."],
    institutions: ["eswatini-ministry-of-health"], cancers: ["cervical"], related: [P_CX_COST],
    links: [doi("10.31557/apjcp.2025.26.6.1891", "Asian Pac J Cancer Prev 2025"), pubmed("40542751")] }),

  p({ id: P_CX_COST, asOf: "2026-12-13", name: "The economic burden of cervical cancer in Eswatini, 2018",
    journal: "PLoS One", year: 2021, doi: "10.1371/journal.pone.0250113", pmid: "33857233", authors: "Ngcamphalala C, Östensson E, Ginindza TG.", paperType: "observational",
    tldr: "The authors estimated that cervical cancer cost Eswatini about 19 million US dollars in 2018. Treatment for stages III and IV accounted for more than half.",
    summary: "The study used hospital and registry data to estimate what cervical screening, precancer and invasive cancer cost society in 2018. It included medical care, travel, time away from work and lost earnings from early deaths.",
    findings: [
      "The total estimate was $19,016,372. Varying costs by 25% in either direction gave a range of $14,262,279 to $23,770,465.",
      "Direct health care costs came to $13,742,301. Tables 5 and 9 list $928,355 for screening and biopsy, $941,616 for precancer treatment and follow-up, and $11,872,330 for invasive cancer.",
      "Among 268 women diagnosed with invasive cancer, the model assigned 54 to stage III and 161 to stage IV. Estimated treatment costs were $1,763,964 and $8,761,781 respectively.",
      "The model allowed $64,320 for patient and companion travel, $1,672,401 for time away from work and $3,537,350 for earnings lost to early deaths.",
    ],
    whatItMeans: "The largest estimated cost was care for advanced disease. The authors call for vaccination against human papillomavirus and screening. The study did not estimate how much either would save.",
    caveats: [
      "The estimates assume treatment followed national guidelines. Staging took place mainly in South Africa, where women also received treatment for later stages. The paper gives no separate total for care abroad.",
      "The abstract and results text give $94,161 for precancer care. The itemised costs in Table 5 add up to $941,616, the subtotal printed in both cost tables.",
      "The range reflects assumptions about costs and missed cases. The estimate for travel draws on interviews with 19 patients at one hospital.",
    ],
    institutions: ["eswatini-ministry-of-health"], cancers: ["cervical"], related: [P_PR_COST, P_HPV],
    links: [doi("10.1371/journal.pone.0250113", "PLoS One 2021"), pubmed("33857233")] }),

  p({ id: P_PR_COST, asOf: "2026-12-13", name: "The economic burden of prostate cancer in Eswatini, 2018",
    journal: "BMC Health Services Research", year: 2022, doi: "10.1186/s12913-022-07817-6", pmid: "35410213", authors: "Ngcamphalala C, Östensson E, Ginindza TG.", paperType: "observational",
    cohorts: [
      { name: "Prostate cancer cases", role: "study-cohort", from: "Eswatini National Cancer Registry", period: "2018", n: 90, unit: "patients",
        subgroups: [{ label: "Stage I", n: 10 }, { label: "Stage II", n: 17 }, { label: "Stage III", n: 23 }, { label: "Stage IV", n: 40 }] },
      { name: "Deaths attributed to prostate cancer", role: "study-cohort", from: "Eswatini National Cancer Registry", period: "2018", n: 31, unit: "patients",
        description: "The mortality calculation used the four deaths before age 60. The paper does not link deaths to individual cases." },
    ],
    tldr: "The authors estimated that prostate cancer cost Eswatini about 6.2 million US dollars in 2018. Radiotherapy was the largest single cost per patient. People travelled to South Africa for it.",
    summary: "The authors used national registry counts and the prices of tests and treatments to estimate the cost to society. The model included travel, a year of follow-up care, time away from work and lost earnings from early deaths.",
    findings: [
      "Table 6 gives a total of $6,181,497. Varying costs by 25% in either direction gave a range of $4,636,123 to $7,726,871.",
      "Of 90 cases, 10 were stage I, 17 stage II, 23 stage III and 40 stage IV. Table 6 gives treatment costs of $454,861, $772,278, $1,220,659 and $2,122,886 respectively.",
      "The model allowed $16,648 per patient for radiotherapy, $7,498 for chemotherapy and $5,959 for travel and lodging in South Africa.",
      "Of 31 deaths attributed to prostate cancer, four were in men younger than 60. The model counted lost earnings only up to that age.",
    ],
    whatItMeans: "The model puts a price on travel as well as care. The two latest stages had the same treatment cost per case. Stage IV cost more in total because more men had that diagnosis.",
    caveats: [
      "The model assumes care followed national guidelines and uses private prices. It draws on a breast cancer survey for travel to follow-up visits and earnings. The range reflects changes to assumptions about follow-up and missed cases.",
      "The abstract gives lower totals for stages III and IV than Table 6. The heading in Table 3 says 91 patients, but the stage counts add up to 90.",
      "The paper gives conflicting figures for sick leave, lost earnings from early deaths and years of work lost. It also uses different counts for follow-up care and travel without explaining the difference.",
    ],
    institutions: ["eswatini-ministry-of-health"], cancers: ["prostate"], related: [P_CX_COST],
    links: [doi("10.1186/s12913-022-07817-6", "BMC Health Serv Res 2022"), pubmed("35410213")] }),
];

/** Records behind /countries/sz/ (wave 15). */
export const recordsSZ: EntityInput[] = [...institutions, ...papers];
