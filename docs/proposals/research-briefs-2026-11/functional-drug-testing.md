# Research brief: functional drug testing of a patient's own tumour

Base: `origin/main` at `0f8ebc256`. Sources read on 8 November 2026. This brief decides what OnCo should add; it adds
nothing. Re-read every figure against its source before printing it on a page.

## 1. Bottom line

**The question OnCo cannot answer today:** "A company will grow or test my tumour against a panel of drugs. Has anyone
shown that patients do better when treatment follows the result, how repeatable is the result, who regulates and pays
for it, and what should I ask?"

OnCo has the pieces: a hub record, a haematology record, 19 linked companies, a Medicare record. It does not have the
answer. The hub's only source is a Wikipedia link, its evidence sentence is out of date, and the published randomised
trials appear nowhere in the corpus.

**The 5 additions that fix most of it**

1. **Rewrite the hub `functional-drug-testing`** around three separate evidence tiers (below), with real sources, the
   aliases readers use, and an `evidence:insufficient` tag for the class. Rows 1, 21.
2. **Add the randomised evidence:** a ChemoID technology record, the glioblastoma trial, a corrected ovarian trial
   record, and a chemosensitivity-assay history record holding the neutral 2007 trial and ASCO's 2004 and 2011 positions.
   Rows 2 to 6.
3. **Add the regulator and payer position:** the 2026 ASCO notice and NCI statement on the hub, and a new record for
   commercial payer policies. Rows 7, 8.
4. **Add one plain record on what a screen can and cannot show:** failed cultures, normal-cell overgrowth, handling,
   exposure time, and variation between laboratories. Row 17.
5. **Correct the vendor and evidence statements** in section 5, using the RGCC record
   (`src/data/companies-sponsors.ts`) as the model. It already separates laboratory certificates from clinical benefit.
   Rows 18 to 20, 22 to 26.

### What has been shown: three different kinds of evidence

Keep these apart on the page. Most marketing merges them.

**A. Randomised, treatment chosen by the assay versus physician's choice** (the only design that tests benefit)

| Trial | Assay and setting | Result | What limits it |
|---|---|---|---|
| Ranjan 2023, NCT03632135 | ChemoID, recurrent glioblastoma, 78 randomised | Interim: median survival 12.5 v 9 months, HR 0.44 (95% CI 0.24 to 0.81) | Enrolment stopped at the first interim analysis after 35 deaths. Registry posts 12 v 7.5 months. Cordgenics sponsored; two authors declare intellectual property licensed to it. Chemotherapy panel only |
| Herzog 2025, NCT03949283 | ChemoID, platinum-resistant ovarian, 81 randomised | Final response rate 50% v 5%; PFS 11.0 v 3.0 months, HR 0.27 (0.15 to 0.49) | Stopped at the first interim analysis. Same sponsor and same intellectual property disclosure. Control response of 5% compares with 26% (intention to treat) in Cree 2007, a different era and panel. Registry still shows 150 estimated and active |
| Cree 2007 | ATP-TCA, platinum-resistant ovarian, 180 randomised | Response 31% v 26% by intention to treat; PFS 104 v 93 days, HR 0.8 (0.59 to 1.10), not significant; no overall survival difference | Crossover; authors call the assay investigational and ask for a larger trial |
| Samson 2004 (review) | Seven assays | Two randomised trials found; one higher response, one no survival difference | "These results do not establish the relative effectiveness" |

Two positive trials of one assay do not carry over to organoid panels, mass response or fragments, each of which
measures something else. I found no independent replication of either ChemoID trial and no published randomised trial
in which an organoid result chose treatment (search limits in section 4).

