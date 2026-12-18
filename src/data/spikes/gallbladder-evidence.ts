import type { EntityInput, PairingInput, PaperInput, RoadmapInput, TermInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";
import { supplement } from "../supplement";
import { GB, asOf, ct, doi, pubmed } from "./gallbladder-evidence-shared";
import { gallbladderSurgeryPapers } from "./gallbladder-evidence-papers-surgery";
import { gallbladderEpidemiologyPapers } from "./gallbladder-evidence-papers-epidemiology";
import { gallbladderIdeas, gallbladderRoadmap } from "./gallbladder-evidence-roadmap";

/**
 * GALLBLADDER CANCER: EVIDENCE, HISTORY, ROADMAP AND IDEAS (the evidence file of the September 2026 deep dive).
 *
 * Every paper record carries verbatim metadata from the Europe PMC record read on 2026-09-24 (title, authors,
 * journal, year, DOI, PMID); summaries generally follow the indexed abstract. GAIN and POLCAGB use the full protocols and trial registries. Where
 * Europe PMC indexes no abstract (the ESMO guideline, the AJCC eighth-edition editorial, the Chilean programme
 * evaluation in the American Journal of Epidemiology) the record says so and carries no numbers. Registry dates
 * in the roadmap's watch list are quoted from ClinicalTrials.gov v2 records read the same day. Historical dates
 * come from indexed papers (Hardy 1993 for Langenbuch's 1882 cholecystectomy; Glenn and Hays 1954; Nevin 1976).
 *
 * The cancer this file patches is the `gallbladder` record (./gallbladder-core.ts). If the record is renamed,
 * change GB in ./gallbladder-evidence-shared.ts and nothing else.
 *
 * Papers the corpus already held are linked by id, not repeated: ABC-02, BILCAP, TOPAZ-1, KEYNOTE-966 and
 * DESTINY-PanTumor02 primaries, the HERIZON-BTC-01 primary (paper-harding-lancet-oncol) and the WHO 2019
 * digestive tumours classification (paper-who-2019-digestive-system-tumours-nagtegaal-histopathology-2020).
 * Terms and trials that ./gallbladder-core.ts and ./gallbladder-treatment.ts define in full (radical
 * cholecystectomy, gallbladder polyp, T2a versus T2b, HERIZON-BTC-01, NIFTY, S0809, OPT-IN, GAIN, POLCAGB,
 * ACTICCA-1) are supplemented here, not written twice (the 24 Sept 2026 review found both versions rendering).
 */

type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, tags: ["gallbladder-evidence"], ...x });
type Tm = Omit<TermInput, "kind" | "asOf">;
const term = (x: Tm): TermInput => ({ kind: "term", asOf, ...x });

const HERIZON_01_PAPER = "paper-harding-lancet-oncol";

// ======================= TERMS =======================
const terms: TermInput[] = [
  // incidental-gallbladder-cancer is a cancer subtype record in ./gallbladder-core; references resolve to it.
  // radical-cholecystectomy, t2a-versus-t2b and gallbladder-polyp are defined in ./gallbladder-core.ts; the evidence
  // papers behind them are attached below as supplements (see `termSupplements`).
  term({ id: "prophylactic-cholecystectomy", wikipediaChecked: "2026-09-25", name: "Prophylactic (preventive) cholecystectomy", aka: ["Preventive cholecystectomy", "Chilean GES cholecystectomy programme"], category: "Epidemiology & prevention",
    tldr: "Removing a gallbladder that contains stones before it causes trouble, in the hope of preventing a cancer that usually arises in a gallbladder with stones. Chile has run a national programme since 2006.",
    summary: "Because most gallbladder cancers arise in gallbladders with stones and chronic inflammation (gallstones are present in 80 percent of Indian patients; Dutta 2019), high-incidence countries have considered removing stone-bearing gallbladders preventively. In 2006 Chile's Explicit Health Guarantees (GES) programme guaranteed cholecystectomy for gallstones at ages 35 to 49; an evaluation published in 2024 counted 284,139 notifications since the programme began. Evaluations find national mortality falling before and after the programme and a faster fall in the targeted age group, but no clear break in the trend, and areas of high incidence are not always the areas of high uptake. Whether the operation should be targeted by region, ancestry or risk score rather than by age is the live question.",
    cancers: [GB], terms: ["screening", "overdiagnosis", "gallbladder-polyp"], institutions: ["falp-chile"], keyPapers: ["paper-samaniego-chile-ges-programme-evaluation-rev-med-chile-2024", "paper-mardones-frenz-chile-ges-mortality-rev-med-chile-2019"] }),
];

