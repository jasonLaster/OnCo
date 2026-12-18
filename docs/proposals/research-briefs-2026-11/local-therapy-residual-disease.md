# Research brief: local therapy after residual disease following neoadjuvant treatment

Measured against `origin/main` at `0f8ebc256`. Sources read on 8 November 2026. This brief decides what OnCo should
add; it adds nothing itself. Every trial was read from the ClinicalTrials.gov API v2 record and every paper from its
Europe PMC or Crossref abstract unless a row says otherwise. Full texts behind a paywall were not read (section 4).

## 1. Bottom line

**The question OnCo cannot answer today:** "Cancer was still there at surgery after treatment given first. What
happens next to my breast, my armpit and my radiotherapy, and how good is the evidence for each?"

OnCo answers the drug half well (KEYNOTE-522, CREATE-X, KATHERINE, OlympiA, RCB). It answers the nodes-cleared half
well (NSABP B-51, ATNEC, Z1071, targeted axillary dissection). The missing half is what follows when nodes or margins
are **not** clear. The main randomised trial on residual nodes, Alliance A011202, has no record and is not mentioned.
Neither is the 2025 ASTRO-ASCO-SSO guideline. "Completion mastectomy" has no hits. The margin text says "no ink on
tumour" without noting that the guideline behind it excluded neoadjuvant patients.

Five additions would fix most of it:

1. **A term for residual nodal disease after neoadjuvant therapy**, sorted by amount (ypN0(i+), ypN1mi, ypN1a and
   above), with the evidence tier for each and A011202, TAXIS and ADARNAT shown as unreported. It should state that
   B-51 covers only ypN0 and must not be carried over.
2. **Records for A011202 and TAXIS, plus the two cohorts with real figures, OPBC-07/microNAC and OPBC-05/ICARO.**
   microNAC holds the finding a reader with triple-negative disease most needs: the overall reassurance did not extend
   to that subtype (row 5).
3. **The 2025 ASTRO-ASCO-SSO guideline on radiotherapy after mastectomy**, supplemented onto
   `post-mastectomy-radiotherapy` and the standard-of-care row. It is the guideline that addresses this setting directly.
4. **A correction and supplement on margins after neoadjuvant therapy** in `breast-margins-and-re-excision` and
   `report-fields.ts`, including "completion mastectomy" as an alias and a stated evidence gap.
5. **The three-week nodal radiotherapy evidence:** records for HypoG-01, Skagen Trial 1 and RT CHARM, all peer-reviewed
   in 2026. All are absent, and they change what a reader can ask about schedule and reconstruction.

## 2. Gap table

Status terms: **absent** means no hit under any alias tried; **mention only** means named in passing with no record.
Evidence labels keep peer-reviewed randomised results, peer-reviewed observational results, conference abstracts and
registry-only records apart.

### Residual nodes and the axilla

