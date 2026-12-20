import { ArrowRight, Check, Minus, ArrowUpRight } from "lucide-react";
import {
  caseUrl,
  dev,
  holdout,
  plans,
  runUrl,
  visibleArms,
  armInfo,
  totals,
  label,
  type Scenario,
} from "./model";
import { Preview } from "./Preview";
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
        Neon Medium passed five of six cases with the graph and its research skill. With entity lookup it
        passed one.
      </p>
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
  const paired = cases.some(c => c.category?.startsWith("One question"));
  if (paired) arms.sort((a, b) => ["entities", "read-graph", "full-graph"].indexOf(a) - ["entities", "read-graph", "full-graph"].indexOf(b));
  return (
    <>
      {paired && (
        <details className="prompt">
          <summary>How one question is graded</summary>
          <p>Each model commits to a provisional choice, one question and a prediction before the care team replies.
            Two independent continuations see different answers to that same question.</p>
          <p>A pass requires asking about the decisive fact, anticipating both outcomes, responding appropriately
            to each and grounding the reasoning in a source. Some plans should stay fixed. The scenarios use
            fictional care-team constraints and have not been clinically validated.</p>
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
            the answer missed all four required references. Paper search found three. Entities found all four,
            yet its answer earned no credit for what the evidence changed or what to do next.
          </p>
          <p>
            Graph used the research skill. It asks the model to reconcile the chart, follow later reports,
            look for objections and bring the limits back into the answer. It passed every check here in 32
            calls.
          </p>
          <a href={caseUrl("/review", "mcl-transplant", "entities", "guided-graph")}>
            Compare the two transplant answers <ArrowRight />
          </a>
          <p>
            In the pancreatic case, the referral and infusion log told different stories. The Graph answer
            earned credit for distinguishing a gap in trial evidence from proof that an option is ruled out.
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
          <h2>Every approach missed the same case.</h2>
          <p>
            In the myeloma case, even the Graph answer missed the check on uncertainty. The judge credited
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