**At least twelve registered randomised trials (two withdrawn) are the next test:** organoid-guided NCT04931394 (pancreatic adjuvant, 240 actual,
registry says completed, no results found), NCT04931381, NCT05352165, NCT05832398, NCT06268652, NCT06102824, NCT07106528;
withdrawn with 0 enrolled NCT05378048; pharmacoscopy-guided NCT06138990 (relapsed AML) and NCT06620380 (brain
metastases); ex vivo glioblastoma NCT06512311 (ATTRACT); ChemoID NCT03632798 (withdrawn, 0 enrolled). PASS-01 is not one
of them: it randomised two chemotherapy regimens, and organoids were correlates.

**B. Single-arm: treated by the assay, usually compared with the patient's own previous treatment** (cannot separate
the test from selection)

| Study | Who got assay-guided treatment | Result as reported |
|---|---|---|
| Kornauth 2022, EXALT (blood cancers) | 56 of 143 | 30 of 56 (54%) had PFS over 1.3 times the previous treatment |
| Snijder 2017, interim (blood cancers) | 17 of 48 | 15 of 17 responded v 4 of 17 on previous treatment |
| Malani 2022 (AML tumour board) | 37 of 186 patients | 59% objective response |
| Acanda De La Rocha 2024 (children) | 6 of 25 | 5 of 6 with PFS ratio above 1.3; authors call it proof of principle |
| Jensen 2023 (colorectal, organoid) | 34 of 90 | 17 of 34 progression-free at two months; median OS 189 days; non-comparative |
| **Ooft 2021, SENSOR (colorectal, organoid)** | **6 of 61** | **No objective responses. Authors: "limited value" in this population** |

The funnel is the reader's fact: most people enrolled did not end up on assay-guided treatment.

**C. Correlation: patients treated without the assay, result compared afterwards** (shows prediction, not benefit)

- VenEx (Kytölä 2025, 104 patients, one drug, result in a median 3 days): 85% complete remission if sensitive in previously
  untreated AML; survival 28.7 v 5.5 months. The strongest correlation found here, for one drug in one disease.
- SMARTrial (Liebers 2023): reports within 7 days for 91% of 80; ex vivo chemotherapy resistance predicted failure.
- Ooft 2019: organoids predicted irinotecan response but failed for 5-FU plus oxaliplatin.
- Wensink 2021 pooled: sensitivity 0.81, specificity 0.74; the authors say these are likely overestimates.
- Vegter 2026 (ovarian): 12 studies, cohorts of 6 to 61, only 2 prospective.
- Tian 2014, ChemoFx (262 patients, blinded): PFS HR 0.67 (0.50 to 0.91).
- Shuford 2021, Kiyatec: 17 of 20 temozolomide predictions correct.
- Stevens 2024, Travera: 80% accuracy; 41 patients matched.
- Gobits 2026, Xilis: 37 models from 21 patients, 83% accuracy.
- Bar 2026, Curesponse: outcomes in 45 of 278 reported.

The last four are company-authored, and developer-only validation should be stated.

### How reproducible the assays are

- **Within one laboratory it can look good; this is the vendor's own number.** Xilis reports coefficients of variation of
  at most 2.5%. A SageMedic preprint reports a split-sample concordance of 0.95 (unreviewed, 6 samples).
- **Across laboratories it is the open problem.** Willoch-Allen 2026 (993 AML samples, four cohorts) found systematic
  differences from time to testing, culture medium, viability assay and sample type, and peripheral blood read as more
  sensitive than marrow. Struyf 2024: freezing "can lead to systematic errors". Kuusanmäki 2023: conditions "significantly
  influenced" accuracy. Niepel 2019 shows context-dependent variation across five centres even in cell lines.
- **Method choices change the answer.** Smabers 2024: medium additive, curve fit and metric changed the correlation with
  patients. Hafner 2016: IC50 depends on how many divisions occur during the assay. Bhola 2020: vulnerabilities changed as
  cells expanded ex vivo.
- **The culture may not be the tumour.** Dijkstra 2020: 80% of organoids from intrapulmonary lung cancers had a normal
  copy-number profile; the pure tumour organoid rate was 17%.
