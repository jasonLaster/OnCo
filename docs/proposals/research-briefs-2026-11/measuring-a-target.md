# Research brief: measuring a drug target

Status: **proposal, nothing added.** Prepared 8 November 2026 against `0f8ebc256`. Every paper below was resolved
through Europe PMC or Crossref and every trial through the ClinicalTrials.gov API. "Read" states how much was read;
most entries are abstracts or registry records. Anything load-bearing that could not be checked against raw text is
named in section 4.

Scope boundary: this brief owns how a target is measured. Payload properties belong to the separate payload audit
(`docs/ONCOGUIDE-PAYLOAD-GAPS.md` in its own worktree), whose "next" list names antigen expression versus
internalization. Row 8 proposes one record, so the two pieces of work should agree which of them writes it.

## 1. Bottom line

**The question OnCo cannot answer today:** "A report says this target is high, or low, or absent. What exactly was
measured, and does that say anything about whether a drug aimed at it will work?"

OnCo holds the pieces separately: label thresholds, RNA and staining rows from the Human Protein Atlas, and some
quantitative-assay trials. No page says that these are different measurements of different things, or that they
disagree. Three examples of what a reader meets now:

- OnCo's TROP2 readout says the protein is "on the surface of most breast and lung cancers". The Human Protein Atlas
  row on the same target page omits breast cancer, because the raw file has TACSTD2 not detected in 11 of 11 breast
  samples. A calibrated immunofluorescence study detected TROP2 in over 96% of 323 breast specimens. Different
  assays and samples, and no page explains the gap.
- 247 generated target notes say an RNA specificity result "says where the protein sits". The source literature says
  transcript levels alone often do not predict protein levels.
- The TROP2 readout names TROPION-Lung12 as the prospective validation of the membrane score. The registry shows an
  adjuvant trial with no membrane-ratio measure and 25 people enrolled. The trials that do use the score are not named.

**Five additions that fix most of it:**

1. **One overview record, "Measuring a drug target"** (row 1), comparing RNA, total protein, membrane protein, IHC
   scoring, calibrated protein quantity, computational ratios, PET and circulating antigen.
2. **A separate TROP2 normalised membrane ratio readout, and a corrected `trop2-expression`** (row 2). It must state
   the direction of the score, which runs against intuition: a *lower* ratio counts as positive.
3. **Records for the methods that have none:** targeted mass spectrometry, quantitative immunofluorescence and
   H-score, with their source papers (rows 3 to 5).
4. **The disagreement evidence on the records that already exist:** Nectin-4, HER2-low, HER3, ADC MATCH (rows 6, 11,
   12, 13).
5. **Correct the generated notes** that treat RNA as protein location, and give the Human Protein Atlas staining rows
   a method caveat (rows 20, 21).

All five ship as data under `scripts/change-class.ts`. The schema proposal in section 5 improves them but does not
block them.

### What the evidence says, kept separate by method and cancer

No row below supports a general rule across cancers, and none is a validated selector unless it says so.

