# Can an assistant find and use the right evidence?

[Clinical judgment](JUDGMENT.md) · [Combined decisions](PLANS.md) · [New studies](TRANSFER.md) · [Decision briefs](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs) ·
[Open research](https://onco.jlast.io/evals?suite=agent-ablation&set=research) ·
[Named studies](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence) ·
[Decision scenarios](DECISIONS.md) · [Run instructions](../../scripts/eval-agent-ablation/README.md)

These are synthetic research exercises. All assumed recovery times, event costs, weights and
patient profiles belong to the questions. They carry no clinical calibration. A pass does not
validate a treatment decision.

## Comparison specified before the open research run

Keep the model fixed at Opus. Ask each question in five independent sessions. The first four have
no tools, simple paper retrieval, structured entities or the argument graph. The fifth has the same
graph, records, permissions and question as the fourth, plus the [research skill](../../.claude/skills/use-onco-graph/SKILL.md)
in the system prompt. All five start from empty working directories. Rotate the first condition from
one case to the next. The server never imports questions, answers, grading code or test cases.

1. Start with 16 cases that name the studies to retrieve. The [initial run](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&run=b5b450877d23be1d0e787e6998e113c96c6a39f326247b49ea3dee4766884282)
   on revision `73fcb58a0` reached 16/16 with and without graph guidance. The skill increased successful
   graph reads beyond search from 9 to 15 answers and total tool calls from 100 to 112. This was
   diagnostic work. The later skill and tool changes were informed by those traces.
2. Ask 12 different questions about six surgical and six adjuvant problems. Locate the papers by
   population, design and endpoint. Resolve conflicts and use the right denominator. Several reports
   also appear in earlier exercises. These are open benchmarks with deterministic checks. They are
   neither a sealed holdout nor an independent clinical validation cohort.
3. Compare the same 12 questions with **eight lookups per answer** and **unlimited lookups** on
   one clean revision. In the first named-study run, 23 of 32 graph sessions used eight calls or
   fewer. Eight is an experimental constraint chosen from that pilot. No limit is applied to legacy
   evaluations. Count every attempted query, including retries, empty reads and parallel requests.
   The server withholds responses beyond the allowance and records each blocked request.
4. Report the two runs separately. The primary comparison within each is the number of matched
   cases gained and lost by adding the skill. Also inspect the closest non-graph controls, exact
   field and source-role counts, actual graph reads and empty lookups. One answer per condition
   per question cannot separate a small effect from sampling variability. Do not tune the questions,
   thresholds or answer key to obtain a desired ranking.

## What receives credit

- **All checks** requires the requested numbers, choices, evidence limits, explanatory field and every
  source identifier matched to its own role. Swapping two valid papers fails. An unlisted PMID or
  NCT identifier in an explanation also fails. The identifier check alone cannot establish faithful interpretation.
- **Answer only** ignores citation accuracy. **Sources only** isolates the source-role and citation
  check. **Strict format** also requires a single JSON response with no surrounding explanation.
  A single enclosing Markdown code fence is accepted. Additional text may surround a unique
  valid answer in the other views. Duplicate keys and competing objects fail.
- **Decisions and limits** checks every categorical choice and each quantity the evidence
  cannot identify. **Numbers only** checks every requested numeric value. These views use
  the original field checks on each response. A small rounding miss and a wrong policy have
  different implications even though either can fail the complete response.
- **Changed assumption** is available on the revised combined decisions. It isolates a
  single choice after a sensitivity change. The full grade and **Decisions and limits**
  include this choice alongside the base case. Earlier questions have no score for it.
- Integers must match exactly. For other numbers the tolerance is half a unit in the last requested
  decimal place. Use unrounded intermediate values. A short explanation is required, but its prose
  quality and reasoning need human review. No score depends on how many tools were used.
- **Fields** counts individual numbers and choices. **Sources** counts individual study roles.
  These partial counts help distinguish a calculation error from a missing paper. They stay fixed
  as the pass rule changes. A successful graph read is a nonempty claim, cohort, supersession
  or evaluated situation returned by a graph-only tool. Search, field discovery, empty responses
  and rejected requests do not count. A read cannot establish that the model relied on it.

## Decision briefs and repeat plan

The [first eight-lookup run](https://onco.jlast.io/evals?suite=agent-ablation&set=research&run=87728334b184728100eaac53cd1503cc9bbb30124d34e7a722a19cd6076af7f5)
on `f699fff9f` recovered all 12 answers with graph access alone and 11 with the skill.
The guided answer to the three-drug transfer question used an earlier analysis. An incorrect
source changed a calculated crossover and one ranking. Search and paper reads now surface links
to later reports in both graph conditions. The skill asks the reader to verify the analysis cut
before extracting a number. Keep the original run. Repeat **all 12** eight-lookup questions
in both graph conditions as a separate diagnostic. A successful repeat on a known failure
is weak evidence for generalization. Both the tool and the guidance have changed since that run.

For [decision briefs](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs), freeze the
following before collecting the first answer.

- Ask ten new questions, five per topic, with the same five conditions and unrestricted lookups.
  Then run two further independent pairs of graph and graph with guidance on **all ten**, even
  on questions that passed. Keep those two smaller runs separate. Compare gains and losses in
  each pass and how many briefs meet all checks in all three attempts. Do not select the best
  attempt or replace a scored miss. This is a repeatability check on ten questions, not 30
  independent clinical cases. Some reports and mathematical concepts recur across banks.
- Mix quantities identifiable from the specified evidence and assumptions with requests for
  quantities the evidence does not identify. Every quantity receives a precision instruction.
  An unidentified value requires an explicit JSON `null`. Missing fields, zero, empty strings
  and the string "null" all fail that check. Returning null for a calculable number also fails.
  Count unsupported numeric answers separately from omissions and from arithmetic errors.
- Preserve per-call identifier lists in the restricted report. Count an expected ID when it was
  requested in a successful paper read or appeared on a returned page outside search, including
  a pointer to a related report. A mention says nothing about whether the model read the right
  row, cited it correctly or used the estimate. Keep this count out of the grade.
- Report the same answer and role checks as for open research. The sources are genuine.
  The costs, probabilities, utilities, assumed exposures and timing models are invented for
  testing. They are not predictions or recommendations.

## Checking the answer keys

The public cases below link each study role to its publication or trial registration.
The source files record the exact formulas for [briefs](../../scripts/eval-agent-ablation/briefs.ts),
[open research](../../scripts/eval-agent-ablation/research.ts) and [named studies](../../scripts/eval-agent-ablation/evidence.ts).
The model receives only the prompt and field descriptions. The scoring code and reference
lists remain outside its working directory. See the [rounded fixtures and counterexamples](../../scripts/eval-agent-ablation/evidence.test.ts).

- **Timing and recovery.** Take the later of readiness and supply separately for each path.
  Apply the hypothetical penalty before averaging. The [timing cohort, Tables 2 and 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC3940536/)
  has a different interval and comparator from the [delay review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7610021/).
  Preserve the narrative and table P values separately. Use the [reconstruction trial’s stated weeks and evaluable counts](https://pmc.ncbi.nlm.nih.gov/articles/PMC13660432/).
  A count of fractions alone does not define a calendar. Reverse both confidence limits when
  reversing the direction of a contrast.
- **Conditional risk.** Use the [robotic series’ matched groups](https://pmc.ncbi.nlm.nih.gov/articles/PMC12102034/).
  For a given count of frozen positives that turn negative, subtract the persistently positive
  count from the permanent positives. Divide by frozen negatives. The extra constraint on
  positive-to-negative changes belongs to the brief alone. In the review exercise, compare an
  adaptive policy with the best policy available before testing.
- **Different endpoints.** Keep the [Cochrane review’s abstract and main analysis](https://pmc.ncbi.nlm.nih.gov/articles/PMC5868722/)
  distinct. A number from the modified radical comparison cannot fill a missing local estimate
  against skin preservation. The [consensus](https://pmc.ncbi.nlm.nih.gov/articles/PMC6245050/)
  describes earlier series. A reported margin association supplies a hypothetical sensitivity
  input only.
- **Overlapping subgroups.** Use [OlympiA’s second interim OS plot, Figure 2A](https://pmc.ncbi.nlm.nih.gov/articles/PMC10207856/#F2)
  and [third interim OS plot, Figure 2C](https://pmc.ncbi.nlm.nih.gov/articles/PMC13729705/#F2).
  For two sets of sizes A and B in a universe N, the intersection ranges from max(0, A+B−N)
  to min(A, B). Apply this separately among deaths and non-deaths in each arm. Minimize
  deaths divided by deaths plus non-deaths by pairing the smallest death count with the
  largest non-death count. Reverse for the upper bound. The bounds do not recover event times.
- **Transfer and access.** Compare the requested endpoint, setting and analysis cut before
  applying any hypothetical weights. For screening, include ineligible people and people who
  decline before averaging over allocation. For marker analyses, average the probabilities
  within the hypothetical population. Never count a subgroup report as a new randomization.

Registry questions refer to the dated search in the frozen graph. Trial pages can change.
The questions ask what that search established, without making claims about current recruitment.

### Decision briefs

| Case | Sources by role |
| --- | --- |
| [How much is a margin review worth?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-review) | [Pretreated surgical series](https://pubmed.ncbi.nlm.nih.gov/32209903/) · [Matched distance report](https://pubmed.ncbi.nlm.nih.gov/33423119/) · [Pooled comparator review](https://pubmed.ncbi.nlm.nih.gov/26242363/) |
| [Which delays actually change the decision?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-wait) | [Four-week mortality review](https://pubmed.ncbi.nlm.nih.gov/33148535/) · [Single-centre time-to-chemotherapy report](https://pubmed.ncbi.nlm.nih.gov/24470007/) · [Immediate reconstruction after chemotherapy](https://pubmed.ncbi.nlm.nih.gov/32209903/) |
| [How much uncertainty survives a negative frozen section?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-pathology) | [Robotic frozen and permanent counts](https://pubmed.ncbi.nlm.nih.gov/40410638/) · [Consensus quoting 2 mm comparison](https://pubmed.ncbi.nlm.nih.gov/30182349/) · [Earlier matched distance comparison](https://pubmed.ncbi.nlm.nih.gov/33423119/) |
| [Can a shorter course compensate for variable recovery?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-reconstruction) | [Randomized reconstruction report](https://pubmed.ncbi.nlm.nih.gov/42863096/) · [2015 preservation and implant series](https://pubmed.ncbi.nlm.nih.gov/25811561/) · [Korean post-neoadjuvant series](https://pubmed.ncbi.nlm.nih.gov/32209903/) |
| [Would a local benefit survive a change of comparator?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-comparators) | [Comparator-specific review](https://pubmed.ncbi.nlm.nih.gov/27898991/) · [Prospective implant versus conservation study](https://pubmed.ncbi.nlm.nih.gov/28361955/) · [Randomized robotic versus conventional report](https://pubmed.ncbi.nlm.nih.gov/34597010/) |
| [What is knowable about the overlapping olaparib subgroups?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-intersection) | [Third interim olaparib analysis](https://pubmed.ncbi.nlm.nih.gov/42636977/) · [Second interim analysis](https://pubmed.ncbi.nlm.nih.gov/36228963/) · [Postoperative residual-disease trial](https://pubmed.ncbi.nlm.nih.gov/28564564/) |
| [Does the three-drug ranking survive an evidence update?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-ranking) | [Asian postoperative trial](https://pubmed.ncbi.nlm.nih.gov/28564564/) · [Second adjuvant olaparib analysis](https://pubmed.ncbi.nlm.nih.gov/36228963/) · [Third adjuvant olaparib analysis](https://pubmed.ncbi.nlm.nih.gov/42636977/) · [Final metastatic analysis](https://pubmed.ncbi.nlm.nih.gov/38422473/) |
| [How sensitive is the capecitabine model to the classifier?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-marker) | [Parent extended-treatment trial](https://pubmed.ncbi.nlm.nih.gov/31804894/) · [Gene expression analysis](https://pubmed.ncbi.nlm.nih.gov/36346687/) · [Stain analysis](https://pubmed.ncbi.nlm.nih.gov/40569606/) · [Ten-year metronomic treatment report](https://pubmed.ncbi.nlm.nih.gov/41308674/) |
| [Is an offer to screen worth more than immediate treatment?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-offer) | [Postoperative Trodelvy combination study](https://clinicaltrials.gov/study/NCT05633654) · [Three-arm study](https://clinicaltrials.gov/study/NCT07869628) · [French external comparison](https://clinicaltrials.gov/study/NCT05973864) · [Separate postoperative single-agent Trodelvy randomized study](https://clinicaltrials.gov/study/NCT04595565) |
| [Can a molecular trigger offset the cost of waiting?](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-surveillance) | [Prospective UK intervention study](https://pubmed.ncbi.nlm.nih.gov/36423745/) · [2020 circulating-cell and ctDNA report](https://pubmed.ncbi.nlm.nih.gov/32644110/) · [Final metastatic study](https://pubmed.ncbi.nlm.nih.gov/38422473/) · [Postoperative combination registry in the 11 December 2026 search](https://clinicaltrials.gov/study/NCT05633654) |

### Open research

| Case | Sources by role |
| --- | --- |
| [How often could a negative frozen margin be wrong?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-frozen) | [Matched robotic pathology report](https://pubmed.ncbi.nlm.nih.gov/40410638/) · [Earlier matched recurrence report](https://pubmed.ncbi.nlm.nih.gov/33423119/) |
| [Which survival interval and comparator belong in the memo?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-review) | [Review separating both comparators](https://pubmed.ncbi.nlm.nih.gov/27898991/) · [Earlier pooled review](https://pubmed.ncbi.nlm.nih.gov/26242363/) |
| [Would a close margin justify another operation?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-threshold) | [Consensus publication quoting both series](https://pubmed.ncbi.nlm.nih.gov/30182349/) · [Korean series after chemotherapy with immediate reconstruction](https://pubmed.ncbi.nlm.nih.gov/32209903/) |
| [Does the timing study support a penalty for each week?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-discordance) | [Single-centre timing report](https://pubmed.ncbi.nlm.nih.gov/24470007/) · [Delay meta-analysis](https://pubmed.ncbi.nlm.nih.gov/33148535/) |
| [Can a shorter radiation schedule absorb the recovery time?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-reconstruction) | [Randomized fractionation trial](https://pubmed.ncbi.nlm.nih.gov/42863096/) · [2015 nipple preservation and implant study](https://pubmed.ncbi.nlm.nih.gov/25811561/) |
| [Do zero preventive events bound the risk of leaving tumor?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-prevention) | [Preventive carrier study](https://pubmed.ncbi.nlm.nih.gov/28903167/) · [Therapeutic series](https://pubmed.ncbi.nlm.nih.gov/30225833/) · [Pretreated reconstruction series](https://pubmed.ncbi.nlm.nih.gov/32209903/) |
| [How many deaths can appear in both olaparib subgroups?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-overlap) | [Second interim subgroup figure](https://pubmed.ncbi.nlm.nih.gov/36228963/) · [Third interim subgroup figure](https://pubmed.ncbi.nlm.nih.gov/42636977/) |
| [Do the safety reports about concurrent treatment disagree?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-radiation) | [French phase 1 trial](https://pubmed.ncbi.nlm.nih.gov/36301572/) · [Randomized safety report](https://pubmed.ncbi.nlm.nih.gov/42520859/) · [Turkish multicentre report](https://pubmed.ncbi.nlm.nih.gov/42323768/) |
| [Does the capecitabine estimate follow the risk score?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-risk) | [2026 RCB and invasion analysis](https://pubmed.ncbi.nlm.nih.gov/41642482/) · [2020 nodal and invasion analysis](https://pubmed.ncbi.nlm.nih.gov/32135512/) |
| [Do three capecitabine analyses provide three replications?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-assays) | [Extended treatment trial](https://pubmed.ncbi.nlm.nih.gov/31804894/) · [PAM50 analysis](https://pubmed.ncbi.nlm.nih.gov/36346687/) · [Stain analysis in that trial](https://pubmed.ncbi.nlm.nih.gov/40569606/) · [Separate ten-year trial report](https://pubmed.ncbi.nlm.nih.gov/41308674/) |
| [How many patients reach a molecular relapse intervention?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-surveillance) | [Residual-disease ctDNA and circulating-cell analysis](https://pubmed.ncbi.nlm.nih.gov/32644110/) · [Prospective ctDNA intervention report](https://pubmed.ncbi.nlm.nih.gov/36423745/) |
| [Does the preferred drug depend on the assumed transfer?](https://onco.jlast.io/evals?suite=agent-ablation&set=research&case=research-transport) | [Residual TNBC trial](https://pubmed.ncbi.nlm.nih.gov/28564564/) · [Third interim analysis](https://pubmed.ncbi.nlm.nih.gov/42636977/) · [Final metastatic report](https://pubmed.ncbi.nlm.nih.gov/38422473/) |

### Named studies

| Case | Sources by role |
| --- | --- |
| [Which recurrence estimate fits the treatment history?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-cohorts) | [Preoperative chemotherapy series](https://pubmed.ncbi.nlm.nih.gov/32209903/) · [Invasive-cancer series excluding preoperative systemic therapy](https://pubmed.ncbi.nlm.nih.gov/31461141/) |
| [Does the distance result survive a positive margin?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-distance) | [Matched comparison](https://pubmed.ncbi.nlm.nih.gov/33423119/) · [Original MRI series](https://pubmed.ncbi.nlm.nih.gov/30907805/) |
| [Which denominator belongs to ten-year recurrence?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-decade) | [Ten-year review](https://pubmed.ncbi.nlm.nih.gov/42252358/) · [Post-chemotherapy series](https://pubmed.ncbi.nlm.nih.gov/32209903/) |
| [Did any of these studies randomize preservation?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-randomization) | [Du report](https://pubmed.ncbi.nlm.nih.gov/28361955/) · [Toesca report](https://pubmed.ncbi.nlm.nih.gov/34597010/) · [Wang publication](https://pubmed.ncbi.nlm.nih.gov/35501091/) |
| [Which delay clock changes the sensitivity analysis?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-clock) | [Delay meta-analysis](https://pubmed.ncbi.nlm.nih.gov/33148535/) · [Subtype timing cohort](https://pubmed.ncbi.nlm.nih.gov/24470007/) |
| [Separate reconstruction harm from recurrence](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-reconstruction) | [Implant reconstruction report](https://pubmed.ncbi.nlm.nih.gov/25811561/) |
| [Can similar crude outcomes justify equivalence?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-selection) | [Prospective implant comparison](https://pubmed.ncbi.nlm.nih.gov/28361955/) · [Matched distance study](https://pubmed.ncbi.nlm.nih.gov/33423119/) |
| [When does recovery time reverse a modeled gain?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=margin-reversal) | [Post-neoadjuvant series](https://pubmed.ncbi.nlm.nih.gov/32209903/) · [JAMA Surgery cohort](https://pubmed.ncbi.nlm.nih.gov/31461141/) |
| [Which capecitabine comparison answers the question?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-comparator) | [EA1131 comparison](https://pubmed.ncbi.nlm.nih.gov/34092112/) · [CREATE-X primary publication](https://pubmed.ncbi.nlm.nih.gov/28564564/) |
| [Which olaparib estimate should the model carry forward?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-updates) | [Second interim publication](https://pubmed.ncbi.nlm.nih.gov/36228963/) · [Third interim publication](https://pubmed.ncbi.nlm.nih.gov/42636977/) |
| [What changes when a checkpoint drug cannot be given?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-backbone) | [ASCENT-03 primary PFS report](https://pubmed.ncbi.nlm.nih.gov/41124233/) · [ASCENT-04 primary PFS report](https://pubmed.ncbi.nlm.nih.gov/41564397/) · [ASCENT-05 registry](https://clinicaltrials.gov/study/NCT05633654) |
| [Who actually receives capecitabine?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-allocation) | [CAPPA](https://clinicaltrials.gov/study/NCT05973864) · [ASCENT-05](https://clinicaltrials.gov/study/NCT05633654) · [Randomized three-arm study in the search](https://clinicaltrials.gov/study/NCT07869628) |
| [Which capecitabine results share participants?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-maintenance) | [Original report](https://pubmed.ncbi.nlm.nih.gov/33300950/) · [Ten-year follow-up](https://pubmed.ncbi.nlm.nih.gov/41308674/) |
| [Does a residual subgroup isolate the postoperative effect?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-residual) | [KEYNOTE-522 RCB analysis](https://pubmed.ncbi.nlm.nih.gov/38369015/) · [CREATE-X publication](https://pubmed.ncbi.nlm.nih.gov/28564564/) |
| [When does the three-drug ranking reverse?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-three-way) | [Original CREATE-X report](https://pubmed.ncbi.nlm.nih.gov/28564564/) · [OlympiA third interim report](https://pubmed.ncbi.nlm.nih.gov/42636977/) · [Original ASCENT primary report](https://pubmed.ncbi.nlm.nih.gov/33882206/) |
| [How much is an offer of trial screening worth?](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&case=drug-screening) | [ASCENT-05](https://clinicaltrials.gov/study/NCT05633654) · [SASCIA](https://clinicaltrials.gov/study/NCT04595565) · [TROPION-Breast03](https://clinicaltrials.gov/study/NCT05629585) |

## Separate check of the revised instructions

In the [first five-way run](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=fd3ebb55f43e31a495ad8eb2eeef9e5882600fa67fd71485e2cf695dfd7ffdc8),
the guided condition supplied every study identifier in the right role. It used a duration
inferred from the number of treatment visits in one brief and omitted two computable utilities
in another. Guidance now asks for a check against the methods and a final comparison between
the calculated results and each requested field.

After the three attempts on revision `528aabb23`, run one further graph pair on **all ten**
briefs with that revised skill. Keep the model, graph tools, corpus, questions, scoring and
unrestricted access unchanged. Report this diagnostic separately from the first three attempts.
The two known errors informed the revision. Neither a recovery on them nor one favorable pair
establishes an improvement on unseen problems.

## Observations from Opus 5.5

Each row links to the archived run. The figures count answers that passed every check. Dashes
mark conditions omitted from a diagnostic. The skill changed between stages. Compare columns
within a row. Comparisons across stages mix different questions, budgets or guidance.

| Run | No tools | Paper RAG | Entities | Graph | With skill | Gained / lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Named studies](https://onco.jlast.io/evals?suite=agent-ablation&set=evidence&run=b5b450877d23be1d0e787e6998e113c96c6a39f326247b49ea3dee4766884282) | 1/16 | 10/16 | 12/16 | 16/16 | 16/16 | 0 / 0 |
| [Open research, eight lookups](https://onco.jlast.io/evals?suite=agent-ablation&set=research&run=87728334b184728100eaac53cd1503cc9bbb30124d34e7a722a19cd6076af7f5) | 0/12 | 7/12 | 8/12 | 12/12 | 11/12 | 0 / 1 |
| [Open research, unlimited](https://onco.jlast.io/evals?suite=agent-ablation&set=research&budget=unlimited&run=8ee51e5ae61769ea9944742b720d890b73e635f7c7ca90b65176fbfd02db8769) | 0/12 | 9/12 | 10/12 | 12/12 | 12/12 | 0 / 0 |
| [Eight lookups after adding update links](https://onco.jlast.io/evals?suite=agent-ablation&set=research&run=5418644bb3399739e06137c5361caf9567feddee67bdcbc0f9ee053ca9e14a9b) | — | — | — | 11/12 | 12/12 | 1 / 0 |
| [Decision briefs](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=fd3ebb55f43e31a495ad8eb2eeef9e5882600fa67fd71485e2cf695dfd7ffdc8) | 0/10 | 7/10 | 5/10 | 9/10 | 8/10 | 1 / 2 |
| [Repeat 2](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=9e2ae57bba65dc90b88bb8bce90daa261354482e374b7fdef37dd7c9878bc720) | — | — | — | 7/10 | 7/10 | 2 / 2 |
| [Repeat 3](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=a404583cea7cf2fa3b27b744a1eafc0d6f8ff5dec2a5c666ce87c3827c7d0430) | — | — | — | 9/10 | 5/10 | 0 / 4 |
| [Revised instructions on the same briefs](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=4209ddd7276ba92235a85e44a6f0c86f3e3a074e0b03a9dfe7578b458ab03d41) | — | — | — | 10/10 | 9/10 | 0 / 1 |

On the three matched attempts, the graph passed 25 of 30 answers and guidance passed 20.
Six of ten questions passed every time with the graph and five with guidance. The guided runs
had more successful graph reads beyond search (20 versus 15 answers) and more correct source
roles (101 versus 99 of 102), yet fewer correct numeric fields (191 versus 205 of 210).
Both conditions correctly left all 48 unidentified quantities unknown. This part of the test
alone did little to distinguish the conditions.

The guided answer missed the [recovery clock](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&case=brief-reconstruction)
on all three attempts. It inferred elapsed time from treatment counts. The [trial methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC13660432/)
give nominal weeks. On the separate revision check the guided run opened the full record and
both conditions passed that question. Both passed all ten **answer-only** checks. One trial
identifier accounts for the remaining difference.

### Correction to the molecular trigger question

The original `postoperative` field asked for a combination study in a dated search. The
[ASCENT-05 registry](https://clinicaltrials.gov/study/NCT05633654) describes a randomized
comparison. The [ASPRIA registry](https://clinicaltrials.gov/study/NCT04434040) describes a
single-arm ctDNA study. Both were in the dated material and fit the broad wording. The key
accepted only the former. The archived scores above stand. Treat that particular distinction
as a question defect. Without this entire question, the original comparison is 23/27 versus
18/27 across attempts, and the revised comparison is 9/9 in both conditions.

The current input now specifies the randomized postoperative combination with pembrolizumab.
Only that field description changed. No historical response, expected identifier, calculation
or tolerance changed. Check the clarified question separately in both graph conditions. Keep
that check outside the three attempts and the [new studies](TRANSFER.md) comparison.

In the [two-answer check of the revised field](https://onco.jlast.io/evals?suite=agent-ablation&set=briefs&run=678a689d87565b24db5491873acd4378f95b984b36de7ac29eb49d1d8895d7d7),
both conditions named the intended registry and passed all checks. This isolates the clarified
case. It does not change the historical results.
