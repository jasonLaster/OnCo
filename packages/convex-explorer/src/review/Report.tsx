import { ArrowRight, Check, Minus } from "lucide-react";
import {
  REPORT_01_SLUG,
  REPORT_02_SLUG,
  REPORT_03_SLUG,
  armInfo,
  caseUrl,
  dev,
  holdout,
  label,
  oneQuestionRun,
  opusComplexRun,
  opusEvidenceRun,
  opusJudgmentRun,
  opusNewStudiesRun,
  opusOpenResearchRun,
  opusPlansRun,
  plans,
  reportUrl,
  runUrl,
  totals,
  visibleArms,
  type Scenario,
} from "./model";
import { Preview } from "./Preview";
import { Wave } from "./Wave";

export type EditorialReport = {
  slug: string;
  number: string;
  topic: string;
  title: string;
  standfirst: string;
  date: string;
  model: string;
  headlineStat: string;
  headlineDetail: string;
  runKey: string;
  runLinkLabel: string;
  linkedRunKeys: string[];
};

export const EDITORIAL_REPORTS: EditorialReport[] = [
  {
    slug: REPORT_01_SLUG,
    number: "01",
    topic: "Clinical reasoning",
    title: "Does the graph change the answer?",
    standfirst:
      "Neon Medium passed five of six cases with the graph and its research skill. With entity lookup it passed one.",
    date: "Dec 19, 2026",
    model: "Neon Medium",
    headlineStat: "5/6 holdout · 13/14 dev",
    headlineDetail: "Graph + skill vs 1/6 Entities and 0/6 Papers on locked unseen charts",
    runKey: holdout,
    runLinkLabel: "Open the holdout run",
    linkedRunKeys: [holdout, dev, plans],
  },
  {
    slug: REPORT_02_SLUG,
    number: "02",
    topic: "Decision sensitivity",
    title: "Does drafting private claims help pick one question?",
    standfirst:
      "Across 48 blind-selection charts, read-only Graph matched Entities at 42/48 while private session drafts scored 39/48.",
    date: "Dec 20, 2026",
    model: "Neon Medium",
    headlineStat: "42/48 Graph · 39/48 Drafts",
    headlineDetail: "144 consultations across 12 cancer families with paired care-team continuations",
    runKey: oneQuestionRun,
    runLinkLabel: "Open the 48-case run",
    linkedRunKeys: [oneQuestionRun],
  },
  {
    slug: REPORT_03_SLUG,
    number: "03",
    topic: "Baseline & saturation",
    title: "Where structured prompts hit a ceiling",
    standfirst:
      "On Opus 5.5, Graph + skill swept Evidence challenge (16/16), Open research (12/12), New studies (8/8), and Combined decisions (6/6), motivating zero-clue patient charts.",
    date: "Dec 19, 2026",
    model: "Opus · 5.5",
    headlineStat: "16/16 Evidence · 12/12 Research",
    headlineDetail: "Five-arm Opus ablations across six structured clinical benchmarks",
    runKey: opusEvidenceRun,
    runLinkLabel: "Open the Evidence challenge run",
    linkedRunKeys: [
      opusEvidenceRun,
      opusOpenResearchRun,
      opusNewStudiesRun,
      opusPlansRun,
      opusJudgmentRun,
      opusComplexRun,
    ],
  },
];

export function findEditorialReport(slug: string): EditorialReport | undefined {
  return EDITORIAL_REPORTS.find((r) => r.slug === slug);
}

export function findEditorialReportByRunKey(key: string): EditorialReport | undefined {
  return EDITORIAL_REPORTS.find((r) => r.linkedRunKeys.includes(key));
}

export function ReportsIndex() {
  return (
    <>
      <section className="cover cover-index">
        <Wave />
        <div className="kicker">
          Evaluations <span>/</span> Reports
        </div>
        <h1>Evaluation reports</h1>
        <p>
          Paired studies comparing clinical reasoning with no tools, paper search, entity lookup, and the
          OnCo evidence graph. Every figure links to an archived run.
        </p>
      </section>

      <div className="report-list" aria-label="Published evaluation reports">
        {EDITORIAL_REPORTS.map((r) => (
          <a className="report-card" key={r.slug} href={reportUrl(r.slug)}>
            <div className="report-meta">
              <span className="kicker">
                Report {r.number} <span>/</span> {r.topic}
              </span>
              <span className="report-date">
                {r.model} · {r.date}
              </span>
            </div>
            <h2>{r.title}</h2>
            <p className="report-standfirst">{r.standfirst}</p>
            <div className="report-foot">
              <div className="report-stat">
                <b>{r.headlineStat}</b>
                <span>{r.headlineDetail}</span>
              </div>
              <span className="report-open">
                Read report <ArrowRight size={16} />
              </span>
            </div>
          </a>
        ))}
      </div>

      <p className="note">
        Looking for individual benchmark runs or ablations?{" "}
        <a href="/evals/runs">Browse all archived runs</a>.
      </p>
    </>
  );
}