| Measure | What it reads | What has been reported | Status |
|---|---|---|---|
| RNA (bulk) | Transcript, across all cells in the sample | HER2, about 78,000 solid tumours: in the US cohort (n = 77,267) DNA amplification 4.9%, mRNA overexpression 10.1%, IHC-positive 4.7%, all three 3.9%; heterogeneous staining went with discordance. DAISY, HER2 IHC 0 breast cancer: response 5 of 14 with *ERBB2* below median, 3 of 10 above. SOLTI TOT-HER3, early HR+/HER2- breast cancer: activity "not directly correlated to baseline ERBB3/HER3 levels". | Exploratory for ADC selection. ADC MATCH registers the RNA-to-protein question as a primary measure. |
| IHC, total or H-score | Stain intensity and share of cells, read by a person | ASCENT, metastatic TNBC, sacituzumab govitecan: response 44%, 38%, 22% for high, medium, low H-score; few low cases. HERTHENA-Lung01, EGFR-mutant NSCLC: efficacy "across a broad range" of HER3 membrane expression. BG-C9074 phase 1: no consistent association with B7-H4 across tumour types. HER2 0 versus 1+: 26% agreement across 18 pathologists. | Mixed by target. Label thresholds for FRα, CLDN18.2, c-Met and HER2 are already on OnCo records. |
| IHC, membrane only | Stain at the cell surface | Enfortumab vedotin, urothelial cancer, retrospective: 39.4% of metastases lacked membranous Nectin-4; 2+/3+ membranous response 55.1% vs 25.5% (n = 179), cytoplasmic staining "lacked predictive value". | Retrospective; no threshold in the label. |
| Computational membrane ratio (QCS-NMR) | Algorithm: membrane share of TROP2 on a digital slide | TROPION-Lung01, NSCLC, conference report: NMR is membrane density over membrane plus cytoplasm density; positive means at least 75% of tumour cells at 0.56 or lower; "the lower the score, the higher the cytoplasmic proportion". Dato-DXd vs docetaxel, positive: response 32.7% vs 10.3%, PFS 6.9 vs 4.1 months, HR 0.57 (0.41 to 0.79). Negative: 16.9% vs 15.1%, 2.9 vs 4.0 months, HR 1.16 (0.79 to 1.70). The score was optimised for PFS in the same trial's biomarker-evaluable subgroup. TROPION-Lung02: exploratory trends only. | Investigational and exploratory. Prospective phase 3 trials running; no result found. The presenter said it applies only to Dato-DXd. |
| Calibrated protein quantity (QIF, targeted MS) | Protein amount in attomoles per mm² or per µg | HER2 QIF: 71% of IHC 0 cases above the limit of quantification (316 prospective biopsies). TROP2 QIF: "only analytic validation". Gastric cancer, mass spectrometry, trastuzumab: a 115-fold range among HER2-positive cases; above a cutoff derived in that study, median OS 35.0 vs 17.5 months (n = 237). | Analytically validated in research labs. No prospective clinical validation for an ADC found. QuantifyHER registered. |
| Surface proteomics | Which proteins reach the surface, by mass spectrometry | Atlas of 1,492 human surface glycoproteins across 41 human cell types; predicted surfaceome of 2,886 proteins. | Target discovery tool. Not a patient test. |
| PET tracer | Tracer uptake across all lesions | ZEPHIR, HER2-positive breast cancer, T-DM1, n = 56: 29% negative scan, 46% differing between lesions; NPV 88%, PPV 72%. | Exploratory. OnCo already covers this. |
| Circulating antigen | Shed target in blood | Mesothelin, cell and tumour models: 80% less shedding gave more immunotoxin uptake and better response. Myeloma, four cohorts: high soluble BCMA, pooled PFS HR 2.64, reported as prognostic. | Preclinical, or prognostic rather than predictive. |
| Density and internalisation | Sites per cell, entry rate | CD19 CAR activity depends on antigen density and on construct. EGFR ADC: internalisation rates of 0.047 and 0.15 per minute in two cell lines. Neuroblastoma GPC2 ADC: payload sensitivity mattered more than density or internalisation. | Preclinical. No routine clinical assay found. |

**TROP2 as the worked example.** The measures do not point the same way, and only some are comparable. The Human
Protein Atlas (normal tissue RNA enhanced in oesophagus; cancer RNA "low cancer specificity"; 11 of 11 breast samples
not detected by its staining) describes a target almost absent from breast cancer. QIF in a Yale series (detectable in
over 96%, about 90% expression per a companion paper) describes a near-universal one. ASCENT H-score grades response
in TNBC with low cases too few to conclude. In NSCLC, conventional IHC was described by the presenter as not predicting
response, and a score based on *where* the protein sits became the investigational selector. A separate 60-case
retrospective NSCLC series found H-score higher in squamous tumours while NMR did not differ by histology. Membrane
and intracellular TROP2 also pointed in opposite prognostic directions in a 702-case breast series, a prognostic
finding that says nothing about drug response.

The direction is the part a reader will misread. Nectin-4 points to *more* membrane staining going with response; the
TROP2 score counts a *lower* membrane share as positive. These are different drugs, cancers and analyses, so this is
not a contradiction, but it rules out a simple rule such as "more on the surface means more benefit".

## 2. Gap table

Suggested ids were checked and are unused. "Read" is abstract unless stated.

