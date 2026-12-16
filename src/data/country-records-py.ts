import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Paraguay: the public bodies and papers behind /countries/py/ (wave 11) that the corpus did not hold. Each was written
 * from its own primary source, read raw on 11 November 2026: Law 6266 of 2018 on comprehensive care for people with
 * cancer and Law 6788 of 2021 on DINAVISA (full text on the Biblioteca y Archivo Central del Congreso Nacional),
 * DINAVISA's 2025 annual report (PDF text), the Instituto Nacional del Cáncer's guidelines page, PAHO's April 2026 news
 * release on the imPACT Review and PAHO's 2021 report on its COVID-19 response in Paraguay (PDF text). DOIs were
 * resolved through Europe PMC and the figures in `findings` are taken from the indexed abstracts.
 *
 * Inbound links: the Ministry links INCAN, DINAVISA and the Instituto de Previsión Social, and each links the Ministry
 * back; the papers are linked through keyPapers. Coordinates are approximate city points, not building positions.
 */
const asOf = "2026-11-11";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const LEY_6266 = "https://www.bacn.gov.py/leyes-paraguayas/8708/ley-n-6266-de-atenci-n-integral-a-las-personas-con-c-ncer";
const LEY_6788 = "https://www.bacn.gov.py/leyes-paraguayas/9645/ley-n-6788-establece-la-competencia-atribuciones-y-estructura-org-nica-de-la-direcci-n-nacional-de-vigilancia-sanitaria";
const DINAVISA_2025 = "https://dinavisa.gov.py/wp-content/uploads/2026/03/Memoria-2025.pdf";
const INCAN_GUIAS = "https://incan.mspbs.gov.py/guias/";
const PAHO_IMPACT = "https://www.paho.org/es/noticias/24-4-2026-paraguay-identifica-brechas-oportunidades-respuesta-al-cancer-con-mision-impact";
const PAHO_COVID = "https://paho.org/sites/default/files/2021-05/OPSPARCOVID-19210002-spa.pdf";

