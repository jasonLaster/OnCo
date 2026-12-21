# Schema v3 protocol specification and migration plan

Workstream 1D of Schema v3 and Eval Unification. Written 20 December 2026 against `43b3c7f8e` on
`t3/schema-v3-protocol-spec`. The code is in `src/lib/reasoning/protocol-spec.ts` and its test, and the ten-study pilot
is in `src/data/reasoning/protocol-specs-pilot.ts`. Nothing is wired into the site, and
`src/lib/reasoning/enrolment-envelope.ts` is unchanged. The agent-ablation eval reads the specs through
`scripts/eval-agent-ablation/study-lineage.ts` (section 6), and `scripts/eval-agent-ablation/protocols.ts` has been
deleted (section 5). Revised 20 December 2026 after the Wave 1A + 1D + 2B audit.

## 1. Decision

Use `ProtocolSpec` to record who could enter a study, what treatment the protocol specified and what
authority a recommendation carries. The adapter covers the wave and cohort-protocol datasets and prior
therapy exclusions. The pilot preserves all ten judgment paragraphs while adding structured fields and
quotations. Existing readers continue to use their current inputs.

| Today | Where | What it holds |
| --- | --- | --- |
| `EnrolmentEnvelopeSchema` | `argument-schema.ts`, `Cohort.envelope` and the cohort-protocol rows | ECOG, age, CNS, clearance, LVEF, organ notes, enrolled actuals |
| Wave 15 envelope dataset | `enrolment-envelopes-wave15.ts` | performance, age, CNS, renal and cardiac criteria, actuals, notes and caveats by cohort and registry ID |
| `Wave16EnvelopeSchema` | `enrolment-envelopes-wave16.ts`, every wave 23 to 26 file, the pool-closure rows | extends Wave 15 with `kpsMin`, `renalMinCrClExclusive` and `qtcFMaxMs` and allows documented age and CNS gaps |
| `PRIOR_THERAPY_EXCLUSIONS` | `enrolment-envelope.ts` | a bar on prior treatment, read from a history atom |
| `Trial.eligibility` | `schema.ts` | structured trial criteria outside this adapter |
| `methods` | `scripts/eval-agent-ablation/protocols.ts` (deleted; now the pilot's `summary` fields) | ten paragraphs of prose for the judgment snapshot |

## 2. Schema design

The strict `ProtocolSpecSchema` groups related fields. A separate check, `protocolSpecNumberGrounding`, looks
for the numeric fields in quotations. It cannot verify the meaning of a quotation or figures embedded in prose.

| Block | Fields | Source of the design |
| --- | --- | --- |
| Identity | `specId`, `origin`, `cohortIds`, `trialId`, `nctId`, `pmid`, `studyLabel`, `summary`, `supersededBySpecId` | envelope rows, cohort-protocol rows, inline `Cohort.envelope`, `protocols.ts` keys |
| Normative provenance | `authorityKind`, `gateStrength`, `consensusLevel`, `consensusStatements[]`, `amendments[]`, `sources[]` | blueprint pillar 2 |
| Fitness and organs | `fitness` (`ecogMax`, `kpsMin`, `ageMin`, `ageMax`), `cns` (`policy`, `leptomeningeal`), `renal` (`minCrCl`, `exclusive`, `female`, `serumCrAlt`), `cardiac` (`lvefMin`, `lvefExclusive`, `qtcFMaxMs`), `hepatic` (`childPugh`), `pulmonary` (`priorIldPneumonitis`, `radiationFibrosisAllowed`), `organNotes`, `enrolled` | the two envelope schemas, plus hepatic and pulmonary, which neither envelope schema structures |
| Disease gates | `stageAtEntry`, `operability`, `residualDiseaseRule`, `vascularInvasion`, `imagingSelection[]`, `histologyRequired`, `marginRule`, `otherCriteria[]` | blueprint pillar 2, plus `marginRule` and `otherCriteria` |
| Biomarker gates | `biomarkerGates[]`: `marker`, `requirement`, `specimen`, `collectionTiming`, `assay`, `positivityRule` (`text`, `comparator`, `thresholdPercent`, `classifiesAs`), `requiredConfirmed` | blueprint pillar 2 |
| Therapy | `therapyRules[]` (`agentOrClass`, `phase`, `rule`, `timeWindow`, `note`), `crossover`, `responseAdaptedBranches[]`, `arms[]` with `schedules[]` carrying `cycles`, `fractions` and `calendarDuration` | `PRIOR_THERAPY_EXCLUSIONS` plus blueprint pillar 2 |
| Caveats | `notes`, `unverified`, legacy keys on adapted rows and descriptive keys on the pilot | wave datasets |

### Authority and evidence

Authored records require an authority. Trials specify eligibility. Labels specify indications or safety
contraindications. Guidelines may carry recommendations or safety contraindications. A consensus vote
supports a recommendation. Only guidelines and votes can contain consensus levels.

The pilot needs three distinctions beyond the original authority and consensus vocabulary.

1. The [OPBC panel](https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/) distinguished majority agreement
   from consensus above 75%. The `consensus` level records that distinction without implying unanimity.
2. The [Wu study](https://pubmed.ncbi.nlm.nih.gov/33423119/) was an `observational-cohort`.
3. Its `conclusion-condition` records the circumstances under which the authors drew their conclusion.
   It carries no prescriptive force.

The biomarker vocabulary also distinguishes a required test from a required result. EA1131 required
PAM50 testing and included both subtypes. ASPRIA describes a blood sample for ctDNA, so the pilot
uses `blood-ctdna` and leaves the specific blood fraction open.

### Cut-off direction and time windows

A positivity rule states which side of its cut-off it names. `classifiesAs` is required whenever `comparator` and
`thresholdPercent` are set: OlympiA counts ER or PR `>= 1` as `positive`, ASPRIA counts `< 10` as `negative` and
ASCENT-05 counts `<= 10` as `negative`. `classifyByPositivityRule` reads an ER of 9% as positive for OlympiA and
negative for both triple-negative trials, and an ER of 10% as negative only for ASCENT-05. EA1131's rule is an
intensity-qualified pair and carries text only.

A therapy rule's `timeWindow` (formerly `washoutWindow`) says which event of the therapy it times (`measures`:
`last-dose` for a washout, `completion` for a required course) and on which side of the reference event it falls
(`direction`: `before` or `after`). OlympiA's local therapy is a completion 2 to 12 weeks before trial entry. ASPRIA's
locoregional therapy is a completion at most 4 months before registration.

### Calendar duration

The schema keeps `calendarDuration` alongside `cycles` and `fractions`. It never calculates elapsed
time from treatment counts. [ASPRIA](https://clinicaltrials.gov/study/NCT04434040) gives both six cycles
and 18 weeks. The [B-51 report](https://pmc.ncbi.nlm.nih.gov/articles/PMC12269788/) describes 25 fractions
and the [registry](https://clinicaltrials.gov/study/NCT01872975) gives five weeks plus a 1.5-week boost
after lumpectomy. [OlympiA](https://pmc.ncbi.nlm.nih.gov/articles/PMC9126186/) specifies 52 weeks.
The [EA1131 platinum schedule](https://clinicaltrials.gov/study/NCT02445391) gives four courses and
their spacing. The pilot leaves total calendar duration unset.

### Quotations and field references

`ProtocolSourceSchema` accepts a plain `QuoteSchema` object. Optional `supports`, `section` and
`derivation` preserve the field names, inclusion or exclusion context and calculations in the wave
data. `specPathOfLegacyField` translates those names into spec paths. Pilot quotations use spec
paths directly. The test checks that each pilot path resolves.

## 3. Migration parity

`buildProtocolSpecs` turns every legacy row into a validated spec. `toWaveEnvelope`, `toCohortProtocol` and
`priorTherapyExclusionsFromSpecs` rebuild the legacy rows from the specs, and the test requires deep equality on every
row of the live data, so a field the adapter forgot would fail it.

| Input | Rows | Specs |
| --- | ---: | ---: |
| Wave 15 envelopes | 18 | 18 |
| Wave 16 aggregate excluding `poolEnvelopes` (includes waves 23 to 26) | 668 | 668 |
| Cohort protocols (37 cohorts in 35 rows) | 35 | 35 |
| **Subtotal outside `poolEnvelopes`** | **721** | **721** |
| Additional `poolEnvelopes` within the Wave 16 aggregate | 7 | 7 |
| `PRIOR_THERAPY_EXCLUSIONS` | 1 | 0 new, attached to `wave16:gyn-a18` |
| **Total specs from the envelope datasets** | | **728** |
| Inline `Cohort.envelope` in slices (for example `ovarian-recurrent`, `penile-cancer`), when `cohorts` is passed | 40 | 40 |

**Counting the rows.** The audit gives 721 without a row manifest. The test reproduces 721/721 using the
partition above and separately round-trips all seven pool envelopes. The actual wave arrays contain 693 rows
(18 Wave 15 and 675 Wave 16, including the seven). Adding the 35 cohort protocols gives 728/728 rows across
715 distinct cohorts. The raw Wave 24 NOA-08 capture gets its own round-trip check before the Wave 16
supplement. These two versions represent one exported row. Counting source lines misses generated rows.

Fifteen cohorts have a row in each wave array. Each capture keeps its own spec ID
(`wave15:<cohort>` or `wave16:<cohort>`) and its own quotations and bounds. The Wave 15 spec names the Wave 16 spec in
`supersededBySpecId`, the precedence `WAVE15_ENVELOPES` in `tumor-board.ts` applies: the Wave 16 row wins, and the board
keeps Wave 15's enrolled actuals only when the Wave 16 row has none and the registry IDs agree.

Called with the reasoning graph's cohorts, `buildProtocolSpecs` also makes a `cohort-envelope` spec for each cohort
whose slice declares its envelope inline rather than through a cohort-protocol row. `toCohortEnvelope` rebuilds each
exactly, and the test requires every graph cohort with an envelope to have a spec.

The 728 specs preserve 2,303 envelope quotations plus one quotation on the prior-therapy rule. The adapter
attaches an exclusion only on a matching cohort and registry ID, preferring Wave 16. Otherwise it keeps a
standalone spec so the exclusion cannot spread to another cohort sharing a protocol. The inverse restores
the original order from each rule's source index.

The adapter sets `gateStrength` to `trial-eligibility` and leaves `authorityKind` unset because
the envelope fields do not establish whether allocation was randomized.
The strict `AuthoredProtocolSpecSchema` requires it, and the pilot meets it.

The grounding test compares the legacy numeric fields on all 693 wave rows. Every figure grounded by
`envelopeNumberGrounding` still passes. On authored specs, a quotation with `supports` must cover the
field or a parent path. A therapy rule's own quotations only support that rule. The reader recognises
number words through twelve and mixed fractions such as `1-1/2`.

To reproduce the count report and typecheck together, run from the repository root.

```sh
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run --worktree "$PWD" \
  --gates typecheck --cmd "parity=PROTOCOL_SPEC_PARITY=1 npx vitest run src/lib/reasoning/protocol-spec.test.ts"
```

## 4. The ten-study pilot

`protocolSpecsPilot` holds the ten studies of `protocols.ts`. Each carries the legacy paragraph unchanged as `summary`,
typed fields, and verbatim quotations. `PILOT_LEGACY_PARITY` splits each paragraph into sentences (61 in all) and names
the spec paths that carry each. The test checks that the sentences rejoin to the paragraph and that every path holds a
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

All 111 pilot quotations matched the cited PMC articles, PubMed abstracts (NCBI efetch) or
ClinicalTrials.gov v2 fields on 20 December 2026 after removing Markdown escapes and collapsing whitespace.
The 111th, OlympiA's adjuvant entry path for triple-negative disease, was read from the PMC9126186 full text
(NCBI efetch) on the same day. One DCIS guideline quotation omits the superscript reference 33 after "guideline",
which plain-text extraction had glued on as "guideline33"; its label says so.
The source check was separate from Vitest, which checks the local data and its field references.
Z11102 is registered as NCT01556243. The NCT numbers for B-51 and EA1131
agree with the envelope rows already in the wave data, and the test checks the pilot against those rows' registry ids,
ECOG bounds and clearance bounds.

### What reading the sources changed

The [Z11102 methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/) confirm the May 2015 MRI amendment.
The [EA1131 methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC8577688/) specify the strict cellularity threshold
that the registry describes qualitatively. The [invasive cancer guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC4790083/)
confirms the margin definition referenced by the DCIS guideline.

The [EA1131 registry](https://clinicaltrials.gov/study/NCT02445391) lists the basal-like comparison under
primary objectives and the non-basal-like comparison under exploratory objectives. The publication also
confirms the postoperative chemotherapy restriction. The [Z11102 paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/)
describes an amendment reducing separation on imaging to 2 cm. Its registry uses a strict preoperative
threshold and an inclusive final pathology threshold. The pilot preserves the distinction.

Two entry questions remain in `unverified`.

- **CREATE-X** uses the abstract. The separate `create-x-itt` cohort protocol carries age,
  performance status and clearance bounds.
- **ASCENT-05** lists 18 years in its minimum-age field and requires age over 18 in its inclusion text.
  The pilot leaves the inclusive floor unset and links both fields.

The pilot also records what the paragraphs omit and the sources state: Z11102's ECOG 0 to 2, ASPRIA's clearance floor,
OlympiA's capecitabine bar and its adjuvant entry path (triple-negative disease node-positive or at least 2 cm on
pathology; hormone-receptor-positive disease with at least four positive nodes), EA1131's observation arm closed to
accrual in 2016, and ASCENT-05's LVEF floor.

## 5. Retiring `protocols.ts` (done)

1. `scripts/eval-agent-ablation/corpus.ts` builds `methods` with `methodsFromSpecs(protocolSpecsPilot)` and keeps the
   opt-in lookup.
2. `ablation.test.ts` checks opt-in behaviour and source restrictions.
3. The legacy keys and paragraphs are pinned independently: `protocol-spec.test.ts` holds the SHA-256 of the deleted
   file's `methods` map (commit `fda1f5c87`) and its key order, so the pilot is compared with the deleted text rather
   than with itself.
4. `protocols.ts` is deleted. `scripts/evals/catalog.ts` lists the pilot file among the agent-ablation suite's
   inputs in its place. Rendering new prose from structured data would change the judgment input and would require a
   fresh eval receipt.

## 6. Boundaries

- `enrolment-envelope.ts` still evaluates the legacy data. No patient evaluation changes here.
- The agent-ablation eval joins specs to `get_entity`, `get_cohort` and the `get_paper_results` header through
  `study-lineage.ts`, in the graph arm only. Adapted specs (wave, cohort-protocol, inline cohort and prior-therapy
  rows) reach every graph-arm read. The authored pilot is served only with `--protocols`, alongside the opt-in prose,
  so runs without that flag (core-24, briefs, plans, evidence, the reversal bank) compare arms like for like.
  The entities arm's replies are redacted by path, not by key name: `Trial.eligibility`, `Paper.studyDesign.eligibility`,
  `Paper.cohorts` and effect-modification `claim` verdicts reach it.
- Joining to `Trial.eligibility` in the site remains future work. Wave rows carry `cohortIds` and `nctId`. Cohort
  protocols carry `cohortIds` and `trialId`. `supersededBySpecId` says which of the fifteen overlapping captures the
  board reads.
- Synthetic tests cover hepatic, pulmonary, crossover and response-adapted fields. The pilot
  includes ASPRIA's pulmonary criteria and leaves the other three blocks unset.
- The pilot focuses on the ten methods paragraphs. Enrolled actuals remain on legacy records and
  their adapted specs. Convex edition storage is outside this change.
