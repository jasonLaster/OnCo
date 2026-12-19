# Does graph guidance transfer to other publications?

[Review the new studies](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer) ·
[Earlier tests](EVIDENCE.md) · [Run instructions](../../scripts/eval-agent-ablation/README.md)

These are public, synthetic evidence audits. All utilities, baseline risks, access scenarios,
weights, transfer assumptions and combinations of outcomes are invented. They have no clinical
calibration. A correct calculation can rest on an unrealistic assumption. Scores measure
performance on the exercise and cannot establish a treatment benefit.

## Protocol fixed before the first answer

The [graph skill](../../.claude/skills/use-onco-graph/SKILL.md) and tool changes were committed at
`cdb0b1505` before writing these questions. Earlier tests informed the changes. Keep those
files fixed for this check.

- Use eight questions about **18 publications with no identifiers in the preceding answer keys**.
  An automated check includes the original tasks, the 18 decisions and all three earlier evidence
  sets. The first two surgery questions about recovery and access share a source. Publications
  can share patients, topics and methods. The records already existed in the graph and may be
  familiar to the model. This test measures transfer to different sources, with no claim of a
  sealed holdout or an independent sample of patients.
- Run all five conditions with Opus, unrestricted lookups and independent sessions. Then run
  the same eight questions twice more in **both** graph conditions, keeping the commit, input
  version, model, source data and grade fixed. Rotate order within each run. Retain all attempts
  including failures. Do not choose cases for repetition based on scores.