| # | Item | Confirmed status | Recommended action | Primary sources resolved and read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 1 | Overview of how target measures differ | **Absent.** Pieces in `histopathology-ihc`, `rna-seq`, `proteomics`, `digital-pathology-ai`, `immuno-pet`, term `flow-cytometry`, bottleneck `b-biomarker-validation` | New technology record `measuring-a-drug-target`, name not phrased as a question. Link rather than repeat. Use the table in section 1, as prose or notes, since a new table layout would be product | McNamee 2026, CCR, PMID 41427810, DOI 10.1158/1078-0432.ccr-25-3103 (review, abstract only). Liu 2016, Cell, PMID 27104977. Plus the sources below | Review plus mixed primary. Must label each claim | M |
| 2 | TROP2 normalised membrane ratio (QCS-NMR) | **Mention only.** An alias on `trop2-expression` (`biomarker-readouts-4.ts:123`), a clause in its summary, open question `trop2-patient-selection`, a `nct07291037` summary. Direction of score, cutoff and four of the trials not stated together | New biomarker `trop2-nmr`, sibling of `trop2-expression`, no thresholds, `definedBy` NCT07291037. Correct `trop2-expression` (section 5). `measurement: "ihc-score"` is truthful enough to ship before any schema change | NCT07291037 (registry, verbatim criterion). NCT05555732, NCT05687266, NCT06357533 (registry). Newsom-Davis 2025, PMID 41669261 (names NMR as the TROPION-Lung10 population). Levy 2026, PMID 41871716. ASCO Post, IASLC ILCN and IASLC EurekAlert reports of the WCLC 2024 talk (raw pages). Tsvetkova 2026, PMID 42345080 (review, full-text excerpt). Vtorushin 2026, PMID 42885415 | **Investigational, not validated.** Primary conference abstract not read (section 4) | S |
| 3 | Targeted mass spectrometry (MRM, SRM, PRM) | **Absent.** "Parallel reaction monitoring", "multiple reaction monitoring" and "quantitative proteomics" 0 hits. `proteomics` mentions "mass-spec assays" with no source | New term `targeted-mass-spectrometry`; supplement `proteomics` with key papers and a real citation | An 2017, Ann Oncol, PMID 27687309. Hembrough 2013, J Mol Diagn, PMID 23672976. Addona 2009, Nat Biotechnol, PMID 19561596. Carr 2014, MCP, PMID 24443746. Hoofnagle 2016, Clin Chem, PMID 26719571 | Method established. Clinical use for ADC selection not established | M |
| 4 | Quantitative immunofluorescence (QIF, AQUA) | **Mention only.** One sentence on `proteomics`, trial name `nct06551116`. No paper in corpus | New term `quantitative-immunofluorescence`; link `nct06551116` | Moutafi 2022, PMID 35595825. Chan 2025, PMID 40882816. Robbins 2025, PMID 40669019. He 2026, PMID 41709478. He 2026, PMID 42008736 (HNSCC). NCT06551116 (registry) | Analytic validation. Authors state clinical validation is pending | S |
| 5 | H-score | **Mention only.** 15 hits, no term, alias on `nectin-4-expression` | New term `h-score`, linked from `ihc` | Bardia 2021, PMID 34116144. Klümper 2023, PMID 36534531 (states the 0 to 300 range). A source for the formula still needed (section 4) | Established research scale, not a label cutoff here | S |
| 6 | Membranous versus cytoplasmic Nectin-4 | **Absent.** Neither paper in corpus. `nectin-4-expression` says expression is near-universal and covers amplification only | Supplement `nectin-4-expression`; correct the tldr (section 5) | Klümper 2023, PMID 36534531. Klümper 2026, PMID 42714834 | Retrospective. No label or guideline change found | S |
| 7 | Antigen shedding and soluble target | **Mention only.** 0 hits for "antigen shedding". Soluble BCMA in `resistance.ts:124`, `targets.ts:306`, `blood-subtypes.ts:264`, and an alias on `bcma-expression` whose summary never mentions it | New term `antigen-shedding`; supplement `bcma-expression` | Awuah 2016, PMID 27196771. Borkowski 2026, PMID 41749939 | Preclinical (mesothelin, immunotoxin); prognostic meta-analysis of 4 cohorts (BCMA) | S |
| 8 | ADC internalisation | **Mention only.** 162 hits, 61 for the noun, 5 in the American spelling. No record | New term `adc-internalisation`, relation only, no payload content. Agree an owner with the payload audit | Durbin 2018, PMID 29592884. Hashimoto 2019, PMID 31471314. Buongervino 2021, PMID 34465595 | Preclinical. A review reports an association with NMR; primary not resolved (section 4) | S |
| 9 | Surfaceome and cell-surface proteomics | **Absent as a method.** All 3 hits are one company record (`companies-new-2026-antibodies.ts`) | New technology `surfaceome-profiling`. Consider the atlas as a `collections` row | Bausch-Fluck 2015, PMID 25894527. Bausch-Fluck 2018, PMID 30373828 | Discovery resource. Must say it is not a patient test | S |
| 10 | Antigen density threshold for CAR-T | **Mention only.** "Antigen density" 19 hits, mixed with prostate-specific antigen density. `antigen-escape` exists | Supplement `antigen-escape`, no new term | Majzner 2020, PMID 32193224 | Preclinical, construct-specific | S |
| 11 | HER2 low-range measurement | **Partly covered.** Records and label thresholds exist; Fernandez cited. DAISY, the QIF series and the DNA, RNA, protein comparison are not in the corpus | Supplement `her2-ihc-0`, `her2-low-ihc`, `her2-ultralow`; paper records | Mosele 2023, PMID 37488289. Nagamine 2026, PMID 41564373. Chan 2025. Moutafi 2022. Bardia 2024, PMID 39282896 | Label cutoffs established. Quantitative thresholds not established | M |
| 12 | HER3 expression versus activity | **Partly covered.** `her3-expression` states activity irrespective of H-score. TOT-HER3 absent | Supplement `her3-expression` with Brasó-Maristany, which ties activity to low *ERBB2* mRNA and proliferation genes | Brasó-Maristany 2024, PMID 38992028. Krop 2023, PMID 37801674. Yu 2023, PMID 37689979 | Exploratory, window-of-opportunity. No approval | S |
| 13 | ADC MATCH (NCT06311214) | **Record exists, purpose missing.** `trop2-trial-landscape.ts`: generic tldr, `drugs: []`, targets only TROP2 | Supplement: state the RNA-to-protein primary measure; add the three drugs and Nectin-4 and HER2 | NCT06311214 (registry) | Recruiting, no results | S |
| 14 | TROP2 NMR concordance study | **Absent** (NCT07624318) | New trial record; link from `trop2-nmr` | NCT07624318 (registry: three-part IHC, scanner, algorithm; 3,400 planned) | Recruiting, no results | S |
| 15 | BG-C9074 (B7-H4 ADC) | **Absent.** NCT06233942 and the drug, under aliases. Target `b7h4` exists | New trial and drug records | NCT06233942 (registry). Xu 2026, DOI 10.1200/JCO.2026.44.16_suppl.3013 (conference abstract, via Crossref) | Phase 1, conference data | S |
| 16 | BG-C137 (FGFR2b ADC) | **Absent.** NCT06625593 and the drug. Sibling ALK201 trial `nct06656390` exists with `drugs: []` | New trial and drug records; link ALK201 to the same target | NCT06625593 (registry, eligibility names FGFR2b expression or *FGFR2* amplification). Ruan 2026, DOI 10.1200/JCO.2026.44.16_suppl.3025 (conference abstract, ALK201) | Phase 1. No BG-C137 results found | S |
| 17 | B7-H4 and FGFR2b readouts | **Absent as readouts.** FGFR2b 76 mentions, no readout id | New biomarkers `b7h4-expression`, `fgfr2b-expression`. Keep the isoform protein apart from *FGFR2* amplification | Maron 2026, PMID 42190313 (FGFR2b 2+/3+: any, 36.5%; at least 10% of cells, 16.6%, of 7,910). Xu 2026. FORTITUDE efficacy not read (section 4) | Prevalence solid. Selection value not checked here | M |
| 18 | TROP2 PET trials | **Technology covered, trials absent:** NCT07046689, NCT07151898, NCT07685197, NCT06715020, NCT07046455, NCT06203574 | Supplement `trop2-pet` with new trial records. Measurement scope only, no programme re-audit | Each registry record, at least title and primary measures | Early. ADC-response prediction not established | S |
| 19 | VENTANA TROP2 (EPR20043) RxDx Device | **Absent** from `assays.ts` and the corpus | New `assays.ts` row. `"Breakthrough device"` already exists as a regulatory value | Roche Diagnostics release, 2025 (raw page). NCT07291037 ("investigational TROP2 RxDx device") | Breakthrough designation, 29 April 2025 per search result date. Marketing status unverified | S |
| 20 | RNA presented as protein location | **Wrong, generated.** 247 notes | Change `scripts/fetch-target-specificity.ts:426` and regenerate. Add the source paper | Liu 2016, PMID 27104977. Quote in section 5 | Review with wide support | S |
| 21 | Human Protein Atlas staining has no method caveat | **Mention only.** `TargetWhereFound` shows a small sample count per cancer (11 for breast, TROP2) and omits cancers with no medium or high staining | Add the caveat to the generated note as data. A visible label in the component would be product | HPA `cancer_data.tsv`, TACSTD2 rows (raw file). Robbins 2025. Vtorushin 2026 | Raw data verified; comparison is across methods | S |
| 22 | Open questions | **Partly covered.** `trop2-patient-selection` | Correct it (section 5). Add one question: whether calibrated protein amount predicts ADC response better than IHC. Do not name it so it competes with benchmark questions | McNamee 2026. He 2026. QuantifyHER registry | Open by definition | S |
| 23 | Measurement types and compartment | **Absent from schema** | Schema proposal, section 5. **Owner approval needed** | Not applicable | Not applicable | M |