const institutions: InstitutionInput[] = [
  i({ id: "paraguay-ministry-of-health", name: "Ministerio de Salud Pública y Bienestar Social, Paraguay", aka: ["MSPBS", "Ministry of Public Health and Social Welfare, Paraguay", "Ministerio de Salud Paraguay"],
    city: "Asunción", country: "PY", lat: -25.28, lng: -57.63, institutionType: "government", website: "https://www.mspbs.gov.py",
    tldr: "Paraguay's health ministry. Under Law 6266 of 2018 it is the authority for cancer care, runs the public network that PAHO says covers about 70% of Paraguayans, and administers the solidarity fund for cancer care.",
    summary: "The Ministerio de Salud Pública y Bienestar Social is the governing body of Paraguay's national health system. Law 6266 of 2018 on comprehensive care for people with cancer, promulgated on 27 December 2018 and published on 3 January 2019, makes it the authority applying the law, places the Instituto Nacional del Cáncer under it, and requires it to set a national list of anticancer and supportive medicines as part of the national essential medicines list, with treatment protocols built on that list. The law creates a Fondo Solidario para la Atención Integral de las Personas con Cáncer, administered by the Ministry, fed by state budget lines, 40% of the contribution that the FONACIDE public investment fund and the fund for excellence in education and research make to the national health fund, donations, 25% of the participation rate on the tobacco selective consumption tax and 25% of the selective consumption tax collected on alcoholic drinks. The coordinates are an approximate Asunción city point.\n\nPAHO's 2021 report on its COVID-19 response in Paraguay says about 70% of the population has health service coverage through the Ministry's network, 22% through the Instituto de Previsión Social and 5% through private insurers. In April 2026 an imPACT Review of the national cancer response was carried out by the IAEA, with technical support from PAHO/WHO, under the Ministry's coordination; PAHO's release names a vice-minister and the director of the national cancer control programme (PRONAC) as coordinators.",
    programs: ["Law 6266 of 2018 on comprehensive care for people with cancer", "Fondo Solidario para la Atención Integral de las Personas con Cáncer", "Programa Nacional de Control del Cáncer (PRONAC)", "Red Nacional de Atención a las Personas con Cáncer", "imPACT Review (April 2026)"],
    institutions: ["incan-paraguay", "dinavisa-paraguay", "ips-paraguay", "iaea", "who"],
    cancers: ["breast-cancer", "cervical"],
    keyPapers: ["paper-kasamatsu-hrhpv-paraguay-plosone-2019", "paper-codas-itapua-cancer-mortality-canep-2016", "paper-samudio-paediatric-cancer-network-paraguay-jpho-2015"],
    links: [
      { label: "Law 6266 of 2018 on comprehensive care for people with cancer (Congress library, full text)", url: LEY_6266 },
      { label: "PAHO: Paraguay identifies gaps and opportunities in its cancer response with the imPACT mission (25 April 2026)", url: PAHO_IMPACT },
      { label: "PAHO: response to COVID-19 in Paraguay (2021, PDF)", url: PAHO_COVID },
    ] }),

  i({ id: "incan-paraguay", name: "Instituto Nacional del Cáncer, Paraguay (INCAN)", aka: ["INCAN", "National Cancer Institute Paraguay"],
    city: "Capiatá", country: "PY", lat: -25.355, lng: -57.445, institutionType: "cancer-center", website: INCAN_GUIAS,
    tldr: "Paraguay's public cancer institute in Capiatá, near Asunción. By law it treats patients, keeps the national register of people with cancer and assesses cancer technologies; its site publishes the national cancer treatment guidelines.",
    summary: "Law 6266 of 2018 sets the Instituto Nacional del Cáncer up as a specialised technical body of the Ministry of Public Health and Social Welfare, led by a director general appointed by the minister. Its functions under article 6 include providing specialised cancer care, proposing technical standards and treatment protocols, assessing cancer health technologies for adoption on evidence and cost-effectiveness, administering the national register of people with cancer, running an integrated cancer information system and coordinating the national cancer care network. Article 12 makes every confirmed cancer diagnosis in the country notifiable. The coordinates are an approximate point for Capiatá.\n\nIts guidelines page publishes national guidelines for breast, invasive cervical and colorectal cancer and paediatric leukaemia, a national palliative care plan, a strategic plan for radiotherapy in Asunción, a radiotherapy quality assurance programme, and Ministry resolution 1127 of 2021, which makes multidisciplinary tumour boards compulsory in every institution of the national health system that treats cancer. IAEA's directory of radiotherapy centres, read on 16 November 2026 in an entry last updated in 2026, lists INCAN with three linear accelerators and brachytherapy. Volunteers from Health Volunteers Overseas reported that between 2012 and 2017 the wait to start radiotherapy for cervical cancer there fell from 2 to 3 months to 4 to 6 weeks.",
    programs: ["Specialised cancer care", "Registro Nacional de Personas con Cáncer (Law 6266, article 12)", "National cancer treatment guidelines", "Radiotherapy and brachytherapy", "Health technology assessment for cancer (Law 6266, article 6)"],
    institutions: ["paraguay-ministry-of-health", "iaea"],
    cancers: ["breast-cancer", "cervical", "colorectal"],
    keyPapers: ["paper-jacobson-incan-paraguay-cervical-radiotherapy-gore-2018"],
    links: [
      { label: "INCAN: oncology guidelines, plans and resolutions of Paraguay", url: INCAN_GUIAS },
      { label: "Law 6266 of 2018, articles 5, 6 and 12 (Congress library)", url: LEY_6266 },
      { label: "IAEA: Directory of Radiotherapy Centres (DIRAC), countries data", url: "https://dirac.iaea.org/Data/CountriesLight" },
    ] }),

  i({ id: "dinavisa-paraguay", name: "Dirección Nacional de Vigilancia Sanitaria, Paraguay (DINAVISA)", aka: ["DINAVISA", "National Directorate of Health Surveillance, Paraguay"],
    city: "Asunción", country: "PY", lat: -25.29, lng: -57.62, institutionType: "government", website: "https://dinavisa.gov.py",
    tldr: "Paraguay's medicines regulator. A 2021 law made it an autonomous public body that registers and controls medicines, medical devices and other health products, and its plan aims for recognition by PAHO as a regional reference authority.",
    summary: "Law 6788, promulgated on 23 August 2021 and published the next day, sets out the autonomy, powers and structure of the Dirección Nacional de Vigilancia Sanitaria, making it a public-law body with administrative autonomy and its own assets that relates to the executive through the Ministry of Public Health and Social Welfare. It regulates and controls medicines and other health products. The coordinates are an approximate Asunción city point.\n\nIts 2025 annual report lists among its strategic objectives accreditation by PAHO/WHO as a regional reference regulatory authority, which it does not yet hold; describes cooperation with Brazil's ANVISA and an agreement with Argentina's ANMAT on food standards; speaks of reliance strategies for regulatory decisions; and records its designation as coordinator of the network of pharmacovigilance focal points of the Americas. It also records a tool for setting retail prices of medicines.",
    programs: ["Health registration of medicines (registro sanitario)", "Pharmacovigilance and technovigilance", "Retail price setting for medicines", "Regulatory reliance and cooperation (ANVISA, ANMAT)"],
    institutions: ["paraguay-ministry-of-health", "anvisa", "anmat"],
    links: [
      { label: "Law 6788 of 2021 on DINAVISA (Congress library, full text)", url: LEY_6788 },
      { label: "DINAVISA: annual report 2025 (PDF)", url: DINAVISA_2025 },
    ] }),

  i({ id: "ips-paraguay", name: "Instituto de Previsión Social, Paraguay (IPS)", aka: ["IPS Paraguay", "Social Security Institute of Paraguay"],
    city: "Asunción", country: "PY", lat: -25.3, lng: -57.6, institutionType: "government", website: "https://www.ips.gov.py",
    tldr: "Paraguay's social security institute, which administers social insurance, provides health benefits to its insured members and runs its own hospital services. A 2021 PAHO report put its health coverage at 22% of Paraguayans.",
    summary: "The Instituto de Previsión Social is Paraguay's social security institute. Its stated mission is to administer social insurance and guarantee economic and health benefits to its insured members, and it runs its own health services, including the Hospital Central, which the IAEA's imPACT reviewers visited in April 2026. PAHO's 2021 report on its COVID-19 response in Paraguay gives its health coverage as 22% of the population, against about 70% covered by the Ministry's network and 5% by private insurers. Law 6266 of 2018 names it among the institutions of the national health system the cancer law applies to and gives it three seats, for oncology and haemato-oncology physicians, on the national advisory commission for comprehensive cancer care. The coordinates are an approximate Asunción city point.",
    programs: ["Social insurance with health benefits for insured members", "Hospital Central"],
    institutions: ["paraguay-ministry-of-health"],
    links: [
      { label: "Instituto de Previsión Social: mission (portal)", url: "https://portal.ips.gov.py/sistemas/ipsportal/" },
      { label: "PAHO: response to COVID-19 in Paraguay (2021, PDF)", url: PAHO_COVID },
      { label: "Law 6266 of 2018, articles 2 and 8 (Congress library)", url: LEY_6266 },
      { label: "PAHO: imPACT mission to Paraguay (25 April 2026)", url: PAHO_IMPACT },
    ] }),
];

