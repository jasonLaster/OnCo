# Schema v3: one `ProtocolSpec`, and the retirement of `protocols.ts`

Workstream 1D of Schema v3 and Eval Unification. Written 20 December 2026 against `43b3c7f8e` on
`t3/schema-v3-protocol-spec`. The code is in `src/lib/reasoning/protocol-spec.ts` and its test, and the ten-study pilot
is in `src/data/reasoning/protocol-specs-pilot.ts`. Nothing is wired into the site or the eval harness yet, and
neither `src/lib/reasoning/enrolment-envelope.ts` nor `scripts/eval-agent-ablation/protocols.ts` is changed.

## 1. The decision in one page

What a protocol, label, guideline or vote required of a patient lives in six places that do not read each other. This
change adds one typed, source-quoted record for all of it, adapts every existing row into it without loss, and shows
that the ten hardcoded paragraphs of `protocols.ts` can be replaced by it with more structure and the same text.

| Today | Where | What it holds |
| --- | --- | --- |
| `EnrolmentEnvelopeSchema` | `argument-schema.ts`, `Cohort.envelope` and the cohort-protocol rows | ECOG, age, CNS, clearance, LVEF, organ notes, enrolled actuals |
| Wave 15 envelope dataset | `enrolment-envelopes-wave15.ts` | the same, keyed by cohort and registry id |
| `Wave16EnvelopeSchema` | `enrolment-envelopes-wave16.ts`, every wave 23 to 26 file, the pool-closure rows | adds `kpsMin`, `renalMinCrClExclusive`, `qtcFMaxMs`, `notes`, `unverified` |
| `PRIOR_THERAPY_EXCLUSIONS` | `enrolment-envelope.ts` | a bar on prior treatment, read from a history atom |
| `Trial.eligibility` | `schema.ts` | structured on 2 trial records |
| `methods` | `scripts/eval-agent-ablation/protocols.ts` | ten paragraphs of prose for the judgment snapshot |

`ProtocolSpec` is the target shape. `enrolment-envelope.ts` keeps evaluating a patient against the legacy shapes until
a later workstream moves it; the adapter is pure and has an exact inverse, so that move can happen one reader at a
time behind a mechanical parity check, the pattern Paper Result v2 used.

## 2. Schema design

One strict object, `ProtocolSpecSchema`, in blocks. Every figure must appear in a quotation
(`protocolSpecNumberGrounding`), as it already must for envelopes.

| Block | Fields | Source of the design |
| --- | --- | --- |
| Identity | `specId`, `origin`, `cohortIds`, `trialId`, `nctId`, `pmid`, `studyLabel`, `summary` | envelope rows, cohort-protocol rows, `protocols.ts` keys |
| Normative provenance | `authorityKind`, `gateStrength`, `consensusLevel`, `consensusStatements[]`, `amendments[]`, `sources[]` | blueprint pillar 2 |
| Fitness and organs | `fitness` (`ecogMax`, `kpsMin`, `ageMin`, `ageMax`), `cns` (`policy`, `leptomeningeal`), `renal` (`minCrCl`, `exclusive`, `female`, `serumCrAlt`), `cardiac` (`lvefMin`, `lvefExclusive`, `qtcFMaxMs`), `hepatic` (`childPugh`), `pulmonary` (`priorIldPneumonitis`, `radiationFibrosisAllowed`), `organNotes`, `enrolled` | the two envelope schemas, plus hepatic and pulmonary, which no dataset carries yet |
| Disease gates | `stageAtEntry`, `operability`, `residualDiseaseRule`, `vascularInvasion`, `imagingSelection[]`, `histologyRequired`, `marginRule`, `otherCriteria[]` | blueprint pillar 2, plus `marginRule` and `otherCriteria` |
| Biomarker gates | `biomarkerGates[]`: `marker`, `requirement`, `specimen`, `collectionTiming`, `assay`, `positivityRule`, `requiredConfirmed` | blueprint pillar 2 |
| Therapy | `therapyRules[]` (`agentOrClass`, `phase`, `rule`, `washoutWindow`, `note`), `crossover`, `responseAdaptedBranches[]`, `arms[]` with `schedules[]` carrying `cycles`, `fractions` and `calendarDuration` | `PRIOR_THERAPY_EXCLUSIONS` plus blueprint pillar 2 |
| Caveats | `notes`, `unverified`, keyed by the legacy field name | both envelope schemas |

Cross-field checks: a randomized or single-arm protocol speaks as trial eligibility; a regulatory label as a label
indication or a safety contraindication; a consensus vote as a consensus recommendation; a consensus level belongs only
to a vote or a guideline; a single-arm protocol has no control arm; `ageMin` is not above `ageMax`; a window has a
minimum or a maximum, in order; a schedule states something; a crossover rate needs crossover.

### Calendar duration

