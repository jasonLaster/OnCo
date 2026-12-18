# 10x #1 Proposal: Patient-Facing Composed Counterfactuals and "What-If" Sensitivity Explorer

**Status:** Exploration and Architecture Proposal (no production code changes)  
**Branch:** `t3/plan-10x-counterfactual-ui` (branched from `t3/standalone-claims-and-composed-inputs` at `947c1a5df`)  
**Product Approval Class:** `product` (Phase `P2` under `docs/PRODUCT-APPROVAL.md` and `scripts/change-class.ts`; requires owner approval via preview PR before shipping)  
**Research Synthesis:** Multi-model independent architecture and clinical-communication review combining **Fable 5.2** (clinical communication, epistemic safety, House Style and Tone), **Astra 6.3** (static Next.js export, hydration and page-weight ratchets, client bundle boundaries, i18n and product approval), and **Neon High** (live graph verification, engine-to-UI architecture synthesis, and conflict resolution).

---

## 1. Executive Summary

OnCo's reasoning engine (`src/lib/reasoning/transferability.ts`) already supports typed transferability assumptions (`Claim.assumptions`), counterfactual removal (`whatIfFails`), opt-in resolution ranking (`whatIfResolved(..., { assumptions: true })`), and cross-setting proportional-hazards compositions (`composeEstimate`). Four live composed inputs exist across three breast-cancer slices, alongside 57 claims carrying 76 typed assumptions. Today, none of these composed figures or assumption counterfactuals reaches a reader on `/tools/...` or `/reasoning/`.

The central principle of `transferability.ts` is that **a composed estimate is a set of figures under named assumptions, never one probability**. Surfacing it safely to both a frightened patient reading at two in the morning and a tumour-board clinician requires solving two hard problems at once:

1. **Epistemic safety (Fable 5.2):** Prevent false precision, central-value anchoring, and mistaking a cross-trial calculation for a randomised trial result, while obeying every rule of `docs/HOUSE-STYLE.md` and `docs/TONE.md` (no fatalism, no cheerful editorialising, no foreclosing endings).
2. **Static-export and payload discipline (Astra 6.3):** Deliver interactive sensitivity exploration without pulling the argument graph into browser bundles (`src/lib/client-bundle.test.ts`), without bloating HTML or RSC Flight payloads on unrelated tools, and without breaking 390 px mobile ergonomics (`docs/MOBILE.md`).

### Architectural Decision: Two Surfaces, One Pure Engine

Extract the numerical composition kernel into a zero-dependency shared module (`src/lib/composition-core.ts`, ~758 bytes raw / 445 bytes gzip for proportional hazards) called by both the build-time engine and the browser, while keeping all graph traversal, GRADE regrading, and `whatIfFails` / `whatIfResolved` evaluation strictly at build time into static JSON.

```mermaid
flowchart LR
  Graph["Argument Graph (build time)"] --> CompExport["composition-export.ts"]
  Graph --> CfExport["counterfactual-export.ts"]
  Graph --> LinExport["lineage-export.ts (typed assumptions)"]
  Core["composition-core.ts (zero-dep pure math)"] --> CompExport
  CompExport --> CompJSON["/api/v1/reasoning/compositions/{id}.json"]
  CfExport --> CfJSON["/api/v1/reasoning/counterfactuals/{decision}.json"]
  LinExport --> LinJSON["/api/v1/reasoning/lineage/..."]
  CompExport --> ToolServer["/tools/{id}/ (RSC + #statements static HTML)"]
  Core --> Explorer["CompositionExplorer.tsx (lazy client)"]
  CompJSON --> Explorer
  ToolServer --> PatientUI["Surface 1: Patient Tool Card (single-assumption switcher)"]
  Explorer --> PatientUI
  Explorer --> WorkbenchUI["Surface 2: /reasoning/ Workbench (multi-toggle + CI + whatIfFails)"]
  CfJSON --> WorkbenchUI
  LinJSON --> Drawer["LineageDrawer.tsx (typed assumption nodes)"]
```

### Synthesis of Creative Tensions Across Models

Where clinical-safety priorities (Fable 5.2) and frontend-engineering priorities (Astra 6.3) pulled in different directions, this proposal resolves each tension explicitly:

| Design Axis | Fable 5.2 (Epistemic Safety) | Astra 6.3 (Architecture & Perf) | Synthesized Decision (Neon High) |
| --- | --- | --- | --- |
| **Single vs multi-assumption toggles** | Single-assumption radio buttons on patient cards (multi-failure mostly yields "no figure" and confuses a 2 a.m. reader). | Pure client evaluator (~445 B gzip) handles arbitrary `2^A x 3^M` combinations without table bloat. | **Shared evaluator, differentiated controls:** patient cards (`/tools/...`) use single-assumption scenario switches; `/reasoning/` unlocks multi-assumption checkboxes + CI bound controls. |
| **Mobile placement (390 px)** | `<details>` inside `ResultCard` (between "What this means" and `CardEvidenceProvenance`), repeated in `#statements` for print/no-JS. | Keep interactive explorer outside the 40vh sticky result scroller on phones to avoid nested scrolling. | **Responsive split:** compact non-numeric trigger inside `ResultCard`; desktop (`lg:`) expands inline, mobile (`< lg`) opens a bottom sheet / drawer; full static breakdown printed in `#statements`. |
| **Number precision** | Whole numbers ("about 85 in 100") in the patient layer to prevent false precision; exact 1-decimal in "Show the working". | Keep full float precision internally, round only for display; exact decimals on `/reasoning/`. | **Tiered display formatting** in `composition-core.ts`: rounded "about 85 in 100" in patient view, exact 1-decimal (`85.1%`) in "Show the working" and `/reasoning/`. (Flagged as an explicit owner decision.) |
| **Axis domain** | Lock axis strictly to `0 to 100` so 76 vs 85 does not look like a visual chasm. | Avoid universal 0 to 100 axes because 10x #2 introduces ratios (`nullValue: 1`), risk differences, and RMST (months). | **Measure-locked `Quantity` domain:** `survival` and `risk` lock strictly to `[0, 100]` (never zoomed); `ratio` uses a log axis anchored at `1`; `difference` centres on `0`; unknown measure renders text only. |
| **Estimand mismatch (`rcb23`)** | Gate composed cards strictly on an exact match to the estimand's situation. | `tnbc-after-chemotherapy` merges RCB-II and RCB-III into one answer (`rcb23`) and `capecitabine` is a companion card. | **Two explicit binding placements:** `matched-estimand` (strict match) and `named-illustration` (mandatory population scope banner stating who the starting figure does and does not describe). Flag splitting `rcb23` as an owner decision. |
| **Delivery strategy** | Server-computed plain JSON props (mirroring `CardEvidenceMeta`). | Zero bytes on unrelated tools; lazy-fetched composition JSON (3 to 5 KiB raw, ~1.3 to 1.5 KiB gzip) + lazy `dynamic()` explorer (<6 KiB gzip). | **Hybrid:** server-render static summary inside `#statements` for no-JS/print, pass only a tiny trigger summary to `DecisionToolView`, and lazy-load composition JSON + explorer chunk on click. |

---

