import { snapshot } from "./workstreams.generated";

type Progress = { done: number; total: number; hours: number | null; partial: boolean; unit: string };

function estimate(p: Progress | null) {
  if (!p || p.hours == null) return "No estimate";
  const unit = p.unit.split(" (")[0] ?? p.unit;
  return `${p.hours} ${p.hours === 1 ? unit.replace(/hours$/, "hour") : unit}${p.partial ? " + unestimated work" : ""}`;
}

export function OpsWorkstreamsPage() {
  return (
    <div className="ws-report" id="priorities">
      <p className="ops-kicker">Updated {snapshot.generated}</p>
      <table className="ops-table" aria-label="Workstreams in priority order">
        <thead><tr><th aria-label="Priority">Rank</th><th>Workstream</th><th>State</th><th>Milestones</th></tr></thead>
        <tbody>
          {snapshot.rows.map(w => (
            <tr key={w.name}>
              <td>{w.priority}</td>
              <td><a href={`#work-${w.priority}`}>{w.name}</a></td>
              <td>{w.state}</td>
              <td>{w.progress ? `${w.progress.done} of ${w.progress.total}` : "Untracked"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {snapshot.rows.map(w => (
        <section className="ws-detail" key={w.name} id={`work-${w.priority}`}>
          <div>
            <p className="ops-kicker">Priority {w.priority} · {w.state}</p>
            <h2>{w.name}</h2>
            <a href="#priorities">Back to overview ↑</a>
          </div>
          <div>
            <h3>Problem</h3>
            <p>{w.problem}</p>
            <h3>Goals</h3>
            {w.goals.map(g => (
              <div key={g.text} className="ws-goal">
                <strong>{g.text}</strong>
                <p>{g.measure}</p>
                {g.progress ? (
                  <>
                    <progress aria-label={g.text} value={g.progress.done} max={g.progress.total} />
                    <p>{g.progress.done} of {g.progress.total} milestones done · {estimate(g.progress)}</p>
                    {g.basis.map(note => <p className="ws-note" key={note}>{note}</p>)}
                  </>
                ) : <p className="ws-note">No milestones reported</p>}
              </div>
            ))}
            <h3>Not goals</h3>
            {w.nonGoals.length ? w.nonGoals.map(s => <p key={s}>{s}</p>) : <p>None listed publicly.</p>}
            <h3>Estimated finish</h3>
            <p>Manager’s estimate · {estimate(w.progress)}</p>
            {w.progress?.unit.includes("(") && <p className="ws-note">Unit · {w.progress.unit}</p>}
            {w.finish && <p>{w.finish}</p>}
            <h3>Key facts</h3>
            {w.facts.length ? w.facts.map(f => (
              <p key={f.label}><strong>{f.label}</strong> · {f.date}<br />{f.value}</p>
            )) : <p>No dated facts reported here.</p>}
          </div>
        </section>
      ))}
    </div>
  );
}
