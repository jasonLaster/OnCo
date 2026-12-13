import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Saint Lucia: the bodies and papers behind /countries/lc/ (wave 16). The corpus held no Saint Lucian institution, so
 * four are added, each only as far as a source read raw on 16 November 2026 supports it: PAHO's release on the launch
 * of the National Cancer Registry (datelined 31 July 2026) and The Voice's report of the launch; the European Union
 * Delegation's press release on the Owen King European Union Hospital; PAHO's Health in the Americas profile; and the
 * two survivor papers, whose DOIs were resolved through Europe PMC and whose open full texts were read there. The
 * Government of Saint Lucia's own sites could not be reached, so no record rests on a Ministry page.
 *
 * Inbound links: the four institutions list one another, the Ministry and the patient group list the two papers, and
 * the papers list the institutions they name. Coordinates are approximate Castries city points, not building positions.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const PAHO_REGISTRY = "https://www.paho.org/en/news/6-8-2026-saint-lucia-launches-national-cancer-registry-strengthen-cancer-prevention-and-care";
const VOICE_REGISTRY = "https://thevoiceslu.com/?p=153650";
const PAHO_HIA = "https://hia.paho.org/en/country-profiles/saint-lucia";
const EU_OKEU = "https://www.eeas.europa.eu/sites/default/files/press_release_owen_king_european_union1_0.pdf";
const GICR_HUB = "https://gicr.iarc.fr/hub/caribbean/";
const IARC_FACTSHEET = "https://gco.iarc.who.int/media/globocan/factsheets/populations/662-saint-lucia-fact-sheet.pdf";
const DIRAC = "https://dirac.iaea.org/Data/CountriesLight";
const WHO_OOP_API = "https://ghoapi.azureedge.net/api/GHED_OOPSCHE_SHA2011?$filter=SpatialDim%20eq%20'LCA'";
const WHO_INTRO_API = "https://xmart-api-public.who.int/WIISE/MT_AD_INTRO_LONG?$filter=ISO_3_CODE%20eq%20'LCA'";
const AUGUSTE_2021 = "paper-auguste-access-cancer-care-saint-lucia-ijerph-2021";
const AUGUSTE_2022 = "paper-auguste-survivors-social-support-saint-lucia-ijerph-2022";