| # | Item | Confirmed status | Recommended action | Primary sources resolved, and what was read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 1 | Residual nodal disease after neoadjuvant therapy, as a concept | **Absent.** `ypN1` appears once and `ypN1mi` once, both inside the S1418 eligibility text at `spikes/tnbc-treatment.ts:396`. `ypN+` appears once, in a paper record. `ypN0(i+)` is absent. | New term in `spikes/breast-treatment.ts`, related to `targeted-axillary-dissection`, `axillary-surgery-de-escalation`, `neoadjuvant-versus-adjuvant-breast`, `rcb`. Name it for its subject, not as a question. | Rows 2 to 9 | Synthesis; no new primary evidence | M |
| 2 | Alliance A011202, NCT01901094 | **Absent** under NCT id, `A011202` and `Alliance A011202` | New trial record in `spikes/breast-treatment-trials-surgery.ts`; link `nsabp-b51`, `atnec`, `amaros` | Registry read: cT1-3 N1 with a positive sentinel node after neoadjuvant chemotherapy. Dissection plus nodal radiation against axillary plus nodal radiation. Primary endpoint invasive breast cancer recurrence-free interval. 2,012 actual. Active, not recruiting. Primary completion January 2031, estimated. No posted results. | Registry only. **No outcome result was found.** Radiation is in both arms: it tests surgery against radiation for the armpit, not treatment against none. | S |
| 3 | TAXIS (OPBC-03/SAKK 23/16/IBCSG 57-18/ABCSG-53/GBG-101), NCT03513614 | **Absent.** The one `TAXIS` hit, `spikes/colorectal-living.ts`, was not opened and is unlikely to concern this trial; `tailored axillary` has no hits. | New trial record, same file. Supplement `targeted-axillary-dissection` to explain tailored axillary surgery. | Registry read: tailored axillary surgery then dissection plus nodal radiation, against nodal radiation including the full axilla. 1,500 estimated. Primary completion December 2029, estimated. Substudy PMID 37466971, doi:10.1001/jamasurg.2023.2840, abstract read: 151 neoadjuvant patients with residual nodal disease; no observed association of dissection with post-neoadjuvant therapy use (57 of 74 against 55 of 77; adjusted odds ratio 0.86, 0.43 to 1.70). | Primary outcome unreported. Substudy is prospective and observational, and concerns treatment decisions, not recurrence. | S |
| 4 | ADARNAT, NCT04889924 (new lead) | **Absent** | New trial record, registry-derived | Registry read: dissection against axillary radiotherapy with a positive sentinel node after neoadjuvant therapy. 820 estimated; primary endpoint disease-free survival. Recruiting. Listed primary completion 31 December 2026, while recruiting, so treat that date as uncertain. | Registry only | S |
| 5 | OPBC-07/microNAC, NCT06529302 | **Absent** under name, NCT id and DOI | New trial record with `phase: "observational"`, as `targeted-axillary-dissection-md-anderson` does; add outcomes | PMID 41449148, doi:10.1016/S1470-2045(25)00598-4, *Lancet Oncol* 2026, abstract read. Registry read. 1,585 with ypN1mi at 84 centres; 804 had dissection, 781 did not; 79.9% had nodal radiotherapy; median follow-up 3.1 years. Three-year any axillary recurrence 2.0% overall, no difference by surgery extent. **Triple-negative without dissection 8.7% (4.4 to 15.0) against 2.4% with (0.7 to 6.5), p=0.018.** Multivariable: triple-negative HR 3.83 (1.72 to 8.52), omitting nodal radiotherapy 2.62 (1.19 to 5.73), omitting dissection 0.86 (0.37 to 2.00). | Peer-reviewed retrospective cohort, so selection applies. Five-year figures are exploratory. Micrometastases only; do not carry to macrometastases. | S |
| 6 | OPBC-05/ICARO, NCT06464341 | **Absent** | New trial record with `phase: "observational"` | PMID 39509672, doi:10.1200/JCO.24.01052, abstract read. Registry read. 583 with ypN0(i+), 182 with dissection and 401 without. Additional positive nodes at dissection in 30%, macrometastases in 5%. Three-year any axillary recurrence 2% (0.95 to 3.6), no statistical difference by surgery. | Peer-reviewed retrospective cohort. Authors say "patients selected for this approach". | S |
| 7 | Omission of dissection after nodal downstaging (*JAMA Oncol* 2024) | **Absent** | Supplement `targeted-axillary-dissection`; add a paper record only if the corpus convention requires one. This is the cleared-node group, so link it to `nsabp-b51`, not to residual disease. | PMID 38662396, doi:10.1001/jamaoncol.2024.0578, abstract read. 1,144 patients. Five-year any axillary recurrence 1.0% (0.49 to 2.0). Three-year axillary recurrence 0.5% with targeted dissection against 0.8% with sentinel biopsy, p=.55. | Peer-reviewed retrospective cohort; ypN0 only | S |
| 8 | MACRONAC (OPBC-11), NCT07546695 | **Absent** | New trial record that states the design plainly | Registry read: observational, 600 estimated, triple-negative or HER2-positive disease with residual macrometastases, surgery "until October 2024 at the latest", primary three-year axillary recurrence. | Registry only, no results. **"Recruiting" here means collecting past records.** It is not a treatment a reader can join, and the tldr must say so. | S |

### Radiotherapy after neoadjuvant therapy, and schedule

