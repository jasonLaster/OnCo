# Fill gaps: 7 December 2026 (papers)

Worklist: `docs/proposals/landmark-papers.md` (watch of 30 November to 7 December 2026, 46 proposals). I worked
through the 20 highest-scoring entries. Nineteen became paper records; one was skipped. Nothing in the worklist or in
any fetched page read as an instruction to me, and I followed none.

**I did not run the gates** (validate, typecheck, lint, vitest). This run could only read, edit and fetch.

Sources for every record, read on 7 December 2026:
- DOIs resolved together through Crossref (`api.crossref.org/works?filter=doi:...`): all 20 returned a matching title.
- PubMed ids resolved through Europe PMC (`ebi.ac.uk/europepmc/webservices/rest/search`, `EXT_ID` query): all 20
  returned the same DOI as the worklist.
- Abstracts read as plain text from PubMed E-utilities (`efetch.fcgi?db=pubmed&rettype=abstract`), not only from
  the worklist. Only abstracts were read.
- NCT ids resolved through the ClinicalTrials.gov v2 API (`/api/v2/studies?filter.ids=...`); one extra search for
  the name alveltamig (`query.intr=alveltamig`).

## Filled (all in `src/data/papers-landmark-2026-12.ts`, after the 7 December marker comment)

1. `paper-artemis-008-risvutatug-rezetecan-sclc-lancet-2026`: doi 10.1016/s0140-6736(26)02194-x, PMID 43112883, NCT06498479.
2. `paper-synstar01-sys6010-egfr-nsclc-lancet-2026`: doi 10.1016/s0140-6736(26)02337-8, PMID 43139048, NCT06927986.
3. `paper-peng-askb589-claudin-gastric-jco-2026`: doi 10.1200/jco-25-03131, PMID 43118374, NCT04632108, NCT05632939.
4. `paper-talapro3-patient-reported-outcomes-lancet-oncol-2026`: doi 10.1016/s1470-2045(26)00583-8, PMID 43139050, NCT04821622.
5. `paper-perseus-cepheus-patient-reported-outcomes-lancet-haematol-2026`: doi 10.1016/s2352-3026(26)00254-1, PMID 43132067, NCT03710603, NCT03652064.
6. `paper-banquise-frozen-gloves-docetaxel-nails-jama-oncol-2026`: doi 10.1001/jamaoncol.2026.5003, PMID 43131051, NCT02283983.
7. `paper-frusica2-fruquintinib-sintilimab-rcc-lancet-oncol-2026`: doi 10.1016/s1470-2045(26)00377-3, PMID 43112885, NCT05522231.
8. `paper-screentrustmri-ai-selected-breast-mri-lancet-2026`: doi 10.1016/s0140-6736(26)01728-9, PMID 43112877, NCT04832594.
9. `paper-fumanba2-eque-cel-high-risk-myeloma-blood-2026`: doi 10.1182/blood.2026035897, PMID 43123834, NCT05181501.
10. `paper-haldar-mkras-vax-pancreatic-interception-cancer-discov-2026`: doi 10.1158/2159-8290.cd-25-2245, PMID 42458705, NCT05013216.
11. `paper-pinchinat-tcf3-pbx1-paediatric-b-all-blood-2026`: doi 10.1182/blood.2026034665, PMID 43131189, NCT02883049.
12. `paper-inspire-lm-intrathecal-trastuzumab-pertuzumab-lancet-oncol-2026`: doi 10.1016/s1470-2045(26)00559-0, PMID 43112884, NCT04588545.
13. `paper-ai-alveltamig-relapsed-sclc-cancer-discov-2026`: doi 10.1158/2159-8290.cd-26-1151, PMID 43130438 (the abstract gives no registry id).
14. `paper-lode-dinutuximab-beta-interleukin-2-neuroblastoma-jco-2026`: doi 10.1200/jco-26-00828, PMID 43118390 (EudraCT 2009-018077-31 as stated; not resolved, no EudraCT host on the allow-list).
15. `paper-duncan-daromun-basal-cell-carcinoma-jco-2026`: doi 10.1200/jco-26-00413, PMID 43112535, NCT04362722.
16. `paper-prevent2-transperineal-transrectal-biopsy-jama-oncol-2026`: doi 10.1001/jamaoncol.2026.5015, PMID 43131010, NCT04815876.
17. `paper-dejoie-mass-spectrometry-mrd-cassiopeia-blood-2026`: doi 10.1182/blood.2026033773, PMID 42607072, NCT02541383.
18. `paper-fitness-myeloma-xiv-frailty-dosing-lancet-haematol-2026`: doi 10.1016/s2352-3026(26)00276-0, PMID 43132066, NCT03720041.
19. `paper-dias-costa-vitamin-d-colon-cancer-cancer-discov-2026`: doi 10.1158/2159-8290.cd-25-1574, PMID 42417469 (no registry id in the abstract).

## Existing records supplemented with a result

- `nct06498479` (ARTEMIS-008, `src/data/pipeline-trials-wave2.ts`): status recruiting to positive, `result`, `keyPapers`,
  paper link. Its cancer was `nsclc` and its TL;DR said non-small-cell lung cancer; the registry title and the paper are
  about small-cell lung cancer, so it now links `sclc`.
- `nct06927986` (SYNSTAR01, same file): status recruiting to positive, `result`, `keyPapers`, paper link. The registry
  still says recruiting; the paper says enrolment is complete. The summary says both.
- `hs-20093` and `sys6010` (`src/data/drugs-pipeline-wave1.ts`): TL;DR and summary now state the published interim
  result instead of "no efficacy results are recorded here"; `keyPapers` and paper links added.
- `hs-20093` plain-language line (`src/data/simple/part-m.ts`): no longer says the trials have not reported. The
  translated copies of that line under `src/data/i18n/` still carry the old sentence.

## Skipped or left open

- Entry 16, "Radiation Therapy and Endocrine Therapy in Early Breast Cancer: A Systematic Review of Safety and
  Sequencing" (JCO, PMID 43138519): a qualitative systematic review that pools no figures; treated as a review.
- Alveltamig is not linked to the `zg006` drug record. Both are DLL3 trispecific T-cell engagers from Zelgen-affiliated
  authors, but no source read here (abstract, ClinicalTrials.gov) says they are the same drug. A person could check
  this against a source the allow-list does not reach (Zelgen's site).
- Registry mismatches named in caveats, not resolved: FUMANBA-2 (NCT05181501) is listed as not yet recruiting with 20
  planned, against 16 treated in the paper; ScreenTrustMRI (NCT04832594) and DUNCAN (NCT04362722) are listed as
  status unknown; BANQUISE lists 319 against 280 randomised.
- No new trial records were written for the trials the corpus lacks (FRUSICA-2, ScreenTrustMRI, BANQUISE, PREVENT-2,
  INSPIRE-LM, DUNCAN, FiTNEss, FUMANBA-2); the papers carry the registry links.
- Entries 21 to 46 were not worked (beyond the 20-entry limit); among them are letters, replies, news items and a
  Delphi consensus.