// ======================= SUPPLEMENTS: evidence attached to terms and trials other files define in full =======================
// Arrays append and de-duplicate on merge; scalars (tldr, summary, setting) stay with the full record (./gallbladder-core.ts,
// ./gallbladder-treatment.ts). Figures unique to this file's reading travel as notes.
const termSupplements: TermInput[] = [
  supplement<TermInput>({ id: "radical-cholecystectomy", kind: "term", aka: ["Revision surgery", "Liver bed resection with lymphadenectomy"],
    notes: ["Evidence: the Dutch registry associates re-resection with far longer survival in an unmatched comparison (median 52.6 versus 13.7 months; de Savornin Lohman 2020), and in the UK CAPBIL study 97.9 percent of liver resections for incidental cancer were segment 4b/5 resections (McClements 2026). Whether T1b and peritoneal-side T2a tumours need the liver resection is contested (Kim 2018; Kang 2021)."],
    terms: ["t2a-versus-t2b"], keyPapers: ["paper-de-savornin-lohman-re-resection-incidental-gallbladder-cancer-aso-2020", "paper-kim-t1b-gallbladder-cancer-international-jhbps-2018", "paper-mcclements-capbil-incidental-gallbladder-cancer-bjs-2026", "paper-pawlik-incidental-gallbladder-cancer-residual-disease-jgs-2007", "paper-ethun-re-resection-timing-incidental-gallbladder-cancer-jama-surg-2017", "paper-selvakumar-revision-surgery-timing-ipd-meta-analysis-hpb-2026"] }),
  supplement<TermInput>({ id: "t2a-versus-t2b", kind: "term", aka: ["T2 tumour location", "Hepatic-side gallbladder cancer", "Peritoneal-side gallbladder cancer"],
    notes: ["Evidence: five-year survival 42.6 versus 64.7 percent for hepatic-side versus peritoneal-side tumours among the 252 T2 cancers in Shindoh's 437-patient series (hazard ratio 2.7); meta-analyses put the prognostic gap at a hazard ratio of about 2.1 to 3.2 and suggest liver resection helps T2b but may be unnecessary for T2a (Kang 2021; Khan 2021), a question no randomised trial has yet answered."],
    keyPapers: ["paper-shindoh-t2-gallbladder-cancer-tumour-location-ann-surg-2015", "paper-kang-t2-gallbladder-cancer-location-meta-analysis-jcm-2021", "paper-khan-t2-gallbladder-cancer-liver-resection-meta-analysis-updates-surg-2021", "paper-lee-t2-gallbladder-cancer-surgical-strategy-aso-2015", "paper-chun-ajcc-8th-edition-hepatobiliary-aso-2018"] }),
  supplement<TermInput>({ id: "gallbladder-polyp", kind: "term", aka: ["Gallbladder polypoid lesion"], technologies: ["ultrasound"], terms: ["screening", "overdiagnosis"],
    notes: ["Natural history: polypoid lesions are found on more than 4 percent of adult abdominal ultrasound scans (5.8 percent in a 20-year Kaiser Permanente cohort), and among the 35,856 people with polyps in that cohort the cancer rate was 11.3 per 100,000 person-years and the share who developed cancer did not differ from people without polyps (0.053 against 0.054 percent), though the rate rose steeply at 10 mm or more (Szpakowski 2020); in the Dutch pathology archive the 1 cm threshold sorted neoplastic from non-neoplastic polyps only moderately well (Wennmacker 2019)."],
    keyPapers: ["paper-gallbladder-polyp-joint-guideline-eur-radiol-2022", "paper-szpakowski-gallbladder-polyps-20-year-cohort-jama-netw-open-2020", "paper-wennmacker-gallbladder-polyp-size-threshold-surg-endosc-2019", "paper-elmasry-gallbladder-polyp-malignancy-systematic-review-int-j-surg-2016",
      "paper-babu-gallbladder-polyps-2015", "paper-bhatt-gallbladder-polyps-2016", "paper-gurusamy-gallbladder-polyp-2009", "paper-fung-canadian-gallbladder-polyps-2026"] }),
];

// The trial records themselves live in ./gallbladder-treatment.ts (with UK sites, outcomes and NICE positions); this
// file attaches the paper records, institutions and cross-references its reading produced.
const trialSupplements: TrialInput[] = [
  supplement<TrialInput>({ id: "herizon-btc-01", kind: "trial", keyPapers: [HERIZON_01_PAPER, "paper-angerilli-her2-ihc-cish-biliary-hum-pathol-2026"] }),
  supplement<TrialInput>({ id: "nifty", kind: "trial", people: ["ghassan-abou-alfa"], related: ["abc-06"], keyPapers: ["paper-nifty-liposomal-irinotecan-lancet-oncol-2021"] }),
  supplement<TrialInput>({ id: "swog-s0809", kind: "trial", companies: ["swog"], related: ["bilcap", "polcagb"], keyPapers: ["paper-swog-s0809-adjuvant-chemoradiation-jco-2015", "paper-wang-adjuvant-chemoradiotherapy-nomogram-gallbladder-cancer-jco-2011"] }),
  supplement<TrialInput>({ id: "opt-in", kind: "trial", terms: ["neoadjuvant-adjuvant"], companies: ["ecog-acrin"], related: ["gain-igbc"], keyPapers: ["paper-varshney-neoadjuvant-incidental-gallbladder-cancer-systematic-review-ahbps-2025"],
    links: [doi("10.1245/s10434-021-10277-7", "Trial in progress, Ann Surg Oncol 2022")] }),
  supplement<TrialInput>({ id: "gain-igbc", kind: "trial", terms: ["neoadjuvant-adjuvant"], institutions: ["krankenhaus-nordwest"], related: ["opt-in"], keyPapers: ["paper-gain-trial-protocol-bmc-cancer-2020", "paper-varshney-neoadjuvant-incidental-gallbladder-cancer-systematic-review-ahbps-2025"] }),
  supplement<TrialInput>({ id: "polcagb", kind: "trial", terms: ["neoadjuvant-adjuvant"], keyPapers: ["paper-polcagb-protocol-bmj-open-2019"],
    notes: ["Registered with the Clinical Trials Registry India as CTRI/2016/08/007199; study completion is listed for 10 September 2027."] }),
  supplement<TrialInput>({ id: "acticca-1", kind: "trial", terms: ["neoadjuvant-adjuvant"], related: ["bilcap"], keyPapers: ["paper-mcclements-capbil-surgical-outcomes-gallbladder-cancer-hpb-2026"] }),
  // ARTEMIDE-Biliary01 is the existing registry record nct06109779 (pipeline-trials-wave6.ts); references point there.
];