| # | Item | Confirmed status | Recommended action | Primary sources resolved, and what was read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 9 | ASTRO-ASCO-SSO guideline on radiotherapy after mastectomy, 2025 | **Absent** by DOI. `post-mastectomy-radiotherapy` cites NICE, SUPREMO and the Early Breast Cancer Trialists' overview only. | Supplement `post-mastectomy-radiotherapy` and the row at `spikes/breast-treatment.ts:148`; add `guideline`. | PMID 40955654, doi:10.1200/JCO-25-01747, abstract read. Recommended after neoadjuvant therapy for locally advanced presentation and for "residual nodal disease at the time of surgery". Conditionally recommended for cT1-3N1 or cT3N0 with ypN0. Moderate hypofractionation preferred. Bolus for skin involvement, positive superficial margins and/or lymphovascular invasion, not routinely. | Peer-reviewed society guideline. Abstract only; strength and quality grades per recommendation not read. | S |
| 10 | HypoG-01 (UNICANCER), NCT03127995 | **Absent** | New trial record in `spikes/breast-treatment-trials-radiotherapy.ts`; add to `hypofractionated-radiotherapy` | PMID 41794436, doi:10.1016/S0140-6736(25)02597-8, *Lancet* 2026, abstract read. 40 Gy in 15 against 50 Gy in 25 with nodal irradiation; 1,265 enrolled. Lymphoedema HR 1.02 (0.79 to 1.31), non-inferior; three-year incidence 23.4% against 22.2%. | Peer-reviewed randomised. Primary endpoint is arm lymphoedema, not recurrence. | S |
| 11 | DBCG Skagen Trial 1, NCT02384733 | **Absent** | New trial record, same file | PMID 42492022, doi:10.1200/JCO-25-02705, *J Clin Oncol* 2026, abstract read. Registry read. 40 Gy in 15 against 50 Gy in 25; 2,908 intention to treat. Three-year lymphoedema 8.0% against 9.4%, odds ratio 0.84 (0.62 to 1.14). Within 8 years: locoregional recurrence HR 0.96 (0.62 to 1.51), breast cancer mortality HR 1.25 (0.93 to 1.66). | Peer-reviewed randomised. Neoadjuvant share not stated in the abstract. | S |
| 12 | RT CHARM (Alliance A221505), NCT03414970 | **Absent** | New trial record; link `breast-reconstruction`, `post-mastectomy-radiotherapy` | PMID 42863096, doi:10.1200/JCO-26-00474, abstract read. Registry read, which flags posted results (not read). 898 enrolled, 825 evaluable. 24-month reconstruction complications 12.3% (52/422) with 16 fractions against 10.2% (41/403) with 25. | Peer-reviewed randomised, non-inferiority. The composite is complications, not implant loss alone. | S |
| 13 | FAST-Forward, 10-year and nodal sub-study | Record exists (`radiation-wave2.ts:26`), holds five-year data only. Both newer DOIs absent. | **Supplement only.** Do not rewrite the record. | PMID 42134381, doi:10.1016/S1470-2045(26)00076-8, abstract read: 10-year ipsilateral recurrence 3.6% (40 Gy), 2.1% (26 Gy). PMID 40379410, doi:10.1016/j.radonc.2025.110915, abstract read: moderate or marked arm or hand swelling at five years, 10% against 11%. | Peer-reviewed randomised. The 10-year abstract says sample size limits precision for nodal efficacy, so do not call one-week nodal treatment established. | S |
| 14 | Giving radiotherapy alongside post-neoadjuvant drugs | **Absent.** No record addresses whether capecitabine, pembrolizumab, olaparib or T-DM1 overlap with radiation. | New term, with the evidence tier stated for each drug | Abstracts read. Capecitabine: PMID 42323768, doi:10.1007/s12672-026-05481-4, 95 patients, grade 3 skin toxicity 8.4%. Checkpoint inhibitor: PMID 42936512, doi:10.3892/ol.2026.15903, 30 concurrent against 102, hypothyroidism 33.3% against 11.8%, no grade 2 or higher pneumonitis. T-DM1: PMID 42768455, doi:10.1093/oncolo/oyag372, 50 against 83, early pulmonary toxicity 48.8% against 24.1%, mostly grade 1. | All retrospective and labelled hypothesis-generating or needing validation by their authors. No randomised comparison of concurrent against sequential was found. | M |
| 15 | RadioPARP, NCT03109080 | **Absent** | New trial record, supplement to `olaparib` | PMID 36301572, doi:10.1001/jamaoncol.2022.5074, abstract read. Registry read. 24 patients with residual or unresectable triple-negative disease; olaparib escalated to 200 mg twice daily without a dose-limiting toxicity. | Peer-reviewed phase 1 safety. Not efficacy, and not a basis for routine use. | S |

### Breast surgery after residual disease