const institutions: InstitutionInput[] = [
  i({ id: "moh-saint-lucia", name: "Ministry of Health, Wellness and Nutrition, Saint Lucia", aka: ["Ministry of Health, Saint Lucia", "MOH Saint Lucia"],
    city: "Castries", country: "LC", lat: 14.01, lng: -60.99, institutionType: "government",
    tldr: "Saint Lucia's health ministry, which launched the island's National Cancer Registry in July 2026 with the Caribbean Public Health Agency, IARC and PAHO.",
    summary: "PAHO's release, datelined Castries, 31 July 2026, reports that the Ministry of Health, Wellness and Nutrition officially launched Saint Lucia's National Cancer Registry, and that the Minister committed the Government to sustaining it and integrating it into the wider health system. PAHO's country profile, whose health-system text cites sources to 2022, says health reforms aim at universally accessible and affordable care, that a World Bank-financed Health System Strengthening Project is to register at least 100,000 people in a national health scheme, and that the Owen King European Union Hospital is now operating. WHO's Global Health Expenditure Database puts out-of-pocket payment at 37.1% of health spending in 2023. OnCo could not reach the Ministry's own website on 16 November 2026, so this record rests on PAHO's account. The coordinates are an approximate Castries city point.",
    programs: ["National Cancer Registry (launched July 2026)", "HPV vaccination for girls and boys (since 2019, WHO data)", "Universal health coverage project"],
    institutions: ["okeu-hospital-saint-lucia", "saint-lucia-national-cancer-registry", "faces-of-cancer-saint-lucia"],
    keyPapers: [AUGUSTE_2021, AUGUSTE_2022],
    links: [
      { label: "PAHO: Saint Lucia launches National Cancer Registry (July 2026)", url: PAHO_REGISTRY },
      { label: "PAHO: Health in the Americas, Saint Lucia country profile", url: PAHO_HIA },
      { label: "WHO Global Health Expenditure Database: out-of-pocket share, Saint Lucia (API)", url: WHO_OOP_API },
      { label: "WHO: vaccine introduction rows for Saint Lucia (API)", url: WHO_INTRO_API },
    ] }),

  i({ id: "okeu-hospital-saint-lucia", name: "Owen King European Union Hospital (Castries)", aka: ["OKEU Hospital", "Owen King EU Hospital"],
    city: "Castries", country: "LC", lat: 14.01, lng: -60.99, institutionType: "hospital",
    tldr: "The hospital in Castries that took over all in-patient services from the Victoria Hospital on 27 March 2020. It was built with European Union funds and has 120 beds.",
    summary: "The European Union Delegation's press release (headed 7 April 2019, which looks like a misprint for 2020) says Saint Lucia completed the transition from the Victoria Hospital to the Owen King European Union Hospital on 27 March 2020, after out-patient services such as dialysis and physiotherapy began moving in 2018. The EU provided 36 million euros towards construction and a further 8 million for biomedical equipment and furniture. The hospital has two floors across four wings, operating theatres, an intensive care unit, a laboratory, 120 beds and radiology equipment including an MRI scanner; the Victoria Hospital was kept as a respiratory facility during the COVID-19 pandemic. PAHO's country profile describes the hospital as operational. OnCo found no primary source describing its oncology service, though one author of a 2021 paper gives the hospital's Department of Oncology as an address; IAEA DIRAC's public data, read on 16 November 2026, has no entry for Saint Lucia. The coordinates are an approximate Castries city point.",
    programs: ["In-patient and out-patient hospital care (120 beds)", "Radiology including MRI"],
    institutions: ["moh-saint-lucia", "saint-lucia-national-cancer-registry"],
    links: [
      { label: "European Union Delegation: Owen King European Union Hospital fully operational (press release, PDF)", url: EU_OKEU },
      { label: "PAHO: Health in the Americas, Saint Lucia country profile", url: PAHO_HIA },
      doi("10.3390/ijerph18094770", "Auguste et al., access to cancer care among survivors in Saint Lucia (Int J Environ Res Public Health 2021)"),
      { label: "IAEA DIRAC: radiotherapy equipment by country (read 16 November 2026)", url: DIRAC },
    ] }),

  i({ id: "saint-lucia-national-cancer-registry", name: "Saint Lucia National Cancer Registry", aka: ["National Cancer Registry (Saint Lucia)"],
    city: "Castries", country: "LC", lat: 14.01, lng: -60.99, institutionType: "research-institute",
    tldr: "Saint Lucia's cancer registry, launched by the health ministry in July 2026 to collect and report cancer data for the whole island. OnCo found no figures published by it yet.",
    summary: "PAHO's release, datelined 31 July 2026, describes the National Cancer Registry as a central system for the collection, analysis and reporting of cancer data on incidence, distribution, trends and outcomes, launched under the theme \"Data for Action: Building a Stronger Response to Cancer\" by the Ministry of Health, Wellness and Nutrition with PAHO, the Caribbean Public Health Agency and IARC. The Chief Medical Officer is reported as saying that preliminary data suggested a 33% fall in cancer incidence in 2025 which could not be explained without a population-based registry. The Voice reports that the Caribbean Public Health Agency had assessed the island's cancer registration systems. IARC's GLOBOCAN 2024 fact sheet still lists no country-specific incidence data for Saint Lucia. The coordinates are an approximate Castries city point.",
    programs: ["Cancer registration for Saint Lucia (launched July 2026)"],
    institutions: ["moh-saint-lucia", "okeu-hospital-saint-lucia", "iarc"],
    links: [
      { label: "PAHO: Saint Lucia launches National Cancer Registry (July 2026)", url: PAHO_REGISTRY },
      { label: "The Voice: Saint Lucia launches National Cancer Registry", url: VOICE_REGISTRY },
      { label: "IARC Global Initiative for Cancer Registry Development: Caribbean Hub", url: GICR_HUB },
      { label: "IARC: GLOBOCAN 2024 fact sheet, Saint Lucia (PDF)", url: IARC_FACTSHEET },
    ] }),

  i({ id: "faces-of-cancer-saint-lucia", name: "Faces of Cancer Saint Lucia", aka: ["FOCS"],
    city: "Castries", country: "LC", lat: 14.01, lng: -60.99, institutionType: "consortium",
    tldr: "A patient group in Saint Lucia, started in 2009, that supports people through cancer treatment free of charge and was a partner in what the authors describe as the first studies of cancer survivors' experience on the island.",
    summary: "A 2022 paper says Faces of Cancer Saint Lucia started in 2009 to assist patients going through cancer, has a membership of over 215 people including volunteers from rural communities, and offers its services free of charge: education, health fairs, emotional and spiritual support, and support during chemotherapy and after surgery. It was moving towards patient navigation. The group was one of the main organisations behind a community-based study of 50 cancer survivors in 2019 and 2020. OnCo did not find a website for the group, so this record rests on the two papers and dates from 2022. The 2021 paper gives its address as Tapion Ridge, Castries; the coordinates are an approximate Castries city point.",
    programs: ["Support for people with cancer (education, emotional support, chemotherapy and post-surgical support)", "Community-based research with cancer survivors"],
    institutions: ["moh-saint-lucia"],
    keyPapers: [AUGUSTE_2021, AUGUSTE_2022],
    links: [
      doi("10.3390/ijerph19116531", "Auguste et al., cancer survivors in Saint Lucia and social support (Int J Environ Res Public Health 2022)"),
      doi("10.3390/ijerph18094770", "Auguste et al., access to cancer care among survivors in Saint Lucia (Int J Environ Res Public Health 2021)"),
    ] }),
];

