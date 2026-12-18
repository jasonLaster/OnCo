# Research brief: immune monitoring in cancer patients

Date: 8 November 2026. Corpus read at `0f8ebc256`. This brief decides what OnCo should add; it adds nothing.
It is not medical advice, and no patient-level information was used or appears here.

## 1. Bottom line

**The question OnCo cannot answer today:** "A trial report says a vaccine or immunotherapy produced a T-cell response.
How was that measured, who measures it, how far can the number be trusted, and does it mean the treatment is
working?"

OnCo reports the results of these assays without ever saying what the assays are. "elispot" and "intracellular
cytokine" have zero hits in `src/`, yet the responder groups behind OnCo's autogene cevumeran statements were defined
by one: patients were "classified as responders if ELISpot detected IFNγ+ T cell induction against at least one
vaccine neoantigen" (Rojas 2023, PMC10171177). A reader cannot look that up, and neither `docs/GAPS.md` nor
`docs/proposals/gap-census-2026-11.md` lists this gap, so it is new.

The answer OnCo should be able to give is short and sourced. These assays show that cells responded to a test
stimulus under defined conditions. They do not on their own show benefit. FDA's 2011 guidance on therapeutic cancer
vaccines says: "We consider immune monitoring as mainly exploratory, especially in early phase clinical trials".
The direct precedent is IMA901: T-cell responses were associated with longer survival in phase 2 (Walter 2012), then
the randomised phase 3 found no survival gain from adding the vaccine (hazard ratio 1.34, 95 per cent confidence
interval 0.96 to 1.86, p=0.087; Rini 2016).

**Five additions that fix most of it, in priority order:**

1. **One concept record, "Immune response versus clinical benefit"**, a term in the existing `Endpoints` category,
   linking `surrogate-endpoint` and `surrogate-validation`. Small, and everything else points at it.
