# Clinical judgment

## Open patient questions

[Complex charts](COMPLEX.md) is the primary comparison. The [original charts](https://onco.jlast.io/evals?suite=agent-ablation&set=charts) remain available.
[The amended report](https://onco.jlast.io/evals?suite=agent-ablation&set=charts&case=chart-correction)
and [the radiation trade-off](https://onco.jlast.io/evals?suite=agent-ablation&set=charts&case=chart-nipple)
illustrate the format. All six charts are fictional. Each model gets a short question and the same
chart excerpts in the same order. The task supplies no ranked studies, menu of actions or output schema.
The common system prompt still asks for concise, evidence-aware answers and verified citations.
The five arms differ in tool access and guidance as in the structured control below.

Run from a clean revision with `bun run scripts/eval-agent-ablation/run.ts --model opus --set charts`.
This starts 30 separate answers. Each successful answer goes to a fresh tool-free Opus session
with the question, chart, numbered lines of prose and the five case-specific criteria. It receives
no arm label, system prompt from the answer session, tool trace or previous assessment. The answer
can itself reveal information about the tools used. The judge returns supporting line numbers for
each satisfied criterion and an empty list for each miss. A malformed judgment or failed judge call
can be retried once without regenerating the answer. The private receipt retains attempts and line
references. A failed assessment is an execution error and prevents automatic selection as a complete run.

- **Reasoning and limits** requires all four reasoning checks and one uncertainty check. The Checks
  column counts individual criteria. A miss can reflect an omitted detail or one part of a compound check.
- **Reference IDs only** checks whether every expected PMID or NCT appears. Extra identifiers are
  neither validated nor penalized. Coverage cannot establish correct attribution.
- **Include reference IDs** requires both. This is also the archived overall score in run history.

Inspect the reasoning behind disagreements before drawing conclusions. The judge uses the same model
family and can misread an answer. Line bounds are checked mechanically, entailment is model judged.
This small set reuses topics and evidence from earlier exercises. It is an exploratory comparison,
not a clinical validation or an independent holdout. The source snapshot below covers the rubric.
Protocol fit, actual access, treatment benefit and care decisions are separate questions.

## Structured control

[Compare structured answers in Explorer](https://onco.jlast.io/evals?suite=agent-ablation&set=judgment) · [Local therapy](https://onco.jlast.io/evals?suite=agent-ablation&set=judgment&topic=nipple) · [Adjuvant planning](https://onco.jlast.io/evals?suite=agent-ablation&set=judgment&topic=adjuvant)

Run `bun run scripts/eval-agent-ablation/run.ts --model opus --set judgment`. For a paired repeat append `--arms full-graph,guided-graph`. Use the same clean revision and input version. See [eval receipts](ARCHIVE.md). The older [combined decisions](PLANS.md) remain separate.

These fourteen synthetic tumor boards test a narrow question. Given a stated evidence standard, which paths remain open for discussion, which are outside that evidence and what missing information would resolve the choice? No probabilities, dates or utilities need to be calculated. The cases do not prescribe care, establish trial availability or cover every eligibility criterion. A failure to match a study does not prohibit a treatment.

## Scoring before running

The primary comparison counts complete **clinical actions** per case. All four independent decisions must match in one well-formed response. Each row starts from the original vignette. An unchanged decision can be correct. Count individual actions as a secondary diagnostic, clustered within the case. The separate **answer** check adds an evidence limitation. The **full rubric** also requires each source identifier in the correct role. A model can pass the clinical choices with no citations. Explanations are required but their quality needs human review. Errors count as failures. Inspect discordant actions before interpreting differences. The cases are authored, open, small and reused across conditions. Repeats measure variability on these same cases.

## Keeping multiple paths open

[Care pathways](https://onco.jlast.io/evals?suite=agent-ablation&set=pathways) is a separate four-case stress test. Replace `--set judgment` with `--set pathways` in both commands. Use one five-condition run and two additional graph pairs. Every field asks for the complete subset of four alternatives, including the empty set. Each field counts once. A response that closes a defensible path or retains an unsupported one misses the field. Distinguish a fixed plan that must work under all pending results from a plan that can be selected after observing a result. Ignore recruitment and access for these protocol comparisons.

- In **Preserve the breast** and **Conservation plans**, separate the tested radiation fields from the surgical preference, and the margin standard from the prospective cohort.
- In **Interim cycle** and **Pathology addendum**, changes in sample timing, prior therapy, the receptor report, germline status and the location of residual disease can change more than one option at once. Alternatives in a set need not be compatible with one another.

## Revision history

The ten-case pilot showed a wording problem. A clinician could accept a close anterior margin excised to skin while still recognizing that it falls short of the width standard. The revised item asks for classification before deciding whether to reoperate. The pilot keeps its original grade. Two additional cases combine preferences with multiple independent sources to choose a surgical or systemic fallback. Two others test whether a pending result could change the highest-ranked remaining option. Their preference order is stipulated. A preference or a feasibility constraint can remove the value of further information for this particular choice. The reports could still be useful for other reasons.

## Evidence snapshot

For this set only, reading a matching paper includes the same short methods summary across retrieval conditions. Entity and graph readers can also retrieve registry records. Paper retrieval cannot read registries. Search ranking is unchanged. The two graph conditions have identical permissions. No question, answer key or generated rationale is in the retrieval layer. Protocol summaries supplement excerpts that omit trial methods. They are versioned with the input bundle and are never written to public clinical records.

- **Nipple and skin**. [OPBC consensus](https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/) sections on skin and nipple contraindications and retroareolar pathology. [Wu matched distance cohort](https://pubmed.ncbi.nlm.nih.gov/33423119/) methods and conclusion. Preserve the distinction between a majority vote, consensus, and an unresolved choice. A return to theatre and a potential delay motivate the question. Neither study gives a patient-specific trade-off.
- **Multiple lesions**. [Alliance Z11102](https://pmc.ncbi.nlm.nih.gov/articles/PMC10256355/) eligibility, protocol amendments, radiation and exploratory MRI analysis. Apply the amended criteria.
- **Margin review**. [DCIS consensus guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477830/) sections on negative margins and DCIS with invasive cancer. A close negative margin prompts judgment about residual tissue. It does not determine the operation.
- **Radiation fields**. [NSABP B-51](https://pmc.ncbi.nlm.nih.gov/articles/PMC12269788/) eligibility, randomized interventions and discussion of isolated cells. Identify the trial arm, without inferring equivalence.
- **Germline status and timing**. [OlympiA](https://pmc.ncbi.nlm.nih.gov/articles/PMC9126186/) patient eligibility, local therapy and chemotherapy sequence. [CREATE-X](https://pubmed.ncbi.nlm.nih.gov/28564564/) methods and comparator. The sequence question concerns the trial window, not a prescribing deadline.
- **Platinum substitution**. [EA1131](https://pmc.ncbi.nlm.nih.gov/articles/PMC8577688/) eligibility, PAM50 analysis populations and noninferiority conclusion.
- **Sacituzumab govitecan**. [ASPRIA](https://clinicaltrials.gov/study/NCT04434040) and [ASCENT-05](https://clinicaltrials.gov/study/NCT05633654) eligibility and arms as reviewed December 2026. Keep specimen timing, pulmonary history, receptor cutoffs and prior treatment distinct. Referral here means a paper prescreen using the stated gates only.