## 3. Leads that were false gaps, or wrong as counted

| Lead | What the search found | Where the coverage is |
|---|---|---|
| "internalization" 5 hits | Spelling. 162 hits for "internali", 61 for the noun. The concept is present; only a record is missing (row 8) | Across 40 files |
| "normalized membrane ratio" 1 hit | 3 under both spellings | `biomarker-readouts-4.ts:123,125`, `pipeline-trials-wave4.ts:1743` |
| TROPION-Lung10 and TROPION-Lung12 | Both have trial records, through `aka` rather than the title | `nct06357533`, `nct06564844` in `pipeline-trials-wave4.ts` |
| TROPION-Lung07, AVANZAR | Records exist and carry registered primary measures | `nct05555732`, `nct05687266` |
| TROP2 and HER2 PET as methods | Technology records and papers exist | `trop2-pet`, `her2-pet`, `immuno-pet`, ZEPHIR paper |
| HER2 IHC reproducibility | Cited with the 26% figure | `b-biomarker-validation`, `paper` record for PMID 35113160 |
| HER2-low and ultralow thresholds | Label thresholds and companion diagnostics held | `her2-low-ihc`, `her2-ultralow`, `her2-ihc-0`, `assays.ts` |
| Antigen loss after CAR-T or bispecifics | Covered | `antigen-escape`, `cd19-expression`, `bcma-expression`, `resistance.ts` |
| Bulk RNA and spatial methods | Covered as technologies. "RNAscope" 0 hits, but "RNA in situ" 7 | `rna-seq`, `spatial-transcriptomics`, `spatial-proteom` mentions |
| CPTAC as a resource | Record exists | `collections.ts:55`, `model-registry.ts:111` |
| QuantifyHER | Already a trial record | `ucsf-breast-trials.ts:1231` |

