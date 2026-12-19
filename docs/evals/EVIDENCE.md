# Can an assistant find and use the right evidence?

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