- Use the [existing grade](EVIDENCE.md#what-receives-credit) without changing tolerances. Report
  the first five-way comparison, the number of briefs passing all three attempts, and the matched
  gains and losses on each attempt. The 24 answers per graph condition represent eight questions.
  Count source-role errors, missing calculations, unsupported numbers and tool activity separately.
  Manually inspect disagreements. The grader cannot establish the truth of the explanatory prose.
- The graph has additional evidence, including recorded discrepancies. A retrieval comparison
  measures the whole package of available content and tools. Only the two graph conditions have
  identical access and differ in the guidance alone. The tests cannot establish whether a
  particular answer relied on any returned evidence.

## Source and calculation checks

Each exercise opens its prompt in Explorer. Study links lead to the primary reports.
The [formulas](../../scripts/eval-agent-ablation/transfer.ts) and [independent rounded values](../../scripts/eval-agent-ablation/evidence.test.ts)
are kept outside model sessions.

### Surgery, recurrence and timing

- [Recovery](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-recovery).
  Check hospital stay in the [open versus robotic comparison, abstract and Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC12249881/).
  Calculate a complete score under each reading. In the [single-port series, Results, Table 5 and Discussion](https://pmc.ncbi.nlm.nih.gov/articles/PMC11696119/),
  distinguish women from procedures and allow the sole permanent positive to occur in the untested procedure.
- [Bilateral surgery](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-bilateral).
  Use counts in the [matched SEER groups](https://pmc.ncbi.nlm.nih.gov/articles/PMC11273285/), without treating
  the crude fractions as cumulative incidence. Bound the union separately in each group and subtract
  opposite extremes. The [carrier review](https://pubmed.ncbi.nlm.nih.gov/41697510/) supplies the breast
  cancer-specific survival contrast for a separate hypothetical model.
- [Access and delay](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-access).
  Rebuild within-stratum proportions from the [Puerto Rico registry tables](https://pmc.ncbi.nlm.nih.gov/articles/PMC12984756/).
  These are diagnostic delays. Use the [smaller robotic group](https://pmc.ncbi.nlm.nih.gov/articles/PMC12249881/)
  for a separate marginal rate. Bound the overlap and subtract the start time without the operation on each path.
- [Local recurrence and survival](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-local).
  Borrow a local rate from the [multiple-foci study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/) and
  reverse the [TNBC review’s locoregional odds ratio](https://pubmed.ncbi.nlm.nih.gov/34057990/).
  For the [Swedish T1N1 rows](https://pmc.ncbi.nlm.nih.gov/articles/PMC8100916/), apply each all-cause
  hazard ratio before weighting the outcomes.

### Adjuvant planning

- [Olaparib](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-selection).
  Reconstruct integer responder counts from the [metastatic expansion cohorts](https://pubmed.ncbi.nlm.nih.gov/41604601/).
  Check the reported confidence levels. The first-line group is part of the overall population in
  [OlympiAD extended follow-up](https://pmc.ncbi.nlm.nih.gov/articles/PMC10585240/). Their survival
  estimates do not identify outcomes after surgery.
- [Capecitabine](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-cap).
  Check model specifications in [Brazil](https://pmc.ncbi.nlm.nih.gov/articles/PMC13035565/),
  [Colombia](https://pubmed.ncbi.nlm.nih.gov/40956510/) and [Henan](https://pmc.ncbi.nlm.nih.gov/articles/PMC12036065/).
  Hold the third cohort fixed while substituting the first two subgroup results. The mixture is an
  exercise in sensitivity analysis. It is unsuitable for estimating a pooled effect.
- [Trodelvy order](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-sequence).
  In the [85-person report](https://pmc.ncbi.nlm.nih.gov/articles/PMC13532763/) check the sentence
  referring to Figure 2A and the later within-sequence paragraph separately. The question concerns
  these two passages and does not adjudicate which assignment is correct. Hold the
  [French series](https://pmc.ncbi.nlm.nih.gov/articles/PMC11333747/) fixed. Keep the weighted
  score distinct from a patient-level median.
- [Three plans](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-board).
  Use the [one-year radiation report](https://pubmed.ncbi.nlm.nih.gov/34270809/),
  [postoperative capecitabine comparison](https://pmc.ncbi.nlm.nih.gov/articles/PMC12702069/) and
  [Japanese phase 2 safety cohort](https://pmc.ncbi.nlm.nih.gov/articles/PMC11511732/).
  Count each person once per option. Enumerate feasible intersections. The harm definitions,
  study designs and disease settings differ.

## Follow-up on source verification

In the [first run](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=7166b05f785eb1e1998e50d5ca84cfcfd0d36f8596461f76f26389d6e08ca05b&outcome=read-gap),
the guided answers all passed. For the access and local recurrence cases, some expected
identifiers were absent from successful reads beyond search. The skill now asks the researcher
to check the source, population, time point and number together. A result page can supply
several inputs. This change was informed by those traces.

After the original three attempts, run both graph conditions once more without a lookup cap on
**all eight** new cases and **all ten** decision briefs. Use the clarified registry wording on
the briefs. Keep the graph, evaluation, thresholds and model fixed within these pairs. Compare the
number passing, the number passing with all expected study IDs in successful reads beyond search,
and calls used. Keep the earlier attempts and the new pairs separate. These are diagnostic repeats
on known cases. No score depends on using a tool.

A requested paper ID or an ID appearing on a returned page counts once per source role.
This can overcount verification when a page mentions another study and undercount evidence
seen in search results. The read count measures the recorded trail. It cannot prove that a
person or model understood the source. [Review the cases](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&outcome=read-gap)
where either graph condition passed with a missing ID. Older runs without identifier tracking
are left out of this diagnostic.

## Observations from Opus 5.5

The comparisons below use `4d2866e59` and the same revision of the skill. All five first-run
conditions received the same eight exercises. The scores include decisions,
unidentified quantities and citations.

| Run | No tools | Paper RAG | Entities | Graph | With skill | Gained / lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [First attempt](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=7166b05f785eb1e1998e50d5ca84cfcfd0d36f8596461f76f26389d6e08ca05b) | 0/8 | 5/8 | 6/8 | 7/8 | 8/8 | 1 / 0 |
| [Second attempt](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=2bd74b6f0c89b42625b22463a14f6d8d495b93eadceafb321ea65ee89b7ec45f) | — | — | — | 7/8 | 8/8 | 1 / 0 |
| [Third complete attempt](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=7d1983e744c995774675cd51c900fe25b2da1b876c9932657902e0b83f565737) | — | — | — | 7/8 | 7/8 | 0 / 0 |

Both CLI processes for the bilateral case were killed during a separate
[interrupted attempt](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=73af75ff3aa4cf0e7654593268401226af88da89679e8f0381cf4398b2063126). Convex retained fourteen responses and two
execution errors. The archived scores count those errors as misses. The graph passed 6/8 and
guidance passed 7/8. We repeated all eight cases in both conditions for the third complete
attempt. No response was substituted into an existing run.

Across the complete attempts the graph passed 21/24 and guidance passed 23/24. Six questions
passed all three times with the graph and seven with guidance. Both conditions supplied all
159 requested numeric values and all 57 study IDs correctly. The distinguishing errors were
in interpretation and what could be inferred.

- In the [sequencing case](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-sequence)
  both conditions at least once labeled a weighted score a combined median. The arithmetic
  and even the explanation could look reasonable while this structured answer was wrong.
- The graph supplied an unsupported number on the second attempt at the
  [local recurrence question](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&case=transfer-local).
  The marginal outcomes do not identify their overlap.

The graph and the guided condition each passed 18/24 **with every expected ID in a read**.
They used 143 and 142 calls respectively. A successful graph-specific read beyond search
occurred in 8/24 and 7/24 answers. These numbers leave open whether access to any particular
graph feature caused the score difference. The [combined cases](PLANS.md) introduce decisions
that require a policy under imperfect information.

### Did the extra source check help?

These are the two separate follow-ups on `fe9d9ee7a`. Counts in the final three columns
are shown as **graph / graph with skill**. Both used the same evidence tools on each case.

| Follow-up | Questions | Passes | Passes with every ID in reads | Tool calls |
| --- | ---: | ---: | ---: | ---: |
| [New studies](https://onco.jlast.io/evals?suite=agent-ablation&set=transfer&run=aa75333f45e4b3166ef9b1657bf5282605a485272f043f339677bb7a65f83e4a&outcome=skill) | 8 | 8 / 6 | 7 / 5 | 43 / 52 |
| [Decision briefs](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=47785d2f93ee4b493a96dcc5e582308f317082b0d0e638d9535bdf541cf32524&outcome=skill) | 10 | 8 / 9 | 8 / 9 | 82 / 87 |

On the new studies, both conditions returned all 19 study identifiers correctly and had 18
of those IDs in reads. The guided condition reused a rounded response percentage where the
exercise specified integer responder counts. This changed three calculated fields. It also
missed the sequencing interpretation. On the briefs, guidance recovered one source ID and a
drug-ranking threshold. Its other answer described the hypothetical screening score in prose
but left two required numeric fields null. The grade follows the structured response.

The extra instruction used more calls in both comparisons. These single, mixed results do
not demonstrate that adding more instructions improves accuracy. The cases to review next
are those where the right records are present but the model applies the wrong operation or
reports something different from its own explanation.