const papers: PaperInput[] = [
  p({ id: "paper-kasamatsu-hrhpv-paraguay-plosone-2019", name: "Factors associated with high-risk HPV infection and high-grade cervical neoplasia: a population-based study in Paraguay",
    journal: "PLoS One", year: 2019, doi: "10.1371/journal.pone.0218016", pmid: "31246959", authors: "Kasamatsu E, Rodríguez Riveros MI, Soilan AM, et al.", paperType: "observational", participants: 5677,
    sampleFlow: [
      { stage: "Potentially eligible women aged 30 to 64 years identified in door-to-door census", n: 10773, excluded: [{ reason: "Excluded due to hysterectomy, pregnancy or postpartum, unavailability for pelvic exam, prior precancer treatment, no prior sexual intercourse, cervical cancer history or serious medical conditions", n: 691 }] },
      { stage: "Census-eligible women invited to participate", n: 10082 },
      { stage: "Women screened with Hybrid Capture 2 hrHPV test and Pap smear (4,984 census plus 693 invited via Universidad Nacional de Asunción)", n: 5677 },
      { stage: "High-risk HPV-positive women referred to colposcopy", n: 786 },
      { stage: "High-risk HPV-positive women with histopathological diagnosis", n: 694, excluded: [{ reason: "Without histopathological diagnosis", n: 92 }] },
    ],
    cohorts: [{
      name: "Central Department Paraguay ESTAMPA screening cohort",
      role: "study-cohort",
      from: "ESTAMPA study, Paraguay",
      n: 5677,
      period: "2014 to 2018",
      subgroups: [
        { label: "San Lorenzo district", n: 4354 },
        { label: "Itauguá district", n: 630 },
        { label: "Invited via Universidad Nacional de Asunción", n: 693 },
        { label: "One lifetime sexual partner", n: 1739 },
        { label: "hrHPV-positive", n: 786 },
        { label: "hrHPV-positive with histopathology", n: 694 },
      ],
    }],
    biomarkerDefinitions: [{
      name: "High-risk HPV DNA",
      method: "Hybrid Capture 2 chemiluminescent molecular hybridization assay on PreservCyt cervical samples",
      specimen: "Cervical sample in PreservCyt medium",
      positivity: "Relative light unit to cut-off ratio (RLU/CO) greater than 1.0",
      cutoffBasis: "established",
    }],
    studyDesign: {
      allocation: { method: "non-randomized", country: "Paraguay", sampling: "population-based", period: "2014 to 2018" },
      eligibility: { scope: "single-tumor-type", diseaseDefinition: "Women aged 30 to 64 years recruited in San Lorenzo and Itauguá districts plus Universidad Nacional de Asunción invitees, Central Department, Paraguay", ageRange: { min: 30, max: 64 } },
    },
    endpoints: [
      { name: "High-risk HPV infection status", role: "primary", endpointType: "biomarker", definition: "Hybrid Capture 2 RLU/CO greater than 1.0" },
      { name: "CIN2+ (CIN2, CIN3 or cervical cancer) among hrHPV-positive women", role: "primary", endpointType: "clinical", definition: "Highest-grade histopathological lesion on colposcopy-directed biopsy or LLETZ specimen" },
    ],
    tldr: "Among 5,677 women aged 30 to 64 in Paraguay's Central Department screened with an HPV test and a Pap smear, 13.8% carried a high-risk HPV type and 10.7% of HPV-positive women with histopathology had CIN2 or worse.",
    summary: "A cross-sectional population-based study within the ESTAMPA framework that screened 5,677 women aged 30 to 64 in two districts of the Central Department of Paraguay (San Lorenzo and Itauguá, plus 693 invitees from Universidad Nacional de Asunción) during 2014 to 2018 using the Hybrid Capture 2 high-risk HPV test and a Pap smear, interviewed participants about sociodemographic, reproductive and sexual risk factors, and referred HPV-positive women to colposcopy and biopsy.",
    findings: [
      "5,677 women aged 30 to 64 were screened with Hybrid Capture 2 and a Pap smear; 786 (13.8%, 95% CI 13.0 to 14.8) tested positive for high-risk HPV.",
      "High-risk HPV prevalence fell with age (21.1% at ages 30 to 34 down to 10.3% at 50 to 54 and 12.9% at 60 to 64; multivariable P-trend < 0.001) and rose with lifetime sexual partners (6 or more versus 1 partner: Table 3 multivariable OR 1.83, 95% CI 1.39 to 2.41, P-trend < 0.001).",
      "Among 1,739 women reporting one lifetime sexual partner, high-risk HPV odds increased with their current male partner's previous female partners, from multivariable OR 3.06 (95% CI 0.73 to 20.9) for 1 previous partner to 9.19 (95% CI 2.36 to 61.1) for 8 or more (P-trend < 0.001 excluding unknown).",
      "Among 694 high-risk HPV-positive women with histopathological diagnosis, 74 (10.7%, 95% CI 8.58 to 13.2) had CIN2 or worse (8 CIN2, 55 CIN3 and 11 cervical cancers).",
      "In high-risk HPV-positive women, CIN2 or worse was associated with more than 5 years or never since last Pap smear versus under 2 years (multivariable OR 3.00, 95% CI 1.67 to 5.47, P-trend < 0.001) and with 4 or more pregnancies versus 0 to 1 (multivariable OR 2.72, 95% CI 1.11 to 7.45, P-trend = 0.05).",
    ],
    whatItMeans: "It gives Paraguay its own population-based figures on high-risk HPV prevalence, precancer yield and underscreening risk for planning HPV-based cervical screening, rather than borrowing them from neighbouring countries.",
    caveats: [
      "Cross-sectional observational design in two convenience-selected districts of one department (Central, near Asunción) plus 693 university invitees; rural departments may differ.",
      "Ninety-two of 786 high-risk HPV-positive women (11.7%) lacked a histopathological diagnosis and were excluded from CIN2+ analyses; male partner sexual history relied on women's self-report with 1,301 of 1,739 answering unknown or not answering.",
      "Reporting discrepancies in the publication: Tables 1 to 5 print '30-69-year-old women' in their titles although eligibility, text and age rows cover 30 to 64 years; the abstract prints 95% CI 0.073 to 20.9 instead of 0.73 to 20.9 (Results and Table 4) for 1 previous male-partner female partner; Results prose prints multivariable OR 1.81 (95% CI 1.37 to 2.38) for 6 or more lifetime partners versus Table 3 multivariable OR 1.83 (1.39 to 2.41); Results prose prints CIN2+ mean age 40.2 versus 40.9 in Table 2; and Results prose states age was not significantly associated with CIN2+ despite Table 5 showing multivariable likelihood-ratio P = 0.03 and P-trend = 0.008 (with 0 of 48 cases at ages 60 to 64).",
    ],
    cancers: ["cervical"], links: [doi("10.1371/journal.pone.0218016", "DOI"), pubmed("31246959"), { label: "PMC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6597051/" }] }),

  p({ id: "paper-codas-itapua-cancer-mortality-canep-2016", name: "Cancer mortality in Itapúa, a rural province of Paraguay, 2003 to 2012",
    journal: "Cancer Epidemiology", year: 2016, doi: "10.1016/j.canep.2015.11.005", pmid: "26599413", authors: "Codas M, Pesch B, Adolphs M, et al.", paperType: "observational",
    tldr: "Death certificates from Itapúa in southern Paraguay recorded about 2,000 cancer deaths in ten years, with cancer of the uterus, mainly the cervix, the leading cancer death in women and lower recorded rates in remote districts, where causes of death were often ill-defined.",
    summary: "An analysis of death certificates in Itapúa, a rural department of about 500,000 people, calculating age-standardised cancer mortality rates for 2003 to 2012 and comparing central with remote districts, as a first step towards epidemiological data for cancer prevention in a region where only basic health care is provided.",
    findings: ["About 2,000 cancer deaths were recorded in the decade.", "Age-standardised mortality from all cancers was 90.9 per 100,000 men in central districts against 49.1 in remote districts, and 69.0 against 45.0 in women.", "Cause of death was ill-defined on 19.6% of death certificates, especially in remote areas and among older people.", "The uterus, mainly the cervix, was the leading cancer site in women (17.2 per 100,000 in central and 14.0 in remote districts); lung and prostate led in men."],
    whatItMeans: "Where there is no cancer registry, death certificates are the main count, and this shows how much they can miss in rural Paraguay.",
    caveats: ["The authors judge the true burden most likely underestimated, especially in remote regions and in children."],
    cancers: ["cervical", "lung-cancer", "prostate"], links: [doi("10.1016/j.canep.2015.11.005", "DOI"), pubmed("26599413")] }),

  p({ id: "paper-samudio-paediatric-cancer-network-paraguay-jpho-2015", name: "Building a national pediatric cancer center and network in Paraguay",
    journal: "Journal of Pediatric Hematology/Oncology", year: 2015, doi: "10.1097/MPH.0000000000000338", pmid: "25929610", authors: "Samudio A, Figueredo D, Lassaletta A, et al.", paperType: "observational",
    tldr: "Describes how Paraguay built its first paediatric cancer centre at the National University School of Medicine and a national referral network, and reports better survival and less treatment abandonment for childhood leukaemia after the network began.",
    summary: "A report of the challenges and solutions in building Paraguay's first paediatric cancer centre, at the National University School of Medicine, and the outcomes of the National Network for Pediatric Cancer, and the role of local, national and international contributors.",
    findings: ["Children with acute lymphoblastic leukaemia treated from 2008 to 2012 had higher 3-year survival and lower treatment abandonment than those treated from 2000 to 2007, before the network was established."],
    whatItMeans: "Faster referral and follow-up through a national network is one route other low-resource countries can copy for childhood cancer.",
    caveats: ["The abstract gives no survival percentages; the comparison is before and after, not randomised."],
    cancers: ["childhood-cancers"], links: [doi("10.1097/MPH.0000000000000338", "DOI"), pubmed("25929610")] }),

  p({ id: "paper-jacobson-incan-paraguay-cervical-radiotherapy-gore-2018", name: "Improving quality of care and timely access to radiation therapy for invasive cervical cancer at the National Cancer Institute Paraguay",
    journal: "Gynecologic Oncology Reports", year: 2018, doi: "10.1016/j.gore.2018.06.006", pmid: "29928685", authors: "Jacobson G, Chuang L, Pankow M", paperType: "observational",
    tldr: "Volunteer visits to Paraguay's national cancer institute between 2012 and 2017 coincided with more radiotherapy capacity, 3D planning, chemoradiation with brachytherapy, and the wait to start radiotherapy for cervical cancer falling from 2 to 3 months to 4 to 6 weeks.",
    summary: "A report, based on Health Volunteers Overseas site visits in 2012, 2013 and 2016 and a 2017 follow-up from the site, of interventions at the National Cancer Institute Paraguay to improve treatment quality and efficiency for cervical cancer, with an emphasis on radiotherapy quality and access.",
    findings: ["The wait to start radiotherapy fell from 2 to 3 months to 4 to 6 weeks.", "The centre moved from 2D to 3D planning and began offering concurrent chemoradiation including brachytherapy for locally advanced cervical cancer.", "By ASCO's resource-stratified guidelines the practice moved from a basic to an enhanced setting."],
    whatItMeans: "For women with cervical cancer at INCAN, more access to external beam radiotherapy and brachytherapy shortened the wait to start treatment.",
    caveats: ["A descriptive report by the volunteers involved, not a controlled study."],
    cancers: ["cervical"], institutions: ["incan-paraguay"], links: [doi("10.1016/j.gore.2018.06.006", "DOI"), pubmed("29928685")] }),
];

/** Records behind /countries/py/ (wave 11). */
export const recordsPY: EntityInput[] = [...institutions, ...papers];