| # | Item | Confirmed status | Recommended action | Primary sources resolved, and what was read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 16 | Margins after neoadjuvant therapy | Term `breast-margins-and-re-excision` exists (`spikes/breast-living.ts:233`) with no neoadjuvant content. | Supplement that term, `resection-margins` and `report-fields.ts:138`. State that the question is unsettled. | Scope: SSO-ASTRO consensus, author manuscript PMC4790083, read (section 5). Cohorts, abstracts read: PMID 34331159 (582 patients, 4-year recurrence 2%, no difference by margin width); PMID 38969849 (544 patients; recurrence-free survival differed by response, not by margin); PMID 40389463 (235 patients; five-year locoregional-free survival 84.0% with margins over 1 mm against 69.3%, p=0.005). Meta-analysis, PMID 42790237: pooled tumour-on-ink 9.7% (5.8 to 13.6), re-excision 14.0% (0.0 to 30.6). | Retrospective and **conflicting**. Report the conflict; do not pick a threshold. | M |
| 17 | Completion mastectomy | **Absent** (0 hits). `completion surgery` has 3 hits, all unrelated: thyroid, colorectal polyp and a biomarker term. | Add as alias on `breast-margins-and-re-excision` with a short named gap; no new record | Title search of Europe PMC gave 4 hits, none on this question. PMID 42812244, abstract read, compares oncoplastic with conventional conservation in general and is not specific to neoadjuvant patients, so do not use it here. | **Named gap.** No trial or cohort comparing completion mastectomy, re-excision and other approaches after residual disease with a positive margin was found. | S |
| 18 | Local-therapy conditions for entering post-neoadjuvant trials | Records exist for `ascent-05`, `tropion-breast03`, and ASPRIA (`spikes/tnbc-registry-trials.ts`). Whether they state these conditions in reader-facing text was not checked line by line. | One short derived note on each, plus a sentence in the term at row 1. Keep eligibility text at the registry, per `docs/DATA-SOURCES.md`. | Registry read. NCT05633654: "Adequate excision and surgical removal of all clinically evident of disease", radiotherapy before study treatment. NCT05629585: at most 6 weeks from radiation to randomisation, or 16 weeks from surgery if none. NCT04434040: "pathologically clear margins (i.e. no ink on tumor)", within 4 months of local therapy. | Registry wording, which can change; the protocol decides. Reader value is the sequence: an unsettled margin can affect eligibility and timing. | S |

### Radiation-immune priming, and leads that belong elsewhere

| # | Item | Confirmed status | Recommended action | Primary sources resolved, and what was read | Evidence status | Effort |
|---|---|---|---|---|---|---|
| 19 | TBCRC-053/P-RAD, NCT04443348 | **Absent.** The expansion `nct07276880` has a record, with no link to its parent. `radiation-plus-io` (`pairings.ts:51`) has no breast evidence. | New trial record linked to `nct07276880`; one sentence on `radiation-plus-io` | doi:10.1200/JCO.2026.44.16_suppl.1011, complete abstract read through Crossref. Registry read. 55 randomised to 0, 9 or 24 Gy to the primary. Upper-quartile T-cell infiltration 44%, 80%, 82%. ypN0 73.3%, 88.2%, 78.9%; **ypN0 was underpowered for a statistical test.** | Conference abstract only. Must not be written as 9 Gy being better. Preoperative setting; does not apply to someone already operated on. | S |
| 20 | TRAIN-3, NCT03820063 (registry id now resolved) | **Absent** | New trial record, on the HER2-positive page. **Outside this theme**; route it. | PMID 41713473, doi:10.1016/S1470-2045(25)00707-7, abstract read: three-year event-free survival 92.2% and 92.0% by hormone receptor group. PMID 38588682 also read. | Peer-reviewed, single-arm. HER2-positive only; **do not transfer to triple-negative disease.** Bears on surgical timing, not on residual disease. | S |
| 21 | TRUDI, NCT05795101 | **Absent** | Trial record on `inflammatory-breast-cancer` page. **Outside this theme**; route it. | Registry read: trastuzumab deruxtecan plus durvalumab, stage III inflammatory disease, 63 estimated, pCR primary. | Registry only, no results | S |
| 22 | TALENT (TRIO-US B-12), NCT04553770 | **Absent.** The 5 `TALENT` files include an unrelated Taiwanese lung screening trial and uses of the ordinary word; none concerns this trial. | Trial record on HR-positive page. **Outside this theme**; route it. | Registry read, 88 estimated. Crossref confirms doi:10.1158/1538-7445.SABCS22-GS2-03 is this trial; abstract figures not extracted for this brief. | Conference abstract and registry. HR-positive, HER2-low only. | S |
| 23 | Preoperative radiotherapy trials: RAPID-NeoBC NCT07892508, NCT07376538 | **Absent** | **No action now.** Revisit when they report or when a reader-facing section on preoperative radiotherapy exists. | Registry read. Not yet recruiting and recruiting respectively. | Registry only | S |