/** Records owned by other files that mention gallbladder cancer without linking to it (backlinks found in the 24 Sept 2026 review). */
const backlinkSupplements: Spike["supplements"] = [
  { id: "gemcis-plus-io-btc", cancers: [GB] } satisfies { id: string } & Partial<PairingInput>,
  { id: "ctdna-tests", cancers: [GB] } satisfies { id: string } & Partial<RoadmapInput>,
];


// ======================= PAPERS =======================
const guidelines: PaperInput[] = [
  p({ id: "paper-esmo-biliary-tract-cancer-guideline-ann-oncol-2023", name: "Biliary tract cancer: ESMO Clinical Practice Guideline for diagnosis, treatment and follow-up",
    tldr: "The European oncology society's 2023 guideline for bile duct and gallbladder cancer, covering how the diseases are diagnosed, staged, operated on, treated with drugs and followed up.",
    summary: "ESMO Clinical Practice Guideline for biliary tract cancer, published in Annals of Oncology in 2023 by Vogel, Bridgewater, Edeline and colleagues for the ESMO Guidelines Committee. Europe PMC indexes no abstract for this article, so OnCo carries no figures from it; the guideline itself is open on the ESMO website and covers diagnosis, molecular testing, resection and adjuvant capecitabine, first-line gemcitabine-cisplatin with durvalumab, and later-line targeted options.",
    journal: "Annals of Oncology", year: 2023, doi: "10.1016/j.annonc.2022.10.506", pmid: "36372281",
    authors: "Vogel A, Bridgewater J, Edeline J, et al.", paperType: "guideline", changedPractice: true,
    findings: ["No abstract is indexed on Europe PMC; recommendations are read from the guideline itself."],
    whatItMeans: "This is the reference European standard against which UK and NHS practice for gallbladder cancer is compared; it treats gallbladder cancer within biliary tract cancer rather than as its own disease.",
    caveats: ["Gallbladder cancer recommendations are largely extrapolated from mixed biliary trials.", "Published before the zanidatamab approvals of 2024 and 2025."],
    links: [doi("10.1016/j.annonc.2022.10.506", "Ann Oncol 2023"), pubmed("36372281"), { label: "ESMO guidelines: gastrointestinal cancers", url: "https://www.esmo.org/guidelines/esmo-clinical-practice-guidelines-gastrointestinal-cancers" }],
    cancers: [GB, "cholangiocarcinoma", "biliary-tract-cancer"], institutions: ["esmo"], people: ["john-primrose", "juan-valle"], journals: ["annals-of-oncology"], related: ["esmo-guidelines"] }),
  p({ id: "paper-nccn-biliary-tract-cancers-v2-2025-jnccn-2025", name: "Biliary Tract Cancers, Version 2.2025, NCCN Clinical Practice Guidelines In Oncology",
    tldr: "The 2025 summary of the US NCCN guideline for gallbladder and bile duct cancers, focused on what to give after surgery and on drug treatment for advanced disease.",
    summary: "Journal summary of the NCCN Guidelines for Biliary Tract Cancers, version 2.2025, which cover gallbladder cancer, intrahepatic and extrahepatic cholangiocarcinoma. The panel meets at least yearly to review requests and new data; this manuscript focuses on the adjuvant chemotherapy and chemoradiation options and on the systemic treatment recommendations for advanced disease. The 2023 Insights paper (Benson et al., JNCCN 2023, PMID 37433432) recorded the split of the former Hepatobiliary Cancers guideline into separate Hepatocellular Carcinoma and Biliary Tract Cancers guidelines.",
    journal: "Journal of the National Comprehensive Cancer Network", year: 2025, doi: "10.6004/jnccn.2025.0042", pmid: "40930144",
    authors: "Benson AB, D'Angelica MI, Abrams T, et al.", paperType: "guideline", changedPractice: true,
    findings: ["Covers gallbladder cancer, intrahepatic and extrahepatic cholangiocarcinoma; this version's text concentrates on adjuvant chemotherapy and chemoradiation and on systemic treatment for advanced disease."],
    whatItMeans: "NCCN is the source of the category grades quoted on the gallbladder cancer page; the adjuvant section leans on BILCAP for capecitabine and on SWOG S0809 for chemoradiation after margin-positive or node-positive resection.",
    caveats: ["The full guideline requires free registration on nccn.org; the JNCCN article is a summary.", "The JNCCN full text refused a scripted read on 17 November 2026; the abstract does not name the trials the adjuvant section rests on.", "Adjuvant recommendations for gallbladder cancer rest on subgroup and single-arm data."],
    links: [doi("10.6004/jnccn.2025.0042", "JNCCN 2025"), pubmed("40930144"), { label: "NCCN Guidelines: Biliary Tract Cancers", url: "https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1517" }],
    cancers: [GB, "cholangiocarcinoma"], trials: ["bilcap", "swog-s0809"], journals: ["jnccn"], related: ["nccn"] }),
  p({ id: "paper-bsg-cholangiocarcinoma-guideline-gut-2023", name: "British Society of Gastroenterology guidelines for the diagnosis and management of cholangiocarcinoma",
    tldr: "The UK gastroenterology society's 2023 guideline for bile duct cancer, written with patient charities; there is no equivalent UK guideline written for gallbladder cancer.",
    summary: "Guideline commissioned by the British Society of Gastroenterology liver section, written by a multidisciplinary committee with patient and public representatives from AMMF (the Cholangiocarcinoma Charity) and PSC Support, with evidence graded in the AGREE II format. The recommendations are framed as guidance rather than protocol. Its scope is cholangiocarcinoma; a Europe PMC search on 24 September 2026 found no UK society guideline specific to gallbladder cancer, so UK gallbladder practice draws on this document, the ESMO guideline and NCCN.",
    journal: "Gut", year: 2023, doi: "10.1136/gutjnl-2023-330029", pmid: "37770126",
    authors: "Rushbrook SM, Kendall TJ, Zen Y, et al.", paperType: "guideline", changedPractice: true,
    findings: ["Multidisciplinary UK guideline for cholangiocarcinoma with patient representation and AGREE II grading; gallbladder cancer is outside its stated scope."],
    whatItMeans: "For a UK patient with gallbladder cancer the nearest national guideline is about a neighbouring disease; the UK and NHS page for gallbladder cancer names the gap.",
    caveats: ["Scope is cholangiocarcinoma, not gallbladder cancer.", "Guidance rather than protocol, by the authors' own framing."],
    links: [doi("10.1136/gutjnl-2023-330029", "Gut 2023"), pubmed("37770126")],
    cancers: ["cholangiocarcinoma", GB], people: ["juan-valle"], related: ["paper-esmo-biliary-tract-cancer-guideline-ann-oncol-2023"] }),
  p({ id: "paper-gallbladder-polyp-joint-guideline-eur-radiol-2022", name: "Management and follow-up of gallbladder polyps: updated joint guidelines between the ESGAR, EAES, EFISDS and ESGE",
    tldr: "The 2022 European rules for gallbladder polyps found on ultrasound: operate at 10 mm or more, operate at 6 to 9 mm if there are risk factors, scan again for two years otherwise, and stop watching tiny polyps in people without risk factors.",
    summary: "Update of the 2017 joint recommendations of the European Society of Gastrointestinal and Abdominal Radiology, the European Association for Endoscopic Surgery, the European Federation of the International Society of Digestive Surgery and the European Society of Gastrointestinal Endoscopy. Ultrasound is the primary investigation. Cholecystectomy is recommended for polypoid lesions of 10 mm or more (strong recommendation, low-quality evidence), for symptomatic polyps, and for 6 to 9 mm polyps with a risk factor: age over 60, primary sclerosing cholangitis, Asian ethnicity, or a sessile lesion including focal wall thickening over 4 mm.\n\nPolyps of 6 to 9 mm without risk factors, or 5 mm or less with risk factors, get ultrasound at 6 months, 1 and 2 years and are discharged if they have not grown; 5 mm or less without risk factors need no follow-up. Growth to 10 mm means surgery; growth of 2 mm or more within two years prompts multidisciplinary discussion; a polyp that disappears ends monitoring.",
    journal: "European Radiology", year: 2022, doi: "10.1007/s00330-021-08384-w", pmid: "34918177",
    authors: "Foley KG, Lahaye MJ, Thoeni RF, et al.", paperType: "guideline", changedPractice: true,
    findings: ["Cholecystectomy for polypoid lesions of 10 mm or more (strong recommendation, low-quality evidence).", "Cholecystectomy for 6 to 9 mm lesions with a risk factor: age over 60, primary sclerosing cholangitis, Asian ethnicity, sessile shape or wall thickening over 4 mm.", "Ultrasound at 6 months, 1 year and 2 years for 6 to 9 mm lesions without risk factors and 5 mm or smaller lesions with them; no follow-up for 5 mm or smaller lesions without risk factors.", "Growth to 10 mm: surgery; growth of 2 mm or more within two years: multidisciplinary review."],
    whatItMeans: "This is the polyp pathway UK radiologists and surgeons follow (a UK author, Foley, leads it). It is a surveillance-and-surgery guideline built on low to moderate quality evidence, and the Kaiser Permanente cohort published two years earlier questions whether following small polyps finds cancer at all.",
    caveats: ["Most recommendations rest on low to moderate quality evidence.", "The 10 mm threshold has only moderate accuracy for neoplasia (Wennmacker 2019)."],
    links: [doi("10.1007/s00330-021-08384-w", "Eur Radiol 2022"), pubmed("34918177")],
    cancers: [GB], technologies: ["ultrasound"], terms: ["gallbladder-polyp", "screening", "overdiagnosis"] }),
  p({ id: "paper-jshbps-biliary-tract-cancer-guidelines-2019-jhbps-2021", name: "Clinical practice guidelines for the management of biliary tract cancers 2019: The 3rd English edition",
    tldr: "Japan's surgical society guideline for bile duct, gallbladder and ampullary cancer, the only major guideline with a section on preventive treatment.",
    summary: "Third English edition of the Japanese Society of Hepato-Biliary-Pancreatic Surgery guidelines, first issued in 2007 and revised in 2014. Thirty-one clinical questions cover six topics: prophylactic treatment, diagnosis, biliary drainage, surgical treatment, chemotherapy and radiation therapy, graded with GRADE as strong (14 recommendations) or weak (14), with three questions left without a recommendation.",
    journal: "Journal of Hepato-Biliary-Pancreatic Sciences", year: 2021, doi: "10.1002/jhbp.870", pmid: "33259690",
    authors: "Nagino M, Hirano S, Yoshitomi H, et al.", paperType: "guideline", changedPractice: true,
    findings: ["31 clinical questions across six topics including prophylactic treatment.", "14 strong and 14 weak recommendations; three questions with no recommendation."],
    whatItMeans: "Japanese surgeons operate on gallbladder cancer far more often than UK surgeons and their guideline addresses prevention (pancreaticobiliary maljunction, polyps) as a clinical topic, which Western guidelines do not.",
    caveats: ["Surgical-society guideline; systemic therapy sections predate the immunotherapy trials.", "Evidence for many surgical questions is retrospective."],
    links: [doi("10.1002/jhbp.870", "J Hepatobiliary Pancreat Sci 2021"), pubmed("33259690")],
    cancers: [GB, "cholangiocarcinoma", "ampullary"], terms: ["radical-cholecystectomy", "prophylactic-cholecystectomy"] }),
];