Counts that were true gaps but misleading: "targeted mass spectrometry" 1 hit is the word *Untargeted* in an MCED test,
so the true count is 0. "Total protein" 2 hits are both UniProt text on B2M. "Surfaceome" 3 hits are one company.
"Antigen density" hits include prostate-specific antigen density.

## 4. Open questions and sources not reached

**Not reached, or not read in full:**

- **The primary TROPION-Lung01 QCS-NMR source.** The WCLC 2024 abstract was not located as a resolvable record, and no
  journal paper was found. The Daiichi Sankyo deck URL returned an HTML page rather than the PDF. The definition and
  figures here were read in raw text, but in reports of the talk (ASCO Post, IASLC ILCN, IASLC EurekAlert), a registry
  and a review, not the abstract. OnCo's own `breast-residual-subclones.ts:19` already names this gap. **Read the
  abstract before any figure ships.**
- **Readouts of AVANZAR, TROPION-Lung07 and TROPION-Lung08 in the biomarker-positive population:** none found. Absence
  in a search is not proof, so recheck on the day of writing.
- **FDA marketing status** of the TROP2 device after April 2025 was not verified. The designation date comes from a
  search result naming Roche's release; the Roche Diagnostics page was read for the device description.
- **Full text:** Europe PMC returned HTTP 500 for several articles, so McNamee 2026 and others were read as abstracts.
  Its body probably holds more comparative data.