## 2. Live Corpus Audit and Pre-UI Blockers (Phase 0)

Live execution against `argumentGraph()` at commit `947c1a5df` confirms **57 claims with 76 typed assumptions** and **4 live composed inputs** across 3 breast-cancer slices:

| Input ID | Slice / Current `use` | Verified Standing | Baseline | Central | Figure-Bearing Envelope (NOT a bound) | No-Figure Assumptions | Open Defeater / Route |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `capecitabine-rcb2-efs-36m-composed` | `tnbc-residual` (`transferability-worked-example`) | **contested** (assumption route) | 75.7% (KEYNOTE-522 RCB-II, 36m EFS) | 85.1% | 75.7% to 89.7% | 3 of 5 (`source-does-not-apply`, 2x `unknown-direction`) | `capecitabine-after-io-extrapolation-untested` on `ratio-holds-after-io` |
| `her2-tdm1-effect-constant-by-rcb` | `her2-residual` (`her2-residual-adjuvant-plan`) | **conditional** | 47.0% (Symmans RCB-II, 10y RFS) | 66.5% | 47.0% to 71.7% | 2 of 4 (`source-does-not-apply`, `unknown-direction`) | None open |
| `her2-tdxd-effect-in-ypn0-operable` | `her2-residual` (`her2-residual-adjuvant-plan`) | **contested** (source-claim route) | 88.3% (KATHERINE T-DM1, 3y iDFS) | 94.3% | 88.3% to 95.9% | 2 of 3 (`source-does-not-apply`, `unknown-direction`) | `her2-tdxd-idfs-vs-tdm1-survival-limit` on `her2-tdxd-idfs-vs-tdm1` |
| `hrpos-input-cdk46-after-olaparib-gbrca` | `hr-positive-cdk46` (`hr-positive-cdk46-model#choice-and-sequencing`) | **contested** (source-claim route) | 70.9% (monarchE endocrine, 7y iDFS) | 87.3% | 80.0% to 90.1% (bug: `whatIfFails` gives 70.9% to 87.3%) | 2 of 4 unique (`source-does-not-apply`, `unknown-direction`) | `hrpos-monarche-nac-exploratory-early-cut` on `hrpos-abemaciclib-idfs-residual-after-nac` |

*(Note: Live graph execution confirmed that 3 of 4 live compositions are `contested`, including `her2-tdxd-effect-in-ypn0-operable` via its open source-claim defeater, and only `her2-tdm1-effect-constant-by-rcb` is `conditional`.)*

### Seven Pre-UI Defects That Must Be Resolved First

1. **Shared-assumption three-way contradiction on HR-positive (`hrpos-input-cdk46-after-olaparib-gbrca`):**
   - `olaparib-and-cdk46-effects-add` (`kind: "modifier-independence"`, `failsTo: "smaller-effect"`) sits in `via` on **both** `olympia-idfs-hr-neoadjuvant-2026` and `monarche-idfs-hr-nac-2022`.
   - `composeEstimate().scenarios` evaluates one component at a time and emits `[81.1, 87.3]` and `[80.0, 87.3]`.
   - `composeEstimate(..., { failed: [ref] })` (called by `whatIfFails`) applies the failed ref to **both** modifiers at once (`transferability.ts:597-600`) and emits `centralRange: [70.9, 87.3]`, setting both drugs to HR = 1 simultaneously.
   - The `derivation` text says `"between single-agent addition (80.0% to 81.1%) and 87.3%"`.
   - **Fix:** Give `modifier-independence` explicit failure semantics in `composition-core.ts` (when independence fails between two active treatment modifiers, the lower bound is the best single-agent addition rather than neither drug working, or attach `olaparib-and-cdk46-effects-add` to the incremental modifier only) so `scenarios[]`, `{ failed }`, and `derivation` agree identically.
2. **Misleading `"95% CI"` labels and a rounding typo in live `derivation` strings:**
   - Both HER2 compositions (`src/data/reasoning/her2-residual/compositions.ts:116,152`) label the carried hazard-ratio interval as `"95% CI"`. Because baseline uncertainty is held fixed, the composed interval does not have 95% statistical coverage.
   - `her2-tdm1-effect-constant-by-rcb` prints `60.7%`, whereas `100 x 0.47^0.66 = 60.755...`, which rounds to `60.8%`.
   - **Fix:** Correct both derivations and add a corpus-rule test forbidding `"95% CI"` on composed figures and checking every printed number against `composeEstimate`.
3. **Silent scenario dropping in `packages/convex-mirror/src/explorer-sync.ts:645`:**
   - The mirror currently skips any scenario without a numeric `.value` (silently erasing `smaller-effect`, `unknown-direction`, and `source-does-not-apply` rows) and labels interval rows `"95% CI bound"`.
   - **Fix:** Do not reuse that contract; update `explorer-sync.ts` alongside `composition-export.ts` so value-less scenarios are preserved everywhere.
4. **Silent `cardMeta` misbucketing in `src/lib/reasoning/decision-compiler.ts:168-176`:**
   - `cardMeta` counts `inputStanding(i).verdict` into `traceable`, `contested`, `judgment`, or catch-all `unsourced`. Any valid `conditional` composition wired to a card would currently be miscounted as `unsourced`.
   - **Fix:** Add a dedicated `composed` (or `conditional`) count bucket in `CardEvidenceMeta.inputs` and keep composed figures distinct from traced direct figures.
5. **`whatIfResolved(..., { assumptions: true })` `unblocksInputs` over-scoping:**
   - Live query on `tnbc-residual-adjuvant-decision` showed `olaparib-effect-carries-over-after-io/assumption/ratio-holds-after-io` listing `unblocksInputs: ["capecitabine-rcb2-efs-36m-composed"]`, even though olaparib's assumption is not referenced by capecitabine's composition.
   - **Fix:** Audit and fix `unblocksInputs` attribution in `src/lib/reasoning/reasoner.ts` before exposing `unblocksInputs` in the Workbench resolution queue.
6. **`lineage-export.ts` drops typed assumption nodes:**
   - `src/lib/reasoning/lineage.ts:91,536` already emits typed `kind: "assumption"` nodes under claims, but `src/lib/reasoning/lineage-export.ts:171-195` ignores them and exports only the legacy `assumption?: string`.
   - **Fix:** Extend `ApiLineageClaim` with optional `assumptions?: ApiLineageAssumption[]`, collect `kind: "assumption"` children, and include warrants and `untestedPer` absence claims in bundle closure.
7. **`est.range` is not a lower/upper bound:**
   - `transferability.ts:615` computes `est.range` across only the scenarios that yield a number. On TNBC, 3 of 5 assumptions produce no figure and are excluded from `75.7% to 89.7%`. Presenting `75.7% to 89.7%` as "the range" implies 75.7% is a floor, which is false.
   - **Fix:** Never present `est.range` as a closed patient-facing bound; always report the count of assumptions that yield no calculable figure beside any figure-bearing span.

---

## 3. Clinical Communication and Epistemic Safety Specification

### 3.1 Protecting the 2 a.m. Reader

