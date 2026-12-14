import type { EntityInput, InstitutionInput, PaperInput } from "@/lib/schema";

/**
 * Belize: the bodies and papers behind /countries/bz/ (wave 16) that the corpus did not hold. Each was written from
 * its own source, read raw on 16 November 2026: the National Health Insurance scheme's history, screenings and
 * co-payment pages; Amandala's report on the Belize Cancer Society's clinic, datelined 13 December 2021 and published on the 15th;
 * the society's own site at belizecancersociety.org (home, about, services and contact pages, found in the second check
 * on 16 November 2026; an address ending .org.bz did not resolve); and three papers whose DOIs were resolved through Europe PMC, with the figures in `findings`
 * taken from the indexed abstracts and, where marked, from the open full text at Europe PMC.
 *
 * Inbound links: the two institutions list each other and the clinic paper, the three papers list one another through
 * `related`, and each institution lists the existing
 * records for the Karl Heusner Memorial Hospital and the Ministry of Health and Wellness. Coordinates are approximate
 * city points, not building positions.
 */
const asOf = "2026-11-16";
type I = Omit<InstitutionInput, "kind" | "asOf">;
const i = (x: I): InstitutionInput => ({ kind: "institution", asOf, ...x });
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (id: string, label: string) => ({ label, url: `https://doi.org/${id}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

const NHI = "https://www.nhi.bz/";
const NHI_HISTORY = "https://www.nhi.bz/history-of-nhi/";
const NHI_SCREENINGS = "https://www.nhi.bz/screenings/";
const NHI_COPAY = "https://www.nhi.bz/copayment/";
const BCS_SITE = "https://www.belizecancersociety.org/";
const AMANDALA_BCC = "https://amandala.com.bz/news/cancer-center-opens-doors-in-belize-city";
const WONG = "paper-wong-cancer-time-to-care-belize-oncologist-2023";
const NEIBART = "paper-neibart-cervical-infrastructure-belize-jcogo-2021";
const MITTAL = "paper-mittal-cervical-screening-barriers-belize-ccc-2023";

const institutions: InstitutionInput[] = [
  i({ id: "nhi-belize", name: "National Health Insurance, Belize", aka: ["NHI Belize", "National Health Insurance Scheme (Belize)"],
    city: "Belmopan", country: "BZ", lat: 17.25, lng: -88.77, institutionType: "government", website: NHI,
    tldr: "Belize's public health insurance scheme, set up in 2000 under the Social Security Act. It buys a package of primary care, including screening for breast, cervical and prostate cancer, for people registered in the parts of the country it covers.",
    summary: "The scheme's own history says a National Health Insurance Scheme was established in 2000 through an amendment to the Social Security Act and began as a purchaser of health services with a pilot on the south side of Belize City in August 2001. It expanded to the Southern Region in January 2006 and rolled out to Corozal in 2015. It buys a defined package from registered public, private and non-governmental providers; the package was redefined to include screening for breast, cervical and prostate cancer. Members pay a 10% co-payment on some services, with exemptions. The scheme names a sustainable source of funding as the main obstacle to a national roll-out. A 2023 paper from the public oncology clinic in Belize City says the scheme covers basic diagnostic services and primary care, that patients pay for chemotherapy and scans, and that a regular stock of chemotherapy medicines was secured in 2021 in partnership with the scheme. The coordinates are an approximate Belmopan city point.",
    programs: ["Primary care package from registered providers (since 2001)", "Screening for breast, cervical and prostate cancer", "Co-payment of 10% on some services"],
    institutions: ["moh-belize", "khmh-belize", "belize-cancer-society"],
    keyPapers: [WONG],
    cancers: ["breast-cancer", "cervical", "prostate"],
    links: [
      { label: "National Health Insurance Belize: history of the scheme", url: NHI_HISTORY },
      { label: "National Health Insurance Belize: screenings", url: NHI_SCREENINGS },
      { label: "National Health Insurance Belize: co-payment", url: NHI_COPAY },
      doi("10.1093/oncolo/oyad030", "Wong et al., cancer demographics and time-to-care in Belize (The Oncologist 2023)"),
    ] }),

  i({ id: "belize-cancer-society", name: "Belize Cancer Society", aka: ["BCS"],
    city: "Belize City", country: "BZ", lat: 17.5, lng: -88.2, institutionType: "consortium", website: BCS_SITE,
    tldr: "A cancer charity in Belize, founded in 1996. In December 2021 it opened a clinic on Mercy Lane in Belize City where the Belize Cancer Center Dangriga gives consultations and chemotherapy, according to the newspaper Amandala.",
    summary: "Amandala reported, in an article datelined 13 December 2021, that the Belize Cancer Society owns a new cancer clinic on Mercy Lane, Belize City, and provides its administration, while the Belize Cancer Center Dangriga, a clinic operating at 11 Pine Street, Dangriga, since October 2008, delivers the consultations and chemotherapy; the Dangriga centre receives some sponsorship and asks patients to cover as much of their bill as they can. The 2023 paper from the public oncology clinic says work on a cancer registry in Belize dates back to a 2008 collaboration between the society and the Ministry of Health. A site at belizecancersociety.org that presents itself as the society's describes it as a non-governmental organisation of volunteers founded in 1996, gives an address on Mercy Lane, Belize City, and lists breast screening, Pap smears, prostate screening, counselling and support groups; some of its pages still hold placeholder text, and the pages read do not mention chemotherapy, so the clinic's current services should be confirmed with the society. The coordinates are an approximate Belize City point.",
    programs: ["Cancer clinic on Mercy Lane, Belize City (opened December 2021, with the Belize Cancer Center Dangriga)", "Work towards a cancer registry with the Ministry of Health (from 2008)"],
    institutions: ["khmh-belize", "moh-belize", "nhi-belize"],
    keyPapers: [WONG],
    links: [
      { label: "Belize Cancer Society: about", url: `${BCS_SITE}about` },
      { label: "Belize Cancer Society: services", url: `${BCS_SITE}services` },
      { label: "Amandala: Cancer Center opens doors in Belize City (published 15 December 2021)", url: AMANDALA_BCC },
      doi("10.1093/oncolo/oyad030", "Wong et al., cancer demographics and time-to-care in Belize (The Oncologist 2023)"),
    ] }),
];

const papers: PaperInput[] = [
  p({ id: WONG, name: "Cancer Demographics and Time-to-Care in Belize",
    journal: "The Oncologist", year: 2023, doi: "10.1093/oncolo/oyad030", pmid: "36928719", authors: "Wong W, Dickerson JC, Valtis YK, et al.", paperType: "observational", participants: 465,
    tldr: "Of 465 people seen at Belize’s public oncology clinic, 352 had enough information to determine cancer stage. Of those, 239 (68%) had stage 3 or 4 disease. The median time from first symptoms to biopsy was 130 days among patients with dates available.",
    summary: "A retrospective chart review at the oncology clinic of the Karl Heusner Memorial Hospital, Belize City, set up in 2018 by the hospital, the Ministry of Health and the charity Global Oncology. The authors describe it as the first report of clinic-based cancer statistics for Belize, a country without a cancer registry, and measure the time from a patient's first symptoms to biopsy and treatment. The open full text adds that radiotherapy is not available in the country, that many patients who can afford to travel go to Mexico and Guatemala, and that the National Health Insurance scheme covers basic diagnostic services and primary care.",
    findings: ["465 patients with cancer presented to the clinic from 2018 to 2022; breast cancer (28%) and cervical cancer (12%) were the most common.", "Of the 352 people with a recorded stage, 97 had stage 3 and 142 had stage 4 disease. Table 2 lists treatment intent for 460 people. For 97 (21%), the aim was cure.", "The authors report median waits from first symptoms of 130 days to biopsy and 189 days to chemotherapy. For breast cancer, the abstract reports 140 days to biopsy and 178 days to treatment.", "At the clinic itself, biopsy and the start of chemotherapy each took under 30 days from the first visit."],
    whatItMeans: "It gives Belize its first figures from its own patients, and shows that most of the delay comes before a person reaches the clinic.",
    caveats: ["The study covers one public clinic. Some patients had care elsewhere before reaching it. The records available differed by assessment.", "Symptom onset was reported by patients, and no outcomes such as survival are reported.", "The abstract and the full text give slightly different percentages for patients without insurance and without work (78% and 79%)."],
    cancers: ["breast-cancer", "cervical"], institutions: ["khmh-belize", "moh-belize", "nhi-belize", "belize-cancer-society"], related: [NEIBART, MITTAL],
    links: [doi("10.1093/oncolo/oyad030", "DOI"), pubmed("36928719")] }),

  p({ id: NEIBART, name: "Assessment of Cervical Cancer Prevention and Treatment Infrastructure in Belize",
    journal: "JCO Global Oncology", year: 2021, doi: "10.1200/go.21.00138", pmid: "34351814", authors: "Neibart SS, Smith TA, Fang JH, et al.", paperType: "observational",
    tldr: "A 2018 survey of Belize's public facilities for cervical cancer found one screening nurse or doctor for every 1,076 eligible women, half of the screening facilities offering cervical cytology only one day a week, and no radiotherapy anywhere in the country.",
    summary: "Health facility assessments were carried out in 2018 across all six districts of Belize, at the national pathology facility and 12 public facilities identified as critical to cervical cancer control, using a structured instrument covering staff, equipment, supplies and policies. The authors conclude that tertiary services are concentrated in the largest district and that screening, outreach and pathology are limited mostly by resources.",
    findings: ["The public screening workforce was 75 primary care nurses and physicians, one per 1,076 screening-eligible women, with 44% doing rural outreach.", "All six districts had screening. Of 12 screening facilities, six offered cervical cytology only one day a week and six offered visual inspection with acetic acid only one day a week.", "Colposcopy was available in three districts and loop excision in four; radical hysterectomy and chemotherapy in two; radiation therapy was unavailable.", "Of essential pathology equipment, 38.5% was present and working, 23% present but not working and 38.5% unavailable; 75% of supplies had been unavailable at least once in the previous 12 months."],
    whatItMeans: "It shows where a woman in Belize with an abnormal screening result could and could not be treated in the public system in 2018.",
    caveats: ["A snapshot from June 2018. Services may have changed since.", "The abstract says 35% of supplies were unavailable at the visit. The Results section says 35% were available. Both report that 75% were unavailable at least once in the preceding year.", "Rural health centres were not sampled, and only one facility in Toledo district was sampled."],
    cancers: ["cervical"], institutions: ["khmh-belize", "moh-belize"], related: [WONG, MITTAL],
    links: [doi("10.1200/go.21.00138", "DOI"), pubmed("34351814")] }),

  p({ id: MITTAL, name: "Barriers and facilitators to effective cervical cancer screening in Belize: a qualitative analysis",
    journal: "Cancer Causes & Control", year: 2023, doi: "10.1007/s10552-023-01703-0", pmid: "37165111", authors: "Mittal A, Neibart SS, Kulkarni A, et al.", paperType: "observational", participants: 64,
    tldr: "In Belize, people who worked in cervical screening described how long waits for results, busy clinics and difficult journeys could keep women from getting care, even when screening was free.",
    summary: "In June 2018, researchers interviewed 64 people involved in cervical screening across all six districts of Belize. They held 30 interviews with one person and 17 with two. They grouped the issues people raised by where they arose, from individual concerns to national policy.",
    findings: [
      "Table 1 counts 39 of 47 interviews (83%) in the public sector. The results say 78% of participants worked in that sector. The abstract applies that percentage to interviews.",
      "Interviewees described women losing trust when Pap test results were late. They also described fear of a cancer diagnosis, competing demands on staff, limited training and space, and difficulties reaching rural communities.",
      "Interviewees said that free public screening, dedicated rural outreach staff and sharing resources between public and private services helped women get screened.",
    ],
    whatItMeans: "The interviews point to a practical question for screening services. How will women get their results and reach follow-up care if a test is abnormal?",
    caveats: ["The researchers used ministry contacts and referrals to find people to interview. Nobody approached declined, but the sample may miss other views.", "No patients were interviewed. The study cannot tell us how often women faced each barrier.", "The stakeholder categories in the abstract differ from those in Table 1, where the ministry row has no count."],
    cancers: ["cervical"], institutions: ["moh-belize"], related: [WONG, NEIBART],
    links: [doi("10.1007/s10552-023-01703-0", "DOI"), pubmed("37165111")] }),
];

/** Records behind /countries/bz/ (wave 16). */
export const recordsBZ: EntityInput[] = [...institutions, ...papers];
