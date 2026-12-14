import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Lesotho: the regulator and papers behind /countries/ls/ (wave 15) that the corpus did not hold. The corpus already
 * has the Ministry of Health (`lesotho-ministry-of-health`), the Senkatana Oncology Clinic (`senkatana-oncology-clinic`)
 * and the Action Against Cancer Association (`action-against-cancer-lesotho`), in
 * src/data/institutions/countries-2026-11-east-southern-africa.ts; those are linked here, not repeated.
 *
 * Sources, read raw on 16 November 2026: the Botswana Medicines Regulatory Authority's page on the Lesotho health
 * minister's visit (June 2026), The Reporter (27 March 2026), Newsday (4 September 2023), WHO's Country Planning Cycle
 * Database, WHO's list of regulators at maturity level 3 and 4 (August 2026) and the African Union's list of
 * ratifications of the African Medicines Agency treaty (19 September 2023). DOIs were resolved through Europe PMC, or
 * through Crossref for the South African Journal of Oncology paper, and the original findings were from the indexed
 * abstracts. The HPV vaccination survey was checked against PMC13034293 and its supplementary Table S1.
 *
 * Inbound links: the papers link one another and the regulator through `related`. The existing records
 * `lesotho-ministry-of-health` and `senkatana-oncology-clinic` should gain links to these (see the wave report).
 * The regulator's coordinates are an approximate Maseru city point, not a building position.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const BOMRA = "https://www.bomra.co.bw/lesotho-health-minister-leads-delegation-on-benchmarking-visit-to-bomra/";
const REPORTER_2026 = "https://www.thereporter.co.ls/2026/03/27/health-ministry-gets-m5m-for-drug-authority-offices/";
const NEWSDAY_2023 = "https://newsdayonline.co.ls/ministry-acknowledges-oversight-in-new-medicines-law/";
const WHO_CPCD = "https://extranet.who.int/cpcd/health-legislation/countries/les/thematic-highlights";
const WHO_ML3 = "https://cdn.who.int/media/docs/default-source/medicines/regulatory-systems/wla/list-of-nras-operating-at-ml3-and-ml4.pdf";
const AMA = "https://au.int/sites/default/files/treaties/36892-sl-TREATY_FOR_THE_ESTABLISHMENT_OF_THE_AFRICAN_MEDICINES_AGENCY.pdf";

const P_BARRIERS = "paper-ramathebane-barriers-cancer-services-lesotho-sajo-2024";
const P_TCM = "paper-sooro-traditional-medicine-senkatana-bmccmt-2024";
const P_HPV = "paper-zbelo-routine-hpv-vaccination-lesotho-bmjph-2026";
const P_DHS = "paper-wassie-cervical-screening-lesotho-dhs-bmcph-2025";
const P_COST = "paper-sefuthi-patient-costs-cervical-screening-lesotho-fph-2026";

const institutions: InstitutionInput[] = [
  i({ id: "lesotho-medicines-regulatory-authority", name: "Lesotho Medicines Regulatory Authority (LeMeRA)", aka: ["LeMeRA", "LeMERA", "Lesotho Medicines and Medical Devices Control Authority"],
    city: "Maseru", country: "LS", lat: -29.31, lng: 27.478, institutionType: "government",
    tldr: "The medicines regulator that Lesotho's parliament created by an Act of 2023. Reports in 2026 describe it as still being set up, and The Reporter quoted the health minister saying medicines were entering the country unregistered.",
    summary: "Parliament enacted the Lesotho Medicines and Medical Devices Control Authority Act, 2023 (Act No. 6 of 2023), as reported by Botswana's medicines regulator, which hosted a Lesotho delegation in June 2026. It reported the health minister as saying that the Act was a milestone towards a functional national regulatory authority, that the visit was part of efforts to establish the Lesotho Medicines Regulatory Authority and strengthen oversight of medical products, and that the authority was progressing towards operationalisation. The Reporter describes the authority as responsible for the safety, quality and efficacy of medicines and medical devices, and as awaiting regulations before it can operate. The Reporter wrote on 27 March 2026 that the National Assembly had approved M5 million for the Ministry of Health to build the authority's offices in the 2026/27 financial year, and quoted the minister as saying that medicines were entering the country unregistered with no fees paid and that the authority would employ pharmacists to oversee registration. Newsday reported on 4 September 2023 that the Act had recently been gazetted and that regulations under it were still to be made.\n\nBefore the Act, WHO's Country Planning Cycle Database records Lesotho's national health strategic plan for 2018/19 to 2022/23 as saying that slow enactment of the bill had left the country without a medicines regulatory authority. WHO's August 2026 list of regulators operating at maturity level 3 or 4 does not include Lesotho. The African Union's list dated 19 September 2023 gives 17 August 2022 as the date Lesotho ratified or acceded to the African Medicines Agency treaty. OnCo has not read the Act itself: the Government Gazette page refused a script. The coordinates are an approximate city point for Maseru.",
    programs: ["Registration and control of medicines and medical devices (under Act No. 6 of 2023; described in June 2026 as progressing towards operationalisation)"],
    institutions: ["lesotho-ministry-of-health", "who"],
    links: [
      { label: "Botswana Medicines Regulatory Authority: Lesotho health minister leads benchmarking visit (June 2026)", url: BOMRA },
      { label: "The Reporter: health ministry gets M5m for drug authority offices (27 March 2026)", url: REPORTER_2026 },
      { label: "Newsday: ministry acknowledges oversight in new medicines law (4 September 2023)", url: NEWSDAY_2023 },
      { label: "WHO Country Planning Cycle Database: Lesotho, health legislation highlights", url: WHO_CPCD },
      { label: "WHO: regulators operating at maturity level 3 and 4 (August 2026, PDF)", url: WHO_ML3 },
      { label: "African Union: signatures and ratifications of the African Medicines Agency treaty (19 September 2023, PDF)", url: AMA },
    ] }),
];

