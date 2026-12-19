# Complex patient charts

[Compare Opus](https://onco.jlast.io/evals?suite=agent-ablation&set=complex) · [Evidence links only](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&grade=links) · [Original charts](JUDGMENT.md)

Run from a clean checkout with `bun run scripts/eval-agent-ablation/run.ts --model opus --set complex`.
The eight fictional cases use five separately launched conditions and the same blinded review
as the original [open patient questions](JUDGMENT.md#open-patient-questions).
The live questions and notes are authored for this exercise. No patient records were imported.
The common prompt asks for evidence-aware prose. No list of studies or checklist is appended.
Some notes include publication clues that a family or referring team might bring.

## Reading the comparison

The central comparison is **OnCo graph versus Entities** on the same eight charts. Both can read papers,
numeric results and registry records. The graph can also follow claims, objections, cohort links,
later reports and decision models. Only the separate guided graph arm gets the research skill.
The underlying tool responses can differ in annotations. A pass does not prove a particular tool caused it.

Each answer gets five binary checks fixed before the run. These cover the chart history,
the connection between reports, the consequence of that connection, a useful next step and an
evidence limit. Full reasoning credit requires all five. The **Links** column counts the two
middle checks individually. Select **Evidence links only** to require both on each case.
They can be earned using any source or prior knowledge. No tool call earns credit.
The ID check measures expected citation coverage separately. The archive's overall grade also requires IDs.
A tied result can mean two passes or two misses. Inspect individual criteria before interpreting it.

These cases target difficult relationships that exist in the current corpus. Several reuse evidence from
the original benchmark. The cases are neither a representative sample of patients nor an unseen holdout.
An Opus judge may reward a plausible inference or miss a paraphrase. It can also withhold a whole
check for an omitted qualifier. Verify disputed scores against the numbered answer lines in the
restricted receipt. Keep the original score and distinguish missing evidence from a clinical error.
Use the paired differences descriptively. Sixteen link checks come from eight cases, not sixteen
independent observations. The results cannot establish a treatment recommendation.

## Sources by case

The links below support the methods and limitations in the verifier. Chart notes, choices,
appointments and personal circumstances are synthetic.

| Patient question | What the reviewer checks | Source material |
|---|---|---|
| [Duration of chemotherapy](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=colon-duration) | Referral stage versus resection, planned versus administered regimen, repeat follow-up and shared patients in a pooled analysis | [SCOT](https://pubmed.ncbi.nlm.nih.gov/29611518/), [final analysis](https://pubmed.ncbi.nlm.nih.gov/41512219/), [IDEA high-risk stage II](https://pubmed.ncbi.nlm.nih.gov/33439695/) |
| [Lymphoma referral](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=lymphoma-referral) | Relapse timing, evolving fitness, transplant eligibility and different comparators | [TRANSFORM](https://pubmed.ncbi.nlm.nih.gov/35717989/), [STARGLO](https://pubmed.ncbi.nlm.nih.gov/39550172/) |
| [Vision and pediatric glioma](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=glioma-vision) | Overlapping response assessments, BRAF alteration, prior treatment and vision as a separate outcome | [FIREFLY-1](https://pubmed.ncbi.nlm.nih.gov/37978284/), [randomized pediatric study](https://pubmed.ncbi.nlm.nih.gov/37733309/) |
| [Ovarian maintenance](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=ovarian-maintenance) | Actual bevacizumab exposure, surgical eligibility and the distinction between progression and survival | [PAOLA-1](https://pubmed.ncbi.nlm.nih.gov/31851799/), [survival](https://pubmed.ncbi.nlm.nih.gov/37211045/), [PRIMA registry](https://clinicaltrials.gov/study/NCT02655016), [primary](https://pubmed.ncbi.nlm.nih.gov/31562799/), [final survival](https://pubmed.ncbi.nlm.nih.gov/39284381/) |
| [Prostate imaging](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=prostate-scans) | Comparator, discordant imaging, PSA response and follow-up of the same participants | [VISION](https://pubmed.ncbi.nlm.nih.gov/34161051/), [TheraP](https://pubmed.ncbi.nlm.nih.gov/33581798/), [survival follow-up](https://pubmed.ncbi.nlm.nih.gov/38043558/) |
| [Residual HER2-positive disease](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=breast-nodes) | Nodal status at different times, initial operability and what a newer comparison displaces | [KATHERINE](https://pubmed.ncbi.nlm.nih.gov/30516102/), [survival](https://pubmed.ncbi.nlm.nih.gov/39813643/), [DESTINY-Breast05](https://pubmed.ncbi.nlm.nih.gov/41370739/) |
| [Planning around recurrence](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=residual-forecast) | Overlap of institutional and pooled cohorts, class estimates and continuous effects in a different treatment era | [Symmans](https://pubmed.ncbi.nlm.nih.gov/28135148/), [Yau](https://pubmed.ncbi.nlm.nih.gov/34902335/), [cohort mapping](../../src/data/reasoning/tnbc-residual/cohorts.json) |
| [Lung cancer transfer](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=lung-transfer) | Failed testing, updated performance status, brain disease, trial exclusions and crossover | [KEYNOTE-024](https://pubmed.ncbi.nlm.nih.gov/27718847/), [five-year follow-up](https://pubmed.ncbi.nlm.nih.gov/33872070/), [protocol](https://clinicaltrials.gov/study/NCT02142738) |
