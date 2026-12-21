# Scaling Translation Claims & Enrolment-Envelope Translations

OnCo's argument graph separates **direct claims** (what a published study measured in the people it enrolled) from **translation claims** (`kind: "translation"`), which state explicitly what has to be assumed to carry evidence into another clinical situation.

Direct claims scale through the full-text ingestion pipeline ([INGESTION.md](INGESTION.md)). This document defines the systematic counterpart for scaling translation claims without inventing facts or weakening [assumptionAudit()](TRANSFERABILITY-ASSUMPTIONS.md).

## 1. Candidate Discovery (`scripts/reasoning/translation-candidates.ts`)

Instead of authoring translation claims ad hoc, run the discovery engine ([translation-candidates.ts](../src/lib/reasoning/translation-candidates.ts)) over the live materialized Convex edition, all `decisionModels`, and the Wave 15/16+ enrolment envelopes (`attachWaveEnvelopes`):

```sh
# Run on Modal (full corpus)
uv run --script ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py run --worktree "$PWD" \
  --cmd "census=npm run convex:materialize >/dev/null && npx tsx scripts/reasoning/translation-candidates.ts --top 30"
```

The scanner identifies four concrete, non-synthetic candidate queues:

1. **Unbridged absence claims:** Every `absence` claim with no downstream `translation` claim (including those that list `ongoingTrials`, because patients deciding today still need an explicit bridge while trials read out).
2. **Competing co-eligible decision option pairs:** Pairs of `DecisionOption`s in the same `DecisionModel` whose `appliesTo` situations can overlap, with no direct randomised head-to-head claim and no existing translation bridge.
3. **Enrolment-envelope exclusion hotspots:** Flagship decision-linked efficacy claims whose cohort protocol envelope (`cohortProtocols` + Wave 15/16/23–26) excluded a major real-world patient group (ECOG 2, age 70+, active/untreated brain metastases, moderate renal impairment CrCl 30–59 mL/min, or reduced LVEF) with no downstream translation claim bridging that axis.
4. **Anchored indirect comparison pairs + empty-comparator backlog:** Two randomised whole-population hazard-ratio claims sharing an explicit comparator in the same cancer and endpoint without a head-to-head RCT or translation bridge, plus the count of randomised HRs with empty `comparator: []` awaiting comparator binding.

## 2. Enrolment-Envelope Translation Pattern

Historically, enrolment envelopes (`EnrolmentEnvelopeSchema` and Wave 15/16/23–26) acted only as a side-channel caveat on the tumour board (`tumor-board.ts`). Promoting major protocol exclusions into first-class typed **enrolment-envelope translation claims** makes excluded-patient assumptions searchable, gradeable, auditable via `whatIfFails()`, and visible in Convex Explorer.

Use `envelopeTranslation()` in [translation-wave.ts](../src/lib/reasoning/translation-wave.ts). Every axis maps cleanly to a cross-cutting `Situation` dimension (`cancers: "all"` in [situation.ts](../src/lib/reasoning/situation.ts)):

| Axis (`criterion`) | Bridged Dimension | Default Target Values | Default `kind` | Default `carries` | Default `failsTo` |
| --- | --- | --- | --- | --- | --- |
| `ecog` | `performanceStatus` | `["2"]` | `effect-homogeneity` | `relative-effect` | `smaller-effect` |
| `age` | `ageBand` | `["70-or-older"]` | `effect-homogeneity` | `relative-effect` | `smaller-effect` |
| `cns` | `cnsMetastasisStatus` | `["active-untreated", "active-progressing"]` | `effect-homogeneity` | `direction-only` | `source-does-not-apply` |
| `renal` | `renalFunction` | `["crcl-30-to-59"]` | `effect-homogeneity` | `relative-effect` | `source-does-not-apply` |
| `cardiac` | `cardiacFunction` | `["lvef-reduced"]` | `effect-homogeneity` | `direction-only` | `source-does-not-apply` |

### Rules enforced by construction and `gates.test.ts`

1. **Real graph gap (zero `stale-bridge`):** The premise claim either leaves the fitness dimension open (`broader`) or restricts it to the admitted group (`differs`, e.g. `performanceStatus: ["0-1"]`). Setting the excluded target value on the translation claim's `situation` guarantees `premiseTransferGaps()` emits a live gap on that exact dimension.
2. **Targeted open defeater:** `envelopeTranslation()` automatically emits an `undercutting` `Defeater` aimed at `{ claim, assumption }` (`status: "open"`) citing the exact quoted protocol bound and NCT/PMID source. That marks the assumption `contested` and downgrades the translation claim appropriately until direct trial evidence in that subgroup exists.
3. **Scale legality (zero `absolute-transported`):** Never copy a premise's absolute survival percentage or percentage-point risk difference into a translation claim carried only on `relative-effect` or `direction-only`. Either quote only relative ratios (HR/OR) or carry the direction without an absolute figure.
4. **Number grounding (zero unsourced figures):** Every number in `claim.statement` must appear in a cited premise, quote, or search, except masked labels like `ECOG 2` / `ECOG 0-1` ([number-parser.ts](../src/lib/reasoning/number-parser.ts)). State age, CrCl, and LVEF thresholds in words inside `claim.statement` (e.g. *"older adults"*, *"moderate renal impairment"*, *"reduced left ventricular ejection fraction"*) and record the exact numeric protocol thresholds inside `assumption.statement` and the targeted `Defeater`.
5. **Warrants where evidence exists:** Whenever the corpus holds a real-world cohort, exploratory subgroup, or mechanistic claim supporting partial transferability (e.g. intracranial response data for a CNS-penetrant TKI), cite it in `warrant: [...]`.

## 3. Authoring & Promoting Translation Waves

Group new translation claims into modular wave files under `src/data/reasoning/` using `defineTranslationWave()` and register them in [translation-waves.ts](../src/data/reasoning/translation-waves.ts):

1. `src/data/reasoning/index.ts` overlays `TRANSLATION_WAVES` onto the materialized Convex slices via `applyTranslationWaves()` with idempotent ID deduplication.
2. Every wave claim is immediately active in `argumentGraph()` and verified by `gates.test.ts` (`assumptionAudit()`, unsourced-number checks, cycle checks, lineage) on Modal.
3. Because `edition-cutover.ts` and `explorer-sync.ts` read `reasoning.namedSlices`, registered translation waves flow automatically into the next Convex edition cut and into Explorer's indexed `by_transfer_*` queries (`transfer: "typed" | "contested"`).

To edit a published wave claim or defeater, update its wave definition and add its kind, id and reason to `src/data/reasoning/translation-revisions-2026-12.ts`. Otherwise the graph keeps the published entry and ignores the edit. Remove the revision when the pinned edition includes the change.