## 3. Leads that turned out to be false gaps

Each has real coverage. The corrections needed on some of them are in section 5.

| Lead | Where the coverage is |
|---|---|
| Regional nodal irradiation when nodes clear | `nsabp-b51`, `spikes/breast-treatment-trials-radiotherapy.ts`; figures checked against PMID 40466065 and they match |
| Axillary staging after chemotherapy | `acosog-z1071`, `targeted-axillary-dissection-md-anderson`, `atnec`, `targeted-axillary-dissection`. SENTINA and SN-FNAC are mention only, which is adequate for now. |
| Axillary de-escalation at upfront surgery | `amaros`, `acosog-z0011`, `senomac`, `posnoc`, `sound`, `insema`. These must not be cited as evidence for residual nodes after neoadjuvant therapy. |
| General margin standards | `breast-margins-and-re-excision`, `resection-margins`, `report-fields.ts`, for surgery without neoadjuvant therapy |
| P-RAD(+)TN expansion, NCT07276880 | `nct07276880`, `spikes/tnbc-registry-trials.ts:825` |
| NEOTRIO-2, NCT07457359 | `nct07457359`, `spikes/tnbc-registry-trials.ts:1246` |
| Post-neoadjuvant drug trials | `ascent-05`, `tropion-breast03`, and hits for SASCIA, ASPRIA, PREDICT-RD, PHOENIX, COGNITION-GUIDE and OlympiaN |
| Basic hypofractionation and radiotherapy after mastectomy | `start-a`, `start-b`, `fast-forward`, `supremo`, `hypofractionated-radiotherapy`, `post-mastectomy-radiotherapy` |

**Misleading string hits, so not coverage:** `TALENT`, `TAXIS` and `P-RAD` matched unrelated text or substrings. The
one `P-RAD` trial match is the expansion above.

**Known-gap check:** none of A011202, TAXIS, microNAC, HypoG-01, Skagen, RT CHARM, completion mastectomy, TRAIN-3,
P-RAD or RadioPARP appears in `docs/GAPS.md`, `docs/proposals/gap-census-2026-11.md` or
`docs/proposals/gap-audit.md`. The census's "Margin assessment and intraoperative devices" and "Radiotherapy
techniques" types are about devices and techniques, and do not overlap.

**Most of the missing DOIs are off theme.** Of 16 lead DOIs checked, 14 are not in the corpus. Only RT CHARM and P-RAD
are local therapy. The rest are systemic therapy, ctDNA, I-SPY or pathology papers and should go to those themes.

## 4. Open questions and sources not reached

- **Macrometastases.** No outcome result was found for residual macrometastases treated without dissection. A011202,
  TAXIS, ADARNAT and MACRONAC have all reported none. A reader should be told this directly.
- **Extranodal extension in residual breast nodes.** The term `extranodal-extension` exists but lists only head and
  neck and salivary cancers. I did not research the breast evidence. Unresolved.
- **Regional nodal irradiation by nodal amount after neoadjuvant therapy, beyond the guideline abstract.** Unresolved.
- **ascopubs.org** returned 403 to a script. The P-RAD abstract was read through Crossref instead. Its toxicity report,
  doi:10.1016/j.ijrobp.2026.06.230, resolves but has no abstract available and was not read. The same applies to
  doi:10.1016/j.ijrobp.2024.07.745, a retrospective review of radiation against dissection.
- **Not read:** full texts of the *Lancet*, *Lancet Oncol*, *JCO* and *JAMA Oncol* papers; the graded recommendation
  tables in the ASTRO-ASCO-SSO guideline; RT CHARM's posted registry results; NCCN (licence bars ingestion, and it was
  not consulted); ESMO; the DEGRO guideline on regional nodal irradiation, PMID 42289007, found but not read.
- **NICE NG101** was not re-read for this brief. Recommendation numbers in sections 2 and 5 are as already cited in
  OnCo. Read the text of 1.13.25 to 1.13.29 before writing the row 1 term.