const papers: PaperInput[] = [
  p({ id: P_BARRIERS, name: "Barriers to cancer services reported by patients at the Senkatana oncology clinic, Lesotho",
    journal: "South African Journal of Oncology", year: 2024, doi: "10.4102/sajo.v8i0.291", authors: "Ramathebane MM, Sooro MA, Maja LJ, et al.", paperType: "observational", participants: 115,
    tldr: "A survey of 115 people with cancer at Lesotho's oncology clinic found that most faced practical and money barriers: services spread across several facilities, long queues, distance, and the cost of transport and tests.",
    summary: "Published as \"Quantitative exploration of barriers to access cancer services experienced by cancer patients in Lesotho\". A quantitative cross-sectional study at the Senkatana oncology clinic in Maseru, in which patients were interviewed with a structured questionnaire. Most of the authors are at the National University of Lesotho. The paper is indexed by Crossref, where its abstract was read; it was not found in Europe PMC.",
    findings: [
      "115 patients responded, 79.1% of them women.",
      "53.9% found it difficult to access cancer services because they had to use several health facilities in different areas, and all had to join long queues.",
      "Distance from health facilities was a challenge for 64.3%, and 66.1% had difficulty arranging transport; paying for transport, health care and diagnostic tests was a major constraint.",
    ],
    whatItMeans: "With one oncology clinic in the capital, the cost of cancer care in Lesotho falls on patients as travel, time and tests, and most heavily on people who do not live in Maseru.",
    caveats: ["One clinic and 115 patients; people who never reached the clinic are not counted.", "The abstract does not give the survey dates."],
    institutions: ["senkatana-oncology-clinic", "lesotho-ministry-of-health"], related: [P_TCM, P_COST],
    links: [doi("10.4102/sajo.v8i0.291", "S Afr J Oncol 2024")] }),

  p({ id: P_TCM, name: "Use of traditional and complementary medicine by cancer patients at the Senkatana oncology clinic, Lesotho",
    journal: "BMC Complementary Medicine and Therapies", year: 2024, doi: "10.1186/s12906-024-04388-3", pmid: "38561693", authors: "Sooro MA, Thoahlane TS, Ramathebane MV, Mputsoe KA.", paperType: "observational", participants: 50,
    tldr: "All 50 people interviewed at a cancer clinic in Lesotho said they used traditional or complementary medicine. Of those, 47 used it alongside conventional treatment and 48 said they had not told their care team.",
    summary: "Published as \"A preliminary, quantitative study on the use of traditional and complementary medicine by cancer patients seen at the Senkatana oncology clinic, Maseru, Lesotho\". A cross-sectional study in May and June 2023 using structured interviews, by the Department of Pharmacy of the National University of Lesotho with the Senkatana Oncology Clinic. Patients were aged 14 to 82; the commonest cancer among the men was prostate cancer and among the women cervical cancer.",
    findings: [
      "All 50 patients interviewed (24 women and 26 men) reported using traditional or complementary medicine.",
      "66% said they wanted to try everything that could help, and 94% used complementary medicine during the same period as conventional treatment.",
      "Some said they kept this use private because the clinic had advised them against taking other medicines. The paper does not say how many people answered the question about reasons for keeping it private.",
      "Of the 50 people interviewed, 27 were satisfied with the remedies and 47 reported no adverse effects. The authors reported that neither age nor gender predicted satisfaction.",
    ],
    whatItMeans: "Most people interviewed used other remedies during cancer treatment. The interviews cannot establish whether those remedies were safe or helped treat cancer.",
    caveats: ["The researchers interviewed 50 of a planned 80 people at one clinic. They chose people who were available to speak with them.", "The paper gives no numerical estimates for the analysis of age, gender and satisfaction."],
    institutions: ["senkatana-oncology-clinic"], related: [P_BARRIERS, "lesotho-medicines-regulatory-authority"],
    links: [doi("10.1186/s12906-024-04388-3", "BMC Complement Med Ther 2024"), pubmed("38561693")] }),

  p({ id: P_HPV, name: "HPV vaccination coverage and dropout between doses in Lesotho, 2024 national survey",
    journal: "BMJ Public Health", year: 2026, doi: "10.1136/bmjph-2025-003889", pmid: "41919196", authors: "Zbelo M, Chakauya JM, Maepe SA, et al.", paperType: "observational", participants: 279,
    tldr: "In Lesotho’s 2024 survey, an estimated 85% of girls aged 9 to 17 had received a first dose of the HPV vaccine and 52.9% a second. Second-dose coverage was 65% among girls in school and 40.8% among girls out of school.",
    summary: "In “Beyond campaigns: a national mixed-methods study on advancing routine HPV vaccination in Lesotho”, researchers visited 5,111 households from February to April 2024. They checked vaccination records at home when available and otherwise asked caregivers to recall the doses. They weighted coverage estimates to reflect the national population. In Butha-Buthe and Quthing they also interviewed girls, caregivers and people who helped deliver the programme.",
    sampleFlow: [
      { stage: "Households visited", n: 5111 },
      { stage: "Households that completed the interview", n: 4884 },
      { stage: "Eligible girls included in the survey", n: 279 },
    ],
    cohorts: [
      { name: "Girls aged 9 to 17 in the national survey", role: "study-cohort", n: 279, period: "February to April 2024", composition: "84.7% attended school and 15.3% were out of school. 61.1% lived in rural areas. Caregivers of 44.8% had at least a secondary education." },
      { name: "Interviews in Butha-Buthe and Quthing", role: "study-cohort", n: 15, subgroups: [
        { label: "Girls attending school", n: 3 }, { label: "Girls out of school", n: 2 },
        { label: "Caregivers", n: 5 }, { label: "Service providers", n: 5 },
      ] },
    ],
    findings: [
      "First-dose coverage was 86.5% among girls in school and 71.8% among those out of school. For the second dose, the 95% confidence intervals were 60.4% to 69.6% in school and 32.1% to 47.9% out of school.",
      "Second-dose coverage ranged from 45% in Quthing to 68% in Butha-Buthe. It was lower in rural areas than in towns.",
      "Girls whose caregivers had at least a secondary education had higher odds of receiving a second dose (adjusted odds ratio 1.9, 95% confidence interval 1.5 to 2.4). Trust in health workers and awareness of the vaccine were linked to receiving a first dose.",
      "The abstract reports that 43% of vaccinated girls could show a vaccination card. Families described missing information about when to return for another dose.",
    ],
    whatItMeans: "The survey found a gap in vaccination by school attendance. Delivering vaccines in schools can leave girls who are out of school harder to reach. The survey cannot establish why an individual girl missed a dose.",
    caveats: [
      "The authors report about 32% dropout. They do not give the counts behind that estimate, so it is unclear what share of girls who started the series missed the second dose.",
      "Caregivers may have misremembered doses. The survey included fewer eligible girls than planned. The text gives percentages by school attendance and district without group sizes. These estimates include earlier campaigns and differ from administrative coverage figures.",
    ],
    institutions: ["lesotho-ministry-of-health", "who"], cancers: ["cervical"], related: [P_DHS],
    links: [doi("10.1136/bmjph-2025-003889", "BMJ Public Health 2026"), pubmed("41919196")] }),

  p({ id: P_DHS, name: "Cervical cancer screening uptake in Lesotho in the 2024 Demographic and Health Survey",
    journal: "BMC Public Health", year: 2025, doi: "10.1186/s12889-025-23593-4", pmid: "40615793", authors: "Wassie M, Zegeye AF, Zeleke GA, et al.", paperType: "observational", participants: 3250,
    tldr: "In Lesotho's 2024 health survey, an estimated 38.9% of women in the analysis said a health worker had screened them for cervical cancer at least once. Nearly half the women surveyed had no screening information.",
    summary: "Published as \"Determinants of cervical cancer screening uptake in Lesotho: evidence from 2024 Demographic and Health Survey data\". The researchers used the 2024 Lesotho Demographic and Health Survey. Of 6,398 women surveyed, 3,116 had no information on screening. The authors report excluding a further 32 of the 3,282 with answers when weighting the sample by survey area. The final analysis included 3,250 women.",
    findings: [
      "The estimate for ever having been screened was 38.90% (95% confidence interval 37.20% to 40.60%). This estimate does not show how recently women were screened.",
      "After accounting for individual and community factors, each age group from 20 to 49 had higher odds of reporting screening than women aged 15 to 19. Women with primary or secondary schooling also had higher odds than women with no formal education, though the estimates were imprecise.",
      "Women in communities with high media exposure had higher odds of reporting screening than those in communities with low exposure (adjusted odds ratio 1.56, 95% confidence interval 1.05 to 2.32 in Table 2). The interval for individual media exposure included no difference.",
    ],
    whatItMeans: "About four in ten women in the analysis reported screening at some point in their lives. The survey cannot tell us whether media exposure led to screening.",
    caveats: ["Women without screening information may have had different experiences. Table 1 gives weighted group sizes. The counts answering yes and no do not add up to those sizes, so dividing one by the other would give misleading rates.", "The text gives 2.33 as the upper confidence limit for community media exposure. Table 2 gives 2.32. The text and table also differ slightly on the education estimates."],
    institutions: ["lesotho-ministry-of-health"], cancers: ["cervical"], related: [P_HPV, P_COST],
    links: [doi("10.1186/s12889-025-23593-4", "BMC Public Health 2025"), pubmed("40615793")] }),

  p({ id: P_COST, name: "What cervical cancer screening costs patients at the Senkatana centre, Lesotho",
    journal: "Frontiers in Public Health", year: 2026, doi: "10.3389/fpubh.2026.1888325", pmid: "42952594", authors: "Sefuthi T, Van Schalkwyk C, Nkonki L.", paperType: "observational", participants: 100,
    tldr: "At a centre in Maseru, a visit for cervical screening or treatment of precancer cost women about 21 international dollars on average, including the value of time lost. Of 97 women screened, 88 were asked to come back for results.",
    summary: "Published as \"A patient costing analysis of Lesotho's cervical cancer screening program\". Between January and November 2025, researchers interviewed 100 women visiting the Senkatana Cervical Cancer Center of Excellence for the first time. They counted costs to women and their caregivers and converted local currency to international dollars using 2024 purchasing power. Of the 100 women, 97 had screening and 3 had loop excision to treat precancer found at earlier screening.",
    findings: [
      "Of the 97 women screened, 46.4% had a Pap smear, 44.3% had an HPV DNA test and 9.3% had visual inspection with acetic acid. All 9 women who had visual inspection received results that day.",
      "The estimated wait for results averaged 32.4 days across screening tests, 33.8 days for HPV testing and 37.5 days for a Pap smear. Staff gave provisional return dates. The researchers did not track when women actually collected their results.",
      "The mean cost per visit was 21.4 international dollars (95% confidence interval 17.42 to 25.98). Transport and other indirect costs accounted for 52%, time and lost income for 44%, and medical costs for 4%. About 35% reported losing income.",
      "For women who would need treatment, the authors projected costs of 62.3 international dollars for the Pap smear route, 61.7 for HPV testing and 41.2 for visual inspection. These were about 17%, 17% and 11% of an average monthly wage, respectively.",
    ],
    whatItMeans: "The centre charged no fee for screening or treatment of precancer. Travel and time away from work still cost women money. Some paid a private laboratory to process Pap smears faster.",
    caveats: ["The survey missed women who could not get to the centre. Some women had trouble recalling how long they spent there.", "The projections assume three visits for Pap or HPV testing through treatment and two for visual inspection through treatment. The study measured costs at a single visit.", "The centre is linked to the Senkatana Oncology Clinic record because both are at Senkatana in Maseru. OnCo has not confirmed that they are one unit."],
    institutions: ["senkatana-oncology-clinic"], cancers: ["cervical"], related: [P_DHS, P_BARRIERS],
    links: [doi("10.3389/fpubh.2026.1888325", "Front Public Health 2026"), pubmed("42952594")] }),
];

/** Records behind /countries/ls/ (wave 15). */
export const recordsLS: EntityInput[] = [...institutions, ...papers];