A frightened patient or caregiver seeing `"85.1% (75.7% to 89.7%)"` makes three predictable errors:
- reads `85.1%` as "my personal chance";
- reads `75.7% to 89.7%` as a clinical trial's margin of error (with 75.7% as a guaranteed floor);
- reads `14.9%` as "my chance of dying" (even though none of the four live endpoints is overall survival, and none of the clocks starts today).

All patient-facing surfaces must therefore obey eight non-negotiable epistemic rules:

1. **Never call it an estimate, prediction, chance, odds, or range.** Call it **"a calculated figure"**. Its status chip reads **`Calculated, not measured`**.
2. **A contested composition has no headline number.** Show the fallback and central branches at equal visual weight, same font size, with the fallback first in source order. Promoting the central figure over a contested assumption is cheerful editorialising (`docs/TONE.md`, failure 4).
3. **A conditional composition may show the central figure only inside an `"If..."` row**, beside the measured baseline, at the same type size.
4. **Measured before calculated, always.** The reader meets each trial's directly measured result (tagged `Measured`) before any calculated figure.
5. **Every calculated figure carries three anchors in the same sentence:** its condition (`"If..."`), its endpoint in plain words (for example, `"with no event"`, defining what an event is), and its clock origin (for example, `"three years after joining the trial, before treatment ahead of surgery"`).
6. **Whole numbers in the patient layer; exact decimals in "Show the working".** `"About 85 in 100"` removes the false precision of `85.1%` while `compositionStanding` already recognises `toFixed(0)` forms as sourced. Rounding comes from one pure function in `composition-core.ts`, never hand-typed.
7. **Maintain benefit/harm symmetry.** When a card shows a calculated benefit alongside a directly measured harm (such as hand-foot syndrome in 73.4% of people in CREATE-X), state plainly which figure was measured and which was calculated.
8. **Do not use `SurvivalDisclosure`.** Its `SURVIVAL` regex catches `"event-free survival"` and `"10-year"`, its `POSITIVE` regex (`"better"`, `"longer"`, `"improv"`) lets composed claims leak past the fold, and `survival.note` talks about medians and `"everyone diagnosed"`, neither of which applies here. Build a dedicated `CompositionGuard` with its own translated keys.

### 3.2 Plain-Language UK English Copy Specification

All copy follows `docs/HOUSE-STYLE.md` and `docs/TONE.md`: UK spelling (`randomised`, `tumour`, `centre`, `favour`), no em or en dashes, `"to"` for spans, no fatalistic or cheerful adjectives, and no foreclosing endings.

**Words prohibited in the patient layer** (enforced by automated tests):  
`fails`, `failure`, `falls back`, `collapses`, `best case`, `worst case`, `at least`, `at most`, `your chance`, `your odds`, `your risk`, `your prognosis`, `predict`, `forecast`, `expected to`, `proven`, `confirmed`, `validated`, `unchallenged`, `sadly`, `unfortunately`, `fortunately`, `promising`, `reassuring`, `encouraging`, and `only` / `just` / `as low as` / `up to` before a digit.

#### Fixed Microcopy (`src/lib/i18n/ui.ts`, all 9 languages)

| Key | English (UK) Copy |
| --- | --- |
| `composed.chip` | `Calculated, not measured` |
| `composed.title` | `What was measured, and what is assumed` |
| `composed.note` | `No trial measured the figures below. They are calculated by combining results from different trials, and they stand as far as the assumptions listed with them stand. They describe groups of people in those trials. Your team can say how far they fit you.` |
| `composed.show` | `Show the calculated figures ({n})` |
| `composed.thin` | `This is a statement about how much has been studied, not about how any one person will do.` |
| `composed.harms` | `The side-effect figures on this card were measured in {trial}. The benefit figure for your situation was calculated.` |
| `composed.working` | `Show the working` |
| `composed.scopeBanner` | `Worked example for {estimandPopulation}. If your pathology or treatment history differs, this starting figure does not describe your group.` |

#### Translating `failsTo`

| `failsTo` Value | Assumption Row Ending | Outcome Copy When Toggled |
| --- | --- | --- |
| `no-effect` (placebo / no-treatment comparator) | `If this is wrong, {treatment} adds nothing here.` | `About {fallback} in 100, the same as without {treatment}.` |
| `no-effect` (active comparator, e.g. T-DM1) | `If this is wrong, {treatment} does no better than {comparator} here.` | `About {fallback} in 100, the same as with {comparator}.` |
| `smaller-effect` | `If this is wrong, {treatment} helps less here than it did in {trial}.` | `Somewhere from {lo} to {hi} in 100. The calculation cannot place it more closely, so ask your team where they would place it for you.` |
| `unknown-direction` | `If this is wrong, the effect here could be larger or smaller than in {trial}.` | `No figure can be calculated for this case. {composed.thin} {nextQuestion}` |
| `source-does-not-apply` (baseline) | `If this is wrong, the starting figure from {trial} does not describe people in your situation.` | `None of the calculated figures would stand. What {trials} measured is unchanged. {nextQuestion}` |
| Unknown / future value | *(fall back to `unknown-direction`)* | *(same cautious text, never a figure)* |

#### Translating `AssumptionStatus`

Never render `"Unchallenged"`, `"Accepted"`, or a green tick: to a patient, `"unchallenged"` reads as `"confirmed"`.

| `AssumptionStatus` | Chip | Plain-Language Explanation |
| --- | --- | --- |
| `contested` | `Open question` (amber) | `A stated doubt about this assumption has not been answered yet: {defeaterPlain}.` |
| `qualified` | `Stands with a caveat` (neutral) | `A doubt about this assumption has been looked at and partly answered. What remains: {defeaterPlain}.` |
| `unchallenged` (with `untestedPer`) | `Assumed, not tested` (neutral) | `No trial has tested this. Nothing in OnCo's record argues against it, which is not the same as evidence for it. {nextQuestion}` |
| `unchallenged` (without `untestedPer`) | `Assumed` (neutral) | `Nothing in OnCo's record argues against this. It has not been checked directly. {nextQuestion}` |
| Unknown value | `Stands with a caveat` (neutral) | *(never defaults to unchallenged)* |

#### Translating `compositionStanding`

The internal token `"assumption-failed"` from `whatIfFails` must never reach a patient.

| Standing Route | Chip | Opening Frame |
| --- | --- | --- |
| `conditional` | `Calculated, rests on {n} assumptions` | `This figure stands if all {n} assumptions under it stand. None has an unanswered doubt against it in OnCo's record, and none has been tested directly, so the questions below are worth taking to your team.` |
| `contested` (assumption route) | `Calculated, with an open question` | `One of the {n} assumptions under these figures has an unanswered doubt, so two figures are shown side by side. No trial has yet shown which is closer.` |
| `contested` (source-claim route) | `Calculated from a result with an open caveat` | `One of the trial results used here carries a caveat nobody has answered: {defeaterPlain}.` |
| `composition-invalid` / `unsourced-value` | *(no calculated block)* | Render the directly measured rows only; never invent a fallback figure. |

### 3.3 Structural Rule: No Absence Without a Next Step (`TONE.md` Rule 1)

Every no-figure outcome, every `"no trial has tested"` line, and every `Open question` chip carries a required non-empty `next` field in its TypeScript schema (either a tailored question for the oncologist or a running trial pulled directly from `CardEvidenceMeta.trials` / `untestedPer`, never hard-coded).