- **A summariser error to guard against.** A web search summary described RTOG 1304 as a separate ypN+ companion to
  B-51. It is not: the NEJM abstract and OnCo's record treat NSABP B-51 and RTOG 1304 as one trial. Nothing from that
  summary is used here. It is the same failure `AGENTS.md` warns about.
- **The ADARNAT date.** A 31 December 2026 primary completion for a trial still recruiting towards 820 needs checking
  near the time of writing.

## 5. Owner approval, and existing statements found wrong or stale

### Needs owner approval under `docs/PRODUCT-APPROVAL.md`

Records and supplements in `src/data` classify as data under `scripts/change-class.ts`, so rows 1 to 23 can ship
without approval as written. **Flagged for the owner:**

- Any new section, heading, journey step or navigation entry for "local treatment after residual disease". Anything in
  `src/components`, `src/app`, `src/lib` or `src/lib/i18n` is product.
- A new branch in `src/data/decision-tools/breast-surgery-choice.ts` for people treated with chemotherapy first. The
  file classifies as data by path, but the change decides what a reader is shown, and `scripts/change-class.ts` itself
  notes a data file can carry product. I recommend treating it as product and proposing it.
- Any new input or option in `src/data/report-fields.ts`, such as a "treated before surgery" choice, on the same
  reasoning. A wording change to an existing reading is data.

### Statements to correct

Confirmed errors should also be recorded in `CORRECTIONS.md`, per `CONTRIBUTING.md`.

**1. Margin guidance presented without its exclusion. Misleading for this reader.**

- `src/data/report-fields.ts:138`: "For invasive cancer, 'no ink on tumour' is an adequate margin (SSO/ASTRO 2014);
  wider margins do not lower recurrence further."
- `src/data/terms-jargon.ts:88` (`resection-margins`): "'no ink on tumour' suffices for invasive breast cancer".
  `src/data/terms-jargon.ts:25` (`lumpectomy`) says the same.
- Source, SSO-ASTRO author manuscript, PMC4790083: "Additionally, we excluded patients treated with neoadjuvant
  therapy. The “buckshot” pattern of response to neoadjuvant therapy raises concerns that margins of no ink on tumor may
  be associated with a significant residual tumor burden and should be a subject for future study."
- The statement is accurate for the population studied. Fix: state that the source excluded neoadjuvant patients and
  that later cohorts disagree (row 16).

**2. NSABP B-51 overstated. The figures are right; the conclusions go beyond them.**

- `spikes/breast-treatment-trials-radiotherapy.ts`, tldr: "irradiating those nodes afterwards adds nothing".
- `spikes/breast-treatment.ts:121`: "regional nodal irradiation adds nothing once the nodes are pathologically clear".
- `spikes/breast-treatment.ts:148`: "so a complete response is a reason not to irradiate the nodes".
- Sources: the NEJM abstract gives HR 0.88 (0.60 to 1.28) at a median of 59.5 months and enrolled T1-3 N1 only. The 2025
  guideline still conditionally recommends radiotherapy after mastectomy for cT1-3N1 or cT3N0 with ypN0.
- Fix: "did not significantly lengthen" with the follow-up and N1 limit stated, and note the conditional guideline
  recommendation. A clinician should review the wording of line 148, since it is the most directive.

**3. Stale by omission.**

- `spikes/breast-treatment.ts:114` (`post-mastectomy-radiotherapy`) notes NICE predates SUPREMO and B-51, and cites no
  later guideline. The 2025 ASTRO-ASCO-SSO guideline fills this (row 9).
- `radiation-wave2.ts:26` (`fast-forward`) gives five-year results as the latest, while 10-year results are published
  (row 13).
- `breast-subtypes.ts:196` (triple-negative "Local therapy" row) reads "sentinel node biopsy after neoadjuvant therapy,
  and post-mastectomy radiotherapy for node-positive disease". It has no branch for residual nodes or margins, and does
  not cover radiotherapy after neoadjuvant therapy for locally advanced presentation (row 9).

**4. Incomplete, for owner review. I did not establish that this is wrong.**

- `decision-tools/breast-surgery-choice.ts:184` and `:291` send anyone with a biopsy-proven node to the "NICE offers
  clearance" card. There is no path for chemotherapy given first, although OnCo's own `targeted-axillary-dissection`
  describes that path. The NICE quotation should be left exactly as it is. The fix is scope wording or a new branch,
  after checking NG101's post-neoadjuvant text.
