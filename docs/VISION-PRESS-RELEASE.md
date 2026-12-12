# OnCo lets you check who was in a cancer trial, what it found and which parts apply to you

*Working backwards from the finished system. The announcement, walkthroughs and FAQ describe the intended end state
for readers, clinicians, editors and auditors. The people and visits are illustrative. The linked sources are real.
The [architecture white paper](IDEAL-ARCHITECTURE-WHITEPAPER.md) specifies the system design and invariants required
to deliver this release.*

**Patients and carers can take unanswered questions to clinic. A tumour board can check a plan against the course
of treatment. A guideline panel can see which conclusions a new report changes. An independent auditor can check
the words on the screen against the original table and the local guidance.**

## Press release

OnCo today released a way to check how closely a cancer trial fits the question you bring to clinic.
Open a treatment card and ask *Would the trial have admitted someone in my situation?* The card
shows what the researchers required, which facts are missing and where the team would have to make a judgement.
You can leave questions unanswered and print the ones that could change the discussion.

An abstract may give the main result and leave the reasons people stopped treatment in an appendix. A textbook
may still quote the first report after the researchers have followed people for longer. A guideline table can
give the local answer without showing how its conditions differ from the trial's. A fluent answer from a language
model can invent a figure or omit the condition that makes a true figure relevant. Someone reading all four
still has to check how a change in kidney function, another medicine or a previous course of radiotherapy affects
the question in front of them.

OnCo brings those checks together. Editors read the full reports, supplementary tables and protocols. They record each
comparison, the people counted, when follow-up began and what could weaken the conclusion. They check the wording
of each label and recommendation against a dated copy of its source. The software checks the copy's digital
fingerprint and connects these records in an argument graph. Follow any conclusion to see the evidence for it,
the evidence against it and the assumptions needed to apply it to a different group.

The same graph supplies the decision aids, cancer pages, sequencing tables and Ask OnCo. When a later report
changes the estimate of overall survival, a guideline panel can inspect every affected sentence alongside its previous
version. Earlier reports stay available. A change to a country's label can change the local answer while leaving
the trial result intact.

### A patient and a carer prepare for clinic

A person with stage III non-small-cell lung cancer has finished chemotherapy and radiotherapy given together.
The cancer could not be removed by surgery and has not grown since treatment. The family cannot find a PD-L1
result in the paperwork. PD-L1 is a protein the laboratory can look for on tumour cells. Does the missing
result mean the PACIFIC trial cannot tell them anything about durvalumab?