| Assumption `kind` | Patient Question Template |
| --- | --- |
| `effect-homogeneity` (treatment era) | `No trial has tested {treatment} after {bridge}. How do you weigh it for me?` |
| `effect-homogeneity` (subgroup) | `Did {trial} report results for people with {stratum}, and do they differ from the overall result?` |
| `baseline-exchangeability` | `How do I differ from the people in {trial}? Does your centre or a national audit have figures for people treated as I was?` |
| `endpoint-equivalence` | `This figure counts {endpoint}. What is known about overall survival with {treatment}?` |
| `clock-shift` | `These figures count from {origin}. I am at {point}. How does that change how you read them?` |
| `modifier-independence` | `Has anyone been given both {A} and {B}? In what order would you give them, and what would you watch for?` |
| Source-claim defeater | `The {trial} result used here carries a caveat: {caveatPlain}. How much weight do you put on it?` |
| Any contested card | `Was this question raised when my case was discussed at the multidisciplinary team meeting?` |

Because live `Assumption.statement` fields contain specialist terminology (`ITT`, `ypN0`, `H+T/FEC`, `proportional hazards`), add an optional `plain?: string` field to `AssumptionSchema` (with a corpus ratchet that can only go down for patient-surfaced compositions) so patient cards always speak plain English while `/reasoning/` preserves the full clinical wording.

### 3.4 Worked Patient Examples (Live Corpus)

#### Example A: TNBC, Capecitabine After Pembrolizumab (`contested`, assumption route)

- **Chip:** `Calculated, with an open question`
- **Scope banner (if `rcb23` remains merged):** `Worked example for moderate residual cancer (RCB-II) after pembrolizumab and chemotherapy. If your pathology report says extensive residual cancer (RCB-III), the starting figure of 75.7% does not describe your group.`
- **Measured rows (above the fold):**
  - **Measured, KEYNOTE-522:** `Among people with RCB-II after pembrolizumab and chemotherapy, 75.7% had no event three years after joining the trial. An event is the cancer returning or progressing, a second cancer, or death. The count starts before the treatment given ahead of surgery.`
  - **Measured, CREATE-X (before pembrolizumab was in use):** `Capecitabine lowered the rate of recurrence, second cancer or death in triple-negative disease (hazard ratio 0.58, 95% CI 0.39 to 0.87). Hand-foot syndrome occurred in 73.4% of people given it.`
- **What has to be assumed:** `Five things, to put those two results together. One is an open question: that capecitabine works after pembrolizumab as it did before pembrolizumab existed. The effect could be smaller, the same or larger, and nothing in OnCo's record decides which.`
- **Folded calculated block (`Show the calculated figures (2)`):**
  - Guard (`composed.note`), followed by equal-weight rows (fallback first):
  - `If capecitabine adds nothing after pembrolizumab: about 76 in 100 with no event at three years, the same as without it.`
  - `If capecitabine works after pembrolizumab as it did in CREATE-X: about 85 in 100 (79 to 90 across CREATE-X's own margin of error).`
  - Unquantifiable note: `The answer may lie between these, or outside them. Three of the other assumptions cannot be turned into a figure if they are wrong: that KEYNOTE-522's group describes you, that the effect is the same within RCB-II, and that it is the same counted from the start of the trial. This is a statement about how much has been studied, not about how any one person will do.`
  - Symmetry note (`composed.harms`), followed by tailored questions and running trial link (`PLANET / NCT07486687` via graph).

#### Example B: HER2-Positive, T-DM1 in RCB-II (`conditional`, exercises all four `failsTo` modes)

- **Chip:** `Calculated, rests on 4 assumptions`
- **Measured rows:** Symmans 10-year relapse-free survival in RCB-II after chemotherapy and trastuzumab (`47%`, counted from diagnosis) + KATHERINE final hazard ratio (`0.54`, `95% CI 0.44 to 0.66`, T-DM1 vs trastuzumab).
- **Calculated row:** `If all four assumptions stand: about 67 in 100 free of relapse at ten years (61 to 72 across KATHERINE's own margin of error).`
- **Single-assumption toggles:**
  - Baseline wrong (`source-does-not-apply`): `None of the calculated figures would stand. What KATHERINE measured is unchanged. Ask whether a more recent figure exists for RCB-II.`
  - Effect homogeneity wrong (`no-effect`, active comparator): `T-DM1 does no better than trastuzumab here: about 47 in 100, the same as with trastuzumab.`
  - Endpoint equivalence wrong (`smaller-effect`): `Somewhere from 47 to 67 in 100. Ask your team where they would place it for you.`
  - Clock shift wrong (`unknown-direction`): `No figure can be calculated for this case. This is a statement about how much has been studied, not about how any one person will do.`

*(Scope recommendation for v1: surface **TNBC** and **HER2 T-DM1** only after Phase 0 fixes. Hold **HER2 T-DXd** from patient cards because it extrapolates outside DESTINY-Breast05 eligibility and carries an open survival-limit defeater; hold **HR-positive** from patient cards until its shared-assumption bug is resolved and reviewed.)*

---

## 4. Visual Semantics and Interaction Layouts

### 4.1 Mark and Colour Grammar (Zero-Dependency CSS / Inline SVG)

No charting library is needed or justified. Render a crisp CSS track or tiny inline SVG paired with an accessible HTML table / row list (`every mark has a text row`).

| Epistemic Object | Visual Mark | Label & Semantics |
| --- | --- | --- |
| Directly measured baseline rate | Solid filled circle (`●`) | `Measured` (neutral ink) |
| Calculated central figure | Hollow dashed ring (`◌`) | `Calculated (if assumptions stand)` (accent outline) |
| Carried source trial CI | Thin solid horizontal whisker through ring (`─◌─`) | `{trial}'s margin of error` (never `"95% CI"` of the calculated figure) |
| Assumption wrong -> fixed figure (`no-effect`) | Separate hollow ring (`○`) on its own row joined by a dotted drop line | `If wrong -> about {v} in 100` |
| Assumption wrong -> bounded (`smaller-effect`) | Diagonal hatched band (`▒▒▒▒`) with **no point inside** | `Somewhere from {lo} to {hi} in 100` |
| Assumption wrong -> no figure (`unknown-direction` / `source-does-not-apply`) | **Text row beneath the axis; zero marks on the scale** | `No figure can be calculated` + `composed.thin` + next question |

- **Axis rules:** Strictly `0` to `100` for `survival` and `risk` measures so an 8-point shift never looks like a cliff.
- **Colour discipline:** Neutral ink for measured, accent outline for calculated, **amber only** for the `Open question` chip (matching existing `open caveat` chips). **Never rose** (reserved site-wide for "ring emergency services now"). **Never emerald** (reserved for high GRADE certainty).
- **Explicit anti-patterns refused:** hero big numbers, gauges/pies, density gradients (imply a probability distribution), continuous sliders (imply a tunable dose), `±`, `"best case"` / `"worst case"`, placing no-figure outcomes at `0`, or drawing one closed bar spanning `75.7` to `89.7`.

### 4.2 Surface 1: Compiled Decision Tools (`/tools/...`)

