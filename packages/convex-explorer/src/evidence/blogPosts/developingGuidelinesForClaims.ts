export const DEVELOPING_GUIDELINES_FOR_CLAIMS_BODY = `**Draft guide for expert review.** Every claim quoted here comes word for word from OnCo Edition 76. The source checks were made on 24 December 2026.

OnCo is a public cancer reference for patients and the people who care for them. It is built from 39,167 short statements called **claims**. Each one points to a paper, a drug label, a guideline or a dated search.

This guide helps you tell a claim you can take to an appointment from one that is true but leaves you stuck. It also gives OnCo's editors and expert reviewers a shared way to grade claims. It combines three separate evaluations by AI graders, called Opus, Neon and Astra here. A fourth AI pass regraded the examples and checked them against their sources. No clinician has reviewed the grades yet, and section 7 lists what we need clinicians, statisticians and patient advocates to settle.

A grade is about the **sentence**. It is not advice about a treatment, and a claim with a high grade can still describe a treatment that is wrong for you.

**The short version**

- A claim must first match its source. If it does not, no other strength rescues it.
- Then ask four questions. How strong is the evidence? Does it bear on a real choice? Can I tell whether it is about someone like me? Can I understand it on its own?
- The weakest answer sets the grade. We do not average.
- The commonest fault we found was missing context, not wrong numbers. Many claims are accurate and never say which cancer, which treatment or which people they describe.

## 1. Examples first

### Pair 1: which treatment helps people live longer?

| More useful | Less useful |
|---|---|
| "In KATHERINE (residual HER2-positive early breast cancer), adjuvant T-DM1 lowered the hazard of death versus trastuzumab (hazard ratio 0.66, 95% CI 0.51 to 0.87; 7-year overall survival 89.1% versus 84.4%) at the second interim analysis of overall survival, after a median follow-up of 8.4 years." | "Five-year overall survival was 82.4% in both groups." |
| \`her2-tdm1-os-residual\`, grade A | \`pool82-claim-scot-os-5y-itt-2026\`, grade D |

Both are accurate and both come from large randomised trials. The first tells you who was treated, what was compared, how many were alive and how sure the researchers are. The second leaves out that this is bowel cancer, and that the two groups had three months or six months of chemotherapy. The finding matters to people weighing a shorter course, and the sentence hides it.

### Pair 2: what does the drug label allow?

| More useful | Less useful |
|---|---|
| "The FDA granted traditional approval for first-line pembrolizumab with trastuzumab, fluoropyrimidine and platinum chemotherapy for adults with unresectable locally advanced or metastatic HER2-positive gastric or gastro-oesophageal junction adenocarcinoma with PD-L1 CPS of at least 1." | "The US indication covers adults with extensive-stage disease progressing on or after platinum chemotherapy." |
| \`gge-reg-fda-pembrolizumab-trastuzumab-gastric\`, grade A | \`sclc-us-label-tarlatamab\`, grade D |

The first names the drugs, the cancer, the stage and the test result needed. The second names neither the drug (tarlatamab) nor the cancer (small cell lung cancer). Nobody could check it against their own notes.

### Pair 3: how likely is a side effect?

| More useful | Less useful |
|---|---|
| "In DESTINY-Breast05 (residual HER2-positive early breast cancer), adjudicated drug-related interstitial lung disease was more frequent with T-DXd than with T-DM1 (9.6% versus 1.6%), two patients with it died on T-DXd, and 18% stopped T-DXd for an adverse reaction." | "NEO-201 — Grade 3 or 4 decreased white blood cell count occurred with 16 of 69 doses." |
| \`her2-tdxd-toxicity\`, grade A | \`p107-neo-wbc-doses-claim\`, grade D |

The first compares two drugs and counts people. The second counts **doses**. 16 of 69 doses is 23%, which sounds like about one in four. The same paper says it happened to 12 of 17 **people**, which is 71%. Someone deciding about treatment needs the second figure.

### Pair 4: what is still unknown?

| More useful | Less useful |
|---|---|
| "Preventive nipple preservation in BRCA carriers says little directly about a carrier who has a cancer to remove, because the series counted new cancers rather than recurrence." | "The card treats the ordered five-year estimates as a clear ranking of all three therapies." |
| \`mst-prevention-indirect\`, grade A for showing a gap | \`bcc-dutch-ranking\`, grade D |

Neither reports a treatment result. The first is useful because it says what the study counted, and why that does not answer the reader's question. The second is an editor's note about an OnCo page ("the card"). It is not a statement about medicine.

### The words used in this guide

**How OnCo stores a claim**

| Word | What it means |
|---|---|
| Claim | One statement, with links to what supports it. |
| Effect | A claim about what a treatment changes compared with something else. |
| Rate | A claim about how often something happened in a group, such as how many tumours shrank. |
| Safety | A claim about harms and side effects. |
| Prognosis | A claim about outlook: what tends to happen to people with a certain feature. |
| Practice | A claim about what a regulator, guideline or health service says. |
| Absence | A claim that a search found no study, or no result, on a question. |
| Translation | A claim that carries a finding from the people or outcome studied to different people or another outcome. It must state the assumption that makes the step possible. |
| Direct | Not one of the seven kinds. A direct claim rests on its own lines of evidence. A translation usually rests on other claims, called **premises**, plus at least one stated assumption. |
| Boundary claim | Our name for translations and absences together. They mark the edge of what is known. |
| Transferability | How well a reader can tell whether the finding applies to them. |
| Defeater | A recorded reason to doubt a claim. It can attack the evidence, the step from evidence to claim, or the conclusion. It is marked open, residual (partly answered) or resolved. |
| Slice | A group of claims about one clinical topic. |
| Decision-cited | Linked from one of OnCo's decision aids, so more likely to be seen while someone is choosing. |
| Edition | A fixed, numbered copy of OnCo's content. |

**How studies report results**

| Word | What it means |
|---|---|
| Randomised trial | A study in which chance decides who gets which treatment, so the groups start out alike. |
| Hazard ratio (HR) | Compares how quickly an event, such as death, happens in two groups. 1 means no difference. Below 1 favours the first group named, if the event is a bad one. 0.66 means the event happened at about two thirds of the rate. It does not mean 34 more people in 100 were helped. |
| Confidence interval (CI) | The range of true values that fits the data reasonably well. A wide range means less certainty. For a hazard ratio, a range that includes 1 means the study has not shown a difference. |
| P value | A measure of how surprising the result would be if there were no difference. It does not say how big a difference is. |
| Median | The middle value. If median survival is 20 months, half lived longer than that. |
| Overall survival (OS) | Time until death from any cause. |
| Progression-free survival (PFS) | Time until the cancer grows or the person dies. |
| Surrogate endpoint | A stand-in outcome, such as tumour shrinkage or PFS. It is quicker to measure and may not predict living longer or feeling better. |
| Subgroup | Some of the people in a study, looked at separately. Small ones often mislead. |
| Interaction test | The proper check of whether a treatment works differently in two subgroups. |
| Non-inferiority | A test of whether a gentler or shorter treatment is no worse than the standard by more than a margin set in advance. |
| Performance status | A score for how well someone manages daily life. On the ECOG scale, 0 is fully active. |

## 2. The rubric: one gate and four questions

### Step 0: does it match the source? (pass or fail)

Open the source and check four things: the **number**, the **direction** (which side did better), the **people**, and the **verb** ("suggests" is not "shows").

- **Pass:** all four match.
- **Fail:** any one is wrong. The claim goes on **Hold** until it is fixed, whatever its other scores.
- **Pending:** nobody has checked yet, or a check raised a question that needs a second reader. This also means Hold. Pending must never be shown as a pass.

This comes first because a clear, relevant and wrong sentence is the most dangerous kind.

### Step 1: four questions, each scored 1 to 4

**Evidence: how strong is the support for this exact sentence?**

Strength depends on what is being claimed. A one-group study cannot show that a treatment is better, yet it can be a good source for how often a side effect happens.

| Score | Comparing treatments | Rates, harms and outlook | What an authority says | Boundary claims: is the gap itself documented? |
|---|---|---|---|---|
| 4 | Randomised, whole-group comparison on the stated outcome, with a range that excludes no difference | Large or comparative counts, or an official warning | The current official text | The gap is visible in the study's design or entry rules, and the starting finding is strong |
| 3 | Randomised, with one real limit, such as a planned subgroup, an interim result, a range that includes no difference, or a projection | A study with about 100 people or more that followed them forward and gives a range, or a large cohort | Official text with a small gap in how it is quoted | Dated searches of two or more sources, or the gap is stated by the study |
| 2 | A subgroup without a proper test, no randomisation, or a P value alone | Small, or looking back at old records | A passing mention, not the recommendation | A traceable gap, but a fragile starting finding or one lookup |
| 1 | No figure, very few people, or groups that cannot be fairly compared | Fewer than about 20 people, or a rule chosen after seeing the data | Not an authority on the question | The gap is asserted with nothing to check |

**Relevance: would it change a real choice or conversation?**

| Score | Meaning |
|---|---|
| 4 | Bears on a real choice or access rule, and on something people feel or live with: survival, function, serious harm or getting a treatment |
| 3 | Informs a choice through a stand-in outcome, a common side effect or a reliable outlook |
| 2 | Background |
| 1 | No choice or question that a reader could name |

**Transferability: can I tell whether this is about someone like me?**

| Score | Meaning |
|---|---|
| 4 | The cancer, the stage or setting and any deciding test result are all there |
| 3 | The main group is clear and one limit is missing |
| 2 | One essential is missing, most often the cancer itself |
| 1 | Several essentials are missing, or the claim is about different people |

**Clarity: can I understand the sentence on its own?**

| Score | Meaning |
|---|---|
| 4 | Plain. What was compared and which way it went are obvious |
| 3 | Understandable with a word or two looked up |
| 2 | Needs specialist knowledge, or a key part of the comparison is missing |
| 1 | Cannot be read alone, or is likely to be read the wrong way |

### Step 2: the weakest answer sets the grade

| Grade | Rule, after passing Step 0 | How to use it |
|---|---|---|
| **A** | Nothing below 3, and Relevance is 4 | Ready to lead a discussion. Not a recommendation |
| **B** | Nothing below 3 | Useful, shown with its limit |
| **C** | Lowest score is 2 | Background, or repair it |
| **D** | Lowest score is 1 | Do not show it alone. Rewrite it, merge it or keep it as data |
| **Hold** | Fails or has not passed Step 0 | Do not show until fixed |

We add the tag **one edit from A** when naming a missing fact, usually the cancer, would lift a C to an A.

### Why we do not average

An average lets a strength hide a gap that strength cannot fill. The osimertinib claim in class 15 scores 4, 4, 2 and 3, an average of 3.25. The residual cancer burden claim in class 11 scores 3, 3, 3 and 3, an average of 3.0. By average the first wins. Yet a reader cannot tell from the first which kind of lung cancer it concerns, or even that it is lung cancer. A strong trial does not fix that, and one added phrase would.

The cost is that the weakest-link rule is strict. It can put a nearly excellent claim beside a mediocre one. That is why the four scores must always be shown with the letter.

### Grading "we do not know" fairly

A translation or an absence should not lose marks because a randomised trial does not exist. Saying so honestly is its job. So we ask whether the **gap** is well documented, not whether the hoped-for benefit is proven.

- A boundary claim can earn an A. The A is always labelled **boundary**, and it means "this shows clearly what is unknown". It never means that the untested option works.
- Any benefit projected across the gap is reported separately as **untested**.
- "It is uncertain whether" earns nothing by itself. A good boundary claim names the gap, the assumption and why it matters.
- An absence must say where and when someone looked. No posted result is not the same as no effect.

### A quick check for anyone writing a claim

1. Does it name the cancer, the stage or setting, and any test result that matters?
2. Does it name the treatment **and** what it was compared with?
3. Does it give a size as well as a direction, with a range if the source has one?
4. If it gives a count, is it a count of people?
5. Would it still make sense on a plain card with nothing around it?
6. Does it leave out something in the source that would change how it reads?

## 3. What is in the collection, and what the graders found

### The 39,167 claims

These counts come from Edition 76 and were reproduced for this guide.

| Kind | Claims | Share |
|---|---:|---:|
| Safety | 13,706 | 35.0% |
| Rate | 12,873 | 32.9% |
| Effect | 6,661 | 17.0% |
| Prognosis | 2,866 | 7.3% |
| Practice | 1,753 | 4.5% |
| Translation | 1,144 | 2.9% |
| Absence | 164 | 0.4% |

| What the claim rests on | Claims |
|---|---:|
| Its own evidence lines only | 37,764 |
| Premises only | 1,136 |
| Searches only | 161 |
| Its own evidence and premises | 103 |
| Its own evidence and searches | 2 |
| Premises and searches | 1 |

OnCo's Explorer reports 38,023 "direct" claims. That is everything except the 1,144 translations, so it includes the 164 absences.

Four more facts shape everything below.

- **Most claims were written in bulk.** About 33,034 (84%) have names that mark them as extracted from papers in batches. They carry most of the numbers and few of the decisions.
- **Few feed a decision aid.** 2,249 claims are decision-cited. Of these, 23 have batch-style names. The other 2,226 come from the remaining 6,133 claims.
- **Doubt is recorded.** There are 38,501 defeaters, and 16,470 claims have at least one still open.
- **The stored record is often better than the sentence.** The database may know that a claim is about small cell lung cancer while the sentence never says so.

### The 250 sampled claims

| Grader | Sample | A | B | C | D |
|---|---:|---:|---:|---:|---:|
| Opus | 100 | 3 | 24 | 52 | 21 |
| Neon | 100 | 21 | 27 | 37 | 15 |
| Astra | 50 | 6 | 15 | 25 | 4 |
| Unadjusted total | 250 | 30 | 66 | 114 | 40 |

**Please do not read the bottom row as "12% of OnCo is grade A".** The graders used different scales, rules and samples, and each sample deliberately over-represented rarer kinds. Opus reweighted its own sample to match the collection and estimated about 2% A, 19% B, 49% C and 30% D. That is the only estimate of the whole collection among the three, and it rests on 100 claims and one grader.

One finding survives all three scales: **more than half of each sample was graded C or D** (73 of 100, 52 of 100 and 29 of 50).

### What goes wrong most often

**1. Accurate but stripped of context.** In Neon's sample, 43 of 100 claims scored 2 or less for clarity, and 19 of those had good evidence. In Opus's, 50 of 100 scored 2 or less for clarity. A simple word search across all the claims suggests that about 22,780 (58%) do not name a cancer in the sentence. A more generous word list gives about 52%. The share is the same in batch-written and other claims, and it covers about 1,571 of the 2,249 decision-cited ones.

None of the three graders stressed that last point. It affects good claims too, including several "best" examples below. If the page around the claim always names the cancer, the harm is smaller. If the claim travels alone, to a search result or an AI answer, it is not.

**2. The reader cannot place themselves.** Opus scored 43 of 100 at 2 or less on this. Astra scored 23 of 50 below 2 on its scale of 0 to 3, more than on any other question.

**3. Table rows that answer nobody's question.** Of Opus's 100 claims, 55 had batch-style names. None of the 55 reached A, and 17 were graded D. Of the other 45, 3 reached A and 4 were graded D. Many of these rows are good data and poor sentences.

**4. Missing size or uncertainty.** A pattern search found about 2,210 claims that give a ratio with no range, 199 of them decision-cited effect or prognosis claims. About 351 give a P value with no size.

**5. Very small groups.** About 229 claims report a count out of five people or fewer.

**6. Template wording at the edges.** 514 translations contain "It is uncertain whether", often without saying why. Of the 164 absences, 14 name a trial registration number in the sentence.

The pattern counts in this list are approximate. They come from matching words, and they miss some cases and catch some innocent ones.

## 4. Classes of claim, best and worst

There are sixteen classes and 35 examples. We graded each sentence alone, as if on a plain card. "Best" means the best we found, and some classes had nothing better than a C. "Near miss" marks a third example worth seeing.

**What the verification labels mean**

- **Full:** every figure and statement was found in the original abstract, full text, label, guideline or registry record.
- **Partial:** some of it could be checked only against the passage OnCo stored.
- **Discrepancy** or **open question:** the source and the sentence may not agree, or the source is unclear. The claim is held.
- **Not applicable:** the sentence is not about medicine, so there is nothing to check it against.

### Class 1. Which treatment helps people live longer?

**Best: \`her2-tdm1-os-residual\`** (effect)

> In KATHERINE (residual HER2-positive early breast cancer), adjuvant T-DM1 lowered the hazard of death versus trastuzumab (hazard ratio 0.66, 95% CI 0.51 to 0.87; 7-year overall survival 89.1% versus 84.4%) at the second interim analysis of overall survival, after a median follow-up of 8.4 years.

- **Grade:** **A**. Evidence 4, Relevance 4, Transferability 4, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 39813643](https://pubmed.ncbi.nlm.nih.gov/39813643/), [doi:10.1056/NEJMoa2406070](https://doi.org/10.1056/NEJMoa2406070)
- **Verification:** Full. The abstract gives the same ratio, range and percentages.
- **Why:** A large randomised trial, an outcome that matters, both survival figures and the range. The people and the comparison are named. It would be clearer still with one plain sentence: about 5 more people in 100 were alive at seven years. Serious side effects were also more common with T-DM1 (26.1% against 15.7%), and that belongs beside it.

**Worst: \`pool82-claim-scot-os-5y-itt-2026\`** (effect)

> Five-year overall survival was 82.4% in both groups.

- **Grade:** **D**. Evidence 4, Relevance 2, Transferability 1, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 41512219](https://pubmed.ncbi.nlm.nih.gov/41512219/), [doi:10.1200/JCO-25-00621](https://doi.org/10.1200/JCO-25-00621)
- **Verification:** Full. The abstract and full text confirm 82.4% in both groups. They disagree with each other on the lower end of the range for the hazard ratio of 0.96: 0.8 in the abstract and 0.86 in the full text.
- **Why:** "Both groups" of what? The trial compared three with six months of chemotherapy after surgery for bowel cancer. Good evidence scores 4 here and still cannot help, because the choice itself is missing.

### Class 2. Does it hold the cancer back? (a stand-in outcome)

**Best: \`net-netter2-pfs\`** (effect)

> In NETTER-2 for first-line higher-grade somatostatin receptor-positive gastroenteropancreatic neuroendocrine tumours, lutetium-177 dotatate plus octreotide LAR prolonged progression-free survival over high-dose octreotide LAR (median 22.8 versus 8.5 months; stratified hazard ratio 0.276, 95% CI 0.182 to 0.418, P < 0.0001).

- **Grade:** **B**. Evidence 4, Relevance 3, Transferability 4, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 38851203](https://pubmed.ncbi.nlm.nih.gov/38851203/), [doi:10.1016/S0140-6736(24)00701-3](https://doi.org/10.1016/S0140-6736(24)00701-3)
- **Verification:** Full. Confirmed in the abstract.
- **Why:** Clear people, both treatments, both medians and a range. Half the people on lutetium went longer than 22.8 months before their cancer grew or they died. It stops at B because time without growth does not show longer life. OnCo also records an open doubt: the trial did not compare lutetium with chemotherapy.

**Worst: \`cll-elevate-tn-uighv\`** (effect)

> In ELEVATE-TN patients with unmutated immunoglobulin heavy-chain genes, acalabrutinib with or without obinutuzumab significantly improved progression-free survival compared with obinutuzumab plus chlorambucil (P < 0.0001 for both acalabrutinib arms).

- **Grade:** **C**. Evidence 2, Relevance 3, Transferability 2, Clarity 2. Fidelity: Pass.
- **Source:** [PMID 40198878](https://pubmed.ncbi.nlm.nih.gov/40198878/), [doi:10.1182/blood.2024024476](https://doi.org/10.1182/blood.2024024476)
- **Verification:** Full. The P values are in the abstract.
- **Why:** It is linked to a decision aid, yet it gives a P value and no size, and never says this is chronic lymphocytic leukaemia. The same abstract offers much better numbers for the whole trial: at 72 months, 78.0% (acalabrutinib with obinutuzumab), 61.5% (acalabrutinib alone) and 17.2% (the comparison) were alive without their leukaemia growing.

### Class 3. Can we safely do less?

**Best found: \`chl-rathl-pfs\`** (effect)

> In RATHL after a negative interim PET at 7.3 years median follow-up, 3-year progression-free survival was 85.5% with continued ABVD versus 84.3% after omitting bleomycin to continue AVD (difference 1.3 percentage points, 95% CI -3.0 to 4.7), within the 5% non-inferiority margin.

- **Grade:** **C** (one edit from A). Evidence 3, Relevance 4, Transferability 2, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 37883739](https://pubmed.ncbi.nlm.nih.gov/37883739/), [doi:10.1200/JCO.23.01177](https://doi.org/10.1200/JCO.23.01177)
- **Verification:** Full. The difference and its range are in the abstract. Both percentages and the 5% margin are in the full text (PMC10730066).
- **Why:** It answers a real question: can bleomycin, which can damage the lungs, be stopped after a clear scan? It gives both results and the margin set in advance. It never says Hodgkin lymphoma. OnCo also records that the trial's first analysis narrowly missed its margin, which should travel with the claim.

**Worst, held: \`nmibc-duration\`** (effect)

> In the EORTC 30962 high-risk papillary subgroup on full-dose BCG, 3 years of maintenance reduced recurrences versus one year (hazard ratio 1.61, 95% CI 1.13 to 2.30, P = 0.009), with no difference in progression or survival.

- **Grade:** **Hold**. Evidence 2, Relevance 4, Transferability 2, Clarity 1. Fidelity: Pending.
- **Source:** [PMID 23141049](https://pubmed.ncbi.nlm.nih.gov/23141049/), [doi:10.1016/j.eururo.2012.10.039](https://doi.org/10.1016/j.eururo.2012.10.039)
- **Verification:** **Open question.** The numbers match the abstract. The direction cannot be read from the sentence, and the abstract has the same problem.
- **Why:** It says three years "reduced" recurrences and gives a ratio of 1.61, which normally means more. The ratio was probably calculated the other way round, one year against three, but OnCo's stored result marks the reference group as not stated. It does not name bladder cancer, and it is linked to a decision aid. The figures match the source, but a direction nobody can confirm does not pass the gate, so it goes on Hold. Its scores alone would make it a D.

### Class 4. Does it work for people like me? (subgroups)

**Best: \`41422862-overall-survival-hr-altered-claim\`** (effect)

> In CAPItello-290 for untreated metastatic triple-negative breast cancer with a PIK3CA, AKT1 or PTEN alteration, with capivasertib versus placebo added to paclitaxel, the hazard ratio for overall survival was 1.05 (95% confidence interval 0.77 to 1.43).

- **Grade:** **B**. Evidence 3, Relevance 3, Transferability 4, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 41422862](https://pubmed.ncbi.nlm.nih.gov/41422862/), [doi:10.1016/j.annonc.2025.12.012](https://doi.org/10.1016/j.annonc.2025.12.012)
- **Verification:** Full. Confirmed in the abstract, which also gives a median of 20.4 months in both groups.
- **Why:** A useful negative result. The group was one of the trial's main ones, chosen in advance. The range runs from a possible benefit to a possible harm, so no survival gain was shown. Saying that in words would help, because many readers will not know what a range crossing 1 means.

**Near miss: \`mcrc-side-interaction\`** (effect)

> In the Arnold et al. pooled analysis of EGFR-antibody trials, overall survival benefit differed significantly by primary tumour side (interaction P < 0.001), with benefit in left-sided tumours (hazard ratio 0.75, 0.67 to 0.84) and no significant benefit in right-sided tumours.

- **Grade:** **C** (one edit from A). Evidence 3, Relevance 4, Transferability 2, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 28407110](https://pubmed.ncbi.nlm.nih.gov/28407110/), [doi:10.1093/annonc/mdx175](https://doi.org/10.1093/annonc/mdx175)
- **Verification:** Full. The abstract also gives the figure the sentence leaves out: 1.12 (0.87 to 1.45) for right-sided tumours.
- **Why:** It uses the right test. Many subgroup claims say "worked here, did not work there" without checking whether the two results differ. It needs to say bowel cancer, give the right-sided figure, and mention that this was a look back at 2,159 of 5,760 trial patients (37.5%).

**Worst: \`p88-adv-low-median-os\`** (effect)

> Among patients in Asia with PD-L1 CPS below 10, the authors described median overall survival as higher with pembrolizumab.

- **Grade:** **D**. Evidence 1, Relevance 2, Transferability 2, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 39266535](https://pubmed.ncbi.nlm.nih.gov/39266535/), [doi:10.1038/s41523-024-00679-7](https://doi.org/10.1038/s41523-024-00679-7)
- **Verification:** Full, in the full text (PMC11393332). It is not in the abstract.
- **Why:** "Higher" with no number. The paper's own next words are that "no formal statistical testing was performed in this subgroup", and the claim drops them. The cancer, breast cancer, is missing too.

### Class 5. What do several studies say together?

**Best found: \`p60-doc-m1-absolute\`** (effect)

> In metastatic disease, the review estimated an increase of 9 percentage points in four-year survival with added docetaxel (95% CI 5 to 14 percentage points).

- **Grade:** **C** (one edit from A). Evidence 3, Relevance 4, Transferability 2, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 26718929](https://pubmed.ncbi.nlm.nih.gov/26718929/), [doi:10.1016/S1470-2045(15)00489-1](https://doi.org/10.1016/S1470-2045(15)00489-1)
- **Verification:** Full. The abstract gives three trials, 2,992 men and a hazard ratio of 0.77.
- **Why:** It turns a ratio into something a person can picture: about 9 more men in 100 alive at four years. It rightly says "estimated", because the figure depends on an assumed survival without docetaxel. It does not name prostate cancer.

**Worst: \`p208-sexual-claim\`** (effect)

> In the Shi cohort, 31 of 35 patients reported sexual activity after nipple preservation and 82 of 100 after modified radical mastectomy.

- **Grade:** **D**. Evidence 1, Relevance 3, Transferability 2, Clarity 2. Fidelity: Pass.
- **Source:** [PMID 27898991](https://pubmed.ncbi.nlm.nih.gov/27898991/), [doi:10.1002/14651858.CD008932.pub3](https://doi.org/10.1002/14651858.CD008932.pub3)
- **Verification:** Full, in the review's full text, which gives P = 0.52 for this comparison. The claim omits it.
- **Why:** The two groups were not chosen by chance, and the review warns of a high risk that they differed in other ways. The figures, 89% and 82%, invite the reader to see a difference that the study did not show.

### Class 6. How will I feel and function?

**Best found: \`prostate-erections\`** (rate)

> Erections sufficient for intercourse fell from 67% overall at baseline to 52%, 12% and 22% at 6 months with monitoring, surgery and radiotherapy respectively, then converged at low levels by year 12.

- **Grade:** **C** (one edit from A). Evidence 4, Relevance 4, Transferability 2, Clarity 4. Fidelity: Pass.
- **Source:** [PMID 27626365](https://pubmed.ncbi.nlm.nih.gov/27626365/), [doi:10.1056/NEJMoa1606221](https://doi.org/10.1056/NEJMoa1606221); [PMID 38320051](https://pubmed.ncbi.nlm.nih.gov/38320051/), [doi:10.1056/EVIDoa2300018](https://doi.org/10.1056/EVIDoa2300018)
- **Verification:** Full. The six-month figures are in the 2016 full text (PMC5134995), and the year-12 finding is in the 2023 abstract.
- **Why:** This is what a person choosing treatment wants to know: where people started, what each choice did and what happened later. It needs the words "prostate cancer". It should also say that the radiotherapy group had hormone treatment as well, which affects erections.

**Worst: \`p99-rt-cos-photo\`** (rate)

> Central photographic assessment at three years met the non-inferiority criterion. Mean changes were 0.37 with concurrent boost and 0.54 with sequential boost.

- **Grade:** **D**. Evidence 3, Relevance 2, Transferability 1, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 42114027](https://pubmed.ncbi.nlm.nih.gov/42114027/), [doi:10.1200/JCO-25-02465](https://doi.org/10.1200/JCO-25-02465)
- **Verification:** **Partial.** The abstract confirms that the cosmetic results did not differ. We could not open the full text, so 0.37 and 0.54 match only the passage OnCo stored.
- **Why:** It gives no scale, does not say which way is better and does not mention the breast. The useful message is that giving the extra radiation at the same time did not leave the breast looking worse.

### Class 7. What happened to people who had this treatment?

**Best: \`mst-multiple\`** (rate)

> With two or three sites in one breast, ACOSOG Z11102 (Boughey et al.) estimated 5-year local recurrence at 3.1% (95% CI 1.3% to 6.4%) after conservation with planned whole-breast radiation and boosts over a median follow-up of 66.4 months.

- **Grade:** **A**. Evidence 3, Relevance 4, Transferability 3, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 36977292](https://pubmed.ncbi.nlm.nih.gov/36977292/), [doi:10.1200/JCO.22.02553](https://doi.org/10.1200/JCO.22.02553)
- **Verification:** Full. Confirmed in the abstract.
- **Why:** One treated group is enough evidence for a rate, and this one has 204 people, a range and a follow-up time. One important limit is missing. Among the 15 people who had no MRI before surgery, recurrence was 22.6%. Among the 189 who had one it was 1.7%. People were also at least 40. It does not prove that keeping the breast is equal to removing it.

**Worst: \`p107-my-joint-uterine-6-claim\`** (rate)

> MyPathway — For uterine tumours in the higher FoundationOne band, 0 of 1 responded in the group classified as MSI-stable or low without a detected proofreading gene mutation.

- **Grade:** **D**. Evidence 1, Relevance 1, Transferability 2, Clarity 2. Fidelity: Pass.
- **Source:** [PMID 34876409](https://pubmed.ncbi.nlm.nih.gov/34876409/), [doi:10.1158/2159-8290.CD-21-0450](https://doi.org/10.1158/2159-8290.CD-21-0450)
- **Verification:** Full, in Table 2 of the full text.
- **Why:** One person. A result from one person cannot say how well a drug works. The trial's main result is the one to show: tumours shrank in 16 of 42 people (38.1%) across cancers with a high number of mutations.

### Class 8. How good is the test?

**Best: \`p67-p-sensitivity-first-claim\`** (rate)

> In the first round of NHS-Galleri, 419 of 1,127 screening episodes with a primary cancer diagnosis had a positive test (37.2%).

- **Grade:** **B**. Evidence 3, Relevance 3, Transferability 3, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 42773209](https://pubmed.ncbi.nlm.nih.gov/42773209/), [doi:10.1038/s41591-026-04652-8](https://doi.org/10.1038/s41591-026-04652-8)
- **Verification:** Full. The 37.2% is in the abstract and the counts are in the full text.
- **Why:** A large screening trial and a clear count. It should add the reverse: the test missed 708 of the 1,127, so a negative result does not rule cancer out. Of those with a positive result, 58.0% (419 of 722) had cancer. The trial did not meet its main goal.

**Worst: \`p78-hpv-sensitivity\`** (rate)

> With the consecutive-test rule, sensitivity was 100%.

- **Grade:** **D**. Evidence 1, Relevance 2, Transferability 1, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 32017652](https://pubmed.ncbi.nlm.nih.gov/32017652/), [doi:10.1200/JCO.19.02444](https://doi.org/10.1200/JCO.19.02444)
- **Verification:** Full, in the full text.
- **Why:** "100%" rests on 15 recurrences. The researchers chose the rule, two positive tests in a row, after seeing the data. The sentence does not name the test (a blood test for HPV DNA), the cancer (throat cancer) or the small number.

### Class 9. Which treatment causes more harm?

**Best: \`her2-tdxd-toxicity\`** (safety)

> In DESTINY-Breast05 (residual HER2-positive early breast cancer), adjudicated drug-related interstitial lung disease was more frequent with T-DXd than with T-DM1 (9.6% versus 1.6%), two patients with it died on T-DXd, and 18% stopped T-DXd for an adverse reaction.

- **Grade:** **A**. Evidence 4, Relevance 4, Transferability 3, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 41370739](https://pubmed.ncbi.nlm.nih.gov/41370739/), [doi:10.1056/NEJMoa2514661](https://doi.org/10.1056/NEJMoa2514661); [Enhertu label on DailyMed](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6)
- **Verification:** Full. The abstract confirms the lung figures and the two deaths, and the current label confirms the 18%.
- **Why:** It compares the drugs in the same trial and does not hide the deaths. It would be plainer to say "lung inflammation". It should add that people had to have had cancer in the lymph nodes or cancer that could not be removed at the start.

**Worst: \`p662-r307-sae-claim\`** (safety)

> In the RATIONALE-307 safety analysis set, serious treatment-emergent adverse events occurred in 44 of 120 patients (36.7%) in arm A, 45 of 118 (38.1%) in arm B, and 29 of 117 (24.8%) in arm C.

- **Grade:** **D**. Evidence 3, Relevance 3, Transferability 2, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 33792623](https://pubmed.ncbi.nlm.nih.gov/33792623/), [doi:10.1001/jamaoncol.2021.0366](https://doi.org/10.1001/jamaoncol.2021.0366)
- **Verification:** Full, in the full text (PMC8017481).
- **Why:** Arms A, B and C mean nothing without the paper. A was tislelizumab with paclitaxel and carboplatin. B was tislelizumab with nab-paclitaxel and carboplatin. C was chemotherapy alone. Naming them, and squamous lung cancer, would make it a good claim.

### Class 10. Warnings, and how side effects are counted

**Best: \`thy-vandetanib-boxed-qt\`** (safety)

> The US label for vandetanib carries a boxed warning for QT prolongation, torsades de pointes and sudden death, and says not to use it with low calcium, potassium or magnesium or with long QT syndrome.

- **Grade:** **A**. Evidence 4, Relevance 4, Transferability 3, Clarity 3. Fidelity: Pass.
- **Source:** [Caprelsa label on DailyMed](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e5721cb8-4185-47b9-bbb3-1c587e558a03)
- **Verification:** Full. Confirmed in the current label.
- **Why:** It gives the danger and what to check: three blood salts and a heart rhythm condition. It should explain that QT prolongation is a delay in the heart's electrical reset, seen on a heart tracing.

**Worst: \`p107-neo-wbc-doses-claim\`** (safety)

> NEO-201 — Grade 3 or 4 decreased white blood cell count occurred with 16 of 69 doses.

- **Grade:** **D**. Evidence 1, Relevance 2, Transferability 2, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 36991390](https://pubmed.ncbi.nlm.nih.gov/36991390/), [doi:10.1186/s13046-023-02649-6](https://doi.org/10.1186/s13046-023-02649-6)
- **Verification:** Full. The abstract gives both counts: 16 of 69 doses and 12 of 17 patients.
- **Why:** An accurate number with the wrong denominator for a patient. 23% of doses became the headline when 71% of people were affected.

### Class 11. What is the outlook?

**Best: \`rcb-separates-outcome-without-io\`** (prognosis)

> Before immunotherapy, residual cancer burden separated triple-negative outcomes: 10-year relapse-free survival was 81% for RCB-I, 55% for RCB-II and 23% for RCB-III in the Symmans series, and each unit of RCB index carried an event-free survival hazard ratio of 1.93 (95% CI 1.74 to 2.13) in Yau's pooled analysis.

- **Grade:** **B**. Evidence 3, Relevance 3, Transferability 3, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 28135148](https://pubmed.ncbi.nlm.nih.gov/28135148/), [doi:10.1200/JCO.2015.63.1010](https://doi.org/10.1200/JCO.2015.63.1010); [PMID 34902335](https://pubmed.ncbi.nlm.nih.gov/34902335/), [doi:10.1016/S1470-2045(21)00589-1](https://doi.org/10.1016/S1470-2045(21)00589-1)
- **Verification:** Full. The three percentages are in the first abstract, and the ratio is in a table in the second paper's full text (PMC9455620).
- **Why:** It opens with its main limit, "before immunotherapy", because treatment has changed since. It gives outcomes for three groups and a second, pooled source. It would help to explain that residual cancer burden measures how much cancer is left after treatment before surgery, and that the ranges around the percentages are wide (12% to 37% for RCB-III).

**Worst: \`p93-pd-b-ten-idfs-adj\`** (prognosis)

> Among chemotherapy recipients, the adjusted hazard ratio in model B for invasive disease-free survival was 0.82 for 22C3 CPS ≥ 10 versus 22C3 CPS < 10.

- **Grade:** **D**. Evidence 1, Relevance 1, Transferability 2, Clarity 1. Fidelity: Pass.
- **Source:** [PMID 37817263](https://pubmed.ncbi.nlm.nih.gov/37817263/), [doi:10.1186/s13058-023-01724-2](https://doi.org/10.1186/s13058-023-01724-2)
- **Verification:** Full, in the full text, which adds a range of 0.33 to 2.04 and P = 0.666.
- **Why:** 0.82 looks like good news. The missing range runs from about a third of the risk to twice the risk, so the study cannot say. The paper itself concludes that the marker did not predict outcome independently.

### Class 12. What do regulators allow?

**Best: \`gge-reg-fda-pembrolizumab-trastuzumab-gastric\`** (practice)

> The FDA granted traditional approval for first-line pembrolizumab with trastuzumab, fluoropyrimidine and platinum chemotherapy for adults with unresectable locally advanced or metastatic HER2-positive gastric or gastro-oesophageal junction adenocarcinoma with PD-L1 CPS of at least 1.

- **Grade:** **A**. Evidence 4, Relevance 4, Transferability 4, Clarity 3. Fidelity: Pass.
- **Source:** [FDA notice, 19 March 2025](https://www.fda.gov/drugs/cancer-approvals/fda-approves-pembrolizumab-her2-positive-gastric-or-gastroesophageal-junction-adenocarcinoma)
- **Verification:** Full. Confirmed on the live page.
- **Why:** It has everything a reader needs to ask "does this include me?": the drugs, the stage, HER2 status and the PD-L1 score. Permission to use a drug is not proof that it is the best choice.

**Worst: \`sclc-us-label-tarlatamab\`** (practice)

> The US indication covers adults with extensive-stage disease progressing on or after platinum chemotherapy.

- **Grade:** **D**. Evidence 4, Relevance 3, Transferability 2, Clarity 1. Fidelity: Pass.
- **Source:** [Imdelltra label on DailyMed](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1e7b6163-5d83-42ea-82c9-cf7620cdc782)
- **Verification:** Full. The label's population matches.
- **Why:** The drug is only in the database field. A better sentence is: "The US label allows tarlatamab for adults with extensive-stage small cell lung cancer that has grown during or after platinum chemotherapy." We found 20 more label or access claims with no drug name (section 6).

### Class 13. What do guidelines and health services say?

**Best: \`mpro-reg-nice-talazoparib\`** (practice)

> NICE recommends talazoparib with enzalutamide for adults with untreated hormone-relapsed metastatic prostate cancer only when chemotherapy is not clinically indicated and abiraterone with prednisolone is not tolerated or is clinically precluded. The commercial arrangements must apply.

- **Grade:** **A**. Evidence 4, Relevance 4, Transferability 4, Clarity 3. Fidelity: Pass.
- **Source:** [NICE TA1130, recommendation 1.1](https://www.nice.org.uk/guidance/ta1130/chapter/1-Recommendations)
- **Verification:** Full. Confirmed on the live page.
- **Why:** It keeps the word "only" and both conditions. Dropping either would make people think they qualify when they do not. It applies where NICE guidance does, which a reader elsewhere may not know.

**Worst: \`pscc-msi\`** (practice)

> The ESMO guideline discusses pembrolizumab across tumour types for unresectable or metastatic MSI-H or mismatch repair deficient cancer.

- **Grade:** **C**. Evidence 2, Relevance 2, Transferability 2, Clarity 2. Fidelity: Pass.
- **Source:** ESMO and EURACAN penile cancer guideline, [PMC11360427](https://pmc.ncbi.nlm.nih.gov/articles/PMC11360427/)
- **Verification:** Full. The passage exists, but it reports an FDA approval.
- **Why:** "Discusses" is not "recommends". The same guideline has a graded recommendation that the treatment "can be considered" for this group, on weak evidence (level V, grade C). The claim picked the less useful sentence, never says penile cancer, and is linked to a decision aid.

### Class 14. Translation: can one trial or outcome stand in for another?

**Best: \`mst-prevention-indirect\`** (translation)

> Preventive nipple preservation in BRCA carriers says little directly about a carrier who has a cancer to remove, because the series counted new cancers rather than recurrence.

- **Grade:** **A** (boundary). Evidence 3, Relevance 4, Transferability 4, Clarity 4. Fidelity: Pass.
- **Source:** [PMID 28903167](https://pubmed.ncbi.nlm.nih.gov/28903167/), [doi:10.1001/jamasurg.2017.3422](https://doi.org/10.1001/jamasurg.2017.3422)
- **Verification:** Full. The abstract confirms preventive surgery only (346 patients, 548 procedures) and new breast cancer as the main outcome.
- **Why:** It says plainly what the study counted and why that differs from the reader's question. Its A means the gap is clear. Whether keeping the nipple is safe after a cancer is **untested** by this study.

**Near miss: \`mprost-triplet-bridge\`** (translation)

> ARASENS and PEACE-1 show that a hormone-pathway drug adds survival when docetaxel is given, but neither shows that docetaxel adds survival when a hormone-pathway drug is given.

- **Grade:** **C** (boundary, one edit from A). Evidence 4, Relevance 4, Transferability 2, Clarity 4. Fidelity: Pass.
- **Source:** [PMID 35179323](https://pubmed.ncbi.nlm.nih.gov/35179323/), [doi:10.1056/NEJMoa2119115](https://doi.org/10.1056/NEJMoa2119115); [PMID 35405085](https://pubmed.ncbi.nlm.nih.gov/35405085/), [doi:10.1016/S0140-6736(22)00367-1](https://doi.org/10.1016/S0140-6736(22)00367-1)
- **Verification:** Full. Both abstracts confirm the design and a survival gain: 0.68 (0.57 to 0.80), and 0.75 (95.1% range 0.59 to 0.95).
- **Why:** Excellent reasoning in one sentence. Two trials answer "should we add the hormone drug to chemotherapy?" and are often used to answer the reverse. It needs to say prostate cancer. The benefit of adding docetaxel to a hormone drug is **untested** here.

**Worst: \`bcc-dutch-ranking\`** (translation)

> The card treats the ordered five-year estimates as a clear ranking of all three therapies.

- **Grade:** **D**. Evidence 1, Relevance 2, Transferability 1, Clarity 1. Fidelity: Not applicable.
- **Source:** [PMID 29045820](https://pubmed.ncbi.nlm.nih.gov/29045820/), [doi:10.1016/j.jid.2017.09.033](https://doi.org/10.1016/j.jid.2017.09.033)
- **Verification:** Not applicable. The trial and its ordered figures exist, but the sentence describes an OnCo page, so no medical source can confirm or refute it.
- **Why:** An editor's note stored as medical reasoning. The trial has a real message about superficial basal cell carcinoma. At five years an estimated 80.5% were free of the tumour with imiquimod cream, 70.0% with fluorouracil cream and 62.7% with light therapy. Imiquimod did better than both. The gap between the other two was not clear (0.74, 0.53 to 1.05), so it is not a clean ranking of all three.

### Class 15. Translation: does it apply to people the trial left out?

**Best found: \`mnsclc-flaura2-ecog2-envelope-translation\`** (translation)

> Applying FLAURA2's overall survival benefit with osimertinib plus platinum and pemetrexed (hazard ratio 0.77) to patients with ECOG performance status 2 assumes the relative survival gain persists despite poorer baseline fitness and higher chemotherapy toxicity.

- **Grade:** **C** (boundary, one edit from A). Evidence 4, Relevance 4, Transferability 2, Clarity 3. Fidelity: Pass.
- **Source:** [PMID 41104938](https://pubmed.ncbi.nlm.nih.gov/41104938/), [doi:10.1056/NEJMoa2510308](https://doi.org/10.1056/NEJMoa2510308); [NCT04035486](https://clinicaltrials.gov/study/NCT04035486)
- **Verification:** Full. The abstract gives 0.77 (0.61 to 0.96). The registry confirms entry was limited to performance status 0 to 1.
- **Why:** It names the result, the excluded people, the assumption and the reason to doubt it. Serious side effects were already 70% against 34% in fitter people. It needs to say EGFR-mutated lung cancer. Benefit in less fit people is **untested** here.

**Worst: \`gist-intrigue-loop-to-cardiac\`** (translation)

> It is uncertain whether the exploratory progression-free survival advantage of ripretinib over sunitinib in the KIT exon eleven plus exon seventeen or eighteen subgroup applies to people with reduced left ventricular ejection fraction below the trial threshold.

- **Grade:** **C** (boundary). Evidence 2, Relevance 2, Transferability 2, Clarity 2. Fidelity: Pass.
- **Source:** [PMID 38182785](https://pubmed.ncbi.nlm.nih.gov/38182785/), [doi:10.1038/s41591-023-02734-5](https://doi.org/10.1038/s41591-023-02734-5); [NCT03673501](https://clinicaltrials.gov/study/NCT03673501)
- **Verification:** Full. The full text gives 27 against 25 people and a ratio of 0.22. The registry confirms that people with a heart pumping score below 50% were excluded.
- **Why:** Two uncertainties stacked in one long sentence. The starting finding comes from 52 people in an exploratory look. The reader is not told that, or that this is a gastrointestinal stromal tumour, or why the heart matters to the choice.

### Class 16. Absence: has anyone tested this?

**Best: \`csccm-no-cemiplimab-vs-pembrolizumab\`** (absence)

> The dated registry and literature searches found no randomised comparison of cemiplimab against pembrolizumab in advanced skin squamous cell carcinoma.

- **Grade:** **B** (boundary). Evidence 3, Relevance 3, Transferability 4, Clarity 4. Fidelity: Pass.
- **Source:** Stored searches of ClinicalTrials.gov and PubMed
- **Verification:** Full. We reran both searches. PubMed returned nothing, and none of three randomised registry records was a head-to-head trial.
- **Why:** Two drugs, one cancer, one clear gap, and it says how anyone looked. It would be stronger with the search date in the sentence. It does not mean the drugs are equal.

**Held: \`rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head\`** (absence)

> No completed randomized trial has compared a first-line checkpoint inhibitor plus VEGFR inhibitor directly with nivolumab plus ipilimumab for IMDC intermediate- or poor-risk disease; CARE1 (NCT06364631) is recruiting to do so with overall survival as its primary outcome, and until it reports the choice rests on separate trials against sunitinib.

- **Grade:** **Hold**. Evidence 3, Relevance 4, Transferability 2, Clarity 4. Fidelity: Pending.
- **Source:** [NCT06364631](https://clinicaltrials.gov/study/NCT06364631) (CARE1); [NCT07947277](https://clinicaltrials.gov/study/NCT07947277)
- **Verification:** **Discrepancy.** CARE1 is confirmed as recruiting, with survival as its main outcome. But NCT07947277, a randomised trial of nivolumab plus ipilimumab against nivolumab plus cabozantinib in intermediate- or poor-risk disease, is listed as completed in November 2026.
- **Why:** Neon chose this as its best absence claim, and it nearly is. It names the ongoing trial and what people rely on meanwhile. But "No completed randomized trial" is now too strong. The completed trial had 12 people with a rare type (TFE-rearranged) and its record says it was not powered to compare the two groups, so the practical message stands. OnCo's stored search had already listed the trial. Suggested change: "No randomised trial large enough to compare them has reported", plus the words "kidney cancer".

**Worst: \`sgc-rtog\`** (absence)

> The registry had no posted results for the trial of adding cisplatin to postoperative radiation.

- **Grade:** **D**. Evidence 2, Relevance 2, Transferability 1, Clarity 2. Fidelity: Pass.
- **Source:** [NCT01220583](https://clinicaltrials.gov/study/NCT01220583)
- **Verification:** Full. The record is active, not recruiting, with no posted results. A PubMed search found no trial report.
- **Why:** It says a results box is empty. It does not name the cancer (salivary gland), the trial (RTOG 1008) or that it is still running, which is the useful part. A reader could take it to mean that cisplatin failed.

### The 35 examples at a glance

7 graded A, 5 B, 9 C, 12 D and 2 on Hold. We chose them as extremes, so these totals say nothing about the whole collection. 6 of the C grades are one edit from A.

| Class | Claim | E | R | T | C | Grade |
|---|---|---:|---:|---:|---:|---|
| 1 | \`her2-tdm1-os-residual\` | 4 | 4 | 4 | 3 | A |
| 1 | \`pool82-claim-scot-os-5y-itt-2026\` | 4 | 2 | 1 | 1 | D |
| 2 | \`net-netter2-pfs\` | 4 | 3 | 4 | 3 | B |
| 2 | \`cll-elevate-tn-uighv\` | 2 | 3 | 2 | 2 | C |
| 3 | \`chl-rathl-pfs\` | 3 | 4 | 2 | 3 | C |
| 3 | \`nmibc-duration\` | 2 | 4 | 2 | 1 | Hold |
| 4 | \`41422862-overall-survival-hr-altered-claim\` | 3 | 3 | 4 | 3 | B |
| 4 | \`mcrc-side-interaction\` | 3 | 4 | 2 | 3 | C |
| 4 | \`p88-adv-low-median-os\` | 1 | 2 | 2 | 1 | D |
| 5 | \`p60-doc-m1-absolute\` | 3 | 4 | 2 | 3 | C |
| 5 | \`p208-sexual-claim\` | 1 | 3 | 2 | 2 | D |
| 6 | \`prostate-erections\` | 4 | 4 | 2 | 4 | C |
| 6 | \`p99-rt-cos-photo\` | 3 | 2 | 1 | 1 | D |
| 7 | \`mst-multiple\` | 3 | 4 | 3 | 3 | A |
| 7 | \`p107-my-joint-uterine-6-claim\` | 1 | 1 | 2 | 2 | D |
| 8 | \`p67-p-sensitivity-first-claim\` | 3 | 3 | 3 | 3 | B |
| 8 | \`p78-hpv-sensitivity\` | 1 | 2 | 1 | 1 | D |
| 9 | \`her2-tdxd-toxicity\` | 4 | 4 | 3 | 3 | A |
| 9 | \`p662-r307-sae-claim\` | 3 | 3 | 2 | 1 | D |
| 10 | \`thy-vandetanib-boxed-qt\` | 4 | 4 | 3 | 3 | A |
| 10 | \`p107-neo-wbc-doses-claim\` | 1 | 2 | 2 | 1 | D |
| 11 | \`rcb-separates-outcome-without-io\` | 3 | 3 | 3 | 3 | B |
| 11 | \`p93-pd-b-ten-idfs-adj\` | 1 | 1 | 2 | 1 | D |
| 12 | \`gge-reg-fda-pembrolizumab-trastuzumab-gastric\` | 4 | 4 | 4 | 3 | A |
| 12 | \`sclc-us-label-tarlatamab\` | 4 | 3 | 2 | 1 | D |
| 13 | \`mpro-reg-nice-talazoparib\` | 4 | 4 | 4 | 3 | A |
| 13 | \`pscc-msi\` | 2 | 2 | 2 | 2 | C |
| 14 | \`mst-prevention-indirect\` | 3 | 4 | 4 | 4 | A |
| 14 | \`mprost-triplet-bridge\` | 4 | 4 | 2 | 4 | C |
| 14 | \`bcc-dutch-ranking\` | 1 | 2 | 1 | 1 | D |
| 15 | \`mnsclc-flaura2-ecog2-envelope-translation\` | 4 | 4 | 2 | 3 | C |
| 15 | \`gist-intrigue-loop-to-cardiac\` | 2 | 2 | 2 | 2 | C |
| 16 | \`csccm-no-cemiplimab-vs-pembrolizumab\` | 3 | 3 | 4 | 4 | B |
| 16 | \`rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head\` | 3 | 4 | 2 | 4 | Hold |
| 16 | \`sgc-rtog\` | 2 | 2 | 1 | 2 | D |

E is Evidence, R Relevance, T Transferability and C Clarity.

## 5. Where the three graders disagreed

### They built different rubrics

| | Opus | Neon | Astra | This guide |
|---|---|---|---|---|
| Scale | 1 to 4 | 1 to 4 | 0 to 3 | 1 to 4 |
| Separate accuracy gate | Yes, first | No | No separate step. A source contradiction scores 0 for evidence, which means D | Yes, first, with a Pending state |
| Rule for A | High bar on relevance, and at least 3 on the rest | Nothing below 3, and at least two 4s | Nothing below 2, with top marks for evidence and relevance | Nothing below 3, and relevance of 4 |
| Boundary claims | Capped at B | Evidence not scored. Can earn A | No stated cap. None earned A | Judged on how well the gap is shown. Can earn A with a label |
| Commonest fault reported | Table rows of little use, plus unclear wording | Context stripped from batch-written claims | Readers cannot tell if it fits them | Missing context, seen from three angles |

**The rules explain part of the gap, not all of it.** Applying Neon's grade rule to Opus's own scores gives 10 A, 7 B, 51 C and 32 D. Opus reported 3, 24, 52 and 21, and Neon reported 21, 27, 37 and 15 on its own sample. So Opus also scored more harshly, or drew a harder sample, or both. Our rule applied to Opus's scores gives 4, 13, 50 and 33. Neon did not publish a list of its 100 graded claims, so we cannot separate these causes or check for overlap.

### The same claim, graded differently

| Claim | Grades | What the difference shows |
|---|---|---|
| \`sgc-rtog\` | Opus D, Astra C | Is a true but thin registry fact context, or not worth showing? We side with Opus, because the reader cannot tell which cancer it is. |
| \`siii-alk-alectinib-vs-durvalumab-indirect\` | Both C | Same letter, opposite reasons. Opus gave it 2 for evidence, 3 for relevance, 2 for transferability and 2 for clarity (of 4). Astra gave 1, 3, 3 and 1 (of 3), so it thought the people were clear and Opus did not. The letter alone would hide this. |
| \`her2-tdxd-toxicity\` | Opus A, Neon A | Agreement on what a good harm claim looks like. |
| \`bcc-cream-schedule\` | Opus and Neon both flagged it | Agreement that page notes are not medical claims. |
| \`rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head\` | Neon best in class. Held here | A strong-looking absence can go out of date, or be too absolute, in one word. |
| Two claims from the SCOT trial | Opus C for \`pool82-claim-p82-scot-low-capox\`, Astra D for \`pool82-claim-scot-os-5y-itt-2026\` | Different sentences from one paper. One names the treatment and hides the numbers, and the other does the reverse. |

### Similar kinds of claim, treated differently

| Kind, in the samples | Opus | Neon | Astra |
|---|---|---|---|
| Translation | 0 A, 0 B, 13 C, 1 D | 2 A, 9 B, 3 C | 0 A, 1 B, 8 C |
| Absence | 0 A, 6 B, 2 C | 2 A, 3 B | 0 A, 3 B |
| Practice | 0 A, 6 B, 2 C, 2 D | 7 of 9 were A | 4 of 5 were A |

- **Translations** divided them most. Neon rewarded honesty about a gap. Opus and Astra wanted to see what the gap means for a choice.
- **Practice** claims split on one question: is an official rule strong evidence? It is strong evidence of what the rule says and no evidence that the treatment works. We score the first and say so.

### Differences of principle

- **Stand-in outcomes.** Opus lowered the strength score when a trial measured time without growth. We lower relevance instead. The trial may be excellent evidence for what it measured, and marking it down twice would be unfair.
- **Results that show no benefit.** Neon gave an A to a kidney cancer result showing no gain in lower-risk disease. Astra gave a B to a similar breast cancer result. We think a well-run negative result can be as useful as a positive one.
- **Studies with one group.** Opus gave \`mst-multiple\` 2 for evidence and Neon gave it 3. We chose 3, because the claim reports a rate and does not compare.
- **Fairness or usefulness.** If a claim is an honest "we do not know", is it finished work or a prompt for better work? We let it earn an A only if a reader could act on the gap by asking a sharper question.

## 6. Problems found in Edition 76 (as of 24 December 2026)

Nothing has been changed in OnCo as of 24 December 2026. These items are still being checked and have not yet been fixed. Only findings verified directly against Edition 76 or the cited source are marked confirmed; the rest remain under review. "Decision-cited" problems should come first, because people meet them while choosing.

### Fix first

**\`ks-us-pomalidomide-indication\`** (decision-cited). **Status: discrepancy confirmed in the label; under review (not yet fixed). Hold.**

> The US label includes pomalidomide for adults with AIDS-related Kaposi sarcoma after antiretroviral therapy has failed. For adults without HIV the approval is accelerated, based on how often tumours shrank.

The claim says that approval is accelerated for adults without HIV, which implies it is not for people with AIDS-related Kaposi sarcoma. In the [current label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2b25ef01-5c9e-11e1-b86c-0800200c9a66), the accelerated approval sentence stands in its own paragraph after both groups, and the summary at the top lists both groups in one bullet. We read it as covering both. The FDA's own approval page returned an error, so a second reader should confirm this before the wording changes.

**\`um-later-tebentafusp\`** (decision-cited). **Status: missing evidence confirmed; not yet fixed.**

> For uveal melanoma with the tissue type tebentafusp needs, and already treated after spreading, tebentafusp is an option to discuss, on evidence carried over from untreated people.

The claim says the evidence is carried over from untreated people. Direct evidence in previously treated people exists and is not in OnCo. A phase 2 study of 127 people ([PMID 36229663](https://pubmed.ncbi.nlm.nih.gov/36229663/), [doi:10.1038/s41591-022-02015-7](https://doi.org/10.1038/s41591-022-02015-7)) reported 62% alive at one year (range 53% to 70%), a median survival of 16.8 months and tumours that shrank in 5%. A longer follow-up of the same study, now counting 146 people ([PMID 38844408](https://pubmed.ncbi.nlm.nih.gov/38844408/), [doi:10.1136/jitc-2024-009028](https://doi.org/10.1136/jitc-2024-009028)) reported 62%, 40%, 23% and 14% alive at one, two, three and four years. The study had no comparison group. Both papers should be added.

**\`nmibc-duration\`** (decision-cited). **Status: confusing direction confirmed; under review (not yet fixed). Hold.** Quoted in class 3. Someone needs to read the full paper, state which duration was the reference, and rewrite it.

**\`sclc-us-label-tarlatamab\` and 20 others.** **Status: confirmed in Edition 76; not yet fixed.** These label or access claims do not name the drug in the sentence:

- Bowel cancer: \`mcrc-us-label-sotorasib\`, \`mcrc-us-label-fruquintinib\`, \`mcrc-us-label-ftd-bev\`, \`mcrc-us-label-nivolumab\`, \`mcrc-us-label-pembrolizumab\`, \`mcrc-eu-label-fruquintinib\`, \`mcrc-eu-label-ftd-bev\`, \`mcrc-eu-label-nivolumab\`
- Leukaemia: \`aml-us-label-ivosidenib\`, \`aml-us-label-gilteritinib\`, \`aml-us-label-revumenib\`, \`aml-eu-label-ivosidenib\`, \`aml-eu-label-oral-azacitidine\`
- Lung cancer: \`sclc-us-label-durvalumab\`, \`sclc-us-label-tarlatamab\`, \`sclc-eu-label-durvalumab\`, \`sclc-eu-label-tarlatamab\`, \`nsclc3-ema-osimertinib-access\`
- Other: \`ovrec-fda-trastuzumab-deruxtecan-access\`, \`ovrec-ema-trastuzumab-deruxtecan-access\`, \`nbl-indication\`

**\`rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head\`**. **Status: wording discrepancy confirmed; not yet fixed.** Quoted in class 16. A 12-person randomised trial is listed as completed. Soften the absolute wording.

### Page notes stored as medical claims

**Status: confirmed in Edition 76; not yet fixed. All three are wired into the basal cell carcinoma decision aid.** \`bcc-dutch-ranking\` is quoted in class 14. The others are:

\`bcc-cream-schedule\`

> The card compresses different trial regimens into daily cream treatment.

\`bcc-retreatment\`

> The card uses failure of clinical success as a proxy for needing more treatment.

\`bcc-cream-schedule\` points at something real. The Dutch trial used imiquimod once a day on five days a week for six weeks, and fluorouracil twice a day for four weeks ([PMID 23683751](https://pubmed.ncbi.nlm.nih.gov/23683751/)). That is the fact to give people.

### Something important left out

| Claim | What the source adds | Status |
|---|---|---|
| \`p93-pd-b-ten-idfs-adj\` | A range of 0.33 to 2.04, so the result is unclear | Under review |
| \`p208-sexual-claim\` | P = 0.52, and a warning that the groups may differ | Under review |
| \`p88-adv-low-median-os\` | No formal testing was done | Under review |
| \`p107-neo-wbc-doses-claim\` | 12 of 17 people, beside 16 of 69 doses | Confirmed |
| \`p662-r307-sae-claim\` | What arms A, B and C were | Confirmed |
| \`pscc-msi\` (decision-cited) | A graded recommendation in the same guideline | Under review |
| \`pool82-claim-p82-scot-low-capox\` (decision-cited) | The full text gives figures for all low-risk disease: 91.0% against 89.1% alive at five years, ratio 0.87 (0.70 to 1.07). The claim gives none | Under review |
| \`meso-beat-interaction\` | The trial missed its main goal overall: 0.84 (0.66 to 1.06) | Under review |
| \`olaparib-effect-carries-over-after-io\` | The whole-trial survival result was 0.72 (0.56 to 0.93), and the subgroups were consistent | Under review |

### Easily misread, though faithful

- **\`prostate-long-adt\`** sets "worse survival" beside "P = 0.65 for non-inferiority". A large P value there means that the shorter course was **not** shown to be as good. Most readers will take it to mean no difference. Status: wording matches the abstract ([PMID 19516032](https://pubmed.ncbi.nlm.nih.gov/19516032/)); under review.
- **\`iml-reg-us-bortezomib\`** says that US bortezomib "covers" adults with mantle cell lymphoma. That could mean insurance or permission. Status: wording confirmed in Edition 76; under review.
- **\`p86-onc-plasma-same-claim\`** says "In 3 of 16 patients a plasma rise coincided with progression." It gives no cancer or test, and leaves out that the rise came **before** progression in 8 of 16. Neon thought it was filed under the wrong cancer. The stored cancer field is right (a childhood brainstem tumour), and the sentence is what needs work. Status: checked against OnCo's stored passage only; under review.

### Filed or labelled wrongly

- **\`bcc-stitches\`** cites a patient charity's web page and labels it a guideline. We found 22 claims like this, 10 of them decision-cited. The advice itself matches the page. OnCo's own rules say that a patient charity is never a guideline. Status: confirmed in Edition 76; not yet fixed.
- **\`wave11i-goodman-chronic-irae-melanoma-extended\`** reports a melanoma study among the breast cancer claims, as a translation, and never states the step from one to the other. Status: confirmed in Edition 76; not yet fixed.
- **33 claims about precancerous changes of the cervix** are filed under "event-free survival". Status: Opus's count, not rechecked here; under review.

### Checked and cleared

- **\`npc-polaris-os-to-cns\`**. Astra could not verify the trial's entry rules. The registry record [NCT02915432](https://clinicaltrials.gov/study/NCT02915432) does exclude people with symptomatic or progressing brain metastases, so the gap is real.

## 7. Questions for expert reviewers

### For oncologists

1. Is the label reading of \`ks-us-pomalidomide-indication\` right?
2. Which facts must always be in the sentence for each cancer? For lung cancer we would propose the type, the stage, the driver mutation and the line of treatment.
3. When is time without growth meaningful enough for a relevance score of 4? Slow-growing cancers may differ from fast ones.
4. Is the missing MRI detail in \`mst-multiple\` serious enough to cost it the A?
5. Can a translation be useful in clinic when the honest answer is "untested"? What would you want beside it?
6. When a trial shows no benefit in one subgroup, what should a patient be told?

### For biostatisticians and methodologists

1. Is it right to judge evidence against the claim's own question, so that a good one-group study can score 3 for a rate?
2. Is "about 20 people" a sensible floor? Should it depend on the width of the range instead?
3. How should we score interim results, repeated looks at the same trial and trials that missed their main goal?
4. Is the weakest-link rule better than separate cut-offs for each question? How stable are the letters when two people score independently?
5. Which way should a hazard ratio be shown when the source prints it in the opposite direction from the sentence?
6. How large a sample is needed to estimate the share of claims in each grade, given that most were written in batches from shared papers?

### For patient advocates

1. If the page heading names the cancer, does the sentence still need to? Six of our C grades become A if the answer is no.
2. Should a D be hidden, shown with a warning, or kept as data that can be found on request?
3. Do letters help? Could "D" beside a survival figure be read as bad news about the person?
4. Is "9 more in 100 alive at four years" clearer than a hazard ratio? Do you want both?
5. How much doubt belongs in the first sentence, and how much one tap away?
6. Which outcomes matter to you that we scored too low? Time in hospital, sex, work and tiredness are likely gaps.

## 8. Turning this into an automated check

No single check can do this. Simple rules catch missing words, AI graders can judge meaning if they are tested, and people decide the hard cases. Everything in this section is a proposal.

### (a) Simple rules that need no judgement

Each rule reads the stored record and the sentence together. The first group could stop a release once existing cases are fixed. The second should send claims to a review list, because it will catch some good ones.

| Rule | Size today (approximate) | Action |
|---|---:|---|
| A label or access claim must name its drug | 21 | Block |
| No page notes: "the card" in lower case, so the CARD trial is not caught | 3 | Block |
| A charity page may not be typed as a guideline | 22 | Block |
| An absence must store a date, a source and the search text | Not measured | Block |
| A quoted figure must appear in the linked passage or result | Existing checks to extend | Block |
| No opening that needs another sentence, such as "These searches" | 82 absences open "The searches" or "These searches" | Review, then block |
| Name the cancer in the sentence | About 22,780 | Review, decision-cited first (about 1,571) |
| A ratio in an effect or prognosis claim needs its range | About 1,576 | Review, decision-cited first (199) |
| A P value needs a size | About 351 | Review |
| A benefit word beside a ratio above 1.1 | 21 | Review. By eye, 1 of the 9 decision-cited hits was truly misleading |
| Arm letters with no treatment names | 28 | Review |
| Harms counted by dose | 63 | Review. Ask for the count of people |
| A count out of five people or fewer | 229 | Review. Keep as data |

OnCo already has a place to start. \`src/lib/reasoning/standalone-statements.test.ts\` bans openings that cannot stand alone, for some breast cancer claims. It could be widened one topic at a time. Limits should tighten as claims are fixed and never loosen to let a release through.

A useful new field would be **the reference group for each ratio**. With it, a rule could catch the \`nmibc-duration\` problem without guessing.

### (b) AI graders with fixed anchors

1. **Give the grader the sentence, the stored record and the source passage.** Without the source it must answer Pending on fidelity and never Pass.
2. **Grade twice, separately.** One pass sees only the sentence and scores transferability and clarity, as a reader would. The other sees the source and scores fidelity, evidence and relevance.
3. **Ask for scores and a quoted reason, never a letter.** Code works out the letter from the rule in section 2, so the rule cannot drift.
4. **Put the score tables and matched pairs in the prompt.** Use separate anchors for each kind of claim, and include good negative results and good boundary claims.
5. **Test against a calibration set.** Have at least two people grade a set that covers all seven kinds, both batch-written and hand-written claims, and all four grades. The 35 examples here can seed it after expert review. Keep a second set hidden from the prompt.
6. **Report agreement for each question and each kind,** not one overall figure. Track serious misses separately: a claim that people put on Hold or graded D and the AI graded A or B.
7. **Use graders from more than one model family,** and send disagreements to people. Two models agreeing is not proof. All three graders here missed how often good claims leave out the cancer's name, and Neon's best absence claim had a problem in its own stored search.
8. **Publish the ledger.** Every graded claim should have its identifier, scores, reasons, grader version and edition. Without that, results cannot be audited.

### (c) When a person must look

Send a claim to a named expert when any of these is true:

- It fails or is Pending on fidelity and is decision-cited.
- Two graders differ by two points on any question, or one gives A and another gives D.
- It is about a boxed warning, a fatal side effect, who may have a drug, or stopping or shortening treatment.
- It is a boundary claim about to be graded A.
- Its source is corrected or retracted, or a label or guideline changes.
- An absence names an ongoing trial, and that trial's record changes status or posts results.

### The improvement loop

1. **Find** weak claims with the rules, then the graders.
2. **Order** them: decision-cited fidelity problems first, then safety, then missing context, then the rest.
3. **Repair** the sentence from its source. Do not fill gaps from memory. If a table row answers no question, keep it as data and take it out of the sentences people read.
4. **Recheck** the repaired claim with a different grader. A rewrite can add an error.
5. **Learn.** Turn each confirmed fault into a rule or a calibration example.
6. **Measure** with a fresh random sample for each edition, weighted to the collection, and report the grades with their uncertainty.

A sensible first pass is small: the Hold items and other problems in section 6, then the cancer name in the 2,249 decision-cited claims.

## How this guide was made, and its limits

- **Inputs.** Three evaluations of Edition 76: Opus (100 claims), Neon (100) and Astra (50). At least one claim appears in more than one sample, so 250 is the number of gradings and not of different claims.
- **Quotations.** Every full claim shown as a quotation was copied by program from the edition's data file and compared with it again after writing.
- **Verification.** Of 35 featured claims, 31 match their sources in full and one in part (\`p99-rt-cos-photo\`). Two have open questions: \`nmibc-duration\` on direction and \`rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head\` on wording. One, \`bcc-dutch-ranking\`, is a page note that no medical source could confirm. Matching the source does not mean that the source is right.
- **Grades.** One AI grader set the final scores in section 4 after reading the other three evaluations, so they are not independent. Treat them as a starting point for expert review.
- **Suggested wording** is ours and has not been clinically reviewed.
`;