- **Reported success varies widely and uses different denominators:** organoids 57% (SENSOR, 31 of 54), 50% (PASS-01), 60%
  (biliary, 26 of 43); slices 77% of 30 biopsies, after 8 of 41 had no tumour cells; mass response 78%; fragments 89%; AML
  venetoclax 98%.
- I found no cross-laboratory ring trial of commercial solid-tumour assays. NCI names this as a next step, and OnCo already
  proposes it (`idea-bio1-organoid-assay-clinical-validation`).

### What regulators, societies and payers have said

- **ASCO:** 2004 and 2011: not recommended outside trials (Burstein 2011). A clinical notice of 14 July 2026 reportedly
  archives these for modern assays, says they should not drive coverage decisions, and neither recommends for nor against
  modern assays. **I could not read the notice itself** (section 4).
- **NCI:** the Director's post of 6 August 2026 is supportive but says "We need rigorous clinical evidence" and "Our immediate
  task is generating evidence". Disclose that the author invented BH3 profiling (already in `src/data/people/us-east.ts`).
- **FDA:** the LDT rule was vacated on 31 March 2025 and the text reverted on 19 September 2025, so these tests can be sold
  with laboratory certification and no FDA review of clinical claims. openFDA shows no PMA under Travera, Kiyatec or
  Cordgenics.
- **Medicare:** NCD 190.7, effective 1 July 1996 and still current in the CMS API: "considered experimental, and therefore,
  not covered". It predates every current product. Whether it binds a modern assay is an open question.