#### Desktop Layout (Inside `ResultCard`, between "What this means" and `CardEvidenceProvenance`)

```text
+------------------------------------------------------------------------------+
| [For discussion]  Capecitabine after neoadjuvant chemotherapy + pembrolizumab |
| ... verbatim quotes + "What this means" ...                                  |
|                                                                              |
| v What was measured, and what is assumed         [Calculated, not measured]  |
| +--------------------------------------------------------------------------+ |
| | [Scope banner, if named-illustration]                                    | |
| | Worked example for RCB-II after pembrolizumab. Not for RCB-III.          | |
| |                                                                          | |
| | 1. WHAT TRIALS MEASURED                                                  | |
| |    * KEYNOTE-522 (Measured): 75.7% had no event at 3 years (RCB-II)      | |
| |    * CREATE-X (Measured, pre-IO): HR 0.58 (95% CI 0.39 to 0.87)          | |
| |                                                                          | |
| | 2. WHAT HAS TO BE ASSUMED (5 assumptions; 1 open question)               | |
| |    [Open question] Works after pembrolizumab as before IO existed        | |
| |                                                                          | |
| | 3. CALCULATED FIGURES (behind guard: "No trial measured these...")       | |
| |    0                  25                 50                 75       100 | |
| |    |------------------+------------------+------------------+----------| | |
| |    Measured (KEYNOTE-522)                                   ● 75.7%      | |
| |    If capecitabine adds nothing after IO                    ○ ~76 in 100 | |
| |    If CREATE-X effect holds after IO                         ─◌─ ~85     | |
| |      (CREATE-X margin of error: 79 to 90 in 100)                         | |
| |                                                                          | |
| |    Test one assumption at a time ("What if this one is wrong?"):         | |
| |    (o) All assumptions stand (two branches shown; 1 open question)       | |
| |    ( ) Capecitabine adds nothing after pembrolizumab   -> ~76 in 100     | |
| |    ( ) Effect is smaller on event-free survival        -> ▒ 76 to 85     | |
| |    ( ) Effect differs within RCB-II                    -> No figure      | |
| |    ( ) KEYNOTE-522 starting group does not fit you     -> No figure      | |
| |    ( ) Clock starting at randomisation changes effect  -> No figure      | |
| |                                                                          | |
| |    [Outcome callout, aria-live="polite"]                                 | |
| |    No figure can be calculated if the effect differs within RCB-II.      | |
| |    This is a statement about how much has been studied...                | |
| |    Next: Ask whether CREATE-X reported results by residual burden.       | |
| |                                                                          | |
| |    Side effects: Measured in CREATE-X (73.4% hand-foot syndrome).        | |
| |    > Show the working (formula, 85.1%, PMIDs, link to /reasoning/)       | |
| +--------------------------------------------------------------------------+ |
| > Evidence standing & sources  [Certainty: Very low] [1 open caveat]         |
+------------------------------------------------------------------------------+
```

#### Mobile Ergonomics (390 x 844 px, `docs/MOBILE.md`)

On phones (`< lg`), `DecisionToolView` uses `sticky-preview`, capping the result pane at `max-h-[40vh]` with internal scroll. Expanding a full assumption table inside that 40vh pane would create an unusable nested scroll trap. Therefore:

- Inside `ResultCard` on `< lg`, show only a **single-line non-numeric trigger button** (`"What was measured, and what is assumed · Calculated, not measured"`).
- Tapping the trigger opens a **full-height accessible sheet/modal (`role="dialog"`)** above the page (mirroring `LineageDrawer` focus management and Escape handling) where the 0 to 100 strip and single-assumption radio switches have full viewport height and zero horizontal overflow (`<= 390 px`, `min-w-0` on all flex/grid children).
- In the static server-rendered `#statements` section below the tool, render a clean `<details>` with the complete measured rows, assumptions, and all scenario text so **no-JS readers and printed appointment sheets** receive 100% of the content.

### 4.3 Surface 2: Clinical Reasoning Workbench (`/reasoning/`)

For clinicians, editors, and tumour boards, `DecisionView` (`src/components/ReasoningWorkbench.tsx:357-398`) gains four coordinated capabilities fetched lazily on demand from static JSON:

```text
+------------------------------------------------------------------------------+
| DECISION: tnbc-residual-adjuvant-decision                                    |
| [Profile Filter Panel]   (Note: graph deltas below are at decision situation)|
|                                                                              |
| v Counterfactual & Sensitivity Explorer (1 composed input, 7 assumptions)    |
| +------------------------------------+-------------------------------------+ |
| | A. COMPOSED INPUT INSPECTOR        | B. WHAT IF AN ASSUMPTION FAILS?     | |
| | capecitabine-rcb2-efs-36m-composed | (Graph-level whatIfFails, build-time)| |
| | Standing: Contested (1 open doubt) |                                     | |
| |                                    | Scope: Evaluated at decision        | |
| | Toggle assumptions to fail (multi):| situation (not modified profile).   | |
| | [x] ratio-holds-after-io (Open)    |                                     | |
| | [ ] ratio-holds-in-rcb2            | Selected: ratio-holds-after-io      | |
| | [ ] ratio-reads-as-efs             |  * Claims moved: 0 tier changes     | |
| | [ ] rcb2-rate-stands-for-patient   |  * Options moved:                   | |
| | [ ] ratio-holds-from-randomization |    opt-tnbc-adjuvant-capecitabine:  | |
| |                                    |    strongestFor: low -> untested    | |
| | Modifier CI bound selector:        |  * Composed inputs moved:           | |
| | CREATE-X HR: ( ) 0.39 (o) 0.58 ( ) 0.87   85.1% -> 75.7% (no-effect)     | |
| |                                    |  * Ranking changed: No              | |
| | Live numerical output (pure JS):   |                                     | |
| | 75.7% (exact: 75.70%) [0..100 bar] | (When >=2 boxes ticked: numerical   | |
| | [Reset] [Copy scenario link]       |  result is combined live; combined  | |
| | [Trace assumption in lineage ->]   |  graph regrading is not computed.)  | |
| +------------------------------------+-------------------------------------+ |
|                                                                              |
| OPEN QUESTIONS IN THIS DECISION                                              |
| [x] Include contested assumptions (`whatIfResolved({ assumptions: true })`)  |
| 1. [Contested assumption] capecitabine-effect-carries-over-after-io/...      |
|    Moves 1 option, 2 claims, 1 composed input · [Inspect] [Trace lineage]    |
| 2. [Ongoing trial] NCT07486687 (PLANET) ...                                  |
+------------------------------------------------------------------------------+
```

**D. Typed Assumption Nodes in `LineageDrawer.tsx`:**
Under every claim in `ClaimChain` (`src/components/LineageDrawer.tsx:172`), replace the single legacy `Assumed: ...` line with a structured list of typed assumption cards (preserving the legacy fallback when `assumptions` is absent):
- Kind badge (`effect-homogeneity`, etc.), status badge (`Contested` / `Qualified` / `Unchallenged`; Workbench uses technical terms), `bridges` dimensions, `carries` scale, `failsTo` mode.
- Clickable premise links (`from`), warrant links (`warrant`), `untestedPer` absence claim link, and defeaters specifically targeting that assumption.