They open the PACIFIC card. The [trial investigators' subgroup report](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/)
explains who could enter.

> In the PACIFIC trial, patient provision of archived, pre-cCRT tumour tissue samples was optional and enrolment was not restricted based on PD-L1 expression.

The card explains that the samples came from before combined treatment. Some people had no test result available.
The analysis by PD-L1 level was exploratory. A result for the whole trial cannot tell this person how much they
would benefit.

They select England. [NICE recommendation 1.1](https://www.nice.org.uk/guidance/ta798/chapter/1-Recommendations)
includes a PD-L1 threshold of 1% or more of cells, platinum-based chemotherapy given alongside radiotherapy,
no progression and a commercial arrangement. The card leaves the local answer open. A missing report tells the
family nothing about the test result.

Under **What your team still needs to check**, they print three questions. *Was my sample tested? Can we see the
report, including which cells were counted, or does the lab need to test the tissue? Did my chemotherapy include
platinum?* They can close the page and clear the answers. The check runs on their device without sending their
answers to a server.

### A tumour board reviews what changed after progression

A person with metastatic breast cancer stopped one treatment because of side effects. The cancer grew during
the next. The person also has kidney disease and atrial fibrillation, takes warfarin and has had radiotherapy.
The HER2 stain on the latest biopsy is equivocal. The lab has a follow-up test pending.

The board replays both visits. It can see which drugs the person has already received, which treatment stopped
working and which was stopped for another reason. The pathologist sees the earlier and later samples separately.
The earlier result cannot fill the gap on the new biopsy. The board can see which options depend on the
pending test and which questions it can answer now.

The pharmacist opens the check for capecitabine. The [US label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e702d84d-7162-4751-bf37-d724cc7e45a5)
reports that capecitabine can increase exposure to warfarin. The card links the bleeding warning to the
instruction to check INR, the blood test used to monitor warfarin, more often. The record gives a kidney
function estimate but lacks the creatinine clearance the label uses. The card flags that gap alongside the
latest neutrophil and platelet counts. The radiation oncologist sees a possible overlap with a previous
treatment area and requests the original plan.

Alongside those checks, the board sees which trial protocols recorded a kidney function limit, which would have
excluded this person and which leave the question open. Exclusion limits how directly the team can use the
research. The treating team still decides whether an option is suitable. The meeting ends with named tasks for
pathology, pharmacy and radiotherapy, and a question for the person about which side effects matter most to them.

### An auditor checks one card

An auditor opens the proof on the PACIFIC card. The downloaded `ProofBundle` identifies the exact public text,
the rule that selected it and the sources behind each line. The auditor follows a line about severe events
from any cause to [Table 1 of the full report](https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/#T1). They
check the grade 3/4 row, both treatment columns, the PD-L1 group, the people who actually received treatment
and the footnote defining when events counted. A number from the adjacent column would fail this check.

The local access line follows a different path. The auditor compares the
[US label XML, section 1.1](https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/8baba4ea-2855-42fa-9bd9-5a7548d4cec3.xml),
the [European indication](https://www.ema.europa.eu/en/medicines/human/EPAR/imfinzi) and
[NICE's conditions](https://www.nice.org.uk/guidance/ta798/chapter/1-Recommendations). They can see which clause
supports the English card and why the US wording cannot fill a missing English criterion.

An independent verifier recomputes the digital fingerprints of the sources, the reasoning steps and the card.
It combines them into a single fingerprint, the Merkle root, and compares it with the independently published
release record. The auditor can reproduce the card with public test answers. The family's answers play no part
in the proof.

## External FAQ

### Does a match mean I should have this treatment?

No. A match tells you which stated conditions you meet. You can read the evidence, see the reasons for caution
and ask your team what else matters. The page cannot examine you, confirm a trial place or decide what risks
you would choose to take.

### Will I see the harms and what daily life was like?

Where the researchers reported them, the card shows serious side effects, treatment stops and what participants
said about symptoms and daily life. It says how many answered and when. You can open survival figures separately.
If the paper omitted an outcome or we could not read the appendix, the card tells you which happened.

### Can anyone see what I entered?

The host can see requests for public pages. The private session loads the material it needs before you answer.
It keeps your answers in memory, out of addresses, logs and analytics. You can disconnect before you begin.
Opening an outside source tells that site you visited. A printout or saved copy is yours to keep or share.

### Can a clinician challenge the order of the options?

Yes. Open the comparison to see whether the same trial compared the options directly. When the evidence comes
from different groups, OnCo explains why it cannot name a winner. Change which outcomes matter to you and see
which trade-offs change. The evidence, safety warnings and gaps stay visible.

### What can a regulator or medical editor verify?

The release record shows the source version, the editor's interpretation and what changed after review. A valid
proof establishes that the checked material matches that release. A reviewer can still find a mistake in the
interpretation. Report the public card and source location without personal details. The correction record lists
affected pages and explains what the editors changed or why they left the wording in place.

## Internal FAQ

### How can a static site do this much work privately?

Compile the evidence and public rules at build time. Give the browser a small program for the selected topic,
including the rules for unknown answers. Load the same files for every answer path. Test with the network
disconnected and compare outgoing requests across different answers. Run private Ask searches locally.
Keep session data out of public proof links and tools exposed to other software.

### Who writes the sentences?

Editors write the explanation and decide how to express doubt. The compiler fills each figure from a named
result and checks its group, comparator, unit and clock. It keeps quotations intact. If the source no longer
supports a sentence, the build identifies the affected words for review. A language model has no authority to
complete a missing cell.

### How do we choose between adding cancers and reading more deeply?

Coverage means answering the real clinical questions inside each cancer in depth, not collecting shallow abstracts.
Count each cancer once and report which clinical decisions, settings and outcomes are covered within it. Balance
common malignancies with rare cancers and missing outcomes. Claim full-text coverage only when a reviewer can trace
the evidence to the primary report and see which supplements and protocols were read or remain unavailable.

### What happens when the evidence changes before the product is ready?

Keep source corrections separate from changes to routing, ranking, labels and presentation. Flag the disputed
conclusion, preserve the history and show the owner the changed paths in a preview. The
[owner approves product changes by merging](PRODUCT-APPROVAL.md). A coverage target grants no release authority.

### What do we cut if the page grows too large?

Remove duplicate data and move the full audit trail to a separate public download. Keep the reason for caution,
the next question and the source link with the answer. Count the exported page, its hydration data and the
scripts a reader loads. A release that exceeds the agreed budgets waits for a smaller implementation.
