# Compiling oncology evidence into decisions people can check

*Evergreen systems and epistemic architecture for OnCo. This document defines the ideal end state and its invariants
so that every corpus addition, engine change and evaluation can be designed by working backwards from the finished
system. The [working-backwards announcement](VISION-PRESS-RELEASE.md) describes the reader experience this
architecture delivers.*

Read the [seven pillars](#the-seven-pillars) for the system design, the
[full-text compilation and evaluation architecture](#full-text-compilation-and-multicancer-evaluation) for the
corpus and evidence standards, and [working backwards from the release](#working-backwards-from-the-release) for
the core bets, dependency order and governance rules.

## Executive thesis

Treat oncology decision support as a **verifiable compilation problem over living primary literature**.
Given a clinical question, a record of care, a jurisdiction and a dated edition of the evidence, the system produces
an answer whose claims a reader can challenge separately. When an input changes (a later survival cut, a revised
label, a new biopsy or a change in kidney function), the compiler shows exactly which conclusions change, why they
change and which ones stand.

Consider a patient who cannot find a PD-L1 result after chemoradiotherapy. The
[PACIFIC investigators](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/) describe enrolment without a
PD-L1 restriction. [NICE TA798, recommendation 1.1](https://www.nice.org.uk/guidance/ta798/chapter/1-Recommendations)
specifies a PD-L1 threshold. Both statements are true. If one Boolean answers *eligible?*, the system has already
lost something a clinician and patient need to know.

The compiler therefore separates six distinct questions in every answer.

| Reader's question | What must travel with the answer | What can change it |
| --- | --- | --- |
| What was measured? | Exact comparison, population, clock, estimate, uncertainty, source cells | New comparable analysis, correction or retraction |
| How far can we trust the inference? | Claim, supporting and opposing evidence, assumptions, unresolved doubts | New evidence, revised assessment of bias or directness |
| Would the study have admitted this person? | Criterion, protocol version, matching fact, missing information | Better protocol evidence or a new fact |
| What still needs clinical review? | Prior lines, assay conflicts, safety findings, omitted checks | A dated measurement, exposure or safety notice |
| What does the local authority say? | Jurisdiction, indication, conditions, date and verbatim clause | A change in scope, status or guidance |
| What matters to the person? | Outcomes they value, burdens they wish to avoid, unresolved trade-offs | Their preferences |

Editors own clinical interpretation. Software checks identities, constraints, lineage and dependencies. Patients and
clinicians own the decision. Cryptographic and logical verification establishes that a conclusion follows the
recorded rules and sources; independent clinical reviewers still judge whether the rules are sound and whether the
underlying evidence is complete.

The central architectural risk in any compiled knowledge system is internal consistency over incomplete evidence:
every surface can agree on the same thin extraction. The design prevents this by placing an independent check at
every boundary: from primary document to structured measurement, measurement to argument, argument to whole-person
clinical context, and rendered public output back to the original source.

## The seven pillars

### 1. Compile primary reports, supplements and protocols

**Goal.** A reader can select any figure and recover the exact cells, column headings, population, footnotes and
analysis behind it. An editor can see what the team read, could not obtain, could not interpret or found absent in
the report. These are distinct states, even when none supplies a number.

**Design and invariants.** Every trial family enters the corpus through a repeatable path from raw source bytes to
structured measurements:

1. **Resolve and group by trial family.** Resolve every publication through Europe PMC, PubMed or Crossref, read the
   abstract and verify trial registration and study role. Group reports by trial and cohort, distinguishing the
   primary paper, survival update, subgroup analysis, safety report, protocol, correction and pooled analysis.
   Supplement the owning record rather than creating parallel copies.
2. **Inventory full text and supplements.** Retrieve the full article as JATS XML from Europe PMC or PMC where open,
   and inventory every linked supplement and protocol separately. Record version, URL, fetch date, access rights and
   raw file digest. Retain permitted originals outside the public tree while keeping source identifiers, permitted
   excerpts, locators and hashes in the public evidence record. Mark abstract-only, unavailable and unreadable
   sources explicitly.
3. **Locate exact cells and footnotes.** Bind every extracted value to an XML element or a supplementary file, page,
   table, row, column path and footnote. Preserve each contiguous source span and its context span separately and
   verify both against the source bytes. Reviewers check merged headings, denominators and signs against the
   displayed table. Unreadable image tables stay open; values are never estimated from chart geometry.
4. **One pairwise comparison per result.** When a trial has three or more arms, record each reported pairwise
   comparison as its own result and binding. A study reporting A against C and B against C supplies no A against B
   estimate. Preserve the analysis set, assignment versus treatment received, group and reference group, endpoint
   definition, time origin, horizon, interval, statistical test and multiplicity plan.
5. **Survival maturity and full harms.** For overall survival (OS), record events, follow-up, data cut, maturity,
   crossover and subsequent therapy where reported. Keep randomised estimates distinct from adjusted estimates and
   state the latter's assumptions. For harms, extract grade 3 or higher events, fatal events, serious events and
   discontinuations by arm, attribution, denominator and observation window, keeping the authors' grade ranges
   intact.
6. **Subgroups, null strata and patient-reported outcomes.** Extract null strata alongside positive strata,
   prespecification and the actual interaction test. An author's narrative statement about consistency is recorded
   as such and never promoted into an interaction test. For quality of life and patient-reported outcomes, retain
   the instrument, direction, time point, baseline, completion by arm and missing-data method; record a
   meaningful-change threshold only when the source states one.
7. **Comparable supersession.** Link a later cut with `supersedes` only when it answers the same question: matching
   cohort, contrast, endpoint family, time origin, landmark and analysis. Preserve distinct landmarks and sibling
   subgroups; route incompatible estimates to review. Current claims cite the latest comparable cut while earlier
   cuts remain accessible as history.

**Acceptance test.** For a safety line on a stage III lung cancer card, trace the figure to
[PACIFIC Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/#T1), the grade 3/4 row, the unknown PD-L1
columns, both treatment-received denominators and the observation-window footnote. Swapping adjacent columns,
dropping the window footnote or relabelling the row as all events of grade 3 or higher must fail verification even
when every digit appears somewhere in the article.

### 2. Keep the argument open to challenge

**Goal.** The semi-formal epistemic kernel explains why a claim applies, why its certainty fell and what evidence
would change it. A conclusion can remain disputed, and two options can remain incomparable.

**Design and invariants.** The kernel enforces six explicit contracts:

- **Population lattice.** Represent clinical populations as sets of states ordered by inclusion, with meet as
  intersection. Preserve disjunctions as unions of complete branches so a false match can never be assembled from
  incompatible branches. An omitted criterion leaves a study branch unrestricted on that dimension; an omitted
  patient answer leaves the fact unknown; a missing protocol clause leaves its scope unverified. Contradictory
  patient facts trigger reconciliation before matching. A complete match on any branch yields `applies`;
  contradiction on every branch yields `ineligible`; otherwise return `undetermined` with the unresolved dimensions
  of the viable branches.
- **Measurement provenance.** Associate each atomic value with a quantity, unit, time, specimen, site, assay method,
  source and validity status. Store PD-L1 antibody clone, scoring system, cell population and threshold separately,
  requiring explicit evidence for interchangeability. Keep germline and tumour genetics distinct. Hold equivocal
  HER2 immunohistochemistry (IHC) 2+ pending in situ hybridisation (ISH), discordant mismatch repair and
  microsatellite tests, and partial DNA/RNA fusion calls as `undetermined` wherever confirmation is required, naming
  the missing test. Never turn an untested result into a negative one.
- **Typed argumentation.** Bind every result to population, arms, regimen, assay, endpoint and clock. Record support
  or dispute, inference type and an explicit applicability note for every gap between trial population and claim
  scope. Extrapolation to another setting requires a stated premise and assumption. An absence-of-evidence claim
  requires a dated search, its scope and what was found; a failed fetch records an access gap, not absence of
  evidence.
- **Independence and certainty.** Resolve nested, pooled and partially overlapping cohorts before counting
  independent replication, disclosing uncertain overlap. A later follow-up cannot replicate its own trial. Compute
  GRADE-style certainty transparently from starting design, risk of bias, inconsistency, indirectness, imprecision
  and inherited premise limitations, each with explicit reasons and evidence keys. Distinguish certainty about an
  observed rate from certainty about a comparative effect, and prevent uncontrolled single-arm cohorts from being
  graded as comparative certainty.
- **Structured objections.** Distinguish rebutting defeaters (disputing the conclusion), undermining defeaters
  (challenging a source or premise) and undercutting defeaters (challenging the inference). Keep both open and
  accepted residual doubts visible. Resolving a defeater requires cited evidence, and withdrawing or changing that
  evidence automatically reopens dependent conclusions.
- **Multi-objective choice.** Display survival, symptoms, serious harms, time in care and treatment burden side by
  side, preserving direction and certainty for every comparison. Show direct superiority only for an identifiable,
  randomised contrast on co-applicable populations; label indirect comparisons and their assumptions. Where options
  are comparable, retain all Pareto-undominated choices on the selected outcomes, blocking dominance whenever a
  chosen outcome is unknown. Patient preferences reorder presentation and highlight trade-offs; they never alter an
  evidence grade or suppress a safety finding.

**Acceptance test.** Adding a second report of the same cohort, an exploratory subgroup or an uncontrolled series
never manufactures independent replication or a head-to-head ranking. Resolving a disputed premise and then
withdrawing its supporting source automatically reopens the objection on every dependent explanation.

### 3. Replay care and check the whole person

**Goal.** A tumour board can replay a sequence of clinic visits and explain what changed between them, and can
separately hold clinical facts fixed while replaying a new edition of the literature.

**Design and invariants.**

- **Bitemporal care timeline.** Maintain an ordered, local-only event history of observations, treatment starts and
  stops, reasons for stopping, responses, progressions, toxicities, new specimens, procedures and radiotherapy
  fields. Each event carries an effective clinical time and a time it became known; corrections point to the
  original event rather than overwriting it. At each visit, derive active medicines, prior exposure by drug, class
  and payload, cumulative exposure where known, treatment-free intervals, resistance evidence and unresolved facts.
  Never infer class exhaustion from exposure alone: progression, intolerance and planned completion are distinct
  clinical histories. Reconcile stale or conflicting measurements before using them.
- **Single-source mechanistic safety.** Compile every reviewed safety rule once and execute the identical rule set
  in both the build-time reference evaluator and the browser. Each rule specifies product, formulation, route,
  treatment phase, co-administered backbone regimen, exposure window, required measurement and verbatim source
  clause, outputting the affected option, triggering facts, severity, missing checks, required clinical review and
  basis.

| Rule family | Required distinction | Failure mode prevented |
| --- | --- | --- |
| Drug interactions | Substrate, interacting medicine, mechanism, direction and strength across CYP3A4 inducers and inhibitors, CYP2D6, P-gp, CYP2C8, CYP1A2, acid reducers and explicit warfarin INR monitoring instructions. | An interacting drug inside a combination escapes a check that fires for the same separate prescription; a generic anticoagulant is silently treated as warfarin. |
| Organ and blood counts | Product-specific renal and hepatic measures, units, strict versus inclusive thresholds, baseline versus cycle rules, and neutrophil and platelet floors. Keep creatinine clearance distinct from eGFR, and Child-Pugh class distinct from bilirubin thresholds. | A coarse band straddling a drug-specific threshold misses a restriction; a trial exclusion or adverse event rate is mistaken for a dosing rule. |
| Comorbidity and prior care | Cardiac, pulmonary, neurological and infection history, prior exposure, pregnancy, fertility, lactation and radiotherapy anatomical site, field overlap and timing. | A warning disappears on a later line; a pelvic radiation contraindication fires for an unrelated site or stays silent on an unnamed radiation field; missing dose or field history becomes reassurance. |
| Trial transferability | Quoted protocol eligibility limits by cohort, including age, performance scale, kidney and cardiac function and central nervous system involvement. Keep eligibility criteria distinct from who enrolled and who entered an analysis. | A trial exclusion is misread as a clinical contraindication; one trial's registration supplies another trial's limits in a pooled cohort. |

- **Orthogonal verdicts.** Keep four outputs strictly separate: model eligibility (`applies`, `ineligible`,
  `undetermined`), safety severity (`warning`, `hold`, `contraindicated`), unread patient facts, and protocol
  enrolment fit (`inside`, `outside`, `unknown`, `not-stated` per criterion). A missing rule never certifies safety,
  and a trial site always confirms actual eligibility.

**Acceptance test.** The reference evaluator and browser achieve 100% agreement across all declared positive cases,
negative controls, boundary checks (immediately below, on and above every sourced numerical cut), absent facts and
conflicting inputs, matching option, drugs, severity, source basis, missing facts and next questions. Positive
assertions are verified independently so two silent implementations cannot pass by agreeing.

### 4. Compile every public view from the same argument

**Goal.** A reader can move between Ask OnCo, a trial record, a decision aid and a cancer hub without seeing the
population, estimate, certainty or caveat change. Each view adapts wording and detail to its audience while binding
to the same underlying decision and evidence edition.

**Design and invariants.** Every public sentence carries a stable identity, and every rendered numeric slot binds to
a result identifier, field path, group, unit, time point, rounding rule and permitted derivation. Quotations bind
to exact source spans; editorial judgements carry explicit labels. A figure appearing elsewhere in a cited paper is
never sufficient: the compiler requires the matching field in the matching analysis, withholding any unsupported
figure and naming what is missing.

| Surface | Reads from the common projection | Rendered-output invariant |
| --- | --- | --- |
| Decision aids (`/tools/`) and personal filter (`/for-me/`) | Situation branches, missing facts, prerequisites, safety rules, ordered cards | Complete and partial answers preserve reviewed card order and uncertainty. A coverage gap never becomes a stop instruction. |
| Cancer hubs, evidence pages, trials, drugs and protocols | Current comparisons, cohorts, safety findings, certainty grades, local statements, history | Identical group, clock, source and caveats wherever a result appears. Uncovered sections state explicitly what was checked. |
| Sequencing tables and Ask OnCo | Prior-line constraints, directness, disputed findings, current result identifiers | Cross-trial pairs stay unranked. Ambiguous questions elicit clarification or abstention. Retrieval clears quality floors without curated question-pair shortcuts. |
| Static reasoning API, Proof API and WebMCP | Versioned public projections and proof references | Every public answer resolves to the same graph and release. No interface can inspect or exfiltrate a private browser session. |

**Privacy-preserving static execution.** Run the full argument graph at build time. Deliver only the validated subset
of branches, parent links and safety rules for the chosen topic before private entry begins. Keep all user answers
and local searches in memory with zero answer-dependent network requests, URL parameters, logs, analytics, error
reports or persistent storage. Make external navigation explicit, and offer an offline bundle for independent or
air-gapped replay.

**Acceptance test.** Audit both the smallest rare-cancer page and the busiest cancer hub after full static export
and hydration. Verify complete answer tables for finite aids plus witnesses, single-omission paths and adversarial
inputs for larger models. Confirm zero answer-dependent network traffic in offline browser checks. Measure full
transferred page weight (markup, hydration payload and loaded scripts/data) against strict ratchets; when a page
grows too heavy, deduplicate data and move audit detail to on-demand downloads while keeping the caution and source
link on the initial screen, never raising a ceiling to absorb a feature.

### 5. Track authority, indication and jurisdiction over time

**Goal.** A guideline panel can see what changed in an indication, which trial underpins a recommendation, where the
panel exercised judgement and which local answers require review. A patient can distinguish marketing authorisation,
a clinical guideline, a funding condition and practical local access.

**Design and invariants.** Fetch regulatory and guideline text directly from authoritative primary sources: FDA
labels via DailyMed XML, EMA EPAR product information, NICE technology appraisals and clinical guidelines, and
comparable national bodies (such as PMDA, PBAC and CADTH) once their authority and jurisdiction schemas are defined.

- **Versioned clause records.** Give each quoted clause a `StatementRecord` carrying issuer, jurisdiction, document
  and section, language, verbatim text, URL, raw file hash, excerpt hashes, check date, effective date at original
  precision and replacement chain. Keep translations separate from originals and record the legal role of each
  document (a reimbursement appraisal cannot establish marketing authorisation or individual coverage).
- **Automated scope-gap classification.** Compare every decision branch against each cited authority clause on
  cancer, setting, line, regimen, biomarker assay, threshold and prior therapy. Classify mismatches as narrower,
  broader, disjoint, cross-jurisdictional or unresolved, requiring an explicit source and rationale for any
  extrapolation.
- **Change detection and safety propagation.** Diff fetched source bytes against the previous snapshot even when the
  URL and displayed date remain unchanged. A failed fetch marks freshness unknown. A confirmed withdrawal, label
  contraction or new safety restriction invalidates dependent current assertions in the affected scope and opens an
  urgent review queue while preserving earlier editions for historical replay. Replacement wording enters the current
  edition only after editorial review.

**Acceptance test.** Replaying a simulated revision to an English NICE recommendation updates the English access
sentence and its proof bundle while leaving trial measurements, US FDA labels and EMA indications untouched. Any
byte change at a stable source URL enters review even when no publication date moved.

### 6. Make every rendered answer independently verifiable

**Goal.** An independent auditor using only public materials can reproduce a rendered card, detect a substituted
table cell, altered denominator or omitted caveat, and identify the exact release in which a change appeared,
without ever needing a patient history.

**Design and invariants.** Version the `ProofBundle` specification and maintain verifiers for every published format
alongside canonicalisation rules, public test vectors and an independent client-side verifier exposed consistently
through the static Proof API and WebMCP:

1. **Signed, independently archived release manifests.** Pin each release with a signed manifest and an independent
   digest binding graph, compiler, rule set, source inventory and public projection versions so replacing both a
   bundle and its manifest is detectable.
2. **Stable content addressing.** Resolve every public output identifier in the proof manifest to its content-addressed
   bundle. Keep unrelated corpus edits from perturbing an unchanged card's content root while tracking the overall
   release graph hash separately.
3. **Ordered rendering commitments.** Commit to ordered rendered text and bound numeric slots, locale, branch
   predicates, dependencies, population bindings, derivations, certainty ledger, open and residual objections and
   source locators. Record ordering explicitly rather than relying on sorted Merkle leaves. Replaying public rules
   against public witness inputs reproduces visible text, units and caveats with zero personal data or hashes of
   personal data in any published artefact.
4. **Four separate verification verdicts.** Report **bundle integrity**, **rendering reproduced**, **source matched**
   (recomputing file and passage hashes and verifying the extracted table row, headings, footnotes or regulatory
   clause) and **source still current** separately. Restricted-access sources return *source unavailable* rather than
   passing silently on a cached local copy.
5. **Public change-impact propagation.** Traverse reverse dependencies on every new trial cut, correction or label
   change across claims, options, slots, tables, search indices, pages and proofs. Publish old and new roots,
   affected identifiers, change reason, editorial disposition and release status, verifying that actual changed
   outputs match the predicted impact set.

**Acceptance test.** Injecting five faults (a swapped denominator, a removed residual doubt, reordered cards, a rule
change leaving one example unchanged, and a stale bundle served under a newer manifest) must be detected cleanly,
while an unrelated edit elsewhere in the corpus leaves the tested card's content root invariant.

### 7. Evaluate against real questions and adversarial changes

**Goal.** Every release reports transparently how well OnCo answered real clinical questions across specialties,
where it abstained appropriately, which caveats or safety checks it missed and where sample sizes are too small to
generalise.

**Design and invariants.** Maintain three distinct, non-overlapping evaluation layers, freezing passing regression
suites and refusing to lower any floor:

| Evaluation layer | Primary question | Release discipline |
| --- | --- | --- |
| Deterministic clinical rigor | Do both reference and browser evaluators catch all sourced interactions, organ/blood-count boundaries, assay reflex and concordance rules, scope gaps, single-arm overgrades, trial coverage and page budgets? | Every positive check and negative control must pass with zero unexplained regressions; known gaps are retired only when solved honestly. |
| Source-fidelity mutation testing | Can an independent verifier reconstruct answers from full reports, supplements and clauses and catch a swapped cell, wrong population, stale cut, dropped harm, altered clock or changed clause? | Freeze source-labelled fixtures before tuning; catch every critical mutation while replaying unchanged controls cleanly. |
| Independent real-question benchmark | Do patients, carers and clinicians receive accurate, safe, well-caveated answers and precise abstentions across specialties, care timelines and jurisdictions? | Run on an independently collected, held-out real-question cohort; block release on any unresolved critical safety miss regardless of mean score. |

Report build-time measurements and live-deployment measurements separately so a local build improvement is never
confused with a deployed release, and never average away a critical safety failure.

**Acceptance test.** Replay a missing-biomarker scenario alongside a documented sub-threshold scenario: the first
must ask for the missing report, the second must explain local scope boundaries, and both must preserve the trial's
original enrolment criteria. Blinded reviewers score changes without knowing which edition produced each answer, and
synthetic paired scenarios remain strictly separate from real-question totals.

## Full-text compilation and multicancer evaluation

### Measure reading, extraction and clinical use separately

Evaluating corpus depth requires separating three questions that a single average hides: what has been **read** in
full text and supplements, what has been **extracted** into typed structured results, and what is **wired** into
claims, decisions and rendered views. Adding a first partial extraction for an unread paper can expand coverage
while lowering mean extraction yield; therefore report fixed cohorts alongside the growing corpus, separating
additions, corrections, exclusions and denominator shifts.

Track per-specialty inventories across the full lifecycle:

1. Publications identified and identity-resolved (PMID, DOI, trial registration).
2. Abstracts read, complete full-text articles read, and supplements/protocols listed, obtained and reviewed.
3. Extraction yield across all eight checklist dimensions: primary efficacy (interval, test, verbatim span), overall
   survival and maturity, graded harms and discontinuations, subgroup analyses and interaction tests, typing (clocks,
   confidence levels, non-inferiority margins), supersession chains, cohort provenance and defeaters.
4. Wiring completeness from result identifier to typed binding, citing claim and rendered public surface.
5. Qualifying protocol enrolment envelopes per decision-linked phase 3 and phase 2/3 trial, plus per-criterion
   completeness.
6. Explicit separation of inaccessible sources and genuinely unreported outcomes from unreviewed backlog.

Target end-state corpus quality across covered oncology domains: at least 85/100 overall extraction yield, at least
80/100 safety yield, at least 50/100 subgroup yield, complete primary-source verification of assay methods (leaving
genuinely unstated protocol methods explicitly marked rather than guessed), and comprehensive protocol enrolment
envelope coverage across decision-linked trials.

### Parallel specialty ingestion integrated by trial family

Organise full-text ingestion into parallel specialty cohorts drawn across eight sampling groups: thoracic,
gastrointestinal, genitourinary, haematology, gynaecology, central nervous system, rare cancers and breast. Rotate
subspecialties so rare tumours and underrepresented settings receive sustained attention alongside flagship diseases.

1. **Assign by trial family.** Give each trial family and pooled analysis one owner so primary papers, updates,
   subgroup reports, safety analyses and protocols are reconciled together. Maintain distinct queues for unread
   trial papers, thin extractions, unbound load-bearing results and uncovered settings.
2. **Read once for multiple layers.** One deep full-text read produces the source inventory, pairwise efficacy and
   survival outcomes, graded harms, subgroup interactions, assay methods, methodological caveats and verified
   protocol eligibility criteria. A second reviewer verifies cells, denominators, footnotes and null findings.
3. **Keep additions disjoint and serialise integration.** Author new full-text extractions, graph backfills and
   protocol envelopes in isolated additive files per cohort; amend existing records in place only when correcting or
   identifying an existing entry. Keep DOI-only meeting updates as dated verbatim quotations until a PubMed
   identifier resolves. One integrator merges registries, checks semantic duplicates and validates that every new
   entry fits the typed vocabulary.
4. **Unify protocol envelope consumption.** Maintain a single reviewed protocol envelope registry consumed identically
   by the tumour board, decision surfaces and coverage audits, enforcing one vote per trial and strict verbatim
   grounding of every numeric boundary.
5. **Verify every merge remotely.** Run deduplication, result validation, reasoning lint, paper identity, lineage,
   freshness, strict clinical vignettes, tone, corpus rules, static typechecking, linting, proof-bundle checks and
   rendered-page checks on every integration, comparing per-paper and aggregate before/after yields without lowering
   any existing floor.

### Independent Multi-Cancer Real-World Benchmark

To measure real clinical utility beyond synthetic tests, establish an independently governed benchmark of at least
100 distinct real patient questions spanning at least 15 clinical specialties across all eight sampling groups.

| Sampling group | Specialty coverage | Example distinction tested |
| --- | --- | --- |
| Thoracic | Lung and pleural cancers | Trial enrolment criteria versus local access after combined therapy |
| Gastrointestinal | Colorectal, upper GI, pancreatic and hepatobiliary cancers | Treatment lines, time origins, surgical margins and organ function |
| Genitourinary | Prostate, renal, urothelial and germ-cell cancers | Prior exposure, cisplatin fitness and protocol exclusions |
| Haematology | Leukaemia, lymphoma and myeloma | Resistance history, combination backbones and infection screening |
| Gynaecology | Ovarian, endometrial and cervical cancers | Platinum-free interval, assay discordance and prior radiotherapy |
| Central nervous system | Adult and paediatric neuro-oncology | Molecular pathology, age bands, performance scales and radiation fields |
| Rare cancers | Sarcoma, endocrine, cutaneous and rare tumours | Small cohorts, single-arm uncertainty and specialist referral triggers |
| Breast | Early and metastatic disease | Receptor conversion across biopsies, treatment history and patient trade-offs |

- **Independent collection and privacy.** Establish explicit consent and a sampling frame with participating patient
  organisations and clinics before claiming representativeness. A custodian samples real questions before seeing
  system outputs, preserves original phrasing and uncertainty, removes identifiers and screens for re-identification
  risk. All patient material remains strictly outside the public repository; frozen OnCo exports run inside the
  custodian's controlled environment, publishing only methodology, safe aggregate scores and separately authored
  synthetic reproductions. Never mine private sessions or search logs.
- **Stratification and holdout protection.** Stratify by specialty, setting, prior care, missing information,
  comorbidity, jurisdiction and question type, including harms, survivorship, supportive care and out-of-corpus
  questions. Group paraphrases and follow-ups into one question family, split holdouts by family and trial overlap
  before tuning, and keep held-out questions and keys outside the authoring team.
- **Full-text adjudication and strict scoring.** Independent clinical, methods and patient reviewers write acceptable
  interpretations, required source locations, prohibited inferences, needed clarifications and safety findings
  against the frozen evidence date without consulting OnCo's output. Pass requires meeting every positive check with
  zero prohibited assertions; precise abstention earns credit when evidence is genuinely absent, whereas silently
  assuming a negative result fails. Report disaggregated results with denominators, uncertainty intervals, pooled
  and equally weighted specialty means, and explicit small-sample warnings. Never infer clinical benefit from
  benchmark accuracy; block release on any unresolved critical safety miss.
- **Continuous adversarial red-teaming.** Challenge every proposed release with adjacent cancers, alternative assays,
  omitted values, co-prescribed drugs, reversed lines and superseded clauses, migrating discovered failures into
  permanent regression suites while refreshing the independent holdout.

## Working backwards from the release

### Five architectural bets

| Priority | Architectural bet | Capability unlocked | Governance class |
| --- | --- | --- | --- |
| 1 | Compile whole trial families, supplements and protocols together | Reviewers recover exact table cells, both arms, harms, null strata and missing outcomes | Corpus additions are data; schema and verification rules are product |
| 2 | Make population, assay provenance, inference and objections first-class in every comparison | Method changes, discordant tests and cohort boundaries leave the right questions open | Bindings and sourced objections are data; matching, grading and preference rules are product |
| 3 | Compile one unified longitudinal safety and trajectory engine for server and browser | Changes in medicines, organ function, blood counts or prior lines produce identical justified outputs everywhere | Label and protocol facts are data; rule execution, routing and browser logic are product |
| 4 | Bind every public sentence, numeric slot and regulatory clause to a verifiable release | External auditors catch swapped cells and editors trace every page affected by a change | Source snapshots are data; projection, proof format, verifier and public change logs are product |
| 5 | Maintain independent real-question and adversarial multicancer benchmarks | Releases are judged on unfamiliar clinical questions and honest abstention across specialties | Standalone evaluation suites and documentation are neutral; shared library and ranking changes are product |

### Dependency sequence to the release bar

Define the release test first: reproduce the patient/carer, tumour-board and independent-auditor walkthroughs in the
[announcement](VISION-PRESS-RELEASE.md) from a pinned static export, with zero transmission of private answers,
independent verification and a public accounting of residual gaps. Work backwards through six dependency stages,
running parallel specialty full-text ingestion continuously throughout:

1. **Source and locator foundation.** Establish exact document, table-cell, supplement and protocol inventories plus
   one unified protocol envelope registry and explicit inaccessible-source tracking.
2. **Comparison and assay provenance.** Close full-text assay provenance, equivocal reflex holds, discordant-method
   reconciliation, graded harms, null strata, interaction tests and comparable supersession chains.
3. **Longitudinal trajectory and unified safety.** Compile the bitemporal care timeline and single-source mechanistic
   safety engine (drug interactions, drug-specific organ and blood-count thresholds, comorbidity, reproductive and
   radiotherapy rules) with 100% tested server/browser parity.
4. **Bound projections and living regulatory clauses.** Bind every public numeric slot and verbatim regulatory or
   guideline clause across all surfaces, adjudicate scope and single-arm gaps, enable multi-objective trade-offs and
   wire automated change-impact propagation.
5. **Independent cryptographic verification.** Publish versioned rendered-output proofs, signed release manifests, an
   independent browser verifier and public change histories, verified by source-fidelity mutation suites.
6. **Public release proof.** Execute the held-out independent real-question multicancer benchmark, publish
   disaggregated results and residual gaps, verify offline privacy and page-weight budgets on the deployed build, and
   obtain owner sign-off.

### Release governance

Follow [product approval](PRODUCT-APPROVAL.md) and the [executable change classifier](../scripts/change-class.ts).
Keep reviewed corpus-only commits separate from changes under `src/lib/`, UI components, routes, compiled tool
configurations and slice decision logic. A generated artefact never exempts a change to the rules that shape a
reader's answer.

Product changes enter review with a live preview, matched before/after visual comparisons, changed decision paths,
source checks, transferred page-weight measurements and explicit open risks; the owner approves by merging. After
deployment, verify live pages and manifests against the approved build. If live verification fails, halt the affected
output, preserve the failure record and restore a reviewed edition only if its clinical statements remain current.
Unmet coverage goals stay visible: never resolve a shortfall by relaxing a test, treating an unread source as
complete or turning an unanswered question into a verdict.
