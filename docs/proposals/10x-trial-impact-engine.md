# Auto-compiled tumor board and trial-readout impact engine

**10x #3 · Roadmap priority 2 · Architecture proposal · 17 December 2026**

**Build the readout diff first.** Give editors a reliable answer to “What actually changed?” Then use the same comparison machinery to ask “What would have to be true to change this decision?” The public result should explain which question a trial could answer, who was studied, and which doubts would remain. Keep forecasts of success and treatment recommendations out of the product.

**Why start here?** The weekly check misses 64 of the 122 registrations named in open searches. Those searches reach 140 options through the graph, but just deleting questions changed the display order in 29 of 220 replays with no new evidence. The first release should fix the monitoring gap and prove which changes really follow from a readout.

| Artifact | Input | What it can say |
| --- | --- | --- |
| Watch event | A registry or literature change | A source needs review, with paths to potentially affected decisions. |
| Scenario comparison | Reviewed trial design and explicit conditional assumptions | Which evidence comparisons could move under a specified outcome. Private by default. |
| Decision Impact Diff | Two pinned builds and verified evidence | What changed in evidence, board outputs, compiled cards and trial prose. Only reviewed releases become public briefs. |

The design combines Fable 5.2’s endpoint-specific comparisons, Neon High’s registry and cohort inventory, and Astra 6.3’s board replay and release checks. Two qualifications matter. A successful noninferiority test deserves its own interpretation. A link through an enclosing cohort adds a study to surveillance without establishing that it answers a particular question.

## What OnCo can see today

Measured on the assembled Git corpus at `947c1a5df` on 17 December 2026. These counts describe authored coverage. A branch may span multiple stages or overlap another branch. None of these counts measures people, trial eligibility or observed changes in care.

| Inventory | Count |
| --- | ---: |
| Catalogue trials / distinct registrations assigned by [ownRegistryIds](../../scripts/trial-participation.ts) | 6,938 / 6,809 |
| Citable result IDs / rows carrying a supersedes link | 56,865 / 433 |
| Claims / absence claims / dated searches | 25,755 / 163 / 360 |
| Absence claims with trial IDs / searches with IDs | 87 / 92 |
| Trial mentions / distinct claim–NCT pairs / distinct NCTs | 132 / 130 / **122** |
| Decision models / options / authored branches / distinct model–branch keys | 77 / 834 / 1,007 / 738 |
| Served compiled tools / cards | 76 / 943 |
| Typed assumptions / contested / model inputs / composed inputs | 76 / 7 / 920 / 4 |

**The weekly registry check misses 64 of the 122.** [Weekly recheck](../../scripts/weekly-recheck.ts) starts with catalogue ownership. Only 58 match that join. Of the 64 outside it, 59 already reach an option. Start from the question and allow an NCT without a catalogue record. Keep the 76 absence claims without structured IDs in a separate search-refresh list. A number mentioned in the search narrative may describe an excluded study.

### Reach depends on which links we follow

| From the 87 tagged questions | Claims | Models | Options | Branches | Distinct model–branches | Inputs | Candidate cards |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Direct references | 87 | 46 | 139 | 178 | 142 | 0 | 129 |
| Plus reverse premises | 102 | 46 | 139 | 178 | 142 | 2 | 132 |
| Plus assumptions and objections | 112 | 46 | 140 | 179 | 143 | 13 | 134 |

Recount using [argumentData, argumentGraph and decisionModels](../../src/data/reasoning/index.ts). Flatten `absence.searches[].ongoingTrials`, preserving search provenance. For each row of the table, take a set union over all seeds. Follow premises backwards to dependent claims, then include `untestedPer`, `warrant` and basis/resolution claim → defeater → targets via `defeatersOn` to a fixed point. Include residual objections for review. For example, [panc-perioperative-extrapolation](../../src/data/reasoning/pancreatic-first/defeaters.ts) adds a path to `panc-postop-modified`. Count each model/option once across both argument sides and uncertainties. Expand `optionSituations`, normalize with cancer parents and sort keys and value sets. Join inputs by claim, components and `via`. Count distinct served `tool#card` keys via [bindingModel and bindingOptions](../../src/lib/reasoning/decision-compiler.ts), implicit option IDs, explicit claims, supporting claims or reached input uses. An unbound option can still change. A bound card can remain identical.

