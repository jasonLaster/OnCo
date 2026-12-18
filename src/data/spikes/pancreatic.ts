import type { Spike } from "./index";
import type { EntityInput } from "@/lib/schema";

const asOf = "2026-09-06";
const W = (s: string) => `https://en.wikipedia.org/wiki/${s}`;
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

const entities: EntityInput[] = [
  // ======================= DRUGS / REGIMENS =======================
  {
    id: "folfirinox", kind: "drug", name: "FOLFIRINOX / mFOLFIRINOX", modality: "Cytotoxic regimen", asOf: "2026-11-18", status: "standard-of-care", wikipedia: W("FOLFIRINOX"),
    tldr: "FOLFIRINOX is a four-drug chemotherapy combination that, in a 2011 trial, lengthened median survival in metastatic pancreatic cancer from 6.8 to 11.1 months compared with gemcitabine; a modified form is the standard chemotherapy after surgery and is also used before it.",
    summary: "Oxaliplatin, irinotecan, leucovorin, and 5-fluorouracil. PRODIGE 4/ACCORD 11 (2011): OS 11.1 vs 6.8 months versus gemcitabine in fit metastatic patients. Modified FOLFIRINOX (PRODIGE 24, 2018) became the adjuvant standard after resection with median OS ~54 months, and is also used before surgery for borderline-resectable disease. Toxicity (neutropenia, diarrhoea, neuropathy) restricts it to ECOG 0-1 patients. NALIRIFOX (liposomal irinotecan) is a 2024 variant for metastatic disease.",
    mechanism: "DNA crosslinking (oxaliplatin), topoisomerase-I inhibition (irinotecan), antimetabolite (5-FU with leucovorin modulation).",
    approvals: [{ region: "Global", year: 2011, indication: "Metastatic PDAC (PRODIGE 4 / ACCORD 11; component drugs generic)" }],
    technologies: ["cytotoxic-chemotherapy", "platinum", "topoisomerase-inhibitors"], cancers: ["pancreatic", "resectable-pdac", "borderline-resectable-pdac", "metastatic-pdac"], trials: ["prodige-24", "napoli-3", "nct06922591", "nct07255404"], links: [{ label: "Wikipedia", url: W("FOLFIRINOX") }],
  },
  {
    id: "nalirifox", kind: "drug", name: "NALIRIFOX (liposomal irinotecan + oxaliplatin + 5-FU/LV)", brand: "Onivyde regimen", modality: "Cytotoxic regimen", asOf: "2026-11-18", status: "approved",
    tldr: "NALIRIFOX is a version of FOLFIRINOX using a liposome-wrapped irinotecan, approved in 2024 as a first-line option for metastatic pancreatic cancer.",
    summary: "NALIRIFOX combines liposomal irinotecan, which gives prolonged exposure to the active metabolite SN-38, with oxaliplatin and 5-FU/leucovorin; it is a version of FOLFIRINOX built around the liposome-wrapped drug. It is a first-line option for metastatic pancreatic adenocarcinoma in patients fit enough for a multi-drug regimen. NAPOLI 3 (n=770) showed overall survival of 11.1 versus 9.2 months (HR 0.84) and PFS of 7.4 versus 5.6 months against gemcitabine plus nab-paclitaxel, and the FDA approved it on 13 February 2024 (Ipsen). The gain in median survival was 1.9 months, and the trial had no FOLFIRINOX arm, so whether it beats conventional FOLFIRINOX is unknown. The US label carries a boxed warning for severe neutropenia and severe diarrhoea. For a newcomer, it is four-drug pancreatic chemotherapy with a longer-acting irinotecan.",
    mechanism: "Liposomal irinotecan (prolonged SN-38 exposure) with oxaliplatin and 5-FU/leucovorin.",
    approvals: [{ region: "US", year: 2024, indication: "First-line metastatic pancreatic adenocarcinoma" }, { region: "EU", year: 2016, indication: "Onivyde second line after gemcitabine (authorised 14 October 2016); first-line NALIRIFOX indication added by a 2024 variation (committee opinion March 2024)" }],
    technologies: ["cytotoxic-chemotherapy", "topoisomerase-inhibitors", "platinum"], companies: ["ipsen"], cancers: ["pancreatic", "metastatic-pdac"], trials: ["napoli-3"],
    links: [{ label: "OncLive: FDA approves NALIRIFOX", url: "https://www.onclive.com/view/fda-approves-frontline-nalirifox-for-metastatic-pancreatic-adenocarcinoma" }], terms: ["prodrug"],
  },
  {
    id: "gemcitabine-nab-paclitaxel", kind: "drug", name: "Gemcitabine + nab-paclitaxel", brand: "Gemzar + Abraxane", modality: "Cytotoxic regimen", asOf: "2026-11-18", status: "standard-of-care", wikipedia: W("Gemcitabine"),
    tldr: "Gemcitabine plus nab-paclitaxel is the gentler of the two standard chemotherapy backbones for pancreatic cancer, and the base on which most new drugs are being tested.",
    summary: "MPACT (2013): OS 8.5 vs 6.7 months versus gemcitabine alone. Preferred for less fit patients; the control or backbone arm in PANOVA-3 (TTFields), zoldonrasib first-line combinations, and CLDN18.2 and other add-on trials. Gemcitabine monotherapy (1997) was the standard for 14 years before FOLFIRINOX.",
    mechanism: "Nucleoside analogue (gemcitabine) plus albumin-bound taxane that may deplete stroma and increase gemcitabine delivery.",
    approvals: [{ region: "US", year: 2013, indication: "First-line metastatic pancreatic adenocarcinoma (nab-paclitaxel label)" }],
    technologies: ["cytotoxic-chemotherapy"], cancers: ["pancreatic", "locally-advanced-pdac", "metastatic-pdac"], drugs: ["paclitaxel"], trials: ["panova-3", "nct05257993", "nct04589234"], links: [{ label: "Wikipedia", url: W("Gemcitabine") }],
  },
  {
    id: "zoldonrasib", trials: ["nct07805954", "nct07621718", "nct07777822", "nct06445062", "nct07397338", "nct06922591"], kind: "drug", name: "Zoldonrasib", code: "RMC-9805", modality: "Small-molecule RAS(ON) G12D-selective inhibitor", asOf: "2026-11-18", status: "phase-3",
    tldr: "A drug aimed specifically at KRAS G12D, the single most common mutation in pancreatic cancer. Early combination data in 2026 showed half of 30 second-line patients responding, and three phase 3 trials are recruiting.",
    summary: "Revolution Medicines' covalent tri-complex inhibitor of KRAS G12D(ON). Breakthrough Therapy designation in previously treated G12D NSCLC (reported January 2026). At ESMO GI 2026, zoldonrasib plus daraxonrasib in previously treated RAS G12D metastatic PDAC (60 patients, cutoff 9 Feb 2026): ORR 50% and DCR 97% in the second-line cohort of 30, median PFS 9.6 months; ORR 47% in the 30 treated third line or later; grade ≥3 treatment-related events 35% (rash, anaemia, stomatitis). First line, zoldonrasib with mFOLFIRINOX (n=22) gave ORR 82% and with gemcitabine/nab-paclitaxel (n=31) 61%. Phase 3 trials RASolute 305 (with chemotherapy) and RASolute 309 (with daraxonrasib) followed.",
    mechanism: "Cyclophilin-A-mediated tri-complex that covalently engages the G12D mutant aspartate and blocks effector binding in the active state.",
    targets: ["kras"], technologies: ["kras-inhibitors"], companies: ["revolution-medicines"], cancers: ["pancreatic", "metastatic-pdac", "nsclc", "colorectal"], drugs: ["daraxonrasib"], pathways: ["ras-mapk"],
    links: [{ label: "Revolution Medicines, ESMO GI 2026", url: "https://ir.revmed.com/news-releases/news-release-details/revolution-medicines-presents-phase-12-clinical-data-zoldonrasib" }, { label: "OncLive report", url: "https://www.onclive.com/view/zoldonrasib-combinations-show-compelling-antitumor-activity-in-ras-g12d-mutant-metastatic-pdac" }, { label: "Targeted Oncology, 9 January 2026: FDA breakthrough therapy designation in KRAS G12D NSCLC", url: "https://www.targetedonc.com/view/zoldonrasib-earns-fda-breakthrough-therapy-status-in-kras-g12d-mutant-nsclc" }],
  },
  {
    id: "elironrasib", trials: ["nct07397338", "nct06162221", "nct06128551"], links: [{ label: "ClinicalTrials.gov: trials of Elironrasib", url: "https://clinicaltrials.gov/search?intr=RMC-6291" }, { label: "Revolution Medicines pipeline", url: "https://www.revmed.com/pipeline/" }], kind: "drug", name: "Elironrasib", code: "RMC-6291", modality: "Small-molecule RAS(ON) G12C-selective inhibitor", asOf: "2026-11-18", status: "phase-2",
    tldr: "A next-generation KRAS G12C drug that hits the active form of the protein, from the same company as daraxonrasib.",
    summary: "Elironrasib is a covalent tri-complex inhibitor that binds KRAS G12C in its active, GTP-bound (ON) state, unlike the first-generation drugs sotorasib and adagrasib, which trap the inactive OFF state. Hitting the active protein is intended to produce deeper, more durable responses and to overcome the adaptive RAS reactivation that limits OFF-state inhibitors. It is being tested alone and with daraxonrasib, the pan-RAS(ON) inhibitor from the same company, in non-small-cell lung cancer, colorectal cancer and the roughly 1 to 2% of pancreatic cancers that carry G12C. Its registered trials are phase 1 and phase 1/2 (ClinicalTrials.gov, read 18 November 2026); the company's pipeline page, read the same day, also lists a phase 3 trial with other drugs in first-line metastatic non-small-cell lung cancer, RASolve 307, as ongoing, with study details still to come and no registry record found. It has no approval yet, and whether ON-state inhibition delivers a clinically meaningful advantage over the approved G12C drugs is the open question. For a newcomer, it is a next-generation KRAS G12C drug that hits the switched-on form of the protein.",
    mechanism: "Covalent tri-complex inhibitor of KRAS G12C in the GTP-bound state.",
    targets: ["kras"], technologies: ["kras-inhibitors"], companies: ["revolution-medicines"], cancers: ["nsclc", "colorectal", "pancreatic", "kras-g12c-pdac"], pathways: ["ras-mapk"],
  },
  {
    id: "mrtx1133", links: [{ label: "ClinicalTrials.gov NCT05737706: MRTX1133 in KRAS G12D-mutant advanced solid tumours (phase 1, terminated)", url: "https://clinicaltrials.gov/study/NCT05737706" }, { label: "Hallin et al., anti-tumour efficacy of a non-covalent KRAS G12D inhibitor (Nature Medicine 2022)", url: "https://doi.org/10.1038/s41591-022-02007-7" }, { label: "Wang et al., identification of MRTX1133, the first non-covalent, potent and selective KRAS G12D inhibitor (Journal of Medicinal Chemistry 2022)", url: "https://doi.org/10.1021/acs.jmedchem.1c01688" }], kind: "drug", name: "MRTX1133", modality: "Small-molecule non-covalent KRAS G12D inhibitor", asOf: "2026-11-18", status: "phase-1",
    tldr: "MRTX1133 was the first potent chemical tool against KRAS G12D, and proved the mutation could be drugged even though it lacks the reactive handle G12C has.",
    summary: "MRTX1133 is a non-covalent small molecule that binds the switch-II pocket of KRAS G12D and inhibits both the ON and OFF states; because G12D lacks the reactive cysteine that G12C drugs exploit, it needed a different, high-affinity chemistry. It was the first potent chemical tool against KRAS G12D, a common driver in pancreatic cancer, and it produced marked tumour regression in eight of 11 pancreatic xenograft models (Nature Medicine 2022). The phase 1 trial (NCT05737706), run by Mirati Therapeutics, gave it by mouth, as the registry record's measures of oral dosing show. It was terminated in March 2025 after 63 participants, the registry giving formulation challenges as the reason, while covalent RAS(ON) competitors advanced. No results are posted on the registry. Its lasting importance is as proof that G12D can be drugged, opening the door to oral and pan-RAS successors. For a newcomer, it showed that a KRAS mutation once thought undruggable can be hit.",
    mechanism: "Non-covalent binder to the switch-II pocket of KRAS G12D, inhibiting both ON and OFF states.",
    targets: ["kras"], technologies: ["kras-inhibitors"], companies: ["bms"], cancers: ["pancreatic", "metastatic-pdac", "colorectal"], pathways: ["ras-mapk"],
  },
  {
    id: "eli-002-7p", kind: "drug", name: "ELI-002 7P", modality: "Off-the-shelf lymph-node-targeted KRAS peptide vaccine", asOf: "2026-11-18", status: "phase-2",
    tldr: "A ready-made vaccine against the seven commonest KRAS mutations, given after pancreatic cancer surgery. Its phase 2 missed the main goal in 2026 but showed signs of activity.",
    summary: "Elicio's amphiphile peptides (7 mKRAS antigens) plus CpG adjuvant, engineered to drain to lymph nodes. Phase 1 AMPLIFY-201, which tested the earlier two-peptide version ELI-002 2P, induced mKRAS-specific T cells in 21 of 25 patients, with tumour biomarker (ctDNA or serum marker) responses in 21 of 25. Randomised phase 2 AMPLIFY-7P (adjuvant PDAC, results June 2026, published in Nature Medicine in October 2026) did not meet its primary DFS endpoint in the intent-to-treat population (median 23.8 versus 21.2 months, HR 0.85, P = 0.53; 96 vaccinated, 48 observed); landmark analyses reported ~14% absolute DFS benefit during active treatment, which did not reach significance at 6 months (HR 0.55, P = 0.056). The paper gives it the name camupepimut. Elicio is refining a phase 3 strategy around R0-resected patients.",
    mechanism: "Albumin-binding lipid tails carry mutant-KRAS peptides to lymph nodes for dendritic cell presentation.",
    targets: ["kras"], technologies: ["shared-antigen-vaccine", "mrd-testing"], companies: ["elicio-therapeutics"], cancers: ["pancreatic", "resectable-pdac", "colorectal"], trials: ["amplify-7p"],
    links: [{ label: "Elicio AMPLIFY-7P results (June 2026)", url: "https://elicio.com/press_releases/elicio-therapeutics-reports-results-from-phase-2-amplify-7p-study-and-outlines-refined-phase-3-development-strategy-for-eli-002-7p-in-adjuvant-pancreatic-cancer/" }, { label: "AMPLIFY-7P, George 2026 (Nature Medicine)", url: "https://doi.org/10.1038/s41591-026-04734-7" }, { label: "AMPLIFY-201, Pant 2024 (Nature Medicine)", url: "https://doi.org/10.1038/s41591-023-02760-3" }],
  },

  // ======================= TRIALS =======================
  {
    id: "rasolute-302", kind: "trial", name: "RASolute 302", nct: "NCT06625320", phase: "3", status: "positive", yearReported: 2026, sponsor: "Revolution Medicines", asOf,
    setting: "Metastatic PDAC after one prior line of chemotherapy: daraxonrasib vs investigator's choice chemotherapy",
    tldr: "The trial in which daraxonrasib nearly doubled median survival in previously treated metastatic pancreatic cancer, 13.2 against 6.7 months with chemotherapy, presented in the ASCO 2026 plenary.",
    summary: "500 patients, 60 sites on the registry. Topline 13 April 2026; presented by Brian Wolpin (Dana-Farber) at the ASCO 2026 plenary (31 May) with simultaneous NEJM publication. Median OS 13.2 vs 6.7 months (HR 0.40, 95% CI 0.30 to 0.53, p<0.0001) in the primary and final analysis; median PFS 7.2 vs 3.6 months (HR 0.49). The NDA (220910) was received by the FDA on 17 July 2026 and approved on 26 August 2026 as Rasonque for metastatic pancreatic adenocarcinoma after at least one prior systemic therapy or when multi-agent therapy is unsuitable. The European Medicines Agency's human medicines committee recommended authorisation on 15 October 2026 for use after at least one prior systemic therapy; the European Commission's decision had not been published on 17 November 2026. First-line (RASolute 303) and adjuvant (RASolute 304) trials follow.",
    result: "OS 13.2 vs 6.7 months, HR 0.40.",
    drugs: ["daraxonrasib"], cancers: ["pancreatic", "metastatic-pdac"], targets: ["kras"], technologies: ["kras-inhibitors"], institutions: ["dana-farber"],
    links: [ct("NCT06625320"), { label: "FDA approval notice (26 Aug 2026)", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-daraxonrasib-metastatic-pancreatic-adenocarcinoma" }, { label: "Revolution Medicines announcement", url: "https://ir.revmed.com/news-releases/news-release-details/daraxonrasib-demonstrates-unprecedented-overall-survival-benefit" }, { label: "JCO abstract LBA5", url: "https://ascopubs.org/doi/10.1200/JCO.2026.44.17_suppl.LBA5" }, { label: "EMA: Rasonque, committee opinion of 15 October 2026", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/rasonque" }],
  },
  {
    id: "napoli-3", technologies: ["cytotoxic-chemotherapy", "platinum", "topoisomerase-inhibitors"], kind: "trial", name: "NAPOLI 3", nct: "NCT04083235", phase: "3", status: "positive", yearReported: 2023, sponsor: "Ipsen", asOf,
    keyPapers: ["paper-napoli-3-ugt1a1-safety"],
    setting: "First-line metastatic PDAC: NALIRIFOX vs gemcitabine + nab-paclitaxel",
    tldr: "The first head-to-head trial of the two chemotherapy backbones, won narrowly by the four-drug regimen.",
    summary: "NAPOLI 3, trial NCT04083235 sponsored by Ipsen and reported in 2023, was the first head-to-head trial of the two chemotherapy backbones for first-line metastatic pancreatic cancer, comparing NALIRIFOX, the four-drug regimen built on liposomal irinotecan, with gemcitabine plus nab-paclitaxel. It randomised 770 patients and met its primary overall survival endpoint, with a narrow but statistically significant advantage and a clearer gain in progression-free survival, leading to FDA approval of NALIRIFOX in February 2024. OnCo links it to pancreatic ductal adenocarcinoma, to NALIRIFOX and gemcitabine plus nab-paclitaxel, to Zev A. Wainberg, and to the bottleneck of cold tumours; the result is consistent in direction with PRODIGE 4 for FOLFIRINOX. Critics note the absence of a modified FOLFIRINOX arm, so whether the new regimen beats the older four-drug standard is the open question.",
    result: "OS 11.1 vs 9.2 months, HR 0.83 (95% CI 0.70 to 0.99) in the Lancet report and 0.84 on the US label; PFS HR 0.69.",
    drugs: ["nalirifox", "gemcitabine-nab-paclitaxel"], cancers: ["pancreatic", "metastatic-pdac"], links: [ct("NCT04083235")], people: ["zev-wainberg"],
  },
  {
    id: "prodige-24", technologies: ["cytotoxic-chemotherapy", "platinum", "topoisomerase-inhibitors"], kind: "trial", name: "PRODIGE 24 / CCTG PA6", nct: "NCT01526135", phase: "3", status: "positive", yearReported: 2018, sponsor: "UNICANCER / CCTG", asOf,
    keyPapers: ["paper-prodige-24-five-year-outcomes-jama-oncol-2022"],
    setting: "Adjuvant therapy after resection of PDAC: mFOLFIRINOX vs gemcitabine",
    tldr: "After pancreatic cancer surgery, people fit enough for modified FOLFIRINOX lived longer on that treatment than on gemcitabine.",
    summary: "PRODIGE 24, run with the Canadian Cancer Trials Group as CCTG PA6, trial NCT01526135 and reported in 2018, showed that giving modified FOLFIRINOX after pancreatic cancer surgery prolongs survival in fit patients compared with gemcitabine. It randomised 493 patients and met its primary disease-free survival endpoint, and the overall survival benefit held in a five-year update in 2022, establishing modified FOLFIRINOX as the adjuvant standard for patients fit enough to receive it. OnCo links it to pancreatic ductal adenocarcinoma, to the FOLFIRINOX drug record and to Thierry Conroy, and the result is consistent with APACT for gemcitabine and nab-paclitaxel, which showed a smaller effect, and with the neoadjuvant PREOPANC-2 comparison. Whether the same regimen should be given before surgery rather than after is the open question. FOLFIRINOX has its own page.",
    result: "At the five-year update, median disease-free survival was 21.4 months with modified FOLFIRINOX versus 12.8 with gemcitabine (HR 0.66). Median overall survival was 53.5 versus 35.5 months (HR 0.68).",
    drugs: ["folfirinox"], cancers: ["pancreatic", "resectable-pdac"], links: [ct("NCT01526135")], people: ["thierry-conroy"],
  },
  {
    id: "preopanc", kind: "trial", name: "PREOPANC-1", nct: "NTR3709", phase: "3", status: "mixed", yearReported: 2022, sponsor: "Dutch Pancreatic Cancer Group", asOf,
    keyPapers: ["paper-preopanc-neoadjuvant-chemoradiotherapy-long-term-jco-2022"],
    setting: "Resectable and borderline-resectable PDAC at 16 Dutch centres: neoadjuvant gemcitabine-based chemoradiation (36 Gy in 15 fractions), surgery and adjuvant gemcitabine vs upfront surgery and adjuvant gemcitabine",
    tldr: "The Dutch trial testing whether treating before surgery beats operating first. Chemoradiation first fell short at the primary analysis but won at five years, with one in five patients alive against one in fifteen.",
    summary: "PREOPANC-1 randomised 246 patients between 2013 and 2017. The primary analysis (JCO 2020) gave median OS 16.0 vs 14.3 months (HR 0.78, p 0.096), short of significance, with a higher R0 resection rate (71% vs 40%) and better disease-free survival; the long-term analysis (JCO 2022, median follow-up 59 months) gave HR 0.73 (p 0.025) and 5-year OS 20.5% vs 6.5%, consistent in resectable and borderline patients. Its successor PREOPANC-2 (Lancet Oncology 2025) found neoadjuvant FOLFIRINOX no better than this regimen (21.9 vs 21.3 months), and PREOPANC-3 and ALLIANCE A021806 now test perioperative against adjuvant mFOLFIRINOX, while NORPACT-1 argued against neoadjuvant treatment for clearly resectable tumours; borderline-resectable disease is generally treated neoadjuvantly.",
    result: "Five-year overall survival was 20.5% with preoperative chemoradiotherapy versus 6.5% with surgery first (HR 0.73, p = 0.025). The initial analysis had missed statistical significance.",
    drugs: ["gemcitabine"], cancers: ["pancreatic", "resectable-pdac", "borderline-resectable-pdac"], technologies: ["imrt-igrt", "chemoradiation"], links: [{ label: "PREOPANC-1 primary analysis, JCO 2020 (NTR3709)", url: "https://doi.org/10.1200/JCO.19.02274" }, { label: "PREOPANC-1 long-term results, JCO 2022", url: "https://doi.org/10.1200/JCO.21.02233" }], people: ["marc-besselink"],
  },
  {
    id: "polo", kind: "trial", name: "POLO", nct: "NCT02184195", phase: "3", status: "mixed", yearReported: 2019, sponsor: "AstraZeneca / Merck", asOf,
    setting: "Germline BRCA-mutated metastatic PDAC not progressed on ≥16 weeks of platinum: olaparib maintenance vs placebo",
    tldr: "POLO led to a biomarker-directed drug approval in pancreatic cancer, olaparib maintenance for the roughly 4 to 7% with inherited BRCA mutations, though it did not extend overall survival.",
    summary: "POLO, trial NCT02184195 sponsored by AstraZeneca and Merck and reported in 2019, produced a biomarker-directed drug approval specific to pancreatic cancer, for the roughly four to seven percent of patients with inherited BRCA mutations (the trial report's figure; 7.5 percent of the 3,315 people screened for the trial carried one), though it did not extend overall survival. It randomised 154 patients with germline BRCA-mutated metastatic disease that had not progressed on at least sixteen weeks of platinum chemotherapy to olaparib maintenance or placebo, met its primary progression-free survival endpoint and led to FDA approval in December 2019, but overall survival was no different. OnCo links it to PARP inhibitors and germline testing, to BRCA1 and BRCA2 and PARP as targets. It is a single pivotal trial with no confirmatory study, and whether a progression benefit alone justifies maintenance is the open question.",
    result: "PFS HR 0.53; OS HR 0.83 (not significant).",
    drugs: ["olaparib"], cancers: ["pancreatic", "brca-palb2-pdac"], targets: ["brca", "parp"], technologies: ["parp-inhibitor", "germline-testing"], links: [ct("NCT02184195")], people: ["talia-golan", "hedy-kindler"],
  },
  {
    id: "panova-3", kind: "trial", name: "PANOVA-3", nct: "NCT03377491", phase: "3", status: "positive", yearReported: 2025, sponsor: "Novocure", asOf,
    setting: "Unresectable locally advanced PDAC: TTFields + gemcitabine/nab-paclitaxel vs chemotherapy alone",
    tldr: "PANOVA-3 is the trial behind the February 2026 US approval of a wearable electric-field device for locally advanced pancreatic cancer, worn alongside chemotherapy.",
    summary: "PANOVA-3, trial NCT03377491 sponsored by Novocure and reported in 2025, is the trial behind the US approval of Optune Pax, a wearable electric-field device, for locally advanced pancreatic cancer with gemcitabine and nab-paclitaxel on 11 February 2026. It randomised 571 patients to tumour treating fields plus gemcitabine and nab-paclitaxel or chemotherapy alone, met its primary overall survival endpoint with a modest effect (16.2 against 14.2 months, hazard ratio 0.82, 95% CI 0.68 to 0.99) presented at the ASCO 2025 annual meeting (abstract LBA4005), and also improved pain-free survival, while progression-free survival and response were not improved. OnCo links it to pancreatic ductal adenocarcinoma, tumour treating fields, the Optune device record, gemcitabine plus nab-paclitaxel and Novocure. It is a single pivotal trial, and its open-label design and modest effect size are debated, so whether the device changes practice outside trial centres is the open question.",
    result: "OS 16.2 vs 14.2 months, HR 0.82.",
    drugs: ["optune", "gemcitabine-nab-paclitaxel"], cancers: ["pancreatic", "locally-advanced-pdac"], technologies: ["ttfields"], companies: ["novocure"], links: [ct("NCT03377491")],
  },
  {
    id: "amplify-7p", kind: "trial", name: "AMPLIFY-7P", nct: "NCT05726864", phase: "1/2", status: "negative", yearReported: 2026, sponsor: "Elicio Therapeutics", asOf,
    setting: "Adjuvant mKRAS PDAC after surgery and chemotherapy: ELI-002 7P vs observation",
    tldr: "The randomised test of an off-the-shelf KRAS vaccine after pancreatic surgery. It missed its primary goal in June 2026.",
    summary: "Did not meet the pre-specified primary DFS endpoint in the intent-to-treat population; post-hoc landmark analyses suggested ~14% absolute DFS benefit during active dosing. Company is exploring R0-resected subgroups for phase 3. A cautionary data point for shared-antigen vaccines versus personalised approaches.",
    result: "Primary DFS endpoint not met.",
    drugs: ["eli-002-7p"], cancers: ["pancreatic", "resectable-pdac"], technologies: ["shared-antigen-vaccine"], links: [ct("NCT05726864")],
  },

  // ======================= TECHNOLOGIES =======================
  {
    id: "pancreatic-surveillance", companies: ["lipidica", "cosomil"], kind: "technology", name: "High-risk pancreatic surveillance (CAPS / PRECEDE)", sections: ["early-detection"], status: "established", asOf,
    tldr: "Yearly MRI or endoscopic ultrasound for people with inherited risk, which catches pancreatic cancers while they are still operable.",
    summary: "The Cancer of the Pancreas Screening (CAPS) consortium and the PRECEDE consortium (>50 centres) follow carriers of BRCA2, PALB2, ATM, CDKN2A, STK11, Lynch genes, and familial pancreatic cancer kindreds with annual MRI/MRCP or EUS. In CAPS5 (2022), seven of the nine cancers found during surveillance (77.8%) were stage I; across all the CAPS studies 57.9% of the 19 cancers found within surveillance were stage I, and five-year survival of people with a screen-detected cancer was 73.3% to date, while six of seven cancers found outside surveillance were stage IV. Blood tests (CA19-9 glycan variants, MCED) and AI on prior CTs aim to extend surveillance to new-onset diabetes and other higher-risk groups.",
    principle: "Annual cross-sectional imaging of the pancreas in a population with 5-10x baseline risk; resection of high-grade precursor lesions and early cancers.",
    strengths: ["Stage shift to resectable disease in carriers", "Defines the population for blood-test validation"],
    limitations: ["Only ~10% of pancreatic cancers arise in identifiable high-risk groups", "Cyst overtreatment risk", "Cost and adherence"],
    technologies: ["mri", "ultrasound", "germline-testing", "mced"], cancers: ["pancreatic", "ipmn-cystic-precursors", "brca-palb2-pdac"], targets: ["brca"], terms: ["stage-shift"],
    links: [{ label: "PRECEDE consortium", url: "https://precedestudy.org/" }, { label: "Dbouk et al., CAPS5: impact on stage and survival (JCO 2022)", url: "https://doi.org/10.1200/JCO.22.00298" }],
  },
  {
    id: "pdac-organoid-pharmacotyping", links: [{ label: "Tiriac et al., Organoid profiling identifies common responders to chemotherapy in pancreatic cancer (Cancer Discovery 2018)", url: "https://doi.org/10.1158/2159-8290.CD-18-0349" }], kind: "technology", name: "PDAC organoid pharmacotyping", sections: ["drug-discovery", "diagnostics"], status: "emerging", asOf,
    tldr: "Growing a patient's pancreatic tumour as mini-organs in a dish and testing chemotherapies on them to pick the regimen most likely to work.",
    summary: "Tuveson (CSHL) and others established PDAC organoids with transcriptomic signatures predicting FOLFIRINOX versus gemcitabine sensitivity (Tiriac 2018). Prospective trials (e.g., PASS-01, HOPE) test organoid- or signature-guided first-line choice. Turnaround (~4-6 weeks) and take rate (~70%) are the practical limits; the GATA6 classical/basal-like signature is a faster proxy.",
    principle: "Endoscopic biopsy or resection tissue grown in Matrigel with defined factors; dose-response to drugs read by viability assays.",
    strengths: ["Direct functional read-out where genomics offers little", "Platform for RAS-inhibitor combination testing"],
    limitations: ["Timeline exceeds the clinical decision window for many patients", "No stroma or immune compartment"],
    technologies: ["organoids", "functional-drug-testing"], cancers: ["pancreatic"], institutions: ["cold-spring-harbor"],
  },

  // ======================= TERMS =======================
  {
    id: "ca19-9", kind: "term", name: "CA 19-9", category: "Biomarkers", asOf, wikipedia: W("CA19-9"),
    tldr: "A sugar molecule shed into the blood by most pancreatic cancers; useful to follow treatment, not to screen.",
    summary: "Sialyl-Lewis A carbohydrate antigen elevated in ~80% of PDAC; 5-10% of people (Lewis-negative) cannot make it. Prognostic at diagnosis, tracks response and recurrence, and defines eligibility in trials. Too non-specific for population screening (raised in biliary obstruction, pancreatitis), but glycan-engineered variants and combination with cfDNA are under study for high-risk surveillance.",
    cancers: ["pancreatic", "ipmn-cystic-precursors", "cholangiocarcinoma"], technologies: ["pancreatic-surveillance"], links: [{ label: "Wikipedia", url: W("CA19-9") }],
  },
  {
    id: "desmoplasia", kind: "term", name: "Desmoplasia (tumour stroma)", category: "Biology", asOf, wikipedia: W("Desmoplasia"),
    tldr: "The dense scar-like tissue that makes up most of a pancreatic tumour, walling off cancer cells from drugs and immune cells.",
    summary: "Cancer-associated fibroblasts, collagen, and hyaluronan can constitute 70-90% of PDAC volume, compressing vessels, limiting drug delivery, and excluding T cells. Stroma-depleting strategies failed or harmed (hedgehog inhibitors, PEGPH20 in HALO-301), revealing that stroma also restrains tumours. FAP-expressing fibroblasts are now an imaging and radioligand target rather than a depletion target.",
    cancers: ["pancreatic"], targets: ["fap"], technologies: ["fapi-pet"], terms: ["cold-vs-hot"], links: [{ label: "Wikipedia", url: W("Desmoplasia") }],
  },

  // ======================= COMPANIES =======================
  {
    id: "ipsen", wikipedia: "https://en.wikipedia.org/wiki/Ipsen", trials: ["nct04224493", "nct07213830", "nct07213817", "nct06833008", "nct06305247", "nct04243499"], links: [{ label: "Official website", url: "https://www.ipsen.com" }, { label: "Ipsen completes acquisition of Kartos Therapeutics", url: "https://www.ipsen.com/press-release/ipsen-completes-acquisition-of-kartos-therapeutics-strengthening-late-stage-oncology-pipeline-3348882/" }, { label: "FDA: withdrawn cancer accelerated approvals", url: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals" }], kind: "company", name: "Ipsen", hq: "Paris", country: "FR", companyType: "pharma", website: "https://www.ipsen.com", ticker: "IPN.PA", asOf: "2026-10-29",
    tldr: "Ipsen is the French pharma behind Onivyde (liposomal irinotecan) and the NALIRIFOX regimen, and marketer of tovorafenib in Europe.",
    summary: "Ipsen is the Paris-based pharmaceutical company, listed as IPN.PA, behind Onivyde, the liposomal irinotecan at the heart of the NALIRIFOX regimen for pancreatic cancer, and the European marketer of tovorafenib for paediatric low-grade glioma under rights from Day One. Its oncology portfolio also includes Cabometyx outside the United States and somatostatin analogues for neuroendocrine tumours, with NAPOLI 3 establishing NALIRIFOX and CLARINET supporting lanreotide. Tazverik, its EZH2 inhibitor for epithelioid sarcoma and follicular lymphoma, has been withdrawn after secondary blood cancers were seen in the SYMPHONY-1 trial. In August 2026 Ipsen completed the acquisition of Kartos Therapeutics, whose MDM2 inhibitor navtemadlin is in phase 3 as an add-on to ruxolitinib in myelofibrosis, agreed in June for 450 million dollars upfront and up to 1.3 billion dollars in milestones. OnCo links it to pancreatic ductal adenocarcinoma, glioma, neuroendocrine tumours and epithelioid sarcoma, and to the cabozantinib, irinotecan, tazemetostat and tovorafenib records. Whether NALIRIFOX becomes the default first-line regimen on value as well as efficacy is the open question. Each product has its own page.",
    drugs: ["nalirifox", "tovorafenib"], cancers: ["pancreatic", "glioblastoma"], companies: ["kartos-therapeutics"],
    notes: ["Checked 29 October 2026. Kartos completion (21 August 2026) is from Ipsen's release; the 450 million dollars upfront and up to 1.3 billion dollars in milestones are from Ipsen's H1 2026 results release of 30 July 2026, and the June agreement date from the title of Ipsen's release of 29 June 2026. Ipsen withdrew Tazverik from all markets in March 2026 (see the tazemetostat record); the FDA's list of withdrawn cancer accelerated approvals gives 22 June 2026 for both US indications; Eisai separately announced discontinuation of Tazverik tablets in Japan on 19 March 2026. Day One, which licensed tovorafenib to Ipsen outside the United States, was itself acquired by Servier in April 2026. Ipsen deals before mid-2026 were not re-checked in this pass."],
  },
  {
    id: "elicio-therapeutics", links: [{ label: "Official website", url: "https://elicio.com" }], kind: "company", name: "Elicio Therapeutics", hq: "Boston, MA", country: "US", companyType: "biotech", website: "https://elicio.com", ticker: "ELTX", asOf,
    tldr: "Small biotech developing lymph-node-targeted KRAS vaccines for pancreatic and colorectal cancer.",
    summary: "Elicio Therapeutics, based in Boston and listed as ELTX, is a small biotechnology company developing lymph-node-targeted vaccines against mutant KRAS for pancreatic and colorectal cancer. Its lead candidate, ELI-002 7P, is an amphiphile vaccine designed to carry mutant KRAS peptides to lymph nodes, and the AMPLIFY-7P phase 2 trial missed its primary endpoint in June 2026, after which the company said its phase 3 strategy was being refined. OnCo links it to pancreatic ductal adenocarcinoma and to the bottleneck of undruggable drivers, since KRAS vaccination is one route around the difficulty of inhibiting the protein directly. Whether a shared-antigen KRAS vaccine can succeed in a phase 3 where the phase 2 did not is the open question. ELI-002 7P has its own page.",
    drugs: ["eli-002-7p"], cancers: ["pancreatic"],
  },

  // ======================= IDEAS =======================
  {
    id: "idea-ras-inhibitor-neoadjuvant-pdac", links: [{ label: "ClinicalTrials.gov NCT06625320: RASolute 302", url: "https://clinicaltrials.gov/study/NCT06625320" }], kind: "idea", name: "RAS(ON) inhibitors to convert unresectable pancreatic cancer to resectable", maturity: "early-clinical", asOf,
    tldr: "If daraxonrasib shrinks metastatic tumours this well, use it before surgery to make more locally advanced tumours operable.",
    summary: "The proposal is to give the RAS(ON) inhibitor daraxonrasib, with or without chemotherapy, before surgery for borderline resectable and locally advanced pancreatic ductal adenocarcinoma, to see whether it raises the R0 resection rate compared with mFOLFIRINOX. Surgery remains the only route to cure, yet only a minority of patients present with resectable disease. The rationale is the deep and rapid responses seen with daraxonrasib and zoldonrasib, oral dosing, ctDNA clearance as an early surrogate, and the fact that RASolute 303 and 304 already move the drug earlier. The test would be a randomised phase 2 with R0 resection as the primary endpoint. At an early clinical stage, it addresses the bottleneck of the undruggable drivers.",
    hypothesis: "Neoadjuvant daraxonrasib (± chemotherapy) increases R0 resection rate and 2-year DFS in borderline/locally advanced PDAC compared with mFOLFIRINOX.",
    rationale: "Deep, rapid responses; oral dosing; ctDNA as an early surrogate; RASolute 303/304 already move the drug earlier.",
    test: "Randomised phase 2 with R0 resection as primary and DFS/OS secondary; pathologic response and ctDNA clearance as biomarkers.",
    drugs: ["daraxonrasib", "zoldonrasib", "folfirinox"], cancers: ["pancreatic"], targets: ["kras"], technologies: ["kras-inhibitors", "mrd-testing"], trials: ["rasolute-302"],
  },
  {
    id: "idea-mced-new-onset-diabetes", links: [{ label: "PATHFINDER: the first prospective test of a multi-cancer blood test in people without symptoms (The Lancet 2023)", url: "https://doi.org/10.1016/S0140-6736(23)01700-2" }, { label: "NHS-Galleri: design of the largest randomised trial of a multi-cancer blood test (Cancers 2022)", url: "https://doi.org/10.3390/cancers14194818" }], kind: "idea", name: "Blood-based pancreatic cancer detection in new-onset diabetes", maturity: "early-clinical", asOf,
    tldr: "Adults who suddenly develop diabetes after 50 have several times the usual risk of pancreatic cancer. Test their blood.",
    summary: "Adults who develop diabetes after the age of 50 carry a raised risk of harbouring an occult pancreatic ductal adenocarcinoma, and this idea proposes testing their blood rather than waiting for symptoms. Risk-stratified testing with a multi-cancer early detection assay such as Galleri, or a multi-analyte CA 19-9 panel, would be offered to people with a high END-PAC score, with imaging reserved for those who test positive. Because cancer is far more prevalent in this enriched group, the positive predictive value of a blood test rises into a useful range. The test would be a prospective NOD-type cohort with blinded blood testing and three years of cancer ascertainment. At an early clinical stage, it addresses the bottleneck that the hardest cancers are found late.",
    hypothesis: "Risk-stratified blood testing (MCED or multi-analyte CA19-9 panel) in high-END-PAC-score new-onset diabetes detects PDAC at resectable stage with acceptable PPV.",
    rationale: "Enriched prevalence (~1%) raises PPV to a useful range; imaging can be reserved for test-positives.",
    test: "Prospective cohort (NOD-type) with blinded blood testing and 3-year cancer ascertainment; compare stage distribution with contemporaneous controls.",
    cancers: ["pancreatic"], technologies: ["mced", "pancreatic-surveillance"], drugs: ["galleri"], terms: ["ppv", "ca19-9"],
  },

  // ======================= PAIRINGS =======================
  {
    id: "g12d-plus-pan-ras", kind: "pairing", name: "G12D-selective + pan-RAS(ON) inhibitor (zoldonrasib + daraxonrasib)", a: "zoldonrasib", b: "daraxonrasib", pairingType: "combination", asOf: "2026-09-21",
    tldr: "A drug that hits the exact mutation plus a drug that hits every RAS protein, so the tumour cannot escape through a wild-type RAS cousin.",
    summary: "This combination pairs zoldonrasib, a KRAS G12D-selective inhibitor, with daraxonrasib, a pan-RAS(ON) inhibitor, in pancreatic ductal adenocarcinoma carrying the G12D mutation. The mutant-selective drug spares normal tissue, while the pan-RAS drug blocks the wild-type RAS and secondary-mutation escape routes that limit single agents, giving vertical suppression of adaptive RAS reactivation along the RAS/RAF/MEK/ERK pathway. The clinical evidence comes from RMC-9805-001 (NCT06040541), registered as a phase 1/1b study of zoldonrasib alone or with daraxonrasib in KRAS G12D-mutant solid tumours. At ESMO GI 2026 (abstract 341O) Revolution Medicines reported the combination in 60 patients with RAS G12D metastatic pancreatic cancer after one or more prior lines of therapy (30 second-line, 30 third-line or later; data cutoff 9 February 2026): objective response 50% in the second-line cohort and 47% in the later-line cohort, with disease control of 97% and 90%, per the company release. These are company-reported figures from a small, non-randomised cohort, not a registry result or a peer-reviewed publication. It illustrates how a mutation-specific and a pathway-wide inhibitor can be layered so that the tumour cannot escape through a wild-type RAS relative.",
    rationale: "Mutant-selective inhibition spares normal tissue, while pan-RAS coverage blocks the wild-type RAS and secondary-mutation escape routes seen with single agents.",
    evidence: "Phase 1/1b (RMC-9805-001, NCT06040541); combination cohort n=60 in previously treated RAS G12D metastatic PDAC (30 second-line, 30 third-line or later), company report at ESMO GI 2026.",
    drugs: ["zoldonrasib", "daraxonrasib"], cancers: ["pancreatic"], targets: ["kras"], pathways: ["ras-mapk"], trials: ["nct06040541"],
    links: [
      { label: "ClinicalTrials.gov NCT06040541 (RMC-9805-001)", url: "https://clinicaltrials.gov/study/NCT06040541" },
      { label: "Revolution Medicines release, ESMO GI 2026 abstract 341O (GlobeNewswire, 2 July 2026)", url: "https://www.globenewswire.com/news-release/2026/07/02/3321282/0/en/revolution-medicines-presents-phase-1-2-clinical-data-for-zoldonrasib-combination-regimens-in-patients-with-ras-g12d-metastatic-pancreatic-cancer-at-esmo-gastrointestinal-cancers-c.html" },
    ],
  },
];

const spike: Spike = {
  cancerId: "pancreatic",
  entities,
  patch: {
    asOf,
    summary: "Pancreatic ductal adenocarcinoma is defined by late presentation, a near-universal KRAS mutation (G12D about 40%, G12V about 32%, G12R about 16%, G12C 1 to 2%; 6 to 12% KRAS-wild-type with actionable fusions in NRG1, NTRK, ALK, or BRAF), a desmoplastic stroma that occupies most of the tumour, and an immunologically cold microenvironment. Surgery is the only cure and only a minority of patients present resectable; five-year survival remains ~14% overall but exceeds 40% for fit resected patients given adjuvant mFOLFIRINOX (43.2% in PRODIGE 24).\n\nFor thirty years the story was chemotherapy: gemcitabine (1997), FOLFIRINOX (2011), gemcitabine/nab-paclitaxel (2013), adjuvant mFOLFIRINOX (PRODIGE 24, 2018), NALIRIFOX (2024), with olaparib maintenance for germline BRCA carriers (POLO, 2019) and zenocutuzumab for NRG1 fusions (2024) as biomarker-directed drugs. 2026 changed the trajectory. Optune Pax tumour treating fields were approved for locally advanced disease (PANOVA-3). Daraxonrasib, a pan-RAS(ON) inhibitor, nearly doubled overall survival in previously treated metastatic disease in RASolute 302 (13.2 vs 6.7 months, HR 0.40), presented in the ASCO 2026 plenary with simultaneous NEJM publication, and the FDA approved it on 26 August 2026 for metastatic disease after at least one systemic therapy or when multi-agent chemotherapy is unsuitable; the European Medicines Agency's human medicines committee recommended authorisation on 15 October 2026 for use after at least one prior systemic therapy, with the European Commission's decision still to come on 17 November 2026, and no UK decision had been made by 24 September 2026. Early studies of the G12D-selective zoldonrasib in combinations have extended this progress to KRAS G12D disease, although confirmation is required.\n\nWhat remains unsolved: detection (no screening outside high-risk surveillance; MCED tests and new-onset-diabetes enrichment are the leading ideas), the stroma and immune exclusion that have defeated every checkpoint inhibitor trial, resistance to RAS inhibitors (already emerging), and the fact that half of patients are too frail for the most effective regimens. The most promising directions are RAS inhibitors moving into first line and neoadjuvant settings, personalised (autogene cevumeran) and shared-antigen (ELI-002 7P) vaccines in the adjuvant setting despite AMPLIFY-7P's miss, CLDN18.2 and FAP-directed delivery, and blood-based early detection.",
    subtypes: ["Classical (GATA6-high, better prognosis, more chemosensitive)", "Basal-like / squamous (GATA6-low, chemotherapy-resistant)", "KRAS-wild-type (~10%; NRG1, NTRK, ALK, BRAF fusions; MSI-H)", "Germline-driven (BRCA2, PALB2, ATM, CDKN2A, STK11)", "Pancreatic neuroendocrine tumours (a different disease with its own record, linked from this page)"],
    biomarkers: ["CA 19-9 (prognosis and monitoring)", "KRAS mutation subtype (G12D about 40%, G12V about 32%, G12R about 16%, Q61 about 7%, G12C 1 to 2%; cohort ranges in the molecular table; wild-type triggers fusion testing)", "Germline panel (BRCA1/2, PALB2, ATM, CDKN2A, STK11, Lynch)", "HRD / platinum sensitivity", "GATA6 (classical vs basal-like)", "ctDNA (KRAS-mutant cfDNA) for MRD and response", "FAPI PET avidity (investigational)", "CLDN18.2 IHC (trials)"],
    // Five short rows, one per setting, in the NCCN register. The sourced detail for each setting is in
    // ./pancreatic-treatment.ts (pancreaticStandardOfCare, fourteen rows citing each trial and NICE recommendation);
    // these stay because the decision aid quotes two of them word for word (src/data/decision-tools/pancreatic-first-treatment.ts,
    // QUOTED_PANCREATIC_ROWS) and the sequencing and relevance helpers key on their setting labels (pancreatic QA, 24 Sept 2026).
    standardOfCare: [
      { setting: "High-risk surveillance", approach: "Annual MRI/MRCP or EUS for germline carriers and familial kindreds (CAPS/PRECEDE); germline testing for every diagnosed patient and first-degree relatives.", refs: ["pancreatic-surveillance", "germline-testing", "mri", "precede"] },
      { setting: "Resectable / borderline", approach: "Neoadjuvant mFOLFIRINOX (borderline; increasingly resectable), surgery, then adjuvant mFOLFIRINOX to complete ~6 months (PRODIGE 24); gemcitabine/capecitabine if unfit. Chemoradiation selectively (PREOPANC).", refs: ["folfirinox", "prodige-24", "preopanc", "robotic-surgery"], guideline: { version: "NCCN Guidelines: Pancreatic Adenocarcinoma", url: "https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455" } },
      { setting: "Locally advanced unresectable", approach: "FOLFIRINOX or gem/nab-paclitaxel; TTFields with gem/nab-paclitaxel (Optune Pax, 2026); SBRT or MR-guided ablative radiotherapy; IRE in selected centres; reassess for conversion surgery.", refs: ["panova-3", "optune", "gemcitabine-nab-paclitaxel", "sbrt"], guideline: { version: "NCCN Guidelines: Pancreatic Adenocarcinoma", url: "https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455" } },
      { setting: "Metastatic, first line", approach: "mFOLFIRINOX or NALIRIFOX (fit) or gemcitabine/nab-paclitaxel; olaparib maintenance if gBRCA after ≥16 weeks platinum; zenocutuzumab if NRG1 fusion; pembrolizumab if MSI-H; trials of RAS inhibitors + chemotherapy.", refs: ["nalirifox", "napoli-3", "polo", "zoldonrasib"], guideline: { version: "NCCN Guidelines: Pancreatic Adenocarcinoma", url: "https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455" } },
      { setting: "Metastatic, second line", approach: "Daraxonrasib after one prior line (FDA approval 26 August 2026; RASolute 302: OS 13.2 vs 6.7 months, HR 0.40); otherwise switch backbone (gem/nab-pac after FOLFIRINOX, or liposomal irinotecan/5-FU after gemcitabine). The European Medicines Agency's committee recommended authorisation of daraxonrasib on 15 October 2026, with the European Commission's decision still to come on 17 November 2026; NICE had no appraisal of it on that date.", refs: ["rasolute-302", "daraxonrasib"] },
    ],
    stateOfArt: [
      "RASolute 302 (2026): daraxonrasib nearly doubled median survival against chemotherapy (13.2 against 6.7 months); approved by the FDA on 26 August 2026 for previously treated metastatic disease and recommended for EU authorisation on 15 October 2026.",
      "G12D-selective zoldonrasib with daraxonrasib: 50% response in 30 second-line patients, a company-reported early cohort awaiting phase 3 confirmation.",
      "Adjuvant mFOLFIRINOX gives median OS beyond 4 years in resected fit patients.",
      "High-risk surveillance found 7 of 9 cancers at stage I in the CAPS5 cohort (57.9% across all CAPS studies).",
      "Personalised mRNA vaccine responders mostly remain recurrence-free at a median 3.2 years of follow-up (autogene cevumeran phase 1; 2 of 8 responders recurred).",
    ],
    history: [
      { year: 1935, title: "Whipple describes pancreaticoduodenectomy", note: "Surgery becomes the only curative option, a status it still holds." },
      { year: 1982, title: "KRAS identified as a human oncogene", note: "Within a decade shown to be mutated in ~90% of pancreatic cancers.", refs: ["kras"] },
      { year: 1996, title: "Gemcitabine approved in the United States", note: "Approved on 15 May 1996 on clinical benefit response over 5-FU, in the trial published in 1997; the standard until FOLFIRINOX in 2011.", refs: ["gemcitabine-nab-paclitaxel"] },
      { year: 2011, title: "FOLFIRINOX: OS 11.1 vs 6.8 months", note: "PRODIGE 4 / ACCORD 11 establishes combination chemotherapy for fit patients.", refs: ["folfirinox"] },
      { year: 2013, title: "Gemcitabine + nab-paclitaxel (MPACT)", refs: ["gemcitabine-nab-paclitaxel"] },
      { year: 2018, title: "Adjuvant mFOLFIRINOX (PRODIGE 24)", note: "Median OS 54 months after resection.", refs: ["prodige-24"] },
      { year: 2019, title: "POLO: olaparib maintenance in gBRCA", note: "First biomarker-directed approval.", refs: ["polo", "olaparib"] },
      { year: 2021, title: "Sotorasib proves KRAS is druggable (G12C)", note: "Only 1-2% of pancreatic cancers carry G12C, but the door is open.", refs: ["sotorasib"] },
      { year: 2023, title: "MRTX1133 enters phase 1 after regressions in G12D models (Nature Medicine 2022); autogene cevumeran phase 1 in Nature", refs: ["mrtx1133", "autogene-cevumeran"] },
      { year: 2024, title: "NALIRIFOX approved; zenocutuzumab for NRG1 fusions", refs: ["nalirifox", "zenocutuzumab"] },
      { year: 2025, title: "PANOVA-3 positive; daraxonrasib phase 1/2 activity in previously treated disease", note: "Tumour treating fields with gemcitabine and nab-paclitaxel: 16.2 against 14.2 months in 571 patients with locally advanced disease. The published daraxonrasib phase 1/2 report gives median survival of 13.1 months in 26 second-line patients with RAS G12 mutations.", refs: ["panova-3", "daraxonrasib", "paper-panova-3-ttfields-locally-advanced-pancreatic-jco-2025"] },
      { year: 2026, title: "RASolute 302: daraxonrasib OS 13.2 vs 6.7 months (HR 0.40)", note: "ASCO plenary and NEJM; FDA approval of daraxonrasib on 26 August 2026; Optune Pax approved; zoldonrasib combinations reported; AMPLIFY-7P vaccine misses.", refs: ["rasolute-302", "optune", "zoldonrasib", "amplify-7p"] },
    ],
    pipeline: ["zoldonrasib", "elironrasib", "eli-002-7p", "rasolute-302", "g12d-plus-pan-ras", "pancreatic-surveillance", "pdac-organoid-pharmacotyping", "idea-ras-inhibitor-neoadjuvant-pdac", "idea-mced-new-onset-diabetes", "idea-shared-kras-vaccine-adjuvant", "idea-fap-theranostics-pancancer", "mrd-testing"],
    openProblems: [
      "Resistance to RAS(ON) inhibitors: secondary RAS mutations, RTK bypass, and adaptive feedback are already described; combination strategies are unproven in phase 3.",
      "Half of patients are too frail for FOLFIRINOX-class regimens; RAS inhibitors may change this but toxicity (rash, stomatitis) is not trivial.",
      "No population screening; MCED sensitivity for stage I PDAC is low and PPV in average-risk adults is poor.",
      "Immune exclusion: every checkpoint inhibitor trial has failed outside MSI-H disease; vaccines must overcome a cold microenvironment.",
      "The dense stroma blocks drug delivery, yet stripping it out made tumours more aggressive in mice and hyaluronidase failed in phase 3 (HALO-301); reprogramming rather than depleting the stroma is unproven in patients.",
      "Access: RAS inhibitors and TTFields will be expensive; global disparities will widen.",
    ],
    targets: ["kras", "brca", "cldn18-2", "fap", "mesothelin", "her3", "ntrk", "parp"],
    technologies: ["kras-inhibitors", "cytotoxic-chemotherapy", "ttfields", "sbrt", "irreversible-electroporation", "mr-linac", "fapi-pet", "mced", "neoantigen-mrna-vaccine", "shared-antigen-vaccine", "germline-testing", "pancreatic-surveillance", "pdac-organoid-pharmacotyping", "car-t", "liquid-biopsy"],
    pathways: ["ras-mapk", "ddr", "emt"],
    companies: ["revolution-medicines", "ipsen", "novocure", "biontech", "elicio-therapeutics", "astrazeneca", "carsgen", "bms"],
    terms: ["ca19-9", "desmoplasia", "cold-vs-hot", "mrd", "hazard-ratio"],
    trials: ["rasolute-302", "napoli-3", "prodige-24", "preopanc", "polo", "panova-3", "amplify-7p"],
    related: ["kras-roadmap", "early-detection-roadmap"],
    tags: ["spike", "gi"],
  },
};

export default spike;