- **TROPION-Breast01 TROP2 analysis:** I found no primary source for the claim in `open-questions.ts:79`.
- **The NMR and internalisation association** rests on a review citing translational work. The primary was not resolved.
- **The H-score formula** needs a source read for the term. Only the 0 to 300 range was read.
- **FORTITUDE-101 and FORTITUDE-102 efficacy by FGFR2b level** was not read. Only the pooled prevalence paper was.
- **Why TROPION-Lung12 stopped at 25.** The registry gives actual enrolment and an actual primary completion date of
  10 July 2026 but `whyStopped` is empty. Do not state a reason.

**Open scientific questions a record should present as open:**

- Does any calibrated protein amount predict ADC response better than IHC? No prospective answer found.
- Does the TROP2 ratio hold for other TROP2 ADCs or for breast cancer? The presenter limited it to Dato-DXd, and the
  evidence read is in NSCLC.
- How often does the target change between primary and metastasis, or after an ADC? A 2026 review (Wang, PMID 42974198)
  reports decreases, stability and increases, shaped by site and timing.
- How much does the antibody clone explain? It is plausibly a large part of the TROP2 disagreement in section 1, but
  no paper read compares clones directly, so treat this as a hypothesis.

**Decision for the owner:** whether the HPA caveat in row 21 should be a visible label on `TargetWhereFound`, which
makes it a product change.

## 5. Schema proposal and corrections

### Schema proposal: additive, needs owner approval

`src/lib/schema.ts` and `src/lib/biomarkers.ts` match `^src/lib/` in `scripts/change-class.ts`, so this is **product**.
Under `docs/PRODUCT-APPROVAL.md` it goes through `scripts/propose-product-change.sh` and waits for the owner. Nothing
else in this brief depends on it.

The problem: `expr()` in `biomarker-readouts-4.ts:16` sets `measurement: "ihc-score"` on every surface antigen, and
its pill says "read by a pathologist". That is untrue of a computational score, and of `cd19-expression`, whose summary
says flow cytometry on blood or marrow. `BiomarkerThresholdSchema` requires a regulator and label source, so an
investigational cutoff such as NMR 0.56 has nowhere honest to sit.

Additive only; no existing value or record changes:

1. Add to `MEASUREMENTS`, with a label and tip in the map in `src/lib/biomarkers.ts`:
   - `computational-image-score`: an algorithm scores a digital slide; a pathologist reviews quality.
   - `quantitative-protein`: protein amount in calibrated units, by QIF or targeted mass spectrometry.
   - `rna-expression`: transcript level, by RT-qPCR or RNA sequencing.
   - `flow-cytometry-expression`: surface protein on live cells.
2. Optional field `compartment` on `BiomarkerSchema`: `total`, `membrane`, `cytoplasm`, `membrane-cytoplasm-ratio`,
   `circulating`.
3. Optional array `investigationalCutoffs`: `value`, `drugId`, `cancerId`, `trialNct`, `source`, `quote`, and
   `validation` as `exploratory`, `prospective-ongoing` or `validated`. Kept separate from `thresholds` so a trial
   cutoff can never read as a label.

Moving existing records to the new values would follow as data. Plain alternative if the owner declines: keep
`ihc-score`, and carry the distinction in the summary text.

### OnCo statements found wrong or stale