`calendarDuration` (`value`, `unit`) sits beside `cycles` and `fractions` and is never computed from them. The
brief-reconstruction miss (three of three) came from reading fractions as weeks. The pilot holds both where the sources
give both: ASPRIA is 6 cycles and 18 weeks (the registry says "6 cycles (18 total weeks)"), the B-51 whole-breast course
is 25 fractions over 5 weeks, then a boost over 1.5 weeks, and OlympiA's tablets are 52 weeks. EA1131's platinum arm is
4 cycles with no calendar duration, because the sources give "every 3 weeks for 4 courses" and not a total.

### Three additions to the blueprint's vocabularies

Each is a value the pilot could not be filed without misstating a source.

1. `consensusLevel` gains **`consensus`**. The OPBC panel defined a simple majority as 51 to 75% agreement and consensus
   as agreement above 75%, and calls several results "consensus" and one "strong consensus". These labels do not establish unanimity. Filing
   them under `unanimous` would invent a vote the paper does not report.
2. `authorityKind` gains **`observational-cohort`**. One of the ten studies (the Wu matched cohort) has no protocol,
   guideline or vote.
3. `gateStrength` gains **`conclusion-condition`**, the only strength an observational report's conclusion can carry:
   "as long as there is no involvement of NAC clinically or on imaging and if retroareolar margins are confirmed to be
   negative". It binds nobody, which is the point of separating it from `safety-contraindication`.

### `sources` is a superset of `QuoteSchema`

`ProtocolSourceSchema` extends `QuoteSchema` with the three fields the envelope datasets already add to a quotation:
`supports` (the field it carries), `section` (inclusion or exclusion) and `derivation`. A `QuoteSchema` object is a valid
source (tested). `supports` keeps the legacy names on adapted rows (`ageMin`, `enrolled.cnsPercent`, `notes.cns`);
`LEGACY_FIELD_TO_SPEC_PATH` and `specPathOfLegacyField` map them to spec paths. On the pilot, `supports` holds spec
paths and the test checks that each one resolves to a value.

## 3. Migration parity

`buildProtocolSpecs` turns every legacy row into a validated spec. `toWaveEnvelope`, `toCohortProtocol` and
`priorTherapyExclusionsFromSpecs` rebuild the legacy rows from the specs, and the test requires deep equality on every
row of the live data, so a field the adapter forgot would fail it.

| Input | Rows | Specs |
| --- | ---: | ---: |
| Wave 15 envelopes | 18 | 18 |
| Wave 16 envelopes (includes waves 23 to 26 and the pool-closure rows) | 675 | 675 |
| Cohort-protocol rows (37 cohorts in 35 rows) | 35 | 35 |
| `PRIOR_THERAPY_EXCLUSIONS` | 1 | 0 new, attached to `wave16:gyn-a18` |
| **Total specs** | | **728** |

**The 721 in the audit.** One way to reproduce the audit figure is to add 684 `cohortId:` lines across `*envelope*.ts` to the 37
cohorts of the cohort-protocol rows. The audit does not specify its counting method. Parsed, the live data is 693 envelope rows (18 + 675) and 35 cohort-protocol rows
covering 37 cohorts, 728 specs, naming 715 distinct cohorts. All 728 convert. The 684 and the 693
differ because the 684 counts lines of source and the rows are parsed: some are built by a helper (the wave 23 thoracic
file derives rows from Wave 15 protocols and maps one protocol over several cohort ids). The line count is the same at
the audited commit `c667a362d` and at this base.

**Fifteen cohorts have both a Wave 15 and a Wave 16 row.** None of the pairs is identical (seven differ only in their
quotations, the rest also in `enrolled`, `notes`, `unverified` or a bound), and the adapter does not pick one: each stays a
spec of its own (`wave15:<cohort>`, `wave16:<cohort>`), so the conversion loses nothing. Which row wins for those fifteen
is an editorial decision for the owner of the envelope data, and a follow-up.

Across the 728 specs, 2,303 quotations carry over unchanged. Fields present: `fitness` 659, `cns` 397, `renal` 121,
`cardiac` 87, `enrolled` 693, `notes` 174, `unverified` 489, `therapyRules` 1, `organNotes` 1.

The adapter adds `gateStrength: "trial-eligibility"` to each, since an entry bar is that by definition, and leaves
`authorityKind` unset: a registry envelope row does not say whether the trial randomised, and the adapter does not guess.
The strict `AuthoredProtocolSpecSchema` requires it, and the pilot meets it.

Grounding parity: the spec's number guard is a superset of `envelopeNumberGrounding` (it also reads number words and
mixed fractions), and the test requires that it grounds every figure the envelope guard grounds, on all 693 rows.

## 4. The ten-study pilot

`protocolSpecsPilot` holds the ten studies of `protocols.ts`. Each carries the legacy paragraph unchanged as `summary`,
typed fields, and verbatim quotations. `PILOT_LEGACY_PARITY` splits each paragraph into sentences (61 in all) and names
the spec paths that carry each; the test checks that the sentences rejoin to the paragraph and that every path holds a
value. `methodsFromSpecs(protocolSpecsPilot)` equals the legacy `methods` map.