2. **Six method records** (kind `technology`, whose `principle` and `limitations` fields fit "what it measures, what
   it does not establish"): ELISpot, intracellular cytokine staining, peptide-HLA multimer staining, T-cell receptor
   repertoire sequencing, mass cytometry, functional cytotoxicity assays.
3. **The link layer, which is the highest-value step:** connect those methods to the vaccine paper and trial records
   that already exist, and add the eight readout papers the corpus lacks (table 2b).
4. **The two missing cautionary trials:** IMCODE001 (`NCT03815058`, randomised autogene cevumeran in melanoma, posted
   results, no record) and IMPRINT with IMA901 (no record). Without them the corpus shows the hopeful half.
5. **Who runs and validates the assays:** the NCI CIMAC-CIDC network, the reporting and proficiency work (MIATA, the
   Cancer Immunotherapy Consortium panels), plus supplements to `stanford` and `adaptive-biotechnologies`.

None of these needs a schema change or a new page. See section 5.

## 2. Gap table

"Mention only" means the words occur but no record explains the thing. Statuses were checked with case-insensitive
pattern searches over `src/` under the aliases shown. Resolved means fetched from Europe PMC, NCBI, ClinicalTrials.gov
API v2 or the named public page on 8 November 2026. "Abstract" means only the abstract was read.

| # | Item | Confirmed status | Recommended action | Primary sources resolved, and what was read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 1 | Immune response versus clinical benefit | **Absent** as a record. Fragments only: `src/data/confidence.ts:28` ("immunogenicity is real, efficacy unproven"), caveats on `paper-rojas-mrna-neoantigen-vaccine-pancreatic-nature-2023` | New `term`, category `Endpoints`. Do not duplicate `surrogate-validation`; link it. Name it for its subject, not as a question | FDA, Clinical Considerations for Therapeutic Cancer Vaccines, October 2011 (fda.gov/media/82312, section on monitoring and biomarkers read in full). Walter 2012, PMID 22842478, abstract. Rini 2016, PMID 27720136, abstract with findings. Kantoff 2010, PMID 20818862, abstract. Sheikh 2013, PMID 22865266, abstract. Rojas 2023, PMC10171177, full text. Anderson 2008, PMID 18711176, metadata only | Regulator's framing and randomised results are firm. Every within-arm correlation is exploratory | S |
| 2 | ELISpot | **Absent** (`elispot`, `eli-spot`, `enzyme-linked immunospot`, `fluorospot`, `immunospot`: 0) | New `technology` `elispot`. State that an approved TB ELISpot exists, so "research only" would be wrong | Czerkinsky 1983, PMID 6361139, abstract (original, antibody-secreting cells). Janetzki 2008, PMID 17721781, abstract (panels of 36 then 29 laboratories). Moodie 2010, PMID 20549207, abstract (no consensus response rule; non-parametric test recommended). Moodie 2012, PMID 21956511, abstract. FDA PMA P070006, T-SPOT.TB, openFDA record | Method established. Positivity rules vary. No source found validating it to guide a cancer decision for one patient | M |
| 3 | Intracellular cytokine staining, polyfunctional cells, degranulation | **Absent** (`intracellular cytokine`, `polyfunctional` in this sense, `CD107` in this sense: 0). All 5 case-sensitive `ICS` hits mean something else | New `technology` `intracellular-cytokine-staining`, covering CD107 as a degranulation readout, not killing | Maecker 2005, PMID 15978127, abstract (mean inter-laboratory CV 17 to 44 per cent). McNeil 2013, PMID 23788464, abstract (110 laboratories, 110 gating approaches, variability dropped with one strategy). Cossarizza 2021, PMID 34910301, abstract. Betts 2003, PMID 14580882, abstract. Seder 2008, PMID 18323851, abstract (infection vaccines, so do not transfer its "quality" claim to cancer) | Method established. Polyfunctionality as a predictor of cancer benefit: not established by anything read | M |
| 4 | Peptide-HLA multimer staining | **Mention only.** Of 36 `tetramer` hits, 33 are protein-structure text; 3 are in `src/data/people-cassian-yee-2026-11.ts` | New `technology` `peptide-hla-multimer` | Altman 1996, PMID 8810254, abstract. Britten 2009, PMID 19259668, abstract (27 laboratories; three recommendations, including at least 100,000 CD8 T cells). Hadrup 2009, PMID 19543285, abstract. Bentzen 2016, PMID 27571370, abstract. Ramachandiran 2007, PMID 17187819, abstract. NCT02210104 registry: whyStopped "Issues with tetramer staining" | Method established. Measures binding only, for one peptide and one HLA type | M |
| 5 | T-cell receptor repertoire sequencing and clonality | **Mention only.** Papers, `idea-bio2-tcr-repertoire-early-readout`. No method record. `TCR clonality` is already an alias of `ig-tcr-clonality`, a lymphoma diagnostic sense | New `technology` `tcr-repertoire-sequencing`. Must separate three senses: repertoire monitoring, clonoSEQ residual disease, lymphoma clonality. Include MANAFEST; supplement `kellie-smith` | Barennes 2021, PMID 32895550, abstract (nine methods, marked differences). Zhang 2017, PMC5327583, abstract. Shugay 2015, PMID 26606115, abstract. Rubelt 2017, PMID 29144493, metadata. Cha 2014, PMID 24871131, abstract. Danilova 2018, PMID 29895573, abstract. Khattak 2026, PMID 42223134, abstract | Associations with response are retrospective or descriptive. No locked metric found | L |
| 6 | Mass cytometry (cells in suspension) | **Mention only** (`standard-biotools`, `flow-cytometers`, `teiko`). `imaging-mass-cytometry` is a different measurement, on tissue sections | New `technology` `mass-cytometry` linked to `imaging-mass-cytometry` and `standard-biotools`. Keep the two separate | Bandura 2009, PMID 19601617, abstract. Bendall 2011, PMID 21551058, abstract. Sahaf 2021, PMID 34266889, abstract (intersite CV under 20 per cent for most cell subsets). Krieg 2018, PMID 29309059, abstract, with its Author Correction PMID 29967347 | Reproducible across sites. Predictive claims are exploratory with one blinded validation cohort in melanoma | M |
| 7 | Functional cytotoxicity assays | **Mention only** (`papers-cited-wave7.ts:580` abstract, an idea record). | New `technology` `t-cell-cytotoxicity-assays` | Brunner 1968, PMID 4966657, metadata only. Noto 2013, PMID 24378436, abstract. Rabinovich 2019, PMID 31525367, abstract. Sahin 2017, PMID 28678784, abstract (killing of autologous tumour cells shown in two patients) | Closest to the biological question, still a laboratory model. Noto 2013: cytolytic activity "is rarely evaluated" | S |
| 8 | Reporting and harmonisation: MIATA, proficiency panels | **Absent** (`MIATA`, `Janetzki`, `Britten`, `Moodie`: 0) | New `term` "T-cell assay reporting and harmonisation"; cite from rows 2 to 5 | Janetzki 2009, PMID 19833080, abstract. Britten 2011, PMID 21080166, abstract. Britten 2012, PMID 22840835, metadata only | Consensus reporting framework. miataproject.org did not connect | S |
| 9 | PBMC and sample handling | **Mention only** (13 hits, no record under `pbmc` or `peripheral-blood-*`) | New `term` `pbmc` | Maecker 2005 (cryopreserved PBMC gave lower inter-laboratory CV than whole blood). Janetzki 2008 (overnight rest and apoptotic cell counting). Sahin 2026 full text (only 8 of 14 patients had enough PBMCs for the second assay) | Established practical limit | S |
| 10 | NCI CIMAC-CIDC network | **Absent** (`CIMAC`, `CIDC`, `Cancer Immune Monitoring`: 0) | New `institution` with `institutionType: "consortium"` | Chen 2021, PMC8491462, full text: four centres (Dana-Farber, Mount Sinai, MD Anderson, Stanford), assay tiers. Sahaf 2021. NCI's own page not reached (section 4) | Described from 2021 papers. Current funding unverified | S |
| 11 | Academic core facility as a worked example: Stanford Human Immune Monitoring Center | **Absent** (`HIMC`, `human immune monitoring`: 0). `stanford` exists | Supplement `stanford` (`src/data/institutions.ts:77`). No new record | med.stanford.edu/iti/himc and its flow, mass cytometry and genomics pages, the panel PDF (revised April 2025), the facility's iLab page: all read. Lists intracellular cytokine assays, CyTOF panels of 30 to 38 antibodies, bulk and single-cell TCR repertoire. Those pages do not list ELISpot or tetramers and do not state CLIA status | Facility's own description only | S |
| 12 | Adaptive's research receptor sequencing | **Mention only.** `adaptive-biotechnologies` (`src/data/spikes/all-leukemia.ts:27`) describes clonoSEQ only; `immunoseq` 0 | Supplement the record. Do not create an "immunoSEQ" record: the company's page, reached at the old immunoSEQ address, does not use that name | adaptivebiotech.com, page read: research receptor sequencing "from preclinical development through Phase 3 clinical trials" | Company's own claim, unverified | S |
| 13 | Spectral flow cytometry | **Has a record** (`flow-cytometers`, `src/data/machines-wave.ts:253`) but one clause only | Supplement `flow-cytometers` and term `flow-cytometry` with the monitoring use. No new record | Park 2020, PMID 32830910, abstract (40 colours, limited trial samples) | Panel paper; no outcome claim | S |
| 14 | Assay links on existing vaccine records | **Mention only.** The records report T-cell results without naming a method, except where a quoted abstract does | Supplement `paper-rojas-...`, `paper-sethna-...`, `paper-pant-nat-med`, `paper-nct03897881-j-clin-oncol-2026-update`, `neovax`, `autogene-cevumeran`, using `technologies` and notes | See table 2b | As in 2b | M |
| 15 | Vaccine readout papers | **Absent as paper records.** Ott 2017 and Sahin 2017 appear only as person citations (`people/key-opinion-leaders.ts:1248,1253`); the rest 0 by DOI | New `paper` records, 8: Ott 2017, Sahin 2017, Keskin 2019, Hilf 2019, Awad 2022, Lopez 2025, Braun 2025, Sahin 2026. Run `npm run dedupe` first | Identifiers in 2b and row 7, all resolved | Phase 1 single-arm data. Immunogenicity, not efficacy | M |
| 16 | IMCODE001 | **Absent** (`NCT03815058`, `IMCODE001`: 0) | New `trial`; add to `autogene-cevumeran.trials` | NCT03815058 raw API record, posted results: PFS 8.3 against 7.9 months, hazard ratio 0.79 (0.49 to 1.27), p=0.3284; acronym confirmed. No published primary paper found | Randomised phase 2. Registry results, not peer reviewed | S |
| 17 | IMA901 and IMPRINT | **Absent** (`IMA901`, `NCT01265901`: 0). `immatics` exists | New `drug` (tag `failure`) and `trial`, 2 `paper` records; supplement `immatics` | NCT01265901 registry (secondary outcome "Cellular immunomonitoring"). Rini 2016, Walter 2012, abstracts | Randomised phase 3, negative | S |

### 2b. How the vaccine trials report immune readouts

This is the join the corpus lacks. Assay names come from the text named in the last column. "Corpus" gives the record
holding the paper, where one exists.

| Study | Corpus | Assay read in the source | Immune result | Clinical claim, and how far it goes | Read |
|---|---|---|---|---|---|
| Rojas 2023, autogene cevumeran, resected pancreatic, DOI 10.1038/s41586-023-06063-y | `paper-rojas-...` | Ex vivo IFNγ ELISpot defines responder; clone tracking | 8 of 16 | Recurrence-free survival not reached against 13.4 months, P=0.003, HR 0.08 (0.01 to 0.4); landmark HR 0.06 (0.008 to 0.40). **Non-randomised comparison within one arm.** Authors report equal SARS-CoV-2 vaccine responses in both groups as evidence against confounding by immune fitness | Full text |
| Sethna 2025, follow-up, DOI 10.1038/s41586-024-08508-4 | `paper-sethna-...` | Same ELISpot classification; TCR clone tracking | 25 of 108 vaccine neoantigens ELISpot-positive in 8 responders; clone lifespan is a model estimate | P=0.007 at 3.2 years. Authors say "may delay" recurrence | Full text in part |
| Ott 2017, melanoma, DOI 10.1038/nature22991 | Person citation | IFN-γ ELISPOT and ICS, ex vivo and after in vitro expansion | CD8 responses not seen directly ex vivo; seen in 8 of 17 pools after one round of expansion. **Preparation changes the reading** | None to claim from this design | Full text in part |
| Keskin 2019, glioblastoma, DOI 10.1038/s41586-018-0792-9 | Named on `neovax` without DOI | ELISPOT, ICS, single-cell TCR | Responses in patients not on dexamethasone | Feasibility and immune milieu | Full text in part |
| Hilf 2019, glioblastoma, DOI 10.1038/s41586-018-0810-y | None | Not read beyond abstract | "strong immunogenicity" | Feasibility | Abstract |
| Awad 2022, lung, DOI 10.1016/j.ccell.2022.08.003 | None | Not read beyond abstract | De novo CD4 and CD8 responses | Phase 1b; associations only | Abstract |
| Pant 2024, ELI-002 2P, DOI 10.1038/s41591-023-02760-3 | `paper-pant-nat-med` | Ex vivo; ICS for IFNγ, TNFα, IL2 | 21 of 25 | Median recurrence-free survival not reached against 4.01 months split at median T-cell fold rise. **Immunogenicity and RFS were exploratory endpoints** | Full text in part |
| Lopez 2025, autogene cevumeran, advanced solid tumours, DOI 10.1038/s41591-024-03334-7 | None | Two IFNγ ELISpot approaches, ex vivo and after expansion | 71 per cent of patients | Phase 1; safety was primary | Full text in part |
| Braun 2025, kidney, DOI 10.1038/s41586-024-08507-5 | None | IFNγ ELISpot ex vivo and after stimulation; TCR | All 9 participants responded | No recurrence at a median 40.2 months. **9 participants, no unvaccinated comparison** | Full text in part |
| Sahin 2026, breast, DOI 10.1038/s41586-025-10004-2 | None | Ex vivo ELISpot in 14; second ELISpot after stimulation in 8 | "nearly all patients" | 11 of 14 relapse-free up to six years. **No control group** | Full text in part |
| Khattak 2026, KEYNOTE-942, DOI 10.1200/jco-26-00835 | `paper-nct03897881-...` | TCR clonality; platform not stated in the abstract | Higher clonality and novel clonotypes with the combination | Benefit comes from randomisation (RFS HR 0.510). The clone finding among recurrences is descriptive. "Five-year analyses were descriptive" | Abstract |
| Kantoff 2010, IMPACT, DOI 10.1056/NEJMoa1001294 | `sipuleucel-t`, paper | Not read beyond abstract | Responses observed | Overall survival gain, no change in time to progression. Sheikh 2013 correlations are post hoc | Abstract |

**Registry finding.** Of 11 vaccine registry records read through the API (NCT04161755, NCT03897881, NCT05933577,
NCT05968326, NCT03815058, NCT04853017, NCT05726864, NCT01480479, NCT01265901, NCT01479244, NCT00065442), only IMPRINT
lists an immune outcome and none lists one as primary. NCT04161755 does not list one even though the Rojas abstract
names vaccine-induced T cells among its end points. **OnCo's registry fetchers cannot fill this gap; it has to be read
from papers.**

**Assay maturity.** Chen 2021 Table 1 puts CyTOF in Tier 1 (planned for all or most trials), TCR-seq in Tier 2
(selected trials), and "ELISPOT analysis for cytokine secreting cells" and "HLA tetramers for antigen-specific T cells"
in Tier 3 ("highly novel and exploratory"). That is one network's 2021 planning choice, not a judgement on the assays,
and it should not be quoted as one. ELISpot dates from 1983.

### Notes for whoever writes the records

- **Alias collisions.** Do not alias bare `ICS` (Irish Cancer Society, interferon consensus sequence) or `tetramer`
  (33 protein-structure hits). `TCR clonality` already belongs to `ig-tcr-clonality`. Use longer forms.
- **Copy with no universal number.** Do not give a positivity cut-off for any assay: Moodie 2010 records no consensus
  and each study sets its own (Pant used more than 2-fold over baseline and at least 50 spot-forming cells).
- **"Immunogenicity" has two senses.** Vaccine papers mean the intended response; elsewhere it can mean an unwanted
  response against a drug. The concept record should say so, with a source found at writing time.
- **A term needs `wikipedia` or `wikipediaChecked`** for the term gauge. Check these at writing time.
- **Copy for the reader's own results.** A research readout may not be a clinical test result (section 4), so
  write "ask the trial team what this was measured against", and never "your number means".

## 3. Leads that turned out to be false gaps

Coverage already exists; supplement or link, do not rewrite.

| Lead | Where the coverage is |
|---|---|
| Flow cytometry | Term `flow-cytometry` (`src/data/terms-jargon.ts:113`) and machine `flow-cytometers` (`src/data/machines-wave.ts:253`) |
| Imaging mass cytometry | `imaging-mass-cytometry` (`src/data/technologies.ts:1116`). The 13 "mass cytometry" hits are mostly this, vendors and institutions |
| A company that runs immune monitoring | `teiko` (`src/data/companies-startups.ts:29`), with its claims correctly labelled as the company's own |
| Surrogate endpoints | `surrogate-endpoint` (`src/data/terms-basics.ts:805`), `surrogate-validation` (`src/data/trial-design-wave.ts:248`) |
| Clonotype tracking as a clinical test | `clonoseq` (`src/data/tests.ts`) and `ig-tcr-clonality` (`src/data/spikes/lymphoma-molecular.ts:891`). Both are residual disease or diagnosis, not vaccine response |
| Repertoire software | `mixcr` (`src/data/software.ts`), `tcrdist3` (`src/data/open-source.ts`) |
| The vaccine drugs and pivotal trials | `intismeran-autogene`, `autogene-cevumeran`, `neovax`, `eli-002-7p`, `rindopepimut`, `sipuleucel-t`, `interpath-001`, `amplify-7p`, `act-iv` |
| Immune cells as a prognostic tissue score | `immunoscore` (`src/data/spikes/colorectal-core.ts:540`). Tissue density, not a response assay; link, do not merge |

Correction to the lead counts: "tetramer 36" overstated coverage, because 33 of those hits describe protein complexes
such as DNA polymerase delta. "immune monitoring 3" is 7 under wider spellings, of which only the `teiko` record and one
idea are about this subject. `autoimmune monitoring` and post-rituximab monitoring are different things.

## 4. Open questions and sources not reached

**Not reached**

- NCI's own CIMAC-CIDC page: two guessed cancer.gov addresses returned 404, and `cimac-network.org` failed certificate
  verification. Network composition is from Chen 2021 only. Whether it is still funded in this form is unverified.
- miataproject.org: no connection. FNIH's PACT page: 403 behind a bot check.
- Elicio's own AMPLIFY-7P result. Its site gave no usable release, and NCT05726864 has no posted results. OnCo's claim
  was therefore not checked, and this brief does not rely on it.
- A published IMCODE001 primary paper. Europe PMC finds only reviews citing the id; those were not read.

**Read only in part**

- Abstract or metadata only: Walter 2012, Rini 2016, Weller 2017, Britten 2012, Anderson 2008, Brunner 1968, Rubelt 2017.
  **Immune results within IMPRINT were not read,** so whether vaccinated responders fared better inside that trial is
  open. Read the paper before writing the concept record.
- ACT IV's immune data are not in its abstract, and PRESENT's phase 3 paper was not resolved by the search run. Do not
  use either as an "immune response without benefit" example until the full text is read.
- "Full text in part" in 2b means targeted passages of the open-access text, not a full read.

**Questions for whoever writes the records**

- Does any cancer use of these assays have regulatory validation to guide one patient's treatment? None was found, but
  the search was not exhaustive. Write "no source found", not "none exists". ELISpot is a regulated format in TB
  (PMA P070006), and clonoSEQ shows a sequencing assay can be authorised for its own purpose.
- Can a person obtain these tests outside a trial? Stanford's facility has an external-user route described on its iLab
  page, aimed at projects, with no page read addressing individuals. 42 CFR 493.3(b)(2) (read at Cornell LII) exempts
  research laboratories "that test human specimens but do not report patient specific results for the diagnosis,
  prevention or treatment of any disease". What that means for a given result needs CMS or legal review; do not
  paraphrase it as advice.
- Whether FDA's 2011 guidance has been superseded was not searched; the document itself was read. The other FDA
  document read, on cancer endpoints (fda.gov/media/71195), contains no occurrence of "immun". EMA and other regulators
  were not read.
- INTerpath-001 full data are pending. Nothing read says it will report an immune correlate, or that a T-cell measure
  explains its result. Do not write one in.
- Whether `technology` or `term` is the better home for the six methods is a judgement call. `technology` follows
  `imaging-mass-cytometry`; the implementer should check how hover definitions in `src/lib/term-hover.tsx` treat each kind.

## 5. Owner approval, and existing statements found wrong or stale

**Ships as data, per `scripts/change-class.ts`:** new or supplemented records in `src/data` using existing kinds,
existing `sections` and existing categories. This document is `docs/`, class "neither".

**Would wait for the owner, and is not recommended at this stage:**

- A hub page such as `/immune-monitoring/`, or any change in `src/app` or `src/components`. **PRODUCT.**
- A structured `immuneReadouts` field in `src/lib/schema.ts`, and anything rendering it. **PRODUCT.** Worth raising with
  the owner once 2b exists as prose, since the question it would answer is real.
- Adding immune assays to `/assays/`. Its `AssayPlatform` type sits in `src/data/assays.ts`, but the page is defined as
  tests "whose cut-offs gate biomarker-selected drugs", and these do not gate any. Changing that is deciding what a page
  shows. **Treat as PRODUCT; recommend against.**
- New section ids, navigation or labels in `src/lib/i18n`. **PRODUCT.**

**Statements to correct.** These are data fixes. Each needs checking and its `asOf` updated; none was edited.

| File | Statement | Problem | Source |
|---|---|---|---|
| `src/data/drugs.ts:732` (`autogene-cevumeran`) | "Phase 2 IMCODE003 ... and trials in colorectal (ctDNA+ after surgery) and melanoma" | **Stale.** The melanoma trial has posted results and they are absent: PFS HR 0.79 (0.49 to 1.27), p=0.3284. Add IMCODE001 | NCT03815058 results, first posted 30 January 2026 |
| `src/data/cancers.ts:189` | "show durable T-cell responses correlating with recurrence-free survival" | True but unqualified. Reads as evidence of benefit; it is 16 patients with no randomised comparison | Rojas 2023 |
| `src/data/technologies.ts:806` | Same clause, with "(phase 1, Balachandran)" | Same, milder. Add the sample size and "not randomised" | Rojas 2023 |
| `src/data/key-papers/blood-immune-cell.ts:528` onward | "It is the strongest human evidence so far" | Superlative with no comparator (house style). Overtaken for clinical evidence by KEYNOTE-942 and INTerpath-001. The record's own caveats are good; HR 0.08 is correct | Rojas full text; `docs/HOUSE-STYLE.md` |
| Same record, `trials: ["interpath-001"]` | Links a pancreatic phase 1 to a melanoma phase 3 of a different drug | **Wrong link.** Should be `autogene-cevumeran-phase-1` (NCT04161755, already in its own `links`). `cancers` also lists melanoma | Rojas abstract; registry |
| `src/data/mechanisms.ts:655` and `:657` | "INTerpath-001 follow-up supplies immune-monitoring data" | **Unverified.** The registry record lists no immune outcome and the Merck release reports none. Reword or source | NCT05933577; Merck release, read |
| `src/data/open-questions.ts:283` | "phase 3 (INTerpath-001) is the test" | **Stale** for recurrence: it was announced positive on 19 August 2026, as `src/data/trials.ts:235` says. Overall survival and manufacture stay open | Merck release |
| `src/data/spikes/pancreatic.ts:58` and `:117` | AMPLIFY-7P missed its endpoint, "~14% absolute DFS benefit" post hoc | **Citation gap, not shown wrong.** The only link is a registry record with no posted results | NCT05726864 API |
| `src/data/people/us-east.ts:254` (`kellie-smith`) | Paper titled "MANAFEST: a functional assay to detect and track ..." | Not the paper's title, and no DOI. Real title: "The Mutation-Associated Neoantigen Functional Expansion of Specific T Cells (MANAFEST) Assay: A Sensitive Platform for Monitoring Antitumor Immunity" (Smith is last author) | PMID 29895573 |
| `src/data/spikes/all-leukemia.ts:27` (`adaptive-biotechnologies`) | Describes clonoSEQ only | Incomplete | Company page |

**Checked and correct:** INTerpath-001's 1,137 patients match Merck's release (the registry shows 1,089, last updated
24 September 2025). The Rojas HR 0.08, the Sethna figures, KEYNOTE-942's five-year hazard ratios, the
sipuleucel-T figures and the NCT02210104 withdrawal reason all match their sources.
