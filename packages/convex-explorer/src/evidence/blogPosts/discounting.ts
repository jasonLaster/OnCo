export const DISCOUNTING_BODY = `
**Sometimes.** In one breast cancer trial, OnCo counted a small group's result as disagreement even though it was close to the overall result. In an ovarian cancer trial, OnCo made the opposite mistake. It said “supported” because the cancer took longer to progress, even though the group given the drug first had shorter median survival.

This is an AI review of **Edition 76 on 24 December 2026**. No clinician has checked it. It is not medical advice. We are building the proposed changes. They have not shipped.

![A magnifying glass brings the veins of one blue leaf into focus among overlapping leaves.](/blog/discounting.webp "AI-generated illustration")

A reader needs to know **which outcome** a rating describes. How sure are we? How much could it help? What harms were measured? What depends on the person's priorities? A serious outlook can change how much uncertainty someone accepts. It cannot make the evidence more certain.

## When an extra paper lowers the grade

OnCo starts with a grade for a claim and lowers it for concerns such as bias or inconsistent findings. In a test of decision claims backed by multiple papers, **49 of 215 got stronger when a paper was removed**. One common reason was how OnCo treated small groups within a trial.

\`\`\`disclosure
How the reviewers counted
An independent review found 47 of 193. The repeat analysis used a slightly wider definition. Removing a paper can legitimately raise confidence if the findings really conflict. Neither count tells us how many downgrades were mistakes.

The review found little evidence that the rules systematically favour standard care. Established treatments lost marks too. The rules could also struggle to distinguish two promising alternatives without a direct comparison.
\`\`\`

In CLEOPATRA, researchers tested adding pertuzumab to trastuzumab and docetaxel for metastatic HER2-positive breast cancer. The [long-term report (PMID 32171426)](https://pubmed.ncbi.nlm.nih.gov/32171426/) found median survival of **57.1 months with pertuzumab and 40.8 months without it**.

\`\`\`diagram:discount-range
\`\`\`

The smaller group leaves more room for uncertainty. Its estimate alone gives little reason to doubt the whole trial. Edition 76 rated the option uncertain. The review proposes high certainty for the survival benefit in the trial as a whole.

\`\`\`disclosure
What the lines mean and where they came from
A hazard ratio below 1 favours adding pertuzumab here. The lines show the uncertainty around each estimate. The subgroup's range includes both the overall estimate and 1. We cannot be sure of the effect in that group.

The review used Edition 76 for the subgroup of 88 people. The [earlier report (PMID 23602601)](https://pubmed.ncbi.nlm.nih.gov/23602601/) does not give that subgroup estimate in its abstract. The whole-trial estimate shown here comes from the long-term report. A separate note about a rival treatment also blocked the option in OnCo.
\`\`\`

## When “supported” hides shorter survival

ARIEL4 compared rucaparib with chemotherapy for relapsed BRCA-mutated ovarian cancer. Edition 76 ranked rucaparib first of nine options. Its high grade for delaying progression outweighed a moderate grade for the survival finding.

\`\`\`diagram:discount-months
\`\`\`

Many people assigned to chemotherapy later received rucaparib. That makes it harder to explain the survival difference. The shorter median survival still needs to be visible alongside the delay in progression.

[Progression report (PMID 35298906)](https://pubmed.ncbi.nlm.nih.gov/35298906/) · [Final survival report (PMID 39914419)](https://pubmed.ncbi.nlm.nih.gov/39914419/)

\`\`\`disclosure
How often did the two outcomes move together?
Among comparisons that clearly delayed progression and reported survival, 117 of 221 also showed clearly better survival in the repeat analysis. An independent count gave 114 of 222. Small trials, early reporting and people switching treatment can leave survival unresolved. An unclear result cannot establish that a treatment failed.
\`\`\`

## When the answer depends on the goal

In [PRIME II (PMID 36791159)](https://pubmed.ncbi.nlm.nih.gov/36791159/), older women with low-risk breast cancer had breast-conserving surgery and endocrine therapy. The trial asked what happened if they left out radiotherapy.

\`\`\`diagram:discount-prime
\`\`\`

Edition 76 called this “contested”. The findings can both be true. A person weighing a course of radiotherapy against the chance of cancer returning in the breast needs to see both outcomes.

## What would change

Simply relaxing the rules would leave ARIEL4 labelled “supported”. In one simulation, the number of supported options rose from **165 to 216**. Of those 216, **76** lacked a survival claim in favour at moderate certainty or higher, and **87** had no measured harm. These groups can overlap.

\`\`\`diagram:discount-scenarios
\`\`\`

The first changes belong together. Give each outcome its own grade. Check whether a subgroup really conflicts with the trial. Apply each caution to the claim it questions. Use the same rules wherever OnCo displays a verdict. A worse survival result in the same comparison must be able to stop an overall endorsement.

**Harm needs equal attention.** Edition 76 had no measured tolerability for 459 of 837 options. Show the gaps. Distinguish how often an event happened from how often it happened *in excess of the alternative*. Check for few events and short follow-up before giving a high grade.

**Ask what matters to the person.** The only goal the reviewed rules could read was a wish to preserve fertility. Show what happened on the studied alternative, how much changed and over what time. Where the outlook is unknown, say so. Let people choose a priority without a preset answer. Their choice should guide the discussion without changing grades or overriding safety restrictions.

\`\`\`diagram:discount-cases
\`\`\`

## How we would test it

The proposed test would hold out entire trials and ask at least two oncologists per case to review about 60 cases without seeing OnCo's labels. Score certainty and treatment recommendations separately. Reject the change if fewer false alarms come with more unwarranted survival claims or hidden harms.

\`\`\`disclosure
What the review can and cannot tell us
Three independent AI reviews informed this synthesis. They sampled 18, 18 and 10 cases in different ways and could see the existing grades. The worked examples were chosen to illustrate problems. They cannot establish error rates.

The review checked case figures against Edition 76 records. It did not verify every result against full papers. The proposed grades are hypotheses. Nobody tested how patients understood the labels.

The reviewers disagreed on when to count a subgroup as conflicting, how to grade side effects and whether goals should reorder options. A blinded clinical review and a test of what readers understand are still needed.
\`\`\`
`;
