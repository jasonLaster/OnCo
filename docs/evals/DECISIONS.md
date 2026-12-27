# Comparing models on decisions after breast surgery

> Note: The synthetic decision-set generator (`scripts/eval-agent-ablation/decisions.ts`) and its grader (`decision-grader.ts`) were retired from this checkout on 27 December 2026. Archived runs remain viewable in Explorer under `/evals?suite=agent-ablation&set=decisions`.

These 18 synthetic questions test whether an assistant can reason through alternatives when the inputs change.
They are arithmetic and evidence exercises. Their assumptions have no clinical calibration. No evaluation score
estimates a person's prognosis or establishes that a treatment is appropriate.

[Multi-study briefs and graph guidance](EVIDENCE.md) ·
[All decisions](https://onco.jlast.io/evals?suite=agent-ablation&set=decisions) ·
[Nipple margin](https://onco.jlast.io/evals?suite=agent-ablation&set=decisions&topic=nipple) ·
[Adjuvant planning](https://onco.jlast.io/evals?suite=agent-ablation&set=decisions&topic=adjuvant) ·
[Original benchmark](https://onco.jlast.io/evals?suite=agent-ablation&set=core) ·
[Run instructions](../../scripts/eval-agent-ablation/README.md)

## Reading the comparison

The default view holds the model fixed at Claude Opus and varies access to tools. Each topic has
nine questions. Select **Tool sets differ** to see any question where a pass became a miss in another
condition. Select **Used graph-only tools** to see when an answer used a capability beyond entity
lookup. The header still shows the entire selected topic. Expanding a question shows its assumptions,
the required fields, each outcome and the number of tool calls. Some prompts supply enough information
to answer without retrieval. A pass in the graph condition alone cannot show that the graph helped.

## What changes between scenarios

| Question | What a useful answer must do |
| --- | --- |
| Could tumor remain behind the nipple? | Weight the two local recurrence risks by the probability of residual disease. Keep radiation coverage the same. |
| Does an operation delay treatment? | Use the later of drug availability and the end of radiation on each path. Count only the additional wait. |
| Where is the break-even point? | Compare the local gain if disease remains with the cost of waiting across all paths. Find the probability or delay that changes the sign. |
| Would a review change the conclusion? | Recompute both post-test probabilities, including false positives and false negatives. |
| What if healing takes longer? | Distinguish an average over recovery times from the slow-healing branch. Identify missing surgical harms and preferences. |
| Can local and distant events be added? | Subtract overlap once. Avoid inferring overall survival from a recurrence count. |
| What does a surgical series establish? | Separate pathology at excision, observed recurrence, follow-up and treatment selection. |
| Is limited excision different? | Compare three paths, then test a shorter wait while holding the other two schedules fixed. |
| Can we use a published delay estimate? | Identify the original timing interval and endpoint. Scale the association as a sensitivity exercise and assess whether it applies to a second operation. |
| How far does CREATE-X transfer? | Identify the TNBC subgroup and test partial and zero transfer to an immunotherapy backbone. |
| Who matches OlympiA? | Separate germline from tumor-only findings. Keep invasive disease-free survival distinct from overall survival. |
| What does ASCENT measure? | Match the original metastatic analysis population and comparator. Do not infer postoperative benefit from that estimate. |
| What is a randomized offer worth? | Average within the control arm, then over allocation. Reconsider access if a required drug cannot be given. |
| How do three drugs compare? | Use the same baseline, horizon and endpoint. Stress-test a different baseline and parity between two drugs. |
| Does a later drug add benefit? | Distinguish substitution from sequencing. Apply a hypothetical incremental effect only to the hazard remaining at the start. |
| How informative is a test? | Vary the prior and handle unreadable results separately. Model a mixture of people on the probability scale. |
| What if screening delays treatment? | Include the chance of missing trial entry, a delayed fallback and randomization after entry. Solve for the entry probability that would change the ranking. |
| What if timing and endpoints disagree? | Recalculate the ordering for delayed starts, no delay cost and a separate survival endpoint. |

## What is given and what must be retrieved

All hypothetical numbers are supplied in the questions. Delay costs, conditional risks, assay performance,
transfer fractions and drug effects in these examples are deliberately invented for testing. There is no
validated conversion between a week of waiting, a local recurrence and a death. Cases with mutually exclusive
first events say so explicitly. The overlap case instead uses the union of two nonexclusive outcomes.
For the exercises that specify proportional hazards, survival at a common horizon is the baseline survival
fraction raised to the hazard ratio. Any transfer of that ratio between settings is an explicit assumption.

- [Shanno et al., 2024](https://pubmed.ncbi.nlm.nih.gov/38691238/) supplies the reported pathology and management
  counts for one observational exercise. The zero-event bound is a separate hypothetical calculation with
  equal complete follow-up. It ignores censoring. The other surgery inputs are synthetic.
- [Hanna et al., 2020](https://pubmed.ncbi.nlm.nih.gov/33148535/) concerns delay and mortality across multiple
  treatment settings. One case asks for the reported breast surgery association. Its six-week extrapolation,
  assumed baseline and transfer to a different setting are sensitivity exercises. No weekly first-event
  penalty in any of these questions comes from that review.
- [CREATE-X](https://pubmed.ncbi.nlm.nih.gov/28564564/) supplies subgroup disease-free survival results for
  capecitabine. The added effect after pembrolizumab remains a separate question.
- [OlympiA, 2021](https://pubmed.ncbi.nlm.nih.gov/34081848/) supplies the eligibility boundary and initial
  three-year invasive disease-free survival analysis for olaparib.
- [ASCENT, 2021](https://pubmed.ncbi.nlm.nih.gov/33882206/) supplies the primary metastatic progression-free
  survival comparison for sacituzumab govitecan (Trodelvy).
- [ASCENT-05](https://clinicaltrials.gov/study/NCT05633654) supplies the randomized regimens. The example's
  probabilities, allocation weights and outcomes are hypothetical. Site confirmation would be needed for access.

## How to read the scores

Use the same four information conditions as the original evaluation. Each invocation gets only the synthetic
question, requested fields and available choices. The model has no file access through the benchmark tools.
The variables and formulas in the retired case definitions (`scripts/eval-agent-ablation/decisions.ts`) generated
the numeric key. The retired grader (`scripts/eval-agent-ablation/decision-grader.ts`) checked each named number
to half a unit of the requested precision and checked counts exactly. Signs and units matter.

Each task requires all its numbers, branch choices and evidence limits, a single structured answer and a brief
explanation. Five tasks require a matching publication or registry identifier. The other thirteen use only
the information given and request an empty source list. The grader checks the presence of an explanation
but does not judge its reasoning. Review raw answers before drawing conclusions about clinical usefulness.
A model can choose a correct option by chance. A model with tools
can also decline to use them. Tool-call counts and errors accompany each result.

**Answer content** scores one unambiguous structured answer even when it has accompanying prose.
**Strict format** additionally requires that the answer stand alone, with only an optional JSON code fence.
Both modes check citations, reject conflicting or duplicate objects and require explicit keyed numbers and
choices. Neither mode checks every assertion in explanatory prose. The first 16-question runs used strict format
only. Their paired regrades keep the original reports and recompute both scores without asking the models again.

The current version asks separately for the total and extra wait at a tie, and for the gains under half and
zero transfer. It adds the delay study and the screening fallback. Run this version from scratch. Questions
are checked verbatim on replay. A score out of 16 belongs to the previous version, a score out of 18 to this one.

Show decision scores separately from the original 24 tasks. The two sets differ in format, source coverage
and grading. The smaller topic denominators are nine tasks per model and tool set. Each task is run once
per condition. Differences are descriptive. These are authored probes with public rubrics. They do not constitute an unseen holdout.

The [Convex archive](ARCHIVE.md) stores versioned inputs, answers, grades and scores. The public view exposes
the approved synthetic questions, rubric fields, case status and missed checks. Raw model output and answer
keys stay out of public Convex queries. The source repository includes the benchmark and deterministic keys.