Of the 122 registrations, 108 reach an option and 14 stay on watch with no option path. Direct reach gives 226 NCT–option links. Two NCTs span models. Only two compositions are downstream via premises, `capecitabine-rcb2-efs-36m-composed` and `hrpos-input-cdk46-after-olaparib-gbrca`. Neither link establishes that a future report will measure the required absolute outcome.

### A negative control for the ranking

I replayed the 220 distinct (NCT, model, normalized directly linked branch) keys in memory. For each key I compared the entire model with a copy that removed only the uncertainties naming that NCT from all its options. I kept the evidence, graph, situation and default history fixed. This intentionally invalid shortcut tests the scoring rule.

| Output compared | Pairs that changed, overlapping |
| --- | ---: |
| `compareOptions().ranking` | 29, including 7 changes to the first ID |
| Board `comparable` edges | 10 |
| Board option verdict vector | 6 |
| Board `strata` | 1 |

In 23 pairs only the display order moved among those four measures. The sole stratum change came when dropping [panc-await-ras](../../src/data/reasoning/pancreatic-first/decision.ts) from `panc-met-nab` removed an existing dominance edge from `panc-met-nal`. The [registered arms](https://clinicaltrials.gov/api/v2/studies/NCT07491445) do not test that pair. [evaluateDecision](../../src/lib/reasoning/decision.ts) also gathers open defeaters through uncertainty claims, so dropping a question can silently remove a doubt. **The correct number of evidence-driven flips in this control is zero.** Keep it as a regression test.

## What would count as a decision change?

### Bind the question before simulating an answer

Introduce a reviewed `ReadoutTarget` alongside the dated searches. Its stable key is registration × protocol comparison × cohort × endpoint × analysis/landmark. Many questions can point to one target. One trial can have several targets. Preserve registry version, source locator and checked date, eligible population and exclusions, actual arm components and comparator, line and prior treatment, time origin, outcome direction, analysis population, statistical objective, margin and maturity requirements where applicable. Store model/option pairs, affected claim IDs, defeater IDs, typed assumption refs and input IDs as reviewed links with reasons. Preserve unresolved fields explicitly.

Classify each link as `direct`, `partial`, `background`, `excluded` or `unreviewed`. Direct requires matching population, randomized contrast when required, endpoint, time and intended analysis. Split a partially covered population into covered and uncovered cells. If that split or an arm cannot be represented, return `unscorable(reason)` for the comparison. Keep the question visible. In a strict screening join, only **18 of 80** directly referenced tagged absences have two nonempty intervention and comparator sets matching options in a common model. That check ignores timing and scope, so even those 18 need review.

| Registered design, checked against the raw record | Direct option links / distinct branch keys | Rule for the pilot |
| --- | ---: | --- |
| [OptimICE-pCR](https://clinicaltrials.gov/api/v2/studies/NCT05812807) | 2 / 1 | Compare observation with continued pembrolizumab after a complete response. Judge recurrence-free survival against the noninferiority design. Keep residual disease out. |
| [SCARLET](https://clinicaltrials.gov/api/v2/studies/NCT05929768) | 1 / 1 | Map both regimen strategies even though only one option names the question. Its breast cancer event-free survival objective cannot be settled by a response-rate report. |
| [PLANET](https://clinicaltrials.gov/api/v2/studies/NCT07486687) | 3 / 3 | Four absence claims mention it. The randomized contrast is adding pembrolizumab to standard care. Reject a direct olaparib versus capecitabine link. Require a matching analysis for a particular background regimen. |
| [CARE1](https://clinicaltrials.gov/api/v2/studies/NCT06364631) | 4 / 1 | Restrict to the protocol risk group. Investigator choice among three combinations forms a strategy arm. Do not manufacture three randomized drug-by-drug wins. |
| [HORIZON-01](https://clinicaltrials.gov/api/v2/studies/NCT05170204) | 1 / 1 | Separate ALK cohort A1 from ROS1 cohort A2. The [lung tool](../../src/data/compiled-tools/lung-early-stage.ts) deliberately leaves `siii-alk` uncarded. An option change can have zero card changes. |

### Use the existing engine at the right level

| Existing function | Reuse | Boundary |
| --- | --- | --- |
| [whatIfResolved](../../src/lib/reasoning/reasoner.ts) | Find questions, open objections and optional contested assumptions. Cache reach per snapshot. | Its “unblocks” counts are structural. If nothing applies it falls back to all options. It has no atoms or prior history. |
| [impactOfResult](../../src/lib/reasoning/argument.ts) | Direct citations, premises, defeaters and trial ancestry. | It misses option routing and composed component edges. Extend [impact.ts](../../src/lib/reasoning/impact.ts) as the shared index. |
| [impactOfAssumption](../../src/lib/reasoning/transferability.ts) | Pass all models and follow holder, dependents and composition references. | Identify the exact claim/assumption pair. A holder can carry several different assumptions. |
| [whatIfFails](../../src/lib/reasoning/transferability.ts) | Test removal of a premise bridge and its authored `failsTo` behavior. | It compares generic options. A changed doubt list can set `changed`. Failure may also remove other assumptions using that premise. Inspect the actual fields. |
| [compareOptions](../../src/lib/reasoning/reasoner.ts) | Get both sides, grades, pair relations, `favours`, `safetyFavours` and display order. | Argument placement determines direction. Dominance orders certainty of support. Verdict, grade and alphabetical tie-breaks cannot determine clinical superiority. |
| [compareOptionsForBoard](../../src/lib/reasoning/tumor-board.ts) | Authoritative availability, pending tests, safety exclusions, `comparable` edges and strata. | Board pairs omit direction. Strata additionally push against-only options down. Retain both outputs with identical effective patient context. |

**Construct a finite situation lattice.** [modelOpenQuestions](../../src/lib/reasoning/projection.ts) starts at the broad decision situation. At those defaults 69 of 77 boards have no applying option and none has a dominance edge. Replaying the 738 normalized option branches with default board context gives 166 with an open head-to-head pair and 78 with a `comparable` edge. Those branches are useful seeds.

1. Take the union of before and after branches across the entire affected model. Add trial population boundaries, `sharedSituations`, [meetSituations](../../src/lib/reasoning/reasoner.ts), typed exclusions and compiler witnesses. Normalize cancer ancestry and implications. Reject contradictory facts. Include competitors that never mention the NCT.
2. Split overlapping branches only on predicates read by the model, target, safety rules or board. Partition values by equivalent membership, cross relevant thresholds at their boundaries, and separate explicit history, known-empty history and unknown history. Use synthetic facts only. A missing fact stays unknown. An omitted population restriction cannot certify enrolment.
3. Identify each disjoint cell by model, canonical constraints and fixed board context including prior lines, atoms and safety facts. Keep a witness and inclusion trace. Evaluate once per cell, coalesce identical predicates, and keep overlapping models separate. Reuse the board’s reflex resolution and effective context for pair details. Never fill gaps from another branch.
4. Report examined, applicable, pending, excluded, conflicted, unscorable and unvisited counts. Score only sufficiently specified cells with available rivals and a verified match. Show a separate diagnostic for missing history, enrolment caveats or required screens. Use the [compiler’s bounded witness search](../../src/lib/reasoning/decision-compiler.ts) for large partitions. A sampled or truncated run yields a lower bound and cannot compete in a complete-coverage ranking.

### Simulate without inserting invented results

Create a private typed overlay consumed by a pure comparison function extracted from the board. First require its empty overlay to reproduce the existing board. An overlay declares the contrast, endpoint, applicable cells, conditional direction, which doubts it would answer and what would remain. It may introduce a hypothetical direct comparison in this sandbox only. Keep hypothetical inputs outside `PaperResult`, grading, proof bundles, Ask and public files. Never synthesize an effect, interval, enrollment count, source, probability or date.

| Scenario | Conditional change allowed |
| --- | --- |
| Positive | A prespecified superiority objective favors the named arm on the target endpoint. Require the reviewed clinical relevance condition before counting a material change. |
| Null or inconclusive | A report may close “no report yet.” Keep comparative uncertainty when meaningful benefit or harm remains compatible. No equivalence inference. |
| Negative | Distinguish evidence favoring the comparator from a failed objective or futility. Route credible safety signals to urgent review independently. |
| Noninferiority or equivalence | Evaluate the stated design, margin, scale, direction and bounds. For real results reuse [nonInferiority](../../src/lib/reasoning/argument.ts) where supported. Success can support an alternative, without establishing superiority. Missing margin or inconclusive bounds leave the question open. |

Carry endpoint-specific states for each unordered pair with stable arm orientation. Distinguish no direct comparison, unresolved, favors A, favors B, within the specified margin and conflicting evidence. Preserve harms and efficacy separately. If benefit on a surrogate conflicts with survival or safety, flag the conflict for review. Do not force a single winner. For scenarios, vary plausible **conditions** on comparative support and unresolved objections explicitly. If the tier or other prerequisite is unknown, report the necessary threshold and an indeterminate board result. Never assign the hypothetical result a default grade.

For a contested bridge, test “supported in this scope,” “still unresolved” and “fails as specified.” Remove only the objection actually answered. Compare `withoutAssumption` and `composeEstimate(..., { failed })` for failure. A removed bridge, residual objection, unchallenged assumption and directly measured quantity are four different states. A stronger argument against a treatment cannot by itself earn a favorable flip for that treatment.

### Rank by sensitivity, with an auditable denominator

For each trial and each coherent outcome, compare the **same cells**. Keep per-endpoint effects, group compatible cuts, and union distinct cell IDs across linked questions. Never sum mutually exclusive scenarios. Persist the following sets and the changed evidence path behind every member.

Define the supported choice set for a given endpoint as available options in the first board stratum with a `supported` verdict and applicable direct comparative support on that endpoint. Preserve an empty set and ties. Record a switch only when one singleton replaces another for a directly compared pair. Report a tie breaking, an alternative entering or loss of support separately. OnCo currently makes no single treatment recommendation.

- **F — material change.** Count a cell once when a clinically material direct comparison changes the supported choice set, or an evidence-backed dominance edge changes first-stratum membership or reverses a pair. Require a matching effect direction or demonstrated margin, available rivals, and a supporting evidence path on the changed side. Replay with the new comparison withheld while keeping administrative closures fixed. If the movement persists, withhold credit. A lower-stratum movement, an edge caused only by counts, a new comparator without direction, or an against-only layering change stays diagnostic. Verified safety removals have their own urgent queue. Separate eligibility or product-rule changes.
- **R — disputes answered.** Count unique `model/option` and `claim/assumption` IDs separately, with the cells affected. Require a trace to the answered objection and a substantive resolution. Record newly contested cases, conceded objections, support lost and contested-to-uncertain transitions separately. Dropping a reference or losing eligibility earns no resolution credit.
- **D — direct measurements.** Count each input replaced by a reported measurement of the exact population, strategy, comparator, arm, endpoint, time origin, landmark and scale once. Preserve the previous scenario range and the measured interval with their different meanings. A narrower modeled range, a new ratio, or a failed bridge yielding no number earns no direct credit. Score a hypothetical replacement only as conditional on that measurement being reported.
- **Diagnostics.** Always retain tier, ordering, directness, missing-data, evidence-only and unchanged results. A trial with no reviewed mapping is unscorable, distinct from a tested zero.

Use an ordinal editor queue. For each cell count the distinct prespecified outcome families producing F. Sort trials lexicographically by cells with F in at least two families, cells with F in any family, then distinct options resolved, assumptions resolved and direct replacements possible in any family. Break ties by NCT. Publish the component counts internally alongside each scenario’s numerators, denominator, model breakdown and coverage version. Deduplicate reused cohorts and sensitivity variants. Keep partial mappings outside the ordered list. This prioritizes decisions sensitive to either direction without assuming equal outcome probabilities. Report breadth bias and allow filtering by one model. Expected patient benefit, prevalence and expected value of information would require utilities and probabilities OnCo does not hold.

## Compile the Decision Impact Diff

**Trigger on a reviewed changeset.** A new paper alone produces a watch event. The reviewer identifies the exact result, binding, cohort, claim and analysis cut. A later report may supersede an earlier estimate, add another endpoint or correct a source. Validate supersession direction, comparability, partial overlap, forks and cycles. Keep other populations and landmarks visible. For a first report, retain the dated absence search as history and record a scoped answer with supporting result IDs, review date and remaining questions. Preserve “no report,” “no matching comparison” and “no benefit established” as separate propositions. Changing `decision.ts` references is a subsequent product decision.

### Replay two immutable releases

1. **Pin inputs.** Use separate processes and output directories per snapshot. Bind Git tree or edition manifest, graph hash, decision and tool configs, compiler, safety pack, source inventory, cell generator and policy versions. [derive](../../src/lib/reasoning/argument.ts) reuses results and analysis links. Rebuild a fresh graph for new results, bindings or cohorts. [replayLiteratureShift](../../src/lib/reasoning/care-timeline.ts) is a useful comparison pattern, but [as-of replay](../../src/lib/reasoning/as-of.ts) dates to a year and retains today’s questions. It cannot distinguish two cuts in one year.
2. **Attribute effects.** Compare baseline with evidence-only under fixed routing, then with any proposed model or product edits. Record both deltas. If the intermediate state is invalid, flag the change as coupled and withhold attribution. For several edits replay isolated events where possible and label joint effects. Never credit an NCT for a simultaneous safety-pack or policy edit.
3. **Predict reach.** Refactor [propagate](../../src/lib/reasoning/impact.ts) into a reusable reverse index per snapshot. Seed old and new result IDs, predecessor and head, modified or removed claims, affected bindings, trial links, defeater targets, bases and resolutions. Extend it with readout targets, cohort ancestry, assumption sources, warrants, `untestedPer`, composition results, claims and `via`. Union before and after reach with a visited set and store reason paths. A deleted edge can disappear from the new graph.
4. **Recompute outputs.** Key by stable IDs with explicit added, removed, changed and unchanged states. Compare full claim and input snapshots and every option in each affected model, including rivals. Build served tools afresh with their own model sets. [proofContextV2](../../src/lib/reasoning/proof-v2.ts), [api-export](../../src/lib/reasoning/api-export.ts) and the [lazy tool registry](../../src/lib/compiled-decision-tools.ts) use module-level data. Inject a consistent snapshot or isolate the entire build. Never compare an edited graph against cached baseline tools.
5. **Reconcile.** For releases run full recomputation on Modal, including boards on the frozen union of cells and a complete [v2 manifest](../../scripts/build-proof-api.ts) per side. Use [diffReleaseImpacts](../../src/lib/reasoning/impact.ts) to compare predicted card IDs with actual per-output `contentRoot` changes. Investigate every unexpected difference and block publication until explained. A reached but unchanged card is useful evidence of overprediction. Verify additions, removals, reference-only changes and unchanged controls. A changed graph hash alone establishes no card change.

### Required rows in the versioned diff

| Key | Before, after and explanation |
| --- | --- |
| Claim ID | Tier and downgrade ledger, direct and inherited doubts, support/dispute lines, cohort overlap, current versus superseded cuts and source spans. Track text-only edits separately. |
| Assumption ref / input ID | Status and failure mode, inputs and derivations, validity, central value, bounded central range, scenario extrema, individual scenario values, missing figures and reasons. Compare raw values under the same units. Preserve the old input ID or require an explicit replacement link. |
| Model / cell / option and pair IDs | Eligibility, prerequisites, verdict, strongest for/against/comparative tiers, open issues, ranking indices, direct pair direction, dominance edges, strata, conflicts, pending tests, exclusions, warnings, enrolment and safety changes. Show every rank change even if F is empty. |
| Tool / card ID | Affected versus changed, home model, explicit and grouped bindings, quotes, metadata, proof roots, rendering and eligibility program. Replay both sides’ witnesses through both tools. Diff visible and pending cards at the same answers, including companions, gaps and uncarded branches. Flag incompatible question versions. |
| Trial ID / head / status | Diff [auditTrialFreshness](../../src/lib/reasoning/reasoner.ts) across the catalogue. Keep new, persistent and cleared `stale-figures` and `missing-head-paper` findings with `acrossLandmark`. Include supersession, cross-trial and [all-field prose alignment](../../scripts/reasoning/check-freshness-ratchet.ts) checks. First reports without a chain need a separate missing-link or missing-record check. |

Baseline freshness produced **19 flags across 11 trials**. Seven flag figures, including two across landmarks, and 12 flag missing head papers. These are review leads. Check each flagged number in context before editing. None of the 19 was on a trial owning one of the 122 registrations.

### Example of a board brief before any new evidence

**Question.** After a complete response to neoadjuvant chemo-immunotherapy, what does the model say about continuing pembrolizumab or observing?

**Current model.** On the [shared complete-response branch](../../src/data/reasoning/tnbc-residual/decision.ts), both options occupy the first stratum. Continuation is `uncertain`, observation is `contested`, and there is no direct board pair. The two options have different open doubts. Both map to the compiled [follow-up card](../../src/data/compiled-tools/tnbc-after-chemotherapy.ts) through a grouped binding.

**What to check next.** A matching OptimICE-pCR report could answer the recurrence-free survival question. Satisfying the prespecified margin could support observation as an alternative. An inconclusive interval would leave that comparison open. Neither outcome supplies a separate overall survival estimate or erases unrelated doubts. Check the trial population, safety and remaining uncertainties before revisiting the options. No new result is asserted here.

Generate a reviewed brief from the diff in this order. State the question, who was studied and excluded, the cut and source, the verified finding, what moved and why, what stayed unchanged, remaining doubts and questions for the care team. Link each sentence to evidence or a computed row. When only a source changed, say so. Keep proposals awaiting approval distinct from the current public decision.

## Monitoring and verification

### Three scopes for one deduplicated monitor

1. **Question watch.** Fetch all 122 IDs even when they reach zero options. [ClinicalTrials.gov v2](https://clinicaltrials.gov/data-api/api) returned all 122 on 17 December 2026 using `filter.ids` in batches of 50 and fields `NCTId,OverallStatus,LastUpdatePostDate,HasResults,ResultsFirstPostDate`. There were 62 recruiting, 51 active but no longer recruiting, eight not yet recruiting and one completed. Eight already had [posted results](https://clinicaltrials.gov/api/v2/studies?filter.ids=NCT03052608,NCT03456076,NCT04915755,NCT03914612,NCT04269200,NCT03765918,NCT03698019,NCT04334759&fields=NCTId,OverallStatus,HasResults,ResultsFirstPostDate). These are point-in-time observations. A registry posting does not establish that the missing outcome has matured.
2. **Evidence follow-up.** From the 2,258 option claims including premises, 2,366 distinct results map to 932 PMIDs. Immediate cohort owners give 468 registrations, nine shared with the 122, or 581 combined. Follow containing cohorts too via [trialsOfResult](../../src/lib/reasoning/trial-outcomes.ts) to reach 471 registrations and **584 combined**. Keep the extra three as possible parent matches. Run the [PubMed notice check](../../scripts/recheck/pubmed.ts) even when registry fields stay unchanged.
3. **Defeater surveillance.** Of 13,378 open stated objections, 647 reach a decision via the reverse links above. Together they touch 427 options in 69 models. [DefeaterSchema](../../src/lib/reasoning/argument-schema.ts) has no dedicated ongoing-trial field. Eight open records contain seven literal NCTs in their basis, one shared with the 122. None is a typed promise of a future answer. Collect those leads and join each open objection's target result, basis result and target claim's cited results through cohort ancestors to owned registrations. The latter path finds 460 distinct IDs. Union with the first two scopes and literals gives **763 unique registry candidates**. A second registry pass in batches of 100 returned all 763, including 399 completed records. Label each by provenance. Keep nondecision objections searchable outside the main queue and allow reviewed links to studies with no existing result.

“Where did the disputed evidence come from?” can identify an old study. “What could settle the dispute?” requires an editor to link a particular future comparison. Never promote provenance alone to a scored trial.

For audit, the 763-row registry projection had SHA-256 `2a0d75ae4b6b871a320b1cabd9bebee233867a72f4ebc8433d9564a43a515765` over compact JSON of sorted `[nctId, overallStatus, Boolean(hasResults), lastUpdatePostDate]` tuples. The live service can change. This digest identifies the observation. It cannot reconstruct the response. The proposed collector retains replayable snapshots.

### A scheduled collector with no publishing rights

- Run a read-only daily workflow over the 584, with a weekly sweep of the remainder, periodic full reconciliation and manual replay. Generate one manifest per graph version, preserving every reason for membership. Use [readRegistry](../../scripts/recheck/trials.ts) and the existing [record/replay network layer](../../scripts/recheck/lib.ts). Store exact requests without credentials, fetch times, response hashes, provider versions where present and raw responses where permitted. Keep restricted material outside the public checkout. Use one writer, bounded retries with jitter, provider backoff, pagination, per-source cursors and a last-good checkpoint. Partial, malformed or missing responses leave the affected cursor unchanged and raise a visible stale flag.
- Track recruitment, completion, posted outcomes and publications independently. Inspect changes to overall status, stop reason, actual versus estimated primary completion, last update, first results posting and `hasResults`. On first capture or changed records fetch protocol arms, endpoints, references and the full results section. Hash relevant modules separately to catch corrections after posting. Reuse [registry outcome parsing](../../scripts/fetch-registry-outcomes.ts) for leads without its empty-outcome restriction or display caps. A changed contact or date has no decision effect. A stopped study need not have an interpretable result.
- Search [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE_ABS%3ANCT05812807&format=json) and [PubMed E-utilities](https://www.ncbi.nlm.nih.gov/sites/books/NBK25499/) independently of status. Use exact NCT mentions, indexed accession links, registry-linked PMIDs and a lower-confidence acronym plus disease/arm search. Reuse filters in [fetch-trial-papers](../../scripts/fetch-trial-papers.ts) and [roadmap-watch](../../scripts/roadmap-watch.ts). Include trials with existing key papers. Avoid citation-order selection, permanent skips and publication-date-only cursors. Overlap search windows and reconcile delayed indexing, online/print duplicates, updated abstracts, secondary analyses, multi-trial papers, errata and retractions.
- Deduplicate a source event by provider, stable source ID, event type and normalized relevant-content digest. Coalesce matching DOI/PMID versions for editorial review while keeping separate paper, analysis and cut IDs. Persist event history and disposition. Repeated reads of the same version produce no second task. If a version reverts, retain the transition and reopen review. The first scan seeds the baseline and queues unreviewed existing results separately.
- A reviewer resolves each DOI through Crossref or Europe PMC, checks PMID, registration, allocation, analysis set, endpoint, time origin, follow-up, uncertainty and statistical design against the raw record and abstract, then verifies verbatim spans and table headings with [abstract](../../scripts/reasoning/verify-spans.ts) and [full-text](../../scripts/reasoning/verify-fulltext-spans.ts) checks. Preserve the quoted source, location, digest, review scope and reason for acceptance or exclusion. Unavailable evidence stays unresolved. A registry-only report stays identified as such. No synthetic paper, quotation, result, effect size or clinical summary enters ingestion.

## Two views and one static API

**Readout Watch & Flip Queue.** Start with a restricted CI artifact or local editor report. Group by question, show the exact source delta, candidate coverage and nonmatches, uncertainty, conditional outcomes, before/after paths, stale prose, review owner, disposition and approval state. Put safety notices and corrections ahead of the ordinal research queue. Support assignment, dismissal with reason, reopening on correction and a link to the proposed evidence patch. Keep the audit trail outside public assets. [Product approval](../PRODUCT-APPROVAL.md) explains why a static `/admin/` route offers no confidentiality.

**Which ongoing trials could change your decision?** Start from a decision and the details the reader has chosen locally. Show the current options and evidence limits, the exact question each reviewed study asks, the outcome still needed, who was studied, what the study cannot answer, last check and source link. Separate ongoing, results posted under review and reviewed findings. Give clinicians an expandable comparison, evidence ledger and source trail. Suppress unverified matches, numerical forecasts and internal scores. Show missing information explicitly. Make clear that these comparisons do not establish treatment or trial eligibility. Never send patient details to the collector or put them in a build.

**Proposed API.** Extend [reasoningApiFiles](../../src/lib/reasoning/api-export.ts) under `/api/v1/reasoning/`. Keep the current decision ranking, capped open-question lists, timeline, audits and proofs compatible. Add a versioned discovery link, compact descriptors and lazy detail files.

| Relative file | Contract |
| --- | --- |
| `readouts/index.json` | Schema version, release and graph IDs, build and source check times, coverage, freshness, attribution, disclaimer and file links. |
| `readouts/decisions/{model}.json` | Reviewed target IDs, conditional scope, missing facts, option IDs and links to the applicable trials and briefs. |
| `readouts/trials/{nct}.json` | Registration, independently dated status and posting facts, exact contrasts, relevance limits, source links, reviewed cuts and unresolved endpoints. |
| `readouts/diffs/{diffId}.json` | Reviewed release pair, target and cut IDs, summary, typed before/after rows and proof links. Shard large rows by model. Distinguish unknown, unchanged, removed and outside coverage. |

Use deterministic ordering and an ID derived from the snapshot pair, reviewed target set and policy version. Validate references, hashes and public field allowlists. [build-reasoning-api](../../scripts/build-reasoning-api.ts) clears its directory, so emit files in that pass after the parent API cleanup and preserve the proof and lineage steps. The [static export](../../next.config.ts) reads pinned files at build time. Never require a live database, a request-time route or the full graph in a reader’s browser.

## Execution and release gates

See the [Phase 1 runbook](../TRIAL-READOUT-WATCH.md) for the inventory, pilot, scheduled checks and offline replay.

| Phase | Build next | Exit evidence |
| --- | --- | --- |
| 1. Inventory and read-only watch | Generate the manifest and reviewed target schema. Pilot the five designs above, the no-catalogue case and an already-posted endpoint. | Reproduce the pinned counts. Recorded responses replay identically. Simulate an outage, late paper, duplicate, correction and withdrawal. No change to claims or routing. |
| 2. Observed diff and private briefs | Extend the reverse index. Compare a historical supersession, a first report, a changed composition and a no-op. Use actual pinned versions. | Reconcile all output changes with full replay. Include a same-year cut, different landmark, removed binding, uncarded option and grouped card. Preserve every unchanged control. |
| 3. Conditional ranking in shadow | Implement finite cells and pair-state overlays. Review scenarios independently against prespecified endpoint and safety rules. | Empty overlay equals baseline. The 220-pair control produces zero evidence flips. Reject background-arm and cross-cohort substitutions. Test noninferiority, inconclusive and harmful results, safety objections, unknown history and failed assumptions. |
| 4. Public preview | Export approved JSON and add the decision view. Compare with withheld historical readouts using only information available before each cut. | Report missed changes, false flips, unscorable coverage and editor overrides by family. Verify the smallest affected page, mobile payload, accessibility, citations and unchanged routes. Obtain owner approval. |
| 5. Expand and operate | Add reviewed mappings across the remaining queue and monitor stale data, failed sources, duplicate alerts, review delay and unexplained changes. | Reproduce each brief from its release pair. Rehearse withdrawing a brief and restoring the previous approved manifest while preserving the correction history. |

Keep reusable logic under `src/lib/reasoning/`, orchestration under `scripts/reasoning/` and collector adapters under `scripts/recheck/`. First extract the shared dependency index from `impact.ts`, then add separate target, cell, comparison and diff modules. Keep the collector incapable of approving or shipping a result. Use named fixture tests locally and Modal for broad validation, parity, typechecking, complete proof generation and export. Preserve existing floors and budgets.

Follow [CUTOVER](../convex/CUTOVER.md). Convex is the chosen content authority. Until the switch, edit owning records in `src/data/` and pin the Git snapshot. In edition mode verify the locally materialized manifest, sequence and content hashes, fail closed on mismatch and compare parity on the same source commit. Keep operational checkpoints and the ingestion ledger separate. Hosted storage, backup, restore and a verified full export remain cutover dependencies.

Follow [change-class.ts](../../scripts/change-class.ts). Keep routine registry refreshes on their existing allowlist. Review evidence as data. Treat option arguments, removal of uncertainties, routing, scoring logic, compiled configs, UI, labels and API code as product work. If the evidence patch would silently change routing or leave an obsolete decision, hold the coupled release for review. Use [propose-product-change.sh](../../scripts/propose-product-change.sh) with matched before/after screenshots and the predicted versus observed diff. The owner approves by merging. A watch job never sets an approval override.