| File | Statement | Problem | Source |
|---|---|---|---|
| `src/data/biomarker-readouts-4.ts:125` | "it is being validated prospectively (TROPION-Lung12, NCT06564844 and other studies)" | **Wrong trial.** NCT06564844 is an adjuvant stage I trial with DFS as primary, no NMR anywhere in the record, 25 enrolled. OnCo's own `nct06564844` shows 25. Name NCT05555732 and NCT05687266 (registered NMR or TROP2 biomarker primaries), NCT06357533, NCT07291037 | ClinicalTrials.gov NCT06564844 and the others |
| same line | "separated responders" with no direction | Omits that positive means a *lower* membrane ratio, and that the analysis was exploratory | ASCO Post and ILCN reports; IASLC release; Tsvetkova 2026 |
| `scripts/fetch-target-specificity.ts:426`, output on 247 rows of `src/data/target-specificity.ts` | "HPA finds the RNA ... which says where the protein sits" | RNA specificity does not establish protein location. Liu 2016: "transcript levels by themselves are not sufficient to predict protein levels in many scenarios". HPA holds separate subcellular data | PMID 27104977 |
| `src/data/biomarker-readouts-4.ts:139` to `141` (`nectin-4-expression`) | "expressed by almost every urothelial cancer, so enfortumab vedotin is given without a test" | Label fact stands, but incomplete: membranous expression was absent in 39.4% of metastases in one retrospective series, with shorter PFS on the drug when absent or weak | PMID 36534531, 42714834 |
| `src/data/open-questions.ts:79` | "IHC did not separate responders in ASCENT or TROPION-Breast01" | Overstated for ASCENT, which reported response 44%, 38%, 22% by level and said low numbers preclude definitive conclusions. TROPION-Breast01 unverified. The row cites the main ASCENT paper rather than the biomarker analysis | PMID 34116144 |
| `src/data/biomarkers.ts:25` | "PET tracers to select patients are in development" as the only route | Stale by omission: a phase 3 now requires NMR positivity for entry | NCT07291037 |
| `src/data/technologies.ts:343` (`proteomics`) | CPTAC "reveals ... ADC target abundance that transcript levels do not predict" | Only a Wikipedia link supports it. I found no source for the ADC-specific clause in what I read; the general RNA and protein claim is supported | Needs a source or a narrower sentence |
| `src/data/combination-ideas.ts:1337` | "an ADC tolerates this because payload delivery scales with antigen density" | Uncited. Sits awkwardly with DAISY, HERTHENA-Lung01 and BG-C9074, where activity did not track expression simply | PMID 37488289, 37689979; DOI 10.1200/JCO.2026.44.16_suppl.3013 |
| `src/data/trop2-trial-landscape.ts`, `nct06311214` | "An early trial studying the safety and activity of experimental treatment" | Generic. Registry: phase 2 with an RNA-to-protein frequency primary, three drugs, three targets | NCT06311214 |

Not checked: figures on these records beyond the statements quoted. `her3-expression` was consistent with Yu 2023.

## Sources

Registry records read through the ClinicalTrials.gov API on 8 November 2026: NCT05215340, NCT05555732, NCT05687266,
NCT06203574, NCT06233942, NCT06311214, NCT06357533, NCT06551116, NCT06564844, NCT06625593, NCT06656390 (via abstract),
NCT06715020, NCT07046455, NCT07046689, NCT07151898, NCT07291037, NCT07624318, NCT07685197. NCT06203574, NCT07046689,
NCT07151898 and NCT07685197 were read at title and primary-measure level only.

Web pages read as raw text:
[IASLC ILCN, membrane-bound TROP2 in TROPION-Lung01](https://www.ilcn.org/analysis-of-membrane-bound-trop2-in-tropion-lung01-underscores-seminal-advance-in-lung-cancer-digital-pathology),
[ASCO Post, TROPION-Lung01 update](https://ascopost.com/news/october-2024/tropion-lung01-update-dato-dxd-shows-activity-in-previously-treated-advanced-nonsquamous-nsclc/),
[IASLC release on EurekAlert](https://www.eurekalert.org/news-releases/1056464),
[Roche Diagnostics, TROP2 device](https://diagnostics.roche.com/us/en/news-listing/2025/roche-granted-fda-breakthrough-device-designation-for-first-ai-driven-companion-diagnostic-for-non-small-cell-lung-cancer.html),
[Human Protein Atlas cancer_data download](https://www.proteinatlas.org/download/tsv/cancer_data.tsv.zip).
