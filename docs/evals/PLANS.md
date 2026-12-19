# Combined decisions

[Compare Opus in Explorer](https://onco.jlast.io/evals?suite=agent-ablation&set=plans) ·
[Run these cases](../../scripts/eval-agent-ablation/README.md) ·
[Grading](EVIDENCE.md#what-receives-credit) · [Tests on other publications](TRANSFER.md)

The earlier exercises often scored every item correctly on the first try. These six cases
ask what a researcher could decide **with the information available at that point**. A
decision with advance knowledge of the outcome can look better than any achievable policy.

These are synthetic calculations. The priors, test performance, joint constraints, delays,
supply dates, eligibility, treatment weights, penalties and scores are invented. Published
observations serve as inputs to specified thought experiments. A comparison here cannot
establish comparative efficacy, eligibility, individual prognosis or a treatment recommendation.

## Protocol fixed before running

- Reuse previously checked publications and add new decisions. The questions are public and
  the source records overlap earlier tests. This is a test of combining evidence. It is
  unsuitable as independent validation on unseen studies.
- Use Opus in five conditions with unrestricted lookups. Run all six cases, then repeat
  **both** graph conditions twice on the same commit. Rotate the order within each run.
  Only the graph pair isolates the [skill](../../.claude/skills/use-onco-graph/SKILL.md).
  The tools and guidance were fixed at `fe9d9ee7a` before writing these cases.
  [Paper RAG](../../scripts/eval-agent-ablation/corpus.ts) searches paper records and their
  excerpts. It lacks the trial record lookup available to the other retrieval conditions.
  A difference in a registry field can reflect that difference in access.
- Preserve all invocations, including errors. If the CLI fails to return an answer, retain
  the interrupted run in history and repeat the entire group. Use the first three complete
  attempts. A wrong, incomplete or unparseable answer is an ordinary miss and earns no retry.
- Report the five-way scores first. For the two graph conditions report all three attempts,
  paired gains and losses, the number of questions passed every time, and source coverage.
  Eighteen answers per graph condition still represent six questions. The sample cannot
  establish a general advantage. Record ceiling effects even if all answers pass.
- Keep [the existing grading rules](EVIDENCE.md#what-receives-credit), including the numeric
  tolerance, role-specific sources and explicit unknowns. Tool calls do not earn points.
  Inspect disagreements manually. The grader does not assess the substance of free text.

## Revised questions and sensitivity checks

The first version sorted numeric fields alphabetically to avoid signaling which values
were unknown. In the slot allocation question, “that split” then followed an **equal**
allocation. The key used the **maximin** allocation. Both readings are plausible.
The [original question](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&run=d88243b226f5b0dac7e707b4b5032791b3397d7faad16c4ae4208d9f8a90ab9d&case=plan-capacity)
retains its prompt and scores. Do not interpret misses on those two fields as evidence
of poor reasoning. The revision explicitly names the allocation in both fields.

On the first attempt, each tool condition with retrieval got every categorical decision
and evidence limit right. That left little room to compare decisions, even though some
calculated values differed. Each revised question adds one **sensitivity** choice that
changes a constraint or information available at decision time. It counts like any other
decision. The other fields still use their stated base case.

- For review and access, value learning the date under each recurrence proxy before
  seeing the review. The option to observe a variable can have zero value.
- For scarce slots, rederive the feasible tables if only two frozen positives change.
- For trial access, minimize worst regret after an audit tightens the overlap bound.
- For the assay, decide which report, if any, merits costly confirmation. Include how
  often each report occurs and what action would follow each confirmation.
- For screening, allow every control mix compatible with optional use. Check the
  worst-case policy across both that range and the eligibility overlap.
- For the trial slot, examine whether the action is robust to pairwise independence
  alone. A claim that two actions can be optimal requires two feasible distributions
  in the [independent key checks](../../scripts/eval-agent-ablation/evidence.test.ts).

Apply the same five-condition and two-repeat protocol separately to the revision.
Keep the model, skill, tools, base calculations and numeric tolerances fixed. Report
the changed choices separately from full passes. Never combine repetitions across
versions or attribute changes between question versions to the skill. These exercises
reuse the earlier cases and are a diagnostic for robustness to changed assumptions.

## Original version on Opus 5.5

All three runs used `77188054f`. The last column counts paired answers the
skill gained or lost compared with the same graph without guidance.

| Archived run | No tools | Paper RAG | Entities | Graph | With skill | Gained / lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Attempt 1](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&run=d88243b226f5b0dac7e707b4b5032791b3397d7faad16c4ae4208d9f8a90ab9d) | 0/6 | 4/6 | 5/6 | 4/6 | 6/6 | 2 / 0 |
| [Attempt 2](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&run=c41e9e2b9d9c830b6b3bc8eae204e9035affba997dd8d4527edff6ead8c3a5be) | — | — | — | 5/6 | 5/6 | 0 / 0 |
| [Attempt 3](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&run=fa0760f1fdb11e6d62fbdbc4e271770d51ad3207b5d9ce1e0d9a6ff0d1f5593b) | — | — | — | 5/6 | 5/6 | 1 / 1 |

The graph passed 14/18 answers and the guided graph passed 16/18. They passed 2 and 5 of the
six questions every time, respectively. The graph used 127 calls and guidance used 131.
Passes with every expected study ID visible in reads beyond search were 10/18 and 13/18.
A cross-reference can supply an ID. The recorded trail cannot prove verification.

Both graph conditions passed every choice, evidence limit and source check across
all three attempts. The six misses were numerical. The ambiguous allocation accounted
for three, including both guided misses. Each returned the equal-split bounds
(1.263 to 1.729) in place of the maximin bounds (1.536 to 1.747).
The other misses concerned simulated screening scores, the value of holding the slot
and the tumor probability among delayed cases. For example, the first graph answer
calculated 77.141 points for entrants against 77.143, with the same policy choice.
The grade preserves the original tolerance.

## What changes the decision?

The [case definitions](../../scripts/eval-agent-ablation/plans.ts) give the complete
arithmetic. [Independent rounded expectations and enumeration tests](../../scripts/eval-agent-ablation/evidence.test.ts)
check the keys. Only the question and output requirements enter the model session.

### Surgery and treatment timing

1. [Review and access date](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-review).
   Borrow the nipple recurrence percentage in the [post-chemotherapy series](https://pubmed.ncbi.nlm.nih.gov/32209903/)
   or the difference in [the 1 cm distance comparison](https://pubmed.ncbi.nlm.nih.gov/33423119/).
   Apply the breast adjuvant systemic estimate in the [delay review, systemic treatment results](https://pmc.ncbi.nlm.nih.gov/articles/PMC7610021/)
   to the incremental wait on each path. Optimize only over actions available when the choice
   is made. Neither recurrence proxy identifies the effect of another operation.
2. [Limited follow-up](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-capacity).
   Use the **adjusted counts** in [Table 5 of the robotic series](https://pmc.ncbi.nlm.nih.gov/articles/PMC12102034/)
   and the earlier [nipple recurrence gap](https://pubmed.ncbi.nlm.nih.gov/33423119/).
   Each joint table must reproduce both margins. Compare the largest guaranteed expected
   benefit with the smallest worst loss relative to knowing the counts in advance.
3. [Trial window](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-window).
   Use **weeks** and evaluable reconstruction complication counts from the
   [randomized postmastectomy trial](https://pmc.ncbi.nlm.nih.gov/articles/PMC13660432/).
   Borrow a [recurrence proxy](https://pubmed.ncbi.nlm.nih.gov/32209903/) only on paths
   with residual tumor. Respect both conditional margins when bounding trial access.

### Adjuvant planning

The first two cases borrow overall survival hazard ratios from different settings.
Use the TNBC subgroup in [CREATE-X](https://pubmed.ncbi.nlm.nih.gov/28564564/), the overall
third interim analysis in [OlympiA](https://pmc.ncbi.nlm.nih.gov/articles/PMC13729705/),
and the final all-randomized result in [ASCENT](https://pubmed.ncbi.nlm.nih.gov/38422473/).
The assumed transfer weights have no clinical calibration. The studies do not randomize
these three drugs against each other.

1. [Assay information](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-assay).
   Decide using the distribution of states given each report. Compare with the best fixed
   action and with perfect information. No assay performance comes from these trials.
2. [Screening and oral access](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-entry).
   Check the comparator in the [ASCENT-05 registry](https://clinicaltrials.gov/study/NCT05633654).
   The control mixture in the exercise is hypothetical. Apply the screening cost to everyone
   offered screening and the opportunity cost only to those who enter.
3. [One slot across two waves](https://onco.jlast.io/evals?suite=agent-ablation&set=plans&case=plan-slot).
   Use two different denominators from [c-TRAK TN](https://pubmed.ncbi.nlm.nih.gov/36423745/)
   and the 24-month distant disease-free survival contrast from the
   [residual TNBC analysis](https://pubmed.ncbi.nlm.nih.gov/32644110/).
   Check the [ASPRIA design](https://clinicaltrials.gov/study/NCT04434040) separately.
   The second wave, slot rule and gains are invented. The prognostic contrast cannot
   identify a causal benefit of molecular surveillance.