---

## 5. Frontend Architecture, Static Export, and Page-Weight Budget

### 5.1 Module Separation and Client-Bundle Guardrails

`next.config.ts` compiles a static export (`output: "export"`, `trailingSlash: true`). Two automated tests enforce strict client-bundle boundaries:
- `src/lib/client-bundle.test.ts` forbids any `"use client"` component from statically reaching `src/lib/graph.ts`, `src/data/reasoning/index.ts`, `argument.ts`, `reasoner.ts`, `statements.ts`, `eval.ts`, `api-export.ts`, or any data file `> 200 KiB`.
- `src/lib/reasoning/decision-compiler.test.ts:1174` forbids `DecisionToolView`, `CardEvidenceProvenance`, and `decision-tool-core` from importing runtime modules under `src/lib/reasoning/`.
- `src/app/layout-imports.test.ts:87` caps root client-reachable source at `480 KiB` and individual modules at `64 KiB` (so `src/lib/i18n/all.ts` must never be imported at runtime).

To satisfy every boundary cleanly with zero duplicated math:

| Module | Runtime | Responsibility |
| --- | --- | --- |
| `src/lib/composition-core.ts` | Shared (zero imports) | Serializable DTO types, `Quantity` & `ScenarioResult`, pure numerical evaluator (`evaluateComposition`), display rounding helpers (`formatPatientPercent`, `formatExactPercent`). Called by **both** `transferability.ts` (server) and `CompositionExplorer.tsx` (browser). |
| `src/lib/composed-copy.ts` | Shared (imports `composition-core` only) | Pure template builders for `failsTo`, `AssumptionStatus`, `compositionStanding`, and `TransferKind` questions so `tone.test.ts` and `corpus-rules.test.ts` can audit every live scenario without DOM rendering. |
| `src/lib/reasoning/composition-export.ts` | Server / build only | Validates composed inputs via `composeEstimate` and `compositionStanding`, resolves PMIDs / plain text / defeaters, builds `ClientComposition` DTOs, and verifies explicit `CompositionBinding` entries. |
| `src/lib/reasoning/counterfactual-export.ts` | Server / build only | Runs `whatIfFails` per unique canonical assumption key (`<claim>/assumption/<id>`) and `whatIfResolved(..., { assumptions: true })` per decision model, emitting sparse `ClientCounterfactual` JSON. |
| `src/components/CompositionSummary.tsx` | Server-compatible | Zero-JS static `<details>` rendering of measured rows, assumptions, and all scenario text inside `/tools/[id]/#statements`. |
| `src/components/CompositionExplorer.tsx` | Lazy client (`dynamic()`) | Shared interactive range strip + scenario controls (single-assumption radio mode for `/tools/`, multi-assumption + CI bound mode for `/reasoning/`). |
| `src/components/CounterfactualInspector.tsx` | Lazy client (`dynamic()`) | Workbench-only panel for `whatIfFails` graph deltas, opt-in assumption resolution toggle, and `LineageDrawer` deep links. |

### 5.2 Core Serialized Contracts

```ts
export type Quantity = {
  measure: "survival" | "risk" | "difference" | "ratio" | "rmst";
  unit: "percent" | "percentage-points" | "ratio" | "months";
  /** Locked [0, 100] for survival/risk; symmetric/log for ratio/difference. */
  domain?: [number, number];
  nullValue?: number;
};

export type ScenarioResult =
  | { kind: "point"; value: number }
  | { kind: "range"; min: number; max: number }
  | { kind: "unknown"; reason: string }
  | { kind: "invalid"; reasons: string[] };

export type ClientAssumption = {
  /** Canonical `<claim>/assumption/<id>` (bare ids collide across claims, e.g. ratio-holds-after-io). */
  key: string;
  kind: string;
  statement: string;
  /** Optional plain-language wording for patient tools. */
  plain?: string;
  status: "contested" | "qualified" | "unchallenged";
  failsTo: "no-effect" | "smaller-effect" | "source-does-not-apply" | "unknown-direction";
  untestedPer?: string;
  /** Non-empty actionable follow-up question or running trial (enforces TONE Rule 1). */
  next: string;
};

export type ClientComponent = {
  claim: string;
  result: string;
  trialLabel: string;
  pmid?: string;
  /** Indices into `ClientComposition.assumptions` (deduplicated). */
  via: number[];
};

export type PHProgram = {
  operator: "proportional-hazards";
  baseline: ClientComponent & { group: string; percent: number };
  modifiers: Array<ClientComponent & {
    role: "treatment-effect" | "prognostic-factor";
    comparatorKind: "placebo" | "observation" | "active" | "none";
    comparatorLabel?: string;
    estimate: number;
    lower?: number;
    upper?: number;
  }>;
};

export type CompositionProgram = PHProgram; // Extended to a discriminated union in 10x #2

export type ClientComposition = {
  v: 1;
  graphSha256: string;
  id: string;
  holder: string;
  estimand: {
    population: string;
    endpoint: string;
    endpointPlain: string;
    timeOrigin: string;
    landmark: { value: number; unit: "months" | "years" };
  };
  quantity: Quantity;
  standing: "conditional" | "contested";
  contestedRoute?: "assumption" | "source-claim" | "both";
  caveats: Array<{ id: string; statement: string; plain?: string }>;
  harmsNote?: { trial: string; text: string };
  assumptions: ClientAssumption[];
  central: ScenarioResult;
  noFigureCount: number;
  program: CompositionProgram;
};

/** Explicit, reviewed binding in compiled-tool config (never inferred from `use` or shared drugs). */
export type CompositionBinding = {
  inputId: string;
  modelId: string;
  cardId: string;
  placement: "matched-estimand" | "named-illustration";
  scopeNote?: string;
};
```

### 5.3 Hybrid Numerical vs Graph Evaluation

- **Why hybrid over a full precomputed scenario table:** For `A` assumptions and `M` modifiers with 3 CI states (`lower`, `central`, `upper`), a full table has up to `2^A x 3^M` rows (already 96 to 144 rows today; 331,776 rows at `A=12, M=4`). By contrast, a pure proportional-hazards evaluator in `composition-core.ts` was prototyped by Astra 6.3 at **758 bytes raw / 445 bytes gzip**.
- **Graph-level `whatIfFails` stays build-time only:** Removing an assumption from the argument graph drops premises, cascades to dependent assumptions, removes targeted defeaters, and re-runs GRADE and `compareOptions`. The browser never approximates multi-failure graph deltas. In `/reasoning/`, single-assumption failures show exact build-time `whatIfFails` deltas; when a user checks 2 or more assumptions simultaneously, the Workbench computes their combined numerical scenario live and explicitly states that combined graph-standing regrading is not evaluated.
- **Profile scope honesty:** Because `ApiDecision` and `whatIfFails` are evaluated at `evaluatedAt: "decision-situation"`, whenever a Workbench user filters by a custom patient profile, the `whatIfFails` panel displays a clear scope badge (`"Evidence standing changes are computed at the decision's overall situation, not your custom profile"`).

### 5.4 Static API Exports

