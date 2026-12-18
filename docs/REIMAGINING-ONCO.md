# Reimagining OnCo around the argument graph

> Historical record, 11 December 2026. Current reference: [OnCo architecture](ARCHITECTURE.md).

A reader should be able to trace a card back to the rule that displayed it, the claim behind it and the exact report or source wording. A new report should identify every affected card. This is the migration contract. The four index pages already read the graph at build time. The projections, source registry and complete Eval v4 checks below are migration targets.

## Four authored layers

| Layer | Author here | Derive from it |
| --- | --- | --- |
| [PaperResult](../src/lib/paper-result.ts) | One identified measurement with its publication, source passage, cohort, endpoint, time origin, analysis and uncertainty. Link later cuts with `supersedes`. | Latest comparable result, historical cuts, forest plots and trial outcomes. |
| [ArgumentGraph](../src/lib/reasoning/argument.ts) | In [each slice](../src/data/reasoning/), bind results to populations and arms. State the claim, supporting and disputing lines, premises, assumptions, limitations and dated searches for missing evidence. Record cohort overlap. | Applicability gaps, independent cohorts, open and residual doubts, GRADE-style ledger and downstream impact. |
| [DecisionModel](../src/lib/reasoning/decision.ts) + ToolProjection | Define options, situation branches, arguments, uncertainties, prerequisites and conflicts. A projection maps answers to partial situations and maps option states to ordered cards and bound numeric slots. | Eligibility, missing questions, card order and plan checks. One option can feed several cards. |
| StatementRecord | Preserve each verbatim guideline or label passage with source URL, section, version, check date and fetched-text hash. Reference it by id. | Quotations on cards and evidence lines, plus a review queue when the source changes. Retain the previous wording until reviewed. |

## Build and browser boundary

The [registry](../src/data/reasoning/index.ts) validates slices and constructs the graph with the corpus cancer hierarchy. The [reasoner](../src/lib/reasoning/reasoner.ts) computes standing, grades and supersession at build time. Render that evidence once in server components. Publish small per-record projections for other consumers. Keep answers local.

For interactive aids, pass only validated option branches and the relevant parent links to [eligibility.ts](../src/lib/reasoning/eligibility.ts). A complete match on any branch gives `applies`. Contradiction on every branch gives `ineligible`. Otherwise return `undetermined` and the missing dimensions of viable branches in schema order. Partial overlap stays open. A narrower cancer can match its parent. The module has no imports. Its dimension order and every branch and single-dimension omission are [checked against the server](../src/lib/reasoning/eligibility.test.ts).

For finite questionnaires, enumerate complete answers at build time. Encode each tuple in input order as a unique string. `compileLookupTable(answerKeys, decideFn)` maps those strings to ordered card ids. The browser can select already rendered cards with that aid’s table alone. Compare every ordered output with the reviewed baseline and record a ruling for each difference before retiring a handwritten router.

## Migration of existing surfaces

- **Evidence** shows certainty for individual claims and the reasons for downgrades. Retire the heuristic trial points score for covered claims. Label uncovered material as ungraded. A high tier says nothing about the size of a benefit.
- **Freshness** keeps date-based review alongside content checks. Compile bound trial summaries and outcomes from the latest comparable results. A number matching an older cut triggers review, since it can also appear in historical context.
- **Open questions** ranks trial-linked gaps by the options and dependent claims they touch in each model’s starting situation. Recruitment requires a dated registry record. A trial can address only part of a gap.
- **Sequencing** uses model-level comparisons and declared constraints. A matching claim can still come from separate trials or ambiguous intervention ids. Show the direct randomised label only with identifiable arms and a supporting study design. Move from parsed setting text to typed phases and plan validation. Mark remaining legacy rows untraced and ratchet their count down.
- **Tools and For Me** converge on one situation vocabulary. Replace handwritten `decide()` functions and token matching with projections. Derive consumer and input mappings from card slots, then remove duplicate tables and routing shims.
- **Ask and entity pages** draw figures from claims linked to current results. Retire curated benchmark pairs once retrieval meets its existing floor with those pairs disabled.

## Governance

[Release checks](PRODUCT-APPROVAL.md) apply to clinical routing. [Classification](../scripts/change-class.ts) checks `src/data/decision-tools/` and `src/data/reasoning/*/decision.ts` before the general data rule. Tests and docs remain exempt. Keep projection rules inside these paths or extend the classifier before moving them. Test and verify the affected decision paths before release. Data-only jobs reject these edits.

The [client import check](../src/lib/client-bundle.test.ts) rejects static paths into the reasoning registry, argument graph, reasoner and paper extraction registry. A type-only reference is erased. A dynamic import can still transfer bytes, so inspect exported pages and referenced chunks as well.

## Eval v4 acceptance criteria

These are release targets for the migration. The [current harness](../src/lib/reasoning/eval.ts) and individual tests cover only part of this list.

1. Every card id comes from a projection rule. No handwritten `decide` remains in `src/data`.
2. Every complete answer tuple reproduces the approved golden table, including order.
3. Every numeric token in card prose occupies a bound slot. Live inputs have zero `unsourced` or `unsourced-value` verdicts.
4. Trial headlines contain no superseded figures and link every latest paper. Supporting lines using earlier cuts identify them as history.
5. Each card discloses every open defeater affecting its claims, including inherited ones.
6. Every StatementRecord matches the hash of its fetched source text.
7. With curated pairs disabled, every figure in an Ask answer resolves to a current result id.
8. Across all tools, unknown, undescribed and untested answers never yield a stop card.
9. Evaluation derives slice coverage from `decisionModels` so new models enter automatically.
10. The forbidden import checks pass. Tool, For Me and sequencing pages meet recorded hydration budgets including referenced chunks.
11. Repeat the applicable content and routing checks on the exported HTML, including visible card order and source links.
12. Compiled sentences pass the [tone checks](../src/lib/tone.test.ts).