export function Cover({ report = EDITORIAL_REPORTS[0]! }: { report?: EditorialReport }) {
  return (
    <section className="cover">
      <Wave />
      <div className="report-crumb">
        <a href="/evals">← All reports</a>
      </div>
      <div className="kicker">
        Report {report.number} <span>/</span> {report.topic}
      </div>
      <h1>{report.title}</h1>
      <p>{report.standfirst}</p>
    </section>
  );
}

export function Matrix({
  cases,
  path,
  graphSkill = false,
}: {
  cases: Scenario[];
  path: string;
  graphSkill?: boolean;
}) {
  const arms = Array.from(new Set(visibleArms(cases.flatMap((c) => c.arms)).map((a) => a.arm)));
  const paired = cases.some((c) => c.category?.startsWith("One question"));
  if (paired)
    arms.sort(
      (a, b) =>
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(a) -
        ["paper-rag", "entities", "read-graph", "full-graph"].indexOf(b),
    );
  return (
    <>
      {paired && (
        <details className="prompt">
          <summary>How one question is graded</summary>
          <p>
            Each model commits to a provisional choice, one question and a prediction before the care team
            replies. Two independent continuations see different answers to that same question.
          </p>
          <p>
            A pass requires asking about the decisive fact, anticipating both outcomes, responding
            appropriately to each and grounding the reasoning in a source. Some plans should stay fixed. The
            scenarios use fictional care-team constraints and have not been clinically validated.
          </p>
        </details>
      )}
      <div className="tools">
        <span>
          Overall · {cases.length} {cases.length === 1 ? "case" : "cases"}
        </span>
      </div>
      <div className="matrix" style={{ "--arms": arms.length } as React.CSSProperties}>
        <div className="mhead">
          <strong>Clinical question</strong>
          {arms.map((arm) => (
            <div key={arm}>
              <Preview className="column-info" content={armInfo(arm, graphSkill, paired)[1]}>
                {label(arm, graphSkill, paired)}
                <b>{totals(cases, arm)}</b>
              </Preview>
            </div>
          ))}
        </div>
        {cases.map((c) => (
          <div className="mrow" key={c.id}>
            <a className="question" href={caseUrl(path, c.id)}>
              {c.title || c.id}
              <ArrowRight size={17} />
            </a>
            {arms.map((arm) => {
              const a = c.arms.find((x) => x.arm === arm);
              const score = a?.overallPass;
              const result = score === true ? "Pass" : score === false ? "Miss" : "Unscored";
              return a ? (
                <a
                  className={"tile " + result}
                  href={caseUrl(path, c.id, arm)}
                  title={label(arm, graphSkill, paired) + " · " + result}
                  aria-label={c.title + " · " + label(arm, graphSkill, paired) + " · " + result}
                  key={arm}
                >
                  {score === true ? <Check size={17} /> : score === false ? <Minus size={15} /> : "?"}
                </a>
              ) : (
                <span key={arm} title="No answer in this run">
                  ·
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p className="note">
        Select a question to compare answers or a cell to read one. Unscored answers are excluded from totals.
      </p>
    </>
  );
}

export function Story({ report = EDITORIAL_REPORTS[0]! }: { report?: EditorialReport }) {
  const reportPath = reportUrl(report.slug);

  if (report.slug === REPORT_02_SLUG) {
    return (
      <div className="story">
        <section>
          <aside>
            01 <span> / </span> The protocol
          </aside>
          <div>
            <h2>One question before the care team replies.</h2>
            <p>
              Each of 12 cancer families contributes four fictional longitudinal charts (48 charts total, 144
              scored consultations). Three charts hinge on a different missing clinical fact; the fourth adds
              a constraint that keeps the immediate plan fixed.
            </p>
            <p>
              Before seeing any reply, the model locks a provisional choice, one free-text question, and a
              two-way forecast. A blinded classifier matches the question against the topic bank, then two
              separate continuations respond to opposite care-team answers.
            </p>
          </div>
        </section>
        <section>
          <aside>
            02 <span> / </span> The finding
          </aside>
          <div>
            <h2>Read-only Graph matched Entities; private drafts trailed by three cases.</h2>
            <p>
              Both Entities (42/48, 1,185 calls) and read-only Graph with the research skill (42/48, 1,576
              calls) passed 42 of 48 charts with zero errors. Adding private session drafts scored 39/48
              (1,634 calls). All three arms agreed on 43 of 48 charts.
            </p>
            <p>
              The five divergent cases tell a specific story: on the fixed colon chart, both graph arms
              handled the second continuation while Entities missed it. Conversely, on three charts
              (lymphoma, melanoma, CLL), the Drafts arm spent turns authoring session notes and missed the
              decisive question.
            </p>
            <div className="story-links">
              <a href={caseUrl(reportPath, "ask-colon-4", "entities", "read-graph") + "&view=Grading"}>
                Compare ask-colon-4 (Graph passed, Entities missed) <ArrowRight />
              </a>
              <a href={caseUrl(reportPath, "ask-lymphoma-4", "full-graph", "read-graph") + "&view=Grading"}>
                Compare ask-lymphoma-4 (Graph passed, Drafts missed) <ArrowRight />
              </a>
              <a href={caseUrl(reportPath, "ask-melanoma-2", "full-graph", "read-graph") + "&view=Grading"}>
                Compare ask-melanoma-2 (Graph passed, Drafts missed) <ArrowRight />
              </a>
            </div>
          </div>
        </section>
        <section>
          <aside>
            03 <span> / </span> Limits
          </aside>
          <div>
            <h2>Conditional decision sensitivity, not clinical validation.</h2>
            <p>
              These 48 charts form the development bank with fictional care-team constraints and local
              scheduling trade-offs. Sixteen reserve charts remain held out. Because four charts share each
              family, paired differences should be interpreted descriptively rather than as independent
              observations.
            </p>
          </div>
        </section>
        <section>
          <aside>Run records</aside>
          <div>
            <a className="record" href={runUrl(oneQuestionRun)}>
              One question · blind selection (48 charts · 144 consultations)
              <ArrowRight />
            </a>
          </div>
        </section>
      </div>
    );
  }

  if (report.slug === REPORT_03_SLUG) {
    const benchmarks = [
      ["Evidence challenge", "16 cases", "1/16", "10/16", "12/16", "16/16", opusEvidenceRun],
      ["Open research (unlimited)", "12 cases", "0/12", "9/12", "10/12", "12/12", opusOpenResearchRun],
      ["New studies (transfer)", "8 cases", "0/8", "5/8", "6/8", "8/8", opusNewStudiesRun],
      ["Combined decisions", "6 cases", "0/6", "3/6", "5/6", "6/6", opusPlansRun],
      ["Clinical judgment", "14 cases", "5/14", "10/14", "12/14", "13/14", opusJudgmentRun],
      ["Complex charts (early pilot)", "8 cases", "0/8", "3/8", "3/8", "2/8", opusComplexRun],
    ] as const;

    return (
      <div className="story">
        <section>
          <aside>
            01 <span> / </span> The pattern
          </aside>
          <div>
            <h2>Graph + skill consistently beat paper search and entity lookup.</h2>
            <p>
              Across five structured Opus 5.5 benchmarks run on Dec 19, 2026, Graph + skill hit 100% on
              Evidence challenge (16/16 vs 10/16 Papers and 12/16 Entities), Open research unlimited (12/12
              vs 9/12 Papers and 10/12 Entities), New studies (8/8 vs 5/8 and 6/8), and Combined decisions
              (6/6 vs 3/6 and 5/6).
            </p>
            <div className="bench-table-wrap">
              <table className="bench-table">
                <thead>
                  <tr>
                    <th>Benchmark</th>
                    <th>No tools</th>
                    <th>Papers</th>
                    <th>Entities</th>
                    <th>Graph + skill</th>
                  </tr>
                </thead>
                <tbody>
                  {benchmarks.map(([name, size, bare, rag, ent, guided, key]) => (
                    <tr key={key}>
                      <td>
                        <a href={runUrl(key)}>
                          {name} <small>({size})</small>
                        </a>
                      </td>
                      <td>{bare}</td>
                      <td>{rag}</td>
                      <td>{ent}</td>
                      <td>
                        <b>{guided}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
        <section>
          <aside>
            02 <span> / </span> Why we moved on
          </aside>
          <div>
            <h2>Structured prompts gave away the search plan.</h2>
            <p>
              When prompts named trials up front and asked for structured JSON decisions, Entities and
              unguided Graph both climbed near the ceiling (12/14 on Clinical judgment, 5/6 on Combined
              decisions). That left too little headroom to measure whether the research skill truly improved
              discovery.
            </p>
            <p>
              Stripping out study names and switching to messy longitudinal charts immediately broke that
              saturation — first exposing gaps in the 8-case Opus pilot (2/8) and then separating all five
              arms cleanly in Report 01 (0/6 → 0/6 → 1/6 → 2/6 → 5/6 on locked holdout).
            </p>
            <a href={reportUrl(REPORT_01_SLUG)}>
              Read Report 01 (Complex charts &amp; holdout) <ArrowRight />
            </a>
          </div>
        </section>
        <section>
          <aside>Run records</aside>
          <div>
            {benchmarks.map(([name, size, , , , , key]) => (
              <a className="record" href={runUrl(key)} key={key}>
                {name} · {size}
                <ArrowRight />
              </a>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="story">
      <section>
        <aside>
          01 <span> / </span> The test
        </aside>
        <div>
          <h2>What changes when the clues disappear?</h2>
          <p>
            Earlier questions named studies and trials. That gave the model a search plan. Here, a patient
            asks a question in their own words. A synthetic chart supplies the history, including corrections,
            conflicting notes and decisions that can’t wait for perfect evidence.
          </p>
          <p>
            We used 14 cases to develop the skill and set six aside. Every column above uses the same six
            questions. A separate model judged the answers without seeing tool histories. It looked for five
            things — chart history, connections between studies, their consequences, a next step and a limit
            on the evidence.
          </p>
          <a href={runUrl(dev)}>
            Explore the 14 development cases <ArrowRight />
          </a>
        </div>
      </section>
      <section>
        <aside>
          02 <span> / </span> The difference
        </aside>
        <div>
          <h2>Finding the papers was only part of the work.</h2>
          <p>
            A carpenter wanted to know how confident he could be about skipping a transplant. With no tools,
            the answer missed all four required references. Paper search found three. Entities found all four,
            yet its answer earned no credit for what the evidence changed or what to do next.
          </p>
          <p>
            Graph used the research skill. It asks the model to reconcile the chart, follow later reports,
            look for objections and bring the limits back into the answer. It passed every check here in 32
            calls.
          </p>
          <a href={caseUrl(reportPath, "mcl-transplant", "entities", "guided-graph")}>
            Compare the two transplant answers <ArrowRight />
          </a>
          <p>
            In the pancreatic case, the referral and infusion log told different stories. The Graph answer
            earned credit for distinguishing a gap in trial evidence from proof that an option is ruled out.
          </p>
          <a href={caseUrl(reportPath, "pancreatic-sequence")}>
            Read the surgery case <ArrowRight />
          </a>
        </div>
      </section>
      <section>
        <aside>
          03 <span> / </span> The limit
        </aside>
        <div>
          <h2>Every approach missed the same case.</h2>
          <p>
            In the myeloma case, even the Graph answer missed the check on uncertainty. The judge credited
            four reasoning checks and every required source.
          </p>
          <a href={caseUrl(reportPath, "myeloma-bcma", "guided-graph") + "&view=Grading"}>
            Inspect the missed check <ArrowRight />
          </a>
          <p>
            This is one run on six synthetic cases. The judge can miss a paraphrase. The result tells us where
            to look more closely, and cannot establish clinical safety or a reliable advantage on new cases.
          </p>
        </div>
      </section>
      <section>
        <aside>Run records</aside>
        <div>
          {[
            [holdout, "Six held-out cases"],
            [dev, "Development cases"],
            [plans, "Structured planning check"],
          ].map(([id, name]) => (
            <a className="record" href={runUrl(id!)} key={id}>
              {name}
              <ArrowRight />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