Add two additive static JSON endpoints built by `scripts/build-reasoning-api.ts` (keeping `claims.json` untouched to stay under `api-export.test.ts`'s `560 B/claim` ceiling and `logic` untouched to stay under `decision-compiler.test.ts`'s `8,192 B` ceiling):

- `/api/v1/reasoning/compositions/<inputId>.json` (~3.0 to 4.6 KiB raw, **~1.3 to 1.5 KiB gzip**)
- `/api/v1/reasoning/counterfactuals/<decisionId>.json` (sparse changed-only deltas + opt-in assumption resolutions; **~4.7 to 7.6 KiB raw, ~1.5 to 2.0 KiB gzip** across the 3 pilot models)
- Existing `/api/v1/reasoning/lineage/decisions/<id>.json` and `slices/<slice>.json` gain optional `assumptions?: ApiLineageAssumption[]` on claims that declare typed assumptions.

Every exported JSON carries `v: 1` and `graphSha256` so stale bundles fail closed.

### 5.5 Measured Serialization and Page-Weight Budget

Astra 6.3 measured both live public HTTP weights and exact local in-memory projections for the three pilot slices:

- **Ratchet gap discovered:** Neither `/tools/`, `/tools/<id>/`, nor `/reasoning/` is currently recorded in `src/data/page-weight.json` or `scripts/page-weight.ts`'s default 15 routes. Live `onco.cc` serves `/tools/tnbc-after-chemotherapy/` at `187,505 B` total (`95,021 B` markup, `92,484 B` script payload), but lacks this branch's newer evidence bars and proof links; `/reasoning/` and the HER2/HR+ tools are not yet live on production.
- **Local DTO measurements (exact JSON bytes):**

| Pilot Tool / Model | Existing `ClientTool` | Existing `CardEvidenceMeta` | Composition DTO (raw / gzip) | Sparse `whatIfFails` + Compositions (raw / gzip) |
| --- | --- | --- | --- | --- |
| TNBC (`tnbc-after-chemotherapy`) | 30,014 B | 22,300 B | 3,290 B / 1,323 B | 7,619 B / 2,014 B |
| HER2 (`her2-residual-adjuvant-decision`) | 11,768 B | 15,308 B | 4,550 B / 1,512 B | 6,940 B / 1,738 B |
| HR-positive (`hr-positive-cdk46-adjuvant-decision`) | 14,480 B | 15,122 B | 3,026 B / 1,289 B | 4,718 B / 1,459 B |

- **Engineering Delivery Targets (strict, no ceiling raises):**
  - **Unrelated tools (no composed bindings):** **0 bytes** added to HTML, Flight payload, or JS.
  - **Eligible pilot tool (initial load):** `<= 1.0 KiB` markup + `<= 1.5 KiB` inline Flight payload (trigger metadata + static `#statements` summary) + `< 1 KiB` gzip initial JS; full `ClientComposition` JSON (`1.3 to 1.5 KiB` gzip) and `CompositionExplorer` chunk (`< 6 KiB` gzip) load lazily on click via `dynamic()`.
  - **`/reasoning/` initial load:** ~0 bytes added to SSR HTML/Flight; `counterfactuals/<id>.json` (`1.5 to 2.0 KiB` gzip) and `CounterfactualInspector` load only when a user opens the Counterfactual disclosure on a selected decision.
  - **Ratchet addition:** Record fixed-basis ceilings for `/tools/`, the pilot `/tools/<id>/` routes, and `/reasoning/` in `src/data/page-weight.json` from a matched baseline export before merging.

### 5.6 URL State, Accessibility, and i18n

- **Shareable URL parameters:** Add namespaced query parameters `cf=<inputId>`, repeated `cfFail=<assumptionKey>`, and repeated `cfBound=<resultId:lower|central|upper>`, validated against the loaded DTO, canonicalised, and written via `history.replaceState` without disturbing existing tool answers or Workbench deep links. Keep the Workbench's personal patient profile out of shared links (explicit "Copy scenario link" button; never imply query strings are private).
- **Accessibility & RTL:** Native `<input type="radio">` (patient tools) and `<input type="checkbox">` (Workbench); one concise `aria-live="polite"` outcome announcer; logical CSS spacing (`ps-`, `pe-`, `ms-`, `border-s`); visible focus rings; `prefers-reduced-motion` honoured; no numerical strip rendered when result is `unknown`.
- **i18n:** Add all `composed.*` chrome, guard, chip, and status keys to `src/lib/i18n/ui.ts` across all 9 languages (`en`, `es`, `zh`, `pt`, `hi`, `fr`, `de`, `ja`, `ar`), loaded via `dict-store.ts` (`T` / `useLangDicts`). Evidence quotes and claim bodies remain English, consistent with the rest of OnCo.

---

## 6. Future-Proofing for 10x #2 (Composition Algebra)

Today `CompositionSchema` restricts `operator` to `"proportional-hazards"`. When 10x #2 introduces indirect treatment comparisons (`bucher-indirect`), non-proportional hazards (piecewise hazards, restricted mean survival time / RMST), or additive risk differences, **neither `CompositionExplorer.tsx` nor the patient card layout should require a rewrite**:

1. **Discriminated-union `CompositionProgram`:** Evolve `program` in `composition-core.ts` to:
   ```ts
   type CompositionProgram =
     | PHProgram
     | BucherIndirectProgram
     | PiecewiseHazardProgram
     | RestrictedMeanProgram
     | RiskDifferenceProgram
     | PrecomputedScenarioProgram; // for high-dimensional / covariance-dependent models
   ```
2. **Operator-agnostic `ScenarioView`:** Every operator's evaluator returns `{ quantity: Quantity, result: ScenarioResult, warnings: string[] }`. The strip renderer reads `quantity.measure`, `quantity.unit`, `quantity.domain`, and `quantity.nullValue`:
   - `survival` / `risk`: locked `0 to 100` linear axis.
   - `ratio` (`bucher-indirect` HR): log-scaled axis with explicit vertical reference line at `nullValue: 1` (`"No difference"`).
   - `difference`: linear axis centred on `nullValue: 0`.
   - `rmst`: linear axis in months from `0` to the restriction horizon `tau`.
   - **Unknown operator or unknown scenario kind:** Fail closed to cautious plain text with no visual strip.
3. **Clinical guardrails for 10x #2 (Fable 5.2):**
   - **Non-PH:** Print figures only at supported landmarks. Never interpolate or draw a smooth/stepped survival curve for a calculated figure, because a curve visually reads as a measured Kaplan-Meier plot.
   - **Bucher indirect comparisons:** Always state the indirect chain in words (`"compared indirectly through {shared comparator}"`) and keep `IncomparableNotice` (`"Not compared head to head"`) visible above it. An indirect calculation must never displace or soften the absence of a head-to-head trial.

---

## 7. Verification, Tone Gates, and Phased Rollout Plan

### 7.1 Automated Test Additions

All broad test suites, `typecheck`, and `validate` run on Modal (`onco-modal-runner`), never broadly on the local Mac.