| Key | Study | `authorityKind` | Read for the quotations |
| --- | --- | --- | --- |
| 30182349 | OPBC nipple-sparing mastectomy consensus | consensus-vote | PMC6245050 |
| 33423119 | Wu matched cohort, tumor-to-nipple distance | observational-cohort | PubMed abstract |
| 36977292 | ACOSOG Z11102 | single-arm-protocol | NCT01556243, PMC10256355 abstract and methods |
| 27528719 | SSO-ASTRO-ASCO DCIS margin guideline | guideline | PMC5477830 and PMC4790083 |
| 40466065 | NSABP B-51 | randomized-protocol | PMC12269788, NCT01872975 |
| 34081848 | OlympiA | randomized-protocol | PMC9126186, NCT02032823 |
| 28564564 | CREATE-X | randomized-protocol | PubMed abstract |
| 34092112 | EA1131 | randomized-protocol | NCT02445391, PMC8577688 abstract and methods |
| NCT04434040 | ASPRIA | single-arm-protocol | NCT04434040 |
| NCT05633654 | ASCENT-05 | randomized-protocol | NCT05633654 |

The pilot has 101 quotations. On 20 December 2026, 98 matched the retrieved Europe PMC, NCBI efetch and
ClinicalTrials.gov v2 texts after Unicode normalization, removal of markdown escapes and whitespace normalization.
Three more were checked against the published methods and guideline linked below.
Z11102 is registered as NCT01556243 (its secondary id is ACOSOG-Z11102); the NCT numbers for B-51 and EA1131
agree with the envelope rows already in the wave data, and the test checks the pilot against those rows' registry ids,
ECOG bounds and clearance bounds.

### What reading the sources changed

The [Z11102 methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/) confirm the May 2015 MRI amendment.
The [EA1131 methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC8577688/) specify the strict cellularity threshold
that the registry describes qualitatively. The [invasive cancer guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC4790083/)
confirms the margin definition referenced by the DCIS guideline.

Two limitations remain in `unverified`.

- **EA1131.** The paper reports nonbasal outcomes. The legacy paragraph calls that analysis exploratory, a
  designation we could not verify. The parity map retains that caveat.
- **CREATE-X.** The pilot used the abstract. The separate `create-x-itt` cohort protocol carries age,
  performance status and clearance bounds.

The pilot preserves three differences between the sources and the paragraphs.
Z11102's registry gives "more than 2 cm" of normal tissue before surgery and "a minimum of 2 cm" on final pathology (the
paragraph says at least 2 cm); EA1131 bars "adjuvant chemotherapy after surgery other than that specified in this
protocol" (the paragraph says no postoperative chemotherapy before entry); ASCENT-05's registry says "Age > 18 years" and
the minimum-age field says 18, so the pilot records no age floor for it.

The pilot also records what the paragraphs omit and the sources state: Z11102's ECOG 0 to 2, ASPRIA's clearance floor,
OlympiA's capecitabine bar, EA1131's observation arm closed to accrual in 2016, and ASCENT-05's LVEF floor.

## 5. Retiring `protocols.ts`

`protocols.ts` is imported by `scripts/eval-agent-ablation/corpus.ts` (the `methods` map behind the `protocols` flag) and
by `ablation.test.ts`. The steps, none taken here:

1. In `corpus.ts`, replace `import { methods } from "./protocols"` with
   `methodsFromSpecs(protocolSpecsPilot)`. The map is identical, so the judgment snapshot's input bundle is unchanged and
   no eval receipt is invalidated.
2. Change `ablation.test.ts` to import the same.
3. Keep the parity tests in `protocol-spec.test.ts` for one release. They compare against `protocols.ts`, so they go with
   it: delete the file and the `legacyMethods` import together and the parity check becomes a snapshot of the summaries.
4. Delete `protocols.ts`.

What the replacement serves that the file could not: each study's gates, rules and arms as typed fields; the verbatim
quotation behind each; the distinction between a vote, a guideline, a cohort and a trial's entry bar; and an explicit list
of what was not confirmed. A later change can serve `protocolSpecsPilot` through `get_entity` and `get_cohort` and drop the
paragraph for a rendering of the structure. Doing that would change the snapshot text and needs a fresh eval receipt, which
is why it is separate from the retirement.

## 6. What is not done

- No reader moves to `ProtocolSpec`. `enrolment-envelope.ts` still reads the legacy shapes.
- `Trial.eligibility` and `Cohort.envelope` are not yet joined to a spec, and `get_entity` and `get_cohort` do not serve
  it. Joining is by `cohortIds` and `trialId`, which the adapter fills.
- The fifteen cohorts with two rows need an editorial decision.
- Hepatic, pulmonary, `crossover` and `responseAdaptedBranches` are in the schema and tested on synthetic data. Only
  ASPRIA has a pulmonary block, and no source in the pilot states a Child-Pugh class, a crossover rate or a
  response-adapted branch, so none is invented.
- The enrolled figures of the pilot studies are not encoded: none is needed by the paragraphs.
- Convex edition storage (Pillar 7 of the audit) is out of scope.
