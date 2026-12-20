import { ArrowRight, Check, Minus, ArrowUpRight } from "lucide-react";
import {
  caseUrl,
  dev,
  holdout,
  plans,
  runUrl,
  metrics,
  totals,
  label,
  type Metric,
  type Scenario,
} from "./model";
import { Wave } from "./Wave";

export function Cover() {
  return (
    <section className="cover">
      <Wave />
      <div className="kicker">
        Report 01 <span>/</span> Clinical reasoning
      </div>
      <h1>Does the graph change the answer?</h1>
      <p>
        Neon Medium passed one of six cases with entity lookup, two with the graph and five with guidance.
      </p>
    </section>
  );
}

export function Matrix({
  cases,
  path,
  metric = "overallPass",
  set,
}: {
  cases: Scenario[];
  path: string;
  metric?: Metric;
  set?: (m: Metric) => void;
}) {
  const arms = Array.from(new Set(cases.flatMap((c) => c.arms.map((a) => a.arm))));
  return (
    <>
      <div className="tools">
        <span>
          {cases.length} {cases.length === 1 ? "case" : "cases"}
        </span>
        <div className="switch" aria-label="Scoring rule" role="group">
          {(Object.keys(metrics) as Metric[]).map((k) => (
            <button key={k} aria-pressed={metric === k} onClick={() => set?.(k)}>
              {metrics[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="matrix" style={{ "--arms": arms.length } as React.CSSProperties}>
        <div className="mhead">
          <strong>Clinical question</strong>
          {arms.map((arm) => (
            <div key={arm}>
              {label(arm)}
              <b>{totals(cases, arm, metric)}</b>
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
              const score = a?.[metric];
              const result = score === true ? "Pass" : score === false ? "Miss" : "Unscored";
              return a ? (
                <a
                  className={"tile " + result}
                  href={caseUrl(path, c.id, arm)}
                  title={label(arm) + " · " + result}
                  aria-label={c.title + " · " + label(arm) + " · " + result}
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
        {metric === "overallPass"
          ? "Overall uses the archived verdict. On patient charts, both reasoning and source coverage must pass."
          : metric === "answerPass"
            ? "Reasoning counts answers that passed the verifier’s content checks."
            : "Sources counts answers with the required identifiers. A citation alone cannot verify a claim."}{" "}
        Select a question to compare answers or a cell to read one. Unscored answers are excluded from totals.
      </p>
    </>
  );
}

export function Story() {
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
            Explore the 14 development cases <ArrowUpRight />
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
            the answer missed all four required references. Paper search found three. Entities and Graph both
            found all four, yet neither answer earned credit for what the evidence changed or what to do next.
          </p>
          <p>
            Guided used the same graph. The skill asks the model to reconcile the chart, follow later reports,
            look for objections and bring the limits back into the answer. It passed every check here in 32
            calls, three fewer than Graph.
          </p>
          <a href={caseUrl("/review", "mcl-transplant", "full-graph", "guided-graph")}>
            Compare the two transplant answers <ArrowRight />
          </a>
          <p>
            In the pancreatic case, the referral and infusion log told different stories. The graph answer
            earned four checks. The distinction it missed was whether a gap in trial evidence rules out an
            option.
          </p>
          <a href={caseUrl("/review", "pancreatic-sequence")}>
            Read the surgery case <ArrowRight />
          </a>
        </div>
      </section>
      <section>
        <aside>
          03 <span> / </span> The limit
        </aside>
        <div>
          <h2>One case defeated all five approaches.</h2>
          <p>
            In the myeloma case, even the guided answer missed the check on uncertainty. The judge credited
            four reasoning checks and every required source.
          </p>
          <a href={caseUrl("/review", "myeloma-bcma", "guided-graph") + "&view=Grading"}>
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
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
