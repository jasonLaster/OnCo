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
