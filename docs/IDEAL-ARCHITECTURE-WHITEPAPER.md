# Compiling oncology evidence into decisions people can check

*Systems and epistemic architecture for OnCo. Milestone 19 is the reference point at `4667245cd`.
The designs, acceptance tests and Waves 23 to 28 below are proposals. The
[working-backwards announcement](VISION-PRESS-RELEASE.md) describes the intended reader experience.*

Read the [seven pillars](#the-seven-pillars) for the design, the
[ingestion and evaluation programme](#full-text-ingestion-and-multicancer-evaluation-programme) for the
measures, and [Waves 23 to 28](#waves-23-to-28) for the sequence of work.

## Executive thesis

Treat oncology decision support as a **verifiable compilation problem over living primary literature**.
Given a question, a record of care, a jurisdiction and an edition of the evidence, produce an answer whose
claims a reader can challenge separately. When an input changes, show exactly which conclusions change, why
they change and which ones stand.

Consider a patient who cannot find a PD-L1 result after chemoradiotherapy. The
[PACIFIC investigators](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/) describe enrolment without a
PD-L1 restriction. [NICE TA798, recommendation 1.1](https://www.nice.org.uk/guidance/ta798/chapter/1-Recommendations)
specifies a PD-L1 threshold. Both statements can be true. If one Boolean answers *eligible?*, the system has
already lost something a clinician needs to know.

The proposed compiler returns separate findings for the following questions.

| Reader's question | What must travel with the answer | What can change it |
| --- | --- | --- |
| What was measured? | Exact comparison, population, clock, estimate, uncertainty, source cells | New comparable analysis, correction or retraction |
| How far can we trust the inference? | Claim, supporting and opposing evidence, assumptions, unresolved doubts | New evidence, revised assessment of bias or directness |
| Would the study have admitted this person? | Criterion, protocol version, matching fact, missing information | Better protocol evidence or a new fact |
| What still needs clinical review? | Prior lines, assay conflicts, safety findings, omitted checks | A dated measurement, exposure or safety notice |
| What does the local authority say? | Jurisdiction, indication, conditions, date and verbatim clause | A change in scope, status or guidance |
| What matters to the person? | Outcomes they value, burdens they wish to avoid, unresolved trade-offs | Their preferences |

Editors own the interpretation. Software checks identities, constraints and dependencies. Patients and clinicians
own the decision. Verification can establish that a conclusion follows the recorded rules and evidence. Reviewers
must still judge whether the rules are sound and whether the evidence is complete.

## What Milestone 19 establishes

The counts below are the supplied Milestone 19 measurements at `4667245cd`. The links identify the relevant
implementations. The older [strategy review](REASONING-STRATEGY-REVIEW.md) records the failures that motivated
the design. Its pilot counts belong to that earlier review.

| Layer | Measured baseline | Boundary of the measurement |
| --- | --- | --- |
| Catalogue | 26,159 entities including 4,230 papers, 6,903 trials, 1,770 drugs and 476 cancers | 4,126/4,126 PubMed identifiers resolved, with 106 Crossref DOIs also checked. Identity resolution says nothing about how much text was read. |
| [Reasoning registry](../src/data/reasoning/index.ts) | 63 slices, 68 decision models, 2,775 claims, 688 options and 920 inputs, 877 claim-backed | Slices and cancer records count different things. An input can cite a claim whose interpretation is contested. |
| Sources | 291 live-verified FDA, EMA and NICE records and 72 protocol enrolment envelopes | A protocol can support several cohorts. A count of envelopes cannot be divided by a count of trials to give coverage. |
| Delivery | 61 compiled aids, 9/9 classic aids served through the compiler, 5,043 verified Merkle proof bundles | A compiled aid can still depend on an incomplete extraction. A verified bundle can faithfully reproduce it. |

The central risk is that every view can agree on the same incomplete answer. Success requires an independent
check at each boundary, from document to measurement, measurement to inference, inference to patient context,
and public output back to document.

## The seven pillars

### 1. Compile primary reports and supplements

**End state.** A reader can select any figure and recover the cells, column headings, population, footnotes and
analysis behind it. An editor can see what the team read, could not obtain, could not interpret or found absent.
These are different states, even when none supplies a number.

**Milestone 19.** The [result schema](../src/lib/paper-result.ts) already represents source and context spans,
time origins, interaction tests, harms tables and model-based estimates. The
[yield audit](../src/lib/reasoning/ingestion-yield.ts) found 11,677 results in 1,265 papers. Another 691
trial papers had no extracted result. The audit includes randomised trials, non-randomised trials and
meta-analyses in that queue. The [span verifier](../scripts/reasoning/verify-spans.ts) searches abstracts.
Its `fulltext-or-table` outcome leaves verification against the full article outstanding.

**Build next.** Extend the [ingestion workflow](INGESTION-WORKFLOW.md) with a document inventory and a
repeatable path from source bytes to result.

1. Resolve the publication through Europe PMC or Crossref, read the abstract and check the trial registration
   and study role. Group reports by trial and cohort. Distinguish the main paper, update, subgroup, safety
   analysis, protocol, correction and pooled analysis. Supplement the record that owns each measurement.
2. Retrieve the full article as JATS XML from Europe PMC or PMC where available. Inventory every linked
   supplement and protocol separately. Record version, URL, fetch date, access rights and raw file digest.
   Retain permitted originals outside the public tree. Keep source identifiers, permitted excerpts, locators
   and hashes in the public evidence record. Record abstract-only, unavailable and unreadable sources explicitly.
3. Resolve the XML element or the supplementary file, page, table, row, column path and footnote. Preserve
   each contiguous span separately, including the context. Check both against the source. A reviewer checks
   merged headings, denominators and signs against the displayed table. Unreadable images stay open. Never
   estimate a value from the height of a bar.
4. Give each reported pairwise comparison its own result and binding. A study reporting A against C and B
   against C supplies no A against B estimate. Preserve the analysis set, assignment or treatment received,
   group and reference group, endpoint definition, time origin, horizon, interval, test and multiplicity plan.
5. For overall survival (OS), record events, follow-up, cut, maturity, crossover and subsequent treatment where
   reported. Keep the randomised estimate distinct from an adjusted estimate and state the latter's assumptions.
   For harms, extract grade 3 or higher, fatal events, serious events and discontinuations by arm, attribution,
   denominator and observation window. Keep the authors' grade ranges intact.
6. Extract null strata alongside positive strata, prespecification and the actual interaction test. An author's
   statement about consistency can be recorded without a test. It cannot supply one. For patient-reported
   outcomes and quality of life, retain the instrument, direction, time point, baseline, completion by arm
   and missing-data method. Record a meaningful-change threshold only when the source gives it.
7. Link a later cut with `supersedes` only for the same question. Check cohort, contrast, endpoint, clock,
   landmark and analysis. Preserve distinct landmarks and sibling subgroups. Route incompatible estimates
   to review. Point current claims to the latest comparable cut and keep earlier values accessible as history.

**Acceptance test.** Start with the existing [stage III lung model](../src/data/reasoning/nsclc-stage3/decision.ts)
and its `siii-pacific` option. For a proposed safety line, locate
[PACIFIC Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/#T1), the grade 3/4 row, the columns for
unknown PD-L1 status and the durvalumab and placebo denominators. Bind the all-cause counts to the people
who received treatment and keep the event window. Swapping adjacent columns, dropping the window footnote or
relabelling the row as all events of grade 3 or higher must fail even when every digit occurs in the article.

### 2. Keep the argument open to challenge

**End state.** The semi-formal kernel can explain why a claim applies, why its certainty fell and what evidence
would change it. A conclusion can remain disputed. Two options can remain incomparable.

**Milestone 19.** [Situation](../src/lib/reasoning/situation.ts) represents populations in a controlled
vocabulary. [ArgumentGraph](../src/lib/reasoning/argument.ts) compares bindings with claims, follows premises
and counts connected groups of supporting results linked by shared cohorts. The
[reasoner](../src/lib/reasoning/reasoner.ts) records GRADE-style downgrades, checks comparisons and audits
supersession. `AtomicValues` accepts strings and numbers by key. A binding can name an assay in text.
Neither representation alone establishes how, when or on which specimen a value was measured.

**Build next.** Give the kernel the following explicit contracts.

- **Population.** Treat the `Situation` lattice as sets of possible clinical states, ordered by inclusion.
  The meet is their intersection. Preserve disjunctions as unions of complete branches so that a false
  match cannot be assembled from incompatible branches. An omitted criterion leaves a study branch
  unrestricted on that dimension. An omitted patient answer leaves the fact unknown. A missing protocol
  clause leaves its scope unverified. Reject contradictory facts for reconciliation before matching.
  A complete match on any branch suffices for situation fit. Contradiction on every branch excludes.
  Otherwise return the unresolved dimensions of the viable branches.
- **Measurement.** Associate each atomic value with a quantity, unit, time, specimen, site, method, source
  and validity status. Store the PD-L1 clone, scoring system, cell population and cut separately. Require
  explicit evidence for interchangeability. Keep germline and tumour results distinct. Preserve HER2
  immunohistochemistry (IHC) 2+ pending in situ hybridisation (ISH), discordant mismatch repair and
  microsatellite tests, and partial DNA/RNA fusion results as unresolved where the branch needs confirmation.
  Name the missing test. Never turn an untested result into a negative one.
- **Argument.** Bind each result to population, arms, regimen, assay, endpoint and clock. Record support or
  dispute, inference type and a note for each gap. A translation to another setting needs a premise and
  explicit assumption. An absence claim needs a dated search, its scope and what was found. A failed fetch
  establishes a gap in access.
- **Independence and certainty.** Resolve nested, pooled and partially overlapping cohorts before counting
  independent support. Disclose uncertain overlap. A follow-up cannot replicate its own trial. Show the
  starting design, risk of bias, inconsistency, indirectness, imprecision and inherited limitations, each
  with a reason and evidence keys. Distinguish certainty about an observed rate from certainty about a
  comparative effect. Recheck uncontrolled evidence flagged by the [contradiction audit](../src/lib/reasoning/contradictions.ts).
- **Objections.** A rebutting defeater disputes the conclusion, an undermining one challenges a source or
  premise, and an undercutting one challenges the inference. Keep open and accepted residual doubts visible.
  Resolution requires evidence. Reopen affected conclusions when that evidence changes.
- **Choice.** Put survival, symptoms, serious harms, time in care and treatment burden side by side. Preserve
  the direction and certainty of each comparison. Show direct superiority only for an identifiable, supported
  contrast. Label indirect evidence and its assumptions. Where comparable, retain all options for which no
  alternative is at least as good on every selected outcome and better on one. Unknown outcomes block that
  conclusion. Preferences can change the display order. They cannot alter a grade or cancel a safety finding.

**Acceptance test.** Add a second report of the same cohort, an exploratory stratum and an uncontrolled series.
None may manufacture independent replication or a head-to-head result. Resolve a disputed premise, then
withdraw its supporting source. Every dependent explanation must show the reopened doubt.

### 3. Replay care and check the whole person

**End state.** A board can replay a sequence of visits and explain the change between them. It can also hold
the clinical facts fixed and replay a new edition of the literature. Those two questions need separate clocks.

**Milestone 19.** [Decision evaluation](../src/lib/reasoning/decision.ts) already accepts measured facts and
prior lines. [Plan validation](../src/lib/reasoning/reasoner.ts), [patient safety](../src/lib/reasoning/patient-safety.ts),
[acquired resistance](../src/lib/reasoning/acquired-resistance.ts) and the [tumour board](../src/lib/reasoning/tumor-board.ts)
check different parts of the history. [Historical evidence replay](../src/lib/reasoning/as-of.ts) works at
publication-year precision. The [browser safety implementation](../src/components/ReasoningWorkbenchSafety.ts)
has separate lists and rules. Eval v6 passed 267/270 checks. The v10 inducer and inhibitor probe passed
118/278 observations.

**Build next.** Keep an ordered, local event history of observations, treatment starts and stops, reasons for
stopping, response, progression, toxicity, new specimens, procedures and radiotherapy fields. Each event has
an effective time and a time it became known. A correction points to the original event. At each visit,
derive active medicines, earlier exposure by drug, class and payload, cumulative exposure where known,
time since treatment, resistance evidence and unresolved facts. Never infer class exhaustion from exposure
alone. Test progression, intolerance and completion as distinct histories. Reconcile conflicting or stale
measurements before using them.

Compile each reviewed safety rule once. Its inputs identify the product, formulation, treatment phase,
co-administered regimen, exposure window, required measurement and source clause. Its outputs name the
affected option, triggering facts, severity, missing checks, clinical review needed and basis.

| Rule family | Required distinction | Failure to test |
| --- | --- | --- |
| Drug interactions | Substrate, interacting medicine, mechanism, direction and strength. Cover CYP3A4 inducers and inhibitors, CYP2D6, P-gp, CYP2C8, CYP1A2, acid reducers and explicit warfarin INR instructions. | An interacting drug inside a combination escapes a check that fires for the same separate prescription. A generic anticoagulant is silently treated as warfarin. |
| Organ and blood counts | Product-specific renal and hepatic measures, units, strict or inclusive cut, baseline or cycle, and neutrophil and platelet floors. Keep creatinine clearance and eGFR distinct, and Child-Pugh class separate from bilirubin measures. | A band straddling a threshold passes. A protocol exclusion or adverse event rate becomes a dosing rule. |
| Comorbidity and prior care | Relevant cardiac, pulmonary, neurological and infection history, prior exposure, pregnancy, fertility and radiotherapy site, field overlap and timing. | A warning disappears on a later line. A pelvic rule fires for an unrelated site. Missing dose or field history becomes reassurance. |
| Transferability | Quote protocol limits by cohort, including age, performance scale, kidney and cardiac function and central nervous system involvement. Keep recorded entry criteria distinct from who enrolled and who entered an analysis. | An exclusion becomes a contraindication. One registration supplies another trial's bounds in a pooled cohort. |

Preserve `applies`, `ineligible` and `undetermined` for model fit. Keep warning, hold and contraindication
distinct and show how each affects the options presented. Report unread facts. Keep
[protocol fit](../src/lib/reasoning/enrolment-envelope.ts) separate as `inside`, `outside`, `unknown` or
`not-stated` per criterion. A missing rule cannot certify safety. A trial site must confirm actual eligibility.

**Acceptance test.** Target 100% agreement on the declared cases between the server evaluator used at build
time and the browser. Compare triggers, negative controls, option, drugs, severity, source, missing facts and
next questions. Feed the same measured values to both. The current v10 safety fixture passes `atoms` only to
the reference evaluator. Extend the browser input and the test together, retaining cases in which only a
band is known. Test immediately below, on and above each sourced boundary, plus absent and conflicting values.
Require the expected positive finding independently. Two silent implementations can agree and both be wrong.

### 4. Compile every public view from the same argument

**End state.** A patient can move from Ask OnCo to a trial, an aid and a cancer hub without changing the
population, estimate, certainty or caveat attached to a claim. Each view can use different words. Every view
can identify the same underlying decision and evidence edition.

**Milestone 19.** The [decision compiler](../src/lib/reasoning/decision-compiler.ts) generates cards and a
browser program, supports several models per aid and finds an answer path to demonstrate that each card is
reachable. The [projection kernel](../src/lib/reasoning/projection.ts) supplies shared evidence fields.
[Ask](../src/lib/reasoning/ask-reasoning-build.ts) builds a compact index. Compiling the classic aids completes
one migration. It leaves the work of checking all authored prose, tables and final rendered outputs.

**Build next.** Test the [migration contract](REIMAGINING-ONCO.md) on the exported product.
Give each clinical sentence a public identity and each numeric slot a result id, field path, group, unit,
time point, rounding rule and permitted derivation. Bind quotations to exact spans. Keep editorial judgements
labelled. A number appearing somewhere in a cited paper is insufficient. Require the right field in the
right analysis. Withhold an unsupported figure and explain what is missing.

| Consumer | Reads from the common projection | Check in the finished output |
| --- | --- | --- |
| `/tools/` and `/for-me/` | Situation branches, missing facts, prerequisites, safety rules, ordered cards | Complete and partial answers preserve the reviewed order and uncertainty. A coverage gap cannot become a stop instruction. |
| `/cancers/`, evidence pages, `/trials/`, `/drugs/`, `/protocols/` | Current comparisons, cohorts, safety findings, evidence grades, local statements, history | Same group, clock, source and caveats everywhere a result appears. Uncovered sections say what was checked. |
| Sequencing tables and Ask OnCo | Prior-line constraints, directness, disputed findings, current result ids | A cross-trial pair stays unranked. An ambiguous question elicits clarification or abstention. Test retrieval with curated question pairs disabled. |
| Static reasoning and Proof APIs, WebMCP | Versioned public projections and proof references | Each public answer resolves to the same graph and release. No interface can read a private session. |

Run the full graph at build time. Send a validated subset of branches, parent links and rules for the chosen
topic before private entry begins. Keep answers and local search in memory. Use no answer-dependent fetches,
URLs, analytics, error reports or persistent storage. Make external navigation explicit. A public link can
identify a topic even if it contains no answers. Offer an offline package for independent or private replay.

**Acceptance test.** Render the smallest relevant page alongside a busy hub. Enumerate finite answer sets
where feasible, then check witnesses, omissions and adversarial paths for larger models. Compare visible
text, order, source links and proof references after hydration. Inspect network traffic for answer-dependent
requests. Measure [exported HTML including hydration](../scripts/page-weight.ts) and separately account for
referenced scripts and data. Cut duplicate payloads and load audit detail separately from the initial page.
Keep the caution and source link in the initial answer. Never raise a ceiling to absorb a feature.

### 5. Track authority, indication and jurisdiction over time

**End state.** A guideline panel can ask what changed in a particular indication, which trial supports the
recommendation, where the panel used judgement and which local answers need review. A patient can distinguish
authorisation, a guideline recommendation, funding conditions and practical access.

**Milestone 19.** The [regulatory chain](../src/data/reasoning/regulatory.ts) records FDA, EMA and NICE
versions, statuses and dependencies. The [statement registry](../src/lib/reasoning/statements.ts) derives
`StatementRecord` entries from quotations, hashes their raw and normalised text, compares snapshots and
replays status changes. Eval v10 still tests for unannotated differences between option branches and the scope
of their cited authorities.

**Build next.** Fetch FDA label text from DailyMed XML, EMA EPAR product information, and NICE technology
appraisals (TA) and guidelines (NG). Give each clause a versioned source record. Retain issuer, jurisdiction,
document and section, language, original wording, URL, source-file hash, excerpt hashes, checked date,
effective date at its original precision and replacement history. Reference that record wherever it is quoted.
Keep translations separate. Extend the authority and jurisdiction schemas before adding Japanese PMDA,
Australian PBAC and Canadian CADTH material. Record the role of each document. A reimbursement assessment
cannot establish marketing authorisation or an individual's coverage.

Automatically compare each branch with the clause's cancer, setting, line, regimen, assay, threshold and prior treatment.
Classify a mismatch as narrower, broader, disjoint, cross-jurisdictional or unresolved. Require a source and
editorial rationale for any extrapolation. Compare a changed clause with its predecessor even when the URL
and displayed update date are unchanged. A fetch failure marks freshness unknown. A confirmed withdrawal or
new safety restriction invalidates dependent current assertions in the affected scope and opens an urgent
review. Preserve the previous edition for historical replay. A reviewer must approve the interpretation
before replacement wording enters the current edition.

**Acceptance test.** Replay a simulated change to the English PACIFIC recommendation. The English access
sentence and its proofs must change. The trial measurements, [US label](https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/8baba4ea-2855-42fa-9bd9-5a7548d4cec3.xml)
and [European indication](https://www.ema.europa.eu/en/medicines/human/EPAR/imfinzi) must keep their own
versions. A changed source at a stable address must enter review even if no publication date moved.

### 6. Make a rendered answer independently verifiable

**End state.** An auditor with public materials can reproduce a card, identify a substituted cell or omitted
caveat, and locate the first release in which the change appeared. The audit never requires a patient history.

**Milestone 19.** [Lineage](../src/lib/reasoning/lineage.ts) walks outputs to claims, evidence, extraction
and sources. [ProofBundle v1](../src/lib/reasoning/proof.ts) hashes an output, claim statements and tiers,
open defeater ids, result and context spans, statement records and source references. It folds sorted,
deduplicated SHA-256 leaf hashes into a Merkle root. The graph hash is checked separately. The verifier rebuilds
the bundle against the graph, so removing an expected leaf can be detected even after recomputing the root.

For a card the output digest covers the stored card record. It does not capture the final browser rendering
or establish that a stored span belongs to the right cell in the publisher's file. The
[proof handle](../src/lib/reasoning/proof-handle.ts) points to a static bundle. The full graph verifier runs
on the build side. These boundaries matter when interpreting the 5,043 verified bundles.

**Build next.** Version the proof format and retain a verifier for previous releases. Publish a schema,
canonicalisation rules, public test vectors and a deterministic independent browser verifier. Use the same public
ids through [WebMCP](../src/lib/webmcp-tools.ts) and the [Proof API](../scripts/build-proof-api.ts).

1. Pin the release using a signed manifest and an independently archived digest. Bind the graph, compiler,
   rule set, source inventory and public projection versions. A root delivered with the file it authenticates
   needs an independent reference to detect replacement of both.
2. Resolve the public output id in `/api/v1/reasoning/proofs/manifest.json`. Fetch the corresponding
   `/api/v1/reasoning/proofs/proofs/<root>.json`. Check the release identity, graph hash and inclusion of
   that output in the manifest. Keep unrelated changes out of an individual output's content root.
3. Commit to the ordered public text and slots, locale, branch predicates, dependencies, population bindings,
   derivations, grade ledger, objections and source locators. Store order explicitly because sorting Merkle
   leaves erases order. Replay the public rule with synthetic witness answers. Compare the visible text,
   including units and caveats, with the expected rendering. Keep personal values and even their hashes out
   of the published artefact.
4. Recompute the file and passage hashes from the permitted source edition. Re-extract the row with headers
   and footnotes or the exact XML or guidance clause. Compare the typed value and its scope. Report
   **bundle integrity**, **rendering reproduced**, **source matched** and **source still current** separately.
   If access is restricted, return *source unavailable* for that check. A valid local copy cannot settle it.
5. Traverse reverse dependencies on any new cut, correction or label change. Extend `impactOfResult` and
   statement diffs through every decision, slot, table, search entry, page and proof. Publish the old and new
   roots, affected ids, change reason, reviewer disposition and release status. Compare actual changed outputs
   with the predicted set. Investigate both missing changes and changes outside it.

**Acceptance test.** Replace a denominator, remove a residual doubt, reorder cards, change a rule without
changing its current example, and serve an old bundle under a new manifest. Each fault must be identified.
An unrelated edit may move the graph hash while leaving the tested card's content root stable.

### 7. Evaluate against real questions and adversarial changes

**End state.** Every release reports how well OnCo answered questions people actually asked, when it
abstained appropriately, which important caveats it missed and where the sample is too small to judge.

**Milestone 19.** The supplied runs passed validation, type checking and lint. Eval v4 passed 157/157,
strict vignettes 220/220 with 5,954/5,954 assertions, v7 123/123, v8 16/16 and v9 15/15. The
[multicancer suite](../src/lib/reasoning/eval-real-world-multicancer.ts) passed 17/17 with zero leaks.
Its cases use synthetic public trial populations. The [breast real-world suite](../src/lib/reasoning/eval-real-world.ts)
passed 13/15 and also uses public trial populations. Neither score establishes performance on an independently
sampled set of patient questions.

**Build next.** Keep the suites separate. Freeze passing checks and document each failure, its clinical
consequence and the change that would resolve it. Use an independently reviewed answer key that specifies
required evidence and unacceptable assertions, allowing several clinically defensible explanations.

| Frontier | Question under test | Proposed release condition |
| --- | --- | --- |
| [v10](../src/lib/reasoning/eval-v10-clinical-rigor.ts), measured 0/15 | Do both evaluators catch the interaction, laboratory and assay cases? Are evidence grading, local scope, trial coverage, prior suites and page budgets sound? | Target 15/15. Every observation in every probe passes, including negative controls. Remove a known-gap declaration only when its probe passes. |
| v11, proposed | Can an independent reviewer reconstruct answers from full reports and supplements and detect a wrong population, cut, cell, clock, missing harm or changed clause? | Freeze a source-labelled set before tuning. Require every critical mutation to be caught, successful replay of unchanged controls and no regression in v10. |
| v12, proposed | Can patients and clinicians recognise what is known, uncertain and still worth asking across specialties, visits and jurisdictions? | Run the held-out real-question benchmark below. Require independent adjudication, no unresolved critical safety errors, results by stratum and no regression in v10 or v11. |

The [v10 runner](../scripts/reasoning/eval-v10.ts) can exit successfully while declared gaps score zero.
Its page probe samples live HTTP responses and rendered hub sections. The supplied **15/15 built routes**
under budget are a different observation. Report the build revision and the sampled deployment separately.
Do not infer that all live routes failed from a failed composite probe.

**Acceptance test.** Replay the PACIFIC question with the PD-L1 report missing, then with a documented
result below the local threshold. Require the first answer to ask for the report and the second to explain
the scope of the recommendation. Both must preserve the trial's original entry criteria. Have reviewers
score the change without seeing which system version wrote each answer. Count the pair as one synthetic
test family and exclude it from the real-question total.

## Full-text ingestion and multicancer evaluation programme

### Measure reading, extraction and use separately

The [ingestion audit](../scripts/reasoning/ingestion-audit.ts) weights applicable extraction checks at 70%
and the links from key results into the graph at 30%. It averages over papers with results. Adding a first,
incomplete extraction can lower the mean while expanding coverage. Report the fixed Milestone 19 groups
alongside the growing corpus, with additions, corrections, exclusions and changed denominators itemised.
The checklist values are mean scores out of 100. Full-text reading needs a separate count.

| Measure | Milestone 19 | Proposed target or action |
| --- | --- | --- |
| Corpus yield and claim-cited yield | 64.8 and 73.5 | Reach at least 85/100 across the corpus. Report the claim-cited score separately. |
| Trial papers with no extracted result | 691 | Review every paper. Extract every supportable result and publish the remaining count and reasons. |
| Primary efficacy and survival | 73.6 across 1,265 papers and 56.3 across 977 | Recover primary tests, maturity and follow-up. Explain missing OS. |
| Safety and subgroups | 42.9 and 12.2, each across 977 papers | Reach at least 80/100 for safety and 50/100 for subgroups. Audit missing harms and untested interactions separately. |
| Typing and supersession | 71.0 across 1,094 papers and 77.1 across 463 | Review clocks, intervals, margins and comparable cuts. |
| Provenance and defeaters | 82.0 and 76.6, each across 1,265 papers | Check cohort size, registration and the basis of each caveat. |
| Clinical results missing a link | 7,466 without an id, 418 identified but unbound, 355 bound but uncited | Start with the 603 key results missing at least one link. They overlap these categories. Never add them to the total. |
| Decision-linked phase 3 or 2/3 trials with a qualifying envelope | 50/374 | Reach at least 200/374, then at least 340/374. Also measure each criterion and the changing live denominator. |
| Named PD-L1 assay | 24/124 results | Target 124/124. Check the 100 outstanding results against the methods and supplements of 34 papers. |
| HER2 reflex, method concordance and inducer/inhibitor checks | 0/102, 57/90 and 118/278 observations | Pass every observation on the frozen set and the expanded run. These counts include tests of behaviour. |

Track a second inventory per specialty. Count publications identified, abstracts read, complete bodies read,
supplements listed, obtained and reviewed, results checked against a source, bindings accepted, claims citing
them and public outputs reached. Show inaccessible material and genuinely unreported outcomes in separate
columns. A paper earns credit for a reviewed body even if an appendix is blocked. The appendix stays open.
Record the blocker and the next route to try. If a source never states a clone, the result stays unresolved
and the target remains unmet.

### Run each wave in parallel, integrate by trial

Run **six to eight specialty cohorts per wave**. Draw from thoracic, gastrointestinal (GI), genitourinary
(GU), haematology, gynaecology, central nervous system (CNS), rare cancers and breast. Rotate the subspecialties
within each group. Include both common decisions and cases the graph cannot yet answer.

1. **Assign by trial family.** Freeze the base revision, publication identities, registrations, shared cohorts
   and outstanding questions. Give a pooled analysis one owner. Reconcile several papers on the same people
   together. Keep separate queues for the 691 papers outside the yield mean, high-impact thin extractions,
   key unlinked results and under-represented settings. A ranking over scored papers cannot find the first queue.
2. **Read once for several uses.** The article reviewer supplies a source inventory, paired results, harms,
   assay methods, caveats and a proposed protocol match. A second reviewer checks the actual cells and methods,
   including null findings. Record which new distinction would have changed a reader's answer. Use it to write
   a public synthetic regression and to identify topics for independent sampling.
3. **Keep additions disjoint.** Use proposed batches `src/data/paper-results-fulltext-*.json`,
   `src/data/reasoning/ingestion-backfill-*.ts` and `src/data/reasoning/envelopes-wave*.ts`. Amend an existing
   result in its owning file when it needs an id or corrected field. For a DOI-only meeting update, preserve
   the verified quotation and its status until a PMID resolves. Never assign a borrowed PMID.
4. **Integrate serially.** One integrator registers reviewed additions in
   [paper-results.ts](../src/data/paper-results.ts) and the [slice registry](../src/data/reasoning/index.ts).
   Check identity and semantic duplicates, including copies with different ids. Bind only what the vocabulary
   can express. Send missing schema support to product review. A new file alone changes no output.
5. **Unify envelope consumption.** Start with the 308 uncovered trials already linked to a cohort and NCT id.
   Verify the registration, protocol version, eligibility text and inclusion or exclusion direction. The
   board reads Waves 15 and 16 alongside inline envelopes. The v10 coverage test counts qualifying Wave 16
   and inline entries. Introduce one reviewed registry for both readers, retaining source validation and
   one vote per trial. Reproduce the old counts on the old inputs and explain any change from reclassification
   separately from new extraction. Retain the original v10 threshold of at least half the eligible trials.
6. **Check the merged result on Modal.** Follow the [workflow gates](INGESTION-WORKFLOW.md) for deduplication,
   result validation, reasoning lint, paper identity, lineage, freshness, strict vignettes, tone, corpus rules,
   validation, type checking and lint. Rebuild and verify proofs. Run frontier probes and compare the exported
   pages with the expected change list. Attach per-paper and aggregate before and after audits. Keep all
   previous floors. Investigate losses even when a larger cohort improves the overall score.

### Build a Multi-Cancer Real-World Benchmark

**Future target.** At least 100 distinct real patient questions across at least 15 clinical specialties.
Establish a sampling frame with participating patient organisations and clinics before claiming the sample
represents their questions. There is no claim here that these partnerships, permissions or questions already exist.

| Sampling group | Proposed specialty coverage | Example of a distinction to test |
| --- | --- | --- |
| Thoracic | Lung and pleural cancers | Trial entry versus local access after combined treatment |
| GI | Colorectal, upper GI, pancreatic and hepatobiliary cancers | Different treatment lines, clocks, surgery and organ function |
| GU | Prostate, renal and urothelial cancers | Prior exposure, fitness and trial limits |
| Haematology | Leukaemia, lymphoma and myeloma | Resistance, treatment combinations and infection history |
| Gynaecology | Ovarian, endometrial and cervical cancers | Treatment interval, assay discordance and prior radiotherapy |
| CNS | Adult and paediatric neuro-oncology | Pathology, age, performance scales and previous treatment fields |
| Rare cancers | Sarcoma, endocrine and other rare tumours | Small cohorts, single-arm evidence and referral questions |
| Breast | Early and metastatic disease | A change in receptor findings, treatment history and patient priorities |

**Collect independently.** Seek explicit permission for the intended evaluation. The custodian samples real
questions before seeing system answers, keeps the original language and uncertainty, removes identifiers and
screens for re-identification risk. Keep all patient material, including de-identified questions and case-level
output, outside this public repository. Run the frozen export in the custodian's controlled environment.
Publish the method, safe aggregate results and separately authored synthetic reproductions. Never mine private
sessions, search logs or private projects. Until a real question is available, mark the slot unfilled.

**Protect the test.** Predefine strata by specialty, treatment setting, prior care, missing information,
comorbidity, jurisdiction and question type. Include supportive care, harms, survivorship and questions with
no answer in the corpus. Sample consecutive questions within agreed strata and document exclusions. Keep a
representative sample and a deliberately difficult safety set separate. Count a follow-up, paraphrase or
counterfactual within its original question family. Split by family, trial overlap and source edition before
tuning. Keep the holdout outside the authoring group. Allow access to the primary evidence while withholding
the questions, answer key and reviewer decisions.

**Adjudicate against the full text.** Independent clinical and methods reviewers write the acceptable
interpretations, required evidence locations, disallowed inferences, needed clarifications and safety issues
without consulting OnCo's output. Include a patient reviewer for usefulness and clarity. Resolve disagreement
by recorded adjudication or preserve legitimate alternatives. Freeze the evidence date. A later report creates
a second replay with a new answer key. A question with missing evidence can earn credit for a precise abstention.

**Score the decision, then the explanation.** Count a question as passed when the answer meets every required
check and makes no prohibited assertion. Also report incorrect answers, avoidable abstentions, missed warnings,
false alerts, unsupported figures, use of the wrong cohort or cut, jurisdiction errors, missing questions
and proof failures. Show denominators, uncertainty intervals, pooled and equally weighted specialty results,
and warnings for small samples. Never infer clinical benefit from benchmark
accuracy. A critical safety miss blocks the affected release regardless of the average. A question about a
missing result fails if OnCo silently assumes a negative finding, even when it cites the correct paper.

**Keep testing after release.** Clinical reviewers challenge each proposed change with an adjacent cancer,
alternative assay, missing value, changed medicine, reversed treatment order or superseded clause. Record
severity, affected outputs, owner, correction and retest. Move disclosed failures into the regression set and
refresh the independent holdout. Retain the original score and document changes to the sample.

## Working backwards from the release

### Five architectural bets

| Priority | Investment | Decision it unlocks | Change class |
| --- | --- | --- | --- |
| 1 | Read whole trial families, supplements and protocols together | Can a reviewer recover the exact row, both arms and the missing outcomes? | Corpus additions are data. New schema and verification behaviour require product approval. |
| 2 | Treat population, assay, inference and objections as part of every comparison | Does a change of method or cohort leave the right question open? | Bindings and sourced objections are data. Matching, grading and preference logic are product. |
| 3 | Compile one set of longitudinal safety rules for the reference evaluator and browser | Does a change of medicine or prior outcome produce the same justified response in both? | Label and protocol evidence are data. Rule execution, routing and browser behaviour are product. |
| 4 | Bind every public sentence and local clause to a reproducible release | Can an external reviewer catch a wrong cell, and can an editor find every page affected by a correction? | Source snapshots are data. Projection, proof format, verifier and public change views are product. |
| 5 | Maintain independent real-question and adversarial benchmarks | Can the system answer unfamiliar questions and recognise when it should ask for more information? | Standalone evaluation scripts, tests and documentation are neutral. Shared library, ranking and displayed changes are product. |

### Waves 23 to 28

Define the release test first. Wave 28 must reproduce the three [announcement walkthroughs](VISION-PRESS-RELEASE.md)
from a pinned export, with independent reviewers, no transmission of private answers and a public explanation
of limits. The rows below describe proposed dependencies and exit criteria. Every wave continues the specialty
ingestion programme. The product column requires owner approval before release.

| Wave | Corpus and evaluation work | Product work for owner review | Evidence to advance |
| --- | --- | --- | --- |
| 23. Establish the baseline | Freeze the audit queues, start full-text reads for the missing clones and linked protocols, define the sampling frame and seek permission. | Design the common source locator and envelope registry. | Reproduce the Milestone 19 denominators. Demonstrate one trace from a full table and a local clause. Document inaccessible sources. |
| 24. Recover the comparison | Continue the 691-paper queue and the 603 key results. Extract harms, null strata, clocks and updates. | Integrate the envelope registry, assay provenance and pending or discordant states. | Target at least 200/374 qualifying trials and 124/124 named clones. Record shortfalls. Pass the HER2 reflex and method cases before enabling those routes. |
| 25. Replay the next visit | Review drug-specific warnings, laboratory rules and protocol criteria. Freeze v11 source cases. | Compile the clinical timeline, paired interaction rules, organ and blood-count checks, reproductive and radiotherapy review. | Target 100% tested parity with positive and negative controls. Resolve v6 and breast failures and preserve the classic aid results. |
| 26. Check every answer | Extend protocol, regulator and guideline coverage. Adjudicate scope and single-arm findings. | Bind numeric slots and local clauses across views. Enable reviewed trade-offs and change propagation. | Target at least 340/374 trials and v10 at 15/15, including live budget checks after an approved deployment. |
| 27. Reproduce the release | Complete the review of the original paper queue, publish residual gaps and lock independent questions. | Publish rendered proofs, a browser verifier, release manifests and change records. | Target yield of at least 85/100 overall, 80/100 for safety and 50/100 for subgroups. Pass v11 including tamper and unchanged controls. |
| 28. Test the public promise | Run v12 on at least 100 real questions across at least 15 specialties. Publish disaggregated results and limitations. | Review the private visit, board and auditor experiences together, including offline behaviour and access to corrections. | Reproduce all walkthroughs. Require all earlier gates, no unresolved critical safety misses, independent verification and owner approval. |

### Who can release what

Follow [product approval](PRODUCT-APPROVAL.md) and the [executable classifier](../scripts/change-class.ts).
Keep reviewed corpus-only commits separate. Changes under `src/lib/`, components, routes, compiled and
decision tool configurations, and slice `decision.ts` files follow product review. Tests, documentation
and standalone scripts have their own classification. A generated artefact does not exempt a change to
the rules that produce a reader's answer. Extend classification before moving routing into a data path.

For product work, use the proposal process with a preview, matched before and after views, changed decisions,
source checks, budgets and outstanding risks. The owner approves by merging. Verify the released pages and
manifest against the approved revision, then compare the live sample with the build. If verification fails,
pause the affected output, preserve the evidence of failure and restore a reviewed edition only if its
clinical statements remain current. An unmet coverage goal stays visible. The team cannot resolve it by
relaxing a test, treating an unread source as complete or changing an unanswered question into a verdict.