- **Commercial payers:** BCBS Tennessee (revised 4 September 2025: "DO NOT MEET COVERAGE CRITERIA"), BCBS South Carolina ("NOT
  MEDICALLY NECESSARY") and Premera (6 February 2026: "not reimbursable") all exclude these assays, citing a lack of published
  literature. BCBST names ChemoID and 3D Predict Ovarian in its code table. Neither BCBST nor Premera cites Ranjan 2023 or
  Herzog 2025 (searched by author and journal), and Premera's ChemoID discussion rests on a 2017 study.

### Services sold (their own public pages)

| Service | Method | Route | Turnaround stated | Cost stated | Own evidence statement or notable wording |
|---|---|---|---|---|---|
| Travera Rapid Therapy Selection | Single-cell mass | Oncologist orders | 2 days | Early access: $500 for a set panel with outcome data shared; $1,000 per drug for a custom panel; not reimbursable (page footer 2024) | "While our evidence is still small, it is growing" |
| Cure First, PARIS | Organoids plus molecular | Physician receives results | Average 21 days | Not stated on pages read | Nonprofit; states 93% success and 462-patient cohort, footnotes not readable. "PARIS is a registered trademark of Tempus AI" |
| SageMedic SAGE Oncotest | 3D microtumours | Physician order | 7 to 10 days | Not stated; "currently not covered by insurance" | Cites own meta-analysis and predecessor EDR test; 88% from "internal validation data" |
| Kiyatec 3D Predict Glioma | 3D spheroids | Doctor orders | 7 to 10 days | Bills insurance; financial assistance; "accepts all insurance plans and Medicare" | Accepting a plan is not the same as being covered |
| First Ascent Biomedical | Live cells plus genomics | Oncologist orders | Aims for 10 days | Not stated; contact for pricing | Publishes its own caveat: small, non-randomised, earlier methods |
| Curesponse cResponse | Tumour fragments | Not read | Not read | Not read | Site returned placeholder text; evidence from Bar 2026 |
| Elephas elive | Live biopsy fragments, cytokines | "select oncologists" | Not read | Not read | Footer: "For Research Use Only - Not for use in diagnostic procedures" |
| Oncosyne | Tumoroids | Under validation | n/a | n/a | "being validated in an ongoing clinical performance study" |
| ChemoID (Cordgenics) | Cancer stem cell cytotoxicity | **Unverified** | **Unverified** | **Unverified** | Site refused automated access; PLA 0435U in payer tables |

Also relevant: SpeciCare preserves live tissue rather than testing it, at $3,999 plus storage and shipping on its own page.
NCI names saving living tissue as the first practical barrier, because routine formalin kills the cells. Without this a
reader learns about the test too late to ask for fresh tissue at biopsy.

### Recommended home: `technology` records with an `evidence:<grade>` tag, in a new data file

Proposed file: `src/data/functional-testing-2026-11.ts`, with supplements to the owning files for existing records.

- **Why technology:** `src/components/EntityDetail.tsx:255` renders the grade chip only for `e.kind === "technology"`, so the
  chip appears with no product change. `tldr`, `principle`, `strengths` and `limitations` fit. The EXALT record is a precedent
  for a technology named after a clinical programme.
- **Adapt the tag, not `complementary.ts`.** `src/data/complementary.ts` adds `complementary` and `supportive-care` tags,
  its test requires entries in `COMPLEMENTARY_INDEX`, and `USES` describes symptom purposes. These tests are not supportive
  care. The grade scale itself fits, including "guidelines say it may be offered or reserve judgement".
- **Not `src/data/assays.ts`:** every row needs an `analyte` and a `cutoff` that "gates therapy", `AssayPlatform` has no
  functional option, and it renders on target dossiers. A drug panel has no such row.
- **Not `drug` records as in `src/data/tests.ts`:** that is the convention for named tests, but `evidence:` on a drug does not
  render (see `cancerguard`), and a test here would not read as graded. Use `drug` only if the owner extends the chip.
- **`term` only for vocabulary and policy:** payer positions, following `medicare-ncd-190-7`, and the assay history.
- **Run `src/lib/complementary.test.ts` and `src/lib/corpus-rules.test.ts` on the first record.** I ran no gates, as instructed.

## 2. Gap table

Grades use the existing scale in `src/lib/complementary.ts` and apply to one stated purpose: choosing treatment by the assay.
No item earns `strong`. Effort: S under half a day, M about a day, L several.

| # | Item | Confirmed status | Action | Proposed grade and reason | Primary sources resolved and what I read | Effort |
|---|---|---|---|---|---|---|
| 1 | Hub for the whole field | Record `functional-drug-testing` (`src/data/technologies.ts:316`). Only link is Wikipedia; no aka; evidence stale | Supplement: three evidence tiers, aka, sources, CLIA does not assess clinical validity, questions to ask | `insufficient` for the class. Two trials of one assay do not transfer. Owner may prefer otherwise, see section 5 | PMID 21788567, 15289487 (abstracts); NCI post (raw); CMS LDT and CLIA FAQ already linked on RGCC, not re-read | M |
| 2 | ChemoID, assay-guided chemotherapy | Absent: `ChemoID` 0 in `src/data` | New technology | `moderate` for these two settings only: randomised, small, one sponsor, reserved guidance. Otherwise `insufficient` | PMID 37137304, PMC10213810 (full text, disclosures); PMID 40133484, PMC11937309 (full text, disclosures) | M |
| 3 | Cordgenics | Mention only: sponsor string on `nct03949283` and `src/data/simple/part-p.ts:1003` | New company record, neutral | n/a | Registries; PLA in BCBST policy. Site not readable | S |
| 4 | Glioblastoma trial | Absent: NCT03632135 not in `src/data` | New trial with outcomes; give paper and registry figures side by side | Part of row 2 | CT.gov API with posted results; PMID 37137304 | S |
| 5 | Ovarian trial | Record `nct03949283` (`src/data/pipeline-trials-wave6.ts:6546`), stale | Supplement: result, 81 randomised, correct the tldr "trial of Standard Chemotherapy" | Part of row 2 | CT.gov API; PMC11937309 | S |
| 6 | Assay history: CSRA, ATP-TCA, ChemoFx, EDR, MiCK, HDRA | Absent as a concept: ASCO DOIs 0 hits; `MiCK assay`, `ChemoFx`, `ATP-TCA`, `extreme drug resistance` 0 | New term, with paper records | `insufficient`. One neutral randomised trial; correlations mixed; some assays no longer the point | PMID 21788567, 15289488 (listing only), 15289487, 17704660, 25003664, 26024531, 40740875 (abstracts) | M |
| 7 | ASCO 2026 notice and NCI 2026 post | Mention only: links on `rgcc-international`, no statement of content | Supplement hub after reading ASCO raw | n/a | NCI post read raw. **ASCO unread (403)**; First Ascent release on PR Newswire read as a secondary source | S |
| 8 | Commercial payer positions | Absent | New term, modelled on `medicare-ncd-190-7` | n/a | BCBST and Premera PDFs, BCBSSC page (raw coverage wording) | S |
| 9 | Registered randomised trials | Mostly absent; only `nct07106528` exists | Add completed and recruiting ones; list all on `organoid-guided-therapy-scale` | n/a, registered not reported | CT.gov API for 17 records, statuses as listed in section 1 | M |
| 10 | Organoid interventional and correlation evidence | Absent: Ooft 2019, Ooft 2021, Jensen 2023, Wensink 2021 DOIs 0 hits; TUMOROID only in participation data | Paper records; supplement `organoids`, `organoid-guided-therapy-scale` | `insufficient`: no reported randomised trial where the result chose treatment | PMID 31597751, 33887686, 37143108, 33846504 (full text), 38414064, 42702147, 40929627 | M |
| 11 | Blood cancer screening | Record `functional-precision-medicine-haematology`; single source | Supplement: Snijder, Malani, VenEx, SMARTrial; fix tldr; add NCT06138990 | `insufficient` for choosing treatment; correlation for venetoclax is the strongest found | PMID 34635570, 29153976, 34789538, 39357056, 36519325, 37783805; CT.gov | M |
| 12 | Children, First Ascent | Paper absent (DOI 0); record `first-ascent-biomedical` | Paper record; supplement company with its own caveat | `insufficient`: 6 guided patients, observational | PMID 38605166; NCT03860376; company page (raw) | S |
| 13 | Mass response | Mention only: `mass response` 0, `suspended microchannel` 0; `travera` says "single-cell mass changes" | New technology; supplement `travera` (product name, price with date, evidence wording) | `insufficient`: correlation, company-authored | PMID 38237098, 36435843, 27723727, 29151572, 34610309; NCT05461430, NCT03777410; company pages (raw) | M |
| 14 | BH3 profiling | Record `bh3-profiling` (`src/data/spikes/aml.ts:108`); only Wikipedia; `dynamic BH3` only in `principle` | Supplement: aka, sources, solid tumours; source or drop "Being commercialised" | `insufficient`: no assay-guided trial found; registry NCT03223662 terminated at 2 | PMID 25723171, 32546544, 42901888 (abstracts), 22033517 (title only); CT.gov list of 13 | S |
| 15 | Tumour fragments | Mention only: on company records and ideas; `PDTF` 0; Voabil 0 | New technology | `insufficient`: correlation; immune readouts early | PMID 34239134, 41484629, 42346609, 37777518 | M |
| 16 | Tumour-on-chip | Record `tumour-on-chip`; no clinical comparison | Supplement: small first patient comparison, registered observational studies. Found none sold to patients | `insufficient`: 8 chips from 14 cases, 7-month follow-up | PMID 42974327; NCT07683845, NCT06536725 (list level) | S |
| 17 | What a screen can and cannot show | Absent as a reader record; `b-reproducibility` and an idea exist but do not answer it | New term named for its subject, not as a question | n/a | PMID 42135420, 38374206, 36519325, 32375033, 27135972, 31302153, 38414064, 32546544 | M |
| 18 | Cure First | Record `cure-first`, partly stale | Supplement: aka "Cure First", PARIS, Bothell address, results go to the physician | No grade tag; link evidence | Own pages (raw); PMID 42574483 | S |
| 19 | SEngine and PARIS | Record `sengine`; site did not resolve | Supplement once status is known | n/a | DNS check; Cure First footer. **Corporate history unverified** | S |
| 20 | SageMedic | Record `sagemedic` | Supplement: FAQ coverage statement, developer-authored papers | `insufficient` | Own pages (raw); PMID 42290131; medRxiv DOI 10.64898/2026.09.22.26357781 | S |
| 21 | Search terms | "functional precision medicine" is an aka only on the blood cancer record, so the phrase lands there | Add aka: functional precision medicine, functional precision oncology, ex vivo drug screen, drug sensitivity testing, mass response, dynamic BH3 profiling, patient-derived tumour fragments, chemosensitivity assay. Check against Ask benchmarks | n/a | `src/data/technologies.ts:316`; `src/data/diagnostics-wave2.ts:71` | S |
| 22 | Kiyatec | Record `kiyatec`; `3D Predict` 0 | Supplement: product names, PLA codes, prospective registry | `insufficient` | PMID 34142085; NCT03561207; Premera, BCBST; own pages | S |
| 23 | Curesponse | Record `curesponse` overstates | Supplement: design and denominators | `insufficient` | PMID 42346609 (abstract, affiliations) | S |
| 24 | Elephas | Record `elephas-biosciences`; paper missing | Supplement: Ramasubramanian 2026; state the research-use footer beside early-access wording, and ask the company | `insufficient` | Own page (raw); PMID 41484629 | S |
| 25 | Xilis | Record `xilis` | Supplement: results, 37 models from 21 patients of a 33-patient cohort, company employment | `insufficient` | PMID 41538757, PMC12834292 (full text); PMID 35508177 | S |
| 26 | Live tissue preservation | Record `specicare`; no link to the practical question | Supplement: cost as stated, why fresh tissue matters, NCI point | n/a | Own page (raw); NCI post | S |

**Confirmed gaps: 26 rows.** 8 absent or mention-only needing new records (2, 3, 4, 6, 8, 13, 15, 17), 2 mention-only or mostly
absent evidence sets folded into existing records (7, 9), and 16 existing records to correct or deepen.

## 3. Leads that turned out to be false gaps

| Lead | Where the coverage is |
|---|---|
| "functional precision medicine": no record | `functional-drug-testing` and `functional-precision-medicine-haematology` (aka). The gap is its depth, row 1 |
| "Cure First": 0 mentions | `cure-first` under the hyphenated spelling, also on `organoids` and the hub. Needs an alias, row 18 |
| "dynamic BH3": 1 mention | `bh3-profiling` is a full record; `Letai` also has a person record. Depth only, row 14 |
| "ex vivo drug screen", "drug sensitivity testing": few mentions | The blood cancer record carries them; `pdac-organoid-pharmacotyping`, `drug-response-sensitivity`, and `sections.ts` cover the rest |
| Organoids as a concept | `organoids`, term `organoid`, `organoid-guided-therapy-scale`, `pdac-organoid-pharmacotyping`, `open-questions` `organoid-prediction`, seven or more ideas |
| Medicare position | `medicare-ncd-190-7`. Its quotation and date match the CMS API (NCD 253, version 1). No change |
| FDA LDT status | `fda-ldt-rule` (`src/data/tests.ts:788`) matches FDA's page, including both 2025 dates. Link it, do not rewrite it |
| Sellers of cell culture from blood | `rgcc-international`, graded and sourced on 4 November 2026. This is the model |
| Vendor directory | 19 companies linked from the hub, many drawn from Future of Cancer Care Today. Existence is covered; evidence is not |
| Model repositories | `pdx-organoids-gemms` in the gap census, rank 109, counts repositories. A different question. `docs/GAPS.md` and the census list no gap on assay-guided treatment, so the rows above are new |

**False gaps: 10.** Mass response stays a real gap: the method has no record of its own.

## 4. Open questions and sources I could not reach

**Must be resolved before printing**

- **ASCO notice, 14 July 2026:** HTTP 403 by script and by page reader; no Internet Archive copy. Everything above comes from
  a First Ascent press release on PR Newswire, which has an interest. NCI independently says only that ASCO "emphasized its
  support". Read it in a browser and quote it from ASCO.
- **Whether payers have weighed the randomised trials:** I searched the BCBST and Premera PDFs for authors and journals, not line
  by line. I did not read BCBS Federal's own policy, and Anthem's page returned 404, so neither position is confirmed by me.
- **Prodrugs and short exposure:** a reader needs to know that a drug needing activation in the body may not behave as it would
  in a dish, and that slow-acting drugs may be under-called. Hafner 2016 and Kimmerling 2022 support part of the second point.
  I did not resolve a source on prodrugs in these assays. Find one or leave it out.

**Not reached or not verified**

- **Two preprints requested by name:** I found no public version of Nitiyanandan 2026 on the reproducibility of functional
  profiling of biopsies, or Maestri 2026 on a cytotoxicity and antiproliferation assay, in Europe PMC, Crossref or a web search.
  Closest public items, same SageMedic group: medRxiv DOI 10.64898/2026.09.22.26357781 (unreviewed; the abstract was cut at a
  symbol, so its metastasis figures are unread) and PMID 42290131. Neither is the requested paper. Cite neither as if it were.
- **ChemoID as a service:** chemoid.com returned 403. Ordering route, price and availability unverified.
- **Medicare in practice:** whether any contractor pays, what the fee schedule says for 0248U, 0435U or 0525U, and how to
  square NCD 190.7 with Kiyatec's "accepts ... Medicare". A search result pointed to a 2006 rule on chemosensitivity tests; I
  did not read it.
- **Other payers and guidelines:** Aetna, Cigna, UnitedHealthcare and NCCN text not read. Outside the US, not read: EU IVDR status
  of any product, NICE, and any Japanese or Korean coverage.
- **FDA check limits:** PMA search was positively controlled (Guardant returned 51). The 510(k) search returned nothing for every
  term but had no positive control, and De Novo was not searched. Treat "none found" as that, not as "none exists". The EXALT
  record's "No screening platform of this kind is regulator-cleared" has no source.
- **Unreported trials:** NCT04931394 is completed by registry with no publication found. Several others are "unknown" status with
  past completion dates. Any may have reported in a journal or a meeting I did not search.
- **Independent replication of ChemoID:** none found in Europe PMC or the registry. A targeted systematic search was not done.
- **Other items:** SEngine's corporate history and how PARIS reached Cure First; Notable Labs' status, which its record already
  flags as uncertain; Cure First's footnotes; the "HOPE" trial named in `src/data/spikes/pancreatic.ts:139`, which I could not
  identify in the registry.
- **Not covered, to keep scope:** tests in the body (implantable microdevices such as NCT02521363) and PDX as a patient service.

## 5. Owner approval, and statements found wrong or stale

### Needs owner approval under `docs/PRODUCT-APPROVAL.md`

**All records in section 2 are `src/data` and classify as data** under `scripts/change-class.ts`, so they ship without approval.
Each change still needs a triaged issue under `CONTRIBUTING.md`. These do wait:

- **Flagged as product: the chip's explanatory link.** `src/components/EntityDetail.tsx:255` sends readers to "the complementary
  approaches page". On a functional test this is a misdirection, and a wrong impression if the test seems classed as alternative
  medicine. Changing the sentence is product. Shipping without it is possible but worse.
- **Flagged as product: any hub page or comparison table**, such as `/functional-testing/`, or a filter on `/tumour-testing/`. A
  side-by-side vendor table is probably what a reader wants, and it is not proposed here as data.
- **Flagged as product: extending the chip to `drug` or `company` records**, and any new label in `src/lib/i18n`.
- **Owner's editorial call, not a product rule:** whether the class grade is `insufficient` (recommended) or `moderate`, and whether
  to print vendor prices. I recommend printing only with source and date, since one price page carries a 2024 footer.

### Existing OnCo statements found wrong or stale

| File | Statement | Problem | Source |
|---|---|---|---|
| `src/data/ideas-waves/wave-biology-2.ts:703,704` | "reported benefit in a randomised haematology study" | **Wrong.** EXALT is non-randomised (no allocation in registry; own-control endpoint). No randomised haematology result found | NCT03096821; PMID 34635570 |
| `src/data/ideas-waves/wave-biology-2.ts` (`rationale`) | "Haematology results show the approach can outperform physician choice" | **Wrong comparator.** The comparison was the patient's own earlier treatment | PMID 34635570, 29153976 |
| `src/data/spikes/pancreatic.ts:139` | "Prospective trials (e.g., PASS-01, HOPE) test organoid- or signature-guided first-line choice" | **Wrong for PASS-01.** Randomised two regimens; organoids in 50% were correlates, and guidance concerned second line. Reported in 2025. HOPE not identified | PMID 40929627; NCT04469556 |
| `src/data/technologies.ts:318` | "randomised proof of benefit is pending" | **Stale** for the field as a whole | PMID 37137304, 40133484, 17704660 |
| `src/data/animated-wave7.ts:305` | "that trial does not exist yet" | **Stale.** Randomised organoid-guided trials are registered, one completed. "Has not reported" is what can be said | NCT04931394, NCT06268652 |
| `src/data/frontier.ts:519` | "the randomised evidence does not exist yet"; "take rates above 70%" | Holds for organoids as far as I could find, but omits trials under way. The 70% threshold has no source on the record | Registry; SENSOR, PASS-01 |
| `src/data/open-questions.ts:303` | "fail to grow in a third of cases" | **Understates** several reports; rates vary with tumour and denominator. "No randomised trial has shown benefit" holds for organoids | PMID 33887686, 40929627, 32375033 |
| `src/data/technologies.ts:327`; `src/data/terms-basics.ts` `organoid` | "keeps its genotype and drug response" | **Needs a limit:** in lung, most cultures from intrapulmonary tumours were normal tissue | PMID 32375033 |
| `src/data/diagnostics-wave2.ts:73` | "beat the previous treatment in more than half of heavily treated patients" | **Missing denominator:** 30 of 56 treated, of 143 enrolled, against their own earlier treatment. The summary has the 56 but not the 143 | PMID 34635570 |
| `src/data/pipeline-trials-wave6.ts:6546,6548` | "A phase 3 trial of Standard Chemotherapy"; 150 enrolled; active | **Stale and misdescribes the trial.** Published with 81 randomised, assay-guided versus physician's choice. The registry itself has not been updated | PMC11937309 |
| `src/data/companies.ts:700` | "a 2026 clinical utility study showed the assay can rule out ineffective regimens" | **Overstated.** Post-market study by company-affiliated authors, outcomes in 45 of 278 | PMID 42346609 |
| `src/data/companies-sponsors.ts:1483,1484`; `src/data/simple/part-p.ts:224` | City "not published"; "makes the results available to patients directly"; "sharing the results with patients directly" | **Stale or unsupported by its own pages:** Bothell, WA; "Your physician receives the PARIS results". Patient-accessible is Future of Cancer Care Today's wording. Neither record mentions PARIS | cure-first.org |
| `src/data/companies.ts:472,474` | SEngine runs PARIS, website `senginemedicine.com` | **Possibly stale.** Domain did not resolve on 8 November 2026; PARIS is offered by Cure First, trademark shown as Tempus AI's. Verify before changing | DNS; cure-first.org |
| `src/data/companies.ts:695` | Xilis study "in 33 ... patients ... in ≤14 days" | **Incomplete, not wrong.** 33 is the cohort; correlation is 37 models from 21 patients. "14 days" not found in the full text, though Ding 2022 reports it. Authors include Xilis employees | PMC12834292; PMID 35508177 |
| `src/data/spikes/aml.ts:110` | "Being commercialised as a companion tool" | **No source** on the record, which links only Wikipedia | Record read; none found |
