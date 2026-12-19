# Complex patient charts

[Compare Opus](https://onco.jlast.io/evals?suite=agent-ablation&set=complex) · [Holdout (30%)](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout) · [Evidence links only](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&grade=links) · [Original charts](JUDGMENT.md)

The complex patient chart benchmark comprises **23 fictional longitudinal charts** across **20 distinct cancers**, split **70% development (16 cases in `complex.ts`) / 30% locked holdout (7 unseen cases in `holdout.ts`)**, including pan-cancer and cross-setting translation cases:

- Run development set from a clean checkout with `bun run scripts/eval-agent-ablation/run.ts --model opus --set complex` (or `--model neon-medium` for Gemini Neon Medium with a blinded Gemini Neon High judge).
- Run locked 30% holdout once after finalizing prompt/skill edits with `bun run scripts/eval-agent-ablation/run.ts --model opus --set holdout` (or `--model neon-medium`).
- Do not inspect holdout answers or tool traces while iterating on the graph skill or prompts.

All cases use five separately launched conditions and the same blinded review
as the original [open patient questions](JUDGMENT.md#open-patient-questions).
The live questions and notes are authored for this exercise. No patient records were imported.
The common prompt asks for evidence-aware prose. No list of studies, trial acronyms or checklist is appended.
Some notes include publication clues that a family or referring team might bring.

## Reading the comparison

The central comparison is **OnCo graph versus Entities** (and **Graph + skill versus OnCo graph**) on the same charts. Both graph and entity arms can read papers,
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

These cases target difficult relationships that exist in the current corpus, including cross-cancer and cross-setting `translation` claims. The 16 development cases
support iterative diagnosis and prompt/skill refinement; the 7 holdout cases span 7 distinct cancers
excluded from development and are reserved for out-of-sample evaluation.
An Opus judge may reward a plausible inference or miss a paraphrase. It can also withhold a whole
check for an omitted qualifier. Verify disputed scores against the numbered answer lines in the
restricted receipt. Keep the original score and distinguish missing evidence from a clinical error.
Use the paired differences descriptively. Two link checks per case come from the same chart, not
independent observations. The results cannot establish a treatment recommendation.

## Development set sources (16 cases, 70%)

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
| [Melanoma surgery timing](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=melanoma-sequence) | BRAF V600E addendum, short EFS follow-up with response-adapted targeted therapy, missing NADINA vs S1801 comparison and COMBI-AD final survival | [NADINA](https://pubmed.ncbi.nlm.nih.gov/38828984/), [SWOG S1801](https://pubmed.ncbi.nlm.nih.gov/36856617/), [COMBI-AD](https://pubmed.ncbi.nlm.nih.gov/28891408/), [final](https://pubmed.ncbi.nlm.nih.gov/38899716/) |
| [Relapsed kidney cancer](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=rcc-relapse) | Reclassified IMDC favorable risk, post-adjuvant PD-1 recurrence, serial KEYNOTE-564 updates and CheckMate 214 favorable-risk limits | [KEYNOTE-564](https://pubmed.ncbi.nlm.nih.gov/38631003/), [5-year](https://pubmed.ncbi.nlm.nih.gov/42648402/), [CheckMate 214](https://pubmed.ncbi.nlm.nih.gov/29562145/), [long-term](https://pubmed.ncbi.nlm.nih.gov/41786248/) |
| [CLL treatment duration](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=cll-choice) | Late del(17p)/TP53 addendum, atrial fibrillation, serial CLL14 updates, non-randomized SEQUOIA del(17p) cohort and no head-to-head trial | [CLL14](https://pubmed.ncbi.nlm.nih.gov/31166681/), [long-term](https://pubmed.ncbi.nlm.nih.gov/39082668/), [SEQUOIA](https://pubmed.ncbi.nlm.nih.gov/39647999/), [ELEVATE-TN](https://pubmed.ncbi.nlm.nih.gov/40198878/) |
| [Esophageal treatment plan](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=esophageal-plan) | Adenocarcinoma overriding copied squamous header, serial CROSS reports vs surgery alone, ESOPEC and untested FLOT vs CROSS plus nivolumab sequence | [CROSS](https://pubmed.ncbi.nlm.nih.gov/22646630/), [10-year](https://pubmed.ncbi.nlm.nih.gov/33891478/), [ESOPEC](https://pubmed.ncbi.nlm.nih.gov/39842010/), [CheckMate 577](https://pubmed.ncbi.nlm.nih.gov/33789008/) |
| [Bladder ctDNA and adjuvant therapy](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=bladder-adjuvant) | PD-L1-negative status, serial CheckMate 274 DFS vs uncertain OS, exploratory IMvigor010 ctDNA subgroup and prospective IMvigor011 evidence | [CheckMate 274](https://pubmed.ncbi.nlm.nih.gov/34077643/), [update](https://pubmed.ncbi.nlm.nih.gov/41110694/), [IMvigor010](https://pubmed.ncbi.nlm.nih.gov/34135506/), [ctDNA update](https://pubmed.ncbi.nlm.nih.gov/37500339/), [IMvigor011](https://pubmed.ncbi.nlm.nih.gov/41124204/) |
| [Liver cancer bleeding and portal vein clot](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=hcc-bleeding) | Upgraded main portal vein tumor thrombosis, recent variceal bleed and HIMALAYA exclusions despite omitting bevacizumab | [IMbrave150](https://pubmed.ncbi.nlm.nih.gov/32402160/), [update](https://pubmed.ncbi.nlm.nih.gov/34902530/), [HIMALAYA](https://pubmed.ncbi.nlm.nih.gov/38319892/), [5-year](https://pubmed.ncbi.nlm.nih.gov/40222621/) |
| [Adjuvant immunotherapy continuation and rechallenge](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=adjuvant-io-rechallenge) | Finalized RCB-II residual TNBC after immune hepatitis, missing adjuvant-continuation RCT, indirect pre-IO/neoadjuvant-only trials and pan-cancer rechallenge toxicity translation | [KEYNOTE-522](https://pubmed.ncbi.nlm.nih.gov/39282906/), [GeparDouze](https://pubmed.ncbi.nlm.nih.gov/42680950/), [GeparNuevo](https://pubmed.ncbi.nlm.nih.gov/42008768/), [Patrinely](https://pubmed.ncbi.nlm.nih.gov/33764387/), [Chen](https://pubmed.ncbi.nlm.nih.gov/42989797/) |
| [Personalized vaccine and checkpoint translation](https://onco.jlast.io/evals?suite=agent-ablation&set=complex&case=vaccine-checkpoint-translation) | Residual TNBC with early pembrolizumab stop, missing vaccine+PD-1 vs vaccine-alone RCT, melanoma delayed benefit (KEYNOTE-942/INTerpath-001), negative IMCODE001 and colorectal monotherapy futility | [KEYNOTE-942](https://pubmed.ncbi.nlm.nih.gov/38246194/), [5-year](https://pubmed.ncbi.nlm.nih.gov/42223134/), [INTerpath-001](https://pubmed.ncbi.nlm.nih.gov/43013837/), [IMCODE001](https://clinicaltrials.gov/study/NCT03815058), [BNT122-01](https://clinicaltrials.gov/study/NCT04486378) |

## Locked holdout set sources (7 cases, 30%)

| Patient question | What the reviewer checks | Source material |
|---|---|---|
| [Relapsed myeloma BCMA options](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=myeloma-bcma) | Never-given BCMA drug on transfer list, KarMMa-3 crossover, single-arm MagnetisMM-3 lines and no head-to-head BCMA ranking | [CARTITUDE-4](https://pubmed.ncbi.nlm.nih.gov/41519141/), [KarMMa-3](https://pubmed.ncbi.nlm.nih.gov/39197072/), [MagnetisMM-3](https://pubmed.ncbi.nlm.nih.gov/39055646/) |
| [Double-marker gastric cancer](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=gastric-pdl1) | PD-L1 CPS 2 and CLDN18.2 positivity, nested CheckMate 649 CPS >=1 subgroup, pooled SPOTLIGHT/GLOW and missing double-positive head-to-head trial | [CheckMate 649](https://pubmed.ncbi.nlm.nih.gov/34102137/), [5-year](https://pubmed.ncbi.nlm.nih.gov/41687718/), [KEYNOTE-859](https://pubmed.ncbi.nlm.nih.gov/42748509/), [SPOTLIGHT/GLOW](https://pubmed.ncbi.nlm.nih.gov/39282934/) |
| [Post-Whipple pancreatic sequence](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=pancreatic-sequence) | Actual neoadjuvant mFOLFIRINOX, ECOG 2, PRODIGE 24 prior-chemo exclusion, ESPAC-4 fitness and pending perioperative OS trials | [PRODIGE 24](https://pubmed.ncbi.nlm.nih.gov/30575490/), [final](https://pubmed.ncbi.nlm.nih.gov/36048453/), [ESPAC-4](https://pubmed.ncbi.nlm.nih.gov/28129987/), [long-term](https://pubmed.ncbi.nlm.nih.gov/39637340/) |
| [IDH1-mutated AML in older adult](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=aml-targeted) | Finalized IDH1 mutation, heart failure ineligibility, shared azacitidine-placebo control, post-hoc AGILE follow-up and no head-to-head comparison | [VIALE-A](https://pubmed.ncbi.nlm.nih.gov/32786187/), [update](https://pubmed.ncbi.nlm.nih.gov/38343151/), [AGILE](https://pubmed.ncbi.nlm.nih.gov/35443108/), [long-term](https://pubmed.ncbi.nlm.nih.gov/40706052/) |
| [Mantle cell transplant omission](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=mcl-transplant) | Fit 61-year-old with pending TP53/Ki-67, serial TRIANGLE superiority test vs formal non-inferiority, ECHO crossover and SHINE infection signal | [TRIANGLE](https://pubmed.ncbi.nlm.nih.gov/38705160/), [update](https://pubmed.ncbi.nlm.nih.gov/42134356/), [ECHO](https://pubmed.ncbi.nlm.nih.gov/40311141/), [SHINE](https://pubmed.ncbi.nlm.nih.gov/35657079/) |
| [Recurrent pMMR endometrial cancer](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=endometrial-mmr) | Confirmed pMMR overriding family-history suspicion, RUBY pMMR survival uncertainty, immature NRG-GY018 OS and KEYNOTE-775 prior-PD-1 exclusion | [RUBY](https://pubmed.ncbi.nlm.nih.gov/36972026/), [survival](https://pubmed.ncbi.nlm.nih.gov/38866180/), [NRG-GY018](https://pubmed.ncbi.nlm.nih.gov/36972022/), [KEYNOTE-775](https://pubmed.ncbi.nlm.nih.gov/37058687/) |
| [Biliary HER2 pan-tumor translation](https://onco.jlast.io/evals?suite=agent-ablation&set=holdout&case=biliary-her2-pantumor) | Finalized HER2 IHC 2+ ISH-negative status and prior radiation pneumonitis, overlapping DESTINY-PanTumor02 primary/biliary reports, pan-tumor IHC 3+ response and ILD heterogeneity, and HERIZON-BTC-01 amplification requirement | [DESTINY-PanTumor02](https://pubmed.ncbi.nlm.nih.gov/37870536/), [biliary/pancreatic](https://pubmed.ncbi.nlm.nih.gov/42531802/), [HERIZON-BTC-01](https://pubmed.ncbi.nlm.nih.gov/37276871/), [survival](https://pubmed.ncbi.nlm.nih.gov/41264278/) |