const papers: PaperInput[] = [
  p({ id: AUGUSTE_2021, name: "Difficulties in Accessing Cancer Care in a Small Island State: A Community-Based Pilot Study of Cancer Survivors in Saint Lucia",
    journal: "International Journal of Environmental Research and Public Health", year: 2021, doi: "10.3390/ijerph18094770", pmid: "33947123", authors: "Auguste A, Jones G, Phillip D, et al.", paperType: "observational", participants: 50,
    studyRole: "primary-report",
    sampleFlow: [
      { stage: "Eligible for the pilot survey", n: 67, excluded: [{ reason: "Declined", n: 4 }, { reason: "Agreed but were not interviewed", n: 13 }] },
      { stage: "Included in the analysis", n: 50 },
    ],
    cohorts: [{
      name: "Saint Lucia cancer care interviews", role: "study-cohort", n: 50, period: "May 2019 to August 2020",
      composition: "46 patients and 4 next of kin answered the survey.",
      subgroups: [{ label: "Recruited through key informants", n: 39 }, { label: "Recruited through Faces of Cancer Saint Lucia", n: 10 }, { label: "Recruited through a hospital or clinic", n: 1 }],
    }, {
      name: "Participants who reported how they paid for care", role: "study-cohort", n: 40, from: "Saint Lucia cancer care interviews",
      description: "Participants could name several sources of funding.",
    }],
    populationComposition: [
      { label: "Breast cancer", n: 26 }, { label: "Cancers of the female pelvis", n: 10 }, { label: "Prostate cancer", n: 9 }, { label: "Other cancers", n: 5 },
    ],
    studyLimitations: [
      { kind: "selection-bias", detail: "People who survived longer were more likely to be included." },
      { kind: "incomplete-data", detail: "The researchers estimated missing parts of dates when interview answers did not fill the gaps." },
    ],
    tldr: "In a Saint Lucia study of 50 people with cancer, 56% travelled abroad for care. Of the 40 who reported how they paid for care, 60% had help from family or friends.",
    summary: "Researchers asked about care from the first visit through treatment. They recruited people through community contacts, a cancer support group and health services. Interviews took place a median of 3.4 years after diagnosis. Participants said they had to leave Saint Lucia for radiotherapy or brachytherapy.",
    findings: [
      "General practitioners handled 52% of first visits. Of 159 tests and investigations, 111 took place in Saint Lucia, 46 abroad and 2 at an unspecified location.",
      "Reports on tissue and cell samples took an average of 4 weeks in Saint Lucia (27 tests) and 1.2 weeks abroad (10 tests), according to supplementary Table S7. The authors reported p = 0.0013.",
      "The median time from diagnosis to first treatment was 32 days. The middle half of reported waits ranged from 19 to 86 days.",
      "Supplementary Table S9 records 28 people travelling for tests and 23 for treatment. Some people named more than one destination. The United States, Martinique and Guyana were the most frequent treatment destinations.",
      "Of the 40 who reported how they paid for care, 38% named personal funds or savings and 38% named medical insurance.",
    ],
    whatItMeans: "The interviews show how families helped pay for care and why some patients travelled for tests or treatment.",
    caveats: [
      "This small convenience sample may underrepresent people who died soon after diagnosis. The researchers relied on recalled dates and sometimes filled in missing dates.",
      "The abstract describes 56% as travelling for treatment. The results say care more broadly. Supplementary Table S8 lists 11 people treated partly abroad, 12 entirely abroad and 18 only in Saint Lucia. Nine had no treatment or missing information.",
      "The questions about choosing a country had separate response counts for tests (26) and treatment (22). People could give more than one reason.",
    ],
    cancers: ["breast-cancer"], institutions: ["faces-of-cancer-saint-lucia"], related: [AUGUSTE_2022],
    links: [doi("10.3390/ijerph18094770", "DOI"), pubmed("33947123")] }),

  p({ id: AUGUSTE_2022, name: "Cancer Survivors in Saint Lucia Deeply Value Social Support: Considerations for Cancer Control in Under-Resourced Communities",
    journal: "International Journal of Environmental Research and Public Health", year: 2022, doi: "10.3390/ijerph19116531", pmid: "35682118", authors: "Auguste A, Cox S, Oliver JS, et al.", paperType: "observational", participants: 44,
    studyRole: "secondary-analysis",
    sampleFlow: [
      { stage: "Original Saint Lucia pilot interviews", n: 50 },
      { stage: "Answered at least one open-ended question", n: 44 },
    ],
    cohorts: [{
      name: "Interviews about the experience of cancer care", role: "reanalysis", n: 44, from: "Saint Lucia cancer care interviews",
      period: "May 2019 to August 2020", composition: "Three interviews were with caregivers or next of kin.",
      description: "The same interview could contribute to several questions.",
      subgroups: [{ label: "What made care easier", n: 39 }, { label: "What made care harder", n: 37 }, { label: "Suggestions for improvement", n: 41 }],
    }],
    populationComposition: [
      { label: "Breast cancer", n: 25 }, { label: "Cancers of the female pelvis", n: 8 }, { label: "Prostate cancer", n: 6 }, { label: "Other cancers", n: 5 },
    ],
    studyLimitations: [{ kind: "selection-bias", detail: "The researchers recruited through personal contacts and organisations. The interviews may miss other experiences of care." }],
    tldr: "In 44 interviews in Saint Lucia, people described how support groups, family and friends helped them through cancer care. They also wanted help paying for care and knowing what to do next.",
    summary: "Researchers revisited 44 of the 50 interviews from the earlier study. They asked what made care easier, what made it harder and how to improve it. Interviews took place about five years after diagnosis on average. Of the 44 people with cancer, 34 were women and 25 had breast cancer.",
    findings: [
      "There were 39 answers about what helped, 37 about what made care harder and 41 responses to the request for suggestions.",
      "Researchers identified 15 themes. Four came up across all three questions. These were support groups, help from family and friends, access to money, and education and guidance through care.",
      "For treatment abroad, 22 answered yes, 16 answered no and 6 had no recorded answer. For travel for tests, 27 answered yes, 14 answered no and 3 had no recorded answer.",
      "People who travelled described the strain of being away from family and local care providers.",
    ],
    whatItMeans: "Plans for care abroad need to take account of the time people spend away from those who support them.",
    caveats: [
      "These interviews came from the same small group as the earlier study. People recalling care years later may miss details.",
      "Three interviews were with caregivers or next of kin. The researchers found no additional themes unique to their answers.",
    ],
    cancers: ["breast-cancer"], institutions: ["faces-of-cancer-saint-lucia"], related: [AUGUSTE_2021],
    links: [doi("10.3390/ijerph19116531", "DOI"), pubmed("35682118")] }),
];

/** Records behind /countries/lc/ (wave 16). */
export const recordsLC: EntityInput[] = [...institutions, ...papers];