const trialPapers: PaperInput[] = [
  p({ id: "paper-abc-06-folfox-second-line-lancet-oncol-2021", name: "Second-line FOLFOX chemotherapy versus active symptom control for advanced biliary tract cancer (ABC-06): a phase 3, open-label, randomised, controlled trial",
    tldr: "The UK trial that showed a second chemotherapy, FOLFOX, helps people with advanced bile duct or gallbladder cancer live a median of about a month longer once gemcitabine and cisplatin stop working, with one in four alive at a year instead of one in nine.",
    summary: "ABC-06 randomised 162 patients at 20 UK sites between March 2014 and January 2018, after progression on cisplatin and gemcitabine, to active symptom control with or without FOLFOX for up to 12 cycles. Median overall survival was 6.2 months (95 percent CI 5.4 to 7.6) with FOLFOX against 5.3 months (4.1 to 5.8); adjusted hazard ratio 0.69 (0.50 to 0.97), p=0.031. Survival at 6 and 12 months was 50.6 and 25.9 percent with FOLFOX against 35.5 and 11.4 percent. Grade 3 to 5 adverse events occurred in 69 versus 52 percent, with three chemotherapy-related deaths.",
    journal: "The Lancet Oncology", year: 2021, doi: "10.1016/S1470-2045(21)00027-9", pmid: "33798493",
    authors: "Lamarca A, Palmer DH, Wasan HS, et al.", paperType: "rct", participants: 162, changedPractice: true,
    findings: ["Median overall survival 6.2 vs 5.3 months; adjusted hazard ratio 0.69 (95 percent CI 0.50 to 0.97), p=0.031.", "Overall survival at 12 months 25.9 vs 11.4 percent; at 6 months 50.6 vs 35.5 percent.", "Grade 3 to 5 adverse events 69 vs 52 percent; three chemotherapy-related deaths."],
    whatItMeans: "FOLFOX became the guideline second-line option for gallbladder cancer on this trial. The gain is real but small, which is why later-line care now starts with a search for a HER2 or other targetable alteration.",
    caveats: ["Open-label trial with a symptom-control comparator.", "Gallbladder and ampullary cancers were included but not analysed as separate populations in the abstract."],
    links: [doi("10.1016/S1470-2045(21)00027-9", "Lancet Oncol 2021"), pubmed("33798493"), ct("NCT01926236")],
    cancers: [GB, "cholangiocarcinoma", "biliary-tract-cancer"], drugs: ["folfox"], trials: ["abc-06"], terms: ["os"], people: ["angela-lamarca", "juan-valle"], institutions: ["the-christie"], journals: ["lancet-oncology"] }),
  p({ id: "paper-nifty-liposomal-irinotecan-lancet-oncol-2021", name: "Liposomal irinotecan plus fluorouracil and leucovorin versus fluorouracil and leucovorin for metastatic biliary tract cancer after progression on gemcitabine plus cisplatin (NIFTY): a multicentre, open-label, randomised, phase 2b study",
    tldr: "In a Korean trial, adding liposomal irinotecan to fluorouracil delayed the growth of bile duct and gallbladder cancer after first chemotherapy: about seven months against six weeks on the first reading of the scans, and about four months against under two when the scans were read again with longer follow-up. It caused more low blood counts, and a German trial did not repeat the benefit.",
    summary: "NIFTY enrolled and analysed 174 patients at five South Korean academic centres between September 2018 and February 2020 to liposomal irinotecan 70 mg/m2 with fluorouracil and leucovorin, or fluorouracil and leucovorin alone, every two weeks. Median progression-free survival by blinded independent central review was 7.1 months (95 percent CI 3.6 to 8.8) against 1.4 months (1.2 to 1.5); hazard ratio 0.56 (0.39 to 0.81), p=0.0019. Grade 3 to 4 neutropenia occurred in 24 versus 1 percent and serious adverse events in 42 versus 24 percent, with no treatment-related deaths. These first figures were later revised: an updated analysis with extended follow-up and the scans re-read by three newly invited radiologists (Hyung and colleagues, JAMA Oncology 2023, PMID 36951834) put median progression-free survival at 4.2 months (2.8 to 5.3) against 1.7 months (1.4 to 2.6), hazard ratio 0.61 (0.44 to 0.86), p=0.004. The German NALIRICC trial of the same regimen in 100 patients (Lancet Gastroenterology and Hepatology 2024, PMID 38870977) found 2.6 against 2.3 months, hazard ratio 0.87 (0.56 to 1.35), which is not a statistically significant difference.",
    journal: "The Lancet Oncology", year: 2021, doi: "10.1016/S1470-2045(21)00486-1", pmid: "34656226",
    authors: "Yoo C, Kim KP, Jeong JH, et al.", paperType: "rct", participants: 174, changedPractice: false,
    findings: ["Median progression-free survival 7.1 vs 1.4 months at the first analysis; hazard ratio 0.56 (95 percent CI 0.39 to 0.81), p=0.0019.", "Updated analysis with re-read scans (JAMA Oncology 2023): 4.2 vs 1.7 months; hazard ratio 0.61 (0.44 to 0.86), p=0.004.", "Grade 3 to 4 neutropenia 24 vs 1 percent; serious adverse events 42 vs 24 percent."],
    whatItMeans: "A positive randomised phase 2 that the German NALIRICC trial failed to reproduce; guidelines list the regimen as an option, and the disagreement is a reminder that single-country phase 2 results in biliary cancer need replication.",
    caveats: ["Phase 2b with a progression-free survival endpoint, not survival.", "The 7.1-month figure in this paper was revised to 4.2 months when the scans were re-read for the 2023 update.", "Not reproduced by NALIRICC (2024)."],
    links: [doi("10.1016/S1470-2045(21)00486-1", "Lancet Oncol 2021"), pubmed("34656226"), doi("10.1001/jamaoncol.2023.0016", "Updated analysis, JAMA Oncol 2023"), doi("10.1016/S2468-1253(24)00119-5", "NALIRICC, Lancet Gastroenterol Hepatol 2024"), ct("NCT03524508")],
    cancers: [GB, "cholangiocarcinoma", "biliary-tract-cancer"], drugs: ["irinotecan", "fluorouracil"], trials: ["nifty", "naliricc"], terms: ["pfs"], people: ["ghassan-abou-alfa"], journals: ["lancet-oncology"] }),
  p({ id: "paper-swog-s0809-adjuvant-chemoradiation-jco-2015", name: "SWOG S0809: A Phase II Intergroup Trial of Adjuvant Capecitabine and Gemcitabine Followed by Radiotherapy and Concurrent Capecitabine in Extrahepatic Cholangiocarcinoma and Gallbladder Carcinoma",
    tldr: "In the only prospective trial of chemotherapy then radiotherapy after surgery for gallbladder or bile duct cancer, two in three patients were alive at two years, including those whose cancer had reached the cut edge, but there was no comparison group.",
    summary: "S0809 enrolled patients with extrahepatic cholangiocarcinoma or gallbladder carcinoma after radical resection with pT2 to 4, node-positive or margin-positive disease. Four cycles of gemcitabine and capecitabine were followed by capecitabine with radiotherapy (45 Gy to regional lymphatics, 54 to 59.4 Gy to the tumour bed). Of 79 eligible patients (68 percent cholangiocarcinoma, 32 percent gallbladder; 54 R0, 25 R1), 86 percent completed treatment. Two-year survival was 65 percent (95 percent CI 53 to 74): 67 percent after R0 and 60 percent after R1. Median overall survival was 35 months. Relapse was local in 14, distant in 24 and both in 9 patients. Grade 3 and 4 adverse effects occurred in 52 and 11 percent; one patient died of gastrointestinal haemorrhage.",
    journal: "Journal of Clinical Oncology", year: 2015, doi: "10.1200/JCO.2014.60.2219", pmid: "25964250",
    authors: "Ben-Josef E, Guthrie KA, El-Khoueiry AB, et al.", paperType: "observational", participants: 79, changedPractice: true,
    findings: ["Two-year overall survival 65 percent (95 percent CI 53 to 74); 67 percent after R0 and 60 percent after R1 resection.", "Median overall survival 35 months (R0 34, R1 35).", "Grade 3 adverse effects 52 percent, grade 4 11 percent; one treatment-related death."],
    whatItMeans: "This single-arm trial is why NCCN lists chemoradiation after a positive margin or involved nodes. The near-identical survival after R0 and R1 resection is suggestive but unproven; no randomised trial has followed, and the UK does not routinely offer it.",
    caveats: ["Single-arm phase 2 with a historical benchmark, not a randomised comparison.", "Only 25 gallbladder cancer patients."],
    links: [doi("10.1200/JCO.2014.60.2219", "J Clin Oncol 2015"), pubmed("25964250"), ct("NCT00789958")],
    cancers: [GB, "extrahepatic-cholangiocarcinoma"], drugs: ["gemcitabine", "capecitabine"], trials: ["swog-s0809"], terms: ["chemoradiation", "radiotherapy"], companies: ["swog"], journals: ["jco"], bottlenecks: ["b-surgery-radiation-innovation"] }),
  p({ id: "paper-topaz-1-three-year-survival-j-hepatol-2025", name: "Durvalumab plus chemotherapy in advanced biliary tract cancer: 3-year overall survival update from the phase III TOPAZ-1 study",
    tldr: "Three and a half years on, adding durvalumab to chemotherapy for advanced bile duct and gallbladder cancer still showed a survival edge, and about one in seven patients were alive at three years compared with one in fourteen on chemotherapy alone.",
    summary: "Exploratory update of TOPAZ-1 (685 randomised: 341 durvalumab plus gemcitabine-cisplatin, 344 placebo plus gemcitabine-cisplatin) at a median follow-up of 41.3 months. Median overall survival was 12.9 months (95 percent CI 11.6 to 14.1) against 11.3 months (10.1 to 12.5), hazard ratio 0.74 (0.63 to 0.87); 36-month survival was 14.6 versus 6.9 percent. Among the 82.6 percent who achieved disease control, 36-month survival was 17.0 versus 7.6 percent. Extended long-term survivors (alive at 30 months or more) were 17.0 percent of the durvalumab arm and 8.7 percent of the placebo arm and included every clinically relevant subgroup. Benefit held regardless of subsequent therapy, and serious adverse events in long-term survivors were comparable between arms.",
    journal: "Journal of Hepatology", year: 2025, doi: "10.1016/j.jhep.2025.05.003", pmid: "40381735",
    authors: "Oh DY, He AR, Qin S, et al.", paperType: "rct", participants: 685, changedPractice: false,
    findings: ["Median overall survival 12.9 vs 11.3 months; hazard ratio 0.74 (95 percent CI 0.63 to 0.87) at 41.3 months median follow-up.", "36-month overall survival 14.6 vs 6.9 percent.", "Extended long-term survivors 17.0 vs 8.7 percent."],
    whatItMeans: "The tail of long survivors is the case for chemo-immunotherapy in gallbladder cancer, where the median gain is under two months. Who lands in that tail is still unknown; no biomarker in the trial predicts it.",
    caveats: ["Exploratory, post hoc analysis.", "Gallbladder cancer is a subgroup of a mixed biliary population."],
    links: [doi("10.1016/j.jhep.2025.05.003", "J Hepatol 2025"), pubmed("40381735"), ct("NCT03875235")],
    cancers: [GB, "cholangiocarcinoma", "biliary-tract-cancer"], drugs: ["durvalumab", "gemcitabine-cisplatin"], trials: ["topaz-1"], terms: ["os"], people: ["juan-valle"], companies: ["astrazeneca"], related: ["paper-topaz-1-nejm-evidence-2022", "gemcis-plus-io-btc"] }),
  p({ id: "paper-polcagb-protocol-bmj-open-2019", name: "A phase III randomised clinical trial of perioperative therapy (neoadjuvant chemotherapy versus chemoradiotherapy) in locally advanced gallbladder cancers (POLCAGB): study protocol",
    tldr: "POLCAGB was designed to test whether adding radiotherapy before surgery helps people with locally advanced gallbladder cancer live longer.",
    summary: "The phase 3 protocol covers locally advanced gallbladder cancer that had not spread to distant sites and could not be removed at diagnosis. One group would receive four cycles of gemcitabine and cisplatin. The other would receive five weeks of radiotherapy with weekly gemcitabine, then two cycles of gemcitabine and cisplatin. Both groups would be assessed for surgery. The primary endpoint was overall survival. Secondary endpoints included progression-free survival, removal of the tumour with clear margins, early and late side effects, complications after surgery and quality of life.",
    journal: "BMJ Open", year: 2019, doi: "10.1136/bmjopen-2018-028147", pmid: "31253621",
    authors: "Engineer R, Patkar S, Lewis SC, et al.", paperType: "methods", changedPractice: false,
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02867865", url: ct("NCT02867865").url, statedIn: "abstract", relation: "primary-study" },
      { registry: "Clinical Trials Registry India", id: "CTRI/2016/08/007199", statedIn: "abstract", relation: "primary-study" },
    ],
    findings: ["The investigators planned to recruit 314 patients, 157 per group, allowing for 10 percent loss to follow-up.", "The study was designed to detect a 5.5-month increase in median overall survival from an assumed 11 months with chemotherapy alone."],
    whatItMeans: "ClinicalTrials.gov records 124 participants. The protocol explains the comparison but gives no results on whether adding radiotherapy helped.",
    caveats: ["The paper describes phase 3 and measures overall survival from the first treatment. ClinicalTrials.gov lists phase 2/3 and measures it from randomisation."],
    links: [doi("10.1136/bmjopen-2018-028147", "BMJ Open 2019"), pubmed("31253621"), ct("NCT02867865"), { label: "Full protocol", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6609079/" }],
    cancers: [GB], trials: ["polcagb"], terms: ["chemoradiation", "neoadjuvant-adjuvant"], institutions: ["tata-memorial"] }),
  p({ id: "paper-gain-trial-protocol-bmc-cancer-2020", name: "Neoadjuvant chemotherapy with gemcitabine plus cisplatin followed by radical liver resection versus immediate radical liver resection alone with or without adjuvant chemotherapy in incidentally detected gallbladder carcinoma after simple cholecystectomy or in front of radical resection of BTC (ICC/ECC) - a phase III study of the German registry of incidental gallbladder carcinoma platform (GR)- the AIO/ CALGP/ ACO- GAIN-trial",
    tldr: "GAIN was designed to test whether starting chemotherapy before surgery helps people with gallbladder or bile duct cancer live longer.",
    summary: "This randomised phase 3 trial included people whose cancer was found after gallbladder removal and who needed another operation. It also included people with resectable or borderline resectable bile duct cancer. One group would receive three cycles of gemcitabine and cisplatin before surgery and three afterwards. The other would have surgery first, with chemotherapy afterwards at the doctor's discretion. The primary endpoint was overall survival from randomisation. Quality of life was the main secondary endpoint. Others included progression-free survival, removal of the tumour with clear margins, side effects, complications and deaths within 30 and 90 days of surgery.",
    journal: "BMC Cancer", year: 2020, doi: "10.1186/s12885-020-6610-4", pmid: "32059704",
    authors: "Goetze TO, Bechstein WO, Bankstahl US, et al.", paperType: "methods", changedPractice: false,
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03673072", url: ct("NCT03673072").url, statedIn: "abstract", relation: "primary-study" },
      { registry: "EudraCT", id: "2017-004444-38", statedIn: "abstract", relation: "primary-study" },
    ],
    findings: ["The investigators planned to screen 333 people and randomly assign 300 to treatment, split equally between the two groups. They expected to be able to evaluate 272 patients."],
    whatItMeans: "ClinicalTrials.gov records 68 participants across both cancer types. This protocol gives no results on whether starting chemotherapy before surgery helped.",
    caveats: ["The abstract says the study would include 333 patients. The sample size calculation identifies 333 as the screening target and 300 as the randomisation target."],
    links: [doi("10.1186/s12885-020-6610-4", "BMC Cancer 2020"), pubmed("32059704"), ct("NCT03673072"), { label: "Full protocol", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7023745/" }],
    cancers: [GB, "cholangiocarcinoma"], trials: ["gain-igbc"], terms: ["incidental-gallbladder-cancer", "neoadjuvant-adjuvant"], institutions: ["krankenhaus-nordwest"], journals: ["bmc-cancer"], bottlenecks: ["b-trial-enrolment"] }),
];

export const gallbladderEvidencePapers: PaperInput[] = [...guidelines, ...trialPapers, ...gallbladderSurgeryPapers, ...gallbladderEpidemiologyPapers];
const ROADMAP = "gallbladder-cancer-roadmap";

// ======================= SPIKE =======================
const spike: Spike = {
  cancerId: GB,
  entities: [...terms, ...termSupplements, ...trialSupplements, ...gallbladderEvidencePapers, gallbladderRoadmap, ...gallbladderIdeas] as EntityInput[],
  supplements: backlinkSupplements,
  patch: {
    // History entries are dated from the indexed papers linked in the roadmap. The 2015 Shindoh, 2017 AJCC and 2022 polyp
    // guideline entries live in ./gallbladder-core.ts (with these papers as refs), so they are not repeated here.
    history: [
      { year: 1882, title: "Carl Langenbuch performs the first cholecystectomy", note: "Lazarus Hospital, Berlin, July 1882 (Hardy 1993; Traverso 1976). The operation for gallstones through which most gallbladder cancers are still discovered.", refs: ["radical-cholecystectomy", "incidental-gallbladder-cancer"] },
      { year: 1976, title: "Nevin stages gallbladder cancer by depth of invasion", note: "Sixty-six cases and 399 from the literature; essentially all found incidentally at gallstone surgery.", refs: ["paper-nevin-gallbladder-carcinoma-staging-cancer-1976", "tnm-staging"] },
      { year: 2006, title: "Chile guarantees preventive cholecystectomy for gallstones at ages 35 to 49", note: "The GES programme, a national prophylactic cholecystectomy policy against gallbladder cancer; a 2024 evaluation counted 284,139 notifications since it began.", refs: ["prophylactic-cholecystectomy", "paper-samaniego-chile-ges-programme-evaluation-rev-med-chile-2024"] },
      { year: 2007, title: "Residual disease found in 46 percent of re-resections for incidental cancer", note: "Pawlik and colleagues, six centres, 115 patients: the observational basis for re-resecting T1b or deeper tumours.", refs: ["paper-pawlik-incidental-gallbladder-cancer-residual-disease-jgs-2007", "radical-cholecystectomy"] },
      { year: 2015, title: "SWOG S0809: the only prospective adjuvant chemoradiation trial", note: "79 patients, two-year survival 65 percent; no randomised trial has followed.", refs: ["swog-s0809", "paper-swog-s0809-adjuvant-chemoradiation-jco-2015"] },
      { year: 2017, title: "Re-resection at four to eight weeks associated with longest survival", note: "Ethun and colleagues, ten US centres, 207 patients; a 2026 individual patient data meta-analysis found no survival difference between revision within four weeks and later.", refs: ["paper-ethun-re-resection-timing-incidental-gallbladder-cancer-jama-surg-2017", "paper-selvakumar-revision-surgery-timing-ipd-meta-analysis-hpb-2026"] },
      { year: 2021, title: "ABC-06 published: second-line FOLFOX", note: "Median overall survival 6.2 vs 5.3 months; one-year survival 25.9 vs 11.4 percent. NIFTY (liposomal irinotecan) published the same year.", refs: ["abc-06", "paper-abc-06-folfox-second-line-lancet-oncol-2021", "nifty"] },
      { year: 2023, title: "HERIZON-BTC-01 published; ESMO biliary tract cancer guideline", note: "Zanidatamab response rate 41.3 percent in HER2-positive disease after chemotherapy.", refs: ["herizon-btc-01", "paper-harding-lancet-oncol", "paper-esmo-biliary-tract-cancer-guideline-ann-oncol-2023"] },
      { year: 2025, title: "TOPAZ-1 three-year update; ctDNA residual disease shown prognostic after biliary resection", note: "36-month survival 14.6 vs 6.9 percent with durvalumab. Residual disease hazard ratios of 26 (2025) and 15.86 (2026) in two cohorts.", refs: ["paper-topaz-1-three-year-survival-j-hepatol-2025", "paper-yu-ctdna-early-recurrence-biliary-tract-cancer-jco-po-2025", "paper-malla-ctdna-resected-biliary-tract-cancer-esmo-gi-onc-2026"] },
      { year: 2026, title: "CAPBIL: first UK nationwide gallbladder cancer cohorts", note: "285 incidental cancers and 516 operated patients across 24 centres, 2014 to 2022; 67.7 percent of incidental cancers had liver resection.", refs: ["paper-mcclements-capbil-incidental-gallbladder-cancer-bjs-2026", "paper-mcclements-capbil-surgical-outcomes-gallbladder-cancer-hpb-2026"] },
    ],
    pipeline: ["opt-in", "gain-igbc", "polcagb", "nct06109779", ...gallbladderIdeas.map((i) => i.id)],
    openProblems: [
      "Adjuvant capecitabine's benefit is borrowed from BILCAP's mixed population; the UK CAPBIL cohort of 516 operated patients saw none in propensity-matched analysis, although its incidental-cancer paper reported longer survival, unmatched, in those who completed adjuvant chemotherapy. ACTICCA-1 and ARTEMIDE-Biliary01 are the tests.",
      "Residual disease blood tests are strongly prognostic after biliary resection but no trial acts on them.",
      "Prevention in high-incidence regions: Chile's prophylactic cholecystectomy programme has run since 2006 without an evaluable design; typhoid carriers have never been offered a trial.",
    ],
    terms: ["incidental-gallbladder-cancer", "radical-cholecystectomy", "t2a-versus-t2b", "gallbladder-polyp", "prophylactic-cholecystectomy"],
    trials: ["herizon-btc-01", "nifty", "swog-s0809", "opt-in", "gain-igbc", "polcagb", "acticca-1", "nct06109779"],
    related: [ROADMAP, "cholangiocarcinoma", "ampullary"],
    links: [
      { label: "ESMO Clinical Practice Guideline: biliary tract cancer (Ann Oncol 2023)", url: "https://doi.org/10.1016/j.annonc.2022.10.506" },
      // The polyp guideline (Foley 2022) is already among the core record's links.
      { label: "CAPBIL: incidental gallbladder cancer in the UK (Br J Surg 2026)", url: "https://doi.org/10.1093/bjs/znag050" },
    ],
  },
};

export default spike;