1. **Engine & parity tests (`src/lib/composition-core.test.ts`, `src/lib/reasoning/transferability.test.ts`):**
   - Differential-test `evaluateComposition` against `composeEstimate` across every subset of `failed` refs for all 4 live compositions (plus simultaneous CI + failure combinations, missing CIs, conflicting failure modes, and invalid inputs).
   - Verify `cardMeta` counts `conditional` compositions separately from `unsourced`.
   - Verify `whatIfResolved(..., { assumptions: true })` `unblocksInputs` scoping and default-off backward compatibility (`api-export.test.ts`).
   - Verify explicit `CompositionBinding` validation (rejects gap cards, invalid IDs, and unreviewed mappings; zero leakage to unrelated tools).
2. **Epistemic & tone tests (`src/lib/tone.test.ts` & `src/lib/corpus-rules.test.ts`):**
   - Run all rendered `composed-copy.ts` output across every live scenario through existing `findingsFor` + `HOUSE_STYLE_RULES`.
   - Add word-bounded composed banned-phrase check (`best case`, `worst case`, `at least`, `at most`, `your chance/odds/risk/prognosis`, `predict/forecast`, `proven/confirmed/validated/unchallenged`, `fails/failure/falls back/collapses`, `only/just/as low as/up to` before digits, US spellings in new copy).
   - Require every no-figure outcome and status sentence to carry a non-empty `next` step.
   - Require benefit/harm symmetry (`composed.harms` rendered whenever the option has a measured safety claim).
   - Require every number in composed copy and `derivation` to match `composeEstimate` output, and ban `"95% CI"` on composed figures outside verbatim quotes.
   - Require `plain` wording on patient-surfaced assumptions to pass `TLDR_ACRONYM_DENYLIST` + clinical shorthand checks (`ITT`, `ypN0`, `NAC`).
3. **Static render & bundle tests (`renderToStaticMarkup` + `client-bundle.test.ts`):**
   - Rendered scenario count equals `est.scenarios.length` (no silent dropping).
   - No-figure rows carry no `data-value`; strip mark count equals figure-bearing scenario count.
   - Contested cards have no headline element and place fallback before central in source order.
   - Guard (`composed.note`) precedes the first calculated figure; measured rows precede calculated rows.
   - Unknown `failsTo`, status, standing, and operator values degrade to cautious text without a strip.
   - All `composed.*` i18n keys exist in all 9 languages (`src/lib/i18n/i18n.test.ts`).

### 7.2 Phased Rollout

- **Phase 0 (Data and Engine Prerequisites: mostly `data` / `lib`, no visible UI yet):**
  - Fix the HR-positive `modifier-independence` 3-way discrepancy, HER2 `derivation` `"95% CI"` and `60.8%` rounding, `explorer-sync.ts` scenario dropping, `cardMeta` `conditional` bucket, and `whatIfResolved` `unblocksInputs` scoping.
  - Extract `src/lib/composition-core.ts` and wire `transferability.ts` to call it with full differential parity tests.
- **Phase 1 (Workbench and Static APIs: `product` PR #1):**
  - Export `/api/v1/reasoning/compositions/<id>.json`, `/api/v1/reasoning/counterfactuals/<id>.json`, and typed assumption nodes in `lineage-export.ts`.
  - Add Composed Input Inspector, `whatIfFails` panel, opt-in `whatIfResolved({ assumptions: true })` toggle in `QuestionList`, and typed assumption cards in `LineageDrawer.tsx`.
  - Ship through `scripts/propose-product-change.sh` with owner preview.
- **Phase 2 (Patient-Facing Pilot on `/tools/`: `product` PR #2):**
  - Add `composed-copy.ts`, `composed.*` keys in all 9 languages, `CompositionSummary.tsx`, and lazy `CompositionExplorer.tsx` (single-assumption radio mode + responsive mobile sheet).
  - Bind **TNBC (`tnbc-after-chemotherapy`)** and **HER2 T-DM1 (`her2-residual-adjuvant-decision`)** via explicit `CompositionBinding`s.
  - Extend `scripts/mobile-audit.ts` with pilot checks at `390 x 844` (max width `<= 392 px`) and measure exact byte deltas with `scripts/page-weight.ts` on matched baseline/candidate exports.
  - Ship through `scripts/propose-product-change.sh` with full before/after screenshot matrix for owner approval.
- **Phase 3 (Expansion & 10x #2 Integration):**
  - Re-evaluate HR-positive and HER2 T-DXd for patient surfacing after clinical review; plug 10x #2 operators (`bucher-indirect`, non-PH/RMST) into `CompositionProgram` and `Quantity`.

### 7.3 Product Approval & Screenshot Verification Plan (`docs/PRODUCT-APPROVAL.md`)

All visual verification screenshots are captured in a temporary directory **outside the repository** and attached to the PR opened by `scripts/propose-product-change.sh`:

1. **Before/After Desktop (1440 x 900):**
   - `/tools/tnbc-after-chemotherapy/` with capecitabine selected (collapsed trigger, expanded contested card, `"unknown-direction"` toggled, `"Show the working"` open).
   - `/tools/her2-residual-adjuvant-decision/` with T-DM1 selected (conditional card showing all 4 `failsTo` outcomes).
   - `/reasoning/?decision=tnbc-residual-adjuvant-decision` (Counterfactual Explorer open, `ratio-holds-after-io` toggled, opt-in assumption resolution queue enabled, `LineageDrawer` open on a typed assumption node).
2. **Before/After Mobile (390 x 844):**
   - `/tools/tnbc-after-chemotherapy/` sticky preview with compact trigger (proving zero nested scroll and `<= 390 px` width) + opened mobile sheet + `#statements` static no-JS/print view.
3. **Audit Commands on Matched Baseline vs Candidate Static Exports:**
   ```sh
   npm run audit:weight -- --base "$BASE" /tools/ /tools/tnbc-after-chemotherapy/ /tools/her2-residual-adjuvant-decision/ /tools/hr-positive-cdk46-adjuvant-decision/ /reasoning/
   npm run audit:weight -- --base "$BASE" --check
   npm run audit:mobile -- "$BASE"
   ```
4. **Independent Ship Verification:** Confirm branch, PR URL, Vercel preview 200 status, and `public/product-queue.json` entry; wait for owner merge (never set `ONCO_PRODUCT_APPROVED` unilaterally).

---

## 8. Open Decisions for the Owner Before Phase 2

1. **Contested patient cards (TNBC):** Show both branches side by side at equal weight with no headline number and fallback first (recommended), or show measured facts and words only with no calculated figures at all?
2. **Patient-layer rounding:** Use rounded whole numbers (`"about 85 in 100"`, exact `85.1%` inside `"Show the working"`, recommended to avoid false precision), or keep one decimal (`85.1%`) everywhere to match quoted trial percentages?
3. **TNBC `rcb23` question (`tnbc-after-chemotherapy.ts`):** Keep `rcb23` merged and display the TNBC composition with `placement: "named-illustration"` + a mandatory RCB-II scope banner, or split `rcb23` into separate `RCB-II` and `RCB-III` answers so the card can use strict `matched-estimand` gating?
4. **v1 patient scope:** Confirm piloting Phase 2 with **TNBC** and **HER2 T-DM1** only, keeping **HER2 T-DXd** (extrapolates outside DESTINY-Breast05 eligibility) and **HR-positive** (pending shared-assumption fix) on `/reasoning/` only for now.
